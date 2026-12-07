/**
 * ChronoWorldAPI — typed, stable facade over WorldDocument for scripts and agents.
 *
 *   const world = new ChronoWorldAPI(doc, { source: 'ai' });
 *   const street = world.createStreet({ assetId: 'street_tram', position: [0, 0, 0] });
 *   world.createCharacter({ assetId: 'man_suit_1919', position: [2, 0, 4] });
 *
 * Every method validates its arguments and either returns the created id or
 * throws a `ChronoApiError` listing every problem. Nothing is half-applied.
 */
import type {
  ChangeSource,
  TransactionFailure,
  TransactionSuccess,
  WorldDocument,
} from "./document";
import { formatIssues } from "./validation";
import type { OperationArgs, OperationName, Operation } from "./operations";
import type { CameraDef, Entity, LightDef, Timeline, WorldScene } from "./schema";
import { ASSET_CATALOG, type AssetDef } from "./assets";

export class ChronoApiError extends Error {
  constructor(readonly failure: TransactionFailure) {
    super(`${failure.error}\n${formatIssues(failure.issues)}`);
    this.name = "ChronoApiError";
  }
}

export class ChronoWorldAPI {
  readonly source: ChangeSource;

  constructor(
    readonly doc: WorldDocument,
    opts: { source?: ChangeSource } = {},
  ) {
    this.source = opts.source ?? "script";
  }

  /** Runs one operation; returns the full result. */
  run<N extends OperationName>(op: N, args: OperationArgs<N>, label?: string): TransactionSuccess {
    const operation = { op, args } as Operation;
    const result = this.doc.apply(operation, { source: this.source, label });
    if (!result.ok) throw new ChronoApiError(result);
    return result;
  }

  private create<N extends OperationName>(op: N, args: OperationArgs<N>): string {
    return this.run(op, args).results[0].created[0];
  }

  private modify<N extends OperationName>(op: N, args: OperationArgs<N>): void {
    this.run(op, args);
  }

  /** Groups calls into one atomic, undoable change. */
  transaction<T>(label: string, fn: (api: this) => T): T {
    return this.doc.transact({ source: this.source, label }, () => fn(this));
  }

  /* ----------------------------- queries ----------------------------- */

  get project() {
    return this.doc.project;
  }

  scene(sceneId?: string): Readonly<WorldScene> {
    const id = sceneId ?? this.doc.project.activeSceneId;
    const scene = this.doc.project.scenes.find((s) => s.id === id);
    if (!scene) throw new Error(`La escena "${id}" no existe`);
    return scene;
  }

  entity(entityId: string): Readonly<Entity> | undefined {
    for (const s of this.doc.project.scenes) {
      const e = s.entities.find((x) => x.id === entityId);
      if (e) return e;
    }
    return undefined;
  }

  findEntities(
    filter: {
      sceneId?: string;
      kind?: Entity["kind"];
      name?: string | RegExp;
      tag?: string;
      assetId?: string;
    } = {},
  ): Readonly<Entity>[] {
    return this.scene(filter.sceneId).entities.filter((e) => {
      if (filter.kind && e.kind !== filter.kind) return false;
      if (filter.tag && !e.tags.includes(filter.tag)) return false;
      if (filter.name instanceof RegExp && !filter.name.test(e.name)) return false;
      if (typeof filter.name === "string" && e.name !== filter.name) return false;
      if (filter.assetId && !("assetId" in e.params && e.params.assetId === filter.assetId))
        return false;
      return true;
    });
  }

  cameras(sceneId?: string): Readonly<CameraDef>[] {
    return this.scene(sceneId).cameras;
  }

  lights(sceneId?: string): Readonly<LightDef>[] {
    return this.scene(sceneId).lights;
  }

  timelines(sceneId?: string): Readonly<Timeline>[] {
    return this.scene(sceneId).timelines;
  }

  assets(
    filter: { kind?: AssetDef["kind"]; category?: AssetDef["category"] } = {},
  ): readonly AssetDef[] {
    return ASSET_CATALOG.filter(
      (a) =>
        (!filter.kind || a.kind === filter.kind) &&
        (!filter.category || a.category === filter.category),
    );
  }

  /* ------------------------------ escena ------------------------------ */
  createScene = (args: OperationArgs<"createScene">) => this.create("createScene", args);
  duplicateScene = (args: OperationArgs<"duplicateScene">) => this.create("duplicateScene", args);
  renameScene = (args: OperationArgs<"renameScene">) => this.modify("renameScene", args);
  deleteScene = (args: OperationArgs<"deleteScene">) => this.modify("deleteScene", args);
  setActiveScene = (args: OperationArgs<"setActiveScene">) => this.modify("setActiveScene", args);
  /** Alias de setEnvironment (nombre del documento de requisitos). */
  createEnvironment = (args: OperationArgs<"setEnvironment">) =>
    this.modify("setEnvironment", args);
  setEnvironment = (args: OperationArgs<"setEnvironment">) => this.modify("setEnvironment", args);
  setProjectInfo = (args: OperationArgs<"setProjectInfo">) => this.modify("setProjectInfo", args);

  /* --------------------------- construcción --------------------------- */
  createBuilding = (args: OperationArgs<"createBuilding">) => this.create("createBuilding", args);
  createStreet = (args: OperationArgs<"createStreet">) => this.create("createStreet", args);
  createRoom = (args: OperationArgs<"createRoom">) => this.create("createRoom", args);
  createTerrain = (args: OperationArgs<"createTerrain">) => this.create("createTerrain", args);
  createObject = (args: OperationArgs<"createObject">) => this.create("createObject", args);
  importModel = (args: OperationArgs<"importModel">) => this.create("importModel", args);
  createImage = (args: OperationArgs<"createImage">) => this.create("createImage", args);
  createCharacter = (args: OperationArgs<"createCharacter">) =>
    this.create("createCharacter", args);

  /* ----------------------------- entidades ----------------------------- */
  updateEntity = (args: OperationArgs<"updateEntity">) => this.modify("updateEntity", args);
  placeCharacter = (args: OperationArgs<"placeCharacter">) => this.modify("placeCharacter", args);
  deleteEntity = (args: OperationArgs<"deleteEntity">) => this.modify("deleteEntity", args);
  duplicateEntity = (args: OperationArgs<"duplicateEntity">) =>
    this.create("duplicateEntity", args);
  groupEntities = (args: OperationArgs<"groupEntities">) => this.create("groupEntities", args);
  ungroup = (args: OperationArgs<"ungroup">) => this.modify("ungroup", args);

  /* ------------------------------ cámaras ------------------------------ */
  createCamera = (args: OperationArgs<"createCamera">) => this.create("createCamera", args);
  updateCamera = (args: OperationArgs<"updateCamera">) => this.modify("updateCamera", args);
  setActiveCamera = (args: OperationArgs<"setActiveCamera">) =>
    this.modify("setActiveCamera", args);
  deleteCamera = (args: OperationArgs<"deleteCamera">) => this.modify("deleteCamera", args);
  /** Returns the timeline id that holds the camera move. */
  animateCamera = (args: OperationArgs<"animateCamera">): string => {
    this.run("animateCamera", args);
    return this.findTimelineFor("camera", args.cameraId, args.timelineId);
  };
  /** Film shot (crane, worm's-eye, dolly, drone, vertigo…). Returns the new camera id. */
  createShot = (args: OperationArgs<"createShot">) => this.create("createShot", args);
  /** Several film shots around one subject edited into a sequence. Returns the sequence id. */
  createCinematicSequence = (args: OperationArgs<"createCinematicSequence">): string => {
    const created = this.run("createCinematicSequence", args).results[0].created;
    return (
      created.find((id) => this.doc.project.sequences.some((q) => q.id === id)) ??
      created[created.length - 1]
    );
  };

  /* ------------------------------- luces ------------------------------- */
  createLight = (args: OperationArgs<"createLight">) => this.create("createLight", args);
  updateLight = (args: OperationArgs<"updateLight">) => this.modify("updateLight", args);
  deleteLight = (args: OperationArgs<"deleteLight">) => this.modify("deleteLight", args);

  /* ----------------------------- animación ----------------------------- */
  createTimeline = (args: OperationArgs<"createTimeline">) => this.create("createTimeline", args);
  updateTimeline = (args: OperationArgs<"updateTimeline">) => this.modify("updateTimeline", args);
  deleteTimeline = (args: OperationArgs<"deleteTimeline">) => this.modify("deleteTimeline", args);
  animateEntity = (args: OperationArgs<"animateEntity">): string => {
    this.run("animateEntity", args);
    return this.findTimelineFor("entity", args.entityId, args.timelineId);
  };
  animateLight = (args: OperationArgs<"animateLight">): string => {
    this.run("animateLight", args);
    return this.findTimelineFor("light", args.lightId, args.timelineId);
  };

  /* ----------------------------- secuencias ----------------------------- */
  createSequence = (args: OperationArgs<"createSequence">) => this.create("createSequence", args);
  deleteSequence = (args: OperationArgs<"deleteSequence">) => this.modify("deleteSequence", args);

  /* ------------------------------ export ------------------------------ */
  /** The complete project as plain JSON (the `.chrono-world.json` contents). */
  exportScene(): string {
    return this.doc.serialize();
  }

  undo(): boolean {
    return this.doc.undo(this.source) !== null;
  }

  redo(): boolean {
    return this.doc.redo(this.source) !== null;
  }

  private findTimelineFor(
    type: "camera" | "entity" | "light",
    targetId: string,
    preferred?: string,
  ): string {
    if (preferred) return preferred;
    for (const scene of this.doc.project.scenes) {
      const timelines = scene.timelines.filter((t) =>
        t.tracks.some((k) => k.targetType === type && k.targetId === targetId),
      );
      if (timelines.length) return timelines[timelines.length - 1].id;
    }
    throw new Error(`No se encontró línea de tiempo para ${targetId}`);
  }
}
