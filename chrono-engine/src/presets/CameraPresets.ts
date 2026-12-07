import type { CameraPresetType, EasingType, KeyframeTrack } from "../core/types";

export interface CameraPresetDefinition {
  id: CameraPresetType;
  name: string;
  description: string;
  defaultDuration: number;
  defaultSpeed: number;
}

export const CAMERA_PRESETS: CameraPresetDefinition[] = [
  {
    id: "establishing_shot",
    name: "Establishing Shot",
    description: "Plano general amplio con paneo suave y entrada atmosférica.",
    defaultDuration: 10,
    defaultSpeed: 1,
  },
  {
    id: "slow_cinematic_push",
    name: "Slow Cinematic Push",
    description: "Travelling lento hacia adelante con ganancia sutil de escala y parallax.",
    defaultDuration: 12,
    defaultSpeed: 1,
  },
  {
    id: "street_tracking",
    name: "Street Tracking",
    description:
      "Seguimiento lateral a nivel de calle con parallax profundo entre fachadas y primer plano.",
    defaultDuration: 10,
    defaultSpeed: 1,
  },
  {
    id: "aerial_reveal",
    name: "Aerial Reveal",
    description: "Descenso aéreo progresivo revelando la ciudad o escenario histórico.",
    defaultDuration: 11,
    defaultSpeed: 1,
  },
  {
    id: "dramatic_zoom",
    name: "Dramatic Zoom",
    description: "Acercamiento dramático con aceleración cúbica hacia el sujeto central.",
    defaultDuration: 6,
    defaultSpeed: 1.2,
  },
  {
    id: "historical_reconstruction",
    name: "Historical Reconstruction",
    description:
      "Movimiento orbital simulado tipo maqueta documental para mostrar arquitectura en 2.5D.",
    defaultDuration: 12,
    defaultSpeed: 1,
  },
  {
    id: "interior_exploration",
    name: "Interior Exploration",
    description: "Recorrido pausado por interiores con enfoque selectivo (DOF) y dolly suave.",
    defaultDuration: 9,
    defaultSpeed: 0.9,
  },
];

function makeTrack(
  property: string,
  startVal: number,
  endVal: number,
  duration: number,
  easing: EasingType,
  midVal?: number,
): KeyframeTrack {
  const keyframes = [
    { id: `kf_${property}_0`, time: 0, value: startVal, easing },
    ...(midVal !== undefined
      ? [
          {
            id: `kf_${property}_mid`,
            time: Number((duration * 0.5).toFixed(2)),
            value: midVal,
            easing,
          },
        ]
      : []),
    { id: `kf_${property}_1`, time: Number(duration.toFixed(2)), value: endVal, easing },
  ];
  return {
    id: `track_camera_${property}`,
    targetType: "camera",
    targetId: "camera",
    property,
    keyframes,
    enabled: true,
  };
}

/**
 * Generates animated camera keyframe tracks for any preset, parameterized by duration and speed.
 */
export function buildCameraPresetTracks(
  preset: CameraPresetType,
  durationSeconds: number,
  speedMultiplier = 1,
): KeyframeTrack[] {
  const d = Math.max(1, durationSeconds);
  const s = Math.max(0.2, Math.min(3, speedMultiplier));

  switch (preset) {
    case "establishing_shot":
      return [
        makeTrack("x", -140 * s, 140 * s, d, "easeInOut"),
        makeTrack("y", -25 * s, 5, d, "smooth"),
        makeTrack("z", -20, 45 * s, d, "easeOut"),
        makeTrack("zoom", 0.92, 1.05, d, "smooth"),
      ];
    case "slow_cinematic_push":
      return [
        makeTrack("x", -24, 14, d, "smooth"),
        makeTrack("y", 12, -6, d, "smooth"),
        makeTrack("z", 0, 210 * s, d, "easeInOut"),
        makeTrack("zoom", 0.96, 1.18 + 0.08 * s, d, "smooth"),
        makeTrack("orbitAngle", -0.06, 0.08 * s, d, "easeInOut"),
      ];
    case "street_tracking":
      return [
        makeTrack("x", -260 * s, 260 * s, d, "linear"),
        makeTrack("y", 36, 30, d, "smooth"),
        makeTrack("z", 25, 65 * s, d, "easeInOut"),
        makeTrack("zoom", 1.06, 1.1, d, "smooth"),
      ];
    case "aerial_reveal":
      return [
        makeTrack("x", -60, 0, d, "easeOut"),
        makeTrack("y", -210 * s, 10, d, "easeOut"),
        makeTrack("z", -80, 90 * s, d, "easeInOut"),
        makeTrack("zoom", 0.78, 1.06, d, "easeOut"),
        makeTrack("tilt", -0.35, 0.02, d, "easeOut"),
      ];
    case "dramatic_zoom":
      return [
        makeTrack("x", 0, 0, d, "cubic"),
        makeTrack("y", 0, -18, d, "cubic"),
        makeTrack("z", 0, 180 * s, d, "cubic"),
        makeTrack("zoom", 0.95, 1.65 + 0.2 * s, d, "cubic"),
      ];
    case "historical_reconstruction":
      return [
        makeTrack("x", -90 * s, 90 * s, d, "easeInOut"),
        makeTrack("y", -25, -15, d, "smooth"),
        makeTrack("z", 20, 110 * s, d, "smooth"),
        makeTrack("orbitAngle", -0.32 * s, 0.32 * s, d, "easeInOut"),
        makeTrack("zoom", 0.94, 1.08, d, "smooth", 1.02),
      ];
    case "interior_exploration":
      return [
        makeTrack("x", -120 * s, 110 * s, d, "easeInOut"),
        makeTrack("y", 18, -8, d, "smooth"),
        makeTrack("z", 10, 130 * s, d, "smooth"),
        makeTrack("zoom", 1.02, 1.24, d, "easeInOut"),
      ];
  }
}
