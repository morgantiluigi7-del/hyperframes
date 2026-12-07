/**
 * Distant city backdrop: rings of low-detail blocks, towers and domes just
 * beyond the scene's own content (rebuilt when the world grows), so wide, crane and drone shots never show
 * the edge of the world. Facades use a tiling window texture in metres; lit
 * windows glow at dusk and night. Aerial perspective (haze towards the horizon
 * colour) is applied per vertex so far rings fade into the sky.
 *
 * Render-only scenery: it is not part of the project data and is fully
 * deterministic (seeded).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { pbr, planarUV } from "./materials";

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One tile = 4 bays × 4 floors (14 m × 13 m). */
function facadeTextures(): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  const W = 256;
  const H = 256;
  const make = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const a = make();
  const b = make();
  const g = a.getContext("2d")!;
  const e = b.getContext("2d")!;
  g.fillStyle = "#c9bca5";
  g.fillRect(0, 0, W, H);
  e.fillStyle = "#000";
  e.fillRect(0, 0, W, H);
  const r = rng(7);
  // string courses
  g.fillStyle = "rgba(255,250,240,0.35)";
  for (let f = 0; f < 4; f++) g.fillRect(0, f * 64 + 58, W, 4);
  for (let f = 0; f < 4; f++) {
    for (let bay = 0; bay < 4; bay++) {
      const x = bay * 64 + 20;
      const y = f * 64 + 14;
      g.fillStyle = "#2b2a2c";
      g.fillRect(x, y, 24, 38);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(x - 3, y + 38, 30, 3);
      const lit = r() < 0.42;
      if (lit) {
        const warm = 200 + Math.floor(r() * 55);
        e.fillStyle = `rgb(255,${warm},${Math.floor(warm * 0.55)})`;
        e.fillRect(x + 2, y + 2, 20, 34);
        e.fillStyle = "rgba(0,0,0,0.5)";
        e.fillRect(x + 11, y + 2, 2, 34);
      }
    }
  }
  const map = new THREE.CanvasTexture(a);
  const glow = new THREE.CanvasTexture(b);
  for (const t of [map, glow]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 14, 1 / 13);
    t.anisotropy = 8;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  glow.colorSpace = THREE.SRGBColorSpace;
  return { map, glow };
}

/** Box without top/bottom faces, positioned, with a per-vertex haze factor. */
function walls(
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  rotY: number,
  haze: number,
  tint: THREE.Color,
): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const pos = box.getAttribute("position");
  const nrm = box.getAttribute("normal");
  const keep: number[] = [];
  for (let i = 0; i < pos.count; i++) if (Math.abs(nrm.getY(i)) < 0.5) keep.push(i);
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(keep.length * 3);
  const n = new Float32Array(keep.length * 3);
  keep.forEach((src, i) => {
    p.set([pos.getX(src), pos.getY(src) + h / 2, pos.getZ(src)], i * 3);
    n.set([nrm.getX(src), nrm.getY(src), nrm.getZ(src)], i * 3);
  });
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
  g.rotateY(rotY);
  g.translate(x, 0, z);
  planarUV(g);
  return withHaze(g, haze, tint);
}

function withHaze(g: THREE.BufferGeometry, haze: number, tint: THREE.Color): THREE.BufferGeometry {
  const count = g.getAttribute("position").count;
  const hz = new Float32Array(count).fill(haze);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) col.set([tint.r, tint.g, tint.b], i * 3);
  g.setAttribute("haze", new THREE.BufferAttribute(hz, 1));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (!g.getAttribute("uv"))
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  return g;
}

function hazeMaterial(
  params: THREE.MeshStandardMaterialParameters,
  uniforms: { uHaze: THREE.IUniform<THREE.Color>; uHazeAmount: THREE.IUniform<number> },
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ ...params, vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uHaze = uniforms.uHaze;
    shader.uniforms.uHazeAmount = uniforms.uHazeAmount;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float haze;\nvarying float vHaze;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHaze = haze;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uHaze;\nuniform float uHazeAmount;\nvarying float vHaze;",
      )
      .replace(
        "#include <fog_fragment>",
        "gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, clamp(vHaze * uHazeAmount, 0.0, 0.92));\n#include <fog_fragment>",
      );
  };
  m.customProgramCacheKey = () => "chrono-skyline";
  return m;
}

export type Backdrop = "city" | "countryside" | "coast" | "none";

/** Shoreline for coastal scenes: land for z < z, sea level y, scene water ends at far. */
export interface SeaLine {
  z: number;
  y: number;
  far: number;
}

export interface ContentBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class Skyline {
  readonly group = new THREE.Group();
  private readonly facade: THREE.MeshStandardMaterial;
  private readonly roofMat: THREE.MeshStandardMaterial;
  private readonly domeMat: THREE.MeshStandardMaterial;
  private readonly hillMat: THREE.MeshStandardMaterial;
  private readonly treeMat: THREE.MeshStandardMaterial;
  private readonly seaMat = pbr("water", "#3b5a5d", { normalScale: 0.6, metalness: 0.1 });
  private readonly uniforms = {
    uHaze: { value: new THREE.Color("#b9c6d2") },
    uHazeAmount: { value: 0.6 },
  };
  private key = "";

  constructor() {
    this.group.name = "skyline";
    const { map, glow } = facadeTextures();
    this.facade = hazeMaterial(
      {
        map,
        emissiveMap: glow,
        emissive: new THREE.Color("#ffd9a0"),
        emissiveIntensity: 0,
        roughness: 0.92,
      },
      this.uniforms,
    );
    const tiles = pbr("roof_tiles", "#a8644e");
    this.roofMat = hazeMaterial(
      {
        color: tiles.color,
        map: tiles.map,
        normalMap: tiles.normalMap,
        roughnessMap: tiles.roughnessMap,
        roughness: 0.9,
      },
      this.uniforms,
    );
    this.domeMat = hazeMaterial(
      { color: "#59646a", roughness: 0.5, metalness: 0.3 },
      this.uniforms,
    );
    this.hillMat = hazeMaterial({ color: "#7d8a72", roughness: 1 }, this.uniforms);
    this.treeMat = hazeMaterial(
      { color: "#4f6238", roughness: 1, flatShading: true },
      this.uniforms,
    );
    this.group.matrixAutoUpdate = false;
  }

  /**
   * Lays the city out around the scene's own content: a street grid of blocks
   * right up to the content's bounds, then sparser rings towards the horizon.
   */
  layout(bounds: ContentBounds, backdrop: Backdrop = "city", sea: SeaLine | null = null): void {
    const pad = 9;
    const b = {
      minX: bounds.minX - pad,
      maxX: bounds.maxX + pad,
      minZ: bounds.minZ - pad,
      maxZ: bounds.maxZ + pad,
    };
    const key =
      [b.minX, b.maxX, b.minZ, b.maxZ].map((n) => Math.round(n / 6)).join(",") +
      `|${backdrop}|${sea ? [sea.z, sea.y, sea.far].map((n) => Math.round(n)).join(",") : ""}`;
    if (key === this.key) return;
    this.key = key;
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      (child as THREE.Mesh).geometry.dispose();
    }
    if (backdrop === "none") return;
    // On a coast, nothing is built on the sea side of the shoreline.
    const onLand = (z: number, margin = 6) => !sea || z < sea.z - margin;
    const r = rng(1919);
    const wallsG: THREE.BufferGeometry[] = [];
    const roofsG: THREE.BufferGeometry[] = [];
    const domesG: THREE.BufferGeometry[] = [];
    const tints = ["#efe6d6", "#e8d3b8", "#d9c3a5", "#f2ebe0", "#dcc6b2", "#c9b59b", "#e3c9a8"].map(
      (c) => new THREE.Color(c),
    );
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const inner = Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ) / 2;
    const gridRadius = inner + 230;
    const hazeAt = (x: number, z: number) =>
      Math.min(1, Math.max(0, (Math.hypot(x - cx, z - cz) - inner) / 520));
    const building = (x: number, z: number, w: number, d: number, h: number, rot: number) => {
      const haze = hazeAt(x, z);
      const tint = tints[Math.floor(r() * tints.length)];
      wallsG.push(walls(w, h, d, x, z, rot, haze, tint));
      // low hipped tile roof
      const diag = Math.hypot(w, d);
      const roofH = 1.6 + r() * 1.6;
      const roof = new THREE.ConeGeometry(diag / 2, roofH, 4, 1, false, Math.PI / 4).toNonIndexed();
      roof.scale((w / diag) * Math.SQRT2 * 1.04, 1, (d / diag) * Math.SQRT2 * 1.04);
      roof.translate(0, h + roofH / 2, 0);
      roof.rotateY(rot);
      roof.translate(x, 0, z);
      planarUV(roof);
      const shade = 0.8 + r() * 0.3;
      roofsG.push(
        withHaze(
          roof,
          haze,
          r() < 0.8
            ? new THREE.Color(shade, shade * 0.95, shade * 0.92)
            : new THREE.Color(0.55 * shade, 0.6 * shade, 0.68 * shade),
        ),
      );
      // church towers and domes punctuate the silhouette
      if (r() < 0.035) {
        const th = h + 12 + r() * 16;
        wallsG.push(walls(7, th, 7, x, z, rot, haze, tint));
        const spire = r() < 0.5;
        const top = spire
          ? new THREE.ConeGeometry(4.6, 9 + r() * 6, 8).toNonIndexed()
          : new THREE.SphereGeometry(4.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
        top.deleteAttribute("uv");
        top.translate(x, th + (spire ? 5 : 0), z);
        domesG.push(withHaze(top, haze, new THREE.Color("#ffffff")));
      }
    };
    const city = backdrop !== "countryside";
    // 1) street grid: 30 m cells = 22 m block + 8 m street, two buildings per block
    const cell = 30;
    const street = 8;
    const n = city ? Math.ceil(gridRadius / cell) : -1;
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        const x0 = cx + i * cell - cell / 2 + street / 2;
        const z0 = cz + j * cell - cell / 2 + street / 2;
        const x1 = x0 + cell - street;
        const z1 = z0 + cell - street;
        if (x1 > b.minX && x0 < b.maxX && z1 > b.minZ && z0 < b.maxZ) continue; // the scene's own content
        const mx = (x0 + x1) / 2;
        const mz = (z0 + z1) / 2;
        const dist = Math.hypot(mx - cx, mz - cz);
        if (dist > gridRadius || !onLand(z1)) continue;
        const near = dist < inner + 60;
        const hMin = near ? 13 : 15;
        const hMax = near ? 20 : 28;
        const split = 0.35 + r() * 0.3;
        const parts =
          r() < 0.5
            ? [
                [x0, x0 + (x1 - x0) * split],
                [x0 + (x1 - x0) * split, x1],
              ]
            : [[x0, x1]];
        for (const [a, c] of parts) {
          const h = Math.round((hMin + r() * (hMax - hMin)) / 3.25) * 3.25;
          building((a + c) / 2, mz, c - a - 0.3, z1 - z0, h, 0);
        }
      }
    }
    // 2) sparse rings beyond the grid: the city fading to the horizon
    for (const ring of city
      ? [
          { radius: gridRadius + 30, depth: 120, spacing: 22, hMin: 16, hMax: 36 },
          { radius: gridRadius + 170, depth: 200, spacing: 30, hMin: 18, hMax: 44 },
        ]
      : []) {
      const count = Math.round((Math.PI * 2 * ring.radius) / ring.spacing);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + r() * 0.03;
        const dist = ring.radius + r() * ring.depth;
        const h = Math.round((ring.hMin + r() * (ring.hMax - ring.hMin)) / 3.25) * 3.25;
        if (!onLand(cz + Math.cos(a) * dist, 20)) continue;
        building(
          cx + Math.sin(a) * dist,
          cz + Math.cos(a) * dist,
          14 + Math.floor(r() * 3) * 7,
          12 + r() * 10,
          h,
          a + Math.PI,
        );
      }
    }
    // 3) open country: scattered farmsteads, a distant village with its church,
    //    lines of poplars and copses, rolling hills much closer in.
    const trees: THREE.BufferGeometry[] = [];
    const greens = ["#ffffff", "#e4ecd6", "#cbd6b8", "#f0e6c8"].map((c) => new THREE.Color(c));
    const copse = (x: number, z: number, count: number, spread: number) => {
      for (let k = 0; k < count; k++) {
        const tx = x + (r() - 0.5) * spread;
        const tz = z + (r() - 0.5) * spread;
        const rad = 3 + r() * 3;
        const crown = new THREE.IcosahedronGeometry(rad, 1).toNonIndexed();
        crown.deleteAttribute("uv");
        crown.scale(1, 0.8 + r() * 0.4, 1);
        crown.translate(tx, rad * 0.9 + 1.5, tz);
        trees.push(withHaze(crown, hazeAt(tx, tz), greens[Math.floor(r() * greens.length)]));
      }
    };
    const poplars = (x: number, z: number, a: number, count: number) => {
      for (let k = 0; k < count; k++) {
        const tx = x + Math.sin(a) * k * 7;
        const tz = z + Math.cos(a) * k * 7;
        const h = 14 + r() * 6;
        const cone = new THREE.ConeGeometry(2 + r() * 0.6, h, 7).toNonIndexed();
        cone.deleteAttribute("uv");
        cone.translate(tx, h / 2 + 1, tz);
        trees.push(withHaze(cone, hazeAt(tx, tz), greens[1]));
      }
    };
    if (!city) {
      const farms = 46;
      for (let i = 0; i < farms; i++) {
        const a = r() * Math.PI * 2;
        const dist = inner + 50 + r() * 520;
        const x = cx + Math.sin(a) * dist;
        const z = cz + Math.cos(a) * dist;
        const rot = r() * Math.PI;
        building(x, z, 9 + r() * 6, 7 + r() * 3, 5 + Math.floor(r() * 2) * 3, rot);
        if (r() < 0.6) building(x + Math.cos(rot) * 14, z - Math.sin(rot) * 14, 12, 8, 4.5, rot); // barn
        if (r() < 0.7)
          copse(x + (r() - 0.5) * 30, z + (r() - 0.5) * 30, 2 + Math.floor(r() * 4), 18);
      }
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2;
        const dist = inner + 40 + r() * 480;
        poplars(
          cx + Math.sin(a) * dist,
          cz + Math.cos(a) * dist,
          r() * Math.PI,
          5 + Math.floor(r() * 8),
        );
      }
      for (let i = 0; i < 40; i++) {
        const a = r() * Math.PI * 2;
        const dist = inner + 30 + r() * 600;
        copse(cx + Math.sin(a) * dist, cz + Math.cos(a) * dist, 3 + Math.floor(r() * 8), 40);
      }
      // the village on the horizon, clustered round a church tower
      const va = r() * Math.PI * 2;
      const vx = cx + Math.sin(va) * (inner + 420);
      const vz = cz + Math.cos(va) * (inner + 420);
      for (let k = 0; k < 40; k++)
        building(
          vx + (r() - 0.5) * 120,
          vz + (r() - 0.5) * 90,
          8 + r() * 6,
          8 + r() * 4,
          6 + Math.floor(r() * 3) * 3,
          r() * 0.3,
        );
      const haze = hazeAt(vx, vz);
      wallsG.push(walls(8, 30, 8, vx, vz, 0, haze, tints[0]));
      const spire = new THREE.ConeGeometry(5, 12, 4, 1, false, Math.PI / 4).toNonIndexed();
      spire.deleteAttribute("uv");
      spire.translate(vx, 36, vz);
      domesG.push(withHaze(spire, haze, new THREE.Color("#ffffff")));
    } else {
      for (let i = 0; i < 18; i++) {
        const a = r() * Math.PI * 2;
        const dist = gridRadius + 60 + r() * 300;
        const x = cx + Math.sin(a) * dist;
        const z = cz + Math.cos(a) * dist;
        if (onLand(z, 20)) copse(x, z, 4 + Math.floor(r() * 6), 50);
      }
    }
    // distant hills on the horizon
    const hills: THREE.BufferGeometry[] = [];
    const hillCount = city ? 28 : 40;
    for (let i = 0; i < hillCount; i++) {
      const a = (i / hillCount) * Math.PI * 2 + r() * 0.1;
      const dist = city ? gridRadius + 480 + r() * 120 : inner + 620 + r() * 200;
      if (!onLand(cz + Math.cos(a) * dist, 150)) continue;
      const hill = new THREE.SphereGeometry(
        140 + r() * 120,
        18,
        8,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2,
      ).toNonIndexed();
      hill.deleteAttribute("uv");
      hill.scale(1.6, 0.22 + r() * 0.18, 1);
      hill.rotateY(a);
      hill.translate(cx + Math.sin(a) * dist, -6, cz + Math.cos(a) * dist);
      hills.push(withHaze(hill, 1.05, new THREE.Color("#ffffff")));
    }
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
      if (list.length === 0) return;
      const mesh = new THREE.Mesh(mergeGeometries(list, false)!, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.matrixAutoUpdate = false;
      mesh.raycast = () => {};
      this.group.add(mesh);
    };
    add(wallsG, this.facade);
    add(roofsG, this.roofMat);
    add(domesG, this.domeMat);
    add(hills, this.hillMat);
    add(trees, this.treeMat);
    if (sea) {
      // open sea from the far edge of the scene's own water to the horizon
      const g = new THREE.PlaneGeometry(9000, 4500);
      g.rotateX(-Math.PI / 2);
      g.translate(cx, sea.y - 0.005, sea.far + 2250 - 0.5);
      planarUV(g);
      const mesh = new THREE.Mesh(g, this.seaMat);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.raycast = () => {};
      this.group.add(mesh);
    }
  }

  /** Haze colour/amount from the environment; lit windows from the night-glow factor. */
  update(horizon: THREE.ColorRepresentation, glow: number, visible: boolean): void {
    this.group.visible = visible;
    this.uniforms.uHaze.value.set(horizon);
    this.uniforms.uHazeAmount.value = 0.75 - glow * 0.45;
    this.facade.emissiveIntensity = glow * 1.4;
  }
}
