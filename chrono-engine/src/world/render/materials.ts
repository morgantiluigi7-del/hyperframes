/**
 * Procedural PBR material library: every surface gets a colour map, a normal
 * map (computed from a painted height field) and a roughness map. Deterministic
 * and generated once per surface/colour, then shared.
 *
 * Surfaces: plaster, stone (ashlar), brick, cobblestone, sidewalk, granite,
 * roof_tiles, wood, painted_wood, concrete, asphalt, dirt, grass, metal, zinc.
 */
import * as THREE from "three";
import { seededRandom } from "../generators";

export type PbrSurface =
  | "plaster"
  | "stone"
  | "brick"
  | "cobblestone"
  | "sidewalk"
  | "granite"
  | "roof_tiles"
  | "wood"
  | "painted_wood"
  | "concrete"
  | "asphalt"
  | "dirt"
  | "grass"
  | "metal"
  | "zinc"
  | "water";

/** Metres covered by one texture tile. */
export const TILE_METRES: Record<PbrSurface, number> = {
  plaster: 3,
  stone: 2.4,
  brick: 1.6,
  cobblestone: 1.6,
  sidewalk: 1.2,
  granite: 1.5,
  roof_tiles: 2,
  wood: 1.2,
  painted_wood: 1.2,
  concrete: 3,
  asphalt: 4,
  dirt: 5,
  grass: 4,
  metal: 1.5,
  zinc: 1.5,
  water: 9,
};

const SIZE = 512;
/** Map tones are stored scaled down so that highlights (mortar, chips) fit; materials compensate. */
const TONE_SCALE = 0.8;

interface PbrSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const sets = new Map<string, PbrSet>();

/* ----------------------------- noise helpers ----------------------------- */

/** Tileable value noise with `period` cells across the texture. */
function makeNoise(seed: number, period: number): (x: number, y: number) => number {
  const rand = seededRandom(seed);
  const grid = Array.from({ length: period * period }, () => rand());
  const at = (i: number, j: number) =>
    grid[(((j % period) + period) % period) * period + (((i % period) + period) % period)];
  return (x: number, y: number) => {
    const fx = (x / SIZE) * period;
    const fy = (y / SIZE) * period;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const s = (t: number) => t * t * (3 - 2 * t);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * s(u);
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * s(u);
    return a + (b - a) * s(v);
  };
}

function fbm(seed: number, octaves = 4, base = 4): (x: number, y: number) => number {
  const layers = Array.from({ length: octaves }, (_, o) =>
    makeNoise(seed + o * 131, base * 2 ** o),
  );
  return (x, y) => {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    for (const n of layers) {
      sum += n(x, y) * amp;
      norm += amp;
      amp *= 0.5;
    }
    return sum / norm;
  };
}

/* ------------------------------- painting ------------------------------- */

interface Painter {
  /** Height in 0..1 at pixel. */
  height(x: number, y: number): number;
  /** Colour variation multiplier and roughness in 0..1 at pixel. */
  shade(
    x: number,
    y: number,
    h: number,
  ): { tone: number; rough: number; tint?: [number, number, number] };
}

/** Cells laid out in running bond (bricks, ashlar, tiles). Returns cell id and distance to edge. */
function bond(
  x: number,
  y: number,
  cw: number,
  ch: number,
  offset = 0.5,
): { id: number; edge: number; u: number; v: number } {
  const row = Math.floor(y / ch);
  const shift = (row % 2) * cw * offset;
  const col = Math.floor((x + shift) / cw);
  const u = (x + shift) / cw - col;
  const v = y / ch - row;
  const edge = Math.min(u * cw, (1 - u) * cw, v * ch, (1 - v) * ch);
  return { id: row * 1009 + ((col % 997) + 997) * 7, edge, u, v };
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function painterFor(kind: PbrSurface): Painter {
  const n = fbm(kind.length * 31 + 7, 5, 4);
  const fine = fbm(kind.length * 17 + 3, 3, 32);
  switch (kind) {
    case "brick": {
      const cw = SIZE / 4;
      const ch = SIZE / 12;
      return {
        height: (x, y) => {
          const b = bond(x, y, cw, ch);
          const mortar = Math.min(1, b.edge / 3.5);
          return mortar * (0.75 + 0.25 * fine(x, y));
        },
        shade: (x, y, h) => {
          const b = bond(x, y, cw, ch);
          if (h < 0.35) return { tone: 1.15, rough: 0.95, tint: [1, 1.05, 1.12] };
          return { tone: 0.8 + hash(b.id) * 0.35 + (fine(x, y) - 0.5) * 0.2, rough: 0.8 };
        },
      };
    }
    case "stone": {
      const cw = SIZE / 2;
      const ch = SIZE / 6;
      return {
        height: (x, y) => {
          const b = bond(x, y, cw, ch, 0.37);
          const chamfer = Math.min(1, b.edge / 6);
          return chamfer * (0.8 + 0.2 * n(x, y));
        },
        shade: (x, y, h) => {
          const b = bond(x, y, cw, ch, 0.37);
          return {
            tone: h < 0.2 ? 0.7 : 0.88 + hash(b.id) * 0.18 + (n(x, y) - 0.5) * 0.25,
            rough: 0.85,
          };
        },
      };
    }
    case "granite":
      return {
        height: (x, y) => 0.6 + fine(x, y) * 0.4,
        shade: (x, y) => ({
          tone: 0.85 + (fine(x, y) - 0.5) * 0.6 + (hash(x * 13 + y * 7) > 0.97 ? 0.3 : 0),
          rough: 0.7,
        }),
      };
    case "cobblestone": {
      const cw = SIZE / 6;
      const ch = SIZE / 9;
      const puddles = fbm(99, 3, 3);
      return {
        height: (x, y) => {
          const b = bond(x, y, cw, ch);
          const du = b.u - 0.5;
          const dv = b.v - 0.5;
          const dome = Math.max(0, 1 - (du * du * 2.6 + dv * dv * 2.6));
          return (
            Math.min(1, b.edge / 5) * (0.45 + 0.55 * Math.sqrt(dome)) * (0.85 + 0.15 * fine(x, y))
          );
        },
        shade: (x, y, h) => {
          const b = bond(x, y, cw, ch);
          const wet = puddles(x, y) > 0.62 && h < 0.55;
          return {
            tone: h < 0.15 ? 0.45 : 0.75 + hash(b.id) * 0.4 + (fine(x, y) - 0.5) * 0.15,
            rough: wet ? 0.08 : h < 0.2 ? 0.95 : 0.62,
          };
        },
      };
    }
    case "sidewalk": {
      const cw = SIZE / 4;
      return {
        height: (x, y) => {
          const b = bond(x, y, cw, cw, 0);
          return Math.min(1, b.edge / 2.5) * (0.85 + 0.15 * fine(x, y));
        },
        shade: (x, y, h) => {
          const b = bond(x, y, cw, cw, 0);
          return {
            tone: h < 0.3 ? 0.65 : 0.9 + hash(b.id) * 0.12 + (n(x, y) - 0.5) * 0.18,
            rough: 0.8,
          };
        },
      };
    }
    case "roof_tiles": {
      const cw = SIZE / 8;
      const ch = SIZE / 8;
      return {
        height: (x, y) => {
          const b = bond(x, y, cw, ch);
          const curve = Math.sin(b.u * Math.PI);
          return (0.25 + 0.75 * curve) * (0.55 + 0.45 * b.v);
        },
        shade: (x, y, h) => {
          const b = bond(x, y, cw, ch);
          return { tone: 0.65 + h * 0.35 + hash(b.id) * 0.25 + (n(x, y) - 0.5) * 0.3, rough: 0.75 };
        },
      };
    }
    case "wood":
    case "painted_wood": {
      const plank = SIZE / 4;
      return {
        height: (x, y) => {
          const v = (x % plank) / plank;
          return Math.min(1, Math.min(v, 1 - v) * 30) * (0.85 + 0.15 * fine(x * 0.2, y * 4));
        },
        shade: (x, y) => {
          const id = Math.floor(x / plank);
          const grain = Math.sin((x + n(x, y) * 60) * 0.35) * 0.08;
          return {
            tone:
              kind === "wood"
                ? 0.8 + hash(id) * 0.3 + grain
                : 0.92 + grain * 0.6 + (n(x, y) - 0.5) * 0.2,
            rough: kind === "wood" ? 0.7 : 0.55,
          };
        },
      };
    }
    case "concrete":
      return {
        height: (x, y) =>
          0.7 +
          fine(x, y) * 0.25 -
          (hash(Math.floor(x / 3) * 97 + Math.floor(y / 3)) > 0.995 ? 0.5 : 0),
        shade: (x, y) => ({
          tone: 0.85 + (n(x, y) - 0.5) * 0.35 + (fine(x, y) - 0.5) * 0.15,
          rough: 0.92,
        }),
      };
    case "asphalt":
      return {
        height: (x, y) => 0.5 + fine(x, y) * 0.5,
        shade: (x, y) => ({
          tone: 0.75 + (fine(x, y) - 0.5) * 0.5 + (n(x, y) - 0.5) * 0.2,
          rough: 0.85,
        }),
      };
    case "dirt":
      return {
        height: (x, y) => n(x, y) * 0.6 + fine(x, y) * 0.4,
        shade: (_x, _y, h) => ({ tone: 0.7 + h * 0.5, rough: 0.97 }),
      };
    case "grass":
      return {
        height: (x, y) => fine(x, y),
        shade: (x, y, h) => ({ tone: 0.6 + h * 0.6 + (n(x, y) - 0.5) * 0.3, rough: 0.95 }),
      };
    case "metal":
    case "zinc":
      return {
        height: (x, y) => 0.8 + fine(x, y) * 0.1,
        shade: (x, y) => ({
          tone: 0.85 + (n(x, y) - 0.5) * 0.3,
          rough: kind === "zinc" ? 0.55 : 0.4 + (n(x, y) - 0.5) * 0.3,
        }),
      };
    case "water": {
      // Wind-driven ripples: two crossing wave trains plus fine chop.
      const chop = fbm(77, 4, 16);
      return {
        height: (x, y) =>
          0.5 +
          Math.sin((x / SIZE) * Math.PI * 2 * 6 + n(x, y) * 4) * 0.18 +
          Math.sin(((x + y) / SIZE) * Math.PI * 2 * 9 + fine(x, y) * 3) * 0.12 +
          chop(x, y) * 0.2,
        shade: (x, y) => ({ tone: 0.85 + (n(x, y) - 0.5) * 0.12, rough: 0.06 }),
      };
    }
    case "plaster":
    default: {
      const streaks = fbm(51, 3, 6);
      return {
        height: (x, y) => 0.6 + fine(x, y) * 0.3 + n(x, y) * 0.1,
        shade: (x, y) => {
          // vertical rain streaks + patchy repairs
          const streak = streaks(x * 4, y * 0.25) > 0.66 ? -0.08 : 0;
          return {
            tone: 0.92 + (n(x, y) - 0.5) * 0.22 + (fine(x, y) - 0.5) * 0.08 + streak,
            rough: 0.9,
          };
        },
      };
    }
  }
}

function generate(kind: PbrSurface): PbrSet {
  const painter = painterFor(kind);
  const heights = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) heights[y * SIZE + x] = painter.height(x, y);

  const colorCanvas = document.createElement("canvas");
  const normalCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  for (const c of [colorCanvas, normalCanvas, roughCanvas]) {
    c.width = SIZE;
    c.height = SIZE;
  }
  const cctx = colorCanvas.getContext("2d")!;
  const nctx = normalCanvas.getContext("2d")!;
  const rctx = roughCanvas.getContext("2d")!;
  const cimg = cctx.createImageData(SIZE, SIZE);
  const nimg = nctx.createImageData(SIZE, SIZE);
  const rimg = rctx.createImageData(SIZE, SIZE);
  const h = (x: number, y: number) => heights[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  const strength = kind === "plaster" || kind === "concrete" ? 2.5 : 6;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const height = h(x, y);
      const s = painter.shade(x, y, height);
      // Colour-independent: the map stores tone (and an optional relative
      // tint such as mortar), the material colour supplies the hue.
      const tint = s.tint ?? [1, 1, 1];
      const tone = Math.max(0, s.tone) * TONE_SCALE;
      cimg.data[i] = Math.min(255, Math.pow(Math.min(1, tint[0] * tone), 1 / 2.2) * 255);
      cimg.data[i + 1] = Math.min(255, Math.pow(Math.min(1, tint[1] * tone), 1 / 2.2) * 255);
      cimg.data[i + 2] = Math.min(255, Math.pow(Math.min(1, tint[2] * tone), 1 / 2.2) * 255);
      cimg.data[i + 3] = 255;
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      nimg.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      nimg.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      nimg.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      nimg.data[i + 3] = 255;
      const r = Math.max(0.02, Math.min(1, s.rough)) * 255;
      // three.js reads roughness from the green channel
      rimg.data[i] = r;
      rimg.data[i + 1] = r;
      rimg.data[i + 2] = r;
      rimg.data[i + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);
  nctx.putImageData(nimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  const wrap = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  return {
    map: wrap(colorCanvas, true),
    normalMap: wrap(normalCanvas, false),
    roughnessMap: wrap(roughCanvas, false),
  };
}

export function pbrSet(kind: PbrSurface): PbrSet {
  let set = sets.get(kind);
  if (!set) {
    set = generate(kind);
    sets.set(kind, set);
  }
  return set;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const repeatCache = new Map<PbrSurface, PbrSet>();

/** Textures with repeat set so that UVs in metres map to one tile per TILE_METRES. */
function repeated(kind: PbrSurface, set: PbrSet): PbrSet {
  const hit = repeatCache.get(kind);
  if (hit) return hit;
  const tile = TILE_METRES[kind];
  const rep = (t: THREE.Texture) => {
    const c = t.clone();
    c.repeat.set(1 / tile, 1 / tile);
    c.needsUpdate = true;
    return c;
  };
  const out = {
    map: rep(set.map),
    normalMap: rep(set.normalMap),
    roughnessMap: rep(set.roughnessMap),
  };
  repeatCache.set(kind, out);
  return out;
}

/**
 * A PBR material for `kind` tinted to `color`, with UVs expected in metres
 * (geometry built by `uvBox`/`boxMetres`). Cached by surface + colour.
 */
export function pbr(
  kind: PbrSurface,
  color: string,
  opts: { normalScale?: number; roughness?: number; metalness?: number } = {},
): THREE.MeshStandardMaterial {
  const key = `${kind}:${color}:${opts.normalScale ?? 1}:${opts.roughness ?? 1}:${opts.metalness ?? 0}`;
  const hit = materialCache.get(key);
  if (hit) return hit;
  const set = pbrSet(kind);
  const rep = repeated(kind, set);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(1 / TONE_SCALE),
    map: rep.map,
    normalMap: rep.normalMap,
    roughnessMap: rep.roughnessMap,
    roughness: opts.roughness ?? 1,
    metalness: opts.metalness ?? (kind === "metal" ? 0.85 : kind === "zinc" ? 0.6 : 0),
  });
  m.normalScale.set(opts.normalScale ?? 1, opts.normalScale ?? 1);
  m.userData.planar = true;
  materialCache.set(key, m);
  return m;
}

/**
 * Rewrites UVs as planar projections in metres along the dominant axis of each
 * face normal (box mapping). Applied after a geometry is placed in its final
 * position, so tiled materials line up across separate pieces of a facade.
 */
export function planarUV(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute | undefined;
  if (!nor) g.computeVertexNormals();
  const normals = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(normals.getX(i));
    const ay = Math.abs(normals.getY(i));
    const az = Math.abs(normals.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ay >= ax && ay >= az) {
      uv[i * 2] = x;
      uv[i * 2 + 1] = z;
    } else if (ax >= az) {
      uv[i * 2] = z;
      uv[i * 2 + 1] = y;
    } else {
      uv[i * 2] = x;
      uv[i * 2 + 1] = y;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
