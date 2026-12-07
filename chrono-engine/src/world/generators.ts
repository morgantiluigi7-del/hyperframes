/**
 * Reusable world generators. They only use the public ChronoWorldAPI, so they
 * are exactly what an AI agent would write — and they can be called from the
 * editor ("Plantillas"), the CLI (`npm run world -- run`) or a test.
 *
 * Each generator runs inside one transaction: one undo step, all-or-nothing.
 */
import type { ChronoWorldAPI } from "./api";
import type { Vec3 } from "./schema";

/** Small deterministic PRNG (mulberry32) so generated worlds are reproducible. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FACADES = ["#d8b98f", "#e2c9a0", "#c9a27c", "#d9c3a5", "#b98f6b", "#e6d2b0", "#cdb18c"];
const SIGNS = [
  "ULTRAMARINOS",
  "FARMACIA",
  "CAFÉ",
  "SOMBRERERÍA",
  "PANADERÍA",
  "MERCERÍA",
  "LIBRERÍA",
  "RELOJERÍA",
  "",
];

export interface MadridStreetOptions {
  sceneId?: string;
  origin?: Vec3;
  length?: number;
  buildingsPerSide?: number;
  characters?: number;
  vehicles?: boolean;
  seed?: number;
}

/**
 * "Construye una calle de Madrid de 1919 con edificios históricos, farolas,
 * comercios, vehículos de época y dos personajes caminando."
 */
export function buildMadridStreet1919(world: ChronoWorldAPI, opts: MadridStreetOptions = {}) {
  const length = opts.length ?? 80;
  const perSide = opts.buildingsPerSide ?? 5;
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];
  const rand = seededRandom(opts.seed ?? 1919);
  const sceneId = opts.sceneId;

  return world.transaction("Calle de Madrid 1919", () => {
    world.setEnvironment({ sceneId, preset: "golden_hour" });
    const street = world.createStreet({
      sceneId,
      name: "Calle Mayor",
      assetId: "street_tram",
      length,
      position: [ox, oy, oz],
    });
    const roadHalf = 5 + 3; // roadWidth/2 + sidewalk
    const slot = length / perSide;
    const buildings: string[] = [];
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < perSide; i++) {
        const width = Math.min(slot - 0.4, 11 + rand() * 4);
        const depth = 12;
        const floors = 3 + Math.floor(rand() * 3);
        const z = oz - length / 2 + slot * (i + 0.5);
        const x = ox + side * (roadHalf + depth / 2);
        buildings.push(
          world.createBuilding({
            sceneId,
            assetId: "building_madrid_1919",
            name: `Edificio ${side < 0 ? "O" : "E"}${i + 1}`,
            position: [x, oy, z],
            rotation: [0, side < 0 ? 90 : -90, 0],
            width,
            depth,
            floors,
            facadeColor: FACADES[Math.floor(rand() * FACADES.length)],
            shopSign: SIGNS[Math.floor(rand() * SIGNS.length)],
            seed: Math.floor(rand() * 100_000),
            tags: ["madrid1919", "fachada"],
          }),
        );
      }
    }
    const lamps: string[] = [];
    for (let z = oz - length / 2 + 6; z < oz + length / 2; z += 14) {
      for (const side of [-1, 1]) {
        lamps.push(
          world.createObject({
            sceneId,
            assetId: "lamp_post_1919",
            position: [ox + side * 5.6, oy, z],
            tags: ["farola"],
          }),
        );
      }
    }
    const props: string[] = [];
    props.push(world.createObject({ sceneId, assetId: "kiosk", position: [ox - 6.5, oy, oz + 4] }));
    props.push(
      world.createObject({ sceneId, assetId: "poster_column", position: [ox + 6.4, oy, oz - 10] }),
    );
    props.push(
      world.createObject({
        sceneId,
        assetId: "bench",
        position: [ox + 6.6, oy, oz + 12],
        rotation: [0, -90, 0],
      }),
    );
    // Street dressing: acacias between the lamps, goods outside the shops, a second poster column.
    for (let z = oz - length / 2 + 13; z < oz + length / 2 - 4; z += 14) {
      for (const side of [-1, 1]) {
        if (rand() < 0.75)
          props.push(
            world.createObject({
              sceneId,
              assetId: "tree",
              name: "Acacia",
              position: [ox + side * 6.3, oy, z + (rand() - 0.5) * 2],
              rotation: [0, rand() * 360, 0],
              tags: ["arbolado"],
            }),
          );
      }
    }
    for (let k = 0; k < 6; k++) {
      const side = rand() < 0.5 ? -1 : 1;
      const z = oz - length / 2 + 6 + rand() * (length - 12);
      const asset = rand() < 0.5 ? "crate" : "barrel";
      props.push(
        world.createObject({
          sceneId,
          assetId: asset,
          position: [ox + side * (7.3 + rand() * 0.3), oy + 0.25, z],
          rotation: [0, rand() * 90, 0],
          scale: asset === "crate" ? [0.7, 0.7, 0.7] : [0.9, 0.9, 0.9],
          tags: ["mercancia"],
        }),
      );
    }
    props.push(
      world.createObject({ sceneId, assetId: "poster_column", position: [ox - 6.4, oy, oz + 24] }),
    );
    const vehicles: string[] = [];
    if (opts.vehicles !== false) {
      vehicles.push(
        world.createObject({
          sceneId,
          assetId: "tram_1919",
          name: "Tranvía",
          position: [ox - 1.6, oy, oz - 14],
        }),
      );
      vehicles.push(
        world.createObject({
          sceneId,
          assetId: "car_1919",
          name: "Automóvil",
          position: [ox + 2.6, oy, oz + 8],
          rotation: [0, 180, 0],
        }),
      );
      vehicles.push(
        world.createObject({
          sceneId,
          assetId: "horse_cart",
          name: "Carro de reparto",
          position: [ox + 2.4, oy, oz - 26],
        }),
      );
    }
    const walkers: string[] = [];
    const cast = ["man_suit_1919", "woman_dress_1919", "worker_1919", "child_1919"];
    const count = opts.characters ?? 2;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const start: Vec3 = [ox + side * 6.2, oy, oz + 18 - i * 6];
      const id = world.createCharacter({
        sceneId,
        assetId: cast[i % cast.length],
        name: `Transeúnte ${i + 1}`,
        position: start,
        tags: ["transeunte"],
      });
      walkers.push(id);
      world.animateEntity({
        entityId: id,
        timelineName: "Paseo",
        keyframes: [
          { time: 0, position: start },
          { time: 12, position: [start[0], start[1], start[2] - 16 - i * 2] },
        ],
      });
    }
    return { street, buildings, lamps, props, vehicles, walkers };
  });
}

export interface BunkerOptions {
  sceneId?: string;
  origin?: Vec3;
  rooms?: number;
}

/**
 * "Construye el interior de un búnker de la Guerra Civil con pasillos,
 * habitaciones, mesas, mapas y lámparas."
 */
export function buildBunkerInterior(world: ChronoWorldAPI, opts: BunkerOptions = {}) {
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];
  const sceneId = opts.sceneId;
  const roomCount = opts.rooms ?? 2;
  return world.transaction("Interior de búnker", () => {
    world.setEnvironment({ sceneId, preset: "interior" });
    const corridor = world.createRoom({
      sceneId,
      assetId: "room_corridor",
      name: "Pasillo principal",
      position: [ox, oy, oz],
      depth: 6 + roomCount * 8,
    });
    const corridorLength = 6 + roomCount * 8;
    const rooms: string[] = [];
    const furniture: string[] = [];
    const lights: string[] = [];
    for (let i = 0; i < roomCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = oz - corridorLength / 2 + 7 + i * 8;
      const x = ox + side * (1.2 + 0.4 + 4);
      const room = world.createRoom({
        sceneId,
        assetId: "room_bunker",
        name: i === 0 ? "Sala de mando" : `Dormitorio ${i}`,
        position: [x, oy, z],
        doors: [{ wall: side < 0 ? "east" : "west", offset: 0, width: 1.2, height: 2.1 }],
      });
      rooms.push(room);
      if (i === 0) {
        furniture.push(world.createObject({ sceneId, assetId: "map_table", position: [x, oy, z] }));
        furniture.push(
          world.createObject({
            sceneId,
            assetId: "wall_map",
            position: [x - side * 3.75, oy + 1.5, z],
            rotation: [0, side < 0 ? 90 : -90, 0],
          }),
        );
        furniture.push(
          world.createObject({
            sceneId,
            assetId: "radio",
            position: [x + 1.5, oy + 0.85, z - 2.2],
          }),
        );
        furniture.push(
          world.createObject({
            sceneId,
            assetId: "chair",
            position: [x, oy, z + 1.2],
            rotation: [0, 180, 0],
          }),
        );
        furniture.push(
          world.createCharacter({
            sceneId,
            assetId: "officer_1936",
            name: "Oficial",
            position: [x - 0.6, oy, z - 1.1],
          }),
        );
      } else {
        furniture.push(
          world.createObject({
            sceneId,
            assetId: "bunk_bed",
            position: [x - side * 2.5, oy, z - 1.8],
            rotation: [0, 90, 0],
          }),
        );
        furniture.push(world.createObject({ sceneId, assetId: "table", position: [x, oy, z + 1] }));
        furniture.push(
          world.createObject({ sceneId, assetId: "desk_lamp", position: [x, oy + 0.78, z + 1] }),
        );
      }
      furniture.push(
        world.createObject({ sceneId, assetId: "hanging_lamp", position: [x, oy + 2.8, z] }),
      );
      lights.push(
        world.createLight({
          sceneId,
          type: "point",
          name: `Bombilla ${i + 1}`,
          color: "#ffcf8a",
          intensity: 6,
          distance: 9,
          position: [x, oy + 2.3, z],
          castShadow: i === 0,
        }),
      );
    }
    for (let z = oz - corridorLength / 2 + 3; z < oz + corridorLength / 2; z += 6) {
      furniture.push(
        world.createObject({ sceneId, assetId: "hanging_lamp", position: [ox, oy + 2.6, z] }),
      );
      lights.push(
        world.createLight({
          sceneId,
          type: "point",
          name: "Luz de pasillo",
          color: "#ffc46b",
          intensity: 3,
          distance: 7,
          position: [ox, oy + 2.2, z],
        }),
      );
    }
    furniture.push(
      world.createObject({
        sceneId,
        assetId: "sandbags",
        position: [ox, oy, oz + corridorLength / 2 + 2],
      }),
    );
    furniture.push(
      world.createCharacter({
        sceneId,
        assetId: "soldier_1936",
        name: "Centinela",
        position: [ox + 0.5, oy, oz + corridorLength / 2 - 1.5],
      }),
    );
    const camera = world.createCamera({
      sceneId,
      name: "Pasillo — cámara",
      position: [ox, oy + 1.6, oz + corridorLength / 2 + 4],
      target: [ox, oy + 1.4, oz - corridorLength / 2],
      fov: 55,
      makeActive: true,
    });
    return { corridor, rooms, furniture, lights, camera };
  });
}

/** Entrance of a building: the middle of its front facade at street level, and the outward direction. */
export function buildingEntrance(
  world: ChronoWorldAPI,
  buildingId: string,
): { point: Vec3; direction: Vec3 } {
  const e = world.entity(buildingId);
  if (!e || e.kind !== "building") throw new Error(`"${buildingId}" no es un edificio`);
  const yaw = (e.transform.rotation[1] * Math.PI) / 180;
  const direction: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  const half = (e.params.depth / 2) * e.transform.scale[2];
  const [x, y, z] = e.transform.position;
  return { point: [x + direction[0] * half, y, z + direction[2] * half], direction };
}

export interface TravellingOptions {
  sceneId?: string;
  target: Vec3;
  /** Horizontal direction from the target towards the camera (default +Z). */
  direction?: Vec3;
  /** Distance from the target at the start and end of the move. */
  from?: number;
  to?: number;
  height?: number;
  duration?: number;
  name?: string;
}

/**
 * "Coloca la cámara en una perspectiva baja y realiza un travelling lento hacia
 * la entrada del edificio."
 */
export function lowAngleTravelling(world: ChronoWorldAPI, opts: TravellingOptions) {
  const [tx, ty, tz] = opts.target;
  const height = opts.height ?? 0.45;
  const from = opts.from ?? 24;
  const to = opts.to ?? 7;
  const duration = opts.duration ?? 10;
  const [dx, , dz] = opts.direction ?? [0, 0, 1];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const r = (n: number) => Math.round(n * 1000) / 1000;
  const at = (d: number, y: number): Vec3 => [r(tx + ux * d), r(y), r(tz + uz * d)];
  return world.transaction("Travelling en contrapicado", () => {
    const lookAt: Vec3 = [tx, ty + 3.2, tz];
    const camera = world.createCamera({
      sceneId: opts.sceneId,
      name: opts.name ?? "Contrapicado — travelling",
      position: at(from, ty + height),
      target: lookAt,
      fov: 38,
      makeActive: true,
    });
    const timeline = world.animateCamera({
      cameraId: camera,
      timelineName: "Travelling lento",
      easing: "smooth",
      keyframes: [
        { time: 0, position: at(from, ty + height), target: lookAt, fov: 38 },
        {
          time: duration,
          position: at(to, ty + height + 0.3),
          target: [tx, ty + 3.6, tz],
          fov: 44,
        },
      ],
    });
    return { camera, timeline };
  });
}
