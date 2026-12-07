import type { EasingType } from "../core/types";

export const EASING_TYPES: EasingType[] = [
  "linear",
  "easeIn",
  "easeOut",
  "easeInOut",
  "cubic",
  "smooth",
];

/**
 * Evaluates normalized easing factor for u in [0, 1].
 */
export function evaluateEasing(type: EasingType, u: number): number {
  const t = Math.max(0, Math.min(1, u));
  switch (type) {
    case "linear":
      return t;
    case "easeIn":
      return t * t;
    case "easeOut":
      return 1 - (1 - t) * (1 - t);
    case "easeInOut":
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    case "cubic":
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case "smooth":
      return t * t * t * (t * (t * 6 - 15) + 10); // Ken Perlin smootherstep
    default:
      return t;
  }
}

export function sampleEasingCurve(type: EasingType, points = 24): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= points; i++) {
    const x = i / points;
    out.push({ x, y: evaluateEasing(type, x) });
  }
  return out;
}
