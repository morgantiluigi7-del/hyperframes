import type { AtmosphereConfig } from "../core/types";
import { createDefaultAtmosphereConfig } from "../atmosphere/AtmosphereSystem";

export interface AtmospherePreset {
  id: string;
  name: string;
  description: string;
  build: () => AtmosphereConfig;
}

export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    id: "madrid_1919_mist",
    name: "Bruma Dorada de Época",
    description: "Niebla ligera, motas de polvo iluminadas, rayos de sol y grano fino.",
    build: () => createDefaultAtmosphereConfig(),
  },
  {
    id: "stormy_battlefield",
    name: "Tormenta y Campo de Batalla",
    description: "Lluvia intensa, humo denso, viento lateral y niebla baja.",
    build: () => {
      const cfg = createDefaultAtmosphereConfig();
      cfg.rain.enabled = true;
      cfg.rain.intensity = 0.8;
      cfg.rain.density = 0.75;
      cfg.smoke.enabled = true;
      cfg.smoke.intensity = 0.65;
      cfg.smoke.opacity = 0.45;
      cfg.fog.enabled = true;
      cfg.fog.intensity = 0.55;
      cfg.fog.color = "#7c8491";
      cfg.wind.enabled = true;
      cfg.wind.intensity = 0.6;
      cfg.light_rays.enabled = false;
      return cfg;
    },
  },
  {
    id: "winter_archive",
    name: "Invierno Histórico",
    description: "Nieve cayendo suave con niebla fría y viento moderado.",
    build: () => {
      const cfg = createDefaultAtmosphereConfig();
      cfg.snow.enabled = true;
      cfg.snow.intensity = 0.75;
      cfg.snow.density = 0.65;
      cfg.fog.enabled = true;
      cfg.fog.color = "#d9e5f2";
      cfg.fog.intensity = 0.45;
      cfg.dust.enabled = false;
      cfg.light_rays.enabled = false;
      return cfg;
    },
  },
  {
    id: "autumn_park",
    name: "Otoño y Hojas al Viento",
    description: "Hojas arrastradas por el viento, rayos de sol suaves y polvo cálido.",
    build: () => {
      const cfg = createDefaultAtmosphereConfig();
      cfg.leaves.enabled = true;
      cfg.leaves.intensity = 0.7;
      cfg.leaves.density = 0.55;
      cfg.wind.enabled = true;
      cfg.wind.intensity = 0.45;
      cfg.light_rays.enabled = true;
      cfg.light_rays.intensity = 0.55;
      return cfg;
    },
  },
];
