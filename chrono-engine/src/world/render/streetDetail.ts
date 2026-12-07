/**
 * Detailed streets: setts or asphalt with puddles, sunken sett gutters,
 * chamfered granite curbs, flagstone sidewalks, cast-iron manholes and storm
 * drains, grooved tram rails set in granite, and for tram streets the overhead
 * line (poles with finials, span wires, hangers and contact wires). Litter and
 * leaves are scattered deterministically. The street runs along local z.
 */
import * as THREE from "three";
import type { StreetParams } from "../schema";
import { seededRandom } from "../generators";
import { Kit, plain } from "./kit";
import { pbr, type PbrSurface } from "./materials";

const texCache = new Map<string, THREE.Texture>();

function manholeTexture(): THREE.Texture {
  const hit = texCache.get("manhole");
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2a2826";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#4a4642";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 118, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 4;
  for (const r of [96, 60]) {
    g.beginPath();
    g.arc(128, 128, r, 0, Math.PI * 2);
    g.stroke();
  }
  // radial waffle pattern
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60);
    g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
    g.stroke();
  }
  for (let x = 84; x <= 172; x += 14) {
    g.beginPath();
    g.moveTo(x, 84);
    g.lineTo(x, 172);
    g.stroke();
  }
  g.fillStyle = "#56514b";
  g.font = "bold 22px Georgia, serif";
  g.textAlign = "center";
  g.fillText("SANEAMIENTO", 128, 74);
  g.fillText("1912", 128, 198);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set("manhole", t);
  return t;
}

function litterTexture(kind: "paper" | "leaf"): THREE.Texture {
  const hit = texCache.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  if (kind === "paper") {
    g.fillStyle = "#e9e2cf";
    g.beginPath();
    g.moveTo(6, 10);
    g.lineTo(58, 4);
    g.lineTo(54, 58);
    g.lineTo(10, 54);
    g.fill();
    g.fillStyle = "rgba(40,30,20,0.55)";
    for (let y = 16; y < 50; y += 6) g.fillRect(14, y, 34, 2);
  } else {
    g.fillStyle = "#8a5a26";
    g.beginPath();
    g.ellipse(32, 32, 26, 12, 0.6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#5a3a16";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(12, 46);
    g.lineTo(52, 18);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(kind, t);
  return t;
}

export function buildDetailedStreet(p: StreetParams, surfaceOverride?: PbrSurface): THREE.Group {
  const kit = new Kit();
  const extras = new THREE.Group();
  const rand = seededRandom(Math.round(p.length * 131 + p.roadWidth * 17));
  const L = p.length;
  const RW = p.roadWidth;
  const SW = p.sidewalkWidth;
  const surface: PbrSurface =
    surfaceOverride ??
    (p.surface === "asphalt" ? "asphalt" : p.surface === "dirt" ? "dirt" : "cobblestone");
  const roadColor = surface === "asphalt" ? "#4b4b4d" : surface === "dirt" ? "#8f7a5c" : "#8d867c";
  const road = pbr(surface, roadColor, { normalScale: surface === "cobblestone" ? 1.4 : 1 });
  road.userData.tintable = true;
  const setts = pbr("cobblestone", "#6f6a62", { normalScale: 1.2 });
  const granite = pbr("granite", "#97928a");
  const flags = pbr("sidewalk", "#b4ab9c");
  const iron = plain("#1d1f21", 0.45, 0.75);
  const rail = plain("#9a9c9e", 0.28, 0.9);
  const groove = plain("#141210", 0.9, 0.2);

  const top = 0.1;
  kit.box(road, -RW / 2, RW / 2, 0, top, -L / 2, L / 2);

  if (SW > 0) {
    const curbH = 0.24;
    for (const side of [-1, 1]) {
      // gutter of darker setts, slightly sunk
      const g0 = RW / 2 - 0.4;
      kit.box(
        setts,
        side < 0 ? -RW / 2 : g0,
        side < 0 ? -g0 : RW / 2,
        0,
        top - 0.012,
        -L / 2,
        L / 2,
      );
      // chamfered granite curb
      const prof = new THREE.Shape();
      prof.moveTo(0, 0);
      prof.lineTo(0.24, 0);
      prof.lineTo(0.24, curbH);
      prof.lineTo(0.045, curbH);
      prof.lineTo(0, curbH - 0.045);
      prof.closePath();
      const curb = new THREE.ExtrudeGeometry(prof, { depth: L, bevelEnabled: false });
      if (side > 0) kit.add(granite, curb, [RW / 2, 0, -L / 2]);
      else kit.add(granite, curb, [-RW / 2, 0, L / 2], [0, Math.PI, 0]);
      // curb joints
      for (let z = -L / 2 + 1.1; z < L / 2; z += 1.1)
        kit.box(
          groove,
          side < 0 ? -RW / 2 - 0.24 : RW / 2,
          side < 0 ? -RW / 2 : RW / 2 + 0.24,
          curbH - 0.004,
          curbH + 0.001,
          z - 0.006,
          z + 0.006,
        );
      // flagstone sidewalk
      kit.box(
        flags,
        side < 0 ? -RW / 2 - SW : RW / 2 + 0.24,
        side < 0 ? -RW / 2 - 0.24 : RW / 2 + SW,
        0,
        curbH,
        -L / 2,
        L / 2,
      );
      // storm drains in the gutter
      for (let z = -L / 2 + 6 + rand() * 3; z < L / 2 - 2; z += 12 + rand() * 4) {
        const x = side * (RW / 2 - 0.2);
        kit.box(groove, x - 0.17, x + 0.17, top - 0.02, top - 0.008, z - 0.28, z + 0.28);
        for (let k = -3; k <= 3; k++)
          kit.box(
            iron,
            x - 0.17,
            x + 0.17,
            top - 0.012,
            top - 0.002,
            z + k * 0.08 - 0.018,
            z + k * 0.08 + 0.018,
          );
        kit.box(iron, x - 0.19, x - 0.15, top - 0.012, top, z - 0.3, z + 0.3);
        kit.box(iron, x + 0.15, x + 0.19, top - 0.012, top, z - 0.3, z + 0.3);
        // matching kerb inlet
        const xi = side * (RW / 2 + 0.005);
        kit.box(groove, xi - 0.01, xi + 0.01, top, top + 0.09, z - 0.3, z + 0.3);
      }
    }
  }

  // manholes
  const lid = new THREE.MeshStandardMaterial({
    map: manholeTexture(),
    roughness: 0.55,
    metalness: 0.6,
  });
  for (let z = -L / 2 + 8 + rand() * 4; z < L / 2 - 4; z += 16 + rand() * 6) {
    const x = (rand() - 0.5) * RW * 0.4;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.016, 32), [
      plain("#2a2826", 0.6, 0.6),
      lid,
      plain("#2a2826", 0.6, 0.6),
    ]);
    m.position.set(x, top + 0.004, z);
    m.receiveShadow = true;
    extras.add(m);
    kit.cyl(granite, x, top - 0.01, z, 0.5, 0.5, 0.016, 24);
  }

  if (p.tramTracks) {
    for (const offset of [-1.6, 1.6]) {
      // granite edging band either side of the track
      kit.box(granite, offset - 0.95, offset - 0.8, top - 0.01, top + 0.004, -L / 2, L / 2);
      kit.box(granite, offset + 0.8, offset + 0.95, top - 0.01, top + 0.004, -L / 2, L / 2);
      for (const r of [-0.72, 0.72]) {
        const x = offset + r;
        kit.box(rail, x - 0.035, x + 0.035, top - 0.01, top + 0.012, -L / 2, L / 2);
        kit.box(
          groove,
          x + Math.sign(r) * -0.06 - 0.02,
          x + Math.sign(r) * -0.06 + 0.02,
          top - 0.01,
          top + 0.006,
          -L / 2,
          L / 2,
        );
        kit.box(
          rail,
          x + Math.sign(r) * -0.09 - 0.012,
          x + Math.sign(r) * -0.09 + 0.012,
          top - 0.01,
          top + 0.01,
          -L / 2,
          L / 2,
        );
      }
    }
    // overhead line
    if (SW > 0) {
      const poleX = RW / 2 + 0.55;
      const wireY = 6.0;
      const spanY = 6.55;
      const poleMat = plain("#2b3a2f", 0.55, 0.5);
      const wire = plain("#3a3633", 0.5, 0.8);
      const step = 22;
      const zs: number[] = [];
      for (let z = -L / 2 + 4; z <= L / 2 - 2; z += step) zs.push(z);
      for (const z of zs) {
        for (const side of [-1, 1]) {
          const x = side * poleX;
          kit.cyl(poleMat, x, 0.24, z, 0.085, 0.13, 7.3, 12);
          kit.cyl(poleMat, x, 0.24, z, 0.19, 0.2, 0.9, 12);
          kit.cyl(poleMat, x, 1.14, z, 0.14, 0.19, 0.18, 12);
          for (const y of [2.8, 5.2]) kit.cyl(poleMat, x, y, z, 0.11, 0.11, 0.08, 12);
          kit.cyl(poleMat, x, 7.54, z, 0.03, 0.1, 0.16, 10);
          kit.add(poleMat, new THREE.SphereGeometry(0.08, 10, 8), [x, 7.75, z]);
          kit.add(poleMat, new THREE.ConeGeometry(0.04, 0.22, 8), [x, 7.92, z]);
          // insulator on the span wire
          kit.cyl(plain("#e8e2d2", 0.3), x - side * 0.6, spanY - 0.06, z, 0.03, 0.03, 0.12, 8);
        }
        kit.add(
          wire,
          new THREE.CylinderGeometry(0.008, 0.008, poleX * 2, 4),
          [0, spanY, z],
          [0, 0, Math.PI / 2],
        );
        for (const offset of [-1.6, 1.6]) {
          kit.add(wire, new THREE.CylinderGeometry(0.006, 0.006, spanY - wireY, 4), [
            offset,
            (spanY + wireY) / 2,
            z,
          ]);
          kit.boxC(iron, [offset, wireY + 0.03, z], [0.06, 0.05, 0.12]);
        }
      }
      for (const offset of [-1.6, 1.6]) {
        kit.add(
          wire,
          new THREE.CylinderGeometry(0.007, 0.007, L, 4),
          [offset, wireY, 0],
          [Math.PI / 2, 0, 0],
        );
        kit.add(
          wire,
          new THREE.CylinderGeometry(0.005, 0.005, L, 4),
          [offset, wireY + 0.32, 0],
          [Math.PI / 2, 0, 0],
        );
        for (let z = -L / 2 + 1; z < L / 2; z += 2.5)
          kit.add(wire, new THREE.CylinderGeometry(0.003, 0.003, 0.32, 3), [
            offset,
            wireY + 0.16,
            z,
          ]);
      }
    }
  }

  // litter and leaves (deterministic)
  const paper = new THREE.MeshStandardMaterial({
    map: litterTexture("paper"),
    alphaTest: 0.5,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const leaf = new THREE.MeshStandardMaterial({
    map: litterTexture("leaf"),
    alphaTest: 0.5,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const count = Math.round(L * 0.9);
  const litter = new Kit();
  for (let k = 0; k < count; k++) {
    const isLeaf = rand() < 0.65;
    const onWalk = SW > 0 && rand() < 0.55;
    const side = rand() < 0.5 ? -1 : 1;
    const x = onWalk
      ? side * (RW / 2 + 0.3 + rand() * (SW - 0.4))
      : side * (RW / 2 - rand() * (rand() < 0.7 ? 0.5 : RW / 2));
    const y = (onWalk ? 0.24 : top) + 0.004 + rand() * 0.004;
    const s = isLeaf ? 0.09 + rand() * 0.06 : 0.16 + rand() * 0.1;
    litter.plane(isLeaf ? leaf : paper, [x, y, (rand() - 0.5) * L * 0.96], s, s, [
      -Math.PI / 2 + (rand() - 0.5) * 0.2,
      0,
      rand() * Math.PI * 2,
    ]);
  }
  const litterGroup = litter.build();
  litterGroup.traverse((o) => {
    o.castShadow = false;
  });

  const group = kit.build();
  group.add(extras, litterGroup);
  return group;
}
