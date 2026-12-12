// Kit de luz: el sol (y la luna) según la hora, el cielo, la niebla y las lámparas.
// luz.en(p) devuelve qué luces tocan un punto: el personaje la usa para iluminar las caras píxel a píxel.
import { THREE, V, clamp, lerp, ss, textura, brillo, rng } from './nucleo.js';
const C = h => new THREE.Color(h);
// paletas por hora (se interpolan). sol: color e intensidad; amb: cielo/suelo de la luz hemisférica
const CLAVES = [
  { h: 0,    cielo: ['#0b1030', '#1c2350', '#33406e'], niebla: '#1d2442', sol: '#9fb6ff', ks: .55, cieloAmb: '#4a5a9a', sueloAmb: '#20202e', ka: .55, noche: 1 },
  { h: 5.5,  cielo: ['#141a45', '#3b3c72', '#7a5a7e'], niebla: '#3c3a5e', sol: '#a8b8ff', ks: .5, cieloAmb: '#5a62a0', sueloAmb: '#2a2632', ka: .6, noche: .9 },
  { h: 7,    cielo: ['#4a5ea8', '#d88a8a', '#ffc58a'], niebla: '#e7a88e', sol: '#ff9a5a', ks: 2.2, cieloAmb: '#a6a8e0', sueloAmb: '#6a4a40', ka: .9, noche: .2 },
  { h: 9.5,  cielo: ['#4f8fe0', '#8fc0f0', '#e6f0ff'], niebla: '#c9dcf2', sol: '#fff0d0', ks: 3.1, cieloAmb: '#b8d4ff', sueloAmb: '#7a6a58', ka: 1.15, noche: 0 },
  { h: 13,   cielo: ['#3f86e6', '#86bff5', '#dcefff'], niebla: '#cfe2f6', sol: '#fffaf0', ks: 3.4, cieloAmb: '#c0dcff', sueloAmb: '#857460', ka: 1.2, noche: 0 },
  { h: 17,   cielo: ['#4a7ed0', '#9fb8e0', '#ffe2b0'], niebla: '#ead2b6', sol: '#ffd59a', ks: 3.0, cieloAmb: '#b8c8f0', sueloAmb: '#806a50', ka: 1.05, noche: 0 },
  { h: 19,   cielo: ['#2b2f6b', '#8a5a9a', '#ffb070'], niebla: '#e9a27a', sol: '#ff9a55', ks: 2.8, cieloAmb: '#9fa8f0', sueloAmb: '#6b4a3a', ka: .95, noche: .25 },
  { h: 20.5, cielo: ['#1a1e4e', '#5a3f7a', '#d0708a'], niebla: '#6a4a6e', sol: '#c88aff', ks: .9, cieloAmb: '#6a6ab0', sueloAmb: '#3a2a36', ka: .7, noche: .75 },
  { h: 22,   cielo: ['#0e1236', '#20285a', '#3c4678'], niebla: '#232a4c', sol: '#a8bcff', ks: .6, cieloAmb: '#505ea0', sueloAmb: '#22222e', ka: .58, noche: 1 },
  { h: 24,   cielo: ['#0b1030', '#1c2350', '#33406e'], niebla: '#1d2442', sol: '#9fb6ff', ks: .55, cieloAmb: '#4a5a9a', sueloAmb: '#20202e', ka: .55, noche: 1 },
];
function paleta(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < CLAVES.length - 2 && CLAVES[i + 1].h <= h) i++;
  const a = CLAVES[i], b = CLAVES[i + 1], k = ss((h - a.h) / (b.h - a.h)), mc = (x, y) => C(x).lerp(C(y), k);
  return { cielo: a.cielo.map((c, j) => mc(c, b.cielo[j])), niebla: mc(a.niebla, b.niebla), sol: mc(a.sol, b.sol), ks: lerp(a.ks, b.ks, k), cieloAmb: mc(a.cieloAmb, b.cieloAmb), sueloAmb: mc(a.sueloAmb, b.sueloAmb), ka: lerp(a.ka, b.ka, k), noche: lerp(a.noche, b.noche, k) };
}
// dirección de la luz principal: de día el sol (este → sur → oeste); de noche la luna
export function dirSol(h, giro = 0) {
  const dia = clamp((h - 6) / 14), elev = Math.sin(dia * Math.PI) * 1.05 + .12;
  const az = lerp(-1.25, 1.25, dia) + giro; // -: por la izquierda(-x), +: por la derecha
  if (h < 5.5 || h > 21) { const nz = .9, ny = .75; return V(.5, ny, -nz).normalize(); } // luna fija, alta y de contraluz suave
  const y = Math.max(.12, Math.sin(Math.min(elev, 1.2))), hz = Math.sqrt(1 - y * y);
  return V(Math.sin(az) * hz, y, -Math.cos(az) * hz * .9).normalize();
}

export class Luz {
  constructor(scene, { hora = 19, niebla = [14, 60], giro = 0 } = {}) {
    this.scene = scene; this.giro = giro; this.niebla = niebla; this.lamparas = [];
    this.hemi = new THREE.HemisphereLight('#9fb4ff', '#6b4a3a', 1); scene.add(this.hemi);
    this.sol = new THREE.DirectionalLight('#ffb070', 3); this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: .5, far: 80 }); this.sol.shadow.bias = -.0006; this.sol.shadow.normalBias = .02;
    scene.add(this.sol, this.sol.target);
    this.cieloCan = document.createElement('canvas'); this.cieloCan.width = 8; this.cieloCan.height = 256;
    this.cieloTex = new THREE.CanvasTexture(this.cieloCan); this.cieloTex.colorSpace = THREE.SRGBColorSpace; scene.background = this.cieloTex;
    scene.fog = new THREE.Fog('#e9a27a', ...niebla);
    // estrellas, disco del sol y luna (sprites lejanos que siguen a la cámara)
    const R = rng(77), n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, e = .15 + R() * 1.3; pos.set([Math.cos(a) * Math.cos(e) * 150, Math.sin(e) * 150, Math.sin(a) * Math.cos(e) * 150], i * 3); }
    const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.estrellas = new THREE.Points(gs, new THREE.PointsMaterial({ size: 1.1, map: brillo(), transparent: true, depthWrite: false, fog: false, color: '#fffbe8', sizeAttenuation: true }));
    this.disco = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color: '#fff2c8', transparent: true, depthWrite: false, fog: false }));
    this.luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(64, 64, x => { x.fillStyle = '#f3f0e0'; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.fillStyle = 'rgba(170,170,190,.5)'; for (const [a, b, r] of [[24, 26, 6], [38, 36, 4], [30, 42, 3]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }), transparent: true, depthWrite: false, fog: false }));
    scene.add(this.estrellas, this.disco, this.luna);
    this.set(hora);
  }
  // lámpara: luz puntual que se enciende de noche. Devuelve la PointLight.
  lampara(pos, color = '#ffb35c', k = 6, alcance = 7, siempre = false) {
    const pl = new THREE.PointLight(color, 0, alcance, 1.6); pl.position.copy(pos); this.scene.add(pl);
    this.lamparas.push({ pl, k, siempre, col: new THREE.Color(color), alcance }); return pl;
  }
  set(hora, t = 0) {
    this.hora = hora; const p = this.p = paleta(hora);
    const x = this.cieloCan.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#' + p.cielo[0].getHexString()); gr.addColorStop(.5, '#' + p.cielo[1].getHexString()); gr.addColorStop(.8, '#' + p.cielo[2].getHexString()); gr.addColorStop(1, '#' + p.cielo[2].clone().lerp(C('#ffffff'), .15).getHexString());
    x.fillStyle = gr; x.fillRect(0, 0, 8, 256); this.cieloTex.needsUpdate = true;
    this.scene.fog.color.copy(p.niebla);
    this.hemi.color.copy(p.cieloAmb); this.hemi.groundColor.copy(p.sueloAmb); this.hemi.intensity = p.ka;
    this.dir = dirSol(hora, this.giro); this.sol.color.copy(p.sol); this.sol.intensity = p.ks;
    this.noche = p.noche;
    for (const l of this.lamparas) l.pl.intensity = (l.siempre ? 1 : ss(p.noche * 1.4)) * l.k * (1 + Math.sin(t * 7 + l.pl.position.x * 3) * .04 + Math.sin(t * 13 + l.pl.position.z) * .03);
    this.estrellas.material.opacity = ss((p.noche - .4) / .6);
    return this;
  }
  // coloca sol y sombra alrededor de un punto de interés y los sprites lejanos alrededor de la cámara
  enfoca(p, cam) {
    this.sol.target.position.copy(p); this.sol.position.copy(p).addScaledVector(this.dir, 30);
    if (cam) { this.estrellas.position.copy(cam.position);
      const dsol = this.dir.clone(); this.disco.position.copy(cam.position).addScaledVector(dsol, 120); const s = 14 + (1 - dsol.y) * 10; this.disco.scale.set(s, s, 1);
      this.disco.material.color.copy(this.p.sol).lerp(C('#ffffff'), .3); this.disco.material.opacity = 1 - ss(this.noche * 1.3);
      this.luna.position.copy(cam.position).add(V(-40, 70, 90)); this.luna.scale.set(9, 9, 1); this.luna.material.opacity = ss((this.noche - .3) / .7); }
  }
  // luces que tocan un punto (para sombrear caras y manos en 2D)
  en(p) {
    const res = { dir: this.dir.clone(), sol: this.p.sol.clone().multiplyScalar(this.p.ks / 3), cielo: this.p.cieloAmb.clone().multiplyScalar(this.p.ka * .55), suelo: this.p.sueloAmb.clone().multiplyScalar(this.p.ka * .6), lamparas: [] };
    for (const l of this.lamparas) { if (l.pl.intensity < .05) continue; const d = l.pl.position.clone().sub(p), dist = d.length(); if (dist > l.alcance) continue;
      const k = l.pl.intensity / 6 * Math.pow(1 - dist / l.alcance, 1.6); res.lamparas.push({ dir: d.normalize(), col: l.col.clone().multiplyScalar(k * 1.3) }); }
    return res;
  }
}
