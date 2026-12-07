/**
 * Detailed procedural architecture.
 *
 * A building is assembled from hundreds of real 3D pieces (recessed openings,
 * frames with glazing bars, glass, curtains, shutters and slatted blinds,
 * surrounds with ears, sills on corbels, pediments, forged-iron balconies with
 * balusters and rings, flower pots, string courses, quoins, pilasters, layered
 * cornices with dentils and modillions, mansard / gable / balustraded roofs
 * with dormers and chimneys, drainpipes, shopfronts with an interior, portals
 * with panelled doors and fanlights, plaques and lanterns) and then merged
 * into one mesh per material, so the GPU sees ~20 draw calls per building.
 *
 * Every choice is driven by `params.seed`: the same project always renders the
 * same facade. The front of the building faces +z.
 */
import * as THREE from "three";
import type { BuildingParams } from "../schema";
import { seededRandom } from "../generators";
import { pbr, type PbrSurface } from "./materials";
import { Kit, plain } from "./kit";
import { facadeTexture } from "./textures";

/* ------------------------------------------------------------------------ */
/* Materials                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Clones a material and adds weathering computed in object space: darkening
 * near the ground (splash-back), under the cornice, and rain streaks hanging
 * below every floor line.
 */
function grimy(
  base: THREE.MeshStandardMaterial,
  height: number,
  floorHeight: number,
  amount: number,
): THREE.MeshStandardMaterial {
  const m = base.clone();
  m.userData = { ...base.userData };
  const uniforms = {
    uGrimeH: { value: height },
    uGrimeFH: { value: floorHeight },
    uGrime: { value: amount },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "varying vec3 vGrimePos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n\tvGrimePos = position;",
      );
    shader.fragmentShader =
      "varying vec3 vGrimePos;\nuniform float uGrimeH;\nuniform float uGrimeFH;\nuniform float uGrime;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float gy = vGrimePos.y;
          float col = floor((vGrimePos.x + vGrimePos.z) * 4.0);
          float n1 = fract(sin(col * 12.9898) * 43758.5453);
          float n2 = fract(sin(col * 78.233) * 12543.1234);
          float u = fract(gy / uGrimeFH);
          float streak = step(0.6, n1) * smoothstep(0.2 + 0.55 * n2, 1.0, u) * 0.24;
          float splash = 1.0 - 0.42 * (1.0 - smoothstep(0.0, 1.7, gy));
          float eave = 1.0 - 0.2 * smoothstep(uGrimeH - 1.6, uGrimeH, gy);
          diffuseColor.rgb *= mix(1.0, splash * eave * (1.0 - streak), uGrime);
        }`,
      );
  };
  m.customProgramCacheKey = () => "chrono-grime";
  return m;
}

const texCache = new Map<string, THREE.Texture>();

/** Painted shop sign: gilded serif letters on a lacquered board. */
function signTexture(text: string, board: string): THREE.Texture {
  const key = `sign:${text}:${board}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = board;
  g.fillRect(0, 0, 1024, 160);
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, "rgba(255,255,255,0.10)");
  grad.addColorStop(0.5, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.25)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = "#c9a34e";
  g.lineWidth = 5;
  g.strokeRect(12, 12, 1000, 136);
  g.lineWidth = 2;
  g.strokeRect(22, 22, 980, 116);
  g.font = 'bold 92px Georgia, "Times New Roman", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  const metrics = g.measureText(text);
  const scale = Math.min(1, 900 / Math.max(1, metrics.width));
  g.save();
  g.translate(512, 84);
  g.scale(scale, 1);
  g.fillStyle = "rgba(0,0,0,0.55)";
  g.fillText(text, 3, 4);
  const gold = g.createLinearGradient(0, -46, 0, 46);
  gold.addColorStop(0, "#fff1b8");
  gold.addColorStop(0.45, "#d6a843");
  gold.addColorStop(1, "#8a6420");
  g.fillStyle = gold;
  g.fillText(text, 0, 0);
  g.restore();
  // ornaments
  g.fillStyle = "#c9a34e";
  for (const x of [48, 976]) {
    g.beginPath();
    g.arc(x, 80, 10, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
}

/** Enamel house-number plaque (blue with white border). */
function plaqueTexture(n: number): THREE.Texture {
  const key = `plaque:${n}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 96;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3efe4";
  g.fillRect(0, 0, 128, 96);
  g.fillStyle = "#1f4f8f";
  g.fillRect(8, 8, 112, 80);
  g.strokeStyle = "#f3efe4";
  g.lineWidth = 3;
  g.strokeRect(14, 14, 100, 68);
  g.fillStyle = "#ffffff";
  g.font = "bold 50px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(n), 64, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

/** Striped canvas for awnings, with a scalloped valance in the alpha. */
function awningTexture(color: string): THREE.Texture {
  const key = `awning:${color}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? color : "#efe6cf";
    g.fillRect(i * 32, 0, 32, 256);
  }
  // fabric weave + soiling towards the edge
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(0,0,0,0.05)");
  grad.addColorStop(1, "rgba(40,30,20,0.28)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.06;
  for (let y = 0; y < 256; y += 3) {
    g.fillStyle = y % 2 ? "#000" : "#fff";
    g.fillRect(0, y, 256, 1);
  }
  g.globalAlpha = 1;
  // scallops: the bottom 18% is the valance; cut half-circles out of it
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.arc(i * 32 + 16, 262, 14, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  texCache.set(key, t);
  return t;
}

/** Truncated pyramid (hip / mansard slope) with flat normals. */
function frustum(
  w0: number,
  d0: number,
  w1: number,
  d1: number,
  h: number,
  dz1 = 0,
): THREE.BufferGeometry {
  const b = [
    [-w0 / 2, 0, -d0 / 2],
    [w0 / 2, 0, -d0 / 2],
    [w0 / 2, 0, d0 / 2],
    [-w0 / 2, 0, d0 / 2],
  ];
  const t = [
    [-w1 / 2, h, -d1 / 2 + dz1],
    [w1 / 2, h, -d1 / 2 + dz1],
    [w1 / 2, h, d1 / 2 + dz1],
    [-w1 / 2, h, d1 / 2 + dz1],
  ];
  const tri: number[] = [];
  const quad = (a: number[], b2: number[], c: number[], d: number[]) =>
    tri.push(...a, ...b2, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(b[j], b[i], t[i], t[j]);
  }
  quad(t[3], t[2], t[1], t[0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  return g;
}

/** Vase-shaped baluster / urn profile (lathe). */
function lathe(profile: Array<[number, number]>, seg = 8): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
}

const BALUSTER = lathe([
  [0, 0],
  [0.07, 0],
  [0.07, 0.06],
  [0.045, 0.1],
  [0.075, 0.24],
  [0.035, 0.42],
  [0.06, 0.48],
  [0.06, 0.52],
  [0, 0.52],
]);
const URN = lathe(
  [
    [0, 0],
    [0.16, 0],
    [0.16, 0.06],
    [0.08, 0.12],
    [0.22, 0.3],
    [0.18, 0.48],
    [0.1, 0.54],
    [0.13, 0.58],
    [0.04, 0.7],
    [0, 0.76],
  ],
  12,
);

/* ------------------------------------------------------------------------ */
/* Building                                                                  */
/* ------------------------------------------------------------------------ */

interface Opening {
  x0: number;
  x1: number;
  yb: number;
  yt: number;
  kind: "window" | "door" | "grilled" | "portal" | "shop" | "factory" | "gate" | "slit" | "steel";
  floor: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function buildDetailedBuilding(p: BuildingParams): THREE.Group {
  const rand = seededRandom(p.seed * 7919 + 17);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const chance = (x: number) => rand() < x;

  const W = p.width;
  const D = p.depth;
  const N = p.floors;
  const FH = p.floorHeight;
  const H = N * FH;
  const T = 0.32; // facade wall thickness: openings are recessed by this
  const zf = D / 2;
  const zb = zf - T;
  const style = p.style;
  const isMadrid = style === "madrid_1919";
  const isClassical = style === "classical";
  const isModest = style === "modest";
  const isInd = style === "industrial";
  const isBunker = style === "bunker_block";
  const noble = isMadrid || isClassical;

  /* ---- materials ---- */
  const wallKind: PbrSurface = isInd
    ? "brick"
    : isClassical
      ? "stone"
      : isBunker
        ? "concrete"
        : "plaster";
  const wall = grimy(
    pbr(wallKind, p.facadeColor, { normalScale: wallKind === "plaster" ? 0.7 : 1 }),
    H,
    FH,
    isBunker ? 0.6 : 1,
  );
  wall.userData.tintable = true;
  const rusticColor = `#${new THREE.Color(p.trimColor).lerp(new THREE.Color(p.facadeColor), 0.35).multiplyScalar(0.9).getHexString()}`;
  const rustic = noble ? grimy(pbr("stone", rusticColor, { normalScale: 1.4 }), H, FH, 1) : wall;
  rustic.userData.tintable = true;
  const trim = grimy(
    pbr(isBunker ? "concrete" : "stone", p.trimColor, { normalScale: 0.45 }),
    H,
    FH,
    0.85,
  );
  const granite = pbr("granite", "#8e8a83");
  const roofTiles = pbr(
    isMadrid || isClassical ? "roof_tiles" : isInd ? "zinc" : isBunker ? "concrete" : "roof_tiles",
    p.roofColor,
    { normalScale: 1.3 },
  );
  const zinc = pbr("zinc", "#6c7073", { metalness: 0.25, roughness: 1 });
  const brick = pbr("brick", "#8f4c36");
  const iron = plain("#1b1e20", 0.42, 0.75);
  const brass = plain("#b8914a", 0.3, 0.9);
  const frameColor = isInd
    ? "#2d3236"
    : pick(["#ebe5d6", "#e3dccb", "#3c4b36", "#563a29", "#ebe5d6"]);
  const frame = pbr("painted_wood", frameColor, { normalScale: 0.25 });
  const shutterColor = pick(["#3e5a3a", "#5c3b27", "#2e4656", "#7b6b4b", "#6b2d24", "#8a6a3e"]);
  const shutter = pbr("painted_wood", shutterColor, { normalScale: 0.6 });
  const doorWood = pbr("wood", pick(["#5a3a24", "#4a3020", "#3d4a34", "#62402a"]), {
    normalScale: 0.8,
  });
  const glass = plain(
    p.windowColor,
    0.04,
    0.35,
    { transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.8 },
    { noShadow: true },
  );
  const interior = plain("#0c0a08", 1, 0, {}, { noShadow: true });
  const lit = plain(
    "#2a1f16",
    1,
    0,
    { emissive: "#ffbf73", emissiveIntensity: 0 },
    { noShadow: true, nightGlow: 1.25 },
  );
  const shopLit = plain(
    "#5a4532",
    0.9,
    0,
    { emissive: "#ffcf8a", emissiveIntensity: 0 },
    { noShadow: true, nightGlow: 0.55 },
  );
  const lampGlass = plain(
    "#fff2c8",
    0.2,
    0,
    { emissive: "#ffd58a", emissiveIntensity: 0.15 },
    { noShadow: true, nightGlow: 3 },
  );
  const terracotta = plain("#a4532f", 0.9);
  const leaves = plain("#3d5c2a", 0.85);
  const flowers = [plain("#c0322b", 0.7), plain("#d9507a", 0.7), plain("#f2efe6", 0.7)];
  const curtainColors = ["#e8dfc9", "#d6c79f", "#8a2f2a", "#e3d9c2", "#5d6a4a", "#c9b8a0"];
  const curtainMats = curtainColors.map((c) =>
    plain(c, 1, 0, { side: THREE.DoubleSide }, { noShadow: true }),
  );
  const fabricColor = pick(["#7a2b22", "#2f4f3a", "#29415e", "#7b5a22", "#6a2440"]);

  const kit = new Kit();
  const extras = new THREE.Group(); // non-merged pieces (unique textures)

  /* ---- layout ---- */
  const nb = Math.max(1, Math.round(W / (isInd ? 4.2 : isBunker ? 3 : 3.1)));
  const bw = W / nb;
  const bayX = (i: number) => -W / 2 + (i + 0.5) * bw;
  const ow = isInd ? Math.min(bw * 0.62, 2.8) : clamp(bw * 0.42, 0.8, 1.35);
  const cavity = isBunker ? 0 : Math.min(3.2, D * 0.35);

  const floors: Opening[][] = [];
  for (let f = 0; f < N; f++) {
    const y0 = f * FH;
    const list: Opening[] = [];
    if (f === 0) {
      if (isBunker) {
        for (let i = 0; i < nb; i++) {
          if (i === Math.floor(nb / 2))
            list.push({
              x0: bayX(i) - 0.55,
              x1: bayX(i) + 0.55,
              yb: 0,
              yt: Math.min(2.1, FH - 0.4),
              kind: "steel",
              floor: f,
            });
          else
            list.push({
              x0: bayX(i) - 0.6,
              x1: bayX(i) + 0.6,
              yb: FH * 0.5,
              yt: FH * 0.5 + 0.22,
              kind: "slit",
              floor: f,
            });
        }
      } else if (isInd) {
        for (let i = 0; i < nb; i++) {
          if (i === Math.floor(nb / 2)) {
            const gw = Math.min(bw * 0.8, 3.8);
            list.push({
              x0: bayX(i) - gw / 2,
              x1: bayX(i) + gw / 2,
              yb: 0,
              yt: Math.min(FH * 0.78, 4),
              kind: "gate",
              floor: f,
            });
          } else
            list.push({
              x0: bayX(i) - ow / 2,
              x1: bayX(i) + ow / 2,
              yb: 1.2,
              yt: FH * 0.84,
              kind: "factory",
              floor: f,
            });
        }
      } else if (p.shopfront) {
        const top = Math.min(FH * 0.84, 3.4);
        if (nb >= 3) {
          const pw = Math.min(1.7, bw * 0.55);
          list.push({
            x0: -W / 2 + 0.55,
            x1: -W / 2 + (nb - 1) * bw - 0.45,
            yb: 0,
            yt: top,
            kind: "shop",
            floor: f,
          });
          list.push({
            x0: bayX(nb - 1) - pw / 2,
            x1: bayX(nb - 1) + pw / 2,
            yb: 0,
            yt: top,
            kind: "portal",
            floor: f,
          });
        } else {
          list.push({
            x0: -W / 2 + 0.55,
            x1: W / 2 - 0.55,
            yb: 0,
            yt: top,
            kind: "shop",
            floor: f,
          });
        }
      } else {
        const portalBay = Math.floor(nb / 2);
        for (let i = 0; i < nb; i++) {
          if (i === portalBay) {
            const pw = Math.min(1.8, bw * 0.58);
            list.push({
              x0: bayX(i) - pw / 2,
              x1: bayX(i) + pw / 2,
              yb: 0,
              yt: Math.min(FH * 0.86, 3.3),
              kind: "portal",
              floor: f,
            });
          } else
            list.push({
              x0: bayX(i) - ow / 2,
              x1: bayX(i) + ow / 2,
              yb: 1.05,
              yt: FH * 0.8,
              kind: "grilled",
              floor: f,
            });
        }
      }
    } else if (isInd) {
      for (let i = 0; i < nb; i++)
        list.push({
          x0: bayX(i) - ow / 2,
          x1: bayX(i) + ow / 2,
          yb: y0 + 0.9,
          yt: y0 + FH * 0.86,
          kind: "factory",
          floor: f,
        });
    } else if (!isBunker) {
      const balcony = p.balconies && (isMadrid || isClassical || (isModest && f === 1));
      for (let i = 0; i < nb; i++) {
        const door = balcony;
        const h0 = door ? y0 + 0.14 : y0 + 0.95;
        const top = y0 + FH * (f === N - 1 && isMadrid ? 0.74 : 0.79);
        list.push({
          x0: bayX(i) - ow / 2,
          x1: bayX(i) + ow / 2,
          yb: h0,
          yt: top,
          kind: door ? "door" : "window",
          floor: f,
        });
      }
    }
    floors.push(list);
  }

  /* ---- masses: bodies behind the facade slab ---- */
  if (isBunker) {
    kit.box(wall, -W / 2, W / 2, 0, H, -D / 2, zb);
  } else {
    kit.box(wall, -W / 2, W / 2, FH, H, -D / 2, zb); // upper floors
    kit.box(wall, -W / 2, W / 2, 0, FH, -D / 2, zf - cavity); // ground floor behind the cavity
    // cavity sides, floor, back wall and ceiling (seen through shop windows and doors)
    kit.box(wall, -W / 2, -W / 2 + 0.3, 0, FH, zf - cavity, zb);
    kit.box(wall, W / 2 - 0.3, W / 2, 0, FH, zf - cavity, zb);
    kit.box(pbr("wood", "#6b4a30"), -W / 2 + 0.3, W / 2 - 0.3, 0, 0.04, zf - cavity, zb);
    kit.plane(p.shopfront ? shopLit : interior, [0, FH / 2, zf - cavity + 0.01], W - 0.6, FH);
    kit.plane(interior, [0, FH - 0.02, zf - cavity / 2], W - 0.6, cavity, [Math.PI / 2, 0, 0]);
  }

  /* ---- facade slab with openings ---- */
  for (let f = 0; f < N; f++) {
    const y0 = f * FH;
    const y1 = y0 + FH;
    const m = f === 0 ? rustic : wall;
    const list = [...floors[f]].sort((a, b) => a.x0 - b.x0);
    let cursor = -W / 2;
    for (const o of list) {
      kit.box(m, cursor, o.x0, y0, y1, zb, zf);
      kit.box(m, o.x0, o.x1, y0, o.yb, zb, zf);
      kit.box(m, o.x0, o.x1, o.yt, y1, zb, zf);
      cursor = o.x1;
    }
    kit.box(m, cursor, W / 2, y0, y1, zb, zf);
  }

  /* ---- back (painted windows; rarely seen) ---- */
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: facadeTexture(p, "side", W), roughness: 0.95 }),
  );
  back.position.set(0, H / 2, -D / 2 - 0.01);
  back.rotation.y = Math.PI;
  back.receiveShadow = true;
  back.userData.tintable = true;
  extras.add(back);

  /* ---- builders for each opening type ---- */
  const zF0 = zf - 0.17;
  const zF1 = zf - 0.1;

  const curtains = (o: Opening, yTop: number) => {
    if (!chance(0.78)) return;
    const w = o.x1 - o.x0;
    const cm = pick(curtainMats);
    const zc = zf - 0.24;
    const drawn = 0.15 + rand() * 0.3;
    for (const side of [-1, 1]) {
      const cw = w * (drawn + (side > 0 ? rand() * 0.1 : 0));
      const folds = 5;
      const fw = cw / folds;
      for (let k = 0; k < folds; k++) {
        const x = side < 0 ? o.x0 + (k + 0.5) * fw : o.x1 - (k + 0.5) * fw;
        kit.plane(
          cm,
          [x, (o.yb + yTop) / 2 + 0.02, zc + (k % 2) * 0.02],
          fw * 1.08,
          yTop - o.yb - 0.04,
          [0, (k % 2 ? 0.35 : -0.35) * side, 0],
        );
      }
    }
    kit.plane(cm, [(o.x0 + o.x1) / 2, yTop - 0.1, zc + 0.03], w, 0.2);
  };

  const glazedLeaves = (o: Opening, panelled: boolean) => {
    const { x0, x1, yb, yt } = o;
    const w = x1 - x0;
    const h = yt - yb;
    const cx = (x0 + x1) / 2;
    const fb = 0.075;
    const yTr = h > 1.5 ? yb + h * 0.77 : yt;
    kit.box(frame, x0, x1, yt - fb, yt, zF0, zF1);
    kit.box(frame, x0, x1, yb, yb + fb, zF0, zF1 + 0.02);
    kit.box(frame, x0, x0 + fb, yb, yt, zF0, zF1);
    kit.box(frame, x1 - fb, x1, yb, yt, zF0, zF1);
    if (yTr < yt) {
      kit.box(frame, x0, x1, yTr - 0.035, yTr + 0.035, zF0 - 0.005, zF1 + 0.01);
      kit.box(frame, cx - 0.015, cx + 0.015, yTr, yt, zF0 + 0.02, zF1 - 0.02);
    }
    kit.box(frame, cx - 0.04, cx + 0.04, yb, yTr, zF0 - 0.01, zF1 + 0.012);
    const panelTop = panelled ? yb + Math.min(0.75, h * 0.3) : yb + fb;
    for (const [lx0, lx1] of [
      [x0 + fb, cx - 0.04],
      [cx + 0.04, x1 - fb],
    ]) {
      if (panelled) {
        kit.box(frame, lx0, lx1, yb + fb, panelTop, zF0 + 0.01, zF1 - 0.01);
        kit.box(
          frame,
          lx0 + 0.06,
          lx1 - 0.06,
          yb + fb + 0.08,
          panelTop - 0.08,
          zF1 - 0.01,
          zF1 + 0.005,
        );
        kit.box(frame, lx0, lx1, panelTop - 0.02, panelTop + 0.02, zF0, zF1 + 0.01);
      }
      const panes = h > 1.8 ? 3 : 2;
      for (let k = 1; k < panes; k++) {
        const y = panelTop + ((yTr - panelTop) * k) / panes;
        kit.box(frame, lx0, lx1, y - 0.013, y + 0.013, zF0 + 0.025, zF1 - 0.02);
      }
      // handles
      kit.boxC(
        brass,
        [lx0 === x0 + fb ? lx1 - 0.05 : lx0 + 0.05, yb + h * 0.48, zF1 + 0.02],
        [0.02, 0.12, 0.03],
      );
    }
    kit.plane(glass, [cx, (yb + yt) / 2, zf - 0.135], w - 0.04, h - 0.04);
  };

  const surround = (o: Opening, ears: boolean, sill: boolean) => {
    const { x0, x1, yb, yt } = o;
    const sw = 0.17;
    const sp = 0.07;
    kit.box(trim, x0 - sw, x0, yb, yt, zf, zf + sp);
    kit.box(trim, x1, x1 + sw, yb, yt, zf, zf + sp);
    kit.box(trim, x0 - sw, x1 + sw, yt, yt + sw, zf, zf + sp);
    // inner bead moulding
    kit.box(trim, x0 - 0.03, x0, yb, yt, zf + sp, zf + sp + 0.025);
    kit.box(trim, x1, x1 + 0.03, yb, yt, zf + sp, zf + sp + 0.025);
    kit.box(trim, x0 - 0.03, x1 + 0.03, yt, yt + 0.03, zf + sp, zf + sp + 0.025);
    if (ears) {
      kit.box(trim, x0 - sw - 0.08, x0 - sw, yt + sw - 0.26, yt + sw, zf, zf + sp);
      kit.box(trim, x1 + sw, x1 + sw + 0.08, yt + sw - 0.26, yt + sw, zf, zf + sp);
    }
    if (sill) {
      kit.box(trim, x0 - sw - 0.07, x1 + sw + 0.07, yb - 0.08, yb, zf - 0.12, zf + 0.17);
      kit.box(trim, x0 - sw - 0.04, x1 + sw + 0.04, yb - 0.11, yb - 0.08, zf, zf + 0.13);
      for (const x of [x0 - sw / 2, x1 + sw / 2]) {
        kit.box(trim, x - 0.06, x + 0.06, yb - 0.3, yb - 0.11, zf, zf + 0.1);
        kit.box(trim, x - 0.05, x + 0.05, yb - 0.38, yb - 0.3, zf, zf + 0.05);
      }
    }
  };

  const pediment = (o: Opening, kind: "triangle" | "segment" | "flat" | "keystone") => {
    const { x0, x1, yt } = o;
    const cx = (x0 + x1) / 2;
    const top = yt + 0.17;
    const hw = (x1 - x0) / 2 + 0.17 + 0.12;
    if (kind === "keystone") {
      kit.box(trim, cx - 0.12, cx + 0.12, yt - 0.06, top + 0.1, zf, zf + 0.12);
      return;
    }
    // frieze + cornice on two consoles
    kit.box(trim, cx - hw + 0.08, cx + hw - 0.08, top, top + 0.16, zf, zf + 0.05);
    kit.box(trim, cx - hw, cx + hw, top + 0.16, top + 0.27, zf, zf + 0.2);
    kit.box(trim, cx - hw + 0.03, cx + hw - 0.03, top + 0.27, top + 0.31, zf, zf + 0.17);
    for (const x of [cx - hw + 0.09, cx + hw - 0.09]) {
      kit.box(trim, x - 0.07, x + 0.07, top - 0.3, top + 0.16, zf, zf + 0.15);
      kit.box(trim, x - 0.055, x + 0.055, top - 0.42, top - 0.3, zf, zf + 0.08);
    }
    if (kind === "triangle") {
      const s = new THREE.Shape();
      s.moveTo(-hw, 0);
      s.lineTo(hw, 0);
      s.lineTo(0, 0.46);
      s.closePath();
      kit.add(trim, new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }), [
        cx,
        top + 0.31,
        zf,
      ]);
      const inner = new THREE.Shape();
      inner.moveTo(-hw + 0.22, 0.06);
      inner.lineTo(hw - 0.22, 0.06);
      inner.lineTo(0, 0.36);
      inner.closePath();
      kit.add(wall, new THREE.ExtrudeGeometry(inner, { depth: 0.02, bevelEnabled: false }), [
        cx,
        top + 0.31,
        zf + 0.175,
      ]);
    } else if (kind === "segment") {
      const sag = 0.34;
      const R = (hw * hw + sag * sag) / (2 * sag);
      const cy = sag - R;
      const a1 = Math.atan2(-cy, hw);
      const s = new THREE.Shape();
      s.moveTo(-hw, 0);
      s.lineTo(hw, 0);
      s.absarc(0, cy, R, a1, Math.PI - a1, false);
      s.closePath();
      kit.add(
        trim,
        new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false, curveSegments: 14 }),
        [cx, top + 0.31, zf],
      );
    }
  };

  const slatBlind = (o: Opening) => {
    const { x0, x1, yb, yt } = o;
    const fr = 0.2 + rand() * 0.65;
    const bottom = yt - (yt - yb) * fr;
    for (let y = yt - 0.1; y > bottom; y -= 0.055)
      kit.box(shutter, x0 + 0.02, x1 - 0.02, y - 0.04, y, zf - 0.07, zf - 0.05);
    kit.box(shutter, x0 + 0.02, x1 - 0.02, bottom - 0.05, bottom, zf - 0.075, zf - 0.04);
    kit.add(
      shutter,
      new THREE.CylinderGeometry(0.075, 0.075, x1 - x0 - 0.04, 10),
      [(x0 + x1) / 2, yt - 0.04, zf - 0.08],
      [0, 0, Math.PI / 2],
    );
    // cords
    kit.box(plain("#d8cfb8", 1), x1 - 0.12, x1 - 0.11, bottom, yt, zf - 0.04, zf - 0.03);
  };

  const openShutters = (o: Opening) => {
    const { x0, x1, yb, yt } = o;
    const lw = (x1 - x0) / 2;
    for (const side of [-1, 1]) {
      const a = side < 0 ? x0 - 0.2 - lw : x1 + 0.2;
      const b = a + lw;
      kit.box(shutter, a, b, yb + 0.02, yt - 0.02, zf + 0.0, zf + 0.035);
      for (let y = yb + 0.12; y < yt - 0.1; y += 0.075)
        kit.boxC(shutter, [(a + b) / 2, y, zf + 0.045], [lw - 0.1, 0.045, 0.02], [-0.5, 0, 0]);
      kit.box(shutter, a, a + 0.05, yb + 0.02, yt - 0.02, zf + 0.035, zf + 0.055);
      kit.box(shutter, b - 0.05, b, yb + 0.02, yt - 0.02, zf + 0.035, zf + 0.055);
      kit.boxC(
        iron,
        [side < 0 ? a + 0.03 : b - 0.03, yb + (yt - yb) * 0.5, zf + 0.07],
        [0.02, 0.06, 0.04],
      );
    }
  };

  const balcony = (x0: number, x1: number, f: number, deep: number) => {
    const y0 = f * FH;
    const zt = zf + deep;
    kit.box(trim, x0, x1, y0, y0 + 0.14, zf, zt);
    kit.box(trim, x0 + 0.05, x1 - 0.05, y0 - 0.07, y0, zf, zt - 0.05);
    const corbels = Math.max(2, Math.round((x1 - x0) / 1.6) + 1);
    for (let k = 0; k < corbels; k++) {
      const x = x0 + 0.17 + ((x1 - x0 - 0.34) * k) / (corbels - 1);
      kit.box(trim, x - 0.075, x + 0.075, y0 - 0.2, y0 - 0.07, zf, zt - 0.1);
      kit.box(trim, x - 0.065, x + 0.065, y0 - 0.33, y0 - 0.2, zf, zf + (deep - 0.1) * 0.62);
      kit.box(trim, x - 0.055, x + 0.055, y0 - 0.46, y0 - 0.33, zf, zf + (deep - 0.1) * 0.3);
    }
    // forged railing
    const base = y0 + 0.14;
    const top = base + 0.98;
    const zr = zt - 0.06;
    kit.box(iron, x0 + 0.03, x1 - 0.03, top - 0.045, top, zr - 0.025, zr + 0.025);
    kit.box(iron, x0 + 0.03, x1 - 0.03, base + 0.04, base + 0.07, zr - 0.012, zr + 0.012);
    kit.box(iron, x0 + 0.03, x1 - 0.03, top - 0.22, top - 0.2, zr - 0.01, zr + 0.01);
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      kit.box(iron, x - 0.025, x + 0.025, base, top, zr - 0.025, zr + 0.025);
      kit.box(iron, x - 0.02, x + 0.02, top - 0.045, top, zf, zr);
      kit.box(iron, x - 0.01, x + 0.01, base + 0.04, base + 0.07, zf, zr);
      for (let z = zf + 0.1; z < zr - 0.05; z += 0.11)
        kit.box(iron, x - 0.009, x + 0.009, base, top - 0.04, z - 0.009, z + 0.009);
    }
    const span = x1 - x0 - 0.12;
    const n = Math.max(2, Math.round(span / 0.11));
    for (let k = 1; k < n; k++) {
      const x = x0 + 0.06 + (span * k) / n;
      kit.box(iron, x - 0.009, x + 0.009, base + 0.04, top - 0.04, zr - 0.009, zr + 0.009);
      if (k % 2 === 1 && k < n - 1) {
        const ring = new THREE.TorusGeometry(0.045, 0.007, 4, 10);
        kit.add(iron, ring, [x + span / n / 2, top - 0.11, zr]);
      }
    }
    // flower pots
    if (chance(0.38)) {
      const pots = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < pots; k++) {
        const x = x0 + 0.3 + rand() * (x1 - x0 - 0.6);
        const z = zr - 0.16;
        kit.cyl(terracotta, x, base, z, 0.1, 0.075, 0.17, 10);
        kit.add(
          leaves,
          new THREE.IcosahedronGeometry(0.15, 1),
          [x, base + 0.27, z],
          [rand(), rand(), 0],
          [1, 0.75, 1],
        );
        const fm = pick(flowers);
        for (let j = 0; j < 4; j++)
          kit.add(fm, new THREE.IcosahedronGeometry(0.035, 0), [
            x + (rand() - 0.5) * 0.22,
            base + 0.33 + rand() * 0.06,
            z + (rand() - 0.2) * 0.2,
          ]);
      }
    }
  };

  const awningMesh = (
    w: number,
    len: number,
    ang: number,
    hingeX: number,
    hingeY: number,
    hingeZ: number,
    valance: boolean,
  ) => {
    const tex = awningTexture(fabricColor).clone();
    tex.repeat.set(w / 1.6, 1);
    tex.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.95,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m);
    mesh.position.set(
      hingeX,
      hingeY - (len / 2) * Math.sin(ang),
      hingeZ + (len / 2) * Math.cos(ang),
    );
    mesh.rotation.x = -Math.PI / 2 + ang;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    extras.add(mesh);
    if (valance) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.28), m);
      v.position.set(hingeX, hingeY - len * Math.sin(ang) - 0.14, hingeZ + len * Math.cos(ang));
      v.castShadow = true;
      extras.add(v);
    }
    kit.add(
      iron,
      new THREE.CylinderGeometry(0.02, 0.02, w, 6),
      [hingeX, hingeY - len * Math.sin(ang), hingeZ + len * Math.cos(ang)],
      [0, 0, Math.PI / 2],
    );
  };

  const balconyAwning = (o: Opening) =>
    awningMesh(o.x1 - o.x0 + 0.7, 0.95, 0.68, (o.x0 + o.x1) / 2, o.yt + 0.22, zf, true);

  const grille = (o: Opening) => {
    const { x0, x1, yb, yt } = o;
    const z = zf + 0.04;
    const n = Math.max(3, Math.round((x1 - x0) / 0.12));
    for (let k = 0; k <= n; k++) {
      const x = x0 - 0.05 + ((x1 - x0 + 0.1) * k) / n;
      kit.box(iron, x - 0.011, x + 0.011, yb - 0.05, yt + 0.05, z - 0.011, z + 0.011);
    }
    for (const y of [yb + 0.12, yb + (yt - yb) * 0.55, yt - 0.06])
      kit.box(iron, x0 - 0.07, x1 + 0.07, y - 0.018, y + 0.018, z - 0.016, z + 0.016);
    for (let k = 0; k < n; k++) {
      const x = x0 - 0.05 + ((x1 - x0 + 0.1) * (k + 0.5)) / n;
      kit.add(iron, new THREE.TorusGeometry(0.04, 0.006, 4, 10), [x, yt - 0.14, z]);
    }
  };

  const windowAssembly = (o: Opening) => {
    const isDoor = o.kind === "door";
    const behind = chance(isDoor ? 0.32 : 0.36) ? lit : interior;
    kit.plane(behind, [(o.x0 + o.x1) / 2, (o.yb + o.yt) / 2, zb + 0.012], o.x1 - o.x0, o.yt - o.yb);
    glazedLeaves(o, isDoor);
    curtains(o, o.yb + (o.yt - o.yb) * 0.77);
  };

  /* ---- ground floor specials ---- */

  const portal = (o: Opening) => {
    const { x0, x1, yt } = o;
    const cx = (x0 + x1) / 2;
    const zD = zf - 0.24;
    const yDoor = yt - 0.7;
    // threshold steps
    kit.box(granite, x0 - 0.2, x1 + 0.2, 0, 0.14, zf - 0.28, zf + 0.4);
    kit.box(granite, x0 - 0.1, x1 + 0.1, 0.14, 0.2, zf - 0.28, zf + 0.05);
    // leaves with raised panels
    for (const [a, b] of [
      [x0, cx - 0.008],
      [cx + 0.008, x1],
    ]) {
      kit.box(doorWood, a, b, 0.2, yDoor, zD - 0.07, zD);
      const rows = 3;
      const ph = (yDoor - 0.45) / rows;
      for (let r = 0; r < rows; r++) {
        const y = 0.35 + r * ph;
        kit.box(doorWood, a + 0.1, b - 0.1, y + 0.05, y + ph - 0.05, zD, zD + 0.03);
        kit.box(doorWood, a + 0.16, b - 0.16, y + 0.11, y + ph - 0.11, zD + 0.03, zD + 0.045);
      }
      const kx = a < cx ? b - 0.18 : a + 0.18;
      kit.add(brass, new THREE.TorusGeometry(0.065, 0.012, 6, 14), [kx, 1.45, zD + 0.06]);
      kit.boxC(brass, [kx, 1.53, zD + 0.04], [0.05, 0.05, 0.04]);
    }
    kit.box(doorWood, x0, x1, yDoor, yDoor + 0.12, zD - 0.08, zD + 0.02);
    // fanlight
    kit.plane(glass, [cx, (yDoor + 0.12 + yt) / 2, zD - 0.03], x1 - x0, yt - yDoor - 0.12);
    kit.plane(interior, [cx, (yDoor + 0.12 + yt) / 2, zD - 0.12], x1 - x0, yt - yDoor - 0.12);
    const r = Math.min((x1 - x0) / 2 - 0.05, yt - yDoor - 0.15);
    kit.add(iron, new THREE.TorusGeometry(r, 0.012, 4, 20, Math.PI), [cx, yDoor + 0.12, zD - 0.01]);
    for (let k = 1; k < 6; k++) {
      const a = (Math.PI * k) / 6;
      kit.boxC(
        iron,
        [cx + (Math.cos(a) * r) / 2, yDoor + 0.12 + (Math.sin(a) * r) / 2, zD - 0.01],
        [r, 0.018, 0.018],
        [0, 0, a],
      );
    }
    // stone surround, keystone and cornice on consoles
    kit.box(trim, x0 - 0.38, x0, 0.2, yt, zf, zf + 0.12);
    kit.box(trim, x1, x1 + 0.38, 0.2, yt, zf, zf + 0.12);
    for (let y = 0.45; y < yt - 0.2; y += 0.5) {
      kit.box(trim, x0 - 0.42, x0 - 0.02, y, y + 0.32, zf, zf + 0.15);
      kit.box(trim, x1 + 0.02, x1 + 0.42, y, y + 0.32, zf, zf + 0.15);
    }
    kit.box(trim, x0 - 0.38, x1 + 0.38, yt, yt + 0.42, zf, zf + 0.12);
    kit.box(trim, cx - 0.2, cx + 0.2, yt - 0.22, yt + 0.55, zf, zf + 0.2);
    kit.box(trim, x0 - 0.6, x1 + 0.6, yt + 0.55, yt + 0.68, zf, zf + 0.34);
    kit.box(trim, x0 - 0.52, x1 + 0.52, yt + 0.68, yt + 0.74, zf, zf + 0.3);
    for (const x of [x0 - 0.45, x1 + 0.45]) {
      kit.box(trim, x - 0.09, x + 0.09, yt + 0.12, yt + 0.55, zf, zf + 0.3);
      kit.box(trim, x - 0.07, x + 0.07, yt - 0.08, yt + 0.12, zf, zf + 0.16);
    }
    // number plaque
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.2),
      new THREE.MeshStandardMaterial({
        map: plaqueTexture(1 + (p.seed % 87)),
        roughness: 0.25,
        metalness: 0.1,
      }),
    );
    plaque.position.set(x1 + 0.7, 2.35, zf + 0.012);
    extras.add(plaque);
    // wall lantern over the portal
    const ly = yt + 1.25;
    kit.box(iron, cx - 0.03, cx + 0.03, ly - 0.05, ly + 0.05, zf, zf + 0.45);
    kit.boxC(iron, [cx, ly + 0.02, zf + 0.25], [0.02, 0.02, 0.4], [0.5, 0, 0]);
    kit.cyl(iron, cx, ly - 0.42, zf + 0.45, 0.13, 0.09, 0.05, 8);
    kit.cyl(lampGlass, cx, ly - 0.37, zf + 0.45, 0.12, 0.09, 0.26, 8);
    kit.cyl(iron, cx, ly - 0.11, zf + 0.45, 0.02, 0.15, 0.12, 8);
  };

  const shop = (o: Opening) => {
    const { x0, x1, yt } = o;
    const shopColor = pick(["#2f4a3a", "#5a2a22", "#24364d", "#4a3826", "#1f2b25", "#6b2232"]);
    const wood = pbr("painted_wood", shopColor, { normalScale: 0.35 });
    const zS = zf + 0.16;
    // pilasters with capitals and bases
    for (const [a, b] of [
      [x0 - 0.3, x0 + 0.1],
      [x1 - 0.1, x1 + 0.3],
    ]) {
      kit.box(wood, a, b, 0, yt + 0.95, zf, zS);
      kit.box(wood, a - 0.04, b + 0.04, 0, 0.35, zf, zS + 0.04);
      kit.box(wood, a - 0.05, b + 0.05, yt - 0.15, yt, zf, zS + 0.05);
      kit.box(wood, a + 0.08, b - 0.08, 0.5, yt - 0.3, zS, zS + 0.025);
    }
    // fascia with sign, cornice and dentils
    kit.box(wood, x0 - 0.3, x1 + 0.3, yt, yt + 0.95, zf, zS);
    kit.box(wood, x0 - 0.42, x1 + 0.42, yt + 0.95, yt + 1.08, zf, zS + 0.16);
    kit.box(wood, x0 - 0.36, x1 + 0.36, yt + 1.08, yt + 1.13, zf, zS + 0.1);
    for (let x = x0 - 0.3; x < x1 + 0.3; x += 0.16)
      kit.box(wood, x, x + 0.07, yt + 0.88, yt + 0.95, zS, zS + 0.06);
    if (p.shopSign) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(x1 - x0 + 0.3, 0.66),
        new THREE.MeshStandardMaterial({
          map: signTexture(p.shopSign, shopColor),
          roughness: 0.35,
          metalness: 0.15,
        }),
      );
      sign.position.set((x0 + x1) / 2, yt + 0.46, zS + 0.004);
      sign.receiveShadow = true;
      extras.add(sign);
    }
    // door in the middle, display windows either side
    const cx = (x0 + x1) / 2 + (chance(0.5) ? 0 : (x1 - x0) * 0.25 * (chance(0.5) ? -1 : 1));
    const dw = 1.2;
    const segments: Array<[number, number]> = [
      [x0 + 0.1, cx - dw / 2],
      [cx + dw / 2, x1 - 0.1],
    ];
    const zg = zf + 0.05;
    for (const [a, b] of segments) {
      if (b - a < 0.3) continue;
      // stall riser with raised panels
      kit.box(wood, a, b, 0, 0.66, zf - 0.04, zS - 0.03);
      const cells = Math.max(1, Math.round((b - a) / 1.1));
      for (let k = 0; k < cells; k++) {
        const ca = a + ((b - a) * k) / cells + 0.1;
        const cb = a + ((b - a) * (k + 1)) / cells - 0.1;
        kit.box(wood, ca, cb, 0.12, 0.54, zS - 0.03, zS - 0.01);
        kit.box(wood, ca + 0.07, cb - 0.07, 0.19, 0.47, zS - 0.01, zS + 0.005);
      }
      kit.box(wood, a - 0.02, b + 0.02, 0.66, 0.74, zf - 0.08, zS + 0.03);
      // glass, glazing bars and transom lights
      const tr = yt - 0.55;
      kit.plane(glass, [(a + b) / 2, (0.74 + yt) / 2, zg], b - a, yt - 0.74);
      kit.box(wood, a, b, tr - 0.04, tr + 0.04, zg - 0.03, zg + 0.07);
      kit.box(wood, a, b, yt - 0.08, yt, zg - 0.03, zS);
      const bars = Math.max(1, Math.round((b - a) / 0.95));
      for (let k = 1; k < bars; k++) {
        const x = a + ((b - a) * k) / bars;
        kit.box(wood, x - 0.035, x + 0.035, 0.74, yt, zg - 0.02, zg + 0.06);
      }
      for (let x = a + 0.3; x < b - 0.1; x += 0.3)
        kit.box(wood, x - 0.012, x + 0.012, tr, yt - 0.08, zg, zg + 0.03);
      // shop interior: shelves with goods, a counter
      const zi = zf - cavity + 0.05;
      const shelfWood = pbr("wood", "#7a5532");
      for (let s = 0; s < 4; s++) {
        const y = 0.6 + s * 0.55;
        kit.box(shelfWood, a, b, y, y + 0.04, zi, zi + 0.4);
        for (let x = a + 0.05; x < b - 0.12; x += 0.09 + rand() * 0.1) {
          const goods = plain(
            pick(["#c9b27a", "#8a3b2c", "#3b5a7a", "#d8d0bc", "#6a7a3a", "#b88a3a", "#4a3a2a"]),
            0.6,
          );
          if (chance(0.5))
            kit.cyl(goods, x + 0.04, y + 0.04, zi + 0.2, 0.04, 0.04, 0.12 + rand() * 0.16, 8);
          else
            kit.box(goods, x, x + 0.08, y + 0.04, y + 0.12 + rand() * 0.18, zi + 0.08, zi + 0.32);
        }
      }
      kit.box(shelfWood, a + 0.2, b - 0.2, 0, 0.95, zf - cavity + 1.2, zf - cavity + 1.75);
      kit.box(
        pbr("stone", "#e6dccb", { normalScale: 0.3 }),
        a + 0.15,
        b - 0.15,
        0.95,
        1.0,
        zf - cavity + 1.15,
        zf - cavity + 1.8,
      );
    }
    // door: glazed upper half, panelled lower, transom
    const da = cx - dw / 2;
    const db = cx + dw / 2;
    kit.box(wood, da - 0.08, da, 0, yt, zf - 0.1, zS);
    kit.box(wood, db, db + 0.08, 0, yt, zf - 0.1, zS);
    kit.box(wood, da, db, yt - 0.62, yt - 0.52, zf - 0.12, zS - 0.02);
    kit.plane(glass, [cx, yt - 0.27, zf - 0.08], dw, 0.5);
    const zd = zf - 0.12;
    for (const [a, b] of [
      [da, cx - 0.01],
      [cx + 0.01, db],
    ]) {
      kit.box(wood, a, b, 0.02, 0.9, zd - 0.05, zd);
      kit.box(wood, a + 0.08, b - 0.08, 0.12, 0.8, zd, zd + 0.02);
      kit.box(wood, a, a + 0.08, 0.9, yt - 0.62, zd - 0.05, zd);
      kit.box(wood, b - 0.08, b, 0.9, yt - 0.62, zd - 0.05, zd);
      kit.box(wood, a, b, yt - 0.7, yt - 0.62, zd - 0.05, zd);
      kit.plane(glass, [(a + b) / 2, (0.9 + yt - 0.7) / 2, zd - 0.025], b - a - 0.16, yt - 1.6);
      kit.boxC(brass, [a < cx ? b - 0.1 : a + 0.1, 1.05, zd + 0.03], [0.03, 0.22, 0.03]);
    }
    kit.box(granite, da - 0.15, db + 0.15, 0, 0.12, zf - 0.15, zf + 0.35);
    // striped awning on iron arms, with scalloped valance
    if (chance(0.75)) {
      const aw = x1 - x0 + 0.2;
      const len = 1.6;
      const ang = 0.42;
      const yTop = yt - 0.02;
      awningMesh(aw, len, ang, (x0 + x1) / 2, yTop, zS, true);
      kit.add(
        zinc,
        new THREE.CylinderGeometry(0.05, 0.05, aw, 10),
        [(x0 + x1) / 2, yTop + 0.02, zS + 0.05],
        [0, 0, Math.PI / 2],
      );
      for (const x of [x0 + 0.1, x1 - 0.1]) {
        const armLen = len;
        kit.boxC(
          iron,
          [x, yTop - (armLen / 2) * Math.sin(ang), zS + (armLen / 2) * Math.cos(ang)],
          [0.025, 0.025, armLen],
          [ang, 0, 0],
        );
      }
    }
  };

  const factoryWindow = (o: Opening) => {
    const { x0, x1, yb, yt } = o;
    const z = zf - 0.12;
    kit.plane(
      chance(0.3) ? lit : interior,
      [(x0 + x1) / 2, (yb + yt) / 2, zb + 0.01],
      x1 - x0,
      yt - yb,
    );
    kit.plane(glass, [(x0 + x1) / 2, (yb + yt) / 2, z], x1 - x0, yt - yb);
    const steel = plain("#2c3135", 0.55, 0.6);
    for (let x = x0; x <= x1 + 1e-3; x += (x1 - x0) / Math.round((x1 - x0) / 0.36))
      kit.box(steel, x - 0.018, x + 0.018, yb, yt, z - 0.02, z + 0.02);
    for (let y = yb; y <= yt + 1e-3; y += (yt - yb) / Math.round((yt - yb) / 0.42))
      kit.box(steel, x0, x1, y - 0.018, y + 0.018, z - 0.02, z + 0.02);
    // pivoting vent pane
    const vy = yb + (yt - yb) * 0.55;
    kit.boxC(steel, [(x0 + x1) / 2, vy, z + 0.08], [(x1 - x0) * 0.5, 0.4, 0.03], [0.45, 0, 0]);
    // soldier-course arch header and concrete sill
    kit.box(trim, x0 - 0.12, x1 + 0.12, yt, yt + 0.3, zf, zf + 0.05);
    for (let x = x0 - 0.12; x < x1 + 0.12; x += 0.12)
      kit.box(brick, x, x + 0.1, yt + 0.02, yt + 0.28, zf + 0.05, zf + 0.07);
    kit.box(pbr("concrete", "#a9a49a"), x0 - 0.1, x1 + 0.1, yb - 0.09, yb, zf - 0.1, zf + 0.12);
  };

  const gate = (o: Opening) => {
    const { x0, x1, yt } = o;
    const z = zf - 0.15;
    kit.box(doorWood, x0, x1, 0.02, yt, z - 0.08, z);
    for (let x = x0 + 0.2; x < x1; x += 0.2)
      kit.box(doorWood, x - 0.004, x + 0.004, 0.02, yt, z, z + 0.006);
    const w = x1 - x0;
    for (const [a, b] of [
      [x0, x0 + w / 2],
      [x0 + w / 2, x1],
    ]) {
      kit.box(doorWood, a + 0.05, b - 0.05, 0.2, 0.38, z, z + 0.05);
      kit.box(doorWood, a + 0.05, b - 0.05, yt - 0.38, yt - 0.2, z, z + 0.05);
      kit.box(doorWood, a + 0.05, b - 0.05, yt / 2 - 0.09, yt / 2 + 0.09, z, z + 0.05);
      const dl = Math.hypot(b - a - 0.2, yt / 2 - 0.4);
      const ang = Math.atan2(yt / 2 - 0.4, b - a - 0.2);
      kit.boxC(doorWood, [(a + b) / 2, yt * 0.25 + 0.05, z + 0.025], [dl, 0.15, 0.05], [0, 0, ang]);
      kit.boxC(
        doorWood,
        [(a + b) / 2, yt * 0.75 - 0.05, z + 0.025],
        [dl, 0.15, 0.05],
        [0, 0, -ang],
      );
    }
    kit.box(iron, x0 - 0.1, x1 + 0.1, yt + 0.05, yt + 0.12, zf, zf + 0.12);
    kit.box(trim, x0 - 0.3, x1 + 0.3, yt, yt + 0.45, zf, zf + 0.06);
  };

  /* ---- assemble openings ---- */
  for (const list of floors) {
    for (const o of list) {
      const f = o.floor;
      switch (o.kind) {
        case "window":
        case "door": {
          windowAssembly(o);
          surround(o, isMadrid, o.kind === "window");
          if (isMadrid)
            pediment(
              o,
              f === 1 ? "triangle" : f === 2 ? "segment" : f === N - 1 ? "keystone" : "flat",
            );
          else if (isClassical)
            pediment(
              o,
              f === 1
                ? Math.round((o.x0 + W / 2) / bw) % 2 === 0
                  ? "triangle"
                  : "segment"
                : f === 2
                  ? "flat"
                  : "keystone",
            );
          else if (isModest) pediment(o, "keystone");
          if (isMadrid || isModest) {
            const r = rand();
            if (r < 0.42) slatBlind(o);
            else if (r < 0.62 && (isModest || o.kind === "window")) openShutters(o);
          }
          if (o.kind === "door" && !(isClassical && f === 1))
            balcony(o.x0 - 0.38, o.x1 + 0.38, f, isMadrid ? 0.52 : 0.6);
          if (o.kind === "door" && isMadrid && f < N - 1 && chance(0.18)) balconyAwning(o);
          break;
        }
        case "grilled":
          windowAssembly(o);
          surround(o, false, true);
          grille(o);
          break;
        case "portal":
          portal(o);
          break;
        case "shop":
          shop(o);
          break;
        case "factory":
          factoryWindow(o);
          break;
        case "gate":
          gate(o);
          break;
        case "slit": {
          kit.plane(
            interior,
            [(o.x0 + o.x1) / 2, (o.yb + o.yt) / 2, zb + 0.01],
            o.x1 - o.x0,
            o.yt - o.yb,
          );
          // splayed concrete lips
          kit.box(trim, o.x0 - 0.25, o.x1 + 0.25, o.yt, o.yt + 0.18, zf, zf + 0.22);
          kit.box(trim, o.x0 - 0.25, o.x1 + 0.25, o.yb - 0.18, o.yb, zf, zf + 0.22);
          break;
        }
        case "steel": {
          const steel = plain("#3b3f3a", 0.6, 0.7);
          kit.box(steel, o.x0, o.x1, 0, o.yt, zf - 0.2, zf - 0.12);
          for (let y = 0.3; y < o.yt; y += 0.45)
            kit.box(steel, o.x0 + 0.04, o.x1 - 0.04, y, y + 0.05, zf - 0.12, zf - 0.1);
          for (let y = 0.2; y < o.yt; y += 0.25)
            for (const x of [o.x0 + 0.05, o.x1 - 0.05])
              kit.add(steel, new THREE.SphereGeometry(0.015, 6, 4), [x, y, zf - 0.11]);
          kit.box(trim, o.x0 - 0.3, o.x1 + 0.3, o.yt, o.yt + 0.35, zf, zf + 0.15);
          break;
        }
      }
    }
  }
  // classical: continuous balcony on the piano nobile
  if (isClassical && N > 1 && p.balconies) balcony(-W / 2 + 0.5, W / 2 - 0.5, 1, 0.75);

  /* ---- plinth, string courses, quoins, pilasters ---- */
  if (!isBunker) {
    const gf = floors[0];
    let cursor = -W / 2;
    for (const o of [...gf].sort((a, b) => a.x0 - b.x0)) {
      if (o.kind !== "shop")
        kit.box(granite, cursor, o.x0 - (o.kind === "portal" ? 0.42 : 0), 0, 0.62, zf, zf + 0.07);
      if (o.kind === "grilled" || o.kind === "factory")
        kit.box(granite, o.x0, o.x1, 0, 0.62, zf, zf + 0.07);
      cursor = o.x1 + (o.kind === "portal" ? 0.42 : o.kind === "shop" ? 0.3 : 0);
    }
    kit.box(granite, cursor, W / 2, 0, 0.62, zf, zf + 0.07);
    kit.box(granite, -W / 2 - 0.02, W / 2 + 0.02, 0.62, 0.7, zf, zf + 0.1);
  }
  if (noble || isModest) {
    // impost between ground floor and the rest
    kit.box(trim, -W / 2, W / 2, FH - 0.22, FH + 0.12, zf, zf + 0.15);
    kit.box(trim, -W / 2, W / 2, FH + 0.12, FH + 0.18, zf, zf + 0.09);
    for (let f = 2; f < N; f++) {
      const y = f * FH;
      kit.box(trim, -W / 2, W / 2, y - 0.08, y + 0.1, zf, zf + 0.07);
      kit.box(trim, -W / 2, W / 2, y + 0.1, y + 0.14, zf, zf + 0.04);
    }
  }
  if (isInd) {
    // brick pilasters between bays and a corbel table under the parapet
    for (let i = 0; i <= nb; i++) {
      const x = clamp(-W / 2 + i * bw, -W / 2 + 0.3, W / 2 - 0.3);
      kit.box(wall, x - 0.3, x + 0.3, 0, H + 1.2, zf, zf + 0.22);
      kit.box(trim, x - 0.34, x + 0.34, H + 1.2, H + 1.35, zf - 0.05, zf + 0.27);
    }
    for (let x = -W / 2; x < W / 2; x += 0.24)
      kit.box(brick, x, x + 0.2, H - 0.25, H - 0.1, zf, zf + 0.12);
    kit.box(trim, -W / 2, W / 2, FH - 0.1, FH + 0.1, zf, zf + 0.06);
  }
  if (isMadrid) {
    const qTop = H - 0.1;
    let k = 0;
    for (let y = FH + 0.2; y < qTop - 0.4; y += 0.5, k++) {
      const long = k % 2 === 0 ? 0.62 : 0.38;
      for (const s of [-1, 1]) {
        const edge = (s * W) / 2;
        kit.box(
          trim,
          Math.min(edge, edge - s * long),
          Math.max(edge, edge - s * long),
          y + 0.03,
          y + 0.47,
          zf,
          zf + 0.035,
        );
      }
    }
  }
  if (isClassical) {
    for (let i = 0; i <= nb; i++) {
      const x = clamp(-W / 2 + i * bw, -W / 2 + 0.25, W / 2 - 0.25);
      kit.box(trim, x - 0.24, x + 0.24, FH + 0.18, H - 0.45, zf, zf + 0.1);
      for (let y = FH + 0.6; y < H - 0.7; y += 0.45)
        kit.box(trim, x - 0.17, x + 0.17, y, y + 0.32, zf + 0.1, zf + 0.115);
      kit.box(trim, x - 0.3, x + 0.3, FH + 0.18, FH + 0.45, zf, zf + 0.14);
      kit.box(trim, x - 0.32, x + 0.32, H - 0.45, H - 0.3, zf, zf + 0.16);
      kit.box(trim, x - 0.26, x + 0.26, H - 0.62, H - 0.45, zf, zf + 0.13);
    }
  }

  /* ---- cornice ---- */
  let Hc = H;
  if (noble) {
    kit.box(trim, -W / 2, W / 2, H - 0.3, H - 0.12, zf, zf + 0.06);
    kit.box(trim, -W / 2, W / 2, H - 0.12, H, zf, zf + 0.1);
    for (let x = -W / 2 + 0.08; x < W / 2 - 0.08; x += 0.17)
      kit.box(trim, x, x + 0.08, H, H + 0.1, zf, zf + 0.16);
    for (let x = -W / 2 + 0.3; x < W / 2 - 0.2; x += 0.62) {
      kit.box(trim, x - 0.08, x + 0.08, H + 0.1, H + 0.27, zf, zf + 0.48);
      kit.box(trim, x - 0.07, x + 0.07, H + 0.02, H + 0.1, zf + 0.16, zf + 0.3);
    }
    kit.box(trim, -W / 2 - 0.2, W / 2 + 0.2, H + 0.27, H + 0.45, -D / 2 - 0.2, zf + 0.62);
    kit.box(trim, -W / 2 - 0.15, W / 2 + 0.15, H + 0.45, H + 0.53, -D / 2 - 0.15, zf + 0.55);
    Hc = H + 0.53;
    // half-round gutter
    kit.add(
      zinc,
      new THREE.CylinderGeometry(0.075, 0.075, W + 0.3, 10, 1, false, 0, Math.PI),
      [0, Hc + 0.02, zf + 0.45],
      [0, 0, Math.PI / 2],
    );
  } else if (isModest) {
    // timber eave with rafter tails
    for (let x = -W / 2; x <= W / 2; x += 0.5)
      kit.box(doorWood, x - 0.05, x + 0.05, H - 0.05, H + 0.1, zf - 0.2, zf + 0.5);
    kit.box(trim, -W / 2, W / 2, H - 0.25, H - 0.05, zf, zf + 0.06);
  } else if (isInd) {
    kit.box(wall, -W / 2, W / 2, H, H + 1.2, zf - 0.35, zf);
    kit.box(wall, -W / 2, W / 2, H, H + 1.2, -D / 2, -D / 2 + 0.35);
    kit.box(wall, -W / 2, -W / 2 + 0.35, H, H + 1.2, -D / 2, zf);
    kit.box(wall, W / 2 - 0.35, W / 2, H, H + 1.2, -D / 2, zf);
    kit.box(trim, -W / 2 - 0.05, W / 2 + 0.05, H + 1.2, H + 1.32, -D / 2 - 0.05, zf + 0.06);
  }

  /* ---- roof ---- */
  if (isMadrid) {
    // slate mansard with zinc dormers and a low upper hip
    const mh = 2.4;
    kit.add(roofTiles, frustum(W - 0.1, D - 0.1, W - 1.9, D - 1.9, mh), [0, Hc, 0]);
    kit.add(zinc, frustum(W - 1.9, D - 1.9, W - 3.6, D - 3.6, 0.75), [0, Hc + mh, 0]);
    kit.box(
      zinc,
      -W / 2 + 0.92,
      W / 2 - 0.92,
      Hc + mh - 0.03,
      Hc + mh + 0.06,
      zf - 0.98,
      zf - 0.88,
    );
    for (let i = 0; i < nb; i++) {
      if (nb > 3 && i % 2 === 1) continue;
      const x = bayX(i);
      const dwW = 1.25;
      const zFront = zf - 0.35;
      const y0 = Hc + 0.15;
      const y1 = y0 + 1.5;
      kit.box(zinc, x - dwW / 2, x + dwW / 2, y0, y1, zFront - 1.4, zFront);
      const o: Opening = {
        x0: x - 0.4,
        x1: x + 0.4,
        yb: y0 + 0.25,
        yt: y1 - 0.18,
        kind: "window",
        floor: N,
      };
      kit.plane(interior, [x, (o.yb + o.yt) / 2, zFront + 0.005], 0.8, o.yt - o.yb);
      kit.plane(glass, [x, (o.yb + o.yt) / 2, zFront + 0.05], 0.8, o.yt - o.yb);
      kit.box(frame, o.x0, o.x1, o.yb, o.yb + 0.06, zFront, zFront + 0.08);
      kit.box(frame, o.x0, o.x1, o.yt - 0.06, o.yt, zFront, zFront + 0.08);
      kit.box(frame, o.x0, o.x0 + 0.06, o.yb, o.yt, zFront, zFront + 0.08);
      kit.box(frame, o.x1 - 0.06, o.x1, o.yb, o.yt, zFront, zFront + 0.08);
      kit.box(frame, x - 0.03, x + 0.03, o.yb, o.yt, zFront, zFront + 0.08);
      kit.box(trim, x - dwW / 2 - 0.06, x + dwW / 2 + 0.06, y0, y0 + 0.12, zFront, zFront + 0.12);
      kit.box(zinc, x - dwW / 2 - 0.04, x - dwW / 2 + 0.12, y0, y1, zFront, zFront + 0.1);
      kit.box(zinc, x + dwW / 2 - 0.12, x + dwW / 2 + 0.04, y0, y1, zFront, zFront + 0.1);
      const s = new THREE.Shape();
      s.moveTo(-dwW / 2 - 0.15, 0);
      s.lineTo(dwW / 2 + 0.15, 0);
      s.lineTo(0, 0.55);
      s.closePath();
      kit.add(zinc, new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }), [
        x,
        y1,
        zFront - 1.45,
      ]);
      kit.cyl(zinc, x, y1 + 0.5, zFront + 0.12, 0.035, 0.05, 0.25, 8);
    }
  } else if (isClassical) {
    // balustraded parapet with pedestals and urns over a flat roof
    kit.box(zinc, -W / 2, W / 2, Hc, Hc + 0.08, -D / 2, zf);
    kit.box(trim, -W / 2, W / 2, Hc, Hc + 0.22, zf - 0.4, zf);
    kit.box(trim, -W / 2, W / 2, Hc + 0.74, Hc + 0.9, zf - 0.45, zf + 0.03);
    for (let i = 0; i <= nb; i++) {
      const x = clamp(-W / 2 + i * bw, -W / 2 + 0.25, W / 2 - 0.25);
      kit.box(trim, x - 0.24, x + 0.24, Hc, Hc + 0.98, zf - 0.45, zf + 0.03);
      kit.box(trim, x - 0.28, x + 0.28, Hc + 0.98, Hc + 1.06, zf - 0.49, zf + 0.07);
      if (i === 0 || i === nb || i === Math.floor(nb / 2))
        kit.add(trim, URN.clone(), [x, Hc + 1.06, zf - 0.21]);
      if (i < nb) {
        const xa = x + 0.3;
        const xb = clamp(-W / 2 + (i + 1) * bw, -W / 2 + 0.25, W / 2 - 0.25) - 0.3;
        const n = Math.max(1, Math.round((xb - xa) / 0.24));
        for (let k = 0; k <= n; k++)
          kit.add(trim, BALUSTER.clone(), [xa + ((xb - xa) * k) / n, Hc + 0.22, zf - 0.21]);
      }
    }
    // central attic with inscription
    const attic = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(W * 0.4, 6), 0.55),
      new THREE.MeshStandardMaterial({
        map: signTexture(p.shopSign || "MCMXIX", "#bdb3a0"),
        roughness: 0.8,
      }),
    );
    kit.box(
      trim,
      -Math.min(W * 0.22, 3.4),
      Math.min(W * 0.22, 3.4),
      Hc + 0.9,
      Hc + 1.9,
      zf - 0.5,
      zf + 0.02,
    );
    kit.box(
      trim,
      -Math.min(W * 0.24, 3.6),
      Math.min(W * 0.24, 3.6),
      Hc + 1.9,
      Hc + 2.05,
      zf - 0.55,
      zf + 0.1,
    );
    attic.position.set(0, Hc + 1.4, zf + 0.025);
    extras.add(attic);
    kit.box(zinc, -W / 4, W / 4, Hc, Hc + 1.6, -D / 2 + 1, -D / 2 + 4);
  } else if (isModest || isInd) {
    const rise = isInd ? D * 0.18 : D * 0.3;
    const over = isInd ? 0.1 : 0.45;
    const base = isInd ? H + 0.5 : H + 0.05;
    const half = D / 2 + over;
    const slope = Math.atan2(rise, half);
    const len = Math.hypot(half, rise);
    for (const s of [-1, 1]) {
      kit.boxC(
        roofTiles,
        [0, base + rise / 2, (s * half) / 2],
        [W + (isInd ? 0 : 0.5), 0.12, len],
        [s * slope, 0, 0],
      );
    }
    const gable = new THREE.Shape();
    gable.moveTo(-D / 2, 0);
    gable.lineTo(D / 2, 0);
    gable.lineTo(0, rise * (D / 2 / half));
    gable.closePath();
    kit.add(
      wall,
      new THREE.ExtrudeGeometry(gable, { depth: W - 0.02, bevelEnabled: false }),
      [-W / 2 + 0.01, base, 0],
      [0, Math.PI / 2, 0],
    );
    kit.add(
      roofTiles,
      new THREE.CylinderGeometry(0.12, 0.12, W + (isInd ? 0 : 0.5), 10),
      [0, base + rise + 0.04, 0],
      [0, 0, Math.PI / 2],
    );
    if (isInd) {
      // ridge monitor with louvres
      kit.box(zinc, -W / 2 + 1.5, W / 2 - 1.5, base + rise - 0.1, base + rise + 1.0, -0.9, 0.9);
      for (let x = -W / 2 + 1.7; x < W / 2 - 1.6; x += 0.25)
        kit.boxC(zinc, [x, base + rise + 0.45, 0.92], [0.05, 0.8, 0.05]);
      kit.boxC(roofTiles, [0, base + rise + 1.05, 0], [W - 2.6, 0.1, 2.3]);
      // tall works chimney with bands
      const cx = W / 2 - 2;
      const cz = -D / 2 + 2;
      kit.cyl(brick, cx, 0, cz, 0.55, 0.85, H + 14, 16);
      for (let y = H + 3; y < H + 14; y += 3)
        kit.cyl(trim, cx, y, cz, 0.68 - (y / (H + 14)) * 0.2, 0.7 - (y / (H + 14)) * 0.2, 0.25, 16);
      kit.cyl(iron, cx, H + 13.7, cz, 0.62, 0.62, 0.3, 16);
      // painted wall lettering
      if (p.shopSign) {
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(W * 0.7, 14), 1.1),
          new THREE.MeshStandardMaterial({
            map: signTexture(p.shopSign, "#2a2622"),
            roughness: 0.9,
          }),
        );
        sign.position.set(0, H + 0.6, zf + 0.004);
        extras.add(sign);
      }
    }
  } else if (isBunker) {
    kit.add(trim, frustum(W + 0.3, D + 0.3, W - 0.5, D - 0.5, 0.55), [0, H, 0]);
    // earth berm and sandbag rows
    kit.add(pbr("dirt", "#6d5a40"), frustum(W + 3, D + 3, W + 0.1, D + 0.1, H * 0.45), [0, 0, 0]);
    const sand = pbr("concrete", "#b7a27a", { normalScale: 2 });
    for (let x = -W / 2; x < W / 2 - 0.3; x += 0.62) {
      kit.add(
        sand,
        new THREE.CapsuleGeometry(0.16, 0.32, 3, 6),
        [x + 0.3, H + 0.7, zf - 0.6],
        [0, 0, Math.PI / 2],
        [1, 0.7, 1],
      );
    }
  }

  /* ---- chimneys ---- */
  if (isMadrid || isClassical || isModest) {
    const count = isModest ? 1 : 2 + Math.floor(rand() * 2);
    const roofY = isMadrid ? Hc + 2.4 : isClassical ? Hc : H + D * 0.3;
    for (let k = 0; k < count; k++) {
      const x = -W / 2 + 1.2 + rand() * (W - 2.4);
      const z = isModest ? -D * 0.1 : -D / 2 + 1.5 + rand() * (D / 2 - 1.5);
      const top = roofY + 1.2 + rand() * 0.6;
      kit.box(brick, x - 0.35, x + 0.35, isMadrid ? Hc : roofY - 1, top, z - 0.28, z + 0.28);
      kit.box(trim, x - 0.42, x + 0.42, top, top + 0.1, z - 0.35, z + 0.35);
      kit.box(brick, x - 0.38, x + 0.38, top - 0.35, top - 0.25, z - 0.31, z + 0.31);
      for (const dx of [-0.16, 0.16])
        kit.cyl(terracotta, x + dx, top + 0.1, z, 0.08, 0.1, 0.35, 10);
    }
  }

  /* ---- drainpipes ---- */
  if (!isBunker) {
    const xs =
      W > 9 ? [-W / 2 + 0.16, W / 2 - 0.16] : [rand() < 0.5 ? -W / 2 + 0.16 : W / 2 - 0.16];
    for (const x of xs) {
      const z = zf + 0.1;
      kit.cyl(zinc, x, 0.25, z, 0.055, 0.055, H - 0.3, 10);
      kit.box(zinc, x - 0.13, x + 0.13, H - 0.25, H + 0.05, z - 0.08, z + 0.13);
      kit.box(zinc, x - 0.06, x + 0.06, 0.05, 0.3, z - 0.02, z + 0.22);
      for (let y = 1.2; y < H - 0.5; y += 1.7) {
        kit.box(iron, x - 0.075, x + 0.075, y, y + 0.04, zf, z + 0.07);
        kit.cyl(zinc, x, y - 0.06, z, 0.065, 0.065, 0.06, 10);
      }
    }
  }

  const group = kit.build();
  group.add(extras);
  return group;
}

/** Overall height of a detailed building including roof (for framing and labels). */
export function detailedBuildingHeight(p: BuildingParams): number {
  const H = p.floors * p.floorHeight;
  switch (p.style) {
    case "madrid_1919":
      return H + 0.53 + 3.15;
    case "classical":
      return H + 0.53 + 2.05;
    case "modest":
      return H + p.depth * 0.3;
    case "industrial":
      return H + 1.3;
    default:
      return H + 0.55;
  }
}
