import type { AtmosphereEffectType, KeyframeTrack, SceneData } from "../core/types";
import { evaluateEasing } from "./Easing";

/**
 * Evaluates a single KeyframeTrack at a given timestamp in seconds.
 */
export function evaluateTrackAtTime(track: KeyframeTrack, time: number): number | null {
  if (!track.enabled || track.keyframes.length === 0) return null;

  const sorted = track.keyframes;
  if (time <= sorted[0].time) {
    return sorted[0].value;
  }
  const last = sorted[sorted.length - 1];
  if (time >= last.time) {
    return last.value;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time;
      if (span <= 1e-6) return b.value;
      const u = (time - a.time) / span;
      const eased = evaluateEasing(b.easing, u);
      return a.value + (b.value - a.value) * eased;
    }
  }
  return last.value;
}

/**
 * Applies all enabled KeyframeTracks in a scene at timestamp `time` across
 * camera, objects, layers, lighting, and atmosphere effects.
 */
export class AnimationSystem {
  applyAtTime(scene: SceneData, time: number): void {
    for (const track of scene.tracks) {
      if (!track.enabled || track.keyframes.length === 0) continue;
      // Ensure chronological order
      track.keyframes.sort((a, b) => a.time - b.time);

      const value = evaluateTrackAtTime(track, time);
      if (value === null) continue;

      switch (track.targetType) {
        case "camera":
          this.setNumericProperty(
            scene.camera as unknown as Record<string, unknown>,
            track.property,
            value,
          );
          break;
        case "object": {
          const obj = scene.objects.find((o) => o.id === track.targetId);
          if (obj) {
            this.setNumericProperty(
              obj as unknown as Record<string, unknown>,
              track.property,
              value,
            );
          }
          break;
        }
        case "layer": {
          const layer = scene.layers.find((l) => l.id === track.targetId);
          if (layer) {
            this.setNumericProperty(
              layer as unknown as Record<string, unknown>,
              track.property,
              value,
            );
          }
          break;
        }
        case "lighting":
          this.setNumericProperty(
            scene.lighting as unknown as Record<string, unknown>,
            track.property,
            value,
          );
          break;
        case "atmosphere": {
          const eff = scene.atmosphere[track.targetId as AtmosphereEffectType];
          if (eff) {
            this.setNumericProperty(
              eff as unknown as Record<string, unknown>,
              track.property,
              value,
            );
          }
          break;
        }
      }
    }
  }

  private setNumericProperty(target: Record<string, unknown>, prop: string, value: number): void {
    if (typeof target[prop] === "number") {
      target[prop] = value;
    }
  }
}
