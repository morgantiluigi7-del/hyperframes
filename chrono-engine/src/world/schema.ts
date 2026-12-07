/**
 * CHRONO WORLD — the single project format shared by the visual editor and AI agents.
 *
 * A `.chrono-world.json` file is a `WorldProject`. Everything here is plain JSON:
 * no runtime objects, no functions. The visual editor, the HTTP server, the CLI
 * and the scripts all read and write this exact structure, and they all modify
 * it only through the operations in `operations.ts`.
 *
 * Coordinate system: metres, Y up, X east, Z south (three.js convention).
 * Rotations are Euler angles in degrees [x, y, z].
 */
import { v, type Schema } from "./validation";

export const WORLD_FORMAT = "chrono-world";
export const WORLD_SCHEMA_VERSION = "1.0.0";
export const WORLD_API_VERSION = "1.0";

export type Vec3 = [number, number, number];

export interface Transform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export type SurfaceTexture =
  | "none"
  | "plaster"
  | "brick"
  | "stone"
  | "cobblestone"
  | "asphalt"
  | "concrete"
  | "wood"
  | "dirt"
  | "grass"
  | "metal"
  | "water";

export interface MaterialSpec {
  color: string;
  texture: SurfaceTexture;
  roughness: number;
  metalness: number;
  emissive: string;
  emissiveIntensity: number;
  opacity: number;
}

export type BuildingStyle = "madrid_1919" | "classical" | "industrial" | "modest" | "bunker_block";
export type StreetSurface = "cobblestone" | "asphalt" | "dirt";
export type WallSide = "north" | "south" | "east" | "west";

export interface BuildingParams {
  style: BuildingStyle;
  width: number;
  depth: number;
  floors: number;
  floorHeight: number;
  facadeColor: string;
  trimColor: string;
  roofColor: string;
  windowColor: string;
  balconies: boolean;
  shopfront: boolean;
  shopSign: string;
  seed: number;
}

export interface StreetParams {
  length: number;
  roadWidth: number;
  sidewalkWidth: number;
  surface: StreetSurface;
  tramTracks: boolean;
}

export interface RoomDoor {
  wall: WallSide;
  offset: number;
  width: number;
  height: number;
}

export interface RoomParams {
  width: number;
  depth: number;
  height: number;
  wallThickness: number;
  wallColor: string;
  floorColor: string;
  ceiling: boolean;
  doors: RoomDoor[];
}

export interface TerrainParams {
  width: number;
  depth: number;
  surface: SurfaceTexture;
  color: string;
}

export interface ObjectParams {
  assetId: string;
}

export interface ModelParams {
  uri: string;
  format: "glb" | "gltf";
  assetId: string;
}

export interface CharacterParams {
  assetId: string;
  height: number;
  color: string;
  imageUri: string;
}

/**
 * How an image stands in the world: `billboard` turns to face the camera
 * around Y (cut-out people, trees, props), `upright` is a fixed vertical
 * panel (posters, paintings, signs, backdrops), `ground` lies flat (decals,
 * rugs, maps, puddles).
 */
export type ImageMode = "billboard" | "upright" | "ground";
export const IMAGE_MODES: readonly ImageMode[] = ["billboard", "upright", "ground"];

export interface ImageParams {
  /** data:image/png|jpeg|webp|gif;base64,…, /images/file.png, or an http(s) URL. */
  uri: string;
  /** Size in metres; for `ground` the height is the depth along Z. */
  width: number;
  height: number;
  mode: ImageMode;
}

export type GroupParams = Record<string, never>;

interface EntityCommon {
  id: string;
  name: string;
  parentId: string | null;
  transform: Transform;
  material: MaterialSpec;
  visible: boolean;
  locked: boolean;
  tags: string[];
}

export type BuildingEntity = EntityCommon & { kind: "building"; params: BuildingParams };
export type StreetEntity = EntityCommon & { kind: "street"; params: StreetParams };
export type RoomEntity = EntityCommon & { kind: "room"; params: RoomParams };
export type TerrainEntity = EntityCommon & { kind: "terrain"; params: TerrainParams };
export type ObjectEntity = EntityCommon & { kind: "object"; params: ObjectParams };
export type ModelEntity = EntityCommon & { kind: "model"; params: ModelParams };
export type CharacterEntity = EntityCommon & { kind: "character"; params: CharacterParams };
export type ImageEntity = EntityCommon & { kind: "image"; params: ImageParams };
export type GroupEntity = EntityCommon & { kind: "group"; params: GroupParams };

export type Entity =
  | BuildingEntity
  | StreetEntity
  | RoomEntity
  | TerrainEntity
  | ObjectEntity
  | ModelEntity
  | CharacterEntity
  | ImageEntity
  | GroupEntity;

export type EntityKind = Entity["kind"];
export const ENTITY_KINDS: readonly EntityKind[] = [
  "building",
  "street",
  "room",
  "terrain",
  "object",
  "model",
  "character",
  "image",
  "group",
];

export interface CameraDef {
  id: string;
  name: string;
  position: Vec3;
  target: Vec3;
  fov: number;
  near: number;
  far: number;
  /** Dutch-angle roll around the view axis, degrees (optional, default 0). */
  roll?: number;
  /** Focus distance in metres for depth of field; 0/absent = everything sharp. */
  focusDistance?: number;
  /** Lens aperture (f-number) for depth of field: 1.4 = very shallow, 16 = deep. */
  fStop?: number;
  /** Handheld camera shake 0..1 (deterministic, driven by timeline time). */
  shake?: number;
  /** Frame aspect for letterboxing (e.g. 2.39 scope, 1.85 flat); 0/absent = full viewport. */
  aspect?: number;
}

export type LightType = "directional" | "point" | "spot" | "ambient" | "hemisphere";

export interface LightDef {
  id: string;
  name: string;
  type: LightType;
  color: string;
  groundColor: string;
  intensity: number;
  position: Vec3;
  target: Vec3;
  distance: number;
  angle: number;
  castShadow: boolean;
  visible: boolean;
}

export type EnvironmentPreset = "day" | "golden_hour" | "dusk" | "night" | "overcast" | "interior";

/**
 * What surrounds the scene out to the horizon: a city (default), open
 * countryside with farms and hills, a coast (sea beyond the scene's water,
 * land behind it) or nothing at all.
 */
export type Backdrop = "city" | "countryside" | "coast" | "none";
export const BACKDROPS: readonly Backdrop[] = ["city", "countryside", "coast", "none"];

export interface Environment {
  preset: EnvironmentPreset;
  /** Distant surroundings; absent means "city". */
  backdrop?: Backdrop;
  skyColor: string;
  horizonColor: string;
  fogColor: string;
  fogDensity: number;
  exposure: number;
  groundColor: string;
  showGround: boolean;
}

/** `spline` = Catmull-Rom through the neighbouring keyframes (smooth camera paths). */
export type Easing = "linear" | "easeIn" | "easeOut" | "easeInOut" | "cubic" | "smooth" | "spline";
export const EASINGS: readonly Easing[] = [
  "linear",
  "easeIn",
  "easeOut",
  "easeInOut",
  "cubic",
  "smooth",
  "spline",
];

export type TrackTargetType = "camera" | "entity" | "light";
export type TrackProperty =
  | "position"
  | "target"
  | "rotation"
  | "scale"
  | "fov"
  | "intensity"
  | "roll"
  | "focusDistance";

export interface Keyframe {
  time: number;
  value: number | Vec3;
  easing: Easing;
}

export interface Track {
  id: string;
  targetType: TrackTargetType;
  targetId: string;
  property: TrackProperty;
  keyframes: Keyframe[];
}

export interface Timeline {
  id: string;
  name: string;
  duration: number;
  tracks: Track[];
}

export interface WorldScene {
  id: string;
  name: string;
  environment: Environment;
  entities: Entity[];
  cameras: CameraDef[];
  lights: LightDef[];
  timelines: Timeline[];
  activeCameraId: string | null;
}

export interface Shot {
  id: string;
  sceneId: string;
  cameraId: string;
  timelineId: string | null;
  duration: number;
}

export interface Sequence {
  id: string;
  name: string;
  shots: Shot[];
}

export interface WorldProject {
  format: typeof WORLD_FORMAT;
  schemaVersion: string;
  id: string;
  name: string;
  description: string;
  revision: number;
  nextId: number;
  activeSceneId: string;
  scenes: WorldScene[];
  sequences: Sequence[];
}

/* ------------------------------------------------------------------ */
/* Validation schemas for the full file (used on load, PUT and import) */
/* ------------------------------------------------------------------ */

const vec3 = v.vec3();
const color = v.color();
const positive = (max: number) => v.number({ min: 0.01, max });

export const SURFACE_TEXTURES: readonly SurfaceTexture[] = [
  "none",
  "plaster",
  "brick",
  "stone",
  "cobblestone",
  "asphalt",
  "concrete",
  "wood",
  "dirt",
  "grass",
  "metal",
  "water",
];

export const transformSchema = v.object({
  position: vec3,
  rotation: v.vec3({ min: -36_000, max: 36_000 }),
  scale: v.vec3({ min: 0.001, max: 1000 }),
});

export const materialSchema = v.object({
  color,
  texture: v.enum(SURFACE_TEXTURES),
  roughness: v.number({ min: 0, max: 1 }),
  metalness: v.number({ min: 0, max: 1 }),
  emissive: color,
  emissiveIntensity: v.number({ min: 0, max: 50 }),
  opacity: v.number({ min: 0, max: 1 }),
});

export const BUILDING_STYLES: readonly BuildingStyle[] = [
  "madrid_1919",
  "classical",
  "industrial",
  "modest",
  "bunker_block",
];

export const buildingParamsSchema = v.object({
  style: v.enum(BUILDING_STYLES),
  width: positive(200),
  depth: positive(200),
  floors: v.int({ min: 1, max: 40 }),
  floorHeight: v.number({ min: 2, max: 10 }),
  facadeColor: color,
  trimColor: color,
  roofColor: color,
  windowColor: color,
  balconies: v.boolean(),
  shopfront: v.boolean(),
  shopSign: v.string({ max: 40 }),
  seed: v.int({ min: 0, max: 1_000_000 }),
});

export const streetParamsSchema = v.object({
  length: positive(2000),
  roadWidth: positive(100),
  sidewalkWidth: v.number({ min: 0, max: 30 }),
  surface: v.enum(["cobblestone", "asphalt", "dirt"] as const),
  tramTracks: v.boolean(),
});

export const WALL_SIDES: readonly WallSide[] = ["north", "south", "east", "west"];

export const roomDoorSchema = v.object({
  wall: v.enum(WALL_SIDES),
  offset: v
    .number({ min: -100, max: 100 })
    .doc("Desplazamiento del centro de la puerta desde el centro del muro (m)"),
  width: positive(20),
  height: positive(20),
});

export const roomParamsSchema = v.object({
  width: positive(200),
  depth: positive(200),
  height: v.number({ min: 1.5, max: 30 }),
  wallThickness: v.number({ min: 0.05, max: 3 }),
  wallColor: color,
  floorColor: color,
  ceiling: v.boolean(),
  doors: v.array(roomDoorSchema, { max: 16 }),
});

export const terrainParamsSchema = v.object({
  width: positive(5000),
  depth: positive(5000),
  surface: v.enum(SURFACE_TEXTURES),
  color,
});

export const objectParamsSchema = v.object({ assetId: v.id() });

export const MODEL_URI =
  /^(data:model\/gltf(-binary|\+json);base64,|data:application\/octet-stream;base64,|\/models\/|models\/|https?:\/\/)/;

export const modelParamsSchema = v.object({
  uri: v
    .string({ min: 1, max: 60_000_000, pattern: MODEL_URI })
    .doc("data: URI (base64), ruta local /models/archivo.glb, o URL http(s)"),
  format: v.enum(["glb", "gltf"] as const),
  assetId: v.string({ max: 64 }),
});

export const characterParamsSchema = v.object({
  assetId: v.id(),
  height: v.number({ min: 0.3, max: 10 }),
  color: color,
  imageUri: v
    .string({ max: 20_000_000 })
    .doc("Opcional: PNG/WebP como data: URI o /characters/archivo.png. Vacío = silueta procedural"),
});

export const IMAGE_URI =
  /^(data:image\/(png|jpeg|webp|gif);base64,|\/images\/|images\/|https?:\/\/)/;
/** ~20 MB of base64 text. */
export const IMAGE_URI_MAX = 28_000_000;

export const imageParamsSchema = v.object({
  uri: v
    .string({ min: 1, max: IMAGE_URI_MAX, pattern: IMAGE_URI })
    .doc("PNG/JPEG/WebP/GIF como data: URI (base64), ruta /images/archivo.png o URL http(s)"),
  width: v.number({ min: 0.05, max: 500 }),
  height: v.number({ min: 0.05, max: 500 }),
  mode: v.enum(IMAGE_MODES),
});

const common = {
  id: v.id(),
  name: v.name(),
  parentId: v.nullable(v.id()),
  transform: transformSchema,
  material: materialSchema,
  visible: v.boolean(),
  locked: v.boolean(),
  tags: v.array(v.string({ max: 40 }), { max: 32 }),
};

export const entitySchema: Schema<Entity> = v.union<Entity>("kind", {
  building: v.object({ ...common, kind: v.literal("building"), params: buildingParamsSchema }),
  street: v.object({ ...common, kind: v.literal("street"), params: streetParamsSchema }),
  room: v.object({ ...common, kind: v.literal("room"), params: roomParamsSchema }),
  terrain: v.object({ ...common, kind: v.literal("terrain"), params: terrainParamsSchema }),
  object: v.object({ ...common, kind: v.literal("object"), params: objectParamsSchema }),
  model: v.object({ ...common, kind: v.literal("model"), params: modelParamsSchema }),
  character: v.object({ ...common, kind: v.literal("character"), params: characterParamsSchema }),
  image: v.object({ ...common, kind: v.literal("image"), params: imageParamsSchema }),
  group: v.object({ ...common, kind: v.literal("group"), params: v.object({}) }),
});

export const cameraSchema: Schema<CameraDef> = v.object({
  id: v.id(),
  name: v.name(),
  position: vec3,
  target: vec3,
  fov: v.number({ min: 5, max: 150 }),
  near: v.number({ min: 0.01, max: 100 }),
  far: v.number({ min: 1, max: 100_000 }),
  roll: v.optional(v.number({ min: -180, max: 180 })),
  focusDistance: v.optional(v.number({ min: 0, max: 10_000 })),
  fStop: v.optional(v.number({ min: 0.7, max: 32 })),
  shake: v.optional(v.number({ min: 0, max: 1 })),
  aspect: v.optional(v.number({ min: 0, max: 4 })),
});

export const LIGHT_TYPES: readonly LightType[] = [
  "directional",
  "point",
  "spot",
  "ambient",
  "hemisphere",
];

export const lightSchema: Schema<LightDef> = v.object({
  id: v.id(),
  name: v.name(),
  type: v.enum(LIGHT_TYPES),
  color,
  groundColor: color,
  intensity: v.number({ min: 0, max: 1000 }),
  position: vec3,
  target: vec3,
  distance: v.number({ min: 0, max: 10_000 }),
  angle: v.number({ min: 1, max: 89 }),
  castShadow: v.boolean(),
  visible: v.boolean(),
});

export const ENVIRONMENT_PRESETS: readonly EnvironmentPreset[] = [
  "day",
  "golden_hour",
  "dusk",
  "night",
  "overcast",
  "interior",
];

export const environmentSchema: Schema<Environment> = v.object({
  preset: v.enum(ENVIRONMENT_PRESETS),
  backdrop: v.optional(v.enum(BACKDROPS)),
  skyColor: color,
  horizonColor: color,
  fogColor: color,
  fogDensity: v.number({ min: 0, max: 0.2 }),
  exposure: v.number({ min: 0.1, max: 4 }),
  groundColor: color,
  showGround: v.boolean(),
});

const valueSchema: Schema<number | Vec3> = {
  optional: false,
  parse(value, path, issues) {
    if (Array.isArray(value)) return vec3.parse(value, path, issues);
    return v.number({ min: -100_000, max: 100_000 }).parse(value, path, issues);
  },
  describe: () => ({ type: "number|[x,y,z]" }),
  doc() {
    return this;
  },
};

export const keyframeSchema: Schema<Keyframe> = v.object({
  time: v.number({ min: 0, max: 36_000 }),
  value: valueSchema,
  easing: v.enum(EASINGS),
});

export const TRACK_PROPERTIES: readonly TrackProperty[] = [
  "position",
  "target",
  "rotation",
  "scale",
  "fov",
  "intensity",
  "roll",
  "focusDistance",
];

export const trackSchema: Schema<Track> = v.object({
  id: v.id(),
  targetType: v.enum(["camera", "entity", "light"] as const),
  targetId: v.id(),
  property: v.enum(TRACK_PROPERTIES),
  keyframes: v.array(keyframeSchema, { max: 5000 }),
});

export const timelineSchema: Schema<Timeline> = v.object({
  id: v.id(),
  name: v.name(),
  duration: v.number({ min: 0.1, max: 36_000 }),
  tracks: v.array(trackSchema, { max: 1000 }),
});

export const sceneSchema: Schema<WorldScene> = v.object({
  id: v.id(),
  name: v.name(),
  environment: environmentSchema,
  entities: v.array(entitySchema, { max: 20_000 }),
  cameras: v.array(cameraSchema, { max: 500 }),
  lights: v.array(lightSchema, { max: 2000 }),
  timelines: v.array(timelineSchema, { max: 500 }),
  activeCameraId: v.nullable(v.id()),
});

export const shotSchema: Schema<Shot> = v.object({
  id: v.id(),
  sceneId: v.id(),
  cameraId: v.id(),
  timelineId: v.nullable(v.id()),
  duration: v.number({ min: 0.1, max: 36_000 }),
});

export const sequenceSchema: Schema<Sequence> = v.object({
  id: v.id(),
  name: v.name(),
  shots: v.array(shotSchema, { max: 1000 }),
});

export const projectSchema: Schema<WorldProject> = v.object({
  format: v.literal(WORLD_FORMAT),
  schemaVersion: v.string({ pattern: /^\d+\.\d+\.\d+$/ }),
  id: v.id(),
  name: v.name(),
  description: v.string({ max: 5000 }),
  revision: v.int({ min: 0 }),
  nextId: v.int({ min: 1 }),
  activeSceneId: v.id(),
  scenes: v.array(sceneSchema, { min: 1, max: 500 }),
  sequences: v.array(sequenceSchema, { max: 500 }),
});
