import { describe, expect, it } from "vitest";
import { AssetManager } from "../src/assets/AssetManager";
import { createMadrid1919DemoScene } from "../src/demos/Madrid1919Demo";
import { buildFfmpegSequenceCommand } from "../src/exporter/FfmpegHelper";
import { buildScenarioScene, SCENARIO_DESCRIPTORS } from "../src/scene/ScenarioBuilder";
import { SceneManager } from "../src/scene/SceneManager";

describe("Scenario Builder, SceneManager, Assets & Madrid 1919 Demo", () => {
  it("builds all 14 modular historical scenarios without errors", () => {
    expect(SCENARIO_DESCRIPTORS).toHaveLength(14);
    for (const desc of SCENARIO_DESCRIPTORS) {
      const scene = buildScenarioScene(desc.id);
      expect(scene.layers.length).toBe(8);
      expect(scene.objects.length).toBeGreaterThan(0);
      expect(scene.tracks.length).toBeGreaterThan(0);
    }
  });

  it("supports object duplication, copy/paste, grouping, and asset replacement", () => {
    const assets = new AssetManager();
    const demo = createMadrid1919DemoScene();
    const sm = new SceneManager([demo], demo.id);
    const first = demo.objects[0];
    const second = demo.objects[1];

    const dup = sm.duplicateObject(first.id);
    expect(dup).not.toBeNull();

    expect(sm.copyObject(first.id)).toBe(true);
    const pasted = sm.pasteObject();
    expect(pasted).not.toBeNull();

    const grp = sm.groupObjects([first.id, second.id], "Grupo Fachadas");
    expect(grp?.type).toBe("group");
    expect(first.parentId).toBe(grp?.id);

    const replacement = assets.getById("asset_arch_corner_palace")!;
    expect(sm.replaceObjectAsset(second.id, replacement)).toBe(true);
    expect(second.assetId).toBe(replacement.id);
  });

  it("Madrid 1919 demo contains multi-plane facades, lamps, tram, atmosphere, and travelling keyframes", () => {
    const madrid = createMadrid1919DemoScene();
    expect(madrid.layers.length).toBe(8);
    expect(madrid.objects.length).toBeGreaterThanOrEqual(18);
    expect(madrid.lighting.lights.length).toBeGreaterThanOrEqual(6);
    expect(madrid.atmosphere.fog.enabled).toBe(true);
    expect(madrid.atmosphere.dust.enabled).toBe(true);

    // JSON round-trip serializability
    const roundTrip = JSON.parse(JSON.stringify(madrid));
    expect(roundTrip.id).toBe(madrid.id);
    expect(roundTrip.tracks.length).toBe(madrid.tracks.length);
  });

  it("generates valid FFmpeg MP4 command for external export", () => {
    const cmd = buildFfmpegSequenceCommand(30, "1920x1080", "madrid_1919.mp4");
    expect(cmd).toContain("-framerate 30");
    expect(cmd).toContain("scale=1920:1080");
    expect(cmd).toContain("libx264");
  });
});
