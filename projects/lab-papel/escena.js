// Prueba fase 1: Papá Noel ante la puerta de la abuela (Madrid, 1935), en estilo libro desplegable de papel.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { makeBook, coverCanvases, texOf } from './book.js';
import { cutMesh, blobShadow } from './cutmesh.js';
import { makePost } from './post.js';
import { cv, paperFill, blob, sh } from './paper.js';
import { mulberry } from './lib.js';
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
put(P.fachada(.17, .2), 0, .07);
const hoja = cutMesh(P.hoja(.094)); hoja.position.set(-.0285, 0, .0712); hoja.rotation.y = -1.25; book.stage.add(hoja);
put(P.abuela(.07), .002, .074);
put(P.papaNoel(.085), .035, .15);
put(P.testigo(.07, { brazoD: 'senala', cara: 'asombro' }), -.085, .2);
for (const [x, z, r] of [[.035, .15, .03], [-.085, .2, .02]]) { const b = blobShadow(r, .35); b.position.set(x, .0005, z); book.stage.add(b); }

const sun = new THREE.DirectionalLight('#dfe4ff', 1.6); sun.position.set(.4, .6, .8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -.35, right: .35, top: .35, bottom: -.35, near: .1, far: 3 }); sun.shadow.bias = -.0004; scene.add(sun);
post.bloom.strength = .05; renderer.toneMappingExposure = .8;

window.render = () => {
  const c = (q.get('cam') || '-0.02,0.2,0.88,-0.02,0.112,0.13').split(',').map(Number);
  cam.position.set(c[0], c[1], c[2]); const tg = new THREE.Vector3(c[3], c[4], c[5]); cam.lookAt(tg); cam.updateProjectionMatrix();
  post.dof.focus = cam.position.distanceTo(new THREE.Vector3(0, .05, .15)); post.dof.aper = 1.6;
  scene.updateMatrixWorld(true); post.composer.render();
};
window.render(0); window.READY = true;
