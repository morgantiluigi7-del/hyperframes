import type { QualityMode } from "./types";

export interface QualitySettings {
  mode: QualityMode;
  resolutionScale: number;
  antialias: boolean;
  maxParticles: number;
  allowBlur: boolean;
  allowGodRays: boolean;
  allowFilmGrain: boolean;
  allowDynamicMasks: boolean;
  shadowQuality: "off" | "simple" | "soft";
  autoCacheStaticLayers: boolean;
}

const QUALITY_PROFILES: Record<QualityMode, QualitySettings> = {
  low: {
    mode: "low",
    resolutionScale: 0.75,
    antialias: false,
    maxParticles: 90,
    allowBlur: false,
    allowGodRays: false,
    allowFilmGrain: false,
    allowDynamicMasks: false,
    shadowQuality: "simple",
    autoCacheStaticLayers: true,
  },
  medium: {
    mode: "medium",
    resolutionScale: 1.0,
    antialias: true,
    maxParticles: 240,
    allowBlur: true,
    allowGodRays: true,
    allowFilmGrain: true,
    allowDynamicMasks: true,
    shadowQuality: "simple",
    autoCacheStaticLayers: true,
  },
  high: {
    mode: "high",
    resolutionScale: Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2),
    antialias: true,
    maxParticles: 550,
    allowBlur: true,
    allowGodRays: true,
    allowFilmGrain: true,
    allowDynamicMasks: true,
    shadowQuality: "soft",
    autoCacheStaticLayers: false,
  },
};

export function getQualitySettings(mode: QualityMode): QualitySettings {
  return { ...QUALITY_PROFILES[mode] };
}
