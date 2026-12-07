/**
 * Factories, defaults, loading (with version migration) and integrity checks
 * for `WorldProject`.
 */
import { getAsset } from "./assets";
import {
  WORLD_FORMAT,
  WORLD_SCHEMA_VERSION,
  projectSchema,
  type CameraDef,
  type Environment,
  type EnvironmentPreset,
  type LightDef,
  type MaterialSpec,
  type Transform,
  type WorldProject,
  type WorldScene,
} from "./schema";
import { formatIssues, type Issue } from "./validation";

export const ENVIRONMENT_PRESET_VALUES: Record<
  EnvironmentPreset,
  Omit<Environment, "preset" | "showGround">
> = {
  day: {
    skyColor: "#8fb7dc",
    horizonColor: "#dfe7ea",
    fogColor: "#c9d4d9",
    fogDensity: 0.006,
    exposure: 1,
    groundColor: "#6f6a5e",
  },
  golden_hour: {
    skyColor: "#d9a36b",
    horizonColor: "#f3d3a1",
    fogColor: "#e1b88a",
    fogDensity: 0.008,
    exposure: 1.05,
    groundColor: "#6e5a45",
  },
  dusk: {
    skyColor: "#3c4a6e",
    horizonColor: "#c07a5a",
    fogColor: "#6d5d66",
    fogDensity: 0.012,
    exposure: 0.9,
    groundColor: "#3f3a36",
  },
  night: {
    skyColor: "#0b1020",
    horizonColor: "#1d2438",
    fogColor: "#151a28",
    fogDensity: 0.02,
    exposure: 0.85,
    groundColor: "#1d1d22",
  },
  overcast: {
    skyColor: "#9aa1a6",
    horizonColor: "#c3c6c6",
    fogColor: "#a9aeb0",
    fogDensity: 0.014,
    exposure: 0.95,
    groundColor: "#5d5d58",
  },
  interior: {
    skyColor: "#1a1816",
    horizonColor: "#26231f",
    fogColor: "#1c1a17",
    fogDensity: 0.03,
    exposure: 1,
    groundColor: "#2b2824",
  },
};

export function environmentFromPreset(preset: EnvironmentPreset): Environment {
  return { preset, showGround: preset !== "interior", ...ENVIRONMENT_PRESET_VALUES[preset] };
}

export function defaultTransform(): Transform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
}

export function defaultMaterial(color = "#ffffff"): MaterialSpec {
  return {
    color,
    texture: "none",
    roughness: 0.85,
    metalness: 0,
    emissive: "#000000",
    emissiveIntensity: 0,
    opacity: 1,
  };
}

export function defaultCamera(id: string, name = "Cámara principal"): CameraDef {
  return { id, name, position: [18, 9, 28], target: [0, 3, 0], fov: 45, near: 0.1, far: 2000 };
}

export function defaultSun(id: string): LightDef {
  return {
    id,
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
  };
}

export function defaultSky(id: string): LightDef {
  return {
    id,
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
  };
}

export function createEmptyProject(opts: {
  id: string;
  name: string;
  description?: string;
  sceneName?: string;
}): WorldProject {
  const scene: WorldScene = {
    id: "scene_1",
    name: opts.sceneName ?? "Escena 1",
    environment: environmentFromPreset("day"),
    entities: [],
    cameras: [defaultCamera("cam_1")],
    lights: [defaultSun("light_1"), defaultSky("light_2")],
    timelines: [],
    activeCameraId: "cam_1",
  };
  return {
    format: WORLD_FORMAT,
    schemaVersion: WORLD_SCHEMA_VERSION,
    id: opts.id,
    name: opts.name,
    description: opts.description ?? "",
    revision: 0,
    nextId: 3,
    activeSceneId: scene.id,
    scenes: [scene],
    sequences: [],
  };
}

export class WorldFormatError extends Error {
  constructor(
    message: string,
    readonly issues: Issue[],
  ) {
    super(issues.length ? `${message}\n${formatIssues(issues)}` : message);
    this.name = "WorldFormatError";
  }
}

function majorOf(version: string): number {
  return Number(version.split(".")[0]);
}

/**
 * Migrates older files to the current schema. Files from a newer major version
 * are rejected instead of silently losing data.
 */
export function migrateProject(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) return raw;
  const record = raw as Record<string, unknown>;
  const version = typeof record.schemaVersion === "string" ? record.schemaVersion : "0.0.0";
  const major = majorOf(version);
  const currentMajor = majorOf(WORLD_SCHEMA_VERSION);
  if (major > currentMajor) {
    throw new WorldFormatError(
      `El archivo usa el esquema ${version}, más nuevo que el soportado (${WORLD_SCHEMA_VERSION}). Actualiza CHRONO ENGINE.`,
      [],
    );
  }
  // 1.x files are forward compatible inside the major version: stamp the current version.
  return { ...record, schemaVersion: WORLD_SCHEMA_VERSION };
}

/** Structural + referential checks. Returns every issue found. */
export function checkProject(raw: unknown): { project?: WorldProject; issues: Issue[] } {
  const issues: Issue[] = [];
  let migrated: unknown;
  try {
    migrated = migrateProject(raw);
  } catch (err) {
    if (err instanceof WorldFormatError)
      return { issues: [{ path: "schemaVersion", message: err.message }] };
    throw err;
  }
  const project = projectSchema.parse(migrated, "", issues);
  if (!project || issues.length) return { issues };
  issues.push(...checkIntegrity(project));
  return issues.length ? { issues } : { project, issues };
}

export function parseProject(raw: unknown): WorldProject {
  const { project, issues } = checkProject(raw);
  if (!project) throw new WorldFormatError("Proyecto CHRONO WORLD inválido", issues);
  return project;
}

export function checkIntegrity(project: WorldProject): Issue[] {
  const issues: Issue[] = [];
  const allIds = new Set<string>();
  const claim = (id: string, path: string) => {
    if (allIds.has(id)) issues.push({ path, message: `identificador duplicado "${id}"` });
    allIds.add(id);
  };
  const sceneIds = new Set<string>();
  project.scenes.forEach((scene, si) => {
    const sp = `scenes[${si}]`;
    claim(scene.id, `${sp}.id`);
    sceneIds.add(scene.id);
    const entities = new Map(scene.entities.map((e) => [e.id, e]));
    scene.entities.forEach((e, ei) => {
      const ep = `${sp}.entities[${ei}]`;
      claim(e.id, `${ep}.id`);
      if (e.parentId !== null) {
        const parent = entities.get(e.parentId);
        if (!parent)
          issues.push({
            path: `${ep}.parentId`,
            message: `el padre "${e.parentId}" no existe en la escena`,
          });
        else if (parent.kind !== "group")
          issues.push({
            path: `${ep}.parentId`,
            message: `el padre "${e.parentId}" no es un grupo`,
          });
        // cycle detection
        const seen = new Set<string>([e.id]);
        let cursor = parent;
        while (cursor && cursor.parentId !== null) {
          if (seen.has(cursor.id)) {
            issues.push({ path: `${ep}.parentId`, message: "ciclo en la jerarquía de grupos" });
            break;
          }
          seen.add(cursor.id);
          cursor = entities.get(cursor.parentId);
        }
      }
      if ((e.kind === "object" || e.kind === "character") && !getAsset(e.params.assetId)) {
        issues.push({
          path: `${ep}.params.assetId`,
          message: `asset "${e.params.assetId}" no existe en la biblioteca`,
        });
      }
    });
    scene.cameras.forEach((c, ci) => claim(c.id, `${sp}.cameras[${ci}].id`));
    scene.lights.forEach((l, li) => claim(l.id, `${sp}.lights[${li}].id`));
    if (
      scene.activeCameraId !== null &&
      !scene.cameras.some((c) => c.id === scene.activeCameraId)
    ) {
      issues.push({
        path: `${sp}.activeCameraId`,
        message: `la cámara "${scene.activeCameraId}" no existe`,
      });
    }
    scene.timelines.forEach((t, ti) => {
      claim(t.id, `${sp}.timelines[${ti}].id`);
      t.tracks.forEach((track, ki) => {
        claim(track.id, `${sp}.timelines[${ti}].tracks[${ki}].id`);
        const exists =
          track.targetType === "camera"
            ? scene.cameras.some((c) => c.id === track.targetId)
            : track.targetType === "light"
              ? scene.lights.some((l) => l.id === track.targetId)
              : entities.has(track.targetId);
        if (!exists) {
          issues.push({
            path: `${sp}.timelines[${ti}].tracks[${ki}].targetId`,
            message: `destino "${track.targetId}" no existe`,
          });
        }
      });
    });
  });
  if (!sceneIds.has(project.activeSceneId)) {
    issues.push({
      path: "activeSceneId",
      message: `la escena "${project.activeSceneId}" no existe`,
    });
  }
  project.sequences.forEach((seq, qi) => {
    claim(seq.id, `sequences[${qi}].id`);
    seq.shots.forEach((shot, hi) => {
      const p = `sequences[${qi}].shots[${hi}]`;
      claim(shot.id, `${p}.id`);
      const scene = project.scenes.find((s) => s.id === shot.sceneId);
      if (!scene)
        issues.push({ path: `${p}.sceneId`, message: `la escena "${shot.sceneId}" no existe` });
      else {
        if (!scene.cameras.some((c) => c.id === shot.cameraId))
          issues.push({ path: `${p}.cameraId`, message: `la cámara "${shot.cameraId}" no existe` });
        if (shot.timelineId !== null && !scene.timelines.some((t) => t.id === shot.timelineId)) {
          issues.push({
            path: `${p}.timelineId`,
            message: `la línea de tiempo "${shot.timelineId}" no existe`,
          });
        }
      }
    });
  });
  return issues;
}

/** Deterministic deep clone for JSON data. */
export function cloneProject(project: WorldProject): WorldProject {
  return JSON.parse(JSON.stringify(project)) as WorldProject;
}
