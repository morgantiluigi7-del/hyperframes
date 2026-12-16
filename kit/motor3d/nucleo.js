// Núcleo del motor 3D de Testigo del Pasado: renderer, capa 2D, utilidades, materiales cel shading.
// Regla de oro: todo es función de t (determinista). Nada de Math.random sin semilla ni estado entre fotogramas.
import * as THREE from 'three';
export { THREE };
export const W = 1080, H = 1920, TAU = Math.PI * 2, INK = '#1d1b1a';

// ---------- utilidades ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = k => (k = clamp(k), k * k * (3 - 2 * k));
export const sst = k => (k = clamp(k), k * k * k * (k * (k * 6 - 15) + 10)); // smootherstep
export const eio = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const eo = k => 1 - Math.pow(1 - clamp(k), 3);
export const ei = k => Math.pow(clamp(k), 3);
export const expo = k => (k = clamp(k), k === 1 ? 1 : 1 - Math.pow(2, -10 * k));
export const back = (k, s = 1.7) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };          // se pasa y vuelve
export const anticipa = (k, s = 1.5) => { k = clamp(k); const c = s * 1.525; return k < .5 ? (Math.pow(2 * k, 2) * ((c + 1) * 2 * k - c)) / 2 : (Math.pow(2 * k - 2, 2) * ((c + 1) * (k * 2 - 2) + c) + 2) / 2; };
export const muelle = (k, rebotes = 2.2, amort = 5) => { k = Math.max(0, k); return 1 - Math.exp(-amort * k) * Math.cos(rebotes * TAU * k); };
export const EASE = { lineal: k => clamp(k), suave: eio, sale: eo, entra: ei, rebote: back, anticipa, muelle, golpe: expo, sst };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const ruido = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }; // -1..1 suave
export const ruidoF = (x, oct = 3) => { let s = 0, a = 1, n = 0; for (let o = 0; o < oct; o++) { s += ruido(x * (1 << o) + o * 17.3) * a; n += a; a *= .5; } return s / n; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- lienzo: WebGL + capa 2D + composición final (con desenfoque de movimiento opcional) ----------
export function crearLienzo(el = document.getElementById('w')) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const capa = document.createElement('canvas'); capa.width = W; capa.height = H; const g = capa.getContext('2d');
  const final = document.createElement('canvas'); final.width = W; final.height = H; const f = final.getContext('2d');
  el.appendChild(final);
  // pinta(fn) dibuja un fotograma: fn(t) debe hacer renderer.render y dibujar en g. Con sub>1 promedia subfotogramas (desenfoque real).
  function pinta(fn, t, sub = 1, abre = 1 / 60) {
    f.globalCompositeOperation = 'source-over'; f.globalAlpha = 1;
    if (sub <= 1) { g.clearRect(0, 0, W, H); fn(t, 0, 1); f.drawImage(renderer.domElement, 0, 0); f.drawImage(capa, 0, 0); return; }
    for (let i = 0; i < sub; i++) { g.clearRect(0, 0, W, H); fn(t - abre * (1 - i / (sub - 1)), i, sub); f.globalAlpha = 1 / (i + 1); f.drawImage(renderer.domElement, 0, 0); f.drawImage(capa, 0, 0); }
    f.globalAlpha = 1;
  }
  return { renderer, g, capa, final, f, pinta };
}

// ---------- materiales cel shading y tinta ----------
export const gradiente = (() => { const d = new Uint8Array([70, 150, 215, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const cacheToon = new Map();
export function toon(color, extra = {}) {
  const k = typeof color === 'string' && !Object.keys(extra).length ? color : null;
  if (k && cacheToon.has(k)) return cacheToon.get(k);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradiente, ...extra }); if (k) cacheToon.set(k, m); return m;
}
export const tinta = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
export function conTinta(mesh, grosor = .03) {
  mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox, s = new THREE.Vector3(); b.getSize(s);
  const h = new THREE.Mesh(mesh.geometry, tinta);
  h.scale.set((s.x + 2 * grosor) / Math.max(s.x, 1e-3), (s.y + 2 * grosor) / Math.max(s.y, 1e-3), (s.z + 2 * grosor) / Math.max(s.z, 1e-3));
  mesh.add(h); return mesh;
}
export function malla(geo, mat, x = 0, y = 0, z = 0, linea = .025, sombra = true) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; if (linea) conTinta(m, linea); return m;
}
export const caja = (w, h, d, mat, x, y, z, linea = .025, sombra = true) => malla(new THREE.BoxGeometry(w, h, d), mat, x, y, z, linea, sombra);
export const cilindro = (r1, r2, h, mat, x, y, z, linea = .02, seg = 12) => malla(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, linea);
export const esfera = (r, mat, x, y, z, linea = .02) => malla(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, linea);
export function textura(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export const brillo = (() => { let t; return () => t || (t = textura(64, 64, x => { const gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); })); })();

// proyección a pantalla
export function proyector(cam) {
  const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
  const pxPorM = v => { const d = v.clone().applyMatrix4(cam.matrixWorldInverse).z; return H / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.max(.05, -d); };
  return { P, pxPorM };
}
