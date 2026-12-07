/**
 * Storage clients used by the visual editor.
 *
 *  - ServerWorldClient: talks to the local CHRONO WORLD server through the Vite
 *    proxy (`/api`). The proxy adds the auth token server-side, so the token
 *    never reaches the browser. This is the mode that shares worlds with AI agents.
 *  - LocalWorldClient: browser localStorage fallback when no server is running.
 *
 * Both speak the same project format and the same operation batches.
 */
import { ChronoWorldAPI } from "./api";
import {
  WorldDocument,
  type ChangeLogEntry,
  type CommandBatch,
  type TransactionResult,
} from "./document";
import {
  buildBunkerInterior,
  buildingEntrance,
  buildMadridStreet1919,
  lowAngleTravelling,
} from "./generators";
import { createEmptyProject, parseProject } from "./project";
import type { WorldProject } from "./schema";

export type TemplateName = "empty" | "madrid_1919" | "bunker";

export interface WorldSummary {
  id: string;
  name: string;
  description: string;
  revision: number;
  scenes: number;
  entities: number;
  updatedAt: string | null;
}

export type SaveResult =
  | { ok: true; revision: number; project: WorldProject }
  | { ok: false; conflict: boolean; error: string; details?: unknown };

export interface WorldClient {
  readonly kind: "server" | "local";
  list(): Promise<WorldSummary[]>;
  load(id: string): Promise<{ project: WorldProject; revision: number }>;
  create(
    name: string,
    template: TemplateName,
    project?: WorldProject,
  ): Promise<{ project: WorldProject; revision: number }>;
  /** Pushes a batch of operations (preferred: merges with concurrent AI edits). */
  pushOperations(id: string, batch: CommandBatch): Promise<SaveResult>;
  /** Replaces the whole project (after undo/import). */
  replace(
    id: string,
    project: WorldProject,
    baseRevision: number,
    label: string,
  ): Promise<SaveResult>;
  duplicate(id: string, name: string): Promise<{ project: WorldProject; revision: number }>;
  remove(id: string): Promise<void>;
  latest(id: string): Promise<{ revision: number; entry?: ChangeLogEntry }>;
  log(id: string, limit?: number): Promise<ChangeLogEntry[]>;
}

async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

export class ServerWorldClient implements WorldClient {
  readonly kind = "server";
  constructor(private base = "/api") {}

  static async detect(base = "/api"): Promise<ServerWorldClient | null> {
    try {
      const res = await fetch(`${base}/worlds`, { signal: AbortSignal.timeout(1500) });
      return res.ok ? new ServerWorldClient(base) : null;
    } catch {
      return null;
    }
  }

  private async call<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ status: number; data: T }> {
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: { "content-type": "application/json", "x-chrono-source": "editor" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, data: await json<T>(res) };
  }

  async list() {
    return (await this.call<{ worlds: WorldSummary[] }>("GET", "/worlds")).data.worlds;
  }
  async load(id: string) {
    const { status, data } = await this.call<{
      project: WorldProject;
      revision: number;
      error?: string;
    }>("GET", `/worlds/${encodeURIComponent(id)}`);
    if (status !== 200) throw new Error(data.error ?? `HTTP ${status}`);
    return data;
  }
  async create(name: string, template: TemplateName, project?: WorldProject) {
    const { status, data } = await this.call<{
      project: WorldProject;
      revision: number;
      error?: string;
    }>("POST", "/worlds", { name, template, project });
    if (status !== 201) throw new Error(data.error ?? `HTTP ${status}`);
    return data;
  }
  async pushOperations(id: string, batch: CommandBatch): Promise<SaveResult> {
    const { status, data } = await this.call<TransactionResult>(
      "POST",
      `/worlds/${encodeURIComponent(id)}/commands`,
      batch,
    );
    if (status === 200 && data.ok) {
      const fresh = await this.load(id);
      return { ok: true, revision: fresh.revision, project: fresh.project };
    }
    const failure = data as Extract<TransactionResult, { ok: false }>;
    return {
      ok: false,
      conflict: status === 409,
      error: failure.error ?? `HTTP ${status}`,
      details: failure.issues,
    };
  }
  async replace(
    id: string,
    project: WorldProject,
    baseRevision: number,
    label: string,
  ): Promise<SaveResult> {
    const { status, data } = await this.call<{
      ok: boolean;
      revision: number;
      project: WorldProject;
      error?: string;
      issues?: unknown;
    }>("PUT", `/worlds/${encodeURIComponent(id)}`, {
      project,
      baseRevision,
      label,
    });
    if (status === 200) return { ok: true, revision: data.revision, project: data.project };
    return {
      ok: false,
      conflict: status === 409,
      error: data.error ?? `HTTP ${status}`,
      details: data.issues,
    };
  }
  async duplicate(id: string, name: string) {
    const { status, data } = await this.call<{
      project: WorldProject;
      revision: number;
      error?: string;
    }>("POST", `/worlds/${encodeURIComponent(id)}/duplicate`, { name });
    if (status !== 201) throw new Error(data.error ?? `HTTP ${status}`);
    return data;
  }
  async remove(id: string) {
    await this.call("DELETE", `/worlds/${encodeURIComponent(id)}`);
  }
  async latest(id: string) {
    const { data } = await this.call<{ log: ChangeLogEntry[] }>(
      "GET",
      `/worlds/${encodeURIComponent(id)}/log?limit=1`,
    );
    const entry = data.log.at(-1);
    return { revision: entry?.revision ?? 0, entry };
  }
  async log(id: string, limit = 100) {
    return (
      await this.call<{ log: ChangeLogEntry[] }>(
        "GET",
        `/worlds/${encodeURIComponent(id)}/log?limit=${limit}`,
      )
    ).data.log;
  }
}

const INDEX_KEY = "chrono-world:index";
const keyOf = (id: string) => `chrono-world:${id}`;
const logKeyOf = (id: string) => `chrono-world-log:${id}`;

export class LocalWorldClient implements WorldClient {
  readonly kind = "local";

  private index(): string[] {
    try {
      return JSON.parse(localStorage.getItem(INDEX_KEY) ?? "[]") as string[];
    } catch {
      return [];
    }
  }
  private setIndex(ids: string[]) {
    localStorage.setItem(INDEX_KEY, JSON.stringify([...new Set(ids)]));
  }
  private doc(id: string): WorldDocument {
    const raw = localStorage.getItem(keyOf(id));
    if (!raw) throw new Error(`El mundo "${id}" no existe`);
    const log = JSON.parse(localStorage.getItem(logKeyOf(id)) ?? "[]") as ChangeLogEntry[];
    return new WorldDocument(parseProject(JSON.parse(raw)), { log });
  }
  private persist(doc: WorldDocument) {
    localStorage.setItem(keyOf(doc.project.id), doc.serialize());
    localStorage.setItem(logKeyOf(doc.project.id), JSON.stringify(doc.log.slice(-300)));
    this.setIndex([...this.index(), doc.project.id]);
  }

  async list() {
    return this.index()
      .filter((id) => localStorage.getItem(keyOf(id)))
      .map((id) => {
        const d = this.doc(id);
        return {
          id,
          name: d.project.name,
          description: d.project.description,
          revision: d.revision,
          scenes: d.project.scenes.length,
          entities: d.project.scenes.reduce((n, s) => n + s.entities.length, 0),
          updatedAt: d.log.at(-1)?.at ?? null,
        };
      });
  }
  async load(id: string) {
    const d = this.doc(id);
    return { project: d.toJSON(), revision: d.revision };
  }
  async create(name: string, template: TemplateName, project?: WorldProject) {
    const base = name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    let id = /^[a-z]/.test(base) ? base : `w-${base || "mundo"}`;
    for (let i = 2; localStorage.getItem(keyOf(id)); i++) id = `${base}-${i}`;
    const p = project ? { ...parseProject(project), id, name } : createEmptyProject({ id, name });
    const doc = new WorldDocument(p);
    const api = new ChronoWorldAPI(doc, { source: "system" });
    if (template === "madrid_1919") {
      const s = buildMadridStreet1919(api);
      const entrance = buildingEntrance(api, s.buildings[2]);
      lowAngleTravelling(api, {
        target: entrance.point,
        direction: entrance.direction,
        from: 9,
        to: 3,
      });
    } else if (template === "bunker") buildBunkerInterior(api);
    this.persist(doc);
    return { project: doc.toJSON(), revision: doc.revision };
  }
  async pushOperations(id: string, batch: CommandBatch): Promise<SaveResult> {
    const doc = this.doc(id);
    const r = doc.applyBatch(batch, { source: "editor" });
    if (!r.ok)
      return {
        ok: false,
        conflict: r.error.startsWith("Conflicto"),
        error: r.error,
        details: r.issues,
      };
    this.persist(doc);
    return { ok: true, revision: doc.revision, project: doc.toJSON() };
  }
  async replace(
    id: string,
    project: WorldProject,
    baseRevision: number,
    label: string,
  ): Promise<SaveResult> {
    const doc = this.doc(id);
    const r = doc.replace(project, { source: "editor", baseRevision, label });
    if (!r.ok)
      return {
        ok: false,
        conflict: r.error.startsWith("Conflicto"),
        error: r.error,
        details: r.issues,
      };
    this.persist(doc);
    return { ok: true, revision: doc.revision, project: doc.toJSON() };
  }
  async duplicate(id: string, name: string) {
    return this.create(name, "empty", this.doc(id).toJSON());
  }
  async remove(id: string) {
    localStorage.removeItem(keyOf(id));
    localStorage.removeItem(logKeyOf(id));
    this.setIndex(this.index().filter((x) => x !== id));
  }
  async latest(id: string) {
    const d = this.doc(id);
    return { revision: d.revision, entry: d.log.at(-1) };
  }
  async log(id: string, limit = 100) {
    return this.doc(id).log.slice(-limit);
  }
}
