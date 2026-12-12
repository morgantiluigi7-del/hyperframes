// Demo de los cinco kits (24 s): esqueleto, expresiones con voz, cámara, escenario y sol que ilumina las caras.
import { THREE, crearLienzo, V, W, H, lerp, seg, ss, clamp } from './nucleo.js';
import { Luz } from './luz.js';
import { Escenario } from './escenario.js';
import { Personaje } from './personaje.js';
import { Camara, MOV } from './camara.js';
import { combina } from './esqueleto.js';
const { renderer, g, pinta } = crearLienzo();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .05, 220); scene.add(cam);
const luz = new Luz(scene, { hora: 16.5, niebla: [18, 70] });
const esc = new Escenario(scene, luz, { semilla: 1935, nieve: true });
esc.calle({ z0: -45, z1: 45 }).fila(-1, -45, 45, { tiendas: .3 }).fila(1, -45, 45, { tiendas: .3 });
for (const [x, z] of [[-2.75, -8], [2.75, -3], [-2.75, 3.5], [2.75, 9], [-2.75, 14], [2.75, -14]]) esc.farola(x, z);
esc.banco(3.05, 1.6, -Math.PI / 2); esc.castanas(-3.0, 7.5, Math.PI / 2); esc.arbol(3.3, 5.2); esc.arbol(-3.3, -4); esc.barril(-3.2, 1.2); esc.barril(-3.35, .7); esc.carro(-1.9, 13, .2);
esc.fondo({ z: 50 }); esc.clima({ tipo: 'nieve' }); esc.humo();
const sueloEn = (x, z) => Math.abs(x) > 2.6 ? .14 : 0;
// voz de prueba: «Hola, soy el Testigo. ¿Ves esto? ¡Es Madrid!» con tiempos inventados para el ejemplo
const frase = [['Hola,', 6.15, 6.55], ['soy', 6.65, 6.85], ['el', 6.88, 6.98], ['Testigo.', 7.0, 7.55], ['¿Ves', 8.05, 8.3], ['esto?', 8.32, 8.75], ['¡Es', 9.7, 9.9], ['Madrid!', 9.92, 10.5]].map(([text, start, end]) => ({ text, start, end }));
const yawBanco = -Math.PI / 2;
const tes = new Personaje(scene, cam, luz, {
  suelo: sueloEn, semilla: 3,
  camino: [[0, -.5, -3.6], [4.2, -.5, 0], [11.2, -.5, 0], [13.4, 2.98, 1.6]],
  giros: [[13.25, yawBanco, .45]],
  mira: [[4.5, 'camara', .4], [11.1, null, .3], [14.6, 'camara', .5], [16.2, null, .5], [18.4, 'camara', .4]],
  poses: [[0, 'de_pie'], [4.5, 'saludar', .4, 'rebote'], [5.8, 'de_pie', .4], [6.1, 'hablar', .35], [7.6, 'encogerse', .35, 'rebote'], [8.4, 'senalar', .3, 'rebote'],
    [8.95, 'asustado', .14, 'golpe'], [9.6, 'celebrar', .3, 'rebote'], [10.4, 'orgulloso', .4], [11.1, 'de_pie', .3], [13.55, 'sentado', .55, 'suave'],
    [14.6, combina('sentado', 'hablar'), .4], [15.6, combina('sentado', 'pensar'), .5], [17.0, combina('sentado', 'aburrido'), .6], [18.4, 'sentado', .4], [19.1, 'de_pie', .5], [19.75, 'brazos_arriba', .2, 'rebote'], [20.6, 'presentar', .4, 'rebote']],
  saltos: [[19.85, .38, .55]], sombreroSalta: [8.95, 19.85],
  expr: [[0, 'neutra'], [2.2, 'sonrisa'], [4.5, 'feliz'], [6.1, 'sonrisa'], [7.6, 'duda'], [8.4, 'picaro'], [8.95, 'susto'], [9.6, 'risa'], [10.4, 'orgullo'], [11.1, 'decidido'],
    [13.6, 'aliviado'], [14.6, 'sonrisa'], [15.6, 'pensativo'], [17.0, 'aburrido'], [18.4, 'asombro'], [19.7, 'carcajada'], [20.6, 'feliz']],
  voz: { palabras: frase },
});
// la hora: de la tarde a la noche mientras está sentado (el sol baja y se encienden las farolas)
const hora = t => lerp(16.5, 22, ss(seg(t, 14.2, 18.6)));
const cab = x => tes.pose(x).cabeza, cad = x => tes.pose(x).cad;
const camara = new Camara(cam, [
  { desde: 0, mov: MOV.seguir({ objetivo: cad, off: [1.7, .45, 4.6], mira: [0, .25, 0], fov: 38, local: false }), mano: .35 },
  { desde: 4.3, mov: MOV.dolly({ desde: [1.2, 1.15, 4.2], hasta: [.4, 1.05, 3.2], mira: x => cab(x).add(V(0, -.25, 0)), fov: 38, t0: 4.3, t1: 6, ease: 'suave' }), mano: .25 },
  { desde: 6.0, mov: MOV.empuje({ objetivo: x => cab(x).add(V(0, -.12, 0)), dir: [.25, .05, 1], de: 2.6, a: 1.55, fov: 34, fov2: 31, t0: 6, t1: 10.8, ease: 'suave' }), mano: .3, entrada: 'corte' },
  { desde: 10.9, mov: MOV.grua({ objetivo: x => cad(x), de: [-2.5, 4.5, 3.5], a: [-1.6, .9, 2.4], fov: 40, t0: 10.9, t1: 13.6, ease: 'suave' }), mano: .2, entrada: 'barrido' },
  { desde: 13.7, mov: MOV.orbita({ objetivo: V(2.75, .75, 1.6), radio: 2.6, alto: .45, ang0: -2.2, ang1: -.9, fov: 38, t0: 13.7, t1: 18.8 }), mano: .15, entrada: 'corte' },
  { desde: 18.9, mov: MOV.vertigo({ objetivo: x => cab(x).add(V(0, -.2, 0)), dir: [-1, .12, .15], de: 1.6, a: 4.2, fov: 50, t0: 19.0, t1: 20.6 }), mano: .2, entrada: 'corte' },
  { desde: 21.2, mov: MOV.dolly({ desde: [.4, 1.6, 11.8], hasta: [-.5, 1.4, 10.4], mira: [-3.0, 1.1, 7.5], fov: 38, t0: 21.2, t1: 24 }), mano: .2, entrada: 'barrido' },
], { impactos: [[8.95, 1], [20.4, .6]] });
window.DUR = 24;
function fotograma(t) {
  luz.set(hora(t), t); camara.aplica(t);
  const s = tes.pose(t); luz.enfoca(s.cad, cam); esc.actualiza(t, cam); tes.actualiza(t);
  renderer.render(scene, cam);
}
window.render = t => pinta(fotograma, t, camara.subfotogramas(t));
window.render(+(new URLSearchParams(location.search).get('t') || 0)); window.READY = true;
