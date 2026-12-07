/**
 * chrono world CLI — the command-line door for Claude Code and other agents.
 *
 *   npm run world -- list
 *   npm run world -- templates
 *   npm run world -- new "Madrid 1919" [--template <plantilla>]
 *   npm run world -- show <worldId> [--json]
 *   npm run world -- apply <worldId> <commands.json> [--dry-run]
 *   npm run world -- run <worldId> <script.ts> [--dry-run]
 *   npm run world -- undo|redo <worldId>
 *   npm run world -- log <worldId> [--limit 20]
 *   npm run world -- ops [operationName]
 *   npm run world -- assets [--kind object|building|street|room|character]
 *   npm run world -- validate <file.chrono-world.json>
 *   npm run world -- export <worldId> <out.chrono-world.json>
 *
 * If the local server is running (npm run world:server) the CLI talks to it,
 * so the editor and the CLI never overwrite each other. Otherwise it works on
 * the `worlds/` folder directly. Either way every change goes through the
 * validated operation API and lands in the change log with source "ai".
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { WorldStore, TEMPLATES, type TemplateName } from "../server/store";
import { DEFAULT_PORT } from "../server/http";
import { WorldDocument, type ChangeSource, type TransactionResult } from "../src/world/document";
import { ChronoWorldAPI } from "../src/world/api";
import { describeOperations } from "../src/world/operations";
import { ASSET_CATALOG } from "../src/world/assets";
import { WORLD_TEMPLATES } from "../src/world/templates";
import { checkProject } from "../src/world/project";
import { WORLD_API_VERSION, type WorldProject } from "../src/world/schema";
import { formatIssues } from "../src/world/validation";

type Flags = Record<string, string | boolean>;

function parseArgs(argv: string[]): { positional: string[]; flags: Flags } {
  const positional: string[] = [];
  const flags: Flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}

const baseUrl =
  process.env.CHRONO_URL ?? `http://127.0.0.1:${process.env.CHRONO_PORT ?? DEFAULT_PORT}`;

function token(): string | undefined {
  if (process.env.CHRONO_TOKEN) return process.env.CHRONO_TOKEN;
  const file = resolve(".chrono/token");
  return existsSync(file) ? readFileSync(file, "utf8").trim() : undefined;
}

async function serverUp(): Promise<boolean> {
  if (process.env.CHRONO_OFFLINE === "1") return false;
  try {
    const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(800) });
    return res.ok;
  } catch {
    return false;
  }
}

async function http<T>(
  method: string,
  path: string,
  body?: unknown,
  source: ChangeSource = "ai",
): Promise<{ status: number; data: T }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token() ?? ""}`,
      "x-chrono-source": source,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json()) as T };
}

function printResult(result: TransactionResult): void {
  if (!result.ok) {
    console.error(`✗ ${result.error}`);
    console.error(
      result.issues
        .map((i) => `  - comando ${i.command} ${i.op} ${i.path}: ${i.message}`)
        .join("\n"),
    );
    process.exitCode = 1;
    return;
  }
  console.log(`✓ revisión ${result.revision}`);
  result.results.forEach((r, i) =>
    console.log(`  ${i}. ${r.op}${r.created.length ? ` → ${r.created.join(", ")}` : ""}`),
  );
  if (Object.keys(result.aliases).length) console.log(`  alias: ${JSON.stringify(result.aliases)}`);
}

function summarize(project: WorldProject): string {
  const lines = [
    `${project.name} [${project.id}] revisión ${project.revision} · esquema ${project.schemaVersion}`,
  ];
  for (const scene of project.scenes) {
    lines.push(
      `\n■ Escena ${scene.id} "${scene.name}"${scene.id === project.activeSceneId ? " (activa)" : ""} · entorno ${scene.environment.preset}`,
    );
    for (const e of scene.entities) {
      const p = e.transform.position.map((n) => n.toFixed(2)).join(", ");
      const asset = "assetId" in e.params && e.params.assetId ? ` ${e.params.assetId}` : "";
      lines.push(
        `  · ${e.id.padEnd(10)} ${e.kind.padEnd(9)} "${e.name}"${asset} @ [${p}]${e.parentId ? ` ⊂ ${e.parentId}` : ""}`,
      );
    }
    for (const c of scene.cameras)
      lines.push(
        `  ◎ ${c.id.padEnd(10)} cámara "${c.name}" pos [${c.position.join(", ")}] → [${c.target.join(", ")}] fov ${c.fov}${c.id === scene.activeCameraId ? " (activa)" : ""}`,
      );
    for (const l of scene.lights)
      lines.push(`  ☀ ${l.id.padEnd(10)} luz ${l.type} "${l.name}" ${l.intensity}`);
    for (const t of scene.timelines)
      lines.push(`  ⏱ ${t.id.padEnd(10)} "${t.name}" ${t.duration}s · ${t.tracks.length} pistas`);
  }
  for (const q of project.sequences)
    lines.push(
      `\n▶ Secuencia ${q.id} "${q.name}": ${q.shots.map((s) => `${s.cameraId}(${s.duration}s)`).join(" → ")}`,
    );
  return lines.join("\n");
}

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [command, ...rest] = positional;
  const online = await serverUp();
  const store = online ? null : new WorldStore();
  const source = (typeof flags.source === "string" ? flags.source : "ai") as ChangeSource;
  if (!online && command && !["ops", "assets", "templates", "validate", "help"].includes(command)) {
    console.error(`(sin servidor en ${baseUrl}: trabajando directamente sobre ${store!.root})`);
  }

  const loadProject = async (id: string): Promise<WorldProject> => {
    if (online) {
      const { status, data } = await http<{ project: WorldProject; error?: string }>(
        "GET",
        `/api/worlds/${id}`,
      );
      if (status !== 200) throw new Error(data.error ?? `HTTP ${status}`);
      return data.project;
    }
    return store!.open(id).toJSON();
  };

  switch (command) {
    case "list": {
      const worlds = online
        ? (
            await http<{
              worlds: Array<{ id: string; name: string; revision: number; entities: number }>;
            }>("GET", "/api/worlds")
          ).data.worlds
        : store!.list();
      if (!worlds.length)
        console.log('(no hay mundos; crea uno con: npm run world -- new "Nombre")');
      for (const w of worlds)
        console.log(
          `${w.id.padEnd(28)} rev ${String(w.revision).padEnd(5)} ${String(w.entities).padStart(4)} entidades  ${w.name}`,
        );
      return;
    }
    case "new": {
      const name = rest[0] ?? "Mundo sin título";
      const template = (
        typeof flags.template === "string" ? flags.template : "empty"
      ) as TemplateName;
      if (!TEMPLATES.includes(template))
        throw new Error(`Plantilla desconocida; opciones: ${TEMPLATES.join(", ")}`);
      const id = typeof flags.id === "string" ? flags.id : undefined;
      if (online) {
        const { status, data } = await http<{ project?: WorldProject; error?: string }>(
          "POST",
          "/api/worlds",
          { name, template, id },
        );
        if (status !== 201 || !data.project) throw new Error(data.error ?? `HTTP ${status}`);
        console.log(`✓ mundo creado: ${data.project.id}`);
      } else {
        console.log(`✓ mundo creado: ${store!.create({ name, template, id }).project.id}`);
      }
      return;
    }
    case "show": {
      const project = await loadProject(rest[0]);
      console.log(flags.json ? JSON.stringify(project, null, 2) : summarize(project));
      return;
    }
    case "apply": {
      const [id, file] = rest;
      if (!id || !file) throw new Error("Uso: apply <worldId> <commands.json> [--dry-run]");
      const batch = JSON.parse(readFileSync(file, "utf8")) as unknown;
      if (online) {
        const { data } = await http<TransactionResult>(
          "POST",
          `/api/worlds/${id}/commands${flags["dry-run"] ? "?dryRun=1" : ""}`,
          batch,
          source,
        );
        printResult(data);
      } else {
        printResult(
          store!.open(id).applyBatch(batch, { source, dryRun: Boolean(flags["dry-run"]) }),
        );
      }
      if (flags["dry-run"]) console.log("(simulación: no se guardó nada)");
      return;
    }
    case "run": {
      const [id, scriptPath] = rest;
      if (!id || !scriptPath) throw new Error("Uso: run <worldId> <script.ts>");
      const mod = (await import(pathToFileURL(resolve(scriptPath)).href)) as {
        default?: (api: ChronoWorldAPI) => unknown;
        label?: string;
      };
      if (typeof mod.default !== "function")
        throw new Error(
          "El script debe exportar por defecto una función (world: ChronoWorldAPI) => void",
        );
      const label = mod.label ?? `Script ${scriptPath}`;
      // Run against a local copy, then send the recorded, validated operations as ONE batch.
      // Ids are deterministic, so the server reproduces exactly the same world.
      const project = await loadProject(id);
      const local = new WorldDocument(project);
      const api = new ChronoWorldAPI(local, { source });
      const output = api.transaction(label, () => mod.default!(api));
      const entry = local.log.at(-1);
      if (!entry || entry.kind !== "operations") {
        console.log("El script no realizó cambios.");
        return;
      }
      const batch = {
        apiVersion: WORLD_API_VERSION,
        label,
        baseRevision: project.revision,
        commands: entry.ops,
      };
      if (flags["dry-run"]) {
        console.log(JSON.stringify(batch, null, 2));
        return;
      }
      if (online)
        printResult(
          (await http<TransactionResult>("POST", `/api/worlds/${id}/commands`, batch, source)).data,
        );
      else printResult(store!.open(id).applyBatch(batch, { source }));
      if (output !== undefined) console.log(`  resultado del script: ${JSON.stringify(output)}`);
      return;
    }
    case "undo":
    case "redo": {
      const id = rest[0];
      if (online) {
        const { status, data } = await http<{
          revision?: number;
          error?: string;
          entry?: { label: string };
        }>("POST", `/api/worlds/${id}/${command}`, {}, source);
        if (status !== 200) throw new Error(data.error);
        console.log(`✓ ${data.entry?.label} → revisión ${data.revision}`);
      } else {
        const doc = store!.open(id);
        const entry = command === "undo" ? doc.undo(source) : doc.redo(source);
        if (!entry) throw new Error(`Nada que ${command === "undo" ? "deshacer" : "rehacer"}`);
        console.log(`✓ ${entry.label} → revisión ${doc.revision}`);
      }
      return;
    }
    case "log": {
      const id = rest[0];
      const limit = Number(flags.limit ?? 20);
      const log = online
        ? (await http<{ log: WorldDocument["log"] }>("GET", `/api/worlds/${id}/log?limit=${limit}`))
            .data.log
        : store!.open(id).log.slice(-limit);
      for (const e of log)
        console.log(
          `#${String(e.seq).padEnd(4)} rev ${String(e.revision).padEnd(4)} ${e.at}  [${e.source.padEnd(6)}] ${e.label}${e.ops.length ? ` (${e.ops.map((o) => o.op).join(", ")})` : ""}`,
        );
      return;
    }
    case "ops": {
      const ops = describeOperations().filter((o) => !rest[0] || o.name === rest[0]);
      if (rest[0]) console.log(JSON.stringify(ops[0], null, 2));
      else for (const o of ops) console.log(`${o.name.padEnd(18)} [${o.category}] ${o.summary}`);
      return;
    }
    case "templates": {
      for (const t of WORLD_TEMPLATES)
        console.log(`${t.id.padEnd(20)} ${t.name} — ${t.description}`);
      return;
    }
    case "assets": {
      for (const a of ASSET_CATALOG.filter((x) => !flags.kind || x.kind === flags.kind))
        console.log(`${a.id.padEnd(22)} ${a.kind.padEnd(10)} ${a.name}`);
      return;
    }
    case "validate": {
      const { issues } = checkProject(JSON.parse(readFileSync(rest[0], "utf8")));
      if (issues.length) {
        console.error(`✗ inválido:\n${formatIssues(issues)}`);
        process.exitCode = 1;
      } else console.log("✓ proyecto válido");
      return;
    }
    case "export": {
      const [id, out] = rest;
      writeFileSync(out, JSON.stringify(await loadProject(id), null, 2));
      console.log(`✓ exportado a ${out}`);
      return;
    }
    default:
      console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
  }
}

main().catch((err: unknown) => {
  console.error(`✗ ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
