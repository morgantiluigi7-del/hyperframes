// Especial Reyes vs Papá Noel: planos de papel. index.html?shot=s09&t=1.2 dibuja el plano s09 en su segundo 1,2.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { makeBook, coverCanvases, texOf } from './book.js';
import { cutMesh, blobShadow } from './cutmesh.js';
import { makePost } from './post.js';
import { cv, paperFill, blob, sh, rr, INK } from './paper.js';
import { mulberry, seg, eio, back, ss, track } from './lib.js';
import { EXPR, mezcla } from './caras.js';
import { muelle, lanzado, semilla } from './fisica.js';
import * as A from './art.js';
import * as P from './personajes.js';
import * as X from './extras.js';

const q = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMappingExposure = .8;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .02, 30);
const post = makePost(renderer, scene, cam, W, H); post.bloom.strength = .05;

const hdr = await new RGBELoader().loadAsync('assets/lounge.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .3; scene.environmentIntensity = .35;
scene.backgroundRotation.set(0, 2.3, 0); scene.environmentRotation.set(0, 2.3, 0);
const tl = new THREE.TextureLoader();
const wt = n => { const t = tl.load(`assets/walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); return t; };
const wd = wt('diff'); wd.colorSpace = THREE.SRGBColorSpace;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wd, normalMap: wt('nor_gl'), roughnessMap: wt('rough'), color: '#f0d2b0' }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
const book = makeBook(coverCanvases(() => {})); scene.add(book.root); book.setOpen(Math.PI / 2);
const sun = new THREE.DirectionalLight('#dfe4ff', 1.6); sun.position.set(.4, .6, .8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -.35, right: .35, top: .35, bottom: -.35, near: .1, far: 3 }); sun.shadow.bias = -.0004; scene.add(sun);

// ---------- páginas (suelo y fondo) ----------
const R0 = mulberry(7);
function sueloCalle(sinAcera) { const g = cv(2048, 1396), x = g.getContext('2d'); paperFill(x, 2048, 1396, '#a69c8f', 3, .08);
  for (let y = 0; y < 1396; y += 58) for (let k = (y / 58 % 2) * 40; k < 2048; k += 82) { blob(x, k + R0() * 8, y + R0() * 6, 34, 22, .12, Math.floor(R0() * 99)); sh(x, R0() > .5 ? '#9a8f82' : '#b3a99b', 3, '#6f665c'); }
  if (!sinAcera) { x.fillStyle = '#d8ccb6'; x.fillRect(0, 0, 2048, 330); } return g; }
function fondoNoche(tejados = true) { const s = cv(2048, 1396), x = s.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 1396); gr.addColorStop(0, '#1c2350'); gr.addColorStop(1, '#5a4a7a'); x.fillStyle = gr; x.fillRect(0, 0, 2048, 1396);
  for (let i = 0; i < 70; i++) { x.beginPath(); x.arc(R0() * 2048, R0() * 800, 3 + R0() * 5, 0, 7); x.fillStyle = '#ffeeb0'; x.fill(); }
  x.beginPath(); x.arc(1650, 260, 110, 0, 7); x.fillStyle = '#fff3cf'; x.fill();
  if (tejados) { x.fillStyle = '#2a2546'; let k = 0; while (k < 2048) { const w = 160 + R0() * 220, h = 380 + R0() * 330; x.fillRect(k, 1396 - h, w, h); x.beginPath(); x.moveTo(k - 10, 1396 - h); x.lineTo(k + w / 2, 1396 - h - 90); x.lineTo(k + w + 10, 1396 - h); x.fill();
    for (let j = 0; j < 4; j++) if (R0() > .5) { x.fillStyle = '#f7c86a'; x.fillRect(k + 25 + R0() * (w - 60), 1396 - h + 60 + R0() * (h - 140), 26, 36); x.fillStyle = '#2a2546'; } k += w + 10; } }
  return s; }
function sueloTejado() { const g = cv(2048, 1396), x = g.getContext('2d'); paperFill(x, 2048, 1396, '#b5553a', 5, .08);
  for (let y = 0; y < 1396; y += 70) for (let k = (y / 70 % 2) * 45; k < 2048; k += 90) { x.beginPath(); x.arc(k, y + 70, 45, Math.PI, 0); sh(x, R0() > .5 ? '#c0603f' : '#a84c33', 4, '#7a3324'); }
  x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 60; i++) { blob(x, R0() * 2048, R0() * 1396, 40 + R0() * 60, 14 + R0() * 14, .2, i); x.fill(); } return g; }
function fondoInterior() { const s = cv(2048, 1396), x = s.getContext('2d'); paperFill(x, 2048, 1396, '#e8c98f', 4, .05);
  for (let k = 0; k < 2048; k += 120) { x.fillStyle = 'rgba(180,120,70,.25)'; x.fillRect(k, 0, 46, 1396); }
  x.fillStyle = '#8a5a34'; x.fillRect(0, 1100, 2048, 296); x.fillStyle = '#6d4426'; x.fillRect(0, 1090, 2048, 18); return s; }
function sueloMadera() { const g = cv(2048, 1396), x = g.getContext('2d'); paperFill(x, 2048, 1396, '#b98a5a', 6, .06);
  for (let y = 0; y < 1396; y += 110) { x.fillStyle = '#7b5233'; x.fillRect(0, y, 2048, 6); for (let k = (y / 110 % 2) * 300; k < 2048; k += 600) x.fillRect(k, y, 6, 110); }
  x.fillStyle = '#b8443a'; rr(x, 500, 450, 1050, 650, 40); x.fill(); x.strokeStyle = '#f2c84b'; x.lineWidth = 14; x.stroke(); return g; }
const PAG = { calle: [sueloCalle, fondoNoche], tejado: [sueloTejado, () => fondoNoche(false)], interior: [sueloMadera, fondoInterior] };
// suelo que continúa por delante de la página hasta la cámara: así no se ve el borde del libro ni la mesa
const extMat = new THREE.MeshStandardMaterial({ roughness: .92, color: '#ffffff' });
const ext = new THREE.Mesh(new THREE.PlaneGeometry(.8, .9), extMat); ext.rotation.x = -Math.PI / 2; ext.receiveShadow = true;
function pagina(k) { const c = PAG[k][0](), c2 = PAG[k][0](true); book.groundMat.map = texOf(c); book.backMat.map = texOf(PAG[k][1]());
  const t = texOf(c2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.8 / .434, .9 / .296); extMat.map = t;
  book.groundMat.needsUpdate = book.backMat.needsUpdate = extMat.needsUpdate = true;
  if (!ext.parent) { ext.position.set(0, .00025, .294 + .45); book.stage.add(ext); } }

// ---------- ayudas ----------
const G = book.stage;
const put = (item, x, z, y = 0) => { const m = cutMesh(item); m.position.set(x, y, z); G.add(m); return m; };
function actor(fn, hm, p0, x, z, y = 0) { const it = fn(hm, p0), m = cutMesh(it), ctx = it.c.getContext('2d'); m.position.set(x, y, z); G.add(m);
  return { m, p0, set(p) { const n = fn(hm, { ...p0, ...p }); ctx.clearRect(0, 0, it.c.width, it.c.height); ctx.drawImage(n.c, 0, 0); m.userData.tex.needsUpdate = true; } }; }
function exprAt(keys, t, d = .22) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const prev = i > 0 ? EXPR[keys[i - 1][1]] : EXPR[keys[0][1]]; return mezcla(prev, EXPR[keys[i][1]], ss(Math.min(1, Math.max(0, (t - keys[i][0]) / d)))); }
const blink = (t, ts) => Math.max(0, ...ts.map(b => 1 - Math.abs(t - b) / .07));
function popup(m, t, t0, d = .45) { const k = t < t0 ? 0 : back(seg(t, t0, t0 + d), 1.7); m.visible = k > .002; m.rotation.x = -(Math.PI / 2) * (1 - k); }
function sombra(x, z, r) { const b = blobShadow(r, .35); b.position.set(x, .0005, z); G.add(b); return b; }
const blobTex = (() => { const c = cv(64, 64), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,250,240,1)'); g.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return texOf(c); })();
const starTex = (() => { const c = cv(64, 64), x = c.getContext('2d'); x.translate(32, 32); x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 30, a = i / 8 * Math.PI * 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fillStyle = '#fff6c8'; x.fill(); return texOf(c); })();
const sprite = (tex, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: op })); G.add(s); return s; };
function nieve(n = 140, seed = 5) { const R = semilla(seed), L = Array.from({ length: n }, () => ({ s: sprite(blobTex, .9), x: (R() - .5) * .42, z: .02 + R() * .3, y0: R() * .26, v: .012 + R() * .01, f: R() * 6, r: .0012 + R() * .0012 }));
  return t => L.forEach(o => { const y = ((o.y0 - o.v * t) % .26 + .26) % .26; o.s.position.set(o.x + Math.sin(t * 1.3 + o.f) * .004, y, o.z); o.s.scale.set(o.r * 2, o.r * 2, 1); }); }
function polvo(x0, z0, seed = 11) { const R = semilla(seed), L = Array.from({ length: 16 }, () => ({ s: sprite(blobTex, 0), a: (R() - .5) * 2.6, v: .04 + R() * .05, x0: (R() - .5) * .05 }));
  return (t, t0) => L.forEach(p => { const d = t - t0, on = d > 0 && d < 1; p.s.visible = on; if (!on) return; const k = 1 - Math.exp(-d * 4);
    p.s.position.set(x0 + p.x0 + Math.sin(p.a) * p.v * k * 1.4, .004 + Math.abs(Math.cos(p.a)) * p.v * k * .5, z0 + Math.abs(Math.cos(p.a)) * .02 * k); const sz = .01 + .02 * k; p.s.scale.set(sz, sz, 1); p.s.material.opacity = .85 * (1 - d); }); }
function destellos(x0, y0, z0, n = 5) { const L = Array.from({ length: n }, (_, i) => ({ s: sprite(starTex, 0), dx: Math.cos(i * 2.4) * .012, dy: Math.sin(i * 2.4) * .01, f: i * .37 }));
  return (t, on = 1) => L.forEach(o => { const k = Math.max(0, Math.sin((t * 3 + o.f) * Math.PI)); o.s.position.set(x0 + o.dx, y0 + o.dy, z0); const sz = .006 * k * on; o.s.scale.set(sz, sz, 1); o.s.material.opacity = on; }); }
function regalos(n, seed, x0, y0, z0) { const R = semilla(seed), cols = [['#2f7bd6', '#ffd23f'], ['#3aa05a', '#e23b3b'], ['#c33a8f', '#ffffff'], ['#f2c84b', '#c8202a'], ['#e2557a', '#ffffff']];
  const L = Array.from({ length: n }, (_, i) => { const [c, k] = cols[i % cols.length]; const m = cutMesh(P.regalo(.014 + R() * .008, c, k)); G.add(m); return { m, vx: (R() - .5) * .5, vy: .2 + R() * .3, gi: (R() - .5) * 18, dz: R() * .03, dt: R() * .4, dx: (R() - .5) * .05 }; });
  return (t, t0) => L.forEach(g => { const tt = t0 + g.dt, p = lanzado(t, { t0: tt, x0: x0 + g.dx, y0, vx: g.vx, vy: g.vy, g: 1.4, rest: .42, roce: .55, giro: g.gi }); g.m.visible = t > tt; g.m.position.set(p.x, p.y + .009, z0 + g.dz); g.m.rotation.z = p.rot; }); }
// cámara: claves [[t,[cx,cy,cz,tx,ty,tz]],…]
let camK = null; const setCam = k => { camK = track(k); };
function aplicaCam(t, foco) { const c = camK(t); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateProjectionMatrix();
  post.dof.focus = cam.position.distanceTo(foco || new THREE.Vector3(c[3], c[4] - .02, c[5] + .02)); post.dof.aper = 1.6; }
const ANCHO = [-.02, .2, .88, -.02, .112, .13];

// calle con fachada y puerta (planos s02, s05, s08, s09, s11, s18)
function calle(o = {}) {
  pagina('calle');
  const r = { fach: put(P.fachada(.17, .2), 0, .07) };
  r.hoja = cutMesh(P.hoja(.094)); r.hoja.position.set(-.0285, 0, .073); G.add(r.hoja);
  if (o.abuela) r.abu = actor(P.abuela, .07, {}, .002, .0715);
  if (o.noel !== false) r.noel = actor(P.papaNoel, .085, {}, o.nx ?? .035, o.nz ?? .15, o.ny ?? 0);
  if (o.testigo) { r.tes = actor(P.testigo, .07, { sinSombrero: true }, o.tx ?? -.085, .2); r.somb = cutMesh(P.sombrero(.031)); G.add(r.somb); r.somb.position.set(o.tx ?? -.085, .0675, .2005); sombra(o.tx ?? -.085, .2, .02); }
  if (o.noel !== false && !o.ny) sombra(o.nx ?? .035, o.nz ?? .15, .03);
  r.nieve = nieve(); return r;
}
// el portazo con física (s02, s09, s18)
function portazo(r, t, T, abre = -1.25) {
  const k = seg(t, T - .22, T); r.hoja.rotation.y = t < T - .22 ? r.hoja.rotation.y : abre * (1 - k * k) + (t > T ? Math.sin((t - T) * 40) * .05 * Math.exp(-(t - T) * 9) : 0);
  if (r.abu) r.abu.m.visible = t < T - .04;
  r.fach.rotation.x = muelle(t, [[T, -.05]], 22, 6);
  if (r.noel) { r.noel.m.rotation.z = muelle(t, [[T, .14]], 13, 3.5); const sq = muelle(t, [[T, -.12], [T + .42, .08]], 20, 6); r.noel.m.scale.set(1 - sq * .6, 1 + sq, 1); r.noel.m.position.y = t > T && t < T + .4 ? Math.sin((t - T) / .4 * Math.PI) * .006 : 0; }
  if (r.somb) { const hs = lanzado(t, { t0: T + .05, y0: .0675, vy: .26, g: 1.5, rest: .35, suelo: .0675, giro: 6 }); r.somb.position.y = hs.y; r.somb.rotation.z = Math.sin(hs.rot) * .35 * Math.max(0, 1 - (t - T) / 1.2); }
}

// ---------- planos ----------
const SHOTS = {
  s01: { dur: 7.0, build() { pagina('tejado'); book.backMat.map = texOf(fondoNoche(true)); book.backMat.needsUpdate = true; const r = {};
      r.g = new THREE.Group(); G.add(r.g);
      r.noel = actor(P.papaNoel, .085, {}, 0, 0); r.noel.m.position.set(-.005, -.004, -.005); r.g.add(r.noel.m);
      r.trineo = cutMesh(X.trineo(.11)); r.trineo.position.set(0, 0, .005); r.g.add(r.trineo);
      r.renos = [[.085, -.02], [.125, -.045]].map(([x, z]) => { const m = cutMesh(X.reno(.05)); m.position.set(x, 0, z); r.g.add(m); return m; });
      r.sombra = blobShadow(.06, .35); r.sombra.position.set(0, .0005, .16); G.add(r.sombra);
      r.polvo = polvo(-.04, .17, 21); r.dest = destellos(-.065, .072, .16); r.nieve = nieve(160, 8);
      setCam([[0, [-.015, .085, .92, -.015, .1, .12]], [3.4, [-.015, .08, .88, -.015, .085, .13]], [7, [-.015, .078, .84, -.015, .078, .13]]]); return r; },
    update(r, t) { const L = 3.2, k = eio(seg(t, 0, L));
      const x = -.3 + .24 * k, y = t < L ? .16 * (1 - k) * (1 - k) + Math.sin(t * 5) * .004 * (1 - k) : 0;
      r.g.position.set(x, y + Math.max(0, muelle(t, [[L, .006]], 14, 5)), .15); r.g.rotation.z = t < L ? -.12 * (1 - k) : muelle(t, [[L, -.05]], 16, 4);
      const sq = muelle(t, [[L, -.1]], 18, 5); r.g.scale.set(1 - sq * .4, 1 + sq, 1);
      r.renos.forEach((m, i) => { m.position.y = t > L ? Math.abs(Math.sin(t * 6 + i)) * .002 : Math.sin(t * 9 + i) * .004; });
      r.sombra.position.x = x + .05; const sc = .3 + .7 * k; r.sombra.scale.set(sc, sc, sc); r.sombra.material.opacity = .35 * k;
      r.polvo(t, L); r.nieve(t + 40); r.dest(t, seg(t, 4.2, 4.5));
      r.noel.set({ e: exprAt([[0, 'neutra'], [1.0, 'feliz'], [L, 'susto'], [L + .35, 'risa'], [5.4, 'feliz']], t, .15), parpadeo: blink(t, [.6, 2.2, 4.8, 6.3]) }); } },
  s02: { dur: 1.6, build() { const r = calle({ abuela: true, testigo: false }); r.hoja.rotation.y = -1.25; r.polvo = polvo(0, .076); r.reg = regalos(3, 4, .07, .065, .152);
      setCam([[0, [.02, .1, .5, .02, .062, .11]], [1.6, [.02, .095, .44, .02, .06, .11]]]); return r; },
    update(r, t) { const T = .5; portazo(r, t, T); r.polvo(t, T); r.reg(t, T + .05); r.nieve(t + 3);
      r.abu.set({ e: EXPR.enfado, parpadeo: 0 }); r.noel.set({ e: exprAt([[0, 'feliz'], [T, 'susto']], t, .12) }); } },
  s04: { dur: 2.6, build() { pagina('tejado'); const r = {};
      r.renos = [[.075, .16], [.15, .165]].map(([x, z]) => put(X.reno(.05), x, z)); r.noel = actor(P.papaNoel, .085, {}, -.055, .145, -.004);
      r.trineo = put(X.trineo(.11), -.05, .155); [[-.04, .16, .05], [.11, .165, .04]].forEach(a => sombra(...a)); r.nieve = nieve(); r.dest = destellos(-.054, .062, .16);
      setCam([[0, [.14, .07, .4, .12, .03, .16]], [2.6, [-.03, .085, .4, -.05, .055, .15]]]); return r; },
    update(r, t) { r.nieve(t); r.renos.forEach((m, i) => { m.position.y = Math.abs(Math.sin(t * 6 + i)) * .002; });
      r.noel.set({ e: exprAt([[0, 'neutra'], [1.6, 'feliz']], t), parpadeo: blink(t, [.8]) }); r.dest(t, seg(t, 1.7, 2)); } },
  s05: { dur: 1.4, build() { const r = calle({}); r.dest = destellos(.035, .08, .16, 6); setCam([[0, [.035, .1, .52, .035, .06, .15]], [1.4, [.035, .098, .48, .035, .06, .15]]]); return r; },
    update(r, t) { r.nieve(t + 6); const s = 1 + .06 * back(seg(t, .15, .5), 2); r.noel.m.scale.set(s * 1.02, s, 1);
      r.noel.set({ e: exprAt([[0, 'neutra'], [.15, 'feliz']], t), parpadeo: blink(t, [1.1]) }); r.dest(t); } },
  s06: { dur: 4.0, build() { const r = calle({ noel: false, testigo: true, tx: -.095 });
      r.reyes = X.REYES.map((rp, i) => { const g = new THREE.Group(); g.position.set(-.035 + i * .05, 0, .11 + i * .018); G.add(g);
        const c = cutMesh(X.camello(.07, { manta: ['#7a3fa0', '#2f8a5a', '#c0392b'][i] })); g.add(c); const k = cutMesh(X.rey(.06, { ...rp, e: EXPR.feliz })); k.position.set(-.004, .03, -.002); g.add(k); return g; });
      r.reyes.forEach(g => sombra(g.position.x, g.position.z, .025));
      setCam([[0, [-.1, .095, .5, -.11, .06, .19]], [1.2, [-.07, .1, .62, -.06, .07, .17]], [4, [-.01, .14, .8, -.01, .07, .14]]]); return r; },
    update(r, t) { r.nieve(t + 9); r.reyes.forEach((g, i) => popup(g, t, 1.3 + i * .25));
      r.tes.set({ e: exprAt([[0, 'pensativo'], [1.2, 'picaro']], t), brazoD: t > .4 ? 'senala' : 'abajo', parpadeo: blink(t, [.7, 3.2]) }); } },
  s07: { dur: 2.6, build() { pagina('calle'); const r = {}; r.c6 = put(X.calendario(.07, '6', 'ENE', '#2f7bd6'), 0, .12); r.c24 = put(X.calendario(.07, '24', 'DIC'), 0, .1215);
      r.tes = actor(P.testigo, .07, {}, .05, .17); sombra(.05, .17, .02); r.nieve = nieve(60);
      setCam([[0, [.02, .07, .42, .02, .05, .12]], [2.6, [.02, .07, .38, .02, .05, .12]]]); return r; },
    update(r, t) { r.nieve(t); const T = .9, p = lanzado(t, { t0: T, x0: 0, y0: 0, vx: -.25, vy: .35, g: 1.2, rest: 0, giro: -5, suelo: -1 });
      if (t > T) { r.c24.position.set(p.x, p.y, .1215 + (t - T) * .05); r.c24.rotation.z = p.rot; r.c24.rotation.x = -Math.min(1.2, (t - T) * 3); }
      r.c6.scale.setScalar(1 + .05 * muelle(t, [[T + .05, 1]], 16, 5));
      r.tes.set({ e: exprAt([[0, 'neutra'], [T + .1, 'asombro']], t), parpadeo: blink(t, [.4, 2.1]), brazoI: t > T + .1 ? 'arriba' : 'abajo' }); } },
  s08: { dur: 1.4, build() { const r = calle({}); setCam([[0, [.035, .095, .46, .035, .062, .15]], [1.4, [.035, .092, .42, .035, .062, .15]]]); return r; },
    update(r, t) { r.nieve(t + 12); r.noel.set({ e: exprAt([[0, 'feliz'], [.25, 'pasmado']], t, .15), parpadeo: blink(t, [.8, 1.05]) }); } },
  s09: { dur: 5.4, build() { const r = calle({ abuela: true, testigo: true }); r.polvo = polvo(0, .076); r.reg = regalos(3, 7, .07, .065, .152);
      setCam([[0, ANCHO], [5.4, [-.03, .155, .7, -.028, .096, .13]]]); return r; },
    update(r, t) { const T = 4.75; r.nieve(t + 15);
      const ab = seg(t, 1.1, 1.45); if (t < T - .22) r.hoja.rotation.y = -1.25 * eio(ab);
      portazo(r, t, T); r.polvo(t, T); r.reg(t, T + .05);
      const knock = [.25, .55, .85].some(k => t > k && t < k + .12); r.noel.m.rotation.z = t < T ? (knock ? -.06 : 0) : r.noel.m.rotation.z;
      const ea = exprAt([[0, 'neutra'], [1.6, 'enfado']], t); ea.mira = [.6, t > 2.3 && t < 4.1 ? Math.sin((t - 2.3) * 7) * .9 : 0];
      r.abu.set({ e: ea, parpadeo: blink(t, [1.5, 4.3]) });
      r.noel.set({ e: exprAt([[0, 'feliz'], [T + .02, 'susto'], [T + .55, 'pasmado']], t, .15), parpadeo: blink(t, [2, 3.5]) });
      const et = exprAt([[0, 'neutra'], [T + .05, 'asombro']], t); et.mira = [.7, 0];
      r.tes.set({ e: et, brazoD: t > T + .1 ? 'senala' : 'abajo', parpadeo: blink(t, [.9, 3.0]) }); } },
  s10: { dur: 4.5, build() { pagina('interior'); const r = {};
      r.noche = put(X.ventana(.1, .1), .01, .035, .055); r.noel = actor(P.papaNoel, .085, {}, .09, .04, .02); r.vent = put(X.ventana(.1, .1, true), .01, .05, .055);
      r.z1 = put(X.zapato(.02), -.012, .057, .0605); r.z2 = put(X.zapato(.02, '#2b3a5a'), .032, .057, .0605);
      const muro = new THREE.Mesh(new THREE.PlaneGeometry(.17, .056), new THREE.MeshStandardMaterial({ color: '#e3c48a', roughness: .9 })); muro.position.set(.01, .028, .046); muro.receiveShadow = true; G.add(muro);
      r.n1 = actor(X.nino, .045, { ropa: '#e2557a', coleta: true }, -.04, .09); r.n2 = actor(X.nino, .05, {}, .05, .095);
      r.z3 = put(X.zapato(.018, '#c8202a'), -.03, .085, .03); sombra(-.04, .09, .015); sombra(.05, .095, .015);
      setCam([[0, [.01, .08, .45, .01, .065, .07]], [4.5, [.01, .08, .4, .01, .066, .07]]]); return r; },
    update(r, t) { const k = eio(seg(t, .4, 1.6)); r.z3.position.set(-.03 - .015 * k, .03 + .0305 * k, .085 - .026 * k);
      r.noel.m.position.x = .09 - .085 * eio(seg(t, .9, 1.8));
      r.noel.set({ e: exprAt([[0, 'feliz'], [3.0, 'triste']], t), parpadeo: blink(t, [2.4, 3.9]) });
      const em = exprAt([[0, 'feliz']], t); em.mira = [0, -.7];
      r.n1.set({ e: em, parpadeo: blink(t, [1.2, 3.3]) }); r.n2.set({ e: { ...em, mira: [-.5, -.6] }, parpadeo: blink(t, [2.2]) }); } },
  s11: { dur: 5.9, build() { const r = calle({ ny: -.024, nz: .15, nx: .02 }); r.hoja.rotation.y = 0;
      r.mon = put(X.nieveMonton(.04), .016, .1515, .058); r.mon2 = put(X.nieveMonton(.05), .065, .153, 0); r.tela = put(X.telarana(.03), .06, .1512, .04);
      setCam([[0, [.03, .1, .64, .03, .05, .14]], [5.9, [.03, .098, .6, .03, .05, .14]]]); return r; },
    update(r, t) { r.nieve(t * (t > 2.96 ? 3 : 1) + 18); const b = [2.96, 3.93, 4.92], n = b.filter(v => t >= v).length;
      r.mon.scale.setScalar([0.001, .3, .45, .6][n]); r.mon2.scale.setScalar([0.001, .35, .55, .75][n]); r.tela.visible = n >= 3;
      sun.intensity = [1.6, 1.1, .7, .45][n]; sun.color.set(['#dfe4ff', '#c8d4ff', '#9fb0ff', '#8090e0'][n]);
      r.noel.set({ e: exprAt([[0, 'neutra'], [1.2, 'triste']], t), parpadeo: n >= 3 ? .5 + .5 * Math.sin(t * 3) : blink(t, [1, 2.3, 3.5]) }); } },
  s12: { dur: 4.6, build() { pagina('interior'); const r = {};
      const pinta = dy => (q2, a, b, w, h) => { q2.fillStyle = '#9fd0e8'; q2.fillRect(a, b, w, h); const s = P.papaNoel(.05, { e: EXPR.feliz }); q2.drawImage(s.c, a + w * .2, b + h * .05 + dy, w * .6, h * .9); };
      r.tv = actor((hm, p) => X.tele(hm, pinta(p.dy || 0)), .085, {}, .045, .07);
      r.n1 = actor(X.nino, .045, { ropa: '#e2557a', coleta: true }, -.045, .17); r.n2 = actor(X.nino, .05, {}, -.005, .18);
      r.abu = actor(P.abuela, .07, {}, -.085, .1); sombra(-.045, .17, .015); sombra(-.005, .18, .015); sombra(.045, .07, .04);
      r.dest = destellos(-.04, .06, .19, 6);
      setCam([[0, [-.02, .1, .6, -.02, .06, .11]], [4.6, [-.02, .095, .55, -.02, .058, .12]]]); return r; },
    update(r, t) { r.tv.set({ dy: Math.sin(t * 5) * 6 });
      const e1 = exprAt([[0, 'neutra'], [1.6, 'asombro'], [2.5, 'feliz']], t); e1.mira = [1, 0];
      r.n1.set({ e: e1, parpadeo: blink(t, [.7]) }); r.n2.set({ e: e1, parpadeo: blink(t, [1.1, 3.6]) });
      [r.n1, r.n2].forEach((n, i) => { n.m.position.y = Math.max(0, muelle(t, [[2.5 + i * .1, .012]], 14, 4)); });
      r.abu.set({ e: exprAt([[0, 'neutra'], [2.6, 'enfado']], t), parpadeo: blink(t, [1.9]) }); r.dest(t, seg(t, 2.5, 2.8)); } },
  s13: { dur: 1.2, build() { pagina('calle'); const r = {}; r.k = X.REYES.map((rp, i) => actor(X.rey, .075, rp, -.055 + i * .055, .16 - Math.abs(i - 1) * .01)); r.nieve = nieve(80);
      setCam([[0, [0, .08, .72, 0, .055, .15]], [1.2, [0, .08, .69, 0, .055, .15]]]); return r; },
    update(r, t) { r.nieve(t + 21); const m = [[.8, 0], [t < .6 ? -.8 : .8, 0], [-.8, 0]];
      r.k.forEach((a, i) => { const e = exprAt([[0, 'neutra'], [.35, 'enfado']], t); e.mira = m[i]; a.set({ e, parpadeo: blink(t, [.2 + i * .3]) }); }); } },
  s15: { dur: 5.0, build() { const r = calle({ testigo: true, tx: -.06 }); r.reg = regalos(10, 3, .035, .2, .155); r.c25 = put(X.calendario(.05, '25', 'DIC'), .1, .11);
      setCam([[0, [-.06, .09, .46, -.06, .06, .2]], [.7, [-.055, .09, .48, -.055, .06, .2]], [1.5, [.0, .12, .6, .01, .075, .15]], [5, [.01, .12, .56, .015, .075, .15]]]); return r; },
    update(r, t) { r.nieve(t + 24); r.reg(t, 1.0); popup(r.c25, t, 1.2);
      r.tes.set({ e: exprAt([[0, 'picaro'], [1.2, 'neutra'], [2, 'asombro']], t), sinSombrero: true, parpadeo: blink(t, [3.1]) });
      r.noel.set({ e: exprAt([[0, 'neutra'], [1, 'risa']], t), parpadeo: blink(t, [3.6]) }); } },
  s16: { dur: 3.6, build() { const r = calle({ noel: false });
      r.reyes = X.REYES.map((rp, i) => { const g = new THREE.Group(); G.add(g); const c = actor(X.camello, .07, { manta: ['#7a3fa0', '#2f8a5a', '#c0392b'][i] }, 0, 0); G.remove(c.m); g.add(c.m);
        const k = cutMesh(X.rey(.06, { ...rp, e: EXPR.feliz })); k.position.set(-.004, .03, -.002); g.add(k); return { g, c }; });
      r.car = Array.from({ length: 18 }, (_, i) => { const m = cutMesh(X.caramelo(.012, ['#e23b3b', '#2f7bd6', '#f2c84b', '#3aa05a'][i % 4])); G.add(m); return m; });
      setCam([[0, ANCHO], [3.6, [0, .15, .66, 0, .085, .14]]]); return r; },
    update(r, t) { r.nieve(t + 27); const R = semilla(9);
      r.reyes.forEach(({ g, c }, i) => { g.position.set(-.3 + .15 * t - i * .11 + .02, Math.abs(Math.sin(t * 7 + i)) * .002, .13 + i * .015); c.set({ guino: i === 0 && t > 2.75 && t < 3.3 ? 1 : 0 }); });
      r.car.forEach((m, i) => { const t0 = .4 + i * .14, src = r.reyes[i % 3].g.position, p = lanzado(t, { t0, x0: src.x, y0: .07, vx: .05 + R() * .12, vy: .3 + R() * .2, g: 1.4, rest: .3, giro: 10 }); m.visible = t > t0; m.position.set(p.x, p.y + .004, src.z + .03 + (i % 3) * .02); m.rotation.z = p.rot; }); } },
  s17: { dur: 4.5, build() { pagina('interior'); const r = {};
      r.arbol = put(A.pine(.12, '#3e8a4a', '#2e6b39', 4, 4), -.11, .06); r.vent = put(X.ventana(.09, .09), .1, .03, .06); [0, .025].forEach((dx, i) => put(X.zapato(.018, ['#5a3a22', '#c8202a'][i]), .088 + dx, .037, .0655));
      r.noel = actor(P.papaNoel, .085, {}, .045, .15); r.mel = actor(X.rey, .085, X.REYES[0], -.035, .15); r.reg = regalos(12, 5, .01, .2, .17);
      sombra(.045, .15, .03); sombra(-.035, .15, .03);
      setCam([[0, [.005, .105, .76, .005, .07, .12]], [4.5, [.005, .1, .71, .005, .068, .13]]]); return r; },
    update(r, t) { popup(r.noel.m, t, .2); popup(r.mel.m, t, .4); r.reg(t, 2.9);
      const eN = exprAt([[0, 'neutra'], [1.2, 'pensativo'], [2.9, 'risa']], t); eN.mira = t < 2.9 ? [-.8, 0] : [0, 0];
      const eM = exprAt([[0, 'neutra'], [1.2, 'pensativo'], [2.9, 'feliz']], t); eM.mira = t < 2.9 ? [.8, 0] : [0, 0];
      r.noel.set({ e: eN, parpadeo: blink(t, [2.2]) }); r.mel.set({ e: eM, parpadeo: blink(t, [1.8, 3.9]) }); } },
  s18: { dur: 4.3, build() { const r = calle({ abuela: true, testigo: true }); r.polvo = polvo(0, .076);
      setCam([[0, ANCHO], [2.5, [-.03, .15, .7, -.028, .095, .13]], [4.3, [-.07, .095, .52, -.075, .06, .2]]]); return r; },
    update(r, t) { const T = 1.5; r.nieve(t + 30); if (t < T - .22) r.hoja.rotation.y = -.45 * eio(seg(t, .5, .8)); portazo(r, t, T, -.45); r.polvo(t, T);
      r.abu.set({ e: EXPR.enfado, parpadeo: 0 }); r.noel.set({ e: exprAt([[0, 'feliz'], [T, 'triste']], t, .15), parpadeo: blink(t, [2.4]) });
      const et = exprAt([[0, 'neutra'], [T + .1, 'asombro'], [2.9, 'picaro']], t); et.mira = t < 2.7 ? [.7, 0] : [0, 0];
      r.tes.set({ e: et, sinSombrero: true, parpadeo: blink(t, [.9]) }); } },
};

const id = q.get('shot') || 's09', S = SHOTS[id], R = S.build();
window.DUR = S.dur;
window.render = t => { S.update(R, t); aplicaCam(t); scene.updateMatrixWorld(true); post.composer.render(); };
window.render(Number(q.get('t') || 0)); window.READY = true;
