/**
 * Built-in asset library for CHRONO WORLD.
 *
 * The catalog is pure data so the editor, the server, the CLI and AI agents
 * all see the same list. Geometry for each asset is produced by the three.js
 * renderer (`render/props.ts`, `render/characters.ts`), and the editor renders
 * real thumbnails from that same geometry.
 */
import type { BuildingParams, EntityKind, StreetParams, RoomParams } from "./schema";

export type AssetCategory =
  | "architecture"
  | "streets"
  | "interiors"
  | "street_furniture"
  | "vehicles"
  | "furniture"
  | "military"
  | "nature"
  | "characters";

export interface AssetDef {
  id: string;
  name: string;
  category: AssetCategory;
  /** Which entity kind (and therefore which operation) creates this asset. */
  kind: Extract<EntityKind, "building" | "street" | "room" | "object" | "character">;
  description: string;
  tags: string[];
  /** Approximate footprint [width, height, depth] in metres, for placement. */
  size: [number, number, number];
  /** Parameter defaults for building / street / room assets. */
  building?: Partial<BuildingParams>;
  street?: Partial<StreetParams>;
  room?: Partial<RoomParams>;
  /** For characters: default height and clothing colour. */
  character?: { height: number; color: string };
  /** For lamp-like objects: whether the renderer adds a real point light. */
  emitsLight?: boolean;
}

export const ASSET_CATEGORIES: Record<AssetCategory, string> = {
  architecture: "Arquitectura",
  streets: "Calles y terreno",
  interiors: "Interiores",
  street_furniture: "Mobiliario urbano",
  vehicles: "Vehículos de época",
  furniture: "Muebles y atrezo",
  military: "Militar",
  nature: "Naturaleza",
  characters: "Personajes 2D",
};

export const ASSET_CATALOG: readonly AssetDef[] = [
  // Architecture
  {
    id: "building_madrid_1919",
    name: "Edificio madrileño 1919",
    category: "architecture",
    kind: "building",
    description: "Fachada de 4 plantas con balcones de forja, cornisa y bajo comercial.",
    tags: ["madrid", "1919", "historico", "balcones", "comercio"],
    size: [14, 15, 12],
    building: {
      style: "madrid_1919",
      width: 14,
      depth: 12,
      floors: 4,
      floorHeight: 3.6,
      facadeColor: "#d8b98f",
      trimColor: "#efe3cc",
      roofColor: "#7a4b35",
      windowColor: "#2b3440",
      balconies: true,
      shopfront: true,
      shopSign: "ULTRAMARINOS",
    },
  },
  {
    id: "building_classical",
    name: "Edificio clásico",
    category: "architecture",
    kind: "building",
    description: "Edificio noble de piedra, 5 plantas, sin comercio.",
    tags: ["piedra", "palacio", "historico"],
    size: [18, 20, 14],
    building: {
      style: "classical",
      width: 18,
      depth: 14,
      floors: 5,
      floorHeight: 3.9,
      facadeColor: "#cfc6b4",
      trimColor: "#f2ede2",
      roofColor: "#4d5157",
      windowColor: "#26303a",
      balconies: true,
      shopfront: false,
      shopSign: "",
    },
  },
  {
    id: "building_modest",
    name: "Casa modesta",
    category: "architecture",
    kind: "building",
    description: "Vivienda popular de 2 plantas con revoco.",
    tags: ["vivienda", "barrio", "popular"],
    size: [8, 7, 8],
    building: {
      style: "modest",
      width: 8,
      depth: 8,
      floors: 2,
      floorHeight: 3.1,
      facadeColor: "#e7d6b5",
      trimColor: "#b9a27a",
      roofColor: "#8f4a2f",
      windowColor: "#3b2f25",
      balconies: false,
      shopfront: false,
      shopSign: "",
    },
  },
  {
    id: "building_industrial",
    name: "Nave industrial",
    category: "architecture",
    kind: "building",
    description: "Fábrica de ladrillo con ventanales.",
    tags: ["fabrica", "ladrillo", "industria"],
    size: [24, 10, 16],
    building: {
      style: "industrial",
      width: 24,
      depth: 16,
      floors: 2,
      floorHeight: 4.8,
      facadeColor: "#9a5b42",
      trimColor: "#c9b59a",
      roofColor: "#4b4b4b",
      windowColor: "#39464f",
      balconies: false,
      shopfront: false,
      shopSign: "",
    },
  },
  {
    id: "building_bunker",
    name: "Bloque de búnker",
    category: "military",
    kind: "building",
    description: "Bloque de hormigón semienterrado con aspilleras.",
    tags: ["bunker", "hormigon", "guerra civil"],
    size: [10, 3, 8],
    building: {
      style: "bunker_block",
      width: 10,
      depth: 8,
      floors: 1,
      floorHeight: 3,
      facadeColor: "#8b8a84",
      trimColor: "#6f6e69",
      roofColor: "#6d6c66",
      windowColor: "#111111",
      balconies: false,
      shopfront: false,
      shopSign: "",
    },
  },
  // Streets and terrain
  {
    id: "street_cobblestone",
    name: "Calle adoquinada",
    category: "streets",
    kind: "street",
    description: "Calzada de adoquín con aceras y bordillos.",
    tags: ["calle", "adoquin", "acera"],
    size: [12, 0.2, 60],
    street: {
      length: 60,
      roadWidth: 8,
      sidewalkWidth: 2.5,
      surface: "cobblestone",
      tramTracks: false,
    },
  },
  {
    id: "street_tram",
    name: "Calle con tranvía",
    category: "streets",
    kind: "street",
    description: "Calzada de adoquín con vías de tranvía.",
    tags: ["calle", "tranvia", "vias"],
    size: [14, 0.2, 80],
    street: {
      length: 80,
      roadWidth: 10,
      sidewalkWidth: 3,
      surface: "cobblestone",
      tramTracks: true,
    },
  },
  {
    id: "street_dirt",
    name: "Camino de tierra",
    category: "streets",
    kind: "street",
    description: "Camino rural sin aceras.",
    tags: ["camino", "tierra", "rural"],
    size: [6, 0.1, 50],
    street: { length: 50, roadWidth: 6, sidewalkWidth: 0, surface: "dirt", tramTracks: false },
  },
  // Interiors
  {
    id: "room_bunker",
    name: "Sala de búnker",
    category: "interiors",
    kind: "room",
    description: "Sala de hormigón con techo y puerta.",
    tags: ["bunker", "interior", "hormigon"],
    size: [8, 3, 6],
    room: {
      width: 8,
      depth: 6,
      height: 2.8,
      wallThickness: 0.4,
      wallColor: "#8c8a82",
      floorColor: "#5d5a52",
      ceiling: true,
      doors: [{ wall: "south", offset: 0, width: 1.2, height: 2.1 }],
    },
  },
  {
    id: "room_corridor",
    name: "Pasillo",
    category: "interiors",
    kind: "room",
    description: "Pasillo estrecho abierto por ambos extremos.",
    tags: ["pasillo", "interior", "bunker"],
    size: [2.4, 2.6, 14],
    room: {
      width: 2.4,
      depth: 14,
      height: 2.6,
      wallThickness: 0.4,
      wallColor: "#86847c",
      floorColor: "#55524b",
      ceiling: true,
      doors: [
        { wall: "north", offset: 0, width: 1.6, height: 2.2 },
        { wall: "south", offset: 0, width: 1.6, height: 2.2 },
      ],
    },
  },
  {
    id: "room_parlor",
    name: "Salón de época",
    category: "interiors",
    kind: "room",
    description: "Sala con papel pintado y suelo de madera.",
    tags: ["salon", "interior", "vivienda"],
    size: [7, 3.4, 6],
    room: {
      width: 7,
      depth: 6,
      height: 3.4,
      wallThickness: 0.25,
      wallColor: "#7d5d4a",
      floorColor: "#6b4a2f",
      ceiling: false,
      doors: [{ wall: "east", offset: 1, width: 1, height: 2.3 }],
    },
  },
  // Street furniture
  {
    id: "lamp_post_1919",
    name: "Farola de forja",
    category: "street_furniture",
    kind: "object",
    description: "Farola de hierro fundido con farol de gas.",
    tags: ["farola", "luz", "forja"],
    size: [0.6, 4.4, 0.6],
    emitsLight: true,
  },
  {
    id: "bench",
    name: "Banco",
    category: "street_furniture",
    kind: "object",
    description: "Banco de madera y hierro.",
    tags: ["banco"],
    size: [1.8, 0.9, 0.6],
  },
  {
    id: "kiosk",
    name: "Quiosco de prensa",
    category: "street_furniture",
    kind: "object",
    description: "Quiosco octogonal de prensa.",
    tags: ["quiosco", "prensa"],
    size: [2.4, 3.2, 2.4],
  },
  {
    id: "poster_column",
    name: "Columna de anuncios",
    category: "street_furniture",
    kind: "object",
    description: "Columna Morris con carteles.",
    tags: ["carteles", "columna"],
    size: [1.1, 3, 1.1],
  },
  {
    id: "crate",
    name: "Caja de madera",
    category: "furniture",
    kind: "object",
    description: "Caja de madera para mercancías.",
    tags: ["caja", "atrezo"],
    size: [0.8, 0.8, 0.8],
  },
  {
    id: "barrel",
    name: "Barril",
    category: "furniture",
    kind: "object",
    description: "Barril de roble con aros.",
    tags: ["barril", "atrezo"],
    size: [0.7, 1, 0.7],
  },
  // Vehicles
  {
    id: "tram_1919",
    name: "Tranvía 1919",
    category: "vehicles",
    kind: "object",
    description: "Tranvía eléctrico de dos ejes.",
    tags: ["tranvia", "vehiculo"],
    size: [2.3, 3.4, 9],
  },
  {
    id: "car_1919",
    name: "Automóvil 1919",
    category: "vehicles",
    kind: "object",
    description: "Turismo de época con capota.",
    tags: ["coche", "vehiculo"],
    size: [1.7, 1.9, 3.8],
  },
  {
    id: "horse_cart",
    name: "Carro de caballos",
    category: "vehicles",
    kind: "object",
    description: "Carro de reparto con caballo.",
    tags: ["carro", "caballo"],
    size: [1.6, 2, 5],
  },
  // Furniture / props
  {
    id: "table",
    name: "Mesa",
    category: "furniture",
    kind: "object",
    description: "Mesa de madera.",
    tags: ["mesa"],
    size: [1.6, 0.78, 0.9],
  },
  {
    id: "map_table",
    name: "Mesa con mapa",
    category: "furniture",
    kind: "object",
    description: "Mesa de mando con mapa desplegado.",
    tags: ["mesa", "mapa", "mando"],
    size: [2.2, 0.85, 1.4],
  },
  {
    id: "chair",
    name: "Silla",
    category: "furniture",
    kind: "object",
    description: "Silla de madera.",
    tags: ["silla"],
    size: [0.5, 0.95, 0.5],
  },
  {
    id: "desk_lamp",
    name: "Lámpara de mesa",
    category: "furniture",
    kind: "object",
    description: "Lámpara de flexo que ilumina de verdad.",
    tags: ["lampara", "luz"],
    size: [0.3, 0.5, 0.3],
    emitsLight: true,
  },
  {
    id: "hanging_lamp",
    name: "Lámpara colgante",
    category: "furniture",
    kind: "object",
    description: "Bombilla con pantalla metálica, cuelga del techo.",
    tags: ["lampara", "luz", "bunker"],
    size: [0.5, 0.8, 0.5],
    emitsLight: true,
  },
  {
    id: "wall_map",
    name: "Mapa mural",
    category: "furniture",
    kind: "object",
    description: "Mapa de operaciones colgado en la pared.",
    tags: ["mapa", "pared"],
    size: [2, 1.4, 0.05],
  },
  {
    id: "radio",
    name: "Radio de campaña",
    category: "military",
    kind: "object",
    description: "Equipo de radio militar.",
    tags: ["radio", "militar"],
    size: [0.6, 0.5, 0.4],
  },
  {
    id: "bunk_bed",
    name: "Litera",
    category: "military",
    kind: "object",
    description: "Litera metálica.",
    tags: ["cama", "litera"],
    size: [2, 1.8, 0.9],
  },
  {
    id: "sandbags",
    name: "Sacos terreros",
    category: "military",
    kind: "object",
    description: "Parapeto de sacos de arena.",
    tags: ["sacos", "trinchera"],
    size: [3, 1.1, 0.8],
  },
  // Nature
  {
    id: "tree",
    name: "Árbol",
    category: "nature",
    kind: "object",
    description: "Árbol de alineación urbano.",
    tags: ["arbol"],
    size: [3.5, 7, 3.5],
  },
  // Characters (2D billboards in a 3D world)
  {
    id: "man_suit_1919",
    name: "Caballero con traje",
    category: "characters",
    kind: "character",
    description: "Hombre con traje y sombrero.",
    tags: ["hombre", "1919"],
    size: [0.6, 1.75, 0.3],
    character: { height: 1.75, color: "#2f2f35" },
  },
  {
    id: "woman_dress_1919",
    name: "Señora con vestido",
    category: "characters",
    kind: "character",
    description: "Mujer con vestido largo y sombrero.",
    tags: ["mujer", "1919"],
    size: [0.6, 1.65, 0.3],
    character: { height: 1.65, color: "#5b3a4a" },
  },
  {
    id: "worker_1919",
    name: "Obrero",
    category: "characters",
    kind: "character",
    description: "Obrero con gorra y blusón.",
    tags: ["obrero", "1919"],
    size: [0.6, 1.72, 0.3],
    character: { height: 1.72, color: "#3d4a5c" },
  },
  {
    id: "child_1919",
    name: "Niño",
    category: "characters",
    kind: "character",
    description: "Niño con gorra.",
    tags: ["niño"],
    size: [0.45, 1.25, 0.3],
    character: { height: 1.25, color: "#5a4a35" },
  },
  {
    id: "soldier_1936",
    name: "Soldado 1936",
    category: "characters",
    kind: "character",
    description: "Soldado con casco y fusil.",
    tags: ["soldado", "guerra civil"],
    size: [0.6, 1.78, 0.3],
    character: { height: 1.78, color: "#4f5233" },
  },
  {
    id: "officer_1936",
    name: "Oficial 1936",
    category: "characters",
    kind: "character",
    description: "Oficial con gorra de plato.",
    tags: ["oficial", "guerra civil"],
    size: [0.6, 1.8, 0.3],
    character: { height: 1.8, color: "#3f4330" },
  },
];

const BY_ID = new Map(ASSET_CATALOG.map((a) => [a.id, a]));

export function getAsset(id: string): AssetDef | undefined {
  return BY_ID.get(id);
}

export function assetsOfKind(kind: AssetDef["kind"]): AssetDef[] {
  return ASSET_CATALOG.filter((a) => a.kind === kind);
}
