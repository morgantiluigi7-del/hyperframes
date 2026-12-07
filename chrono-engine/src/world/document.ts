/**
 * WorldDocument — the one engine core both modes work through.
 *
 *  - Holds a WorldProject.
 *  - Applies operations in atomic transactions (all succeed or nothing changes).
 *  - Re-checks the whole project's integrity after every transaction.
 *  - Records a change log (who: editor / ai / script / api, what, when).
 *  - Provides undo/redo through a pluggable HistoryStore (memory by default,
 *    on disk for the server and CLI so undo survives restarts).
 */
import { checkIntegrity, cloneProject, parseProject } from "./project";
import { WORLD_API_VERSION, type WorldProject } from "./schema";
import {
  OperationError,
  collectIds,
  runOperation,
  validateOperation,
  type OpContext,
  type OpResult,
  type Operation,
} from "./operations";
import type { Issue } from "./validation";

export type ChangeSource = "editor" | "ai" | "script" | "api" | "system";

export interface ChangeLogEntry {
  seq: number;
  revision: number;
  source: ChangeSource;
  label: string;
  kind: "operations" | "undo" | "redo" | "replace";
  ops: Array<{ op: string; args: unknown }>;
  created: string[];
  at: string;
}

export interface HistoryEntry {
  label: string;
  source: ChangeSource;
  /** Serialized project before the transaction (for undo) or after (for redo). */
  snapshot: string;
}

export interface HistoryStore {
  pushUndo(entry: HistoryEntry): void;
  popUndo(): HistoryEntry | undefined;
  pushRedo(entry: HistoryEntry): void;
  popRedo(): HistoryEntry | undefined;
  clearRedo(): void;
  sizes(): { undo: number; redo: number };
}

export class MemoryHistory implements HistoryStore {
  private undo: HistoryEntry[] = [];
  private redo: HistoryEntry[] = [];
  constructor(private limit = 100) {}
  pushUndo(entry: HistoryEntry): void {
    this.undo.push(entry);
    if (this.undo.length > this.limit) this.undo.shift();
  }
  popUndo(): HistoryEntry | undefined {
    return this.undo.pop();
  }
  pushRedo(entry: HistoryEntry): void {
    this.redo.push(entry);
  }
  popRedo(): HistoryEntry | undefined {
    return this.redo.pop();
  }
  clearRedo(): void {
    this.redo = [];
  }
  sizes() {
    return { undo: this.undo.length, redo: this.redo.length };
  }
}

/** A raw command as written by an agent (JSON). `as` names the created id for later `$alias` references. */
export interface RawCommand {
  op: string;
  args?: unknown;
  as?: string;
}

export interface CommandBatch {
  apiVersion: string;
  label?: string;
  baseRevision?: number;
  /**
   * Optional guard used when replaying edits on a newer revision: the ids the
   * batch must create, in order. A mismatch aborts the batch (nothing applied).
   */
  expectCreated?: string[];
  commands: RawCommand[];
}

export interface CommandIssue extends Issue {
  command: number;
  op: string;
}

export interface TransactionSuccess {
  ok: true;
  revision: number;
  results: Array<{ op: string; created: string[]; touched: string[] }>;
  aliases: Record<string, string>;
  entry: ChangeLogEntry;
}

export interface TransactionFailure {
  ok: false;
  revision: number;
  error: string;
  issues: CommandIssue[];
}

export type TransactionResult = TransactionSuccess | TransactionFailure;

export interface DocumentOptions {
  history?: HistoryStore;
  now?: () => string;
  log?: ChangeLogEntry[];
}

type Listener = (doc: WorldDocument, entry: ChangeLogEntry) => void;

const ALIAS = /^\$([A-Za-z][A-Za-z0-9_]*)$/;

function resolveAliases(
  value: unknown,
  aliases: Record<string, string>,
  path: string,
  issues: Issue[],
): unknown {
  if (typeof value === "string") {
    const m = ALIAS.exec(value);
    if (!m) return value;
    const resolved = aliases[m[1]];
    if (!resolved)
      issues.push({
        path,
        message: `alias "${value}" no definido (usa "as" en un comando anterior)`,
      });
    return resolved ?? value;
  }
  if (Array.isArray(value))
    return value.map((v, i) => resolveAliases(v, aliases, `${path}[${i}]`, issues));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value))
      out[k] = resolveAliases(v, aliases, `${path}.${k}`, issues);
    return out;
  }
  return value;
}

export class WorldDocument {
  private projectState: WorldProject;
  readonly history: HistoryStore;
  readonly log: ChangeLogEntry[];
  private listeners = new Set<Listener>();
  private txn: {
    before: string;
    ops: ChangeLogEntry["ops"];
    created: string[];
    source: ChangeSource;
    label: string;
  } | null = null;
  private now: () => string;

  constructor(project: WorldProject, opts: DocumentOptions = {}) {
    this.projectState = parseProject(project);
    this.history = opts.history ?? new MemoryHistory();
    this.now = opts.now ?? (() => new Date().toISOString());
    this.log = opts.log ?? [];
  }

  static fromJSON(json: string | unknown, opts?: DocumentOptions): WorldDocument {
    const raw = typeof json === "string" ? (JSON.parse(json) as unknown) : json;
    return new WorldDocument(parseProject(raw), opts);
  }

  /** Read-only view. Never mutate it: send operations instead. */
  get project(): Readonly<WorldProject> {
    return this.projectState;
  }

  get revision(): number {
    return this.projectState.revision;
  }

  toJSON(): WorldProject {
    return cloneProject(this.projectState);
  }

  serialize(): string {
    return JSON.stringify(this.projectState, null, 2);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  canUndo(): boolean {
    return this.history.sizes().undo > 0;
  }

  canRedo(): boolean {
    return this.history.sizes().redo > 0;
  }

  /** Validate + apply typed operations atomically. */
  apply(
    operations: Operation | Operation[],
    meta: { source: ChangeSource; label?: string },
  ): TransactionResult {
    const list = Array.isArray(operations) ? operations : [operations];
    return this.execute(
      list.map((o) => ({ op: o.op, args: o.args, as: o.as })),
      meta,
    );
  }

  /** Validate + apply a JSON command batch (what agents send). */
  applyBatch(batch: unknown, meta: { source: ChangeSource; dryRun?: boolean }): TransactionResult {
    const issues: CommandIssue[] = [];
    if (typeof batch !== "object" || batch === null) {
      return this.fail("El lote de comandos debe ser un objeto { apiVersion, commands }", [
        { command: -1, op: "", path: "", message: "formato inválido" },
      ]);
    }
    const b = batch as Partial<CommandBatch>;
    if (
      typeof b.apiVersion !== "string" ||
      b.apiVersion.split(".")[0] !== WORLD_API_VERSION.split(".")[0]
    ) {
      issues.push({
        command: -1,
        op: "",
        path: "apiVersion",
        message: `versión de API incompatible ${JSON.stringify(b.apiVersion)}; el motor usa ${WORLD_API_VERSION}`,
      });
    }
    if (!Array.isArray(b.commands) || b.commands.length === 0) {
      issues.push({
        command: -1,
        op: "",
        path: "commands",
        message: "se esperaba una lista no vacía de comandos",
      });
    } else if (b.commands.length > 5000) {
      issues.push({
        command: -1,
        op: "",
        path: "commands",
        message: "como máximo 5000 comandos por lote",
      });
    }
    if (b.baseRevision !== undefined && b.baseRevision !== this.revision) {
      return {
        ok: false,
        revision: this.revision,
        error: `Conflicto de revisión: el lote se preparó sobre la revisión ${b.baseRevision} y el mundo está en la ${this.revision}. Vuelve a leer el mundo.`,
        issues: [{ command: -1, op: "", path: "baseRevision", message: "revisión obsoleta" }],
      };
    }
    if (
      b.expectCreated !== undefined &&
      (!Array.isArray(b.expectCreated) || b.expectCreated.some((x) => typeof x !== "string"))
    ) {
      issues.push({
        command: -1,
        op: "",
        path: "expectCreated",
        message: "se esperaba una lista de ids",
      });
    }
    if (issues.length) return this.fail("Lote de comandos inválido", issues);
    return this.execute(b.commands as RawCommand[], {
      source: meta.source,
      label: b.label,
      dryRun: meta.dryRun,
      expectCreated: b.expectCreated,
    });
  }

  private fail(error: string, issues: CommandIssue[]): TransactionFailure {
    return { ok: false, revision: this.revision, error, issues };
  }

  private execute(
    commands: RawCommand[],
    meta: { source: ChangeSource; label?: string; dryRun?: boolean; expectCreated?: string[] },
  ): TransactionResult {
    const before = JSON.stringify(this.projectState);
    const working = cloneProject(this.projectState);
    const used = collectIds(working);
    const ctx: OpContext = {
      project: working,
      newId: (prefix) => {
        let id = `${prefix}_${working.nextId++}`;
        while (used.has(id)) id = `${prefix}_${working.nextId++}`;
        used.add(id);
        return id;
      },
      claim: (id) => {
        if (used.has(id)) return false;
        used.add(id);
        return true;
      },
    };
    const aliases: Record<string, string> = {};
    const results: TransactionSuccess["results"] = [];
    const appliedOps: ChangeLogEntry["ops"] = [];

    for (let i = 0; i < commands.length; i++) {
      const raw = commands[i];
      const opName = typeof raw?.op === "string" ? raw.op : "";
      const aliasIssues: Issue[] = [];
      const args = resolveAliases(raw?.args ?? {}, aliases, "args", aliasIssues);
      if (aliasIssues.length)
        return this.fail(
          `Comando ${i} (${opName}) inválido`,
          aliasIssues.map((x) => ({ ...x, command: i, op: opName })),
        );
      const checked = validateOperation(raw?.op, args);
      if (!checked.ok)
        return this.fail(
          `Comando ${i} (${opName || "?"}) inválido`,
          checked.issues.map((x) => ({ ...x, command: i, op: opName })),
        );
      if (
        raw.as !== undefined &&
        (typeof raw.as !== "string" || !/^[A-Za-z][A-Za-z0-9_]*$/.test(raw.as))
      ) {
        return this.fail(`Comando ${i}: alias inválido`, [
          { command: i, op: opName, path: "as", message: "letras, dígitos y _" },
        ]);
      }
      let result: OpResult;
      try {
        result = runOperation(ctx, checked.operation);
      } catch (err) {
        if (err instanceof OperationError) {
          const issues = err.issues.length ? err.issues : [{ path: "", message: err.message }];
          return this.fail(
            `Comando ${i} (${opName}): ${err.message}`,
            issues.map((x) => ({ ...x, command: i, op: opName })),
          );
        }
        throw err;
      }
      if (raw.as) {
        if (!result.created[0])
          return this.fail(`Comando ${i}: "as" requiere una operación que cree algo`, [
            { command: i, op: opName, path: "as", message: "nada creado" },
          ]);
        aliases[raw.as] = result.created[0];
      }
      results.push({ op: opName, created: result.created, touched: result.touched });
      appliedOps.push({ op: opName, args: checked.operation.args });
    }

    if (meta.expectCreated) {
      const created = results.flatMap((r) => r.created);
      if (
        created.length !== meta.expectCreated.length ||
        created.some((id, i) => id !== meta.expectCreated![i])
      ) {
        return {
          ok: false,
          revision: this.revision,
          error:
            "Conflicto de revisión: los cambios no se pueden fusionar con la versión actual sin alterar identificadores.",
          issues: [
            {
              command: -1,
              op: "",
              path: "expectCreated",
              message: `esperados ${meta.expectCreated.join(", ")}; obtenidos ${created.join(", ")}`,
            },
          ],
        };
      }
    }
    const integrity = checkIntegrity(working);
    if (integrity.length) {
      return this.fail(
        "El resultado rompería la integridad del mundo",
        integrity.map((x) => ({ ...x, command: -1, op: "" })),
      );
    }

    const label =
      meta.label ??
      (appliedOps.length === 1 ? appliedOps[0].op : `${appliedOps.length} operaciones`);
    working.revision = this.projectState.revision + 1;
    const entry: ChangeLogEntry = {
      seq: this.log.length + 1,
      revision: working.revision,
      source: meta.source,
      label,
      kind: "operations",
      ops: appliedOps,
      created: results.flatMap((r) => r.created),
      at: this.now(),
    };
    if (meta.dryRun) {
      return {
        ok: true,
        revision: this.revision,
        results,
        aliases,
        entry: { ...entry, revision: this.revision },
      };
    }
    this.projectState = working;
    if (this.txn) {
      this.txn.ops.push(...appliedOps);
      this.txn.created.push(...entry.created);
      return { ok: true, revision: working.revision, results, aliases, entry };
    }
    this.history.pushUndo({ label, source: meta.source, snapshot: before });
    this.history.clearRedo();
    this.record(entry);
    return { ok: true, revision: working.revision, results, aliases, entry };
  }

  /**
   * Groups several apply() calls into ONE atomic, undoable change.
   * If `fn` throws, the project is restored exactly as it was.
   */
  transact<T>(meta: { source: ChangeSource; label: string }, fn: () => T): T {
    if (this.txn) return fn();
    const startRevision = this.projectState.revision;
    this.txn = {
      before: JSON.stringify(this.projectState),
      ops: [],
      created: [],
      source: meta.source,
      label: meta.label,
    };
    const txn = this.txn;
    try {
      const out = fn();
      this.txn = null;
      if (txn.ops.length) {
        this.projectState.revision = startRevision + 1;
        this.history.pushUndo({ label: txn.label, source: txn.source, snapshot: txn.before });
        this.history.clearRedo();
        this.record({
          seq: this.log.length + 1,
          revision: this.projectState.revision,
          source: txn.source,
          label: txn.label,
          kind: "operations",
          ops: txn.ops,
          created: txn.created,
          at: this.now(),
        });
      }
      return out;
    } catch (err) {
      this.txn = null;
      this.projectState = parseProject(JSON.parse(txn.before));
      throw err;
    }
  }

  /** Replace the whole project (editor "save" of a file edited elsewhere, imports). Undoable. */
  replace(
    project: unknown,
    meta: {
      source: ChangeSource;
      label?: string;
      baseRevision?: number;
      ops?: ChangeLogEntry["ops"];
    },
  ): TransactionResult {
    if (meta.baseRevision !== undefined && meta.baseRevision !== this.revision) {
      return this.fail(
        `Conflicto de revisión: base ${meta.baseRevision}, actual ${this.revision}`,
        [{ command: -1, op: "replace", path: "baseRevision", message: "revisión obsoleta" }],
      );
    }
    let next: WorldProject;
    try {
      next = parseProject(project);
    } catch (err) {
      const issues = (err as { issues?: Issue[] }).issues ?? [{ path: "", message: String(err) }];
      return this.fail(
        "Proyecto inválido",
        issues.map((x) => ({ ...x, command: -1, op: "replace" })),
      );
    }
    const before = JSON.stringify(this.projectState);
    next.revision = this.projectState.revision + 1;
    const label = meta.label ?? "Guardar desde el editor";
    this.history.pushUndo({ label, source: meta.source, snapshot: before });
    this.history.clearRedo();
    this.projectState = next;
    const entry: ChangeLogEntry = {
      seq: this.log.length + 1,
      revision: next.revision,
      source: meta.source,
      label,
      kind: "replace",
      ops: (meta.ops ?? []).slice(0, 2000),
      created: [],
      at: this.now(),
    };
    this.record(entry);
    return { ok: true, revision: next.revision, results: [], aliases: {}, entry };
  }

  undo(source: ChangeSource = "editor"): ChangeLogEntry | null {
    const entry = this.history.popUndo();
    if (!entry) return null;
    this.history.pushRedo({
      label: entry.label,
      source: entry.source,
      snapshot: JSON.stringify(this.projectState),
    });
    return this.restore(entry, source, "undo");
  }

  redo(source: ChangeSource = "editor"): ChangeLogEntry | null {
    const entry = this.history.popRedo();
    if (!entry) return null;
    this.history.pushUndo({
      label: entry.label,
      source: entry.source,
      snapshot: JSON.stringify(this.projectState),
    });
    return this.restore(entry, source, "redo");
  }

  private restore(
    entry: HistoryEntry,
    source: ChangeSource,
    kind: "undo" | "redo",
  ): ChangeLogEntry {
    const restored = parseProject(JSON.parse(entry.snapshot));
    restored.revision = this.projectState.revision + 1;
    // Never reuse ids after an undo: keep the id counter monotonic.
    restored.nextId = Math.max(restored.nextId, this.projectState.nextId);
    this.projectState = restored;
    const log: ChangeLogEntry = {
      seq: this.log.length + 1,
      revision: restored.revision,
      source,
      label: `${kind === "undo" ? "Deshacer" : "Rehacer"}: ${entry.label}`,
      kind,
      ops: [],
      created: [],
      at: this.now(),
    };
    this.record(log);
    return log;
  }

  private record(entry: ChangeLogEntry): void {
    this.log.push(entry);
    for (const listener of this.listeners) listener(this, entry);
  }
}
