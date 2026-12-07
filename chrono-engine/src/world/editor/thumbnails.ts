/**
 * Real asset thumbnails: each library entry is created through the same
 * operation API and drawn by the same entity builders the viewport uses.
 */
import * as THREE from "three";
import type { AssetDef } from "../assets";
import { ChronoWorldAPI } from "../api";
import { WorldDocument } from "../document";
import { createEmptyProject } from "../project";
import { buildEntity } from "../render/entities";

let renderer: THREE.WebGLRenderer | null = null;
const cache = new Map<string, string>();

function scratchEntity(asset: AssetDef) {
  const api = new ChronoWorldAPI(
    new WorldDocument(createEmptyProject({ id: "thumb", name: "thumb" })),
    { source: "system" },
  );
  const id =
    asset.kind === "building"
      ? api.createBuilding({ assetId: asset.id })
      : asset.kind === "street"
        ? api.createStreet({ assetId: asset.id, length: Math.min(asset.street?.length ?? 20, 20) })
        : asset.kind === "room"
          ? api.createRoom({
              assetId: asset.id,
              ceiling: false,
              depth: Math.min(asset.room?.depth ?? 8, 8),
            })
          : asset.kind === "character"
            ? api.createCharacter({ assetId: asset.id })
            : api.createObject({ assetId: asset.id });
  return api.entity(id)!;
}

export function renderThumbnail(asset: AssetDef, size = 160): string {
  const hit = cache.get(asset.id);
  if (hit) return hit;
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(size, size * 0.75);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#e8f0ff", "#5b5144", 1.6));
  const sun = new THREE.DirectionalLight("#fff1dc", 2.2);
  sun.position.set(5, 8, 6);
  scene.add(sun);
  const built = buildEntity(scratchEntity(asset), () => undefined);
  if (asset.kind === "character") built.billboard?.rotation.set(0, 0, 0);
  scene.add(built.object);
  const box = new THREE.Box3().setFromObject(built.object);
  const center = box.getCenter(new THREE.Vector3());
  const sizeV = box.getSize(new THREE.Vector3());
  const radius = Math.max(sizeV.x, sizeV.y, sizeV.z) * 0.75 + 0.1;
  const camera = new THREE.PerspectiveCamera(35, 4 / 3, 0.01, 1000);
  const dir =
    asset.kind === "character" ? new THREE.Vector3(0, 0.15, 1) : new THREE.Vector3(1, 0.75, 1.3);
  camera.position
    .copy(center)
    .add(dir.normalize().multiplyScalar(radius / Math.tan((35 * Math.PI) / 360)));
  camera.lookAt(center);
  renderer.setClearColor("#2a2d33", 1);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  cache.set(asset.id, url);
  return url;
}
