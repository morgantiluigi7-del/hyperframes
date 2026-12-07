import { createDefaultAtmosphereConfig } from "../atmosphere/AtmosphereSystem";
import { createDefaultCameraState } from "../camera/CameraSystem";
import type { KeyframeTrack, SceneData, SceneObjectData } from "../core/types";
import { createDefaultLayers } from "../layers/LayerSystem";
import { createDefaultLightingConfig } from "../lighting/LightingSystem";
import { createObject, nextId } from "../scene/ScenarioBuilder";

/**
 * Mandatory Cinematic Demo: MADRID, 1919.
 * Multi-plane 2.5D historical Madrid street with receding early-20th-century facades,
 * wrought-iron streetlamps, cobblestone street, period tram, foreground depth anchors,
 * golden afternoon lighting, light mist, and a smooth travelling camera toward the background.
 */
export function createMadrid1919DemoScene(): SceneData {
  const layers = createDefaultLayers();
  const skyLayer = layers.find((l) => l.category === "sky")!;
  const farLayer = layers.find((l) => l.category === "far")!;
  const midLayer = layers.find((l) => l.category === "midground")!;
  const streetLayer = layers.find((l) => l.category === "street")!;
  const animLayer = layers.find((l) => l.category === "animated")!;
  const foreLayer = layers.find((l) => l.category === "foreground")!;

  // Tune layer depths for dramatic 2.5D perspective travelling
  skyLayer.z = 1100;
  skyLayer.parallaxSpeed = 0.03;
  farLayer.z = 720;
  farLayer.parallaxSpeed = 0.2;
  midLayer.z = 340;
  midLayer.parallaxSpeed = 0.56;
  streetLayer.z = 210;
  streetLayer.parallaxSpeed = 0.84;
  animLayer.z = 155;
  animLayer.parallaxSpeed = 0.94;
  foreLayer.z = 62;
  foreLayer.parallaxSpeed = 1.32;

  const objects: SceneObjectData[] = [];
  const lighting = createDefaultLightingConfig();

  // 1. Atmospheric Golden Sky Backdrop & Distant Sierra de Guadarrama + Madrid Towers
  objects.push(
    createObject({
      name: "Sierra de Guadarrama Lejana",
      layerId: farLayer.id,
      type: "iso_block",
      x: 0,
      y: 120,
      z: 620,
      castShadow: false,
      procedural: {
        primaryColor: "#5c667d",
        secondaryColor: "#3f485e",
        accentColor: "#8d98b0",
        width: 2600,
        height: 360,
        depth: 30,
        label: "mountain",
      },
    }),
    createObject({
      name: "Cúpula y Torreón Histórico (Fondo)",
      layerId: farLayer.id,
      type: "building_facade",
      x: 40,
      y: 165,
      z: 490,
      scaleX: 0.42,
      scaleY: 0.42,
      castShadow: false,
      procedural: {
        primaryColor: "#a69686",
        secondaryColor: "#75685d",
        accentColor: "#3a3c45",
        windowColor: "#ffd485",
        roofColor: "#354352",
        width: 340,
        height: 520,
        depth: 80,
        floors: 5,
        columns: 4,
        seed: 2,
      },
    }),
    createObject({
      name: "Arco Monumental del Fondo",
      layerId: farLayer.id,
      type: "archway",
      x: 0,
      y: 205,
      z: 420,
      scaleX: 0.58,
      scaleY: 0.58,
      procedural: {
        primaryColor: "#cfc0ab",
        secondaryColor: "#8f806c",
        accentColor: "#403931",
        width: 380,
        height: 340,
        depth: 75,
      },
    }),
  );

  // 2. Cobblestone Street, Raised Sidewalks & Tram Rails
  objects.push(
    createObject({
      name: "Calzada de Adoquines y Vías de Tranvía",
      layerId: streetLayer.id,
      type: "ground_plane",
      x: 0,
      y: 540,
      z: 320,
      castShadow: false,
      procedural: {
        primaryColor: "#4c4743",
        secondaryColor: "#7a7268",
        accentColor: "#262321",
        width: 2500,
        height: 400,
      },
    }),
  );

  // 3. Multi-plane 1919 Madrid Facades (5 receding pairs forming deep street canyon)
  const facadeSpecs = [
    { dist: 0, x: 760, y: 420, z: 60, scale: 1.06, colorL: "#cfa97e", colorR: "#d9c6ac" },
    { dist: 1, x: 525, y: 365, z: 150, scale: 0.86, colorL: "#b8765c", colorR: "#c7a47c" },
    { dist: 2, x: 355, y: 315, z: 240, scale: 0.69, colorL: "#d6c3a9", colorR: "#a66550" },
    { dist: 3, x: 235, y: 272, z: 330, scale: 0.54, colorL: "#bf9b73", colorR: "#cdb89e" },
    { dist: 4, x: 145, y: 235, z: 420, scale: 0.42, colorL: "#9e6854", colorR: "#b89f84" },
  ];

  facadeSpecs.forEach((spec, idx) => {
    objects.push(
      createObject({
        name: `Edificio Madrid Izq. Plano ${idx + 1}`,
        layerId: midLayer.id,
        type: "building_facade",
        x: -spec.x,
        y: spec.y,
        z: spec.z,
        scaleX: spec.scale,
        scaleY: spec.scale,
        procedural: {
          primaryColor: spec.colorL,
          secondaryColor: "#7d644d",
          accentColor: "#362d27",
          windowColor: "#ffcf7d",
          roofColor: idx % 2 === 0 ? "#4d3730" : "#353e47",
          width: 320,
          height: 490,
          depth: 82,
          floors: 4,
          columns: 4,
          seed: idx + 1,
        },
      }),
      createObject({
        name: `Edificio Madrid Der. Plano ${idx + 1}`,
        layerId: midLayer.id,
        type: "building_facade",
        x: spec.x,
        y: spec.y,
        z: spec.z + 5,
        scaleX: -spec.scale, // mirrored 2.5D side extrusion facing inward toward street!
        scaleY: spec.scale,
        procedural: {
          primaryColor: spec.colorR,
          secondaryColor: "#786858",
          accentColor: "#2f3238",
          windowColor: "#ffd485",
          roofColor: idx % 2 === 0 ? "#38414a" : "#573b32",
          width: 325,
          height: 500,
          depth: 82,
          floors: 4,
          columns: 4,
          seed: idx + 7,
        },
      }),
    );
  });

  // 4. Wrought-Iron 1919 Streetlamps with Warm Gas/Electric Glows
  const lampSpecs = [
    { x: -490, y: 425, z: 80, scale: 1.0 },
    { x: 490, y: 425, z: 82, scale: 1.0 },
    { x: -310, y: 335, z: 170, scale: 0.78 },
    { x: 310, y: 335, z: 172, scale: 0.78 },
    { x: -185, y: 265, z: 270, scale: 0.58 },
    { x: 185, y: 265, z: 272, scale: 0.58 },
  ];

  lampSpecs.forEach((lamp, i) => {
    objects.push(
      createObject({
        name: `Farola 1919 #${i + 1}`,
        layerId: streetLayer.id,
        type: "street_lamp",
        x: lamp.x,
        y: lamp.y,
        z: lamp.z,
        scaleX: lamp.scale,
        scaleY: lamp.scale,
        procedural: {
          primaryColor: "#1f2429",
          secondaryColor: "#3a424d",
          accentColor: "#ffd680",
          width: 72,
          height: 270,
        },
      }),
    );
    lighting.lights.push({
      id: nextId("light"),
      name: `Luz Farola #${i + 1}`,
      type: "interior_warm",
      x: lamp.x,
      y: lamp.y - 235 * lamp.scale,
      z: lamp.z,
      color: "#ffbe63",
      intensity: 0.95,
      radius: 175 * lamp.scale,
      angle: 0,
      enabled: true,
      flicker: 0.28,
    });
  });

  // 5. Animated Street Life: Madrid Tram & Period Pedestrians
  const tram = createObject({
    name: "Tranvía de Madrid (1919)",
    layerId: animLayer.id,
    type: "prop",
    x: 42,
    y: 300,
    z: 185,
    scaleX: 0.72,
    scaleY: 0.72,
    idleMotion: { type: "bob", amplitude: 0.22, speed: 6.5, phase: 0 },
    procedural: {
      primaryColor: "#b53a2d",
      secondaryColor: "#ebd9b5",
      accentColor: "#262321",
      windowColor: "#ffda8c",
      width: 280,
      height: 175,
      depth: 48,
      label: "tram",
    },
  });
  objects.push(tram);

  const pedestrian1 = createObject({
    name: "Transeúnte Acera Izquierda",
    layerId: animLayer.id,
    type: "silhouette",
    x: -365,
    y: 360,
    z: 140,
    scaleX: 0.84,
    scaleY: 0.84,
    idleMotion: { type: "bob", amplitude: 0.35, speed: 4.2, phase: 0.4 },
    procedural: {
      primaryColor: "#232026",
      secondaryColor: "#3d373c",
      accentColor: "#8c6f52",
      width: 64,
      height: 165,
      label: "person",
    },
  });
  const pedestrian2 = createObject({
    name: "Transeúnte Acera Derecha",
    layerId: animLayer.id,
    type: "silhouette",
    x: 260,
    y: 295,
    z: 220,
    scaleX: 0.68,
    scaleY: 0.68,
    idleMotion: { type: "bob", amplitude: 0.3, speed: 3.8, phase: 1.5 },
    procedural: {
      primaryColor: "#211f24",
      secondaryColor: "#36323a",
      accentColor: "#7a644e",
      width: 64,
      height: 165,
      label: "person",
    },
  });
  objects.push(pedestrian1, pedestrian2);

  // 6. Foreground Elements (strong parallax sweep as camera travels down the street)
  objects.push(
    createObject({
      name: "Cajas Mercado Primer Plano Izq.",
      layerId: foreLayer.id,
      type: "iso_block",
      x: -640,
      y: 475,
      z: 38,
      scaleX: 1.35,
      scaleY: 1.35,
      procedural: {
        primaryColor: "#6e4e33",
        secondaryColor: "#45301f",
        accentColor: "#21170e",
        width: 150,
        height: 105,
        depth: 38,
        label: "crates",
      },
    }),
    createObject({
      name: "Árbol Bulevar Primer Plano Der.",
      layerId: foreLayer.id,
      type: "tree",
      x: 690,
      y: 485,
      z: 32,
      scaleX: 1.28,
      scaleY: 1.28,
      idleMotion: { type: "sway", amplitude: 0.85, speed: 1.1, phase: 0.5 },
      procedural: {
        primaryColor: "#7a6e3b",
        secondaryColor: "#4f4a26",
        accentColor: "#3b2b20",
        width: 210,
        height: 360,
      },
    }),
    createObject({
      name: "Silueta Espectador Primer Plano",
      layerId: foreLayer.id,
      type: "silhouette",
      x: -520,
      y: 490,
      z: 28,
      scaleX: 1.2,
      scaleY: 1.2,
      opacity: 0.92,
      procedural: {
        primaryColor: "#17151a",
        secondaryColor: "#29252e",
        accentColor: "#5c4b3b",
        width: 64,
        height: 165,
        label: "person",
      },
    }),
  );

  // 7. Golden Afternoon Lighting + Warm Café Interior Spill
  lighting.ambientColor = "#3a344a";
  lighting.ambientIntensity = 0.78;
  lighting.sunAngle = 32;
  lighting.sunColor = "#ffcc82";
  lighting.sunIntensity = 1.05;
  lighting.timeOfDay = 17.7;
  lighting.shadowsEnabled = true;
  lighting.shadowColor = "#120f1a";
  lighting.shadowGlobalOpacity = 0.44;
  lighting.shadowGlobalAngle = 24;
  lighting.gradientOverlayTop = "#1f304a";
  lighting.gradientOverlayBottom = "#e8a258";
  lighting.gradientOpacity = 0.22;
  lighting.vignetteIntensity = 0.36;

  // 8. Atmospheric Depth: Light Golden Mist, Dust Motes, God Rays, Clouds, Subtle Film Grain
  const atmosphere = createDefaultAtmosphereConfig();
  atmosphere.fog.enabled = true;
  atmosphere.fog.intensity = 0.38;
  atmosphere.fog.opacity = 0.3;
  atmosphere.fog.color = "#ead7bd";
  atmosphere.dust.enabled = true;
  atmosphere.dust.intensity = 0.5;
  atmosphere.light_rays.enabled = true;
  atmosphere.light_rays.intensity = 0.48;
  atmosphere.light_rays.direction = 30;
  atmosphere.clouds.enabled = true;
  atmosphere.clouds.intensity = 0.42;
  atmosphere.film_grain.enabled = true;
  atmosphere.film_grain.opacity = 0.1;

  // 9. Camera & Travelling Animation toward the background
  const camera = createDefaultCameraState();
  camera.z = -35;
  camera.zoom = 0.92;
  camera.fovScale = 1.12;
  camera.dofEnabled = true;
  camera.dofFocusZ = 220;
  camera.dofRange = 170;
  camera.dofBlurAmount = 2.2;

  const duration = 14;
  const tracks: KeyframeTrack[] = [
    {
      id: "track_m1919_cam_z",
      targetType: "camera",
      targetId: "camera",
      property: "z",
      enabled: true,
      keyframes: [
        { id: "kf_cz0", time: 0, value: -35, easing: "easeInOut" },
        { id: "kf_cz1", time: duration, value: 230, easing: "easeInOut" },
      ],
    },
    {
      id: "track_m1919_cam_zoom",
      targetType: "camera",
      targetId: "camera",
      property: "zoom",
      enabled: true,
      keyframes: [
        { id: "kf_czm0", time: 0, value: 0.92, easing: "smooth" },
        { id: "kf_czm1", time: duration, value: 1.24, easing: "smooth" },
      ],
    },
    {
      id: "track_m1919_cam_x",
      targetType: "camera",
      targetId: "camera",
      property: "x",
      enabled: true,
      keyframes: [
        { id: "kf_cx0", time: 0, value: -18, easing: "smooth" },
        { id: "kf_cx1", time: duration, value: 12, easing: "smooth" },
      ],
    },
    {
      id: "track_m1919_cam_y",
      targetType: "camera",
      targetId: "camera",
      property: "y",
      enabled: true,
      keyframes: [
        { id: "kf_cy0", time: 0, value: 18, easing: "smooth" },
        { id: "kf_cy1", time: duration, value: -16, easing: "smooth" },
      ],
    },
    {
      id: "track_m1919_cam_orbit",
      targetType: "camera",
      targetId: "camera",
      property: "orbitAngle",
      enabled: true,
      keyframes: [
        { id: "kf_co0", time: 0, value: -0.05, easing: "easeInOut" },
        { id: "kf_co1", time: duration, value: 0.06, easing: "easeInOut" },
      ],
    },
    {
      id: "track_m1919_tram_y",
      targetType: "object",
      targetId: tram.id,
      property: "y",
      enabled: true,
      keyframes: [
        { id: "kf_ty0", time: 0, value: 330, easing: "linear" },
        { id: "kf_ty1", time: duration, value: 235, easing: "linear" },
      ],
    },
    {
      id: "track_m1919_tram_scale",
      targetType: "object",
      targetId: tram.id,
      property: "scaleX",
      enabled: true,
      keyframes: [
        { id: "kf_tsx0", time: 0, value: 0.82, easing: "linear" },
        { id: "kf_tsx1", time: duration, value: 0.48, easing: "linear" },
      ],
    },
    {
      id: "track_m1919_tram_scaleY",
      targetType: "object",
      targetId: tram.id,
      property: "scaleY",
      enabled: true,
      keyframes: [
        { id: "kf_tsy0", time: 0, value: 0.82, easing: "linear" },
        { id: "kf_tsy1", time: duration, value: 0.48, easing: "linear" },
      ],
    },
    {
      id: "track_m1919_ped1_y",
      targetType: "object",
      targetId: pedestrian1.id,
      property: "y",
      enabled: true,
      keyframes: [
        { id: "kf_p1y0", time: 0, value: 380, easing: "linear" },
        { id: "kf_p1y1", time: duration, value: 315, easing: "linear" },
      ],
    },
    {
      id: "track_m1919_ped1_x",
      targetType: "object",
      targetId: pedestrian1.id,
      property: "x",
      enabled: true,
      keyframes: [
        { id: "kf_p1x0", time: 0, value: -390, easing: "linear" },
        { id: "kf_p1x1", time: duration, value: -280, easing: "linear" },
      ],
    },
  ];

  return {
    id: "scene_madrid_1919_demo",
    name: "Madrid, 1919 (Demo Cinematográfica)",
    description:
      "Calle histórica madrileña de 1919 con fachadas en perspectiva 2.5D, farolas de época, tranvía, bruma dorada y travelling cinematográfico lento hacia el fondo.",
    duration,
    fps: 30,
    width: 1920,
    height: 1080,
    backgroundColor: "#2d394d",
    layers,
    objects,
    camera,
    lighting,
    atmosphere,
    tracks,
  };
}
