import { describe, expect, it } from "vitest";
import { WorldDocument } from "../../src/world/document";
import { ChronoWorldAPI } from "../../src/world/api";
import { createEmptyProject } from "../../src/world/project";
import { evaluateTimeline } from "../../src/world/timeline";
import {
  SHOT_TYPE_IDS,
  lensToFov,
  obstaclesOf,
  obstructionPenalty,
  planClearShot,
  planShot,
  subjectAtPoint,
  subjectOf,
} from "../../src/world/cinematography";
import type { Vec3 } from "../../src/world/schema";

const newApi = () =>
  new ChronoWorldAPI(
    new WorldDocument(createEmptyProject({ id: "w1", name: "Cine" }), {
      now: () => "2026-01-01T00:00:00.000Z",
    }),
    { source: "ai" },
  );
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("cinematography", () => {
  it("converts lenses to vertical field of view on a full-frame sensor", () => {
    expect(lensToFov(50)).toBeCloseTo(26.99, 1);
    expect(lensToFov(24)).toBeCloseTo(53.13, 1);
  });

  it("plans every shot type with finite, deterministic samples", () => {
    const subject = subjectAtPoint([0, 0, 0], 1.75);
    for (const type of SHOT_TYPE_IDS) {
      const a = planShot(type, subject);
      const b = planShot(type, subject);
      expect(a).toEqual(b);
      expect(a.samples.length).toBeGreaterThan(8);
      for (const s of a.samples) {
        for (const n of [...s.position, ...s.target, s.fov, s.roll, s.focusDistance])
          expect(Number.isFinite(n)).toBe(true);
        expect(dist(s.position, s.target)).toBeGreaterThan(0.05);
      }
    }
  });

  it("crane up rises from eye level to the rooftops; worm's-eye stays at ground level looking up", () => {
    const subject = subjectAtPoint([0, 0, 0], 20);
    const crane = planShot("crane_up", subject);
    expect(crane.samples[0].position[1]).toBeLessThan(3);
    expect(crane.samples.at(-1)!.position[1]).toBeGreaterThan(10);
    const worm = planShot("worms_eye", subject);
    for (const s of worm.samples) {
      expect(s.position[1]).toBeLessThan(0.2);
      expect(s.target[1]).toBeGreaterThan(s.position[1] + 5);
    }
  });

  it("dolly zoom keeps the subject the same size while the camera moves", () => {
    const plan = planShot("dolly_zoom", subjectAtPoint([0, 0, 0], 1.8));
    const width = (s: (typeof plan.samples)[number]) =>
      dist(s.position, s.target) * Math.tan((s.fov * Math.PI) / 360);
    const first = plan.samples[0];
    const last = plan.samples.at(-1)!;
    expect(dist(last.position, last.target)).toBeLessThan(dist(first.position, first.target) / 2);
    expect(last.fov).toBeGreaterThan(first.fov * 2);
    expect(width(last)).toBeCloseTo(width(first), 0);
  });

  it("createShot builds a camera with lens settings and a spline-animated timeline", () => {
    const api = newApi();
    const bld = api.createBuilding({ assetId: "building_madrid_1919", position: [0, 0, 0] });
    const cam = api.createShot({ type: "crane_up", subjectId: bld });
    const scene = api.scene();
    const camera = scene.cameras.find((c) => c.id === cam)!;
    expect(scene.activeCameraId).toBe(cam);
    expect(camera.aspect).toBe(2.39);
    expect(camera.focusDistance).toBeGreaterThan(0);
    const tl = scene.timelines.find((t) => t.tracks.some((k) => k.targetId === cam))!;
    const posTrack = tl.tracks.find((k) => k.targetId === cam && k.property === "position")!;
    expect(posTrack.keyframes.every((k) => k.easing === "spline")).toBe(true);
    const mid = evaluateTimeline(tl, tl.duration / 2).cameras.get(cam)!;
    expect(mid.position).toBeDefined();
    expect(api.doc.log.at(-1)?.source).toBe("ai");
    expect(api.undo()).toBe(true);
    expect(api.scene().cameras.some((c) => c.id === cam)).toBe(false);
  });

  it("tracking shots follow an animated character inside its own timeline", () => {
    const api = newApi();
    const walker = api.createCharacter({ assetId: "man_suit_1919", position: [0, 0, 0] });
    const tl = api.animateEntity({
      entityId: walker,
      keyframes: [
        { time: 0, position: [0, 0, 0] },
        { time: 10, position: [0, 0, 20] },
      ],
    });
    const cam = api.createShot({ type: "tracking", subjectId: walker });
    const timeline = api.scene().timelines.find((t) => t.id === tl)!;
    expect(timeline.tracks.some((k) => k.targetId === cam)).toBe(true);
    const start = evaluateTimeline(timeline, 0).cameras.get(cam)!.position as Vec3;
    const end = evaluateTimeline(timeline, 10).cameras.get(cam)!.position as Vec3;
    expect(end[2] - start[2]).toBeGreaterThan(15);
  });

  it("rejects shots without a subject or with unknown types", () => {
    const api = newApi();
    expect(() => api.createShot({ type: "drone" })).toThrow(/sujeto/);
    const res = api.doc.apply(
      { op: "createShot", args: { type: "teleport", point: [0, 0, 0] } } as never,
      { source: "ai" },
    );
    expect(res.ok).toBe(false);
  });

  it("createCinematicSequence edits several shots into a sequence", () => {
    const api = newApi();
    const bld = api.createBuilding({ assetId: "building_madrid_1919", position: [0, 0, 0] });
    const seq = api.createCinematicSequence({ subjectId: bld, style: "epic" });
    const sequence = api.project.sequences.find((q) => q.id === seq)!;
    expect(sequence.shots.length).toBe(6);
    expect(new Set(sequence.shots.map((s) => s.cameraId)).size).toBe(6);
    for (const shot of sequence.shots) expect(shot.timelineId).not.toBeNull();
  });

  it("finds a clear angle when scenery blocks the planned move", () => {
    const api = newApi();
    const walker = api.createCharacter({ assetId: "man_suit_1919", position: [0, 0, 0] });
    api.createObject({ assetId: "tram_1919", position: [0, 0, 7] }); // parked right in front of the subject
    const scene = api.scene();
    const subject = subjectOf(scene, walker)!;
    const boxes = obstaclesOf(scene, new Set([walker]));
    const naive = planShot("dolly_in", subject);
    expect(obstructionPenalty(naive, boxes)).toBeGreaterThan(0);
    const clear = planClearShot("dolly_in", subject, {}, boxes);
    expect(obstructionPenalty(clear, boxes)).toBeLessThan(obstructionPenalty(naive, boxes) / 3);
  });
});
