// Hoja de poses: todas las poses del esqueleto, cada una en su estante, iluminadas por el sol.
import { THREE, crearLienzo, V, W, H, caja } from './nucleo.js';
import { Luz } from './luz.js';
import { Personaje } from './personaje.js';
import { POSES } from './esqueleto.js';
const { renderer, g, pinta } = crearLienzo();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(9, W / H, 1, 400); scene.add(cam);
const q = new URLSearchParams(location.search), luz = new Luz(scene, { hora: +(q.get('hora') || 16), giro: +(q.get('giro') || 2.6), niebla: [300, 400] });
const nombres = Object.keys(POSES), cols = 4, filas = Math.ceil(nombres.length / cols), dy = 1.75;
const ps = nombres.map((n, i) => { const x = ((i % cols) - (cols - 1) / 2) * 1.15, y = (filas - 1 - Math.floor(i / cols)) * dy;
  scene.add(caja(1.05, .06, .9, '#c9b48e', x, y - .03, 0, .015));
  return new Personaje(scene, cam, luz, { camino: [[0, x, 0]], yaw0: 0, suelo: y, poses: [[0, n]], expr: [[0, n === 'triste' ? 'triste' : n === 'asustado' ? 'susto' : n === 'celebrar' ? 'risa' : n === 'pensar' ? 'pensativo' : n === 'encogerse' ? 'duda' : n === 'orgulloso' ? 'orgullo' : n === 'aburrido' ? 'aburrido' : 'sonrisa']], semilla: i }); });
const centro = V(0, (filas - 1) * dy / 2 + .55, 0); cam.position.set(0, centro.y + 6, 75); cam.lookAt(centro); cam.updateMatrixWorld();
window.DUR = 1;
window.render = t => pinta(t => { luz.set(luz.hora, t); luz.enfoca(centro, cam); ps.forEach(p => p.actualiza(t + 2)); renderer.render(scene, cam);
  g.fillStyle = '#2c2838'; g.font = '600 22px sans-serif'; g.textAlign = 'center'; }, t);
window.render(0); window.READY = true;
