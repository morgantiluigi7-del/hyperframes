// Gancho de «La Lotería de Navidad» (Short 9:16, 30 fps): solo los primeros 4,7 s, para aprobarlo antes de producir el resto.
// Voz: «Esta bola de madera vale cuatrocientos mil euros. Y la canta un niño.» (ElevenLabs, tiempos reales de cada palabra).
// Plano 1 (0-1,05) macro de la bola rodando · 2 (1,05-2,62) pull-back que descubre el bombo, el Testigo y el cartel
// · 3 (2,62-3,30) reacción del Testigo · 4 (3,30-4,85) el niño coge la bola y la canta.
import { THREE, crearLienzo, V, W, H, lerp, seg, ss, clamp, eo, eio, back, toon, caja, cilindro, esfera, conTinta, textura, INK, TAU } from '../nucleo.js';
import { Luz } from '../luz.js';
import { Personaje } from '../personaje.js';
import { Camara, MOV } from '../camara.js';
import { POSES } from '../esqueleto.js';

const FPS = 30, DUR = 4.9;
const fuente = new FontFace('MontserratBlack', 'url(./fuentes/Montserrat-Black.woff2)', { weight: '900' }); await fuente.load(); document.fonts.add(fuente);
// palabras con los tiempos que devolvió la generación de voz
const PAL = [['esta', .08, .32], ['bola', .36, .56], ['de', .6, .64], ['madera', .68, 1.04], ['vale', 1.2, 1.36], ['cuatrocientos', 1.4, 2.16], ['mil', 2.32, 2.48], ['euros', 2.56, 3.227],
  ['y', 3.253, 3.28], ['la', 3.36, 3.52], ['canta', 3.627, 3.84], ['un', 3.92, 4.0], ['niño', 4.12, 4.72]].map(([text, start, end]) => ({ text, start, end }));
const pal = n => PAL.find(p => p.text === n).start;
const TOMA = 3.3;                                   // el niño coge la bola
const CORTES = [0, 1.05, 2.62, 3.30];               // inicio de cada plano

const { renderer, final, pinta } = crearLienzo();
const salida = document.createElement('canvas'); salida.width = W; salida.height = H; salida.style.cssText = 'position:absolute;left:0;top:0';
document.getElementById('w').appendChild(salida); const o = salida.getContext('2d');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .03, 80); scene.add(cam);
const luz = new Luz(scene, { hora: 18.6, niebla: [40, 120] });

// ---------- escenario: tablado del Teatro Real (versión de dibujo), telón rojo al fondo ----------
const madera = textura(512, 512, (c, w, h) => { c.fillStyle = '#8a5530'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#7b4a28' : '#946038'; c.fillRect(0, i * 32, w, 31); c.fillStyle = '#4a2c16'; c.fillRect(0, i * 32, w, 2); } }, [3, 3]);
const suelo = new THREE.Mesh(new THREE.BoxGeometry(12, .12, 12), toon('#ffffff', { map: madera })); suelo.position.set(0, -.06, 2); suelo.receiveShadow = true; scene.add(suelo);
const telonTex = textura(512, 512, (c, w, h) => { for (let i = 0; i < 16; i++) { const g = c.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, '#5e0a16'); g.addColorStop(.5, '#b01b2e'); g.addColorStop(1, '#5e0a16'); c.fillStyle = g; c.fillRect(i * 32, 0, 32, h); } }, [3, 1]);
const telon = new THREE.Mesh(new THREE.BoxGeometry(14, 6, .2), toon('#ffffff', { map: telonTex })); telon.position.set(0, 3, 4.2); telon.receiveShadow = true; scene.add(telon);
for (const x of [-3.3, 3.3]) scene.add(cilindro(.22, .26, 6, '#d9a21b', x, 3, 3.5, .02, 14)); // columnas doradas
scene.add(caja(14, .3, .3, '#d9a21b', 0, 5.4, 3.9, .02));                                         // cenefa dorada
luz.lampara(V(0, 4.4, 0), '#ffe2a8', 9, 11, true);

// ---------- el bombo: jaula transparente que gira, bolas dentro, manivela y mesa ----------
const MESA_Y = .75, BX = .35, BZ = 1.1, BR = .5;
const mesa = caja(1.6, .06, 1.4, '#5a3a22', BX, MESA_Y - .03, .85, .02); scene.add(mesa);
for (const [dx, dz] of [[-.72, -.6], [.72, -.6], [-.72, .6], [.72, .6]]) scene.add(caja(.07, MESA_Y - .06, .07, '#3f2813', BX + dx, (MESA_Y - .06) / 2, .85 + dz, .012));
const panel = caja(1.6, .5, .04, '#3f2813', BX, MESA_Y - .3, .15, .012); scene.add(panel);          // frente de la mesa (lleva el cartel)
const bombo = new THREE.Group(); bombo.position.set(BX, MESA_Y + BR + .08, BZ); scene.add(bombo);
for (const sx of [-1, 1]) { const pie = caja(.06, BR + .1, .3, '#d9a21b', BX + sx * .68, MESA_Y + (BR + .1) / 2, BZ, .015); scene.add(pie); }
const eje = cilindro(.035, .035, 1.5, '#d9a21b', 0, 0, 0, .01, 10); eje.rotation.z = Math.PI / 2; bombo.add(eje);
const jaula = new THREE.Group(); bombo.add(jaula);
const cristal = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 16), new THREE.MeshToonMaterial({ color: '#e8dcc0', transparent: true, opacity: .2, depthWrite: false })); jaula.add(cristal);
for (let k = 0; k < 4; k++) { const aro = new THREE.Mesh(new THREE.TorusGeometry(BR, .018, 8, 40), toon('#d9a21b')); aro.rotation.y = Math.PI / 2 + k * Math.PI / 4; conTinta(aro, .008); jaula.add(aro); }
const cols = ['#f4ead2', '#d7263d', '#1e6fd9', '#ffd23f', '#2f9e55'];
for (let i = 0; i < 18; i++) { const a = i * 2.4, b = i * 1.3; jaula.add(esfera(.05, cols[i % 5], Math.sin(a) * Math.cos(b) * .36, Math.sin(b) * .34, Math.cos(a) * Math.cos(b) * .36, .008)); }
const manivela = new THREE.Group(); manivela.position.set(.78, 0, 0); bombo.add(manivela);
manivela.add(cilindro(.02, .02, .3, '#d9a21b', 0, .15, 0, .008, 8)); manivela.add(esfera(.045, '#d7263d', 0, .31, 0, .008));
// canaleta por la que sale la bola
const canal = caja(.22, .03, .62, '#c98a2b', BX, MESA_Y + .02, .5, .012); scene.add(canal);
for (const sx of [-1, 1]) scene.add(caja(.02, .06, .62, '#c98a2b', BX + sx * .12, MESA_Y + .05, .5, .008));

// ---------- cartel «400.000 €» en el frente de la mesa (aparece con «cuatrocientos») ----------
const cartelTex = textura(1024, 320, (c, w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.lineWidth = 22; c.strokeStyle = INK; c.strokeRect(11, 11, w - 22, h - 22);
  c.fillStyle = '#c8202a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 190px MontserratBlack'; c.fillText('400.000 €', w / 2, h / 2 + 8); });
const cartelMat = new THREE.MeshBasicMaterial({ map: cartelTex, toneMapped: false }), lado = toon('#3a2a20');
const cartel = new THREE.Mesh(new THREE.BoxGeometry(1.0, .31, .04), [lado, lado, lado, lado, lado, cartelMat]); cartel.position.set(-.05, MESA_Y - .3, .115); conTinta(cartel, .012); scene.add(cartel);

// ---------- la bola de madera: «?» en cuatro caras, rueda por la canaleta ----------
const R = .085;
const bolaTex = textura(512, 256, (c, w, h) => { c.fillStyle = '#e0aa5e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.strokeStyle = i % 3 ? 'rgba(150,90,35,.35)' : 'rgba(255,225,160,.3)'; c.lineWidth = 1 + (i % 4); c.beginPath(); const y0 = i * h / 60; c.moveTo(0, y0); for (let x = 0; x <= w; x += 32) c.lineTo(x, y0 + Math.sin(x * .03 + i) * 5); c.stroke(); }
  c.fillStyle = '#b97a34'; c.fillRect(0, h * .42, w, h * .16);
  for (let i = 0; i < 2; i++) { const cx = (i + .5) * w / 2; c.fillStyle = '#fff1cf'; c.beginPath(); c.ellipse(cx, h / 2, 78, 78, 0, 0, TAU); c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 118px MontserratBlack'; c.fillText('?', cx, h / 2 + 8); } });
const bola = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.MeshStandardMaterial({ map: bolaTex, roughness: .32, metalness: .08, bumpMap: bolaTex, bumpScale: .6 })); bola.castShadow = true; bola.receiveShadow = true; conTinta(bola, .008); scene.add(bola);
// luz propia de la bola: cálida desde arriba y delante, y un contraluz dorado que marca el borde
const luzBola = new THREE.PointLight('#ffe2b0', 1.1, 3.0, 1.6); scene.add(luzBola);
const contra = new THREE.PointLight('#ffb84a', .8, 2.5, 1.6); scene.add(contra);
const Z0 = .62, Z1 = .22, BY = MESA_Y + .035 + R;      // sale por el hueco del bombo y rueda hacia el público
const bolaMesa = t => V(BX, BY, lerp(Z0, Z1, eo(seg(t, 0, 1.25))));

const bolaEn = t => t < TOMA - .02 ? bolaMesa(t) : bolaMesa(TOMA - .02).lerp(pj.nino.pose(t).brazos[1].mano.clone().add(V(0, .03, 0)), ss(seg(t, TOMA - .02, TOMA + .1)));
// ---------- reparto: el Testigo y el niño que canta ----------
const pj = {};
pj.tes = new Personaje(scene, cam, luz, { suelo: () => 0, semilla: 3, yaw0: Math.PI + .25, camino: [[0, -.85, .35]],
  poses: [[0, 'de_pie'], [1.2, 'pensar', .3], [pal('cuatrocientos'), 'de_pie', .25], [2.56, 'asustado', .18, 'golpe'], [3.5, 'asustado'], [4.1, 'brazos_arriba', .3, 'rebote']],
  mira: [[0, x => bolaMesa(x), .2], [2.9, 'camara', .25], [3.6, x => pj.nino.pose(x).cabeza, .25]],
  expr: [[0, 'pensativo'], [pal('vale'), 'duda'], [pal('euros'), 'asombro'], [3.2, 'pasmado'], [4.1, 'asombro']],
  sombreroSalta: [2.6] });
const TOMAR = { ...POSES.de_pie, manoD: [.05, .16, .45], formaD: 1, incl: .1, codos: .3 };
const habla = (a, b) => ({ palabras: PAL.filter(p => p.start >= a - .01 && p.end <= b + .01) });
pj.nino = new Personaje(scene, cam, luz, { suelo: () => 0, semilla: 9, escala: .8, yaw0: Math.PI - .2, camino: [[0, .76, -.02]], giros: [[2.7, -.85, .4], [3.45, Math.PI - .25, .35]],
  poses: [[0, 'de_pie'], [2.9, TOMAR, .35], [3.5, 'senalar_arriba', .35, 'rebote']],
  mira: [[0, 'camara', .2], [2.9, x => bolaMesa(x), .2], [3.5, 'camara', .25]],
  expr: [[0, 'neutra'], [3.2, 'sonrisa'], [3.5, 'feliz']], voz: { ...habla(3.25, 4.75), gan: 1 } },
  { sombrero: null, ropa: 'abrigo', colorRopa: '#2a3b7a', pajarita: null });

// ---------- cámara: 4 planos, ninguno quieto ----------
const planos = [
  { desde: 0, mov: MOV.orbita({ objetivo: x => bolaMesa(x), radio: .62, alto: .16, ang0: Math.PI + .75, ang1: Math.PI - .15, fov: 38, t0: 0, t1: CORTES[1], ease: 'sale' }) },
  { desde: CORTES[1], mov: MOV.dolly({ desde: [.32, .98, -.1], hasta: [.15, 1.65, -3.9], mira: x => bolaMesa(x).lerp(V(.1, 1.0, 1.0), ss(seg(x, 1.2, 2.4))), fov: 40, fov2: 48, t0: CORTES[1], t1: CORTES[2], ease: 'suave' }) },
  { desde: CORTES[2], mov: MOV.dolly({ desde: [-.2, 1.4, -1.9], hasta: [-.55, 1.45, -1.3], mira: x => pj.tes.pose(x).cabeza.add(V(0, -.05, 0)), fov: 38, t0: CORTES[2], t1: CORTES[3] + .1 }) },
  { desde: CORTES[3], mov: MOV.orbita({ objetivo: x => bolaEn(x), radio: 1.0, alto: .1, ang0: Math.PI + .6, ang1: Math.PI - .4, fov: 36, t0: CORTES[3], t1: DUR, ease: 'suave' }) },
];
const camara = new Camara(cam, planos.map(p => ({ ...p, mano: .1 })), { impactos: [[2.56, 1]] });

// ---------- un fotograma ----------
const quitar = p => { p.lam.visible = false; };
function escena(t) {
  luz.set(18.6, t); camara.aplica(t);
  // bombo girando (más rápido hasta que cae la bola, luego frena) y manivela que da vueltas
  const giro = t * 2.4; jaula.rotation.x = giro; manivela.rotation.x = giro;
  // cartel: salta con «cuatrocientos»
  const k = back(seg(t, pal('cuatrocientos') - .05, pal('cuatrocientos') + .3)); cartel.scale.setScalar(Math.max(.001, k)); cartel.visible = t >= pal('cuatrocientos') - .06;
  // bola: rueda hasta que el niño la coge, entonces sigue su mano
  const mano = pj.nino.pose(Math.max(t, TOMA - .02)).brazos[1].mano;
  if (t < TOMA - .02) { const p = bolaMesa(t); bola.position.copy(p); bola.rotation.x = (p.z - Z1) / R; bola.rotation.y = 0; }
  else { const u = ss(seg(t, TOMA - .02, TOMA + .1)); bola.position.copy(bolaMesa(TOMA - .02)).lerp(pj.nino.pose(t).brazos[1].mano.clone().add(V(0, .03, 0)), u); bola.rotation.x = 0; bola.rotation.y = Math.sin(t * 2.2) * .7; }
  luzBola.position.copy(bola.position).add(V(-.25, .45, -.5)); contra.position.copy(bola.position).add(V(.3, .25, .55));
  const foco = pj.tes.pose(t); luz.enfoca(foco.cad, cam);
  for (const n in pj) pj[n].actualiza(t);
  renderer.render(scene, cam);
}
function subtitulo(ctx, t) {
  let w = null; for (let i = 0; i < PAL.length; i++) { const n = PAL[i + 1]; if (t >= PAL[i].start - .02 && t < (n ? Math.min(n.start - .02, PAL[i].end + .35) : PAL[i].end + .2)) { w = PAL[i]; break; } }
  if (!w) return; const u = clamp((t - w.start) / (3 / FPS)), sc = lerp(1.15, 1.0, u);
  ctx.save(); ctx.translate(W / 2, 1382); ctx.scale(sc, sc); ctx.font = '900 76px MontserratBlack'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 16; ctx.strokeStyle = '#000000'; ctx.strokeText(w.text, 0, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(w.text, 0, 0); ctx.restore();
}
function fotograma(t) {
  o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.filter = 'none';
  pinta(escena, t, 1); o.drawImage(final, 0, 0);
  // luz cálida de teatro: viñeta suave
  const g = o.createRadialGradient(W / 2, H * .46, H * .25, W / 2, H * .46, H * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,10,0,.35)'); o.fillStyle = g; o.fillRect(0, 0, W, H);
  subtitulo(o, t);
}
window.DUR = Math.round(DUR * FPS) / FPS;
window.dbg = t => ({ mano: pj.nino.pose(t).brazos[1].mano.toArray().map(v => +v.toFixed(3)), bola: bolaMesa(TOMA - .02).toArray().map(v => +v.toFixed(3)) });
window.render = t => fotograma(t);
window.render(+(new URLSearchParams(location.search).get('t') || 0)); window.READY = true;
