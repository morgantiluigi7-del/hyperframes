import { createDefaultAtmosphereConfig } from "../atmosphere/AtmosphereSystem";
import { createDefaultCameraState } from "../camera/CameraSystem";
import type {
  LayerCategory,
  LayerData,
  ScenarioPresetType,
  SceneData,
  SceneObjectData,
} from "../core/types";
import { createDefaultLayers } from "../layers/LayerSystem";
import { createDefaultLightingConfig } from "../lighting/LightingSystem";
import { buildCameraPresetTracks } from "../presets/CameraPresets";

export interface ScenarioDescriptor {
  id: ScenarioPresetType;
  name: string;
  description: string;
}

export const SCENARIO_DESCRIPTORS: ScenarioDescriptor[] = [
  {
    id: "historical_city",
    name: "Ciudad Histórica",
    description: "Avenida amplia con edificios de varios planos y vida urbana.",
  },
  {
    id: "ancient_street",
    name: "Calle Antigua",
    description: "Calzada adoquinada estrecha con farolas y fachadas históricas.",
  },
  {
    id: "metro_station",
    name: "Estación de Metro",
    description: "Boca de metro histórica, andén subterráneo y luces industriales.",
  },
  {
    id: "bunker",
    name: "Búnker",
    description: "Fortificación de hormigón 2.5D con sacos terreros y bruma fría.",
  },
  {
    id: "trenches",
    name: "Trincheras",
    description: "Línea de trincheras con barro, parapetos, humo y cielo encapotado.",
  },
  {
    id: "building_exterior",
    name: "Edificio Monumental",
    description: "Plano arquitectónico centrado en un gran edificio histórico.",
  },
  {
    id: "interior_room",
    name: "Interior de Época",
    description: "Salón histórico con muros de madera, ventanales y luz cálida.",
  },
  {
    id: "forest",
    name: "Bosque Histórico",
    description: "Profundidad de árboles en múltiples planos con rayos de sol y niebla.",
  },
  {
    id: "mountains",
    name: "Cordillera / Montañas",
    description: "Capas de picos lejanos, nubes en movimiento y neblina de altura.",
  },
  {
    id: "battlefield",
    name: "Campo de Batalla",
    description: "Terreno devastado, humo, chispas y luz dramática de conflicto.",
  },
  {
    id: "harbor",
    name: "Puerto Histórico",
    description: "Muelle de piedra, agua portuaria, cajas de carga y farolas.",
  },
  {
    id: "factory",
    name: "Fábrica Industrial",
    description: "Naves de ladrillo, humo de chimeneas e iluminación industrial.",
  },
  {
    id: "monument",
    name: "Monumento / Arco",
    description: "Arco monumental en perspectiva con árboles y plano urbano.",
  },
  {
    id: "urban_plaza",
    name: "Escenario Urbano / Plaza",
    description: "Plaza abierta con edificios perimetrales, tranvía y transeúntes.",
  },
];

let uidCounter = 1;
export function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${uidCounter++}`;
}

export function createObject(
  partial: Partial<SceneObjectData> & Pick<SceneObjectData, "name" | "layerId" | "type">,
): SceneObjectData {
  return {
    id: nextId("obj"),
    parentId: null,
    x: 0,
    y: 0,
    z: 100,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
    tint: "#ffffff",
    anchorX: 0.5,
    anchorY: 1,
    visible: true,
    locked: false,
    blur: 0,
    castShadow: true,
    shadowOpacity: 0.6,
    shadowSkew: 0.4,
    shadowScaleY: 1,
    tags: [],
    ...partial,
  };
}

function layerByCategory(layers: LayerData[], category: LayerCategory): string {
  return layers.find((l) => l.category === category)?.id ?? layers[0].id;
}

/**
 * Modular Scenario Builder producing complete, multi-layered 2.5D worlds for all 14 historical themes.
 */
export function buildScenarioScene(type: ScenarioPresetType, customName?: string): SceneData {
  const layers = createDefaultLayers();
  const farId = layerByCategory(layers, "far");
  const midId = layerByCategory(layers, "midground");
  const streetId = layerByCategory(layers, "street");
  const animId = layerByCategory(layers, "animated");
  const foreId = layerByCategory(layers, "foreground");

  const objects: SceneObjectData[] = [];
  const lighting = createDefaultLightingConfig();
  const atmosphere = createDefaultAtmosphereConfig();
  const camera = createDefaultCameraState();
  let backgroundColor = "#2a3447";

  // Common distant ridge for outdoor presets
  const addDistantRidge = (color = "#4a556e", sec = "#333d54") => {
    objects.push(
      createObject({
        name: "Horizonte Montañoso",
        layerId: farId,
        type: "iso_block",
        x: 0,
        y: 120,
        z: 500,
        castShadow: false,
        procedural: {
          primaryColor: color,
          secondaryColor: sec,
          accentColor: "#76829e",
          width: 2400,
          height: 380,
          depth: 30,
          label: "mountain",
        },
      }),
    );
  };

  const addGround = (primary: string, secondary: string, accent: string, label = "Calzada") => {
    objects.push(
      createObject({
        name: label,
        layerId: streetId,
        type: "ground_plane",
        x: 0,
        y: 520,
        z: 300,
        castShadow: false,
        procedural: {
          primaryColor: primary,
          secondaryColor: secondary,
          accentColor: accent,
          width: 2400,
          height: 520,
        },
      }),
    );
  };

  switch (type) {
    case "historical_city":
    case "ancient_street":
    case "urban_plaza": {
      backgroundColor = "#3a4659";
      addDistantRidge("#515b70", "#394154");
      addGround("#4f4c49", "#756f68", "#2a2725", "Calzada de Adoquines");

      const leftX = [-680, -430, -230];
      const rightX = [680, 430, 230];
      leftX.forEach((x, idx) => {
        objects.push(
          createObject({
            name: `Fachada Izquierda ${idx + 1}`,
            layerId: midId,
            type: "building_facade",
            x,
            y: 350 - idx * 35,
            z: 80 + idx * 95,
            scaleX: 1 - idx * 0.14,
            scaleY: 1 - idx * 0.14,
            procedural: {
              primaryColor: idx % 2 === 0 ? "#c9a982" : "#b59272",
              secondaryColor: "#8d7154",
              accentColor: "#3f342d",
              windowColor: "#ffd485",
              roofColor: "#523b34",
              width: 310,
              height: 460,
              depth: 75,
              floors: 4,
              columns: 4,
              seed: idx + 1,
            },
          }),
        );
      });
      rightX.forEach((x, idx) => {
        objects.push(
          createObject({
            name: `Fachada Derecha ${idx + 1}`,
            layerId: midId,
            type: "building_facade",
            x,
            y: 350 - idx * 35,
            z: 85 + idx * 95,
            scaleX: -(1 - idx * 0.14),
            scaleY: 1 - idx * 0.14,
            procedural: {
              primaryColor: idx % 2 === 0 ? "#d4c3aa" : "#a86b56",
              secondaryColor: "#7a6757",
              accentColor: "#34363d",
              windowColor: "#ffcb77",
              roofColor: "#3a424d",
              width: 320,
              height: 470,
              depth: 75,
              floors: 4,
              columns: 4,
              seed: idx + 4,
            },
          }),
        );
      });

      // Street lamps + lights
      [-460, 460, -240, 240].forEach((lx, i) => {
        const scale = i >= 2 ? 0.72 : 0.98;
        const ly = i >= 2 ? 260 : 380;
        objects.push(
          createObject({
            name: `Farola ${i + 1}`,
            layerId: streetId,
            type: "street_lamp",
            x: lx,
            y: ly,
            z: i >= 2 ? 190 : 70,
            scaleX: scale,
            scaleY: scale,
            procedural: {
              primaryColor: "#23282e",
              secondaryColor: "#3f4752",
              accentColor: "#ffd47d",
              width: 72,
              height: 260,
            },
          }),
        );
        lighting.lights.push({
          id: nextId("light"),
          name: `Luz Farola ${i + 1}`,
          type: "interior_warm",
          x: lx,
          y: ly - 210 * scale,
          z: 80,
          color: "#ffbe66",
          intensity: 0.9,
          radius: 190 * scale,
          angle: 0,
          enabled: true,
          flicker: 0.25,
        });
      });

      if (type === "urban_plaza") {
        objects.push(
          createObject({
            name: "Tranvía Histórico",
            layerId: animId,
            type: "prop",
            x: -80,
            y: 295,
            z: 140,
            scaleX: 0.85,
            scaleY: 0.85,
            idleMotion: { type: "drift", amplitude: 1.5, speed: 0.4, phase: 0 },
            procedural: {
              primaryColor: "#b53a2d",
              secondaryColor: "#ebd9b5",
              accentColor: "#2b2826",
              windowColor: "#ffd98a",
              width: 280,
              height: 175,
              depth: 48,
              label: "tram",
            },
          }),
        );
      }

      objects.push(
        createObject({
          name: "Cajas Primer Plano",
          layerId: foreId,
          type: "iso_block",
          x: -740,
          y: 495,
          z: 30,
          scaleX: 1.35,
          scaleY: 1.35,
          procedural: {
            primaryColor: "#755336",
            secondaryColor: "#4c3522",
            accentColor: "#241a11",
            width: 150,
            height: 110,
            depth: 38,
            label: "crates",
          },
        }),
      );
      break;
    }

    case "metro_station": {
      backgroundColor = "#1c242b";
      addGround("#3b4046", "#565d66", "#1e2124", "Andén y Vías");
      objects.push(
        createObject({
          name: "Bóveda Estación Metro",
          layerId: midId,
          type: "archway",
          x: 0,
          y: 350,
          z: 180,
          scaleX: 2.2,
          scaleY: 1.6,
          procedural: {
            primaryColor: "#476961",
            secondaryColor: "#2b423d",
            accentColor: "#d9b56c",
            width: 380,
            height: 320,
            depth: 100,
          },
        }),
      );
      [-380, 0, 380].forEach((lx, i) => {
        objects.push(
          createObject({
            name: `Lámpara Estación ${i + 1}`,
            layerId: streetId,
            type: "street_lamp",
            x: lx,
            y: 120,
            z: 90,
            procedural: {
              primaryColor: "#2b3036",
              secondaryColor: "#474f59",
              accentColor: "#ffe09c",
              width: 80,
              height: 140,
            },
          }),
        );
        lighting.lights.push({
          id: nextId("light"),
          name: `Luz Andén ${i + 1}`,
          type: "interior_warm",
          x: lx,
          y: -10,
          z: 90,
          color: "#ffd080",
          intensity: 1.1,
          radius: 260,
          angle: 0,
          enabled: true,
          flicker: 0.2,
        });
      });
      lighting.ambientColor = "#1a2433";
      lighting.ambientIntensity = 0.48;
      atmosphere.fog.color = "#63717d";
      atmosphere.fog.intensity = 0.42;
      break;
    }

    case "bunker":
    case "trenches":
    case "battlefield": {
      backgroundColor = "#282d33";
      addDistantRidge("#3c414a", "#262a30");
      addGround("#544434", "#3d3125", "#241c15", "Terreno y Barro");
      objects.push(
        createObject({
          name: type === "bunker" ? "Búnker Principal" : "Fortificación",
          layerId: midId,
          type: "iso_block",
          x: type === "bunker" ? 0 : -260,
          y: 330,
          z: 140,
          scaleX: type === "bunker" ? 1.45 : 1.0,
          scaleY: type === "bunker" ? 1.45 : 1.0,
          procedural: {
            primaryColor: "#6b706d",
            secondaryColor: "#464a47",
            accentColor: "#191b1a",
            width: 360,
            height: 190,
            depth: 85,
            label: "bunker",
          },
        }),
      );
      [-480, -140, 220, 520].forEach((sx, idx) => {
        objects.push(
          createObject({
            name: `Parapeto Sacos ${idx + 1}`,
            layerId: streetId,
            type: "iso_block",
            x: sx,
            y: 410 + (idx % 2) * 35,
            z: 80 + idx * 15,
            procedural: {
              primaryColor: "#8c7a5b",
              secondaryColor: "#61533b",
              accentColor: "#362d1f",
              width: 230,
              height: 85,
              depth: 28,
              label: "sandbags",
            },
          }),
        );
      });
      lighting.ambientColor = "#3f4754";
      lighting.ambientIntensity = 0.62;
      lighting.sunColor = "#d4dae6";
      lighting.sunIntensity = 0.45;
      atmosphere.smoke.enabled = true;
      atmosphere.smoke.intensity = 0.55;
      atmosphere.fog.intensity = 0.48;
      atmosphere.fog.color = "#87919c";
      atmosphere.light_rays.enabled = false;
      break;
    }

    case "building_exterior":
    case "monument": {
      backgroundColor = "#3d4c63";
      addDistantRidge("#596780", "#3f4b61");
      addGround("#69635a", "#8c8376", "#3b3731", "Explanada Histórica");
      objects.push(
        createObject({
          name: type === "monument" ? "Arco Monumental" : "Edificio Principal",
          layerId: midId,
          type: type === "monument" ? "archway" : "building_facade",
          x: 0,
          y: 340,
          z: 140,
          scaleX: 1.3,
          scaleY: 1.3,
          procedural: {
            primaryColor: "#d9ccb8",
            secondaryColor: "#8d8376",
            accentColor: "#363b45",
            windowColor: "#ffcf7d",
            roofColor: "#37424d",
            width: 380,
            height: 440,
            depth: 95,
            floors: 5,
            columns: 5,
          },
        }),
      );
      [-520, 520].forEach((tx, idx) => {
        objects.push(
          createObject({
            name: `Árbol Simétrico ${idx + 1}`,
            layerId: foreId,
            type: "tree",
            x: tx,
            y: 450,
            z: 45,
            idleMotion: { type: "sway", amplitude: 0.9, speed: 1.1, phase: idx },
            procedural: {
              primaryColor: "#6e7c44",
              secondaryColor: "#4c592d",
              accentColor: "#4a3628",
              width: 210,
              height: 320,
            },
          }),
        );
      });
      break;
    }

    case "interior_room": {
      backgroundColor = "#211915";
      addGround("#664b35", "#4a3524", "#2e2015", "Parqué Histórico");
      [-460, 0, 460].forEach((wx, i) => {
        objects.push(
          createObject({
            name: `Pared Interior ${i + 1}`,
            layerId: midId,
            type: "building_facade",
            x: wx,
            y: 320,
            z: 160,
            procedural: {
              primaryColor: "#8f7d67",
              secondaryColor: "#5c4330",
              accentColor: "#3b2b1e",
              windowColor: "#ffe0a8",
              roofColor: "#453528",
              width: 450,
              height: 420,
              depth: 45,
              floors: 1,
              columns: 3,
            },
          }),
        );
      });
      lighting.ambientColor = "#241b17";
      lighting.ambientIntensity = 0.45;
      lighting.lights.push({
        id: nextId("light"),
        name: "Luz Ventanal Interior",
        type: "interior_warm",
        x: 0,
        y: -40,
        z: 120,
        color: "#ffd089",
        intensity: 1.3,
        radius: 360,
        angle: 0,
        enabled: true,
      });
      atmosphere.clouds.enabled = false;
      atmosphere.dust.intensity = 0.65;
      break;
    }

    case "forest":
    case "mountains": {
      backgroundColor = "#384b61";
      addDistantRidge("#4a5c78", "#303f54");
      addGround("#3c4a31", "#2a3622", "#1b2416", "Terreno Natural");
      const count = type === "forest" ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const px = -780 + i * (1560 / Math.max(1, count - 1));
        const depth = 60 + (i % 3) * 110;
        const sc = 1.2 - (depth - 60) * 0.002;
        objects.push(
          createObject({
            name: `Pino ${i + 1}`,
            layerId: depth < 120 ? foreId : midId,
            type: "tree",
            x: px,
            y: 430 - (depth - 60) * 0.6,
            z: depth,
            scaleX: sc,
            scaleY: sc,
            idleMotion: { type: "sway", amplitude: 1.0, speed: 1.2, phase: i * 0.8 },
            procedural: {
              primaryColor: "#2d4739",
              secondaryColor: "#1d3026",
              accentColor: "#3d2b1f",
              width: 190,
              height: 350,
            },
          }),
        );
      }
      atmosphere.leaves.enabled = type === "forest";
      atmosphere.light_rays.intensity = 0.6;
      break;
    }

    case "harbor": {
      backgroundColor = "#2a3d52";
      addDistantRidge("#4b5d73", "#344254");
      addGround("#28455c", "#6d665d", "#1b2d3d", "Muelle y Agua");
      [-550, -180].forEach((bx, idx) => {
        objects.push(
          createObject({
            name: `Almacén Portuario ${idx + 1}`,
            layerId: midId,
            type: "building_facade",
            x: bx,
            y: 310,
            z: 180 + idx * 40,
            procedural: {
              primaryColor: "#8f6c53",
              secondaryColor: "#5c4534",
              accentColor: "#2e2520",
              windowColor: "#ffd485",
              roofColor: "#3a3f47",
              width: 320,
              height: 300,
              depth: 70,
              floors: 2,
              columns: 4,
            },
          }),
        );
      });
      objects.push(
        createObject({
          name: "Cajas de Carga",
          layerId: foreId,
          type: "iso_block",
          x: 520,
          y: 470,
          z: 45,
          scaleX: 1.4,
          scaleY: 1.4,
          procedural: {
            primaryColor: "#855f3d",
            secondaryColor: "#593e26",
            accentColor: "#2e2217",
            width: 140,
            height: 100,
            depth: 35,
            label: "crates",
          },
        }),
      );
      break;
    }

    case "factory": {
      backgroundColor = "#2b2d33";
      addGround("#403e3c", "#575350", "#211f1e", "Patio Industrial");
      [-320, 260].forEach((fx, idx) => {
        objects.push(
          createObject({
            name: `Nave Industrial ${idx + 1}`,
            layerId: midId,
            type: "building_facade",
            x: fx,
            y: 340,
            z: 150 + idx * 45,
            procedural: {
              primaryColor: "#694338",
              secondaryColor: "#452b24",
              accentColor: "#2b2d30",
              windowColor: "#ffbe6b",
              roofColor: "#2c3036",
              width: 440,
              height: 360,
              depth: 90,
              floors: 2,
              columns: 6,
            },
          }),
        );
      });
      atmosphere.smoke.enabled = true;
      atmosphere.smoke.intensity = 0.65;
      atmosphere.smoke.opacity = 0.45;
      break;
    }
  }

  const descriptor = SCENARIO_DESCRIPTORS.find((d) => d.id === type);
  return {
    id: nextId("scene"),
    name: customName ?? descriptor?.name ?? "Escena Histórica",
    description: descriptor?.description ?? "",
    duration: 12,
    fps: 30,
    width: 1920,
    height: 1080,
    backgroundColor,
    layers,
    objects,
    camera,
    lighting,
    atmosphere,
    tracks: buildCameraPresetTracks("slow_cinematic_push", 12, 1),
  };
}
