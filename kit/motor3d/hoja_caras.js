// Hoja de expresiones: las 24 caras con la luz del sol de las 17:30 (cel shading, filo de luz).
import { THREE, crearLienzo, V, W, H, INK } from './nucleo.js';
import { Luz } from './luz.js';
import { Personaje } from './personaje.js';
import { EXPR, NOMBRES, cara } from './caras.js';
const { renderer, g, f } = crearLienzo();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .05, 100); cam.position.set(0, 1, 3); cam.lookAt(0, 1, 0); cam.updateMatrixWorld();
const q = new URLSearchParams(location.search), luz = new Luz(scene, { hora: +(q.get('hora') || 17.5), giro: +(q.get('giro') || 2.8) });
const p = new Personaje(scene, cam, luz, {}, {});
window.DUR = 1;
window.render = () => {
  f.fillStyle = '#2c2838'; f.fillRect(0, 0, W, H);
  const lv = p.luzVista(V(0, 1, 0));
  NOMBRES.forEach((n, i) => {
    const cx = 135 + (i % 4) * 270, cy = 150 + Math.floor(i / 4) * 300, r = 92, sd2 = [lv.dir.x, -lv.dir.y];
    f.fillStyle = 'rgba(255,255,255,.06)'; f.fillRect(cx - 128, cy - 140, 256, 290);
    p.cabeza(f, cx, cy, r, 1, 1, 0, lv);
    f.beginPath(); f.arc(cx, cy, r, 0, 7); f.lineWidth = 6; f.strokeStyle = INK; f.stroke();
    const yaw = [0, .35, -.35, 0][i % 4] * (i > 3 ? 1 : 0);
    cara(f, cx, cy, r, EXPR[n], { yaw, t: .7 });
    f.save(); f.translate(cx, cy - r * .78); f.beginPath(); f.ellipse(0, 0, r * 1.05, r * .17, 0, 0, 7); f.fillStyle = INK; f.fill(); f.beginPath(); f.moveTo(-r * .7, 0); f.bezierCurveTo(-r * .76, -r * .95, r * .76, -r * .95, r * .7, 0); f.fill(); f.fillStyle = '#5a1414'; f.fillRect(-r * .71, -r * .2, r * 1.42, r * .1); f.restore();
    f.fillStyle = '#f3ead8'; f.font = '600 26px sans-serif'; f.textAlign = 'center'; f.fillText(n, cx, cy + r + 42);
  });
};
window.render(0); window.READY = true;
