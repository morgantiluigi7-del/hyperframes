/**
 * Kit: collects transformed geometry per material and merges it, so a
 * building or a street made of thousands of pieces costs one draw call per
 * material. Materials flagged `userData.planar` get world-aligned metre UVs.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { planarUV } from "./materials";

/* ------------------------------------------------------------------------ */
/* Kit: collects transformed geometry per material and merges it.           */
/* ------------------------------------------------------------------------ */

export type V3 = [number, number, number];

export class Kit {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  add(
    m: THREE.Material,
    geom: THREE.BufferGeometry,
    pos: V3 = [0, 0, 0],
    rot: V3 = [0, 0, 0],
    scale: V3 = [1, 1, 1],
  ): void {
    const g = geom.index ? geom.toNonIndexed() : geom;
    for (const name of Object.keys(g.attributes))
      if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv)
      g.setAttribute(
        "uv",
        new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
      );
    g.clearGroups();
    this.e.set(rot[0], rot[1], rot[2]);
    this.q.setFromEuler(this.e);
    this.m4.compose(
      this.p.set(pos[0], pos[1], pos[2]),
      this.q,
      this.s.set(scale[0], scale[1], scale[2]),
    );
    g.applyMatrix4(this.m4);
    if (m.userData.planar) planarUV(g);
    let list = this.parts.get(m);
    if (!list) {
      list = [];
      this.parts.set(m, list);
    }
    list.push(g);
  }

  /** Axis-aligned box from min/max corners. */
  box(
    m: THREE.Material,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;
    if (w < 1e-3 || h < 1e-3 || d < 1e-3) return;
    this.add(m, new THREE.BoxGeometry(w, h, d), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  }

  /** Box from centre and size, optionally rotated. */
  boxC(m: THREE.Material, c: V3, size: V3, rot: V3 = [0, 0, 0]): void {
    this.add(m, new THREE.BoxGeometry(size[0], size[1], size[2]), c, rot);
  }

  /** Vertical cylinder standing on y0. */
  cyl(
    m: THREE.Material,
    x: number,
    y0: number,
    z: number,
    rTop: number,
    rBottom: number,
    h: number,
    seg = 8,
  ): void {
    this.add(m, new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1), [x, y0 + h / 2, z]);
  }

  /** Plane facing +z centred at c. */
  plane(m: THREE.Material, c: V3, w: number, h: number, rot: V3 = [0, 0, 0]): void {
    if (w < 1e-3 || h < 1e-3) return;
    this.add(m, new THREE.PlaneGeometry(w, h), c, rot);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, geoms] of this.parts) {
      const merged = mergeGeometries(geoms, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = !material.userData.noShadow;
      mesh.receiveShadow = true;
      if (material.userData.tintable) mesh.userData.tintable = true;
      if (material.userData.nightGlow) mesh.userData.nightGlow = material.userData.nightGlow;
      group.add(mesh);
      for (const g of geoms) g.dispose();
    }
    return group;
  }
}

/** Cached plain (untextured) standard material. */
const plainCache = new Map<string, THREE.MeshStandardMaterial>();
export function plain(
  color: string,
  roughness = 0.8,
  metalness = 0,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
  userData: Record<string, unknown> = {},
): THREE.MeshStandardMaterial {
  const key = JSON.stringify([color, roughness, metalness, extra, userData]);
  let m = plainCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    Object.assign(m.userData, userData);
    plainCache.set(key, m);
  }
  return m;
}
