/**
 * CHRONO WORLD local integration server.
 *
 * Security defaults:
 *  - Binds to 127.0.0.1 only. Never exposed to the Internet unless CHRONO_HOST
 *    is changed explicitly (and then it prints a warning).
 *  - Every /api route except /api/health requires `Authorization: Bearer <token>`.
 *    The token comes from CHRONO_TOKEN or is generated into `.chrono/token`
 *    (readable only by the current user).
 *  - Rejects requests whose Host or Origin is not local (DNS-rebinding guard).
 *  - Bodies are limited in size and every command is validated by the engine.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { WorldStore, StoreError, TEMPLATES, type TemplateName } from "./store";
import { describeOperations } from "../src/world/operations";
import { ASSET_CATALOG, ASSET_CATEGORIES } from "../src/world/assets";
import { WORLD_API_VERSION, WORLD_SCHEMA_VERSION } from "../src/world/schema";
import { checkProject } from "../src/world/project";
import type { ChangeSource } from "../src/world/document";

export const DEFAULT_PORT = 4317;
const MAX_BODY = 80 * 1024 * 1024;
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export function loadOrCreateToken(file = resolve(".chrono/token")): string {
  if (process.env.CHRONO_TOKEN) return process.env.CHRONO_TOKEN;
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  mkdirSync(dirname(file), { recursive: true });
  const token = randomBytes(24).toString("hex");
  writeFileSync(file, `${token}\n`, { mode: 0o600 });
  try {
    chmodSync(file, 0o600);
  } catch {
    /* Windows: permissions handled by the user profile */
  }
  return token;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  const json = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(json);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    size += buf.length;
    if (size > MAX_BODY)
      throw new HttpError(413, `Cuerpo demasiado grande (máx. ${MAX_BODY / 1024 / 1024} MB)`);
    chunks.push(buf);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new HttpError(400, "JSON inválido");
  }
}

function hostnameOf(value: string): string {
  if (value.startsWith("[")) return value.slice(0, value.indexOf("]") + 1);
  return value.split(":")[0];
}

function checkLocal(req: IncomingMessage): void {
  const host = req.headers.host ?? "";
  if (!LOCAL_HOSTS.has(hostnameOf(host)) && process.env.CHRONO_ALLOW_REMOTE !== "1") {
    throw new HttpError(403, `Host no permitido: ${host}`);
  }
  const origin = req.headers.origin;
  if (origin && origin !== "null") {
    let originHost = "";
    try {
      originHost = new URL(origin).hostname;
    } catch {
      throw new HttpError(403, "Origin inválido");
    }
    if (!LOCAL_HOSTS.has(originHost) && !LOCAL_HOSTS.has(`[${originHost}]`))
      throw new HttpError(403, `Origin no permitido: ${origin}`);
  }
}

function checkAuth(req: IncomingMessage, token: string): void {
  const header = req.headers.authorization ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new HttpError(
      401,
      "Token ausente o incorrecto. Usa la cabecera Authorization: Bearer <token> (ver .chrono/token).",
    );
  }
}

function sourceOf(req: IncomingMessage, fallback: ChangeSource): ChangeSource {
  const value = req.headers["x-chrono-source"];
  const allowed: ChangeSource[] = ["editor", "ai", "script", "api"];
  return typeof value === "string" && allowed.includes(value as ChangeSource)
    ? (value as ChangeSource)
    : fallback;
}

function obj(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new HttpError(400, "Se esperaba un objeto JSON");
  return body as Record<string, unknown>;
}

export interface ServerOptions {
  store: WorldStore;
  token: string;
  port?: number;
  host?: string;
}

export function createWorldServer(opts: ServerOptions): Server {
  const { store, token } = opts;

  async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkLocal(req);
    const url = new URL(req.url ?? "/", "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean);
    const method = req.method ?? "GET";

    if (parts[0] !== "api") throw new HttpError(404, "Ruta no encontrada");
    if (parts[1] === "health" && method === "GET") {
      return send(res, 200, {
        ok: true,
        service: "chrono-world",
        apiVersion: WORLD_API_VERSION,
        schemaVersion: WORLD_SCHEMA_VERSION,
      });
    }
    checkAuth(req, token);

    if (parts[1] === "operations" && method === "GET")
      return send(res, 200, { apiVersion: WORLD_API_VERSION, operations: describeOperations() });
    if (parts[1] === "catalog" && method === "GET")
      return send(res, 200, { categories: ASSET_CATEGORIES, assets: ASSET_CATALOG });
    if (parts[1] === "validate" && method === "POST") {
      const { issues } = checkProject(await readJson(req));
      return send(res, issues.length ? 422 : 200, { ok: issues.length === 0, issues });
    }

    if (parts[1] !== "worlds") throw new HttpError(404, "Ruta no encontrada");
    const id = parts[2];

    if (!id) {
      if (method === "GET") return send(res, 200, { worlds: store.list() });
      if (method === "POST") {
        const body = obj(await readJson(req));
        const name =
          typeof body.name === "string" && body.name.trim() ? body.name.trim() : "Mundo sin título";
        const template = (
          typeof body.template === "string" ? body.template : "empty"
        ) as TemplateName;
        if (!TEMPLATES.includes(template))
          throw new HttpError(400, `Plantilla desconocida; opciones: ${TEMPLATES.join(", ")}`);
        const doc = store.create({
          name,
          id: typeof body.id === "string" ? body.id : undefined,
          template,
          description: typeof body.description === "string" ? body.description : undefined,
          project: body.project,
        });
        return send(res, 201, { project: doc.project, revision: doc.revision });
      }
      throw new HttpError(405, "Método no permitido");
    }

    const action = parts[3];
    if (!action) {
      if (method === "GET") {
        const doc = store.open(id);
        return send(res, 200, {
          project: doc.project,
          revision: doc.revision,
          history: doc.history.sizes(),
        });
      }
      if (method === "PUT") {
        const body = obj(await readJson(req));
        const doc = store.open(id);
        const ops = Array.isArray(body.ops)
          ? (body.ops as Array<{ op: string; args: unknown }>).filter(
              (o) => o && typeof o.op === "string",
            )
          : undefined;
        const result = doc.replace(body.project, {
          source: sourceOf(req, "editor"),
          label: typeof body.label === "string" ? body.label.slice(0, 200) : undefined,
          baseRevision: typeof body.baseRevision === "number" ? body.baseRevision : undefined,
          ops,
        });
        if (!result.ok) return send(res, result.error.startsWith("Conflicto") ? 409 : 422, result);
        return send(res, 200, { ok: true, revision: result.revision, project: doc.project });
      }
      if (method === "DELETE") {
        store.delete(id);
        return send(res, 200, { ok: true });
      }
      throw new HttpError(405, "Método no permitido");
    }

    if (action === "commands" && method === "POST") {
      const doc = store.open(id);
      const dryRun = url.searchParams.get("dryRun") === "1";
      const result = doc.applyBatch(await readJson(req), { source: sourceOf(req, "ai"), dryRun });
      if (!result.ok) return send(res, result.error.startsWith("Conflicto") ? 409 : 422, result);
      return send(res, 200, { ...result, dryRun });
    }
    if ((action === "undo" || action === "redo") && method === "POST") {
      const doc = store.open(id);
      const entry =
        action === "undo" ? doc.undo(sourceOf(req, "api")) : doc.redo(sourceOf(req, "api"));
      if (!entry)
        throw new HttpError(
          409,
          action === "undo" ? "No hay nada que deshacer" : "No hay nada que rehacer",
        );
      return send(res, 200, {
        ok: true,
        revision: doc.revision,
        entry,
        history: doc.history.sizes(),
      });
    }
    if (action === "log" && method === "GET") {
      const doc = store.open(id);
      const limit = Math.min(1000, Number(url.searchParams.get("limit") ?? 100) || 100);
      return send(res, 200, { log: doc.log.slice(-limit) });
    }
    if (action === "duplicate" && method === "POST") {
      const body = obj(await readJson(req));
      const name =
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim()
          : `${store.open(id).project.name} (copia)`;
      const doc = store.duplicate(id, name);
      return send(res, 201, { project: doc.project, revision: doc.revision });
    }
    throw new HttpError(404, "Ruta no encontrada");
  }

  return createServer((req, res) => {
    route(req, res).catch((err: unknown) => {
      if (err instanceof HttpError)
        return send(res, err.status, { ok: false, error: err.message, details: err.details });
      if (err instanceof StoreError)
        return send(res, err.status, { ok: false, error: err.message });
      const issues = (err as { issues?: unknown }).issues;
      if (issues) return send(res, 422, { ok: false, error: (err as Error).message, issues });
      console.error("[chrono-world] error interno", err);
      send(res, 500, { ok: false, error: "Error interno del servidor" });
    });
  });
}

export function listen(server: Server, port: number, host: string): Promise<number> {
  return new Promise((resolvePort, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const address = server.address();
      resolvePort(typeof address === "object" && address ? address.port : port);
    });
  });
}
