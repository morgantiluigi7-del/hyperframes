/**
 * Pure keyframe evaluation for CHRONO WORLD timelines. Reuses the engine's
 * single easing implementation (src/animation/Easing.ts).
 */
import { evaluateEasing } from "../animation/Easing";
import type {
  CameraDef,
  Entity,
  Keyframe,
  LightDef,
  Timeline,
  Track,
  Vec3,
  WorldScene,
} from "./schema";

function cr(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Uniform Catmull-Rom between k1 and k2 using their neighbours (C1-continuous camera paths). */
function catmullRom(
  k0: Keyframe,
  k1: Keyframe,
  k2: Keyframe,
  k3: Keyframe,
  t: number,
): number | Vec3 {
  const [a, b, c, d] = [k0.value, k1.value, k2.value, k3.value];
  if (
    typeof a === "number" &&
    typeof b === "number" &&
    typeof c === "number" &&
    typeof d === "number"
  )
    return cr(a, b, c, d, t);
  if (Array.isArray(a) && Array.isArray(b) && Array.isArray(c) && Array.isArray(d)) {
    return [
      cr(a[0], b[0], c[0], d[0], t),
      cr(a[1], b[1], c[1], d[1], t),
      cr(a[2], b[2], c[2], d[2], t),
    ];
  }
  return t < 0.5 ? b : c;
}

export function evaluateTrack(track: Track, time: number): number | Vec3 | undefined {
  const kfs = track.keyframes;
  if (!kfs.length) return undefined;
  if (time <= kfs[0].time) return kfs[0].value;
  const last = kfs[kfs.length - 1];
  if (time >= last.time) return last.value;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time || 1;
      const raw = (time - a.time) / span;
      if (b.easing === "spline") return catmullRom(kfs[i - 1] ?? a, a, b, kfs[i + 2] ?? b, raw);
      // The easing of the destination keyframe shapes the segment.
      const u = evaluateEasing(b.easing, raw);
      if (typeof a.value === "number" && typeof b.value === "number")
        return a.value + (b.value - a.value) * u;
      if (Array.isArray(a.value) && Array.isArray(b.value)) {
        return [
          a.value[0] + (b.value[0] - a.value[0]) * u,
          a.value[1] + (b.value[1] - a.value[1]) * u,
          a.value[2] + (b.value[2] - a.value[2]) * u,
        ];
      }
      return u < 0.5 ? a.value : b.value;
    }
  }
  return last.value;
}

export interface EvaluatedPose {
  cameras: Map<
    string,
    Partial<Pick<CameraDef, "position" | "target" | "fov" | "roll" | "focusDistance">>
  >;
  entities: Map<string, Partial<Entity["transform"]>>;
  lights: Map<string, Partial<Pick<LightDef, "position" | "target" | "intensity">>>;
}

/** Evaluates every track of a timeline at `time` without touching the scene. */
export function evaluateTimeline(timeline: Timeline, time: number): EvaluatedPose {
  const pose: EvaluatedPose = { cameras: new Map(), entities: new Map(), lights: new Map() };
  for (const track of timeline.tracks) {
    const value = evaluateTrack(track, time);
    if (value === undefined) continue;
    const bucket =
      track.targetType === "camera"
        ? pose.cameras
        : track.targetType === "light"
          ? pose.lights
          : pose.entities;
    const entry = (bucket.get(track.targetId) ?? {}) as Record<string, unknown>;
    entry[track.property] = value;
    bucket.set(track.targetId, entry);
  }
  return pose;
}

/**
 * Evaluates several timelines at the same time and merges the result, so a
 * shot's camera move plays together with the characters walking in other
 * timelines. Later timelines win where two animate the same property.
 */
export function evaluateTimelines(timelines: readonly Timeline[], time: number): EvaluatedPose {
  const pose: EvaluatedPose = { cameras: new Map(), entities: new Map(), lights: new Map() };
  for (const tl of timelines) {
    const part = evaluateTimeline(tl, Math.min(time, tl.duration));
    for (const key of ["cameras", "entities", "lights"] as const)
      for (const [id, values] of part[key] as Map<string, object>)
        (pose[key] as Map<string, object>).set(id, {
          ...(pose[key] as Map<string, object>).get(id),
          ...values,
        });
  }
  return pose;
}

/** Returns a scene copy with the timeline applied at `time` (used for previews/exports). */
export function sceneAtTime(
  scene: WorldScene,
  timeline: Timeline | undefined,
  time: number,
): WorldScene {
  const copy = JSON.parse(JSON.stringify(scene)) as WorldScene;
  if (!timeline) return copy;
  const pose = evaluateTimeline(timeline, time);
  for (const cam of copy.cameras) Object.assign(cam, pose.cameras.get(cam.id) ?? {});
  for (const light of copy.lights) Object.assign(light, pose.lights.get(light.id) ?? {});
  for (const entity of copy.entities)
    Object.assign(entity.transform, pose.entities.get(entity.id) ?? {});
  return copy;
}
