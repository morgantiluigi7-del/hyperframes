/**
 * The operation registry: the ONLY way to change a WorldProject.
 *
 * The visual editor, AI agents (via the HTTP server, the CLI or scripts) and
 * the tests all send the same operations. Each operation validates its
 * arguments (types, ranges, positions), checks dependencies and resources
 * (scene, entity, camera, asset exist) and then mutates the project.
 * `WorldDocument` wraps them in atomic transactions with undo and a change log.
 */
import { getAsset } from "./assets";
import { defaultMaterial, defaultTransform, environmentFromPreset } from "./project";
import {
  BUILDING_STYLES,
  EASINGS,
  ENVIRONMENT_PRESETS,
  BACKDROPS,
  LIGHT_TYPES,
  SURFACE_TEXTURES,
  TRACK_PROPERTIES,
  WALL_SIDES,
  MODEL_URI,
  IMAGE_URI,
  IMAGE_URI_MAX,
  IMAGE_MODES,
  entitySchema,
  type BuildingParams,
  type CameraDef,
  type Easing,
  type Entity,
  type Keyframe,
  type LightDef,
  type MaterialSpec,
  type RoomParams,
  type StreetParams,
  type Timeline,
  type Track,
  type TrackProperty,
  type TrackTargetType,
  type Transform,
  type Vec3,
  type WorldProject,
  type WorldScene,
} from "./schema";
import { v, type Infer, type Issue, type JsonSchema, type Schema } from "./validation";
import { evaluateTrack } from "./timeline";
import {
  SEQUENCE_PRESETS,
  SHOT_TYPE_IDS,
  obstaclesOf,
  planClearShot,
  shotInfo,
  shotKeyframes,
  subjectAtPoint,
  subjectOf,
  type ShotType,
  type Subject,
} from "./cinematography";

export class OperationError extends Error {
  constructor(
    message: string,
    readonly issues: Issue[] = [],
  ) {
    super(message);
    this.name = "OperationError";
  }
}

export interface OpContext {
  project: WorldProject;
  /** Generates a fresh, unused id like `bld_12`. */
  newId(prefix: string): string;
  /** Reserves an explicit id; returns false if it is already used. */
  claim(id: string): boolean;
}

/** Every id present in a project (scenes, entities, cameras, lights, timelines, tracks, sequences, shots). */
export function collectIds(project: WorldProject): Set<string> {
  const ids = new Set<string>();
  for (const q of project.sequences) {
    ids.add(q.id);
    q.shots.forEach((s) => ids.add(s.id));
  }
  for (const s of project.scenes) {
    ids.add(s.id);
    s.entities.forEach((e) => ids.add(e.id));
    s.cameras.forEach((c) => ids.add(c.id));
    s.lights.forEach((l) => ids.add(l.id));
    s.timelines.forEach((t) => {
      ids.add(t.id);
      t.tracks.forEach((k) => ids.add(k.id));
    });
  }
  return ids;
}

export interface OpResult {
  /** Ids created by the operation, in creation order. */
  created: string[];
  /** Ids modified (or removed) by the operation. */
  touched: string[];
}

interface OpDef<S extends Schema<unknown>> {
  name: string;
  category:
    | "escena"
    | "construccion"
    | "entidades"
    | "camaras"
    | "luces"
    | "animacion"
    | "secuencias";
  summary: string;
  args: S;
  apply(ctx: OpContext, args: Infer<S>): OpResult;
}

/* ---------------------------- shared helpers ---------------------------- */

const vec3 = () => v.optional(v.vec3());
const sceneArg = () => v.optional(v.id()).doc("Escena destino (por defecto la escena activa)");
const placement = {
  sceneId: sceneArg(),
  id: v.optional(v.id()).doc("Id explícito (opcional, debe ser único)"),
  name: v.optional(v.name()),
  position: vec3().doc("Posición [x, y, z] en metros"),
  rotation: v.optional(v.vec3({ min: -36_000, max: 36_000 })).doc("Rotación en grados [x, y, z]"),
  scale: v.optional(v.vec3({ min: 0.001, max: 1000 })),
  parentId: v.optional(v.nullable(v.id())).doc("Grupo padre"),
  tags: v.optional(v.array(v.string({ max: 40 }), { max: 32 })),
};

const materialPatch = v.object({
  color: v.optional(v.color()),
  texture: v.optional(v.enum(SURFACE_TEXTURES)),
  roughness: v.optional(v.number({ min: 0, max: 1 })),
  metalness: v.optional(v.number({ min: 0, max: 1 })),
  emissive: v.optional(v.color()),
  emissiveIntensity: v.optional(v.number({ min: 0, max: 50 })),
  opacity: v.optional(v.number({ min: 0, max: 1 })),
});

function findScene(project: WorldProject, sceneId?: string): WorldScene {
  const id = sceneId ?? project.activeSceneId;
  const scene = project.scenes.find((s) => s.id === id);
  if (!scene)
    throw new OperationError(`La escena "${id}" no existe`, [
      { path: "sceneId", message: "escena inexistente" },
    ]);
  return scene;
}

export function locateEntity(
  project: WorldProject,
  entityId: string,
): { scene: WorldScene; entity: Entity } {
  for (const scene of project.scenes) {
    const entity = scene.entities.find((e) => e.id === entityId);
    if (entity) return { scene, entity };
  }
  throw new OperationError(`La entidad "${entityId}" no existe`, [
    { path: "entityId", message: "entidad inexistente" },
  ]);
}

function locateCamera(
  project: WorldProject,
  cameraId: string,
): { scene: WorldScene; camera: CameraDef } {
  for (const scene of project.scenes) {
    const camera = scene.cameras.find((c) => c.id === cameraId);
    if (camera) return { scene, camera };
  }
  throw new OperationError(`La cámara "${cameraId}" no existe`, [
    { path: "cameraId", message: "cámara inexistente" },
  ]);
}

function locateLight(
  project: WorldProject,
  lightId: string,
): { scene: WorldScene; light: LightDef } {
  for (const scene of project.scenes) {
    const light = scene.lights.find((l) => l.id === lightId);
    if (light) return { scene, light };
  }
  throw new OperationError(`La luz "${lightId}" no existe`, [
    { path: "lightId", message: "luz inexistente" },
  ]);
}

function claimId(ctx: OpContext, prefix: string, explicit?: string): string {
  if (explicit) {
    if (!ctx.claim(explicit)) {
      throw new OperationError(`El id "${explicit}" ya está en uso`, [
        { path: "id", message: "id duplicado" },
      ]);
    }
    return explicit;
  }
  return ctx.newId(prefix);
}

function checkParent(scene: WorldScene, parentId: string | null | undefined): string | null {
  if (parentId === undefined || parentId === null) return null;
  const parent = scene.entities.find((e) => e.id === parentId);
  if (!parent)
    throw new OperationError(`El grupo "${parentId}" no existe en la escena "${scene.id}"`, [
      { path: "parentId", message: "grupo inexistente" },
    ]);
  if (parent.kind !== "group")
    throw new OperationError(`"${parentId}" no es un grupo`, [
      { path: "parentId", message: "no es un grupo" },
    ]);
  return parent.id;
}

type PlacementArgs = {
  sceneId?: string;
  id?: string;
  name?: string;
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  parentId?: string | null;
  tags?: string[];
};

function baseFields(
  ctx: OpContext,
  scene: WorldScene,
  args: PlacementArgs,
  prefix: string,
  fallbackName: string,
  material: MaterialSpec,
) {
  const transform: Transform = defaultTransform();
  if (args.position) transform.position = [...args.position];
  if (args.rotation) transform.rotation = [...args.rotation];
  if (args.scale) transform.scale = [...args.scale];
  return {
    id: claimId(ctx, prefix, args.id),
    name: args.name ?? fallbackName,
    parentId: checkParent(scene, args.parentId),
    transform,
    material,
    visible: true,
    locked: false,
    tags: args.tags ? [...args.tags] : [],
  };
}

function withMaterial(base: MaterialSpec, patch?: Partial<MaterialSpec>): MaterialSpec {
  return { ...base, ...(patch ?? {}) };
}

function insert(scene: WorldScene, entity: Entity): OpResult {
  scene.entities.push(entity);
  return { created: [entity.id], touched: [] };
}

function requireAsset(
  assetId: string,
  kind: "object" | "character" | "building" | "street" | "room",
) {
  const asset = getAsset(assetId);
  if (!asset) {
    throw new OperationError(`El asset "${assetId}" no existe en la biblioteca`, [
      {
        path: "assetId",
        message: "asset desconocido (consulta ASSET_LIBRARY.md o GET /api/catalog)",
      },
    ]);
  }
  if (asset.kind !== kind) {
    throw new OperationError(`El asset "${assetId}" es de tipo "${asset.kind}", no "${kind}"`, [
      { path: "assetId", message: `usa la operación de ${asset.kind}` },
    ]);
  }
  return asset;
}

/* ----------------------------- defaults ----------------------------- */

const BUILDING_DEFAULTS: BuildingParams = {
  style: "madrid_1919",
  width: 14,
  depth: 12,
  floors: 4,
  floorHeight: 3.6,
  facadeColor: "#d8b98f",
  trimColor: "#efe3cc",
  roofColor: "#7a4b35",
  windowColor: "#2b3440",
  balconies: true,
  shopfront: true,
  shopSign: "",
  seed: 1,
};

const STREET_DEFAULTS: StreetParams = {
  length: 60,
  roadWidth: 8,
  sidewalkWidth: 2.5,
  surface: "cobblestone",
  tramTracks: false,
};

const ROOM_DEFAULTS: RoomParams = {
  width: 8,
  depth: 6,
  height: 2.8,
  wallThickness: 0.3,
  wallColor: "#8c8a82",
  floorColor: "#5d5a52",
  ceiling: true,
  doors: [],
};

/* ----------------------------- operations ----------------------------- */

function defineOp<S extends Schema<unknown>>(def: OpDef<S>): OpDef<S> {
  return def;
}

const buildingParamPatch = {
  style: v.optional(v.enum(BUILDING_STYLES)),
  width: v.optional(v.number({ min: 1, max: 200 })),
  depth: v.optional(v.number({ min: 1, max: 200 })),
  floors: v.optional(v.int({ min: 1, max: 40 })),
  floorHeight: v.optional(v.number({ min: 2, max: 10 })),
  facadeColor: v.optional(v.color()),
  trimColor: v.optional(v.color()),
  roofColor: v.optional(v.color()),
  windowColor: v.optional(v.color()),
  balconies: v.optional(v.boolean()),
  shopfront: v.optional(v.boolean()),
  shopSign: v.optional(v.string({ max: 40 })),
  seed: v.optional(v.int({ min: 0, max: 1_000_000 })),
};

const streetParamPatch = {
  length: v.optional(v.number({ min: 1, max: 2000 })),
  roadWidth: v.optional(v.number({ min: 1, max: 100 })),
  sidewalkWidth: v.optional(v.number({ min: 0, max: 30 })),
  surface: v.optional(v.enum(["cobblestone", "asphalt", "dirt"] as const)),
  tramTracks: v.optional(v.boolean()),
};

const doorSchema = v.object({
  wall: v.enum(WALL_SIDES),
  offset: v.optional(v.number({ min: -100, max: 100 })),
  width: v.optional(v.number({ min: 0.3, max: 20 })),
  height: v.optional(v.number({ min: 0.5, max: 20 })),
});

const roomParamPatch = {
  width: v.optional(v.number({ min: 0.5, max: 200 })),
  depth: v.optional(v.number({ min: 0.5, max: 200 })),
  height: v.optional(v.number({ min: 1.5, max: 30 })),
  wallThickness: v.optional(v.number({ min: 0.05, max: 3 })),
  wallColor: v.optional(v.color()),
  floorColor: v.optional(v.color()),
  ceiling: v.optional(v.boolean()),
  doors: v.optional(v.array(doorSchema, { max: 16 })),
};

function normalizeDoors(doors: Infer<typeof doorSchema>[]): RoomParams["doors"] {
  return doors.map((d) => ({
    wall: d.wall,
    offset: d.offset ?? 0,
    width: d.width ?? 1.1,
    height: d.height ?? 2.1,
  }));
}

function validateRoomDoors(params: RoomParams): void {
  params.doors.forEach((door, i) => {
    const span = door.wall === "north" || door.wall === "south" ? params.width : params.depth;
    if (Math.abs(door.offset) + door.width / 2 > span / 2 + 1e-6) {
      throw new OperationError(`La puerta ${i} no cabe en el muro ${door.wall}`, [
        { path: `doors[${i}]`, message: `offset ± ancho/2 debe caber en ${span} m` },
      ]);
    }
    if (door.height > params.height) {
      throw new OperationError(`La puerta ${i} es más alta que la sala`, [
        { path: `doors[${i}].height`, message: `máximo ${params.height}` },
      ]);
    }
  });
}

const cameraPatch = {
  name: v.optional(v.name()),
  position: vec3(),
  target: vec3(),
  fov: v.optional(v.number({ min: 5, max: 150 })),
  near: v.optional(v.number({ min: 0.01, max: 100 })),
  far: v.optional(v.number({ min: 1, max: 100_000 })),
  roll: v.optional(v.number({ min: -180, max: 180 })),
  focusDistance: v.optional(v.number({ min: 0, max: 10_000 })),
  fStop: v.optional(v.number({ min: 0.7, max: 32 })),
  shake: v.optional(v.number({ min: 0, max: 1 })),
  aspect: v.optional(v.number({ min: 0, max: 4 })),
};

const lightPatch = {
  name: v.optional(v.name()),
  color: v.optional(v.color()),
  groundColor: v.optional(v.color()),
  intensity: v.optional(v.number({ min: 0, max: 1000 })),
  position: vec3(),
  target: vec3(),
  distance: v.optional(v.number({ min: 0, max: 10_000 })),
  angle: v.optional(v.number({ min: 1, max: 89 })),
  castShadow: v.optional(v.boolean()),
  visible: v.optional(v.boolean()),
};

const environmentPatch = {
  preset: v
    .optional(v.enum(ENVIRONMENT_PRESETS))
    .doc("Aplica primero los valores del preset y después el resto de campos"),
  skyColor: v.optional(v.color()),
  horizonColor: v.optional(v.color()),
  fogColor: v.optional(v.color()),
  fogDensity: v.optional(v.number({ min: 0, max: 0.2 })),
  exposure: v.optional(v.number({ min: 0.1, max: 4 })),
  groundColor: v.optional(v.color()),
  showGround: v.optional(v.boolean()),
  backdrop: v
    .optional(v.enum(BACKDROPS))
    .doc("Entorno lejano: city (ciudad), countryside (campo), coast (mar), none"),
};

const keyframeArg = v.object({
  time: v.number({ min: 0, max: 36_000 }),
  position: vec3(),
  target: vec3(),
  rotation: v.optional(v.vec3({ min: -36_000, max: 36_000 })),
  scale: v.optional(v.vec3({ min: 0.001, max: 1000 })),
  fov: v.optional(v.number({ min: 5, max: 150 })),
  intensity: v.optional(v.number({ min: 0, max: 1000 })),
  roll: v.optional(v.number({ min: -36_000, max: 36_000 })),
  focusDistance: v.optional(v.number({ min: 0, max: 10_000 })),
  easing: v.optional(v.enum(EASINGS)),
});

function findOrCreateTimeline(
  ctx: OpContext,
  scene: WorldScene,
  timelineId: string | undefined,
  name: string,
  minDuration: number,
): Timeline {
  if (timelineId) {
    const existing = scene.timelines.find((t) => t.id === timelineId);
    if (existing) {
      existing.duration = Math.max(existing.duration, minDuration);
      return existing;
    }
  }
  const timeline: Timeline = {
    id: claimId(ctx, "tl", timelineId),
    name,
    duration: Math.max(1, minDuration),
    tracks: [],
  };
  scene.timelines.push(timeline);
  return timeline;
}

function upsertKeyframe(
  ctx: OpContext,
  timeline: Timeline,
  targetType: TrackTargetType,
  targetId: string,
  property: TrackProperty,
  kf: Keyframe,
): string | null {
  let track: Track | undefined = timeline.tracks.find(
    (t) => t.targetType === targetType && t.targetId === targetId && t.property === property,
  );
  let created: string | null = null;
  if (!track) {
    track = { id: ctx.newId("trk"), targetType, targetId, property, keyframes: [] };
    timeline.tracks.push(track);
    created = track.id;
  }
  const existing = track.keyframes.findIndex((k) => Math.abs(k.time - kf.time) < 1e-6);
  if (existing >= 0) track.keyframes[existing] = kf;
  else track.keyframes.push(kf);
  track.keyframes.sort((a, b) => a.time - b.time);
  timeline.duration = Math.max(timeline.duration, kf.time);
  return created;
}

function applyKeyframes(
  ctx: OpContext,
  timeline: Timeline,
  targetType: TrackTargetType,
  targetId: string,
  keyframes: Infer<typeof keyframeArg>[],
  allowed: readonly TrackProperty[],
  defaultEasing: Easing,
): string[] {
  const created: string[] = [];
  keyframes.forEach((kf, i) => {
    let any = false;
    for (const property of TRACK_PROPERTIES) {
      const value = kf[property];
      if (value === undefined) continue;
      if (!allowed.includes(property)) {
        throw new OperationError(`La propiedad "${property}" no es animable en ${targetType}`, [
          { path: `keyframes[${i}].${property}`, message: `permitidas: ${allowed.join(", ")}` },
        ]);
      }
      any = true;
      const id = upsertKeyframe(ctx, timeline, targetType, targetId, property, {
        time: kf.time,
        value: Array.isArray(value) ? [value[0], value[1], value[2]] : value,
        easing: kf.easing ?? defaultEasing,
      });
      if (id) created.push(id);
    }
    if (!any)
      throw new OperationError(`El keyframe ${i} no anima ninguna propiedad`, [
        { path: `keyframes[${i}]`, message: "añade al menos una propiedad" },
      ]);
  });
  return created;
}

function cloneEntityTree(
  ctx: OpContext,
  scene: WorldScene,
  rootId: string,
  newParent: string | null,
  offset: Vec3,
): string[] {
  const source = scene.entities.find((e) => e.id === rootId);
  if (!source) return [];
  const copy = JSON.parse(JSON.stringify(source)) as Entity;
  copy.id = ctx.newId(source.kind === "group" ? "grp" : "ent");
  copy.parentId = newParent;
  copy.name = newParent === source.parentId ? `${source.name} (copia)` : source.name;
  copy.transform.position = [
    copy.transform.position[0] + offset[0],
    copy.transform.position[1] + offset[1],
    copy.transform.position[2] + offset[2],
  ];
  scene.entities.push(copy);
  const created = [copy.id];
  for (const child of scene.entities.filter((e) => e.parentId === rootId && e.id !== copy.id)) {
    created.push(...cloneEntityTree(ctx, scene, child.id, copy.id, [0, 0, 0]));
  }
  return created;
}

function descendants(scene: WorldScene, rootId: string): string[] {
  const out: string[] = [];
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    for (const child of scene.entities) {
      if (child.parentId === id) {
        out.push(child.id);
        stack.push(child.id);
      }
    }
  }
  return out;
}

function removeTracksFor(scene: WorldScene, ids: Set<string>): void {
  for (const tl of scene.timelines) tl.tracks = tl.tracks.filter((t) => !ids.has(t.targetId));
}

/* ---------------------------- cinematografía ---------------------------- */

const shotArgs = {
  sceneId: sceneArg(),
  subjectId: v
    .optional(v.id())
    .doc("Entidad protagonista del plano (edificio, personaje, objeto…)"),
  point: v.optional(v.vec3()).doc("Punto protagonista si no hay entidad"),
  otherId: v
    .optional(v.id())
    .doc(
      "Segundo sujeto: contraplano (over_shoulder), primer término (rack_focus) u origen (whip_pan)",
    ),
  duration: v
    .optional(v.number({ min: 0.5, max: 600 }))
    .doc("Segundos (por defecto, la duración típica del plano)"),
  lens: v
    .optional(v.number({ min: 8, max: 600 }))
    .doc("Focal en mm sobre sensor full-frame (14 gran angular … 135 tele)"),
  fStop: v
    .optional(v.number({ min: 0.7, max: 32 }))
    .doc("Diafragma: menor = menos profundidad de campo"),
  side: v.optional(v.enum(["left", "right"] as const)).doc("Lado del eje de acción"),
  intensity: v.optional(v.number({ min: 0.2, max: 3 })).doc("Amplitud del movimiento (1 = normal)"),
  aspect: v
    .optional(v.number({ min: 0, max: 4 }))
    .doc("Formato: 2.39 scope (por defecto), 1.85, 1.78; 0 = sin bandas"),
};

interface ShotRequest {
  sceneId?: string;
  subjectId?: string;
  point?: Vec3;
  otherId?: string;
  duration?: number;
  lens?: number;
  fStop?: number;
  side?: "left" | "right";
  intensity?: number;
  aspect?: number;
  /** The side is only a preference (sequences alternate sides but may flip to find a clear view). */
  autoSide?: boolean;
}

/** Plans a shot and writes it as a camera + spline keyframes. Shared by createShot and createCinematicSequence. */
function buildShot(
  ctx: OpContext,
  type: ShotType,
  req: ShotRequest,
  extra: { id?: string; name?: string; makeActive?: boolean },
) {
  const scene = req.subjectId
    ? locateEntity(ctx.project, req.subjectId).scene
    : findScene(ctx.project, req.sceneId);
  if (req.sceneId && req.sceneId !== scene.id)
    throw new OperationError(
      `La entidad "${req.subjectId}" no está en la escena "${req.sceneId}"`,
      [{ path: "subjectId", message: `pertenece a ${scene.id}` }],
    );
  let subject: Subject;
  if (req.subjectId) subject = subjectOf(scene, req.subjectId)!;
  else if (req.point) subject = subjectAtPoint(req.point);
  else
    throw new OperationError("El plano necesita un sujeto: subjectId o point", [
      { path: "subjectId", message: "indica subjectId o point" },
    ]);
  let secondary: Subject | null = null;
  if (req.otherId) {
    if (!scene.entities.some((e) => e.id === req.otherId))
      throw new OperationError(`La entidad "${req.otherId}" no existe en "${scene.id}"`, [
        { path: "otherId", message: "inexistente" },
      ]);
    secondary = subjectOf(scene, req.otherId);
  }
  // Tracking: follow the subject's own animation and write the camera into the same timeline.
  let followTimeline: Timeline | undefined;
  let path: ((t: number) => Vec3) | undefined;
  let duration = req.duration;
  if (type === "tracking" && req.subjectId) {
    followTimeline = scene.timelines.find((tl) =>
      tl.tracks.some(
        (t) =>
          t.targetType === "entity" && t.targetId === req.subjectId && t.property === "position",
      ),
    );
    const track = followTimeline?.tracks.find(
      (t) => t.targetType === "entity" && t.targetId === req.subjectId && t.property === "position",
    );
    if (followTimeline && track) {
      duration = duration ?? followTimeline.duration;
      const fallback = subject.base;
      path = (t) => {
        const p = evaluateTrack(track, t);
        return Array.isArray(p) ? [p[0], fallback[1], p[2]] : fallback;
      };
    }
  }
  const exclude = new Set([req.subjectId, req.otherId].filter((x): x is string => !!x));
  const plan = planClearShot(
    type,
    subject,
    {
      duration,
      lens: req.lens,
      fStop: req.fStop,
      side: req.side === "left" ? -1 : 1,
      intensity: req.intensity,
      aspect: req.aspect,
    },
    obstaclesOf(scene, exclude),
    secondary,
    path,
    { side: req.side !== undefined && !req.autoSide, intensity: req.intensity !== undefined },
  );
  const camera: CameraDef = {
    id: claimId(ctx, "cam", extra.id),
    name:
      extra.name ??
      `${plan.label}${req.subjectId ? ` · ${scene.entities.find((e) => e.id === req.subjectId)?.name ?? ""}` : ""}`.slice(
        0,
        120,
      ),
    position: plan.camera.position,
    target: plan.camera.target,
    fov: plan.camera.fov,
    near: 0.05,
    far: 3000,
    roll: plan.camera.roll,
    focusDistance: plan.camera.focusDistance,
    fStop: plan.camera.fStop,
    shake: plan.camera.shake,
    aspect: plan.camera.aspect,
  };
  scene.cameras.push(camera);
  if (extra.makeActive) scene.activeCameraId = camera.id;
  const timeline =
    followTimeline ??
    findOrCreateTimeline(
      ctx,
      scene,
      undefined,
      `Plano: ${camera.name}`.slice(0, 120),
      plan.duration,
    );
  const created: string[] = [camera.id];
  if (!followTimeline) created.push(timeline.id);
  const tracks = shotKeyframes(plan);
  for (const property of ["position", "target", "fov", "roll", "focusDistance"] as const) {
    for (const kf of tracks[property]) {
      const id = upsertKeyframe(ctx, timeline, "camera", camera.id, property, kf);
      if (id) created.push(id);
    }
  }
  return { scene, camera, timeline, plan, created };
}

export const OPERATIONS = {
  /* ------------------------------ escena ------------------------------ */
  createScene: defineOp({
    name: "createScene",
    category: "escena",
    summary:
      "Crea una escena nueva (con cámara, sol y cielo por defecto) y opcionalmente la activa.",
    args: v.object({
      id: v.optional(v.id()),
      name: v.name(),
      environment: v.optional(v.enum(ENVIRONMENT_PRESETS)),
      activate: v.optional(v.boolean()),
    }),
    apply(ctx, args) {
      const id = claimId(ctx, "scene", args.id);
      const camId = ctx.newId("cam");
      const sunId = ctx.newId("light");
      const skyId = ctx.newId("light");
      const env = environmentFromPreset(args.environment ?? "day");
      const scene: WorldScene = {
        id,
        name: args.name,
        environment: env,
        entities: [],
        cameras: [
          {
            id: camId,
            name: "Cámara principal",
            position: [18, 9, 28],
            target: [0, 3, 0],
            fov: 45,
            near: 0.1,
            far: 2000,
          },
        ],
        lights:
          args.environment === "interior"
            ? [
                {
                  id: sunId,
                  name: "Relleno",
                  type: "ambient",
                  color: "#ffe8c8",
                  groundColor: "#000000",
                  intensity: 0.25,
                  position: [0, 3, 0],
                  target: [0, 0, 0],
                  distance: 0,
                  angle: 30,
                  castShadow: false,
                  visible: true,
                },
              ]
            : [
                {
                  id: sunId,
                  name: "Sol",
                  type: "directional",
                  color: "#fff1dc",
                  groundColor: "#000000",
                  intensity: 2.2,
                  position: [40, 60, 25],
                  target: [0, 0, 0],
                  distance: 0,
                  angle: 30,
                  castShadow: true,
                  visible: true,
                },
                {
                  id: skyId,
                  name: "Cielo",
                  type: "hemisphere",
                  color: "#cfe0f0",
                  groundColor: "#5b5144",
                  intensity: 0.9,
                  position: [0, 50, 0],
                  target: [0, 0, 0],
                  distance: 0,
                  angle: 30,
                  castShadow: false,
                  visible: true,
                },
              ],
        timelines: [],
        activeCameraId: camId,
      };
      ctx.project.scenes.push(scene);
      if (args.activate !== false) ctx.project.activeSceneId = id;
      return {
        created: [id, ...scene.cameras.map((c) => c.id), ...scene.lights.map((l) => l.id)],
        touched: [],
      };
    },
  }),
  duplicateScene: defineOp({
    name: "duplicateScene",
    category: "escena",
    summary: "Duplica una escena completa (entidades, cámaras, luces, animaciones) con ids nuevos.",
    args: v.object({
      sceneId: v.id(),
      name: v.optional(v.name()),
      activate: v.optional(v.boolean()),
    }),
    apply(ctx, args) {
      const source = findScene(ctx.project, args.sceneId);
      const map = new Map<string, string>();
      const remap = (id: string, prefix: string) => {
        const next = ctx.newId(prefix);
        map.set(id, next);
        return next;
      };
      const copy = JSON.parse(JSON.stringify(source)) as WorldScene;
      copy.id = remap(source.id, "scene");
      copy.name = args.name ?? `${source.name} (copia)`;
      copy.entities.forEach((e) => (e.id = remap(e.id, e.kind === "group" ? "grp" : "ent")));
      copy.entities.forEach(
        (e) => (e.parentId = e.parentId === null ? null : (map.get(e.parentId) ?? null)),
      );
      copy.cameras.forEach((c) => (c.id = remap(c.id, "cam")));
      copy.lights.forEach((l) => (l.id = remap(l.id, "light")));
      copy.timelines.forEach((t) => {
        t.id = remap(t.id, "tl");
        t.tracks.forEach((k) => {
          k.id = ctx.newId("trk");
          k.targetId = map.get(k.targetId) ?? k.targetId;
        });
      });
      copy.activeCameraId =
        copy.activeCameraId === null ? null : (map.get(copy.activeCameraId) ?? null);
      ctx.project.scenes.push(copy);
      if (args.activate) ctx.project.activeSceneId = copy.id;
      return { created: [copy.id], touched: [source.id] };
    },
  }),
  renameScene: defineOp({
    name: "renameScene",
    category: "escena",
    summary: "Cambia el nombre de una escena.",
    args: v.object({ sceneId: v.id(), name: v.name() }),
    apply(ctx, args) {
      findScene(ctx.project, args.sceneId).name = args.name;
      return { created: [], touched: [args.sceneId] };
    },
  }),
  deleteScene: defineOp({
    name: "deleteScene",
    category: "escena",
    summary:
      "Elimina una escena (no se puede eliminar la última). Quita también los planos de secuencia que la usan.",
    args: v.object({ sceneId: v.id() }),
    apply(ctx, args) {
      findScene(ctx.project, args.sceneId);
      if (ctx.project.scenes.length === 1)
        throw new OperationError("No se puede eliminar la única escena del proyecto");
      ctx.project.scenes = ctx.project.scenes.filter((s) => s.id !== args.sceneId);
      ctx.project.sequences.forEach(
        (q) => (q.shots = q.shots.filter((s) => s.sceneId !== args.sceneId)),
      );
      if (ctx.project.activeSceneId === args.sceneId)
        ctx.project.activeSceneId = ctx.project.scenes[0].id;
      return { created: [], touched: [args.sceneId] };
    },
  }),
  setActiveScene: defineOp({
    name: "setActiveScene",
    category: "escena",
    summary: "Activa una escena (las operaciones sin sceneId actúan sobre ella).",
    args: v.object({ sceneId: v.id() }),
    apply(ctx, args) {
      findScene(ctx.project, args.sceneId);
      ctx.project.activeSceneId = args.sceneId;
      return { created: [], touched: [args.sceneId] };
    },
  }),
  setEnvironment: defineOp({
    name: "setEnvironment",
    category: "escena",
    summary: "Configura cielo, niebla, exposición y suelo de una escena (createEnvironment).",
    args: v.object({ sceneId: sceneArg(), ...environmentPatch }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const { sceneId: _s, preset, ...rest } = args;
      if (preset) scene.environment = environmentFromPreset(preset);
      Object.assign(scene.environment, rest);
      return { created: [], touched: [scene.id] };
    },
  }),
  setProjectInfo: defineOp({
    name: "setProjectInfo",
    category: "escena",
    summary: "Cambia nombre y descripción del mundo.",
    args: v.object({
      name: v.optional(v.name()),
      description: v.optional(v.string({ max: 5000 })),
    }),
    apply(ctx, args) {
      if (args.name !== undefined) ctx.project.name = args.name;
      if (args.description !== undefined) ctx.project.description = args.description;
      return { created: [], touched: [ctx.project.id] };
    },
  }),

  /* --------------------------- construcción --------------------------- */
  createBuilding: defineOp({
    name: "createBuilding",
    category: "construccion",
    summary:
      "Crea un edificio procedural. assetId toma los valores por defecto de la biblioteca; el resto los sobrescribe.",
    args: v.object({
      ...placement,
      assetId: v.optional(v.id()),
      ...buildingParamPatch,
      material: v.optional(materialPatch),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const asset = args.assetId ? requireAsset(args.assetId, "building") : undefined;
      const {
        sceneId: _s,
        id: _i,
        name,
        position: _p,
        rotation: _r,
        scale: _c,
        parentId: _pa,
        tags: _t,
        assetId: _a,
        material,
        ...patch
      } = args;
      const params: BuildingParams = { ...BUILDING_DEFAULTS, ...(asset?.building ?? {}), ...patch };
      const base = baseFields(
        ctx,
        scene,
        args,
        "bld",
        name ?? asset?.name ?? "Edificio",
        withMaterial(defaultMaterial("#ffffff"), material),
      );
      return insert(scene, { ...base, kind: "building", params });
    },
  }),
  createStreet: defineOp({
    name: "createStreet",
    category: "construccion",
    summary:
      "Crea una calle (calzada + aceras + bordillos) a lo largo del eje Z local. Gírala con rotation para orientarla.",
    args: v.object({
      ...placement,
      assetId: v.optional(v.id()),
      ...streetParamPatch,
      material: v.optional(materialPatch),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const asset = args.assetId ? requireAsset(args.assetId, "street") : undefined;
      const {
        sceneId: _s,
        id: _i,
        name,
        position: _p,
        rotation: _r,
        scale: _c,
        parentId: _pa,
        tags: _t,
        assetId: _a,
        material,
        ...patch
      } = args;
      const params: StreetParams = { ...STREET_DEFAULTS, ...(asset?.street ?? {}), ...patch };
      const base = baseFields(
        ctx,
        scene,
        args,
        "str",
        name ?? asset?.name ?? "Calle",
        withMaterial(defaultMaterial("#ffffff"), material),
      );
      return insert(scene, { ...base, kind: "street", params });
    },
  }),
  createRoom: defineOp({
    name: "createRoom",
    category: "construccion",
    summary: "Crea una sala interior (suelo, muros con huecos de puerta y techo opcional).",
    args: v.object({
      ...placement,
      assetId: v.optional(v.id()),
      ...roomParamPatch,
      material: v.optional(materialPatch),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const asset = args.assetId ? requireAsset(args.assetId, "room") : undefined;
      const {
        sceneId: _s,
        id: _i,
        name,
        position: _p,
        rotation: _r,
        scale: _c,
        parentId: _pa,
        tags: _t,
        assetId: _a,
        material,
        doors,
        ...patch
      } = args;
      const params: RoomParams = { ...ROOM_DEFAULTS, ...(asset?.room ?? {}), ...patch };
      params.doors = doors
        ? normalizeDoors(doors)
        : (asset?.room?.doors ?? []).map((d) => ({ ...d }));
      validateRoomDoors(params);
      const base = baseFields(
        ctx,
        scene,
        args,
        "room",
        name ?? asset?.name ?? "Sala",
        withMaterial(defaultMaterial("#ffffff"), material),
      );
      return insert(scene, { ...base, kind: "room", params });
    },
  }),
  createTerrain: defineOp({
    name: "createTerrain",
    category: "construccion",
    summary: "Crea un terreno plano (plaza, explanada, campo).",
    args: v.object({
      ...placement,
      width: v.optional(v.number({ min: 1, max: 5000 })),
      depth: v.optional(v.number({ min: 1, max: 5000 })),
      surface: v.optional(v.enum(SURFACE_TEXTURES)),
      color: v.optional(v.color()),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const params = {
        width: args.width ?? 60,
        depth: args.depth ?? 60,
        surface: args.surface ?? "dirt",
        color: args.color ?? "#7a6e5c",
      };
      const base = baseFields(
        ctx,
        scene,
        args,
        "ter",
        args.name ?? "Terreno",
        defaultMaterial("#ffffff"),
      );
      return insert(scene, { ...base, kind: "terrain", params });
    },
  }),
  createObject: defineOp({
    name: "createObject",
    category: "construccion",
    summary: "Coloca un objeto de la biblioteca (farolas, vehículos, muebles, atrezo...).",
    args: v.object({ ...placement, assetId: v.id(), material: v.optional(materialPatch) }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const asset = requireAsset(args.assetId, "object");
      const base = baseFields(
        ctx,
        scene,
        args,
        "obj",
        args.name ?? asset.name,
        withMaterial(defaultMaterial("#ffffff"), args.material),
      );
      return insert(scene, { ...base, kind: "object", params: { assetId: asset.id } });
    },
  }),
  importModel: defineOp({
    name: "importModel",
    category: "construccion",
    summary:
      "Importa un modelo 3D glTF/GLB (data: URI, ruta /models/... servida por el proyecto, o URL http(s)).",
    args: v.object({
      ...placement,
      uri: v.string({ min: 1, max: 60_000_000, pattern: MODEL_URI }),
      format: v.optional(v.enum(["glb", "gltf"] as const)),
      assetId: v.optional(v.string({ max: 64 })),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const format = args.format ?? (/\.gltf($|\?)|gltf\+json/.test(args.uri) ? "gltf" : "glb");
      const base = baseFields(
        ctx,
        scene,
        args,
        "mdl",
        args.name ?? "Modelo importado",
        defaultMaterial("#ffffff"),
      );
      return insert(scene, {
        ...base,
        kind: "model",
        params: { uri: args.uri, format, assetId: args.assetId ?? "" },
      });
    },
  }),
  createImage: defineOp({
    name: "createImage",
    category: "construccion",
    summary:
      "Coloca una imagen en el mundo: recorte que mira a cámara (billboard), panel vertical (upright) o calcomanía en el suelo (ground).",
    args: v.object({
      ...placement,
      uri: v
        .string({ min: 1, max: IMAGE_URI_MAX, pattern: IMAGE_URI })
        .doc("PNG/JPEG/WebP/GIF como data: URI (base64), ruta /images/archivo.png o URL http(s)"),
      width: v.optional(v.number({ min: 0.05, max: 500 })).doc("Ancho en metros (por defecto 2)"),
      height: v
        .optional(v.number({ min: 0.05, max: 500 }))
        .doc("Alto en metros (en modo ground, fondo en Z); por defecto, el del ancho"),
      mode: v.optional(v.enum(IMAGE_MODES)).doc("billboard (por defecto), upright o ground"),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const width = args.width ?? 2;
      const params = {
        uri: args.uri,
        width,
        height: args.height ?? width,
        mode: args.mode ?? "billboard",
      };
      const base = baseFields(
        ctx,
        scene,
        args,
        "img",
        args.name ?? "Imagen",
        defaultMaterial("#ffffff"),
      );
      return insert(scene, { ...base, kind: "image", params });
    },
  }),
  createCharacter: defineOp({
    name: "createCharacter",
    category: "construccion",
    summary: "Crea un personaje 2D (billboard siempre orientado a cámara) en el mundo 3D.",
    args: v.object({
      ...placement,
      assetId: v.id(),
      height: v.optional(v.number({ min: 0.3, max: 10 })),
      color: v.optional(v.color()),
      imageUri: v.optional(
        v.string({
          max: 20_000_000,
          pattern: /^(data:image\/(png|webp|jpeg);base64,|\/characters\/|characters\/)/,
        }),
      ),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const asset = requireAsset(args.assetId, "character");
      const params = {
        assetId: asset.id,
        height: args.height ?? asset.character?.height ?? 1.75,
        color: args.color ?? asset.character?.color ?? "#333333",
        imageUri: args.imageUri ?? "",
      };
      const base = baseFields(
        ctx,
        scene,
        args,
        "chr",
        args.name ?? asset.name,
        defaultMaterial("#ffffff"),
      );
      return insert(scene, { ...base, kind: "character", params });
    },
  }),

  /* ----------------------------- entidades ----------------------------- */
  updateEntity: defineOp({
    name: "updateEntity",
    category: "entidades",
    summary:
      "Modifica nombre, transformación, material, visibilidad o parámetros de cualquier entidad.",
    args: v.object({
      entityId: v.id(),
      name: v.optional(v.name()),
      position: vec3(),
      rotation: v.optional(v.vec3({ min: -36_000, max: 36_000 })),
      scale: v.optional(v.vec3({ min: 0.001, max: 1000 })),
      material: v.optional(materialPatch),
      visible: v.optional(v.boolean()),
      locked: v.optional(v.boolean()),
      tags: v.optional(v.array(v.string({ max: 40 }), { max: 32 })),
      parentId: v.optional(v.nullable(v.id())),
      params: v
        .optional(
          v.object(
            {
              ...buildingParamPatch,
              ...streetParamPatch,
              ...roomParamPatch,
              assetId: v.optional(v.id()),
              width: v.optional(v.number({ min: 0.05, max: 500 })),
              height: v.optional(v.number({ min: 0.05, max: 500 })),
              color: v.optional(v.color()),
              surface: v.optional(v.enum(SURFACE_TEXTURES)),
              imageUri: v.optional(v.string({ max: 20_000_000 })),
              uri: v.optional(v.string({ min: 1, max: IMAGE_URI_MAX, pattern: IMAGE_URI })),
              mode: v.optional(v.enum(IMAGE_MODES)),
            },
            { strict: true },
          ),
        )
        .doc("Parámetros específicos del tipo; sólo se aceptan los que el tipo de entidad posee"),
    }),
    apply(ctx, args) {
      const { scene, entity } = locateEntity(ctx.project, args.entityId);
      if (args.name !== undefined) entity.name = args.name;
      if (args.position) entity.transform.position = [...args.position];
      if (args.rotation) entity.transform.rotation = [...args.rotation];
      if (args.scale) entity.transform.scale = [...args.scale];
      if (args.material) entity.material = { ...entity.material, ...args.material };
      if (args.visible !== undefined) entity.visible = args.visible;
      if (args.locked !== undefined) entity.locked = args.locked;
      if (args.tags) entity.tags = [...args.tags];
      if (args.parentId !== undefined) {
        const parent = checkParent(scene, args.parentId);
        if (parent && (parent === entity.id || descendants(scene, entity.id).includes(parent))) {
          throw new OperationError("Un grupo no puede contenerse a sí mismo", [
            { path: "parentId", message: "ciclo" },
          ]);
        }
        entity.parentId = parent;
      }
      if (args.params) {
        const params = entity.params as Record<string, unknown>;
        for (const [key, value] of Object.entries(args.params)) {
          if (!(key in params)) {
            throw new OperationError(`La entidad ${entity.kind} no tiene el parámetro "${key}"`, [
              {
                path: `params.${key}`,
                message: `parámetros válidos: ${Object.keys(params).join(", ") || "(ninguno)"}`,
              },
            ]);
          }
          params[key] =
            key === "doors" && Array.isArray(value)
              ? normalizeDoors(value as Infer<typeof doorSchema>[])
              : value;
        }
        if (entity.kind === "object" && args.params.assetId)
          requireAsset(entity.params.assetId, "object");
        if (entity.kind === "character" && args.params.assetId)
          requireAsset(entity.params.assetId, "character");
        if (entity.kind === "room") validateRoomDoors(entity.params);
        // The patch is shared by every kind; the entity's own schema has the last word.
        const issues: Issue[] = [];
        if (entity.kind !== "image")
          for (const key of ["width", "height"] as const) {
            const n = (args.params as Record<string, unknown>)[key];
            const min = key === "width" ? 1 : 0.3;
            if (typeof n === "number" && n < min)
              issues.push({ path: `params.${key}`, message: `mínimo ${min} para ${entity.kind}` });
          }
        entitySchema.parse(entity, "", issues);
        if (issues.length)
          throw new OperationError(`Parámetros no válidos para ${entity.kind}`, issues);
      }
      return { created: [], touched: [entity.id] };
    },
  }),
  placeCharacter: defineOp({
    name: "placeCharacter",
    category: "entidades",
    summary: "Mueve/orienta un personaje existente (atajo de updateEntity para personajes).",
    args: v.object({
      entityId: v.id(),
      position: v.vec3(),
      facing: v
        .optional(v.number({ min: -360, max: 360 }))
        .doc("Orientación en grados alrededor de Y"),
    }),
    apply(ctx, args) {
      const { entity } = locateEntity(ctx.project, args.entityId);
      if (entity.kind !== "character")
        throw new OperationError(`"${args.entityId}" no es un personaje`, [
          { path: "entityId", message: `es ${entity.kind}` },
        ]);
      entity.transform.position = [...args.position];
      if (args.facing !== undefined) entity.transform.rotation = [0, args.facing, 0];
      return { created: [], touched: [entity.id] };
    },
  }),
  deleteEntity: defineOp({
    name: "deleteEntity",
    category: "entidades",
    summary: "Elimina una entidad (si es un grupo, también sus hijos) y sus pistas de animación.",
    args: v.object({ entityId: v.id() }),
    apply(ctx, args) {
      const { scene } = locateEntity(ctx.project, args.entityId);
      const removed = new Set([args.entityId, ...descendants(scene, args.entityId)]);
      scene.entities = scene.entities.filter((e) => !removed.has(e.id));
      removeTracksFor(scene, removed);
      return { created: [], touched: [...removed] };
    },
  }),
  duplicateEntity: defineOp({
    name: "duplicateEntity",
    category: "entidades",
    summary: "Duplica una entidad (y sus hijos si es un grupo), desplazada por offset.",
    args: v.object({ entityId: v.id(), offset: vec3() }),
    apply(ctx, args) {
      const { scene, entity } = locateEntity(ctx.project, args.entityId);
      return {
        created: cloneEntityTree(ctx, scene, entity.id, entity.parentId, args.offset ?? [2, 0, 2]),
        touched: [entity.id],
      };
    },
  }),
  groupEntities: defineOp({
    name: "groupEntities",
    category: "entidades",
    summary: "Agrupa entidades de la misma escena bajo un grupo nuevo situado en su centro.",
    args: v.object({
      entityIds: v.array(v.id(), { min: 1, max: 5000 }),
      name: v.optional(v.name()),
      id: v.optional(v.id()),
    }),
    apply(ctx, args) {
      const located = args.entityIds.map((id) => locateEntity(ctx.project, id));
      const scene = located[0].scene;
      if (located.some((l) => l.scene !== scene))
        throw new OperationError("Todas las entidades deben estar en la misma escena");
      const center: Vec3 = [0, 0, 0];
      located.forEach(({ entity }) =>
        entity.transform.position.forEach((c, i) => (center[i] += c / located.length)),
      );
      center[1] = 0;
      const groupId = claimId(ctx, "grp", args.id);
      const commonParent = located.every((l) => l.entity.parentId === located[0].entity.parentId)
        ? located[0].entity.parentId
        : null;
      scene.entities.push({
        id: groupId,
        name: args.name ?? "Grupo",
        kind: "group",
        parentId: commonParent,
        transform: { position: center, rotation: [0, 0, 0], scale: [1, 1, 1] },
        material: defaultMaterial(),
        visible: true,
        locked: false,
        tags: [],
        params: {},
      });
      // Children keep their world placement: positions become relative to the group.
      for (const { entity } of located) {
        entity.parentId = groupId;
        entity.transform.position = [
          entity.transform.position[0] - center[0],
          entity.transform.position[1] - center[1],
          entity.transform.position[2] - center[2],
        ];
      }
      return { created: [groupId], touched: args.entityIds };
    },
  }),
  ungroup: defineOp({
    name: "ungroup",
    category: "entidades",
    summary: "Deshace un grupo; los hijos pasan al padre del grupo conservando su posición.",
    args: v.object({ groupId: v.id() }),
    apply(ctx, args) {
      const { scene, entity } = locateEntity(ctx.project, args.groupId);
      if (entity.kind !== "group") throw new OperationError(`"${args.groupId}" no es un grupo`);
      const offset = entity.transform.position;
      const children = scene.entities.filter((e) => e.parentId === entity.id);
      for (const child of children) {
        child.parentId = entity.parentId;
        child.transform.position = [
          child.transform.position[0] + offset[0],
          child.transform.position[1] + offset[1],
          child.transform.position[2] + offset[2],
        ];
      }
      scene.entities = scene.entities.filter((e) => e.id !== entity.id);
      removeTracksFor(scene, new Set([entity.id]));
      return { created: [], touched: [entity.id, ...children.map((c) => c.id)] };
    },
  }),

  /* ------------------------------ cámaras ------------------------------ */
  createCamera: defineOp({
    name: "createCamera",
    category: "camaras",
    summary:
      "Crea una cámara (posición + punto de mira + fov). makeActive la convierte en la cámara de la escena.",
    args: v.object({
      sceneId: sceneArg(),
      id: v.optional(v.id()),
      ...cameraPatch,
      makeActive: v.optional(v.boolean()),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const camera: CameraDef = {
        id: claimId(ctx, "cam", args.id),
        name: args.name ?? `Cámara ${scene.cameras.length + 1}`,
        position: args.position ?? [10, 1.6, 10],
        target: args.target ?? [0, 1.6, 0],
        fov: args.fov ?? 45,
        near: args.near ?? 0.1,
        far: args.far ?? 2000,
      };
      for (const key of ["roll", "focusDistance", "fStop", "shake", "aspect"] as const)
        if (args[key] !== undefined) camera[key] = args[key];
      scene.cameras.push(camera);
      if (args.makeActive) scene.activeCameraId = camera.id;
      return { created: [camera.id], touched: [] };
    },
  }),
  updateCamera: defineOp({
    name: "updateCamera",
    category: "camaras",
    summary: "Modifica una cámara existente.",
    args: v.object({ cameraId: v.id(), ...cameraPatch }),
    apply(ctx, args) {
      const { camera } = locateCamera(ctx.project, args.cameraId);
      const { cameraId: _c, ...patch } = args;
      Object.assign(camera, patch);
      return { created: [], touched: [camera.id] };
    },
  }),
  setActiveCamera: defineOp({
    name: "setActiveCamera",
    category: "camaras",
    summary: "Elige la cámara activa de su escena.",
    args: v.object({ cameraId: v.id() }),
    apply(ctx, args) {
      const { scene, camera } = locateCamera(ctx.project, args.cameraId);
      scene.activeCameraId = camera.id;
      return { created: [], touched: [camera.id] };
    },
  }),
  deleteCamera: defineOp({
    name: "deleteCamera",
    category: "camaras",
    summary: "Elimina una cámara, sus pistas y los planos que la usan.",
    args: v.object({ cameraId: v.id() }),
    apply(ctx, args) {
      const { scene } = locateCamera(ctx.project, args.cameraId);
      scene.cameras = scene.cameras.filter((c) => c.id !== args.cameraId);
      if (scene.activeCameraId === args.cameraId)
        scene.activeCameraId = scene.cameras[0]?.id ?? null;
      removeTracksFor(scene, new Set([args.cameraId]));
      ctx.project.sequences.forEach(
        (q) => (q.shots = q.shots.filter((s) => s.cameraId !== args.cameraId)),
      );
      return { created: [], touched: [args.cameraId] };
    },
  }),
  animateCamera: defineOp({
    name: "animateCamera",
    category: "animacion",
    summary:
      'Anima una cámara con keyframes (position, target, fov, roll, focusDistance). Crea la línea de tiempo si no existe. easing "spline" = trayectoria suave Catmull-Rom.',
    args: v.object({
      cameraId: v.id(),
      timelineId: v.optional(v.id()),
      timelineName: v.optional(v.name()),
      easing: v.optional(v.enum(EASINGS)),
      keyframes: v.array(keyframeArg, { min: 1, max: 1000 }),
    }),
    apply(ctx, args) {
      const { scene, camera } = locateCamera(ctx.project, args.cameraId);
      const maxTime = Math.max(...args.keyframes.map((k) => k.time));
      const timeline = findOrCreateTimeline(
        ctx,
        scene,
        args.timelineId,
        args.timelineName ?? `Movimiento ${camera.name}`,
        maxTime,
      );
      const createdTracks = applyKeyframes(
        ctx,
        timeline,
        "camera",
        camera.id,
        args.keyframes,
        ["position", "target", "fov", "roll", "focusDistance"],
        args.easing ?? "easeInOut",
      );
      const isNew = !args.timelineId || timeline.id === args.timelineId;
      return {
        created: isNew ? [timeline.id, ...createdTracks] : createdTracks,
        touched: [camera.id],
      };
    },
  }),

  /* ---------------------------- cinematografía ---------------------------- */
  createShot: defineOp({
    name: "createShot",
    category: "camaras",
    summary:
      "Crea un plano de cine completo (cámara + movimiento suave + objetivo + foco + formato). type: " +
      SHOT_TYPE_IDS.join(", ") +
      ". Ej.: crane_up = grúa, worms_eye = cámara subterránea a ras de suelo, dolly_zoom = efecto vértigo.",
    args: v.object({
      type: v.enum(SHOT_TYPE_IDS),
      id: v.optional(v.id()),
      name: v.optional(v.name()),
      makeActive: v.optional(v.boolean()),
      ...shotArgs,
    }),
    apply(ctx, args) {
      const { type, id, name, makeActive, ...req } = args;
      const { created, camera } = buildShot(ctx, type, req, {
        id,
        name,
        makeActive: makeActive ?? true,
      });
      return { created, touched: [camera.id] };
    },
  }),
  createCinematicSequence: defineOp({
    name: "createCinematicSequence",
    category: "secuencias",
    summary:
      "Monta una secuencia de varios planos de cine alrededor de un sujeto. style: epic (dron, grúa, subterránea, travelling…), documentary, thriller (holandés, vértigo, foco…) o intimate; o shots con la lista de tipos.",
    args: v.object({
      id: v.optional(v.id()),
      name: v.optional(v.name()),
      style: v.optional(v.enum(["epic", "documentary", "thriller", "intimate"] as const)),
      shots: v.optional(v.array(v.enum(SHOT_TYPE_IDS), { min: 1, max: 40 })),
      ...shotArgs,
    }),
    apply(ctx, args) {
      const { id, name, style, shots, duration, ...req } = args;
      const types = shots ?? SEQUENCE_PRESETS[style ?? "epic"];
      const created: string[] = [];
      const seqShots = types.map((type, i) => {
        const side = req.side ?? (i % 2 === 0 ? "right" : "left");
        const built = buildShot(
          ctx,
          type,
          {
            ...req,
            side,
            autoSide: req.side === undefined,
            duration: duration ?? shotInfo(type).duration,
          },
          { makeActive: i === 0 },
        );
        created.push(...built.created);
        return {
          id: ctx.newId("shot"),
          sceneId: built.scene.id,
          cameraId: built.camera.id,
          timelineId: built.timeline.id,
          duration: built.plan.duration,
        };
      });
      const seqId = claimId(ctx, "seq", id);
      ctx.project.sequences.push({
        id: seqId,
        name: name ?? `Secuencia ${style ?? "cine"}`,
        shots: seqShots,
      });
      return { created: [...created, seqId, ...seqShots.map((s) => s.id)], touched: [] };
    },
  }),

  /* ------------------------------- luces ------------------------------- */
  createLight: defineOp({
    name: "createLight",
    category: "luces",
    summary: "Crea una luz (directional, point, spot, ambient, hemisphere).",
    args: v.object({
      sceneId: sceneArg(),
      id: v.optional(v.id()),
      type: v.enum(LIGHT_TYPES),
      ...lightPatch,
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const light: LightDef = {
        id: claimId(ctx, "light", args.id),
        name: args.name ?? `Luz ${args.type}`,
        type: args.type,
        color: args.color ?? "#ffe2b0",
        groundColor: args.groundColor ?? "#3a3328",
        intensity: args.intensity ?? (args.type === "point" || args.type === "spot" ? 20 : 1),
        position: args.position ?? [0, 4, 0],
        target: args.target ?? [0, 0, 0],
        distance: args.distance ?? (args.type === "point" || args.type === "spot" ? 15 : 0),
        angle: args.angle ?? 35,
        castShadow: args.castShadow ?? false,
        visible: args.visible ?? true,
      };
      scene.lights.push(light);
      return { created: [light.id], touched: [] };
    },
  }),
  updateLight: defineOp({
    name: "updateLight",
    category: "luces",
    summary: "Modifica una luz existente.",
    args: v.object({ lightId: v.id(), type: v.optional(v.enum(LIGHT_TYPES)), ...lightPatch }),
    apply(ctx, args) {
      const { light } = locateLight(ctx.project, args.lightId);
      const { lightId: _l, ...patch } = args;
      Object.assign(light, patch);
      return { created: [], touched: [light.id] };
    },
  }),
  deleteLight: defineOp({
    name: "deleteLight",
    category: "luces",
    summary: "Elimina una luz y sus pistas.",
    args: v.object({ lightId: v.id() }),
    apply(ctx, args) {
      const { scene } = locateLight(ctx.project, args.lightId);
      scene.lights = scene.lights.filter((l) => l.id !== args.lightId);
      removeTracksFor(scene, new Set([args.lightId]));
      return { created: [], touched: [args.lightId] };
    },
  }),

  /* ----------------------------- animación ----------------------------- */
  createTimeline: defineOp({
    name: "createTimeline",
    category: "animacion",
    summary: "Crea una línea de tiempo vacía.",
    args: v.object({
      sceneId: sceneArg(),
      id: v.optional(v.id()),
      name: v.name(),
      duration: v.number({ min: 0.1, max: 36_000 }),
    }),
    apply(ctx, args) {
      const scene = findScene(ctx.project, args.sceneId);
      const timeline: Timeline = {
        id: claimId(ctx, "tl", args.id),
        name: args.name,
        duration: args.duration,
        tracks: [],
      };
      scene.timelines.push(timeline);
      return { created: [timeline.id], touched: [] };
    },
  }),
  animateEntity: defineOp({
    name: "animateEntity",
    category: "animacion",
    summary:
      "Anima una entidad (position, rotation, scale) con keyframes; p.ej. personajes caminando.",
    args: v.object({
      entityId: v.id(),
      timelineId: v.optional(v.id()),
      timelineName: v.optional(v.name()),
      easing: v.optional(v.enum(EASINGS)),
      keyframes: v.array(keyframeArg, { min: 1, max: 1000 }),
    }),
    apply(ctx, args) {
      const { scene, entity } = locateEntity(ctx.project, args.entityId);
      const maxTime = Math.max(...args.keyframes.map((k) => k.time));
      const timeline = findOrCreateTimeline(
        ctx,
        scene,
        args.timelineId,
        args.timelineName ?? "Animación",
        maxTime,
      );
      const createdTracks = applyKeyframes(
        ctx,
        timeline,
        "entity",
        entity.id,
        args.keyframes,
        ["position", "rotation", "scale"],
        args.easing ?? "linear",
      );
      return {
        created: [timeline.id, ...createdTracks].filter((id, i, all) => all.indexOf(id) === i),
        touched: [entity.id],
      };
    },
  }),
  animateLight: defineOp({
    name: "animateLight",
    category: "animacion",
    summary: "Anima una luz (position, target, intensity).",
    args: v.object({
      lightId: v.id(),
      timelineId: v.optional(v.id()),
      timelineName: v.optional(v.name()),
      easing: v.optional(v.enum(EASINGS)),
      keyframes: v.array(keyframeArg, { min: 1, max: 1000 }),
    }),
    apply(ctx, args) {
      const { scene, light } = locateLight(ctx.project, args.lightId);
      const maxTime = Math.max(...args.keyframes.map((k) => k.time));
      const timeline = findOrCreateTimeline(
        ctx,
        scene,
        args.timelineId,
        args.timelineName ?? "Animación de luz",
        maxTime,
      );
      const createdTracks = applyKeyframes(
        ctx,
        timeline,
        "light",
        light.id,
        args.keyframes,
        ["position", "target", "intensity"],
        args.easing ?? "linear",
      );
      return { created: createdTracks, touched: [light.id, timeline.id] };
    },
  }),
  updateTimeline: defineOp({
    name: "updateTimeline",
    category: "animacion",
    summary: "Renombra una línea de tiempo o cambia su duración.",
    args: v.object({
      timelineId: v.id(),
      name: v.optional(v.name()),
      duration: v.optional(v.number({ min: 0.1, max: 36_000 })),
    }),
    apply(ctx, args) {
      for (const scene of ctx.project.scenes) {
        const tl = scene.timelines.find((t) => t.id === args.timelineId);
        if (tl) {
          if (args.name) tl.name = args.name;
          if (args.duration) tl.duration = args.duration;
          return { created: [], touched: [tl.id] };
        }
      }
      throw new OperationError(`La línea de tiempo "${args.timelineId}" no existe`);
    },
  }),
  deleteTimeline: defineOp({
    name: "deleteTimeline",
    category: "animacion",
    summary: "Elimina una línea de tiempo.",
    args: v.object({ timelineId: v.id() }),
    apply(ctx, args) {
      for (const scene of ctx.project.scenes) {
        if (scene.timelines.some((t) => t.id === args.timelineId)) {
          scene.timelines = scene.timelines.filter((t) => t.id !== args.timelineId);
          ctx.project.sequences.forEach((q) =>
            q.shots.forEach((s) => s.timelineId === args.timelineId && (s.timelineId = null)),
          );
          return { created: [], touched: [args.timelineId] };
        }
      }
      throw new OperationError(`La línea de tiempo "${args.timelineId}" no existe`);
    },
  }),

  /* ----------------------------- secuencias ----------------------------- */
  createSequence: defineOp({
    name: "createSequence",
    category: "secuencias",
    summary:
      "Crea una secuencia cinematográfica: lista ordenada de planos (escena + cámara + línea de tiempo + duración).",
    args: v.object({
      id: v.optional(v.id()),
      name: v.name(),
      shots: v.array(
        v.object({
          sceneId: v.optional(v.id()),
          cameraId: v.id(),
          timelineId: v.optional(v.nullable(v.id())),
          duration: v.number({ min: 0.1, max: 36_000 }),
        }),
        { max: 1000 },
      ),
    }),
    apply(ctx, args) {
      const id = claimId(ctx, "seq", args.id);
      const shots = args.shots.map((shot, i) => {
        const { scene, camera } = locateCamera(ctx.project, shot.cameraId);
        if (shot.sceneId && shot.sceneId !== scene.id) {
          throw new OperationError(
            `La cámara "${camera.id}" no pertenece a la escena "${shot.sceneId}"`,
            [{ path: `shots[${i}].cameraId`, message: `pertenece a ${scene.id}` }],
          );
        }
        const timelineId = shot.timelineId ?? null;
        if (timelineId && !scene.timelines.some((t) => t.id === timelineId)) {
          throw new OperationError(
            `La línea de tiempo "${timelineId}" no existe en "${scene.id}"`,
            [{ path: `shots[${i}].timelineId`, message: "inexistente" }],
          );
        }
        return {
          id: ctx.newId("shot"),
          sceneId: scene.id,
          cameraId: camera.id,
          timelineId,
          duration: shot.duration,
        };
      });
      ctx.project.sequences.push({ id, name: args.name, shots });
      return { created: [id, ...shots.map((s) => s.id)], touched: [] };
    },
  }),
  deleteSequence: defineOp({
    name: "deleteSequence",
    category: "secuencias",
    summary: "Elimina una secuencia.",
    args: v.object({ sequenceId: v.id() }),
    apply(ctx, args) {
      if (!ctx.project.sequences.some((q) => q.id === args.sequenceId))
        throw new OperationError(`La secuencia "${args.sequenceId}" no existe`);
      ctx.project.sequences = ctx.project.sequences.filter((q) => q.id !== args.sequenceId);
      return { created: [], touched: [args.sequenceId] };
    },
  }),
};

/** Defines each operation with its own argument type (keeps `apply` strongly typed). */
type Ops = typeof OPERATIONS;
export type OperationName = keyof Ops;
export type OperationArgs<N extends OperationName> = Infer<Ops[N]["args"]>;
export type Operation = {
  [N in OperationName]: { op: N; args: OperationArgs<N>; as?: string };
}[OperationName];

export const OPERATION_NAMES = Object.keys(OPERATIONS) as OperationName[];

export function isOperationName(name: unknown): name is OperationName {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(OPERATIONS, name);
}

export interface OperationDescription {
  name: OperationName;
  category: string;
  summary: string;
  args: JsonSchema;
}

export function describeOperations(): OperationDescription[] {
  return OPERATION_NAMES.map((name) => {
    const def: OpDef<Schema<unknown>> = OPERATIONS[name] as unknown as OpDef<Schema<unknown>>;
    return { name, category: def.category, summary: def.summary, args: def.args.describe() };
  });
}

/** Validates raw args for an operation name. Returns parsed args or issues. */
export function validateOperation(
  op: unknown,
  args: unknown,
): { ok: true; operation: Operation } | { ok: false; issues: Issue[] } {
  if (!isOperationName(op)) {
    return {
      ok: false,
      issues: [
        {
          path: "op",
          message: `operación desconocida ${JSON.stringify(op)}; disponibles: ${OPERATION_NAMES.join(", ")}`,
        },
      ],
    };
  }
  const def = OPERATIONS[op] as unknown as OpDef<Schema<unknown>>;
  const issues: Issue[] = [];
  const parsed = def.args.parse(args ?? {}, "args", issues);
  if (issues.length || parsed === undefined) return { ok: false, issues };
  return { ok: true, operation: { op, args: parsed } as Operation };
}

export function runOperation(ctx: OpContext, operation: Operation): OpResult {
  const def = OPERATIONS[operation.op] as unknown as OpDef<Schema<unknown>>;
  return def.apply(ctx, operation.args);
}
