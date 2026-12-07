import { describe, expect, it } from "vitest";
import { AnimationSystem, evaluateTrackAtTime } from "../src/animation/AnimationSystem";
import { evaluateEasing } from "../src/animation/Easing";
import { computeLayerProjection } from "../src/camera/CameraMath";
import { createDefaultCameraState } from "../src/camera/CameraSystem";
import { createMadrid1919DemoScene } from "../src/demos/Madrid1919Demo";
import { evaluateDayNightCycle } from "../src/lighting/LightingSystem";
import { buildCameraPresetTracks, CAMERA_PRESETS } from "../src/presets/CameraPresets";

describe("2.5D Camera, Animation & Lighting", () => {
  it("computes 2.5D perspective parallax: foreground scales & shifts more than far sky", () => {
    const cam = createDefaultCameraState();
    cam.x = 100;
    cam.z = 120;

    const skyProj = computeLayerProjection(
      {
        id: "l_sky",
        name: "Sky",
        category: "sky",
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        z: 1000,
        opacity: 1,
        parallaxSpeed: 0.04,
        rotation: 0,
        blur: 0,
        visible: true,
        locked: false,
        renderOrder: 0,
        cacheAsStatic: true,
      },
      cam,
      1920,
      1080,
    );

    const foreProj = computeLayerProjection(
      {
        id: "l_fore",
        name: "Fore",
        category: "foreground",
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        z: 80,
        opacity: 1,
        parallaxSpeed: 1.3,
        rotation: 0,
        blur: 0,
        visible: true,
        locked: false,
        renderOrder: 5,
        cacheAsStatic: false,
      },
      cam,
      1920,
      1080,
    );

    expect(foreProj.scaleX).toBeGreaterThan(skyProj.scaleX);
    expect(Math.abs(foreProj.x - 960)).toBeGreaterThan(Math.abs(skyProj.x - 960));
  });

  it("evaluates all easing curves monotonically at endpoints", () => {
    const types = ["linear", "easeIn", "easeOut", "easeInOut", "cubic", "smooth"] as const;
    for (const t of types) {
      expect(evaluateEasing(t, 0)).toBeCloseTo(0, 5);
      expect(evaluateEasing(t, 0.5)).toBeGreaterThan(0);
      expect(evaluateEasing(t, 0.5)).toBeLessThan(1);
      expect(evaluateEasing(t, 1)).toBeCloseTo(1, 5);
    }
  });

  it("generates valid tracks for all 7 camera presets and animates scene over time", () => {
    const anim = new AnimationSystem();
    for (const preset of CAMERA_PRESETS) {
      const tracks = buildCameraPresetTracks(preset.id, 10, 1.1);
      expect(tracks.length).toBeGreaterThanOrEqual(4);
      const valMid = evaluateTrackAtTime(tracks[0], 5);
      expect(valMid).not.toBeNull();
    }

    const demo = createMadrid1919DemoScene();
    anim.applyAtTime(demo, 0);
    const zStart = demo.camera.z;
    anim.applyAtTime(demo, demo.duration);
    const zEnd = demo.camera.z;
    expect(zEnd).toBeGreaterThan(zStart);
  });

  it("day/night cycle transitions from noon daylight to midnight darkness", () => {
    const noon = evaluateDayNightCycle(12);
    const night = evaluateDayNightCycle(23);
    expect(noon.ambientIntensity).toBeGreaterThan(night.ambientIntensity);
    expect(noon.sunIntensity).toBeGreaterThan(night.sunIntensity);
  });
});
