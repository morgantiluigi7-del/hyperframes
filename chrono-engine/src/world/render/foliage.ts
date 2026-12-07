/**
 * Foliage cards shared by trees, bushes and hedges: clusters of small leaves
 * painted on transparent canvases (deterministic, generated once per variant).
 */
import * as THREE from "three";
import { seededRandom } from "../generators";

const cache = new Map<string, THREE.Texture>();

/** A cluster of small leaves on a transparent card. `hue` shifts the green (88 = acacia). */
export function leafClusterTexture(hue = 88, seed = 404, count = 260): THREE.Texture {
  const key = `${hue}:${seed}:${count}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rand = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const x = 128 + (rand() - 0.5) * 220 * Math.sqrt(rand());
    const y = 128 + (rand() - 0.5) * 220 * Math.sqrt(rand());
    const l = 0.24 + rand() * 0.22;
    g.fillStyle = `hsl(${hue + rand() * 30}, ${34 + rand() * 20}%, ${l * 100}%)`;
    g.beginPath();
    g.ellipse(x, y, 7 + rand() * 4, 3 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/** Alpha-tested, double-sided leaf material plus the depth material that makes its shadows leafy. */
export function leafMaterial(texture: THREE.Texture): {
  material: THREE.MeshStandardMaterial;
  depth: THREE.MeshDepthMaterial;
} {
  return {
    material: new THREE.MeshStandardMaterial({
      map: texture,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
    depth: new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: texture,
      alphaTest: 0.45,
    }),
  };
}
