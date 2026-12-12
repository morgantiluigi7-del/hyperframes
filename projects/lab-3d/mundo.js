// Prueba de 8 s · método "mundo 3D + Testigo 2D sobre esqueleto 3D + cel shading".
// Todo depende de t (determinista): window.render(t).
import * as THREE from 'three';
import { EXPR, mezcla, cara } from './caras.js';

const W = 1080, H = 1920, TAU = Math.PI * 2;
const q = new URLSearchParams(location.search);
const wrap = document.getElementById('w');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
wrap.appendChild(renderer.domElement);
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; wrap.appendChild(ov); const g = ov.getContext('2d');

// ---------- utilidades ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = k => k * k * (3 - 2 * k);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const lerp = (a, b, k) => a + (b - a) * k;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(1935);
const INK = '#1d1b1a';

// cel shading: 3 tonos duros
const grad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
const tinta = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
// contorno de tinta: casco invertido algo mayor (vale para cajas, cilindros y esferas centrados)
function conTinta(mesh, grosor = .03) {
  mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox, s = new THREE.Vector3(); b.getSize(s);
  const h = new THREE.Mesh(mesh.geometry, tinta); h.scale.set((s.x + 2 * grosor) / Math.max(s.x, 1e-3), (s.y + 2 * grosor) / Math.max(s.y, 1e-3), (s.z + 2 * grosor) / Math.max(s.z, 1e-3));
  mesh.add(h); return mesh;
}
function caja(w, h, d, mat, x, y, z, linea = .025, sombra = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? toon(mat) : mat);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; if (linea) conTinta(m, linea); return m;
}
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- escena, cielo de atardecer, sol ----------
const scene = new THREE.Scene();
scene.background = lienzo(16, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b2f6b'); gr.addColorStop(.45, '#8a5a9a'); gr.addColorStop(.72, '#f08a5d'); gr.addColorStop(1, '#ffd29a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
scene.fog = new THREE.Fog('#e9a27a', 14, 60);
const cam = new THREE.PerspectiveCamera(42, W / H, .05, 200);
scene.add(new THREE.HemisphereLight('#9fb4ff', '#6b4a3a', 1.1));
const sol = new THREE.DirectionalLight('#ffb070', 3.2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 60 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .02;
scene.add(sol, sol.target);
const SOL_DIR = new THREE.Vector3(-1, .55, -.8).normalize(); // de dónde viene la luz (atardecer bajo, por la izquierda y el fondo)

// ---------- suelo: adoquines con nieve ----------
const adoq = lienzo(512, 512, (x, w, h) => { const r = rng(7); x.fillStyle = '#6d6a72'; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let k = (y / 32 % 2) * 22; k < w + 44; k += 44) { x.beginPath(); x.ellipse(k, y + 16, 19, 13, 0, 0, TAU); x.fillStyle = ['#8a8790', '#7e7b85', '#938f97'][r() * 3 | 0]; x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 90; i++) { x.beginPath(); x.ellipse(r() * w, r() * h, 4 + r() * 12, 2 + r() * 5, r() * 3, 0, TAU); x.fill(); } });
adoq.wrapS = adoq.wrapT = THREE.RepeatWrapping; adoq.repeat.set(3.7, 60);
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 110), toon('#ffffff', { map: adoq })); suelo.rotation.x = -Math.PI / 2; suelo.position.z = -5; suelo.receiveShadow = true; scene.add(suelo);
for (const s of [-1, 1]) { // aceras con bordillo
  scene.add(caja(1.3, .14, 110, '#c9bfae', s * 3.25, .07, -5, .02));
  const nieveAc = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 110), toon('#f4f6ff')); nieveAc.rotation.x = -Math.PI / 2; nieveAc.position.set(s * 3.3, .142, -5); nieveAc.receiveShadow = true; scene.add(nieveAc);
}

// ---------- casas del Madrid de 1935 ----------
const COLORES = ['#e3b77c', '#d98f6a', '#e8d3a6', '#c9876a', '#e6c08e', '#b9a07c'];
const humos = [];
function casa(z, lado, w, pisos, col) {
  const g0 = new THREE.Group(), h = 1.0 + pisos * 1.35, x = lado * (3.9 + .7);
  g0.position.set(x, 0, z); scene.add(g0);
  const cuerpo = caja(1.4, h, w, col, 0, h / 2, 0, .035); g0.add(cuerpo);
  g0.add(caja(1.5, .14, w + .1, '#f1e6cf', 0, h, 0, .02)); // cornisa
  // tejado a dos aguas con nieve
  const tej = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, w + .2, 3, 1), toon('#b5553a')); tej.rotation.set(-Math.PI / 2, 0, 0); tej.scale.set(.85, 1, .6); tej.position.set(0, h + .3, 0); tej.castShadow = true; conTinta(tej, .03); g0.add(tej);
  const niev = caja(1.2, .08, w + .15, '#f6f8ff', 0, h + .55, 0, .02); g0.add(niev);
  const chim = caja(.3, .7, .3, '#9c5a45', 0, h + .6, w * .25, .025); g0.add(chim); humos.push(new THREE.Vector3(x, h + 1.0, z + w * .25));
  // ventanas, balcones, puerta (cara que mira a la calle: -lado en x)
  const fx = -lado * .71;
  for (let p = 0; p < pisos; p++) for (let i = 0; i < Math.max(1, Math.round(w / 1.6)); i++) {
    const n = Math.max(1, Math.round(w / 1.6)), zz = -w / 2 + (i + .5) * w / n, yy = 1.3 + p * 1.35 + (p === 0 ? .1 : 0);
    if (p === 0 && i === 0) { g0.add(caja(.06, 1.15, .65, '#3d5b3a', fx, .6, zz, .02)); g0.add(caja(.08, .1, .8, '#f1e6cf', fx, 1.22, zz, .015)); continue; }
    const luz = R() < .55;
    const vid = new THREE.Mesh(new THREE.PlaneGeometry(.5, .75), new THREE.MeshBasicMaterial({ color: luz ? '#ffcf7a' : '#3b3f6e' }));
    vid.rotation.y = -lado * Math.PI / 2; vid.position.set(fx - lado * .005, yy, zz); g0.add(vid);
    g0.add(caja(.05, .86, .08, '#f1e6cf', fx, yy, zz - .29, .012, false), caja(.05, .86, .08, '#f1e6cf', fx, yy, zz + .29, .012, false), caja(.05, .08, .66, '#f1e6cf', fx, yy + .42, zz, .012, false));
    if (p > 0 && R() < .6) { // balcón de forja
      g0.add(caja(.4, .06, .9, '#d8cbb4', fx - lado * .2, yy - .4, zz, .015));
      for (let b = -4; b <= 4; b++) g0.add(caja(.02, .32, .02, INK === '' ? '#000' : '#26232a', fx - lado * .38, yy - .22, zz + b * .1, 0, false));
      g0.add(caja(.03, .03, .9, '#26232a', fx - lado * .38, yy - .05, zz, 0, false));
    } else g0.add(caja(.14, .05, .62, '#f1e6cf', fx - lado * .06, yy - .42, zz, .012)); // alféizar
    if (luz && R() < .5) { const n2 = caja(.05, .5, .1, '#f4f6ff', fx - lado * .07, yy - .44, zz, 0, false); n2.scale.set(1, .12, 5.5); g0.add(n2); }
  }
  return g0;
}
for (const lado of [-1, 1]) { let z = 45; let i = lado > 0 ? 2 : 0; while (z > -45) { const w = 2.4 + R() * 1.4; casa(z - w / 2, lado, w, 2 + (R() < .5 ? 1 : 0), COLORES[i++ % COLORES.length]); z -= w + .02; } }

// farolas con luz de verdad
const farolas = [];
for (const [x, z] of [[-2.75, 3.5], [2.75, 7.5], [-2.75, 11], [2.75, 15.5], [-2.75, 20], [2.75, 0]]) {
  const f = new THREE.Group(); f.position.set(x, .14, z); scene.add(f);
  f.add(caja(.09, 2.6, .09, '#2b2a33', 0, 1.3, 0, .015));
  f.add(caja(.32, .06, .32, '#2b2a33', 0, 2.62, 0, .015));
  const vid = new THREE.Mesh(new THREE.BoxGeometry(.24, .32, .24), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); vid.position.y = 2.82; f.add(vid); conTinta(vid, .012);
  f.add(caja(.3, .05, .3, '#2b2a33', 0, 3.0, 0, .012));
  const pl = new THREE.PointLight('#ffb35c', 6, 7, 1.6); pl.position.set(0, 2.8, 0); f.add(pl); farolas.push(pl);
}

// ---------- nieve que cae, humo de chimeneas, huellas ----------
const copoTex = lienzo(32, 32, (x) => { const gr = x.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); });
const NC = 2600, copos = new Float32Array(NC * 3), base = [];
for (let i = 0; i < NC; i++) base.push([(R() - .5) * 9, R() * 9, 26 - R() * 34, .35 + R() * .4, R() * 6]);
const nieveGeo = new THREE.BufferGeometry(); nieveGeo.setAttribute('position', new THREE.BufferAttribute(copos, 3));
scene.add(new THREE.Points(nieveGeo, new THREE.PointsMaterial({ size: .06, map: copoTex, transparent: true, depthWrite: false, color: '#ffffff' })));
const humoTex = lienzo(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,230,240,.85)'); gr.addColorStop(1, 'rgba(235,230,240,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
const bocanadas = humos.flatMap((p, j) => Array.from({ length: 6 }, (_, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: humoTex, transparent: true, depthWrite: false })); scene.add(s); return { s, p, f: k / 6 + j * .13 }; }));
const huellaMat = new THREE.MeshBasicMaterial({ color: '#59566a', transparent: true, opacity: .45, depthWrite: false });
const huellas = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.06, 12), huellaMat); m.rotation.x = -Math.PI / 2; m.scale.set(1, 1.7, 1); m.visible = false; scene.add(m); return m; });

// ---------- el Testigo: esqueleto 3D ----------
// guion de 8 s: camina hacia cámara hasta 5,4 s; se para, gira hacia cámara, ve algo y se asombra (6,2 s)
const PARADA = 5.4, ZI = 5.2, ZF = -.2, PASO = .44, CAD = .72;
const avanceZ = t => { const v = (ZF - ZI) / (PARADA - .25); return t < PARADA - .5 ? ZI + v * t : lerp(ZI + v * (PARADA - .5), ZF, eio(seg(t, PARADA - .5, PARADA + .2)) ); };
const X0 = -.6;
// pie apoyado/en vuelo: cada pie da un paso cada CAD*2 s, alternos
function pie(t, lado) {
  const fase = (t / CAD + (lado > 0 ? 0 : 1)) , n = Math.floor(fase / 2), u = (fase / 2 - n) * 2; // u 0..2: 0..1 apoyado, 1..2 vuelo
  const tApoyo = (n * 2 - (lado > 0 ? 0 : 1)) * CAD; // instante en que aterrizó
  const parado = t > PARADA;
  const zA = avanceZ(Math.min(tApoyo + CAD * .5, PARADA)) - .12, zB = avanceZ(Math.min(tApoyo + CAD * 2.5, PARADA)) - .12;
  let z, y = 0;
  if (parado) z = avanceZ(PARADA) - (lado > 0 ? .02 : -.02);
  else if (u < 1) z = zA; else { const k = ss(u - 1); z = lerp(zA, zB, k); y = Math.sin(k * Math.PI) * .09; }
  return new THREE.Vector3(X0 + lado * .09, .14 + .03 + y, z);
}
function ik(cadera, pieP, l1, l2, haciaDelante) { // dos huesos: rodilla/codo
  const d = pieP.clone().sub(cadera), L = Math.min(d.length(), l1 + l2 - 1e-4);
  const a = (l1 * l1 + L * L - l2 * l2) / (2 * L), hgt = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const dir = d.clone().normalize(), perp = haciaDelante.clone().sub(dir.clone().multiplyScalar(haciaDelante.dot(dir))).normalize();
  return cadera.clone().add(dir.multiplyScalar(a)).add(perp.multiplyScalar(hgt));
}
function pose(t) {
  const z = avanceZ(t), andando = t < PARADA, fase = t / CAD * Math.PI;
  const giro = ss(seg(t, PARADA + .1, PARADA + .6)) * .55; // gira el cuerpo hacia la cámara
  const fwd = new THREE.Vector3(Math.sin(giro), 0, -Math.cos(giro)); // hacia dónde mira
  const der = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const bob = andando ? Math.abs(Math.sin(fase)) * .03 : 0;
  const susto = seg(t, 6.15, 6.3) * (1 - seg(t, 6.3, 6.9)); // salto del susto
  const cad = new THREE.Vector3(X0, .14 + .46 + bob + susto * .08, z);
  const pecho = cad.clone().add(new THREE.Vector3(0, .32, 0)).add(fwd.clone().multiplyScalar(andando ? .02 : -.02 * susto));
  const cuello = pecho.clone().add(new THREE.Vector3(0, .08, 0));
  const cabeza = cuello.clone().add(new THREE.Vector3(0, .2, 0));
  const pies = [pie(t, -1), pie(t, 1)];
  const rodillas = pies.map((p, i) => ik(cad.clone().add(der.clone().multiplyScalar((i ? 1 : -1) * .07)), p, .25, .25, fwd));
  const caderas = [0, 1].map(i => cad.clone().add(der.clone().multiplyScalar((i ? 1 : -1) * .07)));
  const brazo = i => { const s = i ? 1 : -1, hombro = pecho.clone().add(der.clone().multiplyScalar(s * .1));
    let mano;
    if (t > 6.1) { const k = ss(seg(t, 6.1, 6.35)); mano = hombro.clone().add(der.clone().multiplyScalar(s * (.16 + .12 * k))).add(new THREE.Vector3(0, -.22 + .52 * k, 0)).add(fwd.clone().multiplyScalar(.06)); }
    else { const sw = andando ? Math.sin(fase + (i ? 0 : Math.PI)) * .16 : 0; mano = hombro.clone().add(der.clone().multiplyScalar(s * .07)).add(new THREE.Vector3(0, -.34, 0)).add(fwd.clone().multiplyScalar(sw)); }
    return { hombro, codo: ik(hombro, mano, .19, .19, fwd.clone().multiplyScalar(-1).add(new THREE.Vector3(0, -.3, 0))), mano }; };
  return { cad, pecho, cuello, cabeza, pies, rodillas, caderas, brazos: [brazo(0), brazo(1)], fwd, der, giro, susto, andando };
}
// sombras del esqueleto: cápsulas invisibles que sí proyectan sombra
const sombraMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const huesos = Array.from({ length: 11 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1, 6), sombraMat); m.castShadow = true; scene.add(m); return m; });
const cabezaSombra = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), sombraMat); cabezaSombra.castShadow = true; scene.add(cabezaSombra);
const sombreroSombra = new THREE.Mesh(new THREE.CylinderGeometry(.17, .27, .16, 12), sombraMat); sombreroSombra.castShadow = true; scene.add(sombreroSombra);
const Y = new THREE.Vector3(0, 1, 0);
function hueso(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); }

// ---------- dibujo 2D del Testigo sobre el esqueleto ----------
const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
const pxPorM = v => { const a = P(v), b = P(v.clone().add(new THREE.Vector3(0, .1, 0))); return Math.hypot(a[0] - b[0], a[1] - b[1]) / .1; };
function trazo(pts, lw) { g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = lw; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function exprAt(keys, t, d = .3) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++; const prev = EXPR[keys[Math.max(0, i - 1)][1]]; return mezcla(prev, EXPR[keys[i][1]], ss(seg(t, keys[i][0], keys[i][0] + d))); }
function dibujaTestigo(t) {
  const s = pose(t), k = pxPorM(s.cabeza), r = .2 * k, lw = Math.max(3, .028 * k);
  // dirección de la luz en pantalla: el lado contrario va sombreado
  const c0 = P(s.cabeza), cl = P(s.cabeza.clone().add(SOL_DIR.clone().multiplyScalar(.3)));
  let lx = cl[0] - c0[0], ly = cl[1] - c0[1]; const ln = Math.hypot(lx, ly) || 1; lx /= ln; ly /= ln;
  // piernas y zapatos (de atrás hacia delante)
  const orden = [0, 1].sort((a, b) => s.pies[a].distanceTo(cam.position) < s.pies[b].distanceTo(cam.position) ? 1 : -1);
  for (const i of orden) {
    trazo([P(s.caderas[i]), P(s.rodillas[i]), P(s.pies[i])], lw);
    const pp = P(s.pies[i]), pt = P(s.pies[i].clone().add(s.fwd.clone().multiplyScalar(.12)));
    const ang = Math.atan2(pt[1] - pp[1], pt[0] - pp[0]), lz = Math.max(r * .28, Math.hypot(pt[0] - pp[0], pt[1] - pp[1]) * 1.1);
    g.save(); g.translate((pp[0] + pt[0]) / 2, (pp[1] + pt[1]) / 2 - r * .05); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, lz * .6, r * .16, 0, 0, TAU); g.fillStyle = INK; g.fill();
    g.beginPath(); g.ellipse(-lz * .1, -r * .06, lz * .25, r * .04, 0, 0, TAU); g.fillStyle = 'rgba(255,220,180,.45)'; g.fill(); g.restore();
  }
  // tronco
  trazo([P(s.cad), P(s.pecho), P(s.cuello)], lw);
  // brazos con guantes blancos
  for (const b of s.brazos) { trazo([P(b.hombro), P(b.codo), P(b.mano)], lw); const m = P(b.mano); g.beginPath(); g.arc(m[0], m[1], r * .2, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = INK; g.stroke();
    g.save(); g.beginPath(); g.arc(m[0], m[1], r * .2, 0, TAU); g.clip(); g.beginPath(); g.arc(m[0] + lx * r * .12, m[1] + ly * r * .12, r * .2, 0, TAU); g.rect(m[0] - r, m[1] - r, 2 * r, 2 * r); g.fillStyle = 'rgba(150,150,200,.45)'; g.fill('evenodd'); g.restore(); }
  // cabeza: blanca con cel shading del lado contrario al sol, filo de luz del lado del sol
  const sq = 1 + s.susto * .12, [hx, hy] = P(s.cabeza), rx = r / Math.sqrt(sq), ry = r * sq;
  g.beginPath(); g.ellipse(hx, hy, rx, ry, 0, 0, TAU); g.fillStyle = '#fff'; g.fill();
  g.save(); g.beginPath(); g.ellipse(hx, hy, rx, ry, 0, 0, TAU); g.clip();
  g.beginPath(); g.ellipse(hx + lx * r * .42, hy + ly * r * .42, rx * 1.02, ry * 1.02, 0, 0, TAU); g.rect(hx - 2 * r, hy - 2 * r, 4 * r, 4 * r); g.fillStyle = '#c9cde4'; g.fill('evenodd');
  g.beginPath(); g.ellipse(hx + lx * r * .1, hy + ly * r * .1, rx, ry, 0, 0, TAU); g.ellipse(hx + lx * r * .02, hy + ly * r * .02, rx * .985, ry * .985, 0, 0, TAU); g.fillStyle = 'rgba(255,214,160,.9)'; g.fill('evenodd');
  g.restore();
  g.beginPath(); g.ellipse(hx, hy, rx, ry, 0, 0, TAU); g.lineWidth = lw * 1.25; g.strokeStyle = INK; g.stroke();
  // cara: la cara se desplaza hacia donde gira la cabeza (perspectiva del giro)
  const haciaCam = cam.position.clone().sub(s.cabeza).normalize(), yaw = Math.atan2(s.fwd.x * haciaCam.z - s.fwd.z * haciaCam.x, s.fwd.x * haciaCam.x + s.fwd.z * haciaCam.z);
  const off = Math.sin(clamp(-yaw, -1.2, 1.2)) * r * .35;
  const e = exprAt([[0, 'neutra'], [2.2, 'feliz'], [4.4, 'neutra'], [6.15, 'asombro']], t, .28);
  if (t > 6.15) e.mira = [0, 0]; else e.mira = [clamp(-yaw * .6, -.8, .8), .1];
  const parp = Math.max(0, ...[1.4, 3.7, 6.12].map(b => 1 - Math.abs(t - b) / .07));
  g.save(); g.translate(hx + off, hy); g.scale(1 - Math.abs(off) / r * .25, 1); cara(g, 0, r * .08, r, e, { parpadeo: parp }); g.restore();
  // bombín: se redibuja según la inclinación de la cabeza y salta con el susto
  const salto = Math.sin(seg(t, 6.15, 6.6) * Math.PI) * r * .9, inc = Math.sin(t * 9) * .03 * (s.andando ? 1 : 0) + s.susto * .25;
  g.save(); g.translate(hx + off * .3, hy - ry * .78 - salto); g.rotate(inc);
  g.beginPath(); g.ellipse(0, 0, r * 1.05, r * .17, 0, 0, TAU); g.fillStyle = INK; g.fill();
  g.beginPath(); g.moveTo(-r * .7, -r * .02); g.bezierCurveTo(-r * .75, -r * .95, r * .75, -r * .95, r * .7, -r * .02); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(lx * r * .45 - r * .08, -r * .6); g.quadraticCurveTo(lx * r * .5, -r * .75, lx * r * .45 + r * .1, -r * .55); g.lineWidth = r * .07; g.strokeStyle = 'rgba(255,200,150,.55)'; g.stroke();
  g.fillStyle = '#5a1414'; g.fillRect(-r * .7, -r * .2, r * 1.4, r * .1);
  g.restore();
  // pajarita roja
  const [bx, by] = P(s.cuello); const bw = r * .42;
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - bw, by - bw * .5); g.lineTo(bx - bw, by + bw * .5); g.closePath(); g.moveTo(bx, by); g.lineTo(bx + bw, by - bw * .5); g.lineTo(bx + bw, by + bw * .5); g.closePath();
  g.fillStyle = '#d42a2a'; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(bx, by, bw * .22, 0, TAU); g.fillStyle = '#a01818'; g.fill(); g.stroke();
  // sudor y rayitas de susto
  if (t > 6.2) { const a = seg(t, 6.2, 6.4) * (1 - seg(t, 7.4, 7.8)); g.globalAlpha = a; for (const sg of [-1, 1]) for (let j = 0; j < 3; j++) { const an = -Math.PI / 2 + sg * (.6 + j * .28); trazo([[hx + Math.cos(an) * r * 1.35, hy + Math.sin(an) * r * 1.35], [hx + Math.cos(an) * r * 1.65, hy + Math.sin(an) * r * 1.65]], lw * .8); } g.globalAlpha = 1; }
  return s;
}

// ---------- cámara: seguimiento a ras de suelo, luego acercamiento ----------
function camara(t, s) {
  const k = ss(seg(t, PARADA - .3, 6.6));
  const lejos = new THREE.Vector3(s.cad.x + .3, .85, s.cad.z - 4.6), cerca = new THREE.Vector3(s.cad.x + .7, 1.0, s.cad.z - 2.5);
  cam.position.copy(lejos.lerp(cerca, k)); cam.position.y += Math.sin(t * 1.7) * .015;
  const mira = new THREE.Vector3(s.cad.x + .15 * (1 - k), lerp(1.2, 1.0, k), s.cad.z + .5 * (1 - k)); cam.lookAt(mira);
  cam.fov = lerp(42, 36, k); cam.updateProjectionMatrix();
}

window.DUR = 8;
window.render = t => {
  const s = pose(t);
  camara(t, s);
  // sol y sombras siguen al personaje
  sol.target.position.set(s.cad.x, 0, s.cad.z); sol.position.copy(sol.target.position).add(SOL_DIR.clone().multiplyScalar(25));
  // farolas que titilan un poco
  farolas.forEach((l, i) => { l.intensity = 6 + Math.sin(t * 7 + i * 2) * .4 + Math.sin(t * 13 + i) * .25; });
  // nieve
  for (let i = 0; i < NC; i++) { const b = base[i]; copos[i * 3] = b[0] + Math.sin(t * 1.2 + b[4]) * .15; copos[i * 3 + 1] = ((b[1] - b[3] * t) % 9 + 9) % 9; copos[i * 3 + 2] = b[2]; }
  nieveGeo.attributes.position.needsUpdate = true;
  // humo
  bocanadas.forEach(o => { const u = (t * .25 + o.f) % 1; o.s.position.set(o.p.x + u * .9 + Math.sin(u * 6) * .1, o.p.y + u * 1.6, o.p.z); const sc = .25 + u * .9; o.s.scale.set(sc, sc, 1); o.s.material.opacity = .7 * (1 - u); });
  // huellas en la nieve donde apoya cada pie
  let h = 0; for (let n = 0; n < 16 && h < huellas.length; n++) for (const lado of [-1, 1]) { const ta = (n * 2 - (lado > 0 ? 0 : 1)) * CAD; if (ta < 0 || ta + .05 > Math.min(t, PARADA)) continue; const p = pie(ta + CAD * .5, lado); const m = huellas[h++]; m.visible = true; m.position.set(p.x, .146, p.z + .03); }
  for (; h < huellas.length; h++) huellas[h].visible = false;
  // esqueleto para sombras
  const L = [[s.caderas[0], s.rodillas[0]], [s.rodillas[0], s.pies[0]], [s.caderas[1], s.rodillas[1]], [s.rodillas[1], s.pies[1]], [s.cad, s.pecho], [s.pecho, s.cuello], ...s.brazos.flatMap(b => [[b.hombro, b.codo], [b.codo, b.mano]]), [s.cuello, s.cabeza]];
  L.forEach(([a, b], i) => hueso(huesos[i], a, b)); cabezaSombra.position.copy(s.cabeza); sombreroSombra.position.copy(s.cabeza).add(new THREE.Vector3(0, .24, 0));
  renderer.render(scene, cam);
  g.clearRect(0, 0, W, H); dibujaTestigo(t);
};
window.render(Number(q.get('t') || 0)); window.READY = true;
