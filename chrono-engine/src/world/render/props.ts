/**
 * Procedural 3D geometry for every built-in object asset. Pure three.js
 * primitives: light, fast, and good enough for cinematic blocking. A real
 * glTF model can always replace one via `importModel`.
 */
import * as THREE from "three";
import { labelTexture, mapTexture, surfaceTexture } from "./textures";
import { Kit } from "./kit";
import { pbr } from "./materials";
import { seededRandom } from "../generators";

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

let leafTex: THREE.Texture | null = null;
/** A cluster of small acacia leaves painted on a transparent card. */
function leafClusterTexture(): THREE.Texture {
  if (leafTex) return leafTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rand = seededRandom(404);
  for (let i = 0; i < 260; i++) {
    const x = 128 + (rand() - 0.5) * 220 * Math.sqrt(rand());
    const y = 128 + (rand() - 0.5) * 220 * Math.sqrt(rand());
    const l = 0.28 + rand() * 0.22;
    g.fillStyle = `hsl(${88 + rand() * 30}, ${38 + rand() * 20}%, ${l * 100}%)`;
    g.beginPath();
    g.ellipse(x, y, 7 + rand() * 4, 3 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  leafTex = new THREE.CanvasTexture(c);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  return leafTex;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();

export function mat(
  color: string,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    map?: THREE.Texture;
  } = {},
): THREE.MeshStandardMaterial {
  const key = JSON.stringify([
    color,
    opts.roughness,
    opts.metalness,
    opts.emissive,
    opts.emissiveIntensity,
    opts.map?.uuid,
  ]);
  const hit = mats.get(key);
  if (hit) return hit.clone();
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    map: opts.map ?? null,
  });
  mats.set(key, m);
  return m.clone();
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  seg = 12,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function wheel(r: number, x: number, y: number, z: number, m: THREE.Material): THREE.Mesh {
  const w = cyl(r, r, 0.12, m, x, y, z, 16);
  w.rotation.z = Math.PI / 2;
  return w;
}

const IRON = "#1f2326";
const WOOD = "#6b4a2f";
const DARK_WOOD = "#4a3220";

export interface PropResult {
  object: THREE.Group;
  /** Local positions where the renderer may add a real light (lamps). */
  lightAnchors: THREE.Vector3[];
}

export function buildProp(assetId: string): PropResult {
  const g = new THREE.Group();
  const lights: THREE.Vector3[] = [];
  const iron = mat(IRON, { roughness: 0.5, metalness: 0.6 });
  const wood = mat(WOOD, { map: surfaceTexture("wood", WOOD) });
  const darkWood = mat(DARK_WOOD, { map: surfaceTexture("wood", DARK_WOOD) });
  // Lamp glass: emissive strength is driven by the renderer from the time of day (userData.nightGlow).
  const glow = mat("#ffe2b0", { emissive: "#ffbf66", emissiveIntensity: 0.1, roughness: 0.2 });
  glow.userData.nightGlowMaterial = 3.2;

  const markGlow = () => {
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).userData?.nightGlowMaterial)
        o.userData.nightGlow = (m.material as THREE.Material).userData.nightGlowMaterial;
    });
  };
  switch (assetId) {
    case "lamp_post_1919": {
      // Cast-iron Madrid street lamp: moulded pedestal, fluted shaft, collar
      // rings, scrolled brackets and a four-paned lantern with cap and finial.
      const lathe = (pts: Array<[number, number]>, seg = 16) => {
        const m = new THREE.Mesh(
          new THREE.LatheGeometry(
            pts.map(([r, y]) => new THREE.Vector2(r, y)),
            seg,
          ),
          iron,
        );
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
      };
      g.add(
        lathe([
          [0, 0],
          [0.3, 0],
          [0.3, 0.08],
          [0.26, 0.12],
          [0.27, 0.18],
          [0.2, 0.3],
          [0.2, 0.62],
          [0.24, 0.66],
          [0.24, 0.72],
          [0.15, 0.82],
          [0.12, 1.0],
          [0, 1.0],
        ]),
      );
      g.add(cyl(0.075, 0.1, 2.75, iron, 0, 2.37, 0, 16));
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const flute = box(0.02, 2.4, 0.02, iron, Math.cos(a) * 0.088, 2.3, Math.sin(a) * 0.088);
        g.add(flute);
      }
      for (const y of [1.08, 2.1, 3.62])
        g.add(
          lathe([
            [0, 0],
            [0.12, 0],
            [0.14, 0.04],
            [0.12, 0.08],
            [0, 0.08],
          ]).translateY(y),
        );
      // scroll brackets under the lantern
      for (let k = 0; k < 4; k++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.09, 0.014, 6, 14, Math.PI * 1.4),
          iron,
        );
        ring.position.set(
          Math.cos((k * Math.PI) / 2) * 0.12,
          3.62,
          Math.sin((k * Math.PI) / 2) * 0.12,
        );
        ring.rotation.y = -(k * Math.PI) / 2;
        ring.castShadow = true;
        g.add(ring);
      }
      g.add(cyl(0.2, 0.12, 0.1, iron, 0, 3.78, 0, 4).rotateY(Math.PI / 4));
      // lantern: tapered glass box with iron mullions
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.17, 0.55, 4, 1, true), glow);
      glass.position.y = 4.1;
      glass.rotation.y = Math.PI / 4;
      glass.userData.nightGlow = 3.2;
      g.add(glass);
      g.add(cyl(0.05, 0.05, 0.35, glow, 0, 4.05, 0, 8));
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const bar = box(0.025, 0.58, 0.025, iron, Math.cos(a) * 0.215, 4.1, Math.sin(a) * 0.215);
        bar.rotation.set(Math.sin(a) * -0.16, 0, Math.cos(a) * 0.16);
        g.add(bar);
      }
      g.add(cyl(0.32, 0.27, 0.06, iron, 0, 4.4, 0, 4).rotateY(Math.PI / 4));
      g.add(cyl(0.05, 0.34, 0.26, iron, 0, 4.56, 0, 4).rotateY(Math.PI / 4));
      g.add(cyl(0.06, 0.06, 0.05, iron, 0, 4.72, 0, 12));
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), iron);
      finial.position.y = 4.8;
      g.add(finial);
      g.add(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 8), iron).translateY(4.9));
      lights.push(new THREE.Vector3(0, 4.1, 0));
      break;
    }
    case "bench": {
      for (const x of [-0.75, 0.75]) g.add(box(0.08, 0.45, 0.5, iron, x, 0.22, 0));
      for (let i = 0; i < 3; i++) g.add(box(1.8, 0.04, 0.13, wood, 0, 0.46, -0.18 + i * 0.16));
      for (let i = 0; i < 2; i++) g.add(box(1.8, 0.12, 0.04, wood, 0, 0.65 + i * 0.16, -0.27));
      break;
    }
    case "kiosk": {
      const green = mat("#2f4a35", { roughness: 0.6 });
      g.add(cyl(1.1, 1.15, 2.2, green, 0, 1.1, 0, 8));
      const papers = new THREE.Mesh(
        new THREE.CylinderGeometry(1.13, 1.13, 0.9, 8, 1, true),
        mat("#ffffff", { map: labelTexture("PRENSA", "#1c1c1c", "#e8dfc8") }),
      );
      papers.position.y = 1.5;
      g.add(papers);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.9, 8), green);
      roof.position.y = 2.65;
      roof.castShadow = true;
      g.add(roof);
      g.add(cyl(0.05, 0.05, 0.4, iron, 0, 3.25, 0));
      break;
    }
    case "poster_column": {
      g.add(
        cyl(
          0.5,
          0.55,
          2.4,
          mat("#ffffff", { map: labelTexture("TEATRO", "#7a1d1d", "#e9dcb8") }),
          0,
          1.2,
          0,
          16,
        ),
      );
      g.add(cyl(0.6, 0.6, 0.12, iron, 0, 2.45, 0, 16));
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        iron,
      );
      dome.position.y = 2.5;
      g.add(dome);
      break;
    }
    case "crate": {
      g.add(box(0.8, 0.8, 0.8, wood, 0, 0.4, 0));
      break;
    }
    case "barrel": {
      g.add(cyl(0.32, 0.32, 1, darkWood, 0, 0.5, 0, 16));
      for (const y of [0.15, 0.85]) g.add(cyl(0.335, 0.335, 0.06, iron, 0, y, 0, 16));
      break;
    }
    case "tram_1919": {
      // Two-axle Madrid tram, c.1919: varnished-wood saloon with a clerestory
      // roof, open end platforms with dashes and headlamps, livery panels,
      // framed sash windows, trolley pole, steps, wheels and lifeguards.
      const kit = new Kit();
      const livery = pbr("painted_wood", "#b8862e", { normalScale: 0.3 });
      const cream = pbr("painted_wood", "#e9dcb8", { normalScale: 0.3 });
      const brown = pbr("wood", "#6e4a2a", { normalScale: 0.6 });
      const roofMat = pbr("painted_wood", "#4b4f4c", { normalScale: 0.4 });
      const black = mat("#151515", { roughness: 0.6, metalness: 0.5 });
      const brass = mat("#b8914a", { roughness: 0.3, metalness: 0.9 });
      const winGlass = mat("#2a3440", { roughness: 0.05, metalness: 0.4 });
      const L = 6.2; // saloon length
      const P = 1.3; // platform length each end
      // saloon: lower livery panels, waist rail, window posts, letterboard
      kit.box(livery, -1.08, 1.08, 0.55, 1.45, -L / 2, L / 2);
      for (const x of [-1.09, 1.09]) {
        for (let k = 0; k < 6; k++) {
          const z0 = -L / 2 + 0.15 + k * ((L - 0.3) / 6);
          const z1 = z0 + (L - 0.3) / 6 - 0.12;
          kit.box(livery, x - 0.015, x + 0.015, 0.7, 1.3, z0 + 0.05, z1 - 0.05);
          kit.box(cream, x - 0.02, x + 0.02, 0.74, 1.26, z0 + 0.1, z1 - 0.1);
        }
        kit.box(brown, x - 0.03, x + 0.03, 1.45, 1.55, -L / 2, L / 2);
      }
      kit.box(cream, -1.05, 1.05, 1.55, 2.35, -L / 2, L / 2); // window band (glass inset below)
      kit.box(winGlass, -1.08, 1.08, 1.6, 2.25, -L / 2 + 0.1, L / 2 - 0.1);
      for (let k = 0; k <= 8; k++) {
        const z = -L / 2 + (k * L) / 8;
        for (const x of [-1.09, 1.09]) {
          kit.box(brown, x - 0.04, x + 0.04, 1.55, 2.35, z - 0.06, z + 0.06);
          kit.box(brown, x - 0.035, x + 0.035, 1.95, 1.99, z, z + L / 8);
        }
      }
      kit.box(cream, -1.1, 1.1, 2.35, 2.6, -L / 2, L / 2); // letterboard
      // clerestory roof
      kit.box(roofMat, -1.25, 1.25, 2.6, 2.68, -L / 2 - P, L / 2 + P);
      kit.box(cream, -0.65, 0.65, 2.68, 2.98, -L / 2, L / 2);
      for (let z = -L / 2 + 0.3; z < L / 2; z += 0.5)
        for (const x of [-0.66, 0.66])
          kit.box(winGlass, x - 0.01, x + 0.01, 2.72, 2.92, z, z + 0.35);
      kit.box(roofMat, -0.8, 0.8, 2.98, 3.04, -L / 2 - 0.2, L / 2 + 0.2);
      // platforms: floor, dash with headlamp and number, stanchions, steps
      for (const s of [-1, 1]) {
        const z0 = (s * L) / 2;
        const z1 = s * (L / 2 + P);
        kit.box(brown, -1.05, 1.05, 0.5, 0.58, Math.min(z0, z1), Math.max(z0, z1));
        kit.box(livery, -1.0, 1.0, 0.58, 1.45, z1 - s * 0.06, z1);
        kit.box(brown, -1.02, 1.02, 1.45, 1.52, z1 - s * 0.08, z1 + s * 0.02);
        kit.add(
          brass,
          new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16),
          [0, 1.0, z1 + s * 0.05],
          [Math.PI / 2, 0, 0],
        );
        for (const x of [-1.0, -0.4, 0.4, 1.0])
          kit.cyl(brass, x, 0.58, z1 - s * 0.08, 0.025, 0.025, 2.02, 8);
        kit.box(black, -0.6, 0.6, 0.25, 0.32, Math.min(z0, z1) + 0.1, Math.max(z0, z1) - 0.1);
        // lifeguard tray
        kit.box(black, -0.95, 0.95, 0.12, 0.18, z1 + s * 0.05, z1 + s * 0.35);
        // controller
        kit.cyl(brass, 0.55, 0.58, z1 - s * 0.35, 0.09, 0.09, 0.95, 10);
      }
      // underframe, wheels, axle boxes
      kit.box(black, -0.95, 0.95, 0.35, 0.55, -L / 2 - P, L / 2 + P);
      for (const z of [-1.6, 1.6]) {
        for (const x of [-0.72, 0.72]) {
          kit.add(
            black,
            new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20),
            [x, 0.42, z],
            [0, 0, Math.PI / 2],
          );
          kit.add(
            mat("#3a3a3a", { metalness: 0.8, roughness: 0.4 }),
            new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12),
            [x, 0.42, z],
            [0, 0, Math.PI / 2],
          );
          kit.box(
            black,
            x + Math.sign(x) * 0.08 - 0.08,
            x + Math.sign(x) * 0.08 + 0.08,
            0.3,
            0.6,
            z - 0.15,
            z + 0.15,
          );
        }
        kit.add(
          black,
          new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8),
          [0, 0.42, z],
          [0, 0, Math.PI / 2],
        );
      }
      // trolley pole with base and wheel
      kit.box(black, -0.25, 0.25, 3.04, 3.14, -0.3, 0.3);
      const pole = new THREE.Vector3(0, 3.1, 0);
      const polelen = 4.2;
      const ang = 0.55;
      kit.add(
        black,
        new THREE.CylinderGeometry(0.03, 0.04, polelen, 8),
        [0, pole.y + (Math.cos(ang) * polelen) / 2 - 0.05, pole.z - (Math.sin(ang) * polelen) / 2],
        [-ang, 0, 0],
      );
      kit.add(
        brass,
        new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12),
        [0, pole.y + Math.cos(ang) * polelen, pole.z - Math.sin(ang) * polelen],
        [0, 0, Math.PI / 2],
      );
      const built = kit.build();
      g.add(built);
      // destination boards and fleet numbers
      for (const s of [-1, 1]) {
        const board = box(
          1.4,
          0.32,
          0.03,
          mat("#ffffff", { map: labelTexture("SOL - ATOCHA", "#ffffff", "#3b3b3b") }),
          0,
          2.45,
          s * (L / 2 + P + 0.02),
        );
        if (s < 0) board.rotation.y = Math.PI;
        g.add(board);
        const lamp = cyl(0.09, 0.09, 0.06, glow, 0, 1.0, s * (L / 2 + P + 0.11));
        lamp.rotation.x = Math.PI / 2;
        g.add(lamp);
      }
      for (const x of [-1.11, 1.11]) {
        const n = box(
          0.02,
          0.22,
          0.5,
          mat("#ffffff", { map: labelTexture("Nº 218", "#e9dcb8", "#6e4a2a") }),
          x,
          1.0,
          0,
        );
        g.add(n);
      }
      break;
    }
    case "car_1919": {
      const paint = mat("#1d2a24", { roughness: 0.35, metalness: 0.4 });
      g.add(box(1.5, 0.55, 3.4, paint, 0, 0.75, 0));
      g.add(box(1.3, 0.75, 1.4, paint, 0, 1.4, -0.35));
      g.add(box(1.32, 0.1, 1.6, mat("#111111"), 0, 1.82, -0.35));
      g.add(box(1.2, 0.5, 0.05, mat("#2a3440", { roughness: 0.1, metalness: 0.4 }), 0, 1.45, 0.36));
      g.add(box(1.0, 0.45, 0.9, paint, 0, 0.95, 1.4));
      for (const z of [-1.1, 1.15])
        for (const x of [-0.78, 0.78]) g.add(wheel(0.38, x, 0.38, z, mat("#141414")));
      for (const x of [-0.45, 0.45])
        g.add(cyl(0.11, 0.11, 0.1, glow, x, 1.05, 1.9).rotateX(Math.PI / 2));
      break;
    }
    case "horse_cart": {
      g.add(box(1.5, 0.15, 2.6, wood, 0, 0.9, -0.9));
      for (const x of [-0.75, 0.75]) g.add(box(0.06, 0.5, 2.6, wood, x, 1.2, -0.9));
      for (const x of [-0.82, 0.82]) g.add(wheel(0.65, x, 0.65, -1.0, darkWood));
      for (const x of [-0.35, 0.35]) g.add(box(0.06, 0.06, 2.0, wood, x, 0.95, 1.4));
      const horse = mat("#5b3b26");
      g.add(box(0.55, 0.75, 1.6, horse, 0, 1.35, 1.9));
      const neck = box(0.35, 0.8, 0.35, horse, 0, 1.85, 2.6);
      neck.rotation.x = 0.5;
      g.add(neck);
      g.add(box(0.28, 0.3, 0.6, horse, 0, 2.15, 2.95));
      for (const z of [1.35, 2.45])
        for (const x of [-0.18, 0.18]) g.add(box(0.12, 1.0, 0.12, horse, x, 0.5, z));
      break;
    }
    case "table": {
      g.add(box(1.6, 0.06, 0.9, wood, 0, 0.75, 0));
      for (const x of [-0.72, 0.72])
        for (const z of [-0.38, 0.38]) g.add(box(0.07, 0.72, 0.07, darkWood, x, 0.36, z));
      break;
    }
    case "map_table": {
      g.add(box(2.2, 0.08, 1.4, darkWood, 0, 0.8, 0));
      for (const x of [-1, 1])
        for (const z of [-0.6, 0.6]) g.add(box(0.1, 0.78, 0.1, darkWood, x, 0.39, z));
      const map = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.2),
        mat("#ffffff", { map: mapTexture(), roughness: 0.9 }),
      );
      map.rotation.x = -Math.PI / 2;
      map.position.y = 0.845;
      map.receiveShadow = true;
      g.add(map);
      break;
    }
    case "wall_map": {
      g.add(box(2.1, 1.5, 0.04, darkWood, 0, 0, 0));
      const map = new THREE.Mesh(
        new THREE.PlaneGeometry(1.95, 1.35),
        mat("#ffffff", { map: mapTexture(), roughness: 0.9 }),
      );
      map.position.z = 0.025;
      g.add(map);
      break;
    }
    case "chair": {
      g.add(box(0.46, 0.05, 0.46, wood, 0, 0.46, 0));
      for (const x of [-0.2, 0.2])
        for (const z of [-0.2, 0.2]) g.add(box(0.04, 0.46, 0.04, darkWood, x, 0.23, z));
      g.add(box(0.46, 0.5, 0.04, wood, 0, 0.72, -0.21));
      break;
    }
    case "desk_lamp": {
      g.add(cyl(0.1, 0.12, 0.03, iron, 0, 0.015, 0));
      g.add(cyl(0.012, 0.012, 0.38, iron, 0, 0.2, 0));
      const shadeMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.12, 16, 1, true),
        mat("#2f4a35", { roughness: 0.5 }),
      );
      shadeMesh.position.set(0, 0.42, 0);
      shadeMesh.material.side = THREE.DoubleSide;
      g.add(shadeMesh);
      g.add(cyl(0.04, 0.04, 0.05, glow, 0, 0.38, 0, 10));
      lights.push(new THREE.Vector3(0, 0.36, 0));
      break;
    }
    case "hanging_lamp": {
      g.add(cyl(0.006, 0.006, 0.6, iron, 0, -0.3, 0, 4));
      const shadeMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.14, 16, 1, true),
        mat("#3d4a3a", { metalness: 0.4, roughness: 0.5 }),
      );
      shadeMesh.position.y = -0.62;
      shadeMesh.material.side = THREE.DoubleSide;
      g.add(shadeMesh);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), glow);
      bulb.position.y = -0.7;
      g.add(bulb);
      lights.push(new THREE.Vector3(0, -0.75, 0));
      break;
    }
    case "radio": {
      const olive = mat("#4f5233", { roughness: 0.7 });
      g.add(box(0.6, 0.38, 0.38, olive, 0, 0.19, 0));
      g.add(box(0.5, 0.2, 0.02, mat("#1b1b1b"), 0, 0.22, 0.2));
      for (let i = 0; i < 3; i++)
        g.add(
          cyl(
            0.025,
            0.025,
            0.03,
            mat("#cccccc", { metalness: 0.8 }),
            -0.15 + i * 0.15,
            0.22,
            0.215,
          ).rotateX(Math.PI / 2),
        );
      g.add(cyl(0.006, 0.006, 0.6, iron, 0.22, 0.68, -0.1, 4));
      break;
    }
    case "bunk_bed": {
      const metal = mat("#4a5048", { metalness: 0.5, roughness: 0.6 });
      for (const x of [-0.95, 0.95])
        for (const z of [-0.4, 0.4]) g.add(box(0.05, 1.8, 0.05, metal, x, 0.9, z));
      for (const y of [0.4, 1.35]) {
        g.add(box(1.95, 0.05, 0.85, metal, 0, y, 0));
        g.add(box(1.85, 0.12, 0.78, mat("#7b7458"), 0, y + 0.09, 0));
        g.add(box(0.35, 0.1, 0.6, mat("#d8d2c0"), -0.7, y + 0.19, 0));
      }
      break;
    }
    case "sandbags": {
      const sack = mat("#a08d68", { map: surfaceTexture("dirt", "#a08d68") });
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 5 - row; i++) {
          const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.4, 4, 8), sack);
          s.rotation.z = Math.PI / 2;
          s.position.set(-1.1 + i * 0.58 + row * 0.29, 0.18 + row * 0.32, 0);
          s.castShadow = true;
          s.receiveShadow = true;
          g.add(s);
        }
      }
      break;
    }
    case "tree": {
      // Street acacia: tapered trunk with forked branches, a canopy of
      // alpha-tested leaf cards (lit from both sides) and an iron tree grate.
      const kit = new Kit();
      const rand = seededRandom(hashId(assetId) + 7);
      const bark = pbr("wood", "#5a4634", { normalScale: 1.6 });
      kit.cyl(bark, 0, 0, 0, 0.14, 0.24, 3.2, 10);
      const leafMat = new THREE.MeshStandardMaterial({
        map: leafClusterTexture(),
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.85,
      });
      const branches: Array<[number, number, number]> = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rand() * 0.6;
        const tilt = 0.5 + rand() * 0.35;
        const len = 1.6 + rand() * 0.8;
        const dir = new THREE.Vector3(
          Math.cos(a) * Math.sin(tilt),
          Math.cos(tilt),
          Math.sin(a) * Math.sin(tilt),
        );
        const start = new THREE.Vector3(0, 2.7 + rand() * 0.5, 0);
        const mid = start.clone().addScaledVector(dir, len / 2);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const e = new THREE.Euler().setFromQuaternion(q);
        kit.add(
          bark,
          new THREE.CylinderGeometry(0.05, 0.1, len, 7),
          [mid.x, mid.y, mid.z],
          [e.x, e.y, e.z],
        );
        const tip = start.clone().addScaledVector(dir, len);
        branches.push([tip.x, tip.y, tip.z]);
      }
      branches.push([0, 5.4, 0]);
      for (const [bx, by, bz] of branches) {
        for (let k = 0; k < 14; k++) {
          const r = 0.4 + rand() * 0.9;
          const th = rand() * Math.PI * 2;
          const ph = rand() * Math.PI - Math.PI / 2;
          const size = 0.9 + rand() * 0.5;
          kit.plane(
            leafMat,
            [
              bx + Math.cos(th) * Math.cos(ph) * r,
              by + Math.sin(ph) * r * 0.7 + 0.3,
              bz + Math.sin(th) * Math.cos(ph) * r,
            ],
            size,
            size,
            [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
          );
        }
      }
      const grate = mat(IRON, { roughness: 0.6, metalness: 0.6 });
      for (let k = -4; k <= 4; k++) {
        kit.box(grate, -0.6, 0.6, 0, 0.03, k * 0.14 - 0.02, k * 0.14 + 0.02);
      }
      kit.box(grate, -0.62, -0.56, 0, 0.04, -0.62, 0.62);
      kit.box(grate, 0.56, 0.62, 0, 0.04, -0.62, 0.62);
      const built = kit.build();
      built.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material === leafMat)
          m.customDepthMaterial = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            map: leafMat.map,
            alphaTest: 0.45,
          });
      });
      g.add(built);
      break;
    }
    default: {
      // Unknown in this renderer version: visible magenta placeholder.
      g.add(box(1, 1, 1, mat("#ff00ff"), 0, 0.5, 0));
    }
  }
  markGlow();
  return { object: g, lightAnchors: lights };
}
