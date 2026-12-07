/**
 * Builds a three.js object for each entity kind. The result carries
 * `userData.entityId` so the editor can pick it, and `userData.tintable`
 * meshes to which the entity material (colour tint, texture, roughness...)
 * is applied.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type {
  BuildingEntity,
  CharacterEntity,
  Entity,
  ImageEntity,
  MaterialSpec,
  RoomEntity,
  StreetEntity,
  TerrainEntity,
} from "../schema";
import { getAsset } from "../assets";
import { buildProp } from "./props";
import { buildDetailedBuilding } from "./buildingDetail";
import { paintCharacter } from "./characterArt";
import { buildDetailedStreet } from "./streetDetail";
import { Kit } from "./kit";
import { pbr, type PbrSurface } from "./materials";

export interface BuiltEntity {
  object: THREE.Object3D;
  lightAnchors: THREE.Vector3[];
  billboard?: THREE.Object3D;
}

function enableShadows(o: THREE.Object3D): void {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function markTint(m: THREE.Mesh): THREE.Mesh {
  m.userData.tintable = true;
  return m;
}

/* ------------------------------- building ------------------------------- */

function buildBuilding(e: BuildingEntity): BuiltEntity {
  const g = buildDetailedBuilding(e.params);
  return { object: g, lightAnchors: [] };
}

/* -------------------------------- street -------------------------------- */

function buildStreet(e: StreetEntity): BuiltEntity {
  const override = e.material.texture !== "none" ? e.material.texture : undefined;
  return { object: buildDetailedStreet(e.params, override), lightAnchors: [] };
}

/* --------------------------------- room --------------------------------- */

function buildRoom(e: RoomEntity): BuiltEntity {
  const p = e.params;
  const kit = new Kit();
  const wallKind: PbrSurface = e.material.texture !== "none" ? e.material.texture : "concrete";
  const isConcrete = wallKind === "concrete";
  const floorMat = pbr(isConcrete ? "concrete" : "wood", p.floorColor, {
    normalScale: isConcrete ? 1 : 0.8,
  });
  const wallMat = pbr(wallKind, p.wallColor, { normalScale: 0.8 });
  wallMat.userData.tintable = true;
  const trimMat = pbr(
    isConcrete ? "concrete" : "painted_wood",
    isConcrete ? "#77746c" : "#5a3d28",
    { normalScale: 0.4 },
  );
  const t = p.wallThickness;
  const W = p.width;
  const D = p.depth;
  kit.box(floorMat, -W / 2, W / 2, -0.1, 0, -D / 2, D / 2);
  type Side = "north" | "south" | "east" | "west";
  const walls: Array<{ side: Side; length: number }> = [
    { side: "north", length: W },
    { side: "south", length: W },
    { side: "west", length: D },
    { side: "east", length: D },
  ];
  // Place a wall-aligned box: `a..b` along the wall, `y0..y1` up, `i0..i1` across (0 = inner face, + = outward).
  const wallBox = (
    side: Side,
    m: THREE.Material,
    a: number,
    b: number,
    y0: number,
    y1: number,
    i0: number,
    i1: number,
  ) => {
    switch (side) {
      case "north":
        kit.box(m, a - W / 2, b - W / 2, y0, y1, -D / 2 - i1, -D / 2 - i0);
        break;
      case "south":
        kit.box(m, a - W / 2, b - W / 2, y0, y1, D / 2 + i0, D / 2 + i1);
        break;
      case "west":
        kit.box(m, -W / 2 - i1, -W / 2 - i0, y0, y1, a - D / 2, b - D / 2);
        break;
      case "east":
        kit.box(m, W / 2 + i0, W / 2 + i1, y0, y1, a - D / 2, b - D / 2);
        break;
    }
  };
  for (const wall of walls) {
    const horizontal = wall.side === "north" || wall.side === "south";
    const ext = horizontal ? t : 0; // north/south walls cover the corners
    const doors = p.doors.filter((d) => d.wall === wall.side).sort((a, b) => a.offset - b.offset);
    let cursor = -ext;
    const end = wall.length + ext;
    const solid = (a: number, b: number) => {
      wallBox(wall.side, wallMat, a, b, 0, p.height, 0, t);
      // skirting board along the inner face
      wallBox(wall.side, trimMat, Math.max(a, 0), Math.min(b, wall.length), 0, 0.14, -0.025, 0);
    };
    for (const d of doors) {
      const a = wall.length / 2 + d.offset - d.width / 2;
      const b = a + d.width;
      solid(cursor, a);
      wallBox(wall.side, wallMat, a, b, d.height, p.height, 0, t);
      // door frame (architrave both faces + reveal lining)
      for (const [i0, i1] of [
        [-0.04, 0],
        [t, t + 0.04],
      ]) {
        wallBox(wall.side, trimMat, a - 0.1, a, 0, d.height + 0.1, i0, i1);
        wallBox(wall.side, trimMat, b, b + 0.1, 0, d.height + 0.1, i0, i1);
        wallBox(wall.side, trimMat, a - 0.1, b + 0.1, d.height, d.height + 0.1, i0, i1);
      }
      wallBox(wall.side, trimMat, a, b, d.height - 0.03, d.height, 0, t);
      cursor = b;
    }
    solid(cursor, end);
    // cornice moulding under the ceiling
    if (p.ceiling) wallBox(wall.side, trimMat, 0, wall.length, p.height - 0.12, p.height, -0.06, 0);
  }
  const g = kit.build();
  if (p.ceiling) {
    const ceilKit = new Kit();
    const ceilMat = pbr("concrete", isConcrete ? "#8a877f" : "#d8d1c2", { normalScale: 0.6 });
    ceilKit.box(ceilMat, -W / 2 - t, W / 2 + t, p.height, p.height + 0.15, -D / 2 - t, D / 2 + t);
    // beams / ribs
    const beam = isConcrete ? ceilMat : pbr("wood", "#5b3e27");
    for (let x = -W / 2 + 1.2; x < W / 2 - 0.4; x += 1.6)
      ceilKit.box(beam, x - 0.11, x + 0.11, p.height - 0.24, p.height, -D / 2, D / 2);
    const ceil = ceilKit.build();
    ceil.traverse((o) => {
      o.userData.isCeiling = true;
    });
    ceil.userData.isCeiling = true;
    g.add(ceil);
  }
  return { object: g, lightAnchors: [] };
}

/* -------------------------------- terrain -------------------------------- */

function buildTerrain(e: TerrainEntity): BuiltEntity {
  const p = e.params;
  const surface: PbrSurface =
    e.material.texture !== "none" ? e.material.texture : p.surface === "none" ? "dirt" : p.surface;
  const kit = new Kit();
  const water = surface === "water";
  const m = water
    ? pbr("water", p.color, { normalScale: 0.6, roughness: 1, metalness: 0.1 })
    : pbr(surface, p.color, { normalScale: 1.2 });
  m.userData.tintable = true;
  // Water is a thin sheet just above the ground plane (quays and piers stand above it).
  if (water) kit.box(m, -p.width / 2, p.width / 2, 0, 0.02, -p.depth / 2, p.depth / 2);
  else kit.box(m, -p.width / 2, p.width / 2, 0, 0.06, -p.depth / 2, p.depth / 2);
  const g = kit.build();
  g.traverse((o) => {
    o.castShadow = false;
  });
  return { object: g, lightAnchors: [] };
}

/* ------------------------------- character ------------------------------- */

const characterCache = new Map<string, THREE.Texture>();

/** Painted 1910s-1930s character (256x640 canvas); the plane is 1:2.5 (w:h). */
export function characterTexture(assetId: string, color: string): THREE.Texture {
  const key = `${assetId}:${color}`;
  const hit = characterCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 640;
  paintCharacter(c.getContext("2d")!, assetId, color);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  characterCache.set(key, t);
  return t;
}

function buildCharacter(e: CharacterEntity, onTexture: (t: THREE.Texture) => void): BuiltEntity {
  const p = e.params;
  const g = new THREE.Group();
  const width = p.height * 0.4;
  const geom = new THREE.PlaneGeometry(width, p.height);
  geom.translate(0, p.height / 2, 0);
  const material = new THREE.MeshStandardMaterial({
    map: characterTexture(p.assetId, p.color),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const plane = markTint(new THREE.Mesh(geom, material));
  plane.castShadow = true;
  const depth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: material.map,
    alphaTest: 0.5,
  });
  plane.customDepthMaterial = depth;
  if (p.imageUri) {
    new THREE.TextureLoader().load(p.imageUri, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      material.map = t;
      material.needsUpdate = true;
      depth.map = t; // the shadow follows the image's own silhouette
      depth.needsUpdate = true;
      onTexture(t);
    });
  }
  g.add(plane);
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(width * 0.6, 20),
    new THREE.MeshBasicMaterial({
      color: "#000000",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  g.add(blob);
  return { object: g, lightAnchors: [], billboard: plane };
}

/* --------------------------------- image --------------------------------- */

let placeholder: THREE.Texture | null = null;
/** Grey checkerboard shown while an image loads (or if it fails to). */
function placeholderTexture(): THREE.Texture {
  if (placeholder) return placeholder;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? "#8a8a8a" : "#b5b5b5";
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  placeholder = new THREE.CanvasTexture(c);
  placeholder.colorSpace = THREE.SRGBColorSpace;
  return placeholder;
}

const imageCache = new Map<string, Promise<THREE.Texture>>();
function loadImageTexture(uri: string): Promise<THREE.Texture> {
  let hit = imageCache.get(uri);
  if (!hit) {
    hit = new Promise((resolve, reject) => {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        uri,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          resolve(t);
        },
        undefined,
        reject,
      );
    });
    imageCache.set(uri, hit);
    hit.catch(() => imageCache.delete(uri));
  }
  return hit;
}

/**
 * An image placed in the world. Cut-outs and panels use alpha testing so a PNG
 * with transparency casts a shadow of its own silhouette; ground decals blend
 * softly over the floor.
 */
function buildImage(e: ImageEntity, onTexture: () => void): BuiltEntity {
  const p = e.params;
  const g = new THREE.Group();
  const ground = p.mode === "ground";
  const geom = new THREE.PlaneGeometry(p.width, p.height);
  if (ground) {
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, 0.02, 0);
  } else geom.translate(0, p.height / 2, 0);
  const material = new THREE.MeshStandardMaterial({
    map: placeholderTexture(),
    side: THREE.DoubleSide,
    roughness: 0.9,
    ...(ground
      ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }
      : { alphaTest: 0.5 }),
  });
  const plane = markTint(new THREE.Mesh(geom, material));
  plane.name = "image";
  plane.castShadow = !ground;
  plane.receiveShadow = true;
  const depth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: material.map,
    alphaTest: 0.5,
  });
  if (!ground) plane.customDepthMaterial = depth;
  g.add(plane);
  loadImageTexture(p.uri).then(
    (t) => {
      material.map = t;
      material.needsUpdate = true;
      depth.map = t;
      depth.needsUpdate = true;
      onTexture();
    },
    () => console.warn(`[chrono] no se pudo cargar la imagen de ${e.id}`),
  );
  return { object: g, lightAnchors: [], billboard: p.mode === "billboard" ? plane : undefined };
}

/* --------------------------------- model --------------------------------- */

const gltfLoader = new GLTFLoader();

function buildModel(uri: string, onLoaded: () => void): BuiltEntity {
  const g = new THREE.Group();
  const placeholder = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: "#4aa3ff", wireframe: true }),
  );
  placeholder.position.y = 0.5;
  g.add(placeholder);
  gltfLoader.load(
    uri,
    (gltf) => {
      g.remove(placeholder);
      enableShadows(gltf.scene);
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.userData.tintable = true;
      });
      g.add(gltf.scene);
      onLoaded();
    },
    undefined,
    () => {
      (placeholder.material as THREE.MeshBasicMaterial).color.set("#ff3355");
    },
  );
  return { object: g, lightAnchors: [] };
}

/* ------------------------------- dispatcher ------------------------------- */

export function buildEntity(e: Entity, onAsyncChange: () => void): BuiltEntity {
  let built: BuiltEntity;
  switch (e.kind) {
    case "building":
      built = buildBuilding(e);
      break;
    case "street":
      built = buildStreet(e);
      break;
    case "room":
      built = buildRoom(e);
      break;
    case "terrain":
      built = buildTerrain(e);
      break;
    case "object": {
      const prop = buildProp(e.params.assetId);
      prop.object.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.userData.tintable = true;
      });
      built = {
        object: prop.object,
        lightAnchors: getAsset(e.params.assetId)?.emitsLight ? prop.lightAnchors : [],
      };
      break;
    }
    case "character":
      built = buildCharacter(e, onAsyncChange);
      break;
    case "model":
      built = buildModel(e.params.uri, onAsyncChange);
      break;
    case "image":
      built = buildImage(e, onAsyncChange);
      break;
    case "group":
    default:
      built = { object: new THREE.Group(), lightAnchors: [] };
  }
  applyMaterial(built.object, e.material);
  return built;
}

/** Applies the entity material (tint, roughness, metalness, emissive, opacity) to tintable meshes. */
export function applyMaterial(root: THREE.Object3D, m: MaterialSpec): void {
  const tint = new THREE.Color(m.color);
  const isDefault =
    m.color.toLowerCase() === "#ffffff" &&
    m.roughness === 0.85 &&
    m.metalness === 0 &&
    m.emissiveIntensity === 0 &&
    m.opacity === 1;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.userData.tintable) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = list.map((orig) => {
      const sm = orig as THREE.MeshStandardMaterial;
      if (!sm.isMeshStandardMaterial) return orig;
      if (!sm.userData.baseColor) sm.userData.baseColor = `#${sm.color.getHexString()}`;
      if (isDefault) return sm;
      const copy = sm.clone();
      copy.userData = { ...sm.userData };
      copy.color.set(sm.userData.baseColor as string).multiply(tint);
      copy.roughness = m.roughness;
      copy.metalness = m.metalness;
      if (m.emissiveIntensity > 0) {
        copy.emissive.set(m.emissive);
        copy.emissiveIntensity = m.emissiveIntensity;
      }
      copy.opacity = m.opacity;
      copy.transparent = m.opacity < 1;
      return copy;
    });
    mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
}
