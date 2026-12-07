import type { Clock } from "../core/Clock";
import type { EventBus } from "../core/EventBus";
import type { AnimationTargetType, EasingType, Keyframe, SceneData } from "../core/types";
import { nextId } from "../scene/ScenarioBuilder";

/**
 * High-level timeline manipulation: playback, seeking, keyframe authoring, and track management.
 */
export class TimelineController {
  private clock: Clock;
  private bus: EventBus;

  constructor(clock: Clock, bus: EventBus) {
    this.clock = clock;
    this.bus = bus;
  }

  play(): void {
    this.clock.play();
    this.bus.emit("timeline:playstate", { playing: true });
  }

  pause(): void {
    this.clock.pause();
    this.bus.emit("timeline:playstate", { playing: false });
  }

  togglePlay(): boolean {
    if (this.clock.playing) {
      this.pause();
    } else {
      this.play();
    }
    return this.clock.playing;
  }

  stop(): void {
    this.clock.stop();
    this.bus.emit("timeline:playstate", { playing: false });
    this.bus.emit("timeline:seek", { time: 0 });
  }

  seek(timeSeconds: number): void {
    this.clock.seek(timeSeconds);
    this.bus.emit("timeline:seek", { time: this.clock.currentTime });
  }

  upsertKeyframe(
    scene: SceneData,
    targetType: AnimationTargetType,
    targetId: string,
    property: string,
    time: number,
    value: number,
    easing: EasingType = "easeInOut",
  ): Keyframe {
    const roundedTime = Number(Math.max(0, Math.min(scene.duration, time)).toFixed(2));
    let track = scene.tracks.find(
      (t) => t.targetType === targetType && t.targetId === targetId && t.property === property,
    );

    if (!track) {
      track = {
        id: nextId("track"),
        targetType,
        targetId,
        property,
        keyframes: [],
        enabled: true,
      };
      scene.tracks.push(track);
    }

    const existing = track.keyframes.find((k) => Math.abs(k.time - roundedTime) < 0.05);
    if (existing) {
      existing.value = value;
      existing.easing = easing;
      this.bus.emit("tracks:changed", undefined);
      return existing;
    }

    const kf: Keyframe = {
      id: nextId("kf"),
      time: roundedTime,
      value,
      easing,
    };
    track.keyframes.push(kf);
    track.keyframes.sort((a, b) => a.time - b.time);
    this.bus.emit("tracks:changed", undefined);
    return kf;
  }

  removeKeyframe(scene: SceneData, trackId: string, keyframeId: string): void {
    const track = scene.tracks.find((t) => t.id === trackId);
    if (!track) return;
    track.keyframes = track.keyframes.filter((k) => k.id !== keyframeId);
    if (track.keyframes.length === 0) {
      scene.tracks = scene.tracks.filter((t) => t.id !== trackId);
    }
    this.bus.emit("tracks:changed", undefined);
  }

  removeTrack(scene: SceneData, trackId: string): void {
    scene.tracks = scene.tracks.filter((t) => t.id !== trackId);
    this.bus.emit("tracks:changed", undefined);
  }
}
