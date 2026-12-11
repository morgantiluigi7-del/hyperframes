// Prueba fase 1: Papá Noel ante la puerta de la abuela (Madrid, 1935), en estilo libro desplegable de papel.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { makeBook, coverCanvases, texOf } from './book.js';
import { cutMesh, blobShadow } from './cutmesh.js';
import { makePost } from './post.js';
import { cv, paperFill, blob, sh } from './paper.js';
import { mulberry, seg, eio, back, ss } from './lib.js';
import { EXPR, mezcla } from './caras.js';
import * as P from './personajes.js';

const q = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .004, 30);
const post = makePost(renderer, scene, cam, W, H);

const hdr = await new RGBELoader().loadAsync('assets/lounge.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .3; scene.environmentIntensity = .35;
scene.backgroundRotation.set(0, 2.3, 0); scene.environmentRotation.set(0, 2.3, 0);
const tl = new THREE.TextureLoader();
const wt = n => { const t = tl.load(`assets/walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); return t; };
const wd = wt('diff'); wd.colorSpace = THREE.SRGBColorSpace;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wd, normalMap: wt('nor_gl'), roughnessMap: wt('rough'), color: '#f0d2b0' }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);

const book = makeBook(coverCanvases(() => {})); scene.add(book.root); book.setOpen(Math.PI / 2);
// suelo: adoquines de Madrid
const g = cv(2048, 1396), gx = g.getContext('2d'); paperFill(gx, 2048, 1396, '#a69c8f', 3, .08);
const R = mulberry(7);
for (let y = 0; y < 1396; y += 58) for (let x = (y / 58 % 2) * 40; x < 2048; x += 82) { blob(gx, x + R() * 8, y + R() * 6, 34, 22, .12, Math.floor(R() * 99)); sh(gx, R() > .5 ? '#9a8f82' : '#b3a99b', 3, '#6f665c'); }
gx.fillStyle = '#d8ccb6'; gx.fillRect(0, 0, 2048, 330); // acera junto a la fachada
book.groundMat.map = texOf(g);
// fondo: noche de diciembre sobre los tejados
const s = cv(2048, 1396), sx = s.getContext('2d');
const gr = sx.createLinearGradient(0, 0, 0, 1396); gr.addColorStop(0, '#1c2350'); gr.addColorStop(1, '#5a4a7a'); sx.fillStyle = gr; sx.fillRect(0, 0, 2048, 1396);
for (let i = 0; i < 70; i++) { sx.beginPath(); sx.arc(R() * 2048, R() * 800, 3 + R() * 5, 0, 7); sx.fillStyle = '#ffeeb0'; sx.fill(); }
sx.beginPath(); sx.arc(1650, 260, 110, 0, 7); sx.fillStyle = '#fff3cf'; sx.fill();
sx.fillStyle = '#2a2546'; let xx = 0; while (xx < 2048) { const w = 160 + R() * 220, h = 380 + R() * 330; sx.fillRect(xx, 1396 - h, w, h); sx.beginPath(); sx.moveTo(xx - 10, 1396 - h); sx.lineTo(xx + w / 2, 1396 - h - 90); sx.lineTo(xx + w + 10, 1396 - h); sx.fill();
  for (let k = 0; k < 4; k++) { if (R() > .5) { sx.fillStyle = '#f7c86a'; sx.fillRect(xx + 25 + R() * (w - 60), 1396 - h + 60 + R() * (h - 140), 26, 36); sx.fillStyle = '#2a2546'; } } xx += w + 10; }
book.backMat.map = texOf(s);

const put = (item, x, z, y = 0) => { const m = cutMesh(item); m.position.set(x, y, z); book.stage.add(m); return m; };
// actor: recorte que se vuelve a dibujar en cada fotograma (cara y pose)
function actor(fn, hm, p0, x, z) { const it = fn(hm, p0), m = cutMesh(it), ctx = it.c.getContext('2d'); m.position.set(x, 0, z); book.stage.add(m);
  return { m, set(p) { const n = fn(hm, p); ctx.clearRect(0, 0, it.c.width, it.c.height); ctx.drawImage(n.c, 0, 0); m.userData.tex.needsUpdate = true; } }; }
// expresión en el tiempo t: claves [[t, nombre]], fundido de 0,25 s
function exprAt(keys, t, d = .25) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const prev = i > 0 ? EXPR[keys[i - 1][1]] : EXPR[keys[0][1]]; return mezcla(prev, EXPR[keys[i][1]], ss(Math.min(1, (t - keys[i][0]) / d))); }
const blink = (t, ts) => Math.max(0, ...ts.map(b => 1 - Math.abs(t - b) / .07));
put(P.fachada(.17, .2), 0, .07);
const hoja = cutMesh(P.hoja(.094)); hoja.position.set(-.0285, 0, .073); book.stage.add(hoja);
const abu = actor(P.abuela, .07, {}, .002, .0715);
const noel = actor(P.papaNoel, .085, {}, .035, .15);
const tes = actor(P.testigo, .07, {}, -.085, .2);
for (const [x, z, r] of [[.035, .15, .03], [-.085, .2, .02]]) { const b = blobShadow(r, .35); b.position.set(x, .0005, z); book.stage.add(b); }
const sun = new THREE.DirectionalLight('#dfe4ff', 1.6); sun.position.set(.4, .6, .8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -.35, right: .35, top: .35, bottom: -.35, near: .1, far: 3 }); sun.shadow.bias = -.0004; scene.add(sun);
post.bloom.strength = .05; renderer.toneMappingExposure = .8;

const CA = (q.get('cam') || '-0.02,0.2,0.88,-0.02,0.112,0.13').split(',').map(Number), CB = [-.03, .155, .7, -.028, .096, .13];
const PORTAZO = 1.9;
window.render = (t = Number(q.get('t') || 0)) => {
  // puerta: abierta, luego portazo con rebote
  const k = seg(t, PORTAZO, PORTAZO + .22); hoja.rotation.y = -1.25 * (1 - k * k) + (t > PORTAZO + .22 ? Math.sin((t - PORTAZO - .22) * 40) * .05 * Math.exp(-(t - PORTAZO - .22) * 9) : 0);
  abu.m.visible = t < PORTAZO + .18;
  const ea = exprAt([[0, 'neutra'], [.7, 'enfado']], t); ea.mira = [.6, t > .9 && t < 1.8 ? Math.sin((t - .9) * 7) * .9 : 0];
  abu.set({ e: ea, parpadeo: blink(t, [.45, 1.95]) });
  const en = exprAt([[0, 'feliz'], [PORTAZO + .2, 'susto'], [2.8, 'pasmado'], [4.4, 'triste']], t, .18);
  noel.set({ e: en, parpadeo: blink(t, [1.2, 3.3, 3.6, 5.2]) });
  const sal = t > PORTAZO + .2 && t < PORTAZO + .6 ? Math.sin((t - PORTAZO - .2) / .4 * Math.PI) * .006 : 0; noel.m.position.y = sal;
  const et = exprAt([[0, 'neutra'], [PORTAZO + .25, 'asombro'], [4.2, 'picaro']], t); et.mira = t < 4.2 ? [.7 * (1 - seg(t, 4, 4.2)), 0] : et.mira.map(v => v * 0);
  tes.set({ e: et, brazoD: t > PORTAZO + .3 && t < 4.1 ? 'senala' : 'abajo', parpadeo: blink(t, [.9, 3.0, 5.5]) });
  const u = eio(seg(t, 0, 6)), c = CA.map((v, i) => v + (CB[i] - v) * u);
  cam.position.set(c[0], c[1], c[2]); cam.lookAt(new THREE.Vector3(c[3], c[4], c[5])); cam.updateProjectionMatrix();
  post.dof.focus = cam.position.distanceTo(new THREE.Vector3(.0, .05, .16)); post.dof.aper = 1.6;
  scene.updateMatrixWorld(true); post.composer.render();
};
window.DUR = 6;
window.render(0); window.READY = true;
