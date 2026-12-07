/**
 * File-system world library ("Biblioteca de mundos").
 *
 *   worlds/
 *     <id>.chrono-world.json   ← the project (the single shared format)
 *     <id>.log.jsonl           ← change log, one JSON entry per line
 *     .history/<id>.json       ← persistent undo/redo stacks
 *
 * Used by the HTTP server and by the CLI. Every write is atomic
 * (temp file + rename) so a crash never leaves a half-written world.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
  appendFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import {
  WorldDocument,
  type ChangeLogEntry,
  type HistoryEntry,
  type HistoryStore,
} from "../src/world/document";
import { createEmptyProject, parseProject } from "../src/world/project";
import { ChronoWorldAPI } from "../src/world/api";
import {
  buildBunkerInterior,
  buildingEntrance,
  buildMadridStreet1919,
  lowAngleTravelling,
} from "../src/world/generators";
import { isValidId } from "../src/world/validation";
import type { WorldProject } from "../src/world/schema";

export const TEMPLATES = ["empty", "madrid_1919", "bunker"] as const;
export type TemplateName = (typeof TEMPLATES)[number];

const HISTORY_LIMIT = 50;

function writeAtomic(file: string, content: string): void {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, content, "utf8");
  renameSync(tmp, file);
}

class FsHistory implements HistoryStore {
  private state: { undo: HistoryEntry[]; redo: HistoryEntry[] };
  constructor(private file: string) {
    this.state = existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as FsHistory["state"])
      : { undo: [], redo: [] };
  }
  private persist(): void {
    writeAtomic(this.file, JSON.stringify(this.state));
  }
  pushUndo(entry: HistoryEntry): void {
    this.state.undo.push(entry);
    if (this.state.undo.length > HISTORY_LIMIT) this.state.undo.shift();
    this.persist();
  }
  popUndo(): HistoryEntry | undefined {
    const e = this.state.undo.pop();
    this.persist();
    return e;
  }
  pushRedo(entry: HistoryEntry): void {
    this.state.redo.push(entry);
    this.persist();
  }
  popRedo(): HistoryEntry | undefined {
    const e = this.state.redo.pop();
    this.persist();
    return e;
  }
  clearRedo(): void {
    if (this.state.redo.length) {
      this.state.redo = [];
      this.persist();
    }
  }
  sizes() {
    return { undo: this.state.undo.length, redo: this.state.redo.length };
  }
}

export interface WorldSummary {
  id: string;
  name: string;
  description: string;
  revision: number;
  scenes: number;
  entities: number;
  updatedAt: string | null;
}

export class WorldStore {
  readonly root: string;
  private cache = new Map<string, WorldDocument>();

  constructor(root = process.env.CHRONO_WORLDS_DIR ?? "worlds") {
    this.root = resolve(root);
    mkdirSync(join(this.root, ".history"), { recursive: true });
  }

  private projectFile(id: string) {
    return join(this.root, `${id}.chrono-world.json`);
  }
  private logFile(id: string) {
    return join(this.root, `${id}.log.jsonl`);
  }
  private historyFile(id: string) {
    return join(this.root, ".history", `${id}.json`);
  }

  private assertId(id: string): void {
    if (!isValidId(id)) throw new StoreError(400, `Id de mundo inválido "${id}"`);
  }

  exists(id: string): boolean {
    return isValidId(id) && existsSync(this.projectFile(id));
  }

  list(): WorldSummary[] {
    return readdirSync(this.root)
      .filter((f) => f.endsWith(".chrono-world.json"))
      .map((f) => f.slice(0, -".chrono-world.json".length))
      .filter(isValidId)
      .map((id) => {
        const doc = this.open(id);
        const last = doc.log.at(-1);
        return {
          id,
          name: doc.project.name,
          description: doc.project.description,
          revision: doc.revision,
          scenes: doc.project.scenes.length,
          entities: doc.project.scenes.reduce((n, s) => n + s.entities.length, 0),
          updatedAt: last?.at ?? null,
        };
      })
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  }

  /** Opens (and caches) a world. Every change made to the document is persisted immediately. */
  open(id: string): WorldDocument {
    this.assertId(id);
    const cached = this.cache.get(id);
    if (cached) return cached;
    if (!existsSync(this.projectFile(id))) throw new StoreError(404, `El mundo "${id}" no existe`);
    const project = parseProject(JSON.parse(readFileSync(this.projectFile(id), "utf8")));
    const log: ChangeLogEntry[] = existsSync(this.logFile(id))
      ? readFileSync(this.logFile(id), "utf8")
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line) as ChangeLogEntry)
      : [];
    const doc = new WorldDocument(project, { history: new FsHistory(this.historyFile(id)), log });
    doc.subscribe((d, entry) => {
      writeAtomic(this.projectFile(id), d.serialize());
      appendFileSync(this.logFile(id), `${JSON.stringify(entry)}\n`, "utf8");
    });
    this.cache.set(id, doc);
    return doc;
  }

  /** Forget the in-memory copy (e.g. the file was edited by another process). */
  evict(id: string): void {
    this.cache.delete(id);
  }

  uniqueId(name: string): string {
    const base =
      name
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "mundo";
    const stem = /^[a-z]/.test(base) ? base : `w-${base}`;
    let id = stem;
    for (let i = 2; this.exists(id); i++) id = `${stem}-${i}`;
    return id;
  }

  create(opts: {
    name: string;
    id?: string;
    template?: TemplateName;
    description?: string;
    project?: unknown;
  }): WorldDocument {
    const id = opts.id ?? this.uniqueId(opts.name);
    this.assertId(id);
    if (this.exists(id)) throw new StoreError(409, `Ya existe un mundo con id "${id}"`);
    let project: WorldProject;
    if (opts.project !== undefined) {
      project = parseProject(opts.project);
      project.id = id;
      project.name = opts.name;
    } else {
      project = createEmptyProject({ id, name: opts.name, description: opts.description });
    }
    writeAtomic(this.projectFile(id), JSON.stringify(project, null, 2));
    const doc = this.open(id);
    const api = new ChronoWorldAPI(doc, { source: "system" });
    if (opts.template === "madrid_1919") {
      const street = buildMadridStreet1919(api);
      const entrance = buildingEntrance(api, street.buildings[2]);
      lowAngleTravelling(api, {
        target: entrance.point,
        direction: entrance.direction,
        from: 9,
        to: 3,
      });
    } else if (opts.template === "bunker") {
      buildBunkerInterior(api);
    }
    return doc;
  }

  duplicate(id: string, name: string): WorldDocument {
    const source = this.open(id);
    return this.create({ name, project: source.toJSON() });
  }

  delete(id: string): void {
    this.assertId(id);
    if (!this.exists(id)) throw new StoreError(404, `El mundo "${id}" no existe`);
    this.cache.delete(id);
    rmSync(this.projectFile(id), { force: true });
    rmSync(this.logFile(id), { force: true });
    rmSync(this.historyFile(id), { force: true });
  }
}

export class StoreError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
