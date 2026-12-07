/**
 * Procedural props for the wider set of worlds: town squares, villages,
 * battlefields, harbours and industrial districts. Same conventions as
 * `props.ts`: origin at the base centre, Y up, front towards +Z, geometry
 * merged per material with `Kit`, deterministic (seeded) variation.
 */
import * as THREE from "three";
import { Kit, plain, type V3 } from "./kit";
import { pbr } from "./materials";
import { leafClusterTexture, leafMaterial } from "./foliage";
import { seededRandom } from "../generators";

const lathe = (pts: Array<[number, number]>, seg = 24) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

/** Thin cylinder between two points (ropes, wires, struts, oars). */
function strut(kit: Kit, m: THREE.Material, a: V3, b: V3, r: number, seg = 6): void {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  if (len < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const mid = va.add(vb).multiplyScalar(0.5);
  kit.add(m, new THREE.CylinderGeometry(r, r, len, seg), [mid.x, mid.y, mid.z], [e.x, e.y, e.z]);
}

/** Boat-shaped hull: a pointed plan extruded upwards, narrowing towards the keel. */
function hullGeometry(
  length: number,
  beam: number,
  height: number,
  bluntStern = 0.55,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const L = length / 2;
  const B = beam / 2;
  s.moveTo(0, L);
  s.bezierCurveTo(B * 0.9, L * 0.55, B, L * 0.1, B, -L * 0.4);
  s.bezierCurveTo(B, -L * 0.85, B * bluntStern, -L, 0, -L);
  s.bezierCurveTo(-B * bluntStern, -L, -B, -L * 0.85, -B, -L * 0.4);
  s.bezierCurveTo(-B, L * 0.1, -B * 0.9, L * 0.55, 0, L);
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 14 });
  // shape is in XY with extrusion along Z: make Y the height and Z the length
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / height; // 0 keel .. 1 gunwale
    const k = 0.45 + 0.55 * Math.sqrt(Math.max(0, y));
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, -pos.getZ(i) * (0.85 + 0.15 * y));
  }
  g.computeVertexNormals();
  return g;
}

function stripedTexture(a: string, b: string, stripes = 8): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 8;
  const g = c.getContext("2d")!;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? b : a;
    g.fillRect((i * 128) / stripes, 0, 128 / stripes, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Returns the prop's object, or null if the asset id is not one of these props. */
export function buildWorldProp(assetId: string, _lights: THREE.Vector3[]): THREE.Object3D | null {
  const kit = new Kit();
  const rand = seededRandom(hash(assetId));
  const stone = pbr("stone", "#bdb3a2");
  const granite = pbr("granite", "#a19d94");
  const wood = pbr("wood", "#6b4a2f");
  const darkWood = pbr("wood", "#4a3424");
  const dirt = pbr("dirt", "#4f4234", { normalScale: 1.4 });
  const iron = plain("#1f2326", 0.5, 0.6);
  const rope = plain("#9a8a68", 0.95);
  const water = pbr("water", "#3b5a5d", { normalScale: 0.6, metalness: 0.1 });
  const extras: THREE.Object3D[] = [];

  switch (assetId) {
    case "fountain": {
      // Octagonal stone basin with a moulded rim, two-tier centrepiece and water.
      kit.add(
        stone,
        lathe(
          [
            [0, 0],
            [2.15, 0],
            [2.15, 0.12],
            [2.05, 0.2],
            [2.05, 0.55],
            [2.2, 0.62],
            [2.2, 0.72],
            [1.95, 0.72],
            [1.95, 0.25],
            [0, 0.25],
          ],
          8,
        ),
        [0, 0, 0],
        [0, Math.PI / 8, 0],
      );
      kit.add(
        water,
        new THREE.CylinderGeometry(1.96, 1.96, 0.04, 8),
        [0, 0.56, 0],
        [0, Math.PI / 8, 0],
      );
      kit.add(
        stone,
        lathe([
          [0, 0.25],
          [0.32, 0.25],
          [0.26, 0.45],
          [0.18, 0.6],
          [0.16, 1.2],
          [0.22, 1.28],
          [0.95, 1.36],
          [1.0, 1.46],
          [0.9, 1.5],
          [0.2, 1.52],
          [0.12, 1.6],
          [0.1, 2.1],
          [0.16, 2.16],
          [0.5, 2.22],
          [0.52, 2.3],
          [0.4, 2.32],
          [0.08, 2.36],
          [0.08, 2.55],
          [0.14, 2.62],
          [0, 2.7],
        ]),
      );
      kit.add(water, new THREE.CylinderGeometry(0.9, 0.9, 0.03, 24), [0, 1.47, 0]);
      kit.add(water, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20), [0, 2.29, 0]);
      // water curtains falling from the upper bowl
      const fall = new THREE.MeshStandardMaterial({
        color: "#cfe3e6",
        transparent: true,
        opacity: 0.45,
        roughness: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      fall.userData.noShadow = true;
      kit.add(fall, new THREE.CylinderGeometry(0.5, 0.95, 0.8, 24, 1, true), [0, 1.9, 0]);
      kit.add(fall, new THREE.CylinderGeometry(0.95, 1.6, 0.9, 24, 1, true), [0, 1.0, 0]);
      break;
    }
    case "statue_monument": {
      // Stepped granite pedestal with plaque and a bronze figure in a frock coat, arm raised.
      kit.box(granite, -1.2, 1.2, 0, 0.3, -1.2, 1.2);
      kit.box(granite, -1.0, 1.0, 0.3, 0.55, -1.0, 1.0);
      kit.box(stone, -0.7, 0.7, 0.55, 2.6, -0.7, 0.7);
      kit.box(stone, -0.82, 0.82, 2.6, 2.8, -0.82, 0.82);
      kit.box(stone, -0.78, 0.78, 0.55, 0.7, -0.78, 0.78);
      const bronze = plain("#53624f", 0.42, 0.75);
      kit.box(bronze, -0.42, 0.42, 1.3, 1.9, 0.7, 0.72); // plaque
      const y0 = 2.8;
      kit.cyl(bronze, -0.14, y0, 0.05, 0.08, 0.1, 0.9, 10);
      kit.cyl(bronze, 0.14, y0, -0.05, 0.08, 0.1, 0.9, 10);
      kit.add(bronze, new THREE.CylinderGeometry(0.24, 0.42, 1.0, 14), [0, y0 + 1.0, 0]); // coat skirt
      kit.add(bronze, new THREE.CylinderGeometry(0.27, 0.24, 0.65, 14), [0, y0 + 1.8, 0]); // torso
      kit.add(bronze, new THREE.SphereGeometry(0.15, 14, 10), [0, y0 + 2.32, 0]);
      kit.add(bronze, new THREE.CylinderGeometry(0.155, 0.155, 0.06, 14), [0, y0 + 2.4, 0]);
      strut(kit, bronze, [-0.3, y0 + 2.05, 0], [-0.42, y0 + 1.45, 0.08], 0.07, 10);
      strut(kit, bronze, [0.3, y0 + 2.05, 0], [0.55, y0 + 2.7, 0.25], 0.07, 10);
      kit.add(bronze, new THREE.SphereGeometry(0.08, 10, 8), [0.57, y0 + 2.75, 0.27]);
      kit.box(bronze, -0.45, 0.45, y0 - 0.02, y0 + 0.06, -0.35, 0.35);
      break;
    }
    case "well": {
      kit.add(
        stone,
        lathe(
          [
            [0.6, 0],
            [0.85, 0],
            [0.85, 0.85],
            [0.9, 0.92],
            [0.6, 0.92],
            [0.6, 0],
          ],
          18,
        ),
      );
      kit.add(water, new THREE.CylinderGeometry(0.6, 0.6, 0.02, 18), [0, 0.45, 0]);
      for (const x of [-0.75, 0.75]) kit.box(darkWood, x - 0.07, x + 0.07, 0.8, 2.3, -0.07, 0.07);
      kit.add(
        darkWood,
        new THREE.CylinderGeometry(0.07, 0.07, 1.6, 10),
        [0, 1.85, 0],
        [0, 0, Math.PI / 2],
      );
      kit.add(wood, new THREE.BoxGeometry(1.9, 0.05, 0.75), [0, 2.48, 0.28], [0.55, 0, 0]);
      kit.add(wood, new THREE.BoxGeometry(1.9, 0.05, 0.75), [0, 2.48, -0.28], [-0.55, 0, 0]);
      strut(kit, rope, [0, 1.85, 0.07], [0, 1.2, 0.07], 0.012);
      kit.add(darkWood, new THREE.CylinderGeometry(0.13, 0.1, 0.22, 12), [0, 1.08, 0.07]);
      break;
    }
    case "wooden_fence": {
      for (const x of [-1.5, 0, 1.5]) {
        const tilt = (rand() - 0.5) * 0.06;
        kit.add(darkWood, new THREE.BoxGeometry(0.1, 1.15, 0.1), [x, 0.57, 0], [tilt, 0, tilt]);
      }
      for (const y of [0.4, 0.85])
        kit.add(
          wood,
          new THREE.BoxGeometry(3.1, 0.09, 0.04),
          [0, y + (rand() - 0.5) * 0.04, 0.07],
          [0, 0, (rand() - 0.5) * 0.02],
        );
      break;
    }
    case "haystack": {
      const hay = pbr("grass", "#c9a75e", { normalScale: 2 });
      kit.add(
        hay,
        lathe([
          [0, 0],
          [1.1, 0],
          [1.15, 0.35],
          [1.05, 0.9],
          [0.75, 1.4],
          [0.35, 1.72],
          [0, 1.8],
        ]),
        [0, 0, 0],
        [0, 0, 0],
        [1, 1, 0.95],
      );
      strut(kit, darkWood, [0, 1.6, 0], [0.05, 2.3, 0], 0.04);
      break;
    }
    case "market_stall": {
      for (const [x, z] of [
        [-1.25, -0.7],
        [1.25, -0.7],
        [-1.25, 0.7],
        [1.25, 0.7],
      ])
        kit.box(darkWood, x - 0.05, x + 0.05, 0, z > 0 ? 2.1 : 2.4, z - 0.05, z + 0.05);
      kit.box(wood, -1.3, 1.3, 0.85, 0.92, -0.75, 0.75);
      kit.box(darkWood, -1.3, 1.3, 0.15, 0.85, 0.7, 0.75);
      const canvasMat = new THREE.MeshStandardMaterial({
        map: stripedTexture("#efe6d2", "#2f5b7a", 10),
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
      kit.add(
        canvasMat,
        new THREE.PlaneGeometry(2.8, 1.75),
        [0, 2.27, 0.02],
        [-Math.PI / 2 + 0.18, 0, 0],
      );
      // produce: crates of oranges, cabbages, apples
      const fruit = [plain("#d9822b", 0.55), plain("#7fa04a", 0.7), plain("#a8322a", 0.5)];
      for (let c = 0; c < 3; c++) {
        const x = -0.85 + c * 0.85;
        kit.box(wood, x - 0.38, x + 0.38, 0.92, 1.08, -0.35, 0.35);
        for (let i = 0; i < 14; i++)
          kit.add(fruit[c], new THREE.SphereGeometry(c === 1 ? 0.11 : 0.07, 8, 6), [
            x + (rand() - 0.5) * 0.6,
            1.1 + rand() * 0.08,
            (rand() - 0.5) * 0.55,
          ]);
      }
      kit.box(wood, -1.0, -0.4, 0, 0.35, 0.9, 1.4);
      break;
    }
    case "telegraph_pole": {
      kit.cyl(darkWood, 0, 0, 0, 0.11, 0.15, 7.2, 10);
      const insulator = plain("#dfe6e3", 0.25, 0.1);
      for (const y of [6.6, 6.0]) {
        kit.box(wood, -0.8, 0.8, y - 0.06, y + 0.06, -0.06, 0.06);
        for (const x of [-0.7, -0.3, 0.3, 0.7])
          kit.cyl(insulator, x, y + 0.06, 0, 0.035, 0.05, 0.12, 8);
      }
      strut(kit, iron, [-0.5, 6.0, 0], [0, 5.5, 0], 0.015);
      strut(kit, iron, [0.5, 6.0, 0], [0, 5.5, 0], 0.015);
      break;
    }
    case "rock": {
      const g = new THREE.IcosahedronGeometry(0.7, 2);
      const pos = g.attributes.position as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const key =
          (Math.round(v.x * 50) * 73856093) ^
          (Math.round(v.y * 50) * 19349663) ^
          (Math.round(v.z * 50) * 83492791);
        const n = seededRandom(key >>> 0)();
        v.multiplyScalar(0.82 + n * 0.3);
        pos.setXYZ(i, v.x, Math.max(-0.1, v.y), v.z);
      }
      g.computeVertexNormals();
      kit.add(
        pbr("stone", "#6c675f", { normalScale: 2 }),
        g,
        [0, 0.38, 0],
        [0, rand() * 6, 0],
        [1.05, 0.68, 0.88],
      );
      break;
    }
    case "bush":
    case "hedge": {
      const leaves = leafMaterial(leafClusterTexture(92, 909, 320));
      const hedge = assetId === "hedge";
      const n = hedge ? 70 : 34;
      for (let i = 0; i < n; i++) {
        const x = hedge ? (rand() - 0.5) * 2.8 : (rand() - 0.5) * 1.1;
        const z = (rand() - 0.5) * (hedge ? 0.7 : 1.1);
        const y = 0.3 + rand() * (hedge ? 0.9 : 0.75);
        const size = 0.6 + rand() * 0.4;
        kit.plane(leaves.material, [x, y, z], size, size, [
          rand() * Math.PI,
          rand() * Math.PI,
          rand() * Math.PI,
        ]);
      }
      kit.add(darkWood, new THREE.CylinderGeometry(0.03, 0.05, 0.4, 6), [0, 0.2, 0]);
      const built = kit.build();
      built.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material === leaves.material) m.customDepthMaterial = leaves.depth;
      });
      return built;
    }
    case "pine": {
      const bark = pbr("wood", "#4f3a2a", { normalScale: 1.6 });
      kit.cyl(bark, 0, 0, 0, 0.1, 0.22, 7.5, 9);
      const needles = plain("#2f4a32", 0.9, 0, { flatShading: true });
      for (let k = 0; k < 6; k++) {
        const y = 2.2 + k * 1.05;
        const r = 1.7 - k * 0.24;
        kit.add(
          needles,
          new THREE.ConeGeometry(r, 1.9, 9, 1),
          [(rand() - 0.5) * 0.12, y + 0.8, (rand() - 0.5) * 0.12],
          [0, rand() * 3, 0],
        );
      }
      break;
    }
    case "earth_berm": {
      // Long earth parapet with sloped faces (trenches, gun pits).
      const shape = new THREE.Shape();
      shape.moveTo(-1.1, 0);
      shape.lineTo(1.1, 0);
      shape.lineTo(0.45, 1.3);
      shape.lineTo(-0.35, 1.35);
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false });
      g.translate(0, 0, -2);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++)
        if (pos.getY(i) > 0.5)
          pos.setY(i, pos.getY(i) + Math.sin(pos.getZ(i) * 2.1 + pos.getX(i)) * 0.08);
      g.computeVertexNormals();
      kit.add(dirt, g, [0, 0, 0], [0, Math.PI / 2, 0]);
      break;
    }
    case "duckboard": {
      for (let i = 0; i < 12; i++)
        kit.box(wood, -0.4, 0.4, 0.08, 0.12, -1.5 + i * 0.26, -1.5 + i * 0.26 + 0.18);
      for (const x of [-0.3, 0.3]) kit.box(darkWood, x - 0.05, x + 0.05, 0, 0.08, -1.55, 1.55);
      break;
    }
    case "barbed_wire": {
      // Wooden X trestles with taut strands and a coil of wire along 4 m.
      for (const x of [-1.8, 0, 1.8]) {
        strut(kit, darkWood, [x - 0.05, 0, -0.45], [x + 0.05, 1.1, 0.45], 0.04);
        strut(kit, darkWood, [x + 0.05, 0, 0.45], [x - 0.05, 1.1, -0.45], 0.04);
      }
      const wire = plain("#3d3a36", 0.5, 0.7);
      for (const [y, z] of [
        [0.3, -0.3],
        [0.65, -0.15],
        [1.0, 0],
        [0.65, 0.15],
        [0.3, 0.3],
      ] as const)
        strut(
          kit,
          wire,
          [-2, y + (rand() - 0.5) * 0.05, z],
          [2, y + (rand() - 0.5) * 0.05, z],
          0.006,
          4,
        );
      const helix: THREE.Vector3[] = [];
      for (let i = 0; i <= 260; i++) {
        const t = i / 260;
        const a = t * Math.PI * 2 * 22;
        helix.push(new THREE.Vector3(-2 + t * 4, 0.45 + Math.sin(a) * 0.42, Math.cos(a) * 0.42));
      }
      kit.add(
        wire,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 900, 0.007, 4, false),
      );
      break;
    }
    case "field_gun": {
      const olive = plain("#4d5238", 0.62, 0.35);
      const steel = plain("#2e302c", 0.45, 0.7);
      for (const x of [-0.78, 0.78]) {
        kit.add(
          darkWood,
          new THREE.TorusGeometry(0.58, 0.045, 8, 28),
          [x, 0.62, 0],
          [0, Math.PI / 2, 0],
        );
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          strut(
            kit,
            darkWood,
            [x, 0.62, 0],
            [x, 0.62 + Math.sin(a) * 0.56, Math.cos(a) * 0.56],
            0.02,
          );
        }
        kit.add(
          steel,
          new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12),
          [x, 0.62, 0],
          [0, 0, Math.PI / 2],
        );
      }
      kit.add(
        steel,
        new THREE.CylinderGeometry(0.05, 0.05, 1.6, 10),
        [0, 0.62, 0],
        [0, 0, Math.PI / 2],
      );
      kit.add(olive, new THREE.BoxGeometry(0.34, 0.22, 2.4), [0, 0.42, -1.25], [-0.22, 0, 0]); // trail
      kit.box(olive, -0.75, 0.75, 0.7, 1.55, 0.18, 0.24); // shield
      kit.add(
        steel,
        new THREE.CylinderGeometry(0.07, 0.095, 2.3, 14),
        [0, 1.0, 1.0],
        [Math.PI / 2 - 0.08, 0, 0],
      );
      kit.add(
        olive,
        new THREE.CylinderGeometry(0.15, 0.15, 0.9, 14),
        [0, 0.95, 0.1],
        [Math.PI / 2 - 0.08, 0, 0],
      );
      kit.add(
        steel,
        new THREE.CylinderGeometry(0.1, 0.1, 0.12, 14),
        [0, 1.09, 2.12],
        [Math.PI / 2 - 0.08, 0, 0],
      );
      break;
    }
    case "army_tent": {
      const canvas = plain("#857c5b", 0.96, 0, { side: THREE.DoubleSide });
      const prism = new THREE.CylinderGeometry(1.7, 1.7, 4, 3, 1, false);
      prism.rotateX(Math.PI / 2);
      prism.rotateZ(Math.PI / 2);
      kit.add(canvas, prism, [0, 0.85, 0], [0, 0, 0], [1, 1.12, 1]);
      kit.box(plain("#2b2620", 1), -0.45, 0.45, 0, 1.3, 1.95, 2.02); // dark entrance
      for (const z of [-2.05, 2.05]) kit.cyl(darkWood, 0, 0, z, 0.03, 0.03, 2.2, 6);
      for (const [x, z] of [
        [-2.4, -2.6],
        [2.4, -2.6],
        [-2.4, 2.6],
        [2.4, 2.6],
      ])
        strut(kit, rope, [0, 2.15, Math.sign(z) * 2.05], [x, 0.02, z], 0.008);
      break;
    }
    case "rowboat": {
      const paint = plain("#2f5468", 0.6);
      kit.add(paint, hullGeometry(4, 1.4, 0.62), [0, 0, 0]);
      kit.add(plain("#e9e4d8", 0.6), hullGeometry(4.04, 1.44, 0.06), [0, 0.6, 0]);
      kit.add(wood, hullGeometry(3.6, 1.15, 0.05), [0, 0.18, 0]);
      for (const z of [-0.9, 0.2, 1.1]) kit.box(wood, -0.58, 0.58, 0.42, 0.47, z - 0.12, z + 0.12);
      strut(kit, wood, [-0.55, 0.55, 0.1], [-1.6, 0.25, -0.9], 0.025);
      strut(kit, wood, [0.55, 0.55, 0.1], [1.6, 0.25, -0.9], 0.025);
      break;
    }
    case "pier": {
      // 4 x 10 m timber jetty, deck 1.2 m above the water, on piles.
      for (let i = 0; i < 40; i++) {
        const z = -5 + i * 0.25 + 0.02;
        kit.box(i % 7 === 3 ? darkWood : wood, -2, 2, 1.12, 1.2, z, z + 0.22);
      }
      for (const x of [-1.9, 0, 1.9]) kit.box(darkWood, x - 0.1, x + 0.1, 0.92, 1.12, -5, 5);
      for (let z = -4.8; z <= 4.8; z += 2.4)
        for (const x of [-1.9, 0, 1.9]) kit.cyl(darkWood, x, -0.2, z, 0.13, 0.15, 1.35, 9);
      for (const [x, z] of [
        [-1.75, 4.6],
        [1.75, 4.6],
        [-1.75, -1],
        [1.75, -1],
      ])
        kit.add(
          iron,
          lathe(
            [
              [0, 0],
              [0.14, 0],
              [0.11, 0.25],
              [0.16, 0.32],
              [0, 0.34],
            ],
            12,
          ),
          [x, 1.2, z],
        );
      kit.add(
        rope,
        new THREE.TorusGeometry(0.28, 0.05, 6, 18),
        [1.2, 1.25, 3.8],
        [Math.PI / 2, 0, 0],
      );
      break;
    }
    case "harbor_crane": {
      const steel = plain("#5b3d30", 0.55, 0.55);
      const H = 9;
      for (const [x, z] of [
        [-1.6, -1.6],
        [1.6, -1.6],
        [-1.6, 1.6],
        [1.6, 1.6],
      ]) {
        strut(kit, steel, [x, 0, z], [x * 0.4, H, z * 0.4], 0.09);
        kit.box(stone, x - 0.4, x + 0.4, 0, 0.4, z - 0.4, z + 0.4);
      }
      for (let k = 0; k < 6; k++) {
        const y0 = (k / 6) * H;
        const y1 = ((k + 1) / 6) * H;
        const s0 = 1.6 - (k / 6) * 0.96;
        const s1 = 1.6 - ((k + 1) / 6) * 0.96;
        for (const [a, b] of [
          [
            [-s0, y0, -s0],
            [s1, y1, -s1],
          ],
          [
            [s0, y0, -s0],
            [s1, y1, s1],
          ],
          [
            [s0, y0, s0],
            [-s1, y1, s1],
          ],
          [
            [-s0, y0, s0],
            [-s1, y1, -s1],
          ],
        ] as Array<[V3, V3]>)
          strut(kit, steel, a, b, 0.035);
      }
      kit.box(steel, -1.1, 1.1, H, H + 1.6, -1.3, 1.3); // cab
      kit.box(plain("#2a2a2a", 0.4), -1.12, 1.12, H + 0.8, H + 1.3, 1.0, 1.32);
      strut(kit, steel, [0, H + 0.6, 1.0], [0, H + 4.2, 9.5], 0.16);
      strut(kit, steel, [0, H + 1.6, -1.0], [0, H + 4.25, 9.5], 0.04);
      strut(kit, iron, [0, H + 4.1, 9.5], [0, 2.6, 9.5], 0.02);
      kit.box(iron, -0.15, 0.15, 2.3, 2.6, 9.35, 9.65);
      kit.box(stone, -0.9, 0.9, H + 1.6, H + 1.9, -1.3, -0.4); // counterweight
      break;
    }
    case "quay_wall": {
      // 10 m of dressed granite quay, 1.4 m high, sea face towards +Z: coursed
      // blocks with staggered joints, a coping stone, mooring rings and a ladder.
      const block = pbr("granite", "#8d8a82", { normalScale: 1.6 });
      const coping = pbr("granite", "#a7a39a");
      for (let row = 0; row < 3; row++) {
        const y0 = row * 0.4;
        let x = -5 + (row % 2) * 0.55;
        kit.box(block, -5, x, y0, y0 + 0.39, -0.75, 0.72);
        while (x < 5) {
          const w = Math.min(1.1 + rand() * 0.5, 5 - x);
          kit.box(
            block,
            x + 0.015,
            x + w - 0.015,
            y0 + 0.01,
            y0 + 0.39,
            -0.75,
            0.72 + (rand() - 0.5) * 0.03,
          );
          x += w;
        }
      }
      kit.box(coping, -5, 5, 1.2, 1.4, -0.8, 0.8);
      for (const x of [-3, 2]) {
        kit.add(iron, new THREE.TorusGeometry(0.12, 0.022, 6, 16), [x, 0.95, 0.82]);
        kit.box(iron, x - 0.05, x + 0.05, 1.02, 1.12, 0.72, 0.8);
      }
      for (let y = 0.1; y < 1.4; y += 0.3) kit.box(iron, 3.6, 4.0, y, y + 0.03, 0.78, 0.82);
      kit.box(iron, 3.58, 3.62, 0, 1.4, 0.78, 0.84);
      kit.box(iron, 3.98, 4.02, 0, 1.4, 0.78, 0.84);
      break;
    }
    case "steamship": {
      // Small coastal steamer, 40 m: black hull with red boot-topping, white
      // superstructure, a funnel with a band, two masts and lifeboats.
      const black = plain("#24262a", 0.55, 0.2);
      const red = plain("#7a2b22", 0.7);
      const white = plain("#e6e1d5", 0.6);
      const deck = pbr("wood", "#8a6a48");
      kit.add(red, hullGeometry(40, 7.2, 1.2, 0.7), [0, 0, 0]);
      kit.add(black, hullGeometry(40.4, 7.4, 4.2, 0.7), [0, 1.2, 0], [0, 0, 0], [1, 1, 1]);
      kit.add(deck, hullGeometry(39.2, 6.9, 0.1, 0.7), [0, 5.32, 0]);
      kit.add(white, hullGeometry(40.6, 7.5, 0.25, 0.7), [0, 5.3, 0]);
      kit.box(white, -2.6, 2.6, 5.4, 8.0, -6, 4);
      kit.box(white, -2.0, 2.0, 8.0, 10.2, -3.5, 2.5);
      kit.box(plain("#2a2d33", 0.3), -2.02, 2.02, 9.2, 9.8, 2.2, 2.52); // bridge windows
      for (let z = -5.5; z < 3.6; z += 1.2) {
        kit.add(
          plain("#1e2024", 0.3),
          new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10),
          [2.62, 6.6, z],
          [0, 0, Math.PI / 2],
        );
        kit.add(
          plain("#1e2024", 0.3),
          new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10),
          [-2.62, 6.6, z],
          [0, 0, Math.PI / 2],
        );
      }
      kit.add(
        black,
        new THREE.CylinderGeometry(1.05, 1.15, 6.5, 20),
        [0, 13.2, -1.5],
        [-0.12, 0, 0],
      );
      kit.add(
        red,
        new THREE.CylinderGeometry(1.13, 1.13, 1.0, 20),
        [0, 13.6, -1.55],
        [-0.12, 0, 0],
      );
      for (const z of [13, -14]) {
        kit.cyl(plain("#6b5a44", 0.7), 0, 5.3, z, 0.12, 0.2, 13, 8);
        kit.box(plain("#6b5a44", 0.7), -2.2, 2.2, 14.5, 14.65, z - 0.07, z + 0.07);
        strut(kit, rope, [0, 18.2, z], [0, 5.5, z > 0 ? 19.5 : -19.5], 0.02);
      }
      strut(kit, rope, [0, 18.2, 13], [0, 18.2, -14], 0.015);
      for (const side of [-1, 1]) {
        kit.add(white, hullGeometry(4, 1.3, 0.6), [side * 2.9, 8.15, -5.5]);
        kit.box(iron, side * 2.9 - 0.05, side * 2.9 + 0.05, 7.9, 8.2, -7, -4);
      }
      break;
    }
    default:
      return null;
  }
  const built = kit.build();
  for (const e of extras) built.add(e);
  return built;
}
