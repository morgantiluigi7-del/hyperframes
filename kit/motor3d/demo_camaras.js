// Demo de cámara (16,5 s): los movimientos nuevos de la biblia de dirección, uno tras otro, enlazados.
//  0-3,2 revelar (pull-back) · 3,2-6,2 subir la mirada (tilt reveal) · wipe con un pergamino · 6,3-9,8 atravesar un cartel (push through)
//  9,9-12,9 macro con profundidad de campo real · 12,9 disolvencia en movimiento de día a noche
import { THREE, crearLienzo, V, W, H, lerp, seg, ss, toon } from './nucleo.js';
import { Luz } from './luz.js';
import { Escenario } from './escenario.js';
import { Personaje } from './personaje.js';
import { Camara, MOV } from './camara.js';
const { renderer, g, capa, f, pinta } = crearLienzo();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .05, 220); scene.add(cam);
const luz = new Luz(scene, { hora: 16.5, niebla: [18, 70] });
const esc = new Escenario(scene, luz, { semilla: 1935, nieve: true });
esc.calle({ z0: -45, z1: 45 }).fila(-1, -45, 45, { tiendas: .3 }).fila(1, -45, 45, { tiendas: .3 });
for (const [x, z] of [[-2.75, -8], [2.75, -3], [-2.75, 3.5], [2.75, 9], [-2.75, 14], [2.75, -14], [-2.75, -19]]) esc.farola(x, z);
esc.banco(3.05, 1.6, -Math.PI / 2); esc.castanas(-3.0, 7.5, Math.PI / 2); esc.arbol(3.3, 5.2); esc.barril(-3.2, 1.2); esc.carro(-1.9, 13, .2);
esc.fondo({ z: 50 }); esc.clima({ tipo: 'nieve' }); esc.humo();
// cartel a través del que pasa la cámara
const madera = toon('#6b4a2b'), tabla = toon('#c9a063'), cuerda = toon('#2a1c10');
const caja = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
caja(.28, 4.2, .28, madera, -2.3, 2.1, -12.5); caja(.28, 4.2, .28, madera, 2.3, 2.1, -12.5); caja(5.0, .22, .26, madera, 0, 4.1, -12.5);
caja(3.9, .85, .12, tabla, 0, 3.1, -12.5); caja(.05, .6, .05, cuerda, -1.5, 3.7, -12.5); caja(.05, .6, .05, cuerda, 1.5, 3.7, -12.5);
// pergamino que cruza la lente (wipe)
const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const c2 = cv.getContext('2d');
c2.fillStyle = '#e8d9b0'; c2.fillRect(0, 0, 256, 512); c2.strokeStyle = '#1b1208'; c2.lineWidth = 18; c2.strokeRect(9, 9, 238, 494);
c2.fillStyle = '#b3261e'; c2.beginPath(); c2.arc(128, 400, 46, 0, 6.3); c2.fill(); c2.strokeStyle = '#1b1208'; c2.lineWidth = 8; c2.stroke();
for (let i = 0; i < 9; i++) { c2.strokeStyle = '#3a2a14'; c2.lineWidth = 7; c2.beginPath(); c2.moveTo(50, 70 + i * 28); c2.lineTo(206 - (i % 3) * 30, 70 + i * 28); c2.stroke(); }
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
const pergamino = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false, side: THREE.DoubleSide, depthTest: false }));
pergamino.renderOrder = 99; scene.add(pergamino);
const tes = new Personaje(scene, cam, luz, {
  suelo: 0, semilla: 4, camino: [[0, 0, 0]], yaw0: 0, mira: [[0, 'camara', .3]],
  poses: [[0, 'hablar'], [4.3, 'senalar', .4, 'rebote'], [6.4, 'de_pie', .4], [9.9, 'pensar', .5], [13.4, 'asombro' in {} ? 'de_pie' : 'de_pie', .4]],
  expr: [[0, 'sonrisa'], [2.8, 'feliz'], [4.4, 'picaro'], [6.4, 'neutra'], [9.9, 'duda'], [11.5, 'asombro'], [13.4, 'sonrisa']],
});
const cab = x => tes.pose(x).cabeza, pecho = x => tes.pose(x).pecho;
const camara = new Camara(cam, [
  { desde: 0, escena: 'dia', mano: .3, mov: MOV.revelar({ objetivo: pecho, desde: [.12, .06, .5], hasta: [3.2, 1.1, 7.2], mira: [0, 0, 0], miraFin: [0, -.15, -2], fov: 34, fov2: 44, arco: .9, t0: .15, t1: 3.1 }) },
  { desde: 3.2, escena: 'dia', mano: .2, entrada: 'corte', mov: MOV.subir_mirada({ pos: [.55, .2, 3.0], abajo: [0, .05, 0], arriba: x => cab(x).add(V(0, .08, 0)), retroceso: [-.15, .35, .8], fov: 44, fov2: 36, t0: 3.35, t1: 5.9 }) },
  { desde: 6.45, escena: 'dia', mano: .3, entrada: 'corte', mov: MOV.atravesar({ ruta: [[1.7, 1.5, 6.5], [1.3, 1.6, -3], [.2, 1.8, -12.5], [-.3, 1.9, -19]], adelante: .16, fov: 40, fov2: 48, t0: 6.45, t1: 9.7 }) },
  { desde: 9.95, escena: 'dia', mano: .1, entrada: 'barrido', dof: { apertura: .014, muestras: 14 },
    mov: MOV.dolly({ desde: [.35, 1.32, 1.35], hasta: [.2, 1.26, 1.05], mira: x => cab(x).add(V(0, -.08, 0)), fov: 36, t0: 9.95, t1: 12.9, ease: 'suave' }) },
  { desde: 13.0, escena: 'noche', mano: .25, entrada: 'disuelve', dur: .9, mov: MOV.dolly({ desde: [-2.6, 1.3, 7.5], hasta: [-1.1, 1.25, 4.2], mira: x => pecho(x).add(V(0, .05, 0)), fov: 38, t0: 12.5, t1: 16.5 }) },
], { impactos: [], wipes: [{ t: 5.85, dur: .9, obj: pergamino, ancho: .75, dist: .5, dir: 1, y: 0 }] });
// el corte del wipe coincide con el centro del pergamino
camara.planos[2].desde = camara.corteWipe(camara.wipes[0]);
const hora = tag => tag === 'noche' ? 21.6 : 16.5;
function dibuja(t, tag) { luz.set(hora(tag), t); const s = tes.pose(t); luz.enfoca(s.cad, cam); esc.actualiza(t, cam); tes.actualiza(t); renderer.render(scene, cam); }
const snap = document.createElement('canvas'); snap.width = W; snap.height = H; const sg = snap.getContext('2d');
window.DUR = 16.5;
window.render = t => {
  const d = camara.disuelve(t);
  if (!d) { const tag = camara.planos[camara.plano(t)].escena; pinta((tt, i, sub) => { camara.aplica(tt, i, sub); dibuja(tt, tag); }, t, camara.subfotogramas(t), camara.abre(t)); return; }
  g.clearRect(0, 0, W, H); camara.aplicaSt(d.A, t); dibuja(t, d.tagA); sg.clearRect(0, 0, W, H); sg.drawImage(renderer.domElement, 0, 0); sg.drawImage(capa, 0, 0);
  pinta(tt => { camara.aplicaSt(d.B, tt); dibuja(tt, d.tagB); }, t, 1);
  f.globalAlpha = 1 - d.k; f.drawImage(snap, 0, 0); f.globalAlpha = 1;
};
window.render(+(new URLSearchParams(location.search).get('t') || 0)); window.READY = true;
