/**
 * World templates: complete, ready-to-shoot worlds built only through the
 * public ChronoWorldAPI (one transaction each, so one undo step). The server,
 * the CLI, the browser client and the editor's "Nuevo mundo" dialog all read
 * this one registry.
 */
import type { ChronoWorldAPI } from "./api";
import type { Vec3 } from "./schema";
import {
  buildBunkerInterior,
  buildMadridStreet1919,
  buildingEntrance,
  lowAngleTravelling,
  seededRandom,
} from "./generators";

export const TEMPLATE_IDS = [
  "empty",
  "madrid_1919",
  "madrid_noche",
  "plaza_monumental",
  "pueblo_castellano",
  "puerto_1920",
  "trinchera_1916",
  "barrio_industrial",
  "bunker",
] as const;
export type TemplateName = (typeof TEMPLATE_IDS)[number];

export interface WorldTemplate {
  id: TemplateName;
  name: string;
  description: string;
  build(world: ChronoWorldAPI): void;
}

const r3 = (n: number) => Math.round(n * 100) / 100;

/** Walk a character from `from` to `to` over `seconds`. */
function walk(world: ChronoWorldAPI, id: string, from: Vec3, to: Vec3, seconds: number): void {
  world.animateEntity({
    entityId: id,
    timelineName: "Paseo",
    keyframes: [
      { time: 0, position: from },
      { time: seconds, position: to },
    ],
  });
}

/* ------------------------------------------------------------------ */

function madridStreet(world: ChronoWorldAPI): void {
  world.transaction("Calle de Madrid 1919", () => {
    const street = buildMadridStreet1919(world);
    const entrance = buildingEntrance(world, street.buildings[2]);
    lowAngleTravelling(world, {
      target: entrance.point,
      direction: entrance.direction,
      from: 9,
      to: 3,
    });
  });
}

function madridNight(world: ChronoWorldAPI): void {
  world.transaction("Madrid de noche", () => {
    const street = buildMadridStreet1919(world, { characters: 4, seed: 2207 });
    world.setEnvironment({ preset: "night" });
    world.createShot({ type: "establishing", subjectId: street.street, makeActive: false });
    world.createShot({ type: "low_tracking", subjectId: street.walkers[0], duration: 10 });
  });
}

/** A grand square: bronze monument, two fountains, gardens, classical palaces all round. */
function monumentalSquare(world: ChronoWorldAPI): void {
  const rand = seededRandom(1898);
  world.transaction("Plaza monumental", () => {
    world.setEnvironment({ preset: "day", backdrop: "city" });
    world.createTerrain({
      name: "Pavimento de la plaza",
      position: [0, 0, 0],
      width: 76,
      depth: 76,
      surface: "stone",
      color: "#a39a8b",
    });
    const statue = world.createObject({
      assetId: "statue_monument",
      name: "Monumento",
      position: [0, 0, 0],
      rotation: [0, 0, 0],
    });
    for (const x of [-16, 16])
      world.createObject({ assetId: "fountain", name: "Fuente", position: [x, 0, 6] });
    // ring of acacias, hedges, lamps and benches round the monument
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 26, Math.cos(a) * 26];
      if (Math.abs(z) > 20 && Math.abs(x) < 6) continue; // keep the axes open
      world.createObject({
        assetId: k % 2 ? "tree" : "lamp_post_1919",
        position: [r3(x), 0, r3(z)],
        rotation: [0, r3(rand() * 360), 0],
      });
    }
    for (const [x, z, rot] of [
      [-9, -9, 45],
      [9, -9, -45],
      [-9, 9, 135],
      [9, 9, -135],
    ] as const) {
      world.createObject({ assetId: "hedge", position: [x, 0, z], rotation: [0, rot, 0] });
      world.createObject({
        assetId: "bench",
        position: [r3(x * 1.25), 0, r3(z * 1.25)],
        rotation: [0, rot + 180, 0],
      });
    }
    world.createObject({ assetId: "kiosk", position: [-24, 0, -14] });
    world.createObject({ assetId: "poster_column", position: [24, 0, 14] });
    // classical palaces on all four sides, leaving the avenues open
    const facades = ["#d4b48a", "#c9a27c", "#e0c7a0", "#bf9a76"];
    const sides: Array<{ yaw: number; at: (o: number) => [number, number] }> = [
      { yaw: 0, at: (o) => [o, -46] },
      { yaw: 180, at: (o) => [o, 46] },
      { yaw: 90, at: (o) => [-46, o] },
      { yaw: -90, at: (o) => [46, o] },
    ];
    let n = 0;
    for (const side of sides)
      for (const o of [-26, 26]) {
        const [x, z] = side.at(o);
        world.createBuilding({
          assetId: "building_classical",
          name: `Palacio ${++n}`,
          position: [x, 0, z],
          rotation: [0, side.yaw, 0],
          width: 30,
          depth: 14,
          floors: 5 + (n % 2),
          facadeColor: facades[n % facades.length],
          seed: 300 + n,
        });
      }
    const cast = ["man_suit_1919", "woman_dress_1919", "child_1919", "officer_1936"];
    let firstWalker = "";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const from: Vec3 = [r3(Math.sin(a) * 20), 0, r3(Math.cos(a) * 20)];
      const to: Vec3 = [r3(Math.sin(a + 0.7) * 14), 0, r3(Math.cos(a + 0.7) * 14)];
      const id = world.createCharacter({
        assetId: cast[i % cast.length],
        name: `Paseante ${i + 1}`,
        position: from,
      });
      if (!firstWalker) firstWalker = id;
      walk(world, id, from, to, 14);
    }
    world.createShot({ type: "crane_down", subjectId: statue, makeActive: false });
    world.createShot({ type: "arc", subjectId: statue, duration: 12 });
  });
}

/** Castilian village square at golden hour: fountain, market, carts, haystacks, fields. */
function castilianVillage(world: ChronoWorldAPI): void {
  const rand = seededRandom(1905);
  world.transaction("Pueblo castellano", () => {
    world.setEnvironment({
      preset: "golden_hour",
      backdrop: "countryside",
      groundColor: "#8f7a58",
    });
    world.createTerrain({
      name: "Plaza de tierra",
      position: [0, 0, 0],
      width: 56,
      depth: 56,
      surface: "dirt",
      color: "#a88d66",
    });
    world.createStreet({
      assetId: "street_dirt",
      name: "Camino real",
      position: [0, 0, 58],
      length: 60,
    });
    const fountain = world.createObject({
      assetId: "fountain",
      name: "Fuente",
      position: [0, 0, 0],
    });
    world.createObject({ assetId: "well", position: [-14, 0, -10] });
    const whites = ["#efe7d6", "#e9dcc3", "#d9c09a", "#e6d4b3", "#cfae86"];
    const ring: Array<{ yaw: number; at: (o: number) => [number, number] }> = [
      { yaw: 0, at: (o) => [o, -26] },
      { yaw: 180, at: (o) => [o, 26] },
      { yaw: 90, at: (o) => [-26, o] },
      { yaw: -90, at: (o) => [26, o] },
    ];
    let n = 0;
    for (const side of ring)
      for (const o of [-20, -12, 12, 20]) {
        const [x, z] = side.at(o);
        world.createBuilding({
          assetId: "building_modest",
          name: `Casa ${++n}`,
          position: [x, 0, z],
          rotation: [0, side.yaw, 0],
          width: 7.8,
          depth: 8,
          floors: 2 + Math.floor(rand() * 2),
          facadeColor: whites[Math.floor(rand() * whites.length)],
          shopSign: n === 3 ? "TABERNA" : n === 9 ? "HERRERÍA" : "",
          seed: 700 + n,
        });
      }
    world.createBuilding({
      assetId: "building_classical",
      name: "Ayuntamiento",
      position: [0, 0, -29],
      width: 13,
      depth: 12,
      floors: 3,
      facadeColor: "#d7bf97",
      seed: 1905,
    });
    // market along the east side
    for (let k = 0; k < 3; k++)
      world.createObject({
        assetId: "market_stall",
        position: [14, 0, -8 + k * 5],
        rotation: [0, -90, 0],
      });
    world.createObject({ assetId: "horse_cart", position: [-8, 0, 12], rotation: [0, 30, 0] });
    for (let k = 0; k < 5; k++)
      world.createObject({
        assetId: k % 2 ? "barrel" : "crate",
        position: [r3(10 + rand() * 3), 0.25, r3(-12 + rand() * 18)],
        rotation: [0, r3(rand() * 90), 0],
        scale: [0.75, 0.75, 0.75],
      });
    // the edge of the village: fences, haystacks, telegraph line along the road
    for (let k = 0; k < 6; k++) {
      world.createObject({
        assetId: "wooden_fence",
        position: [-6.5, 0, 34 + k * 3.1],
        rotation: [0, 90, 0],
      });
      world.createObject({
        assetId: "wooden_fence",
        position: [6.5, 0, 34 + k * 3.1],
        rotation: [0, 90, 0],
      });
    }
    for (const [x, z] of [
      [-16, 44],
      [-21, 52],
      [17, 48],
      [-13, 60],
    ])
      world.createObject({
        assetId: "haystack",
        position: [x, 0, z],
        rotation: [0, r3(rand() * 360), 0],
      });
    for (let z = 34; z <= 82; z += 16)
      world.createObject({ assetId: "telegraph_pole", position: [8.5, 0, z] });
    for (const [x, z] of [
      [-20, -20],
      [20, 20],
      [-20, 20],
    ])
      world.createObject({
        assetId: "tree",
        position: [x, 0, z],
        rotation: [0, r3(rand() * 360), 0],
      });
    for (let k = 0; k < 7; k++)
      world.createObject({
        assetId: k % 3 ? "bush" : "rock",
        position: [r3((rand() - 0.5) * 50), 0, r3(40 + rand() * 40)],
        rotation: [0, r3(rand() * 360), 0],
      });
    const cast = ["worker_farmer", "woman_peasant", "child_1919", "worker_farmer", "woman_peasant"];
    let lead = "";
    for (let i = 0; i < cast.length; i++) {
      const from: Vec3 = [r3(-8 + i * 4), 0, r3(9 - i * 3)];
      const to: Vec3 = [r3(from[0] + 3 - i), 0, r3(from[2] - 7)];
      const id = world.createCharacter({
        assetId: cast[i],
        name: `Vecino ${i + 1}`,
        position: from,
      });
      if (!lead) lead = id;
      walk(world, id, from, to, 12);
    }
    world.createShot({ type: "drone", subjectId: fountain, makeActive: false });
    world.createShot({ type: "steadicam", subjectId: lead, duration: 10 });
  });
}

/** A 1920 harbour at dusk: granite quay, cranes, warehouses, a steamer alongside, the open sea. */
function harbour(world: ChronoWorldAPI): void {
  const rand = seededRandom(1920);
  const sea = -1.2;
  world.transaction("Puerto 1920", () => {
    world.setEnvironment({ preset: "dusk", backdrop: "coast" });
    world.createTerrain({
      name: "Muelle",
      position: [0, 0, -22],
      width: 130,
      depth: 44,
      surface: "cobblestone",
      color: "#9a9184",
    });
    world.createTerrain({
      name: "Dársena",
      position: [0, sea, 160],
      width: 3000,
      depth: 320,
      surface: "water",
      color: "#36555a",
    });
    for (let x = -60; x < 60; x += 10)
      world.createObject({ assetId: "quay_wall", position: [x + 5, -1.4, -0.8] });
    const ship = world.createObject({
      assetId: "steamship",
      name: "Vapor «Ciudad de Cádiz»",
      position: [12, sea - 2.2, 8.5],
      rotation: [0, 90, 0],
    });
    world.createObject({ assetId: "pier", name: "Embarcadero", position: [-30, sea, 5] });
    for (const [x, z, yaw] of [
      [-36, 6, 10],
      [-24, 11, -20],
      [-37, 14, 40],
    ])
      world.createObject({
        assetId: "rowboat",
        position: [x, sea - 0.25, z],
        rotation: [0, yaw, 0],
      });
    for (const x of [-4, 26])
      world.createObject({ assetId: "harbor_crane", name: "Grúa", position: [x, 0, -4] });
    for (const [x, sign] of [
      [-40, "ALMACENES DEL PUERTO"],
      [-8, "CONSIGNATARIA"],
      [26, "ADUANA"],
    ] as const)
      world.createBuilding({
        assetId: "building_industrial",
        name: sign,
        position: [x, 0, -34],
        width: 26,
        depth: 16,
        floors: 2,
        shopSign: sign,
        seed: Math.abs(x) + 11,
      });
    for (let k = 0; k < 14; k++) {
      const big = rand() < 0.5;
      world.createObject({
        assetId: big ? "crate" : "barrel",
        position: [r3(-20 + rand() * 40), 0.25, r3(-10 + rand() * 6)],
        rotation: [0, r3(rand() * 90), 0],
        scale: big ? [0.9, 0.9, 0.9] : [1, 1, 1],
      });
    }
    for (let x = -50; x <= 50; x += 20)
      world.createObject({ assetId: "lamp_post_1919", position: [x, 0, -2.5] });
    world.createObject({ assetId: "horse_cart", position: [-14, 0, -14], rotation: [0, 90, 0] });
    world.createObject({ assetId: "car_1919", position: [6, 0, -16], rotation: [0, -90, 0] });
    const cast = [
      "worker_sailor",
      "worker_1919",
      "worker_sailor",
      "man_suit_1919",
      "woman_dress_1919",
    ];
    let lead = "";
    for (let i = 0; i < cast.length; i++) {
      const from: Vec3 = [r3(-16 + i * 7), 0, r3(-5 - (i % 2) * 4)];
      const to: Vec3 = [r3(from[0] + 6), 0, from[2]];
      const id = world.createCharacter({
        assetId: cast[i],
        name: `Estibador ${i + 1}`,
        position: from,
      });
      if (!lead) lead = id;
      walk(world, id, from, to, 12);
    }
    world.createShot({ type: "drone", subjectId: ship, makeActive: false });
    world.createShot({ type: "low_tracking", subjectId: lead, duration: 10 });
  });
}

/** Western Front, 1916: a breastwork trench, wire, a field gun and the camp behind, in fog. */
function trench(world: ChronoWorldAPI): void {
  const rand = seededRandom(1916);
  world.transaction("Trinchera 1916", () => {
    world.setEnvironment({
      preset: "overcast",
      backdrop: "countryside",
      fogDensity: 0.022,
      groundColor: "#5f5444",
    });
    world.createTerrain({
      name: "Barro",
      position: [0, 0, 0],
      width: 120,
      depth: 120,
      surface: "dirt",
      color: "#43382b",
    });
    // parapet (front, +Z) and parados (back), a duckboard walk between them
    for (let x = -16; x <= 16; x += 4) {
      world.createObject({ assetId: "earth_berm", name: "Parapeto", position: [x, 0, 2.3] });
      world.createObject({
        assetId: "earth_berm",
        name: "Parados",
        position: [x, 0, -2.3],
        rotation: [0, 180, 0],
        scale: [1, 0.7, 1],
      });
    }
    for (let x = -15.5; x <= 15.5; x += 3.1)
      world.createObject({ assetId: "duckboard", position: [r3(x), 0, 0], rotation: [0, 90, 0] });
    for (let x = -14; x <= 14; x += 3.5)
      world.createObject({
        assetId: "sandbags",
        position: [r3(x + (rand() - 0.5)), 1.25, 1.9],
        rotation: [0, r3((rand() - 0.5) * 20), 0],
      });
    // no man's land
    for (const z of [9, 15])
      for (let x = -20; x <= 20; x += 4)
        world.createObject({
          assetId: "barbed_wire",
          position: [r3(x + (rand() - 0.5) * 1.2), 0, r3(z + (rand() - 0.5) * 1.5)],
          rotation: [0, r3((rand() - 0.5) * 16), 0],
        });
    for (let k = 0; k < 9; k++)
      world.createObject({
        assetId: "rock",
        position: [r3((rand() - 0.5) * 60), 0, r3(6 + rand() * 30)],
        rotation: [0, r3(rand() * 360), 0],
        scale: [0.6 + r3(rand()), 0.6 + r3(rand() * 0.6), 0.6 + r3(rand())],
      });
    for (const [x, z] of [
      [-22, 22],
      [14, 28],
    ])
      world.createObject({
        assetId: "telegraph_pole",
        name: "Árbol muerto",
        position: [x, 0, z],
        rotation: [r3(8 - rand() * 16), 0, r3(14 - rand() * 28)],
        scale: [1.4, 0.6, 1.4],
      });
    // the rear: gun pit, camp, supply crates
    const gun = world.createObject({ assetId: "field_gun", position: [8, 0, -11] });
    world.createObject({ assetId: "earth_berm", position: [8, 0, -8.6], scale: [0.8, 0.6, 0.8] });
    for (const [x, z] of [
      [-14, -20],
      [-6, -21],
      [2, -24],
    ])
      world.createObject({
        assetId: "army_tent",
        position: [x, 0, z],
        rotation: [0, r3(rand() * 20 - 10), 0],
      });
    for (let k = 0; k < 6; k++)
      world.createObject({
        assetId: k % 2 ? "crate" : "barrel",
        position: [r3(-4 + rand() * 6), 0.25, r3(-14 + rand() * 3)],
        rotation: [0, r3(rand() * 90), 0],
        scale: [0.7, 0.7, 0.7],
      });
    world.createObject({ assetId: "radio", position: [-10, 0.6, -14] });
    // the men
    let lead = "";
    for (let i = 0; i < 6; i++) {
      const x = r3(-12 + i * 4.5 + (rand() - 0.5));
      const id = world.createCharacter({
        assetId: i === 3 ? "officer_1936" : "soldier_1916",
        name: i === 3 ? "Teniente" : `Soldado ${i + 1}`,
        position: [x, 0.1, r3((rand() - 0.5) * 0.6)],
        rotation: [0, i === 0 ? 90 : i % 2 ? 0 : 180, 0],
      });
      if (!lead) lead = id;
    }
    walk(world, lead, [-12, 0.1, 0], [10, 0.1, 0], 16);
    world.createShot({ type: "crane_up", subjectId: gun, makeActive: false });
    world.createShot({ type: "steadicam", subjectId: lead, duration: 12 });
  });
}

/** Working-class industrial quarter under a grey sky: works, tenements, a muddy road. */
function industrialQuarter(world: ChronoWorldAPI): void {
  const rand = seededRandom(1911);
  world.transaction("Barrio industrial", () => {
    world.setEnvironment({ preset: "overcast", backdrop: "city" });
    const road = world.createStreet({
      assetId: "street_dirt",
      name: "Calle de las Fábricas",
      position: [0, 0, 0],
      length: 90,
    });
    for (let i = 0; i < 3; i++)
      world.createBuilding({
        assetId: "building_industrial",
        name: `Fábrica ${i + 1}`,
        position: [-17, 0, -30 + i * 30],
        rotation: [0, 90, 0],
        width: 26,
        depth: 16,
        floors: 2 + (i % 2),
        shopSign: ["HIERROS", "TEXTIL", "GAS"][i],
        seed: 40 + i,
      });
    for (let i = 0; i < 7; i++)
      world.createBuilding({
        assetId: "building_modest",
        name: `Corrala ${i + 1}`,
        position: [12, 0, r3(-39 + i * 13)],
        rotation: [0, -90, 0],
        width: 12.5,
        depth: 9,
        floors: 3 + Math.floor(rand() * 2),
        facadeColor: ["#b9a083", "#a88c6b", "#c2ad8e"][i % 3],
        seed: 90 + i,
      });
    for (let z = -40; z <= 40; z += 16)
      world.createObject({ assetId: "telegraph_pole", position: [6.2, 0, z] });
    for (let k = 0; k < 12; k++)
      world.createObject({
        assetId: k % 3 ? "barrel" : "crate",
        position: [r3(-8 + rand()), 0.25, r3(-40 + rand() * 80)],
        rotation: [0, r3(rand() * 90), 0],
      });
    world.createObject({ assetId: "horse_cart", position: [-2, 0, 10], rotation: [0, 180, 0] });
    world.createObject({ assetId: "car_1919", position: [2.5, 0, -18] });
    world.createObject({ assetId: "barbed_wire", position: [-7.5, 0, 30], rotation: [0, 90, 0] });
    for (const z of [-25, 22]) world.createObject({ assetId: "tree", position: [7, 0, z] });
    const cast = ["worker_1919", "worker_1919", "woman_dress_1919", "child_1919", "worker_farmer"];
    let lead = "";
    for (let i = 0; i < cast.length; i++) {
      const from: Vec3 = [r3(-3 + (i % 3) * 3), 0, r3(30 - i * 4)];
      const id = world.createCharacter({
        assetId: cast[i],
        name: `Obrero ${i + 1}`,
        position: from,
      });
      if (!lead) lead = id;
      walk(world, id, from, [from[0], 0, from[2] - 20], 16);
    }
    world.createShot({ type: "truck", subjectId: road, makeActive: false });
    world.createShot({ type: "dutch", subjectId: lead, duration: 8 });
  });
}

export const WORLD_TEMPLATES: readonly WorldTemplate[] = [
  { id: "empty", name: "Vacío", description: "Un mundo vacío con una cámara.", build: () => {} },
  {
    id: "madrid_1919",
    name: "Calle de Madrid 1919",
    description: "Calle con tranvía, comercios, farolas y transeúntes, a la hora dorada.",
    build: madridStreet,
  },
  {
    id: "madrid_noche",
    name: "Madrid de noche",
    description: "La misma calle de noche: escaparates encendidos y faroles.",
    build: madridNight,
  },
  {
    id: "plaza_monumental",
    name: "Plaza monumental",
    description: "Gran plaza con monumento de bronce, fuentes, jardines y palacios clásicos.",
    build: monumentalSquare,
  },
  {
    id: "pueblo_castellano",
    name: "Pueblo castellano",
    description: "Plaza de pueblo con fuente, mercado, almiares y campo abierto al atardecer.",
    build: castilianVillage,
  },
  {
    id: "puerto_1920",
    name: "Puerto 1920",
    description: "Muelle de granito con grúas, almacenes, un vapor atracado y el mar abierto.",
    build: harbour,
  },
  {
    id: "trinchera_1916",
    name: "Trinchera 1916",
    description: "Trinchera de la Gran Guerra con alambradas, cañón y campamento en la niebla.",
    build: trench,
  },
  {
    id: "barrio_industrial",
    name: "Barrio industrial",
    description: "Fábricas, corralas obreras y una calle de tierra bajo un cielo gris.",
    build: industrialQuarter,
  },
  {
    id: "bunker",
    name: "Búnker Guerra Civil",
    description: "Interior de búnker con pasillo, sala de mando y dormitorios.",
    build: (world) => void buildBunkerInterior(world),
  },
];

export function isTemplateName(value: unknown): value is TemplateName {
  return typeof value === "string" && (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function getTemplate(id: TemplateName): WorldTemplate {
  const t = WORLD_TEMPLATES.find((w) => w.id === id);
  if (!t) throw new Error(`Plantilla desconocida: ${id}`);
  return t;
}

/** Builds a template into the (usually empty) world behind `world`. */
export function buildTemplate(world: ChronoWorldAPI, id: TemplateName): void {
  getTemplate(id).build(world);
}
