import { describe, expect, it } from "vitest";
import { evaluateTimelines } from "../../src/world/timeline";
import type { Timeline } from "../../src/world/schema";

const linear = (time: number, value: number | [number, number, number]) => ({
  time,
  value,
  easing: "linear" as const,
});

const walk: Timeline = {
  id: "tl_walk",
  name: "Paseo",
  duration: 10,
  tracks: [
    {
      id: "t1",
      targetType: "entity",
      targetId: "chr_1",
      property: "position",
      keyframes: [linear(0, [0, 0, 0]), linear(10, [10, 0, 0])],
    },
  ],
};
const shot: Timeline = {
  id: "tl_shot",
  name: "Plano",
  duration: 4,
  tracks: [
    {
      id: "t2",
      targetType: "camera",
      targetId: "cam_1",
      property: "fov",
      keyframes: [linear(0, 30), linear(4, 50)],
    },
    {
      id: "t3",
      targetType: "entity",
      targetId: "chr_1",
      property: "rotation",
      keyframes: [linear(0, [0, 90, 0])],
    },
  ],
};

describe("evaluateTimelines (película)", () => {
  it("fusiona las líneas de tiempo: el plano y los personajes a la vez", () => {
    const pose = evaluateTimelines([walk, shot], 2);
    expect(pose.cameras.get("cam_1")?.fov).toBeCloseTo(40);
    const chr = pose.entities.get("chr_1") as Record<string, unknown>;
    expect(chr.position).toEqual([2, 0, 0]);
    expect(chr.rotation).toEqual([0, 90, 0]);
  });

  it("cada línea se congela en su final y la última gana en conflicto", () => {
    const pose = evaluateTimelines([walk, shot], 8);
    expect(pose.cameras.get("cam_1")?.fov).toBeCloseTo(50);
    const override: Timeline = {
      ...walk,
      id: "tl_b",
      tracks: [{ ...walk.tracks[0], keyframes: [linear(0, [5, 5, 5])] }],
    };
    const merged = evaluateTimelines([walk, override], 3).entities.get("chr_1") as Record<
      string,
      unknown
    >;
    expect(merged.position).toEqual([5, 5, 5]);
  });
});
