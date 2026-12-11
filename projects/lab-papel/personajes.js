// Personajes de papel de Testigo del Pasado (dibujo propio). Cada uno devuelve un recorte {c,w,h,ax,ay}.
import { cut } from './art.js';
import { sh, blob, rr, INK } from './paper.js';
import { cara, EXPR } from './caras.js';
const TAU = Math.PI * 2;
function limb(x, pts, lw) { x.beginPath(); x.moveTo(...pts[0]); if (pts.length === 3) x.quadraticCurveTo(...pts[1], ...pts[2]); else x.lineTo(...pts[1]); x.lineWidth = lw; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); }
// El Testigo: cabeza blanca redonda, contorno grueso, miembros de alambre, bombín, pajarita roja, guantes blancos, zapatos
export function testigo(hm, p = {}) {
  const { brazoI = 'abajo', brazoD = 'abajo' } = p;
  return cut(hm * .62, hm, (x, W, H) => {
    const cx = W / 2, r = W * .33, hy = H * .27, lw = W * .035;
    // piernas
    limb(x, [[cx, H * .62], [cx - W * .12, H * .93]], lw); limb(x, [[cx, H * .62], [cx + W * .12, H * .93]], lw);
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * W * .15, H * .945, W * .085, W * .045, 0, 0, TAU); sh(x, '#1d1b1a', lw * .6); }
    // tronco
    limb(x, [[cx, hy + r * .95], [cx, H * .62]], lw);
    // brazos
    const hombro = [cx, hy + r * 1.25];
    const mano = (pos, s) => pos === 'arriba' ? [cx + s * W * .42, hy - r * .2] : pos === 'senala' ? [cx + s * W * .47, hy + r * 1.1] : [cx + s * W * .2, H * .58];
    for (const [pos, s] of [[brazoI, -1], [brazoD, 1]]) { const m = mano(pos, s); limb(x, [hombro, [cx + s * W * .25, hy + r * 1.7], m], lw); x.beginPath(); x.arc(m[0], m[1], W * .06, 0, TAU); sh(x, '#ffffff', lw * .6); }
    // cabeza
    x.beginPath(); x.arc(cx, hy, r, 0, TAU); sh(x, '#ffffff', lw * 1.3);
    cara(x, cx, hy + r * .08, r, p.e || EXPR.neutra, { parpadeo: p.parpadeo || 0 });
    if (!p.sinSombrero) { // bombín
    x.beginPath(); x.ellipse(cx, hy - r * .78, r * 1.05, r * .17, 0, 0, TAU); sh(x, '#1d1b1a', lw * .5);
    x.beginPath(); x.moveTo(cx - r * .7, hy - r * .8); x.bezierCurveTo(cx - r * .75, hy - r * 1.75, cx + r * .75, hy - r * 1.75, cx + r * .7, hy - r * .8); x.closePath(); sh(x, '#1d1b1a', lw * .5); }
    // pajarita
    const by = hy + r * 1.08;
    x.beginPath(); x.moveTo(cx, by); x.lineTo(cx - r * .45, by - r * .22); x.lineTo(cx - r * .45, by + r * .22); x.closePath(); x.moveTo(cx, by); x.lineTo(cx + r * .45, by - r * .22); x.lineTo(cx + r * .45, by + r * .22); x.closePath(); sh(x, '#d62828', lw * .5);
    x.beginPath(); x.arc(cx, by, r * .1, 0, TAU); sh(x, '#a01818', lw * .4);
  }, { border: 12 });
}
// Papá Noel genérico con saco al hombro
export function papaNoel(hm, p = {}) {
  return cut(hm * .95, hm, (x, W, H) => {
    const cx = W * .45, lw = W * .02;
    // saco
    blob(x, W * .78, H * .3, W * .2, H * .2, .06, 5); sh(x, '#9a6b3f', lw); x.beginPath(); x.moveTo(W * .66, H * .17); x.lineTo(W * .74, H * .24); x.lineWidth = lw; x.stroke();
    // botas y piernas
    for (const s of [-1, 1]) { rr(x, cx + s * W * .1 - W * .06, H * .74, W * .12, H * .16, 8); sh(x, '#c8202a', lw); x.beginPath(); x.ellipse(cx + s * W * .11, H * .93, W * .1, H * .045, 0, 0, TAU); sh(x, '#1d1b1a', lw); }
    // abrigo
    x.beginPath(); x.moveTo(cx - W * .26, H * .78); x.quadraticCurveTo(cx - W * .3, H * .4, cx - W * .12, H * .33); x.lineTo(cx + W * .12, H * .33); x.quadraticCurveTo(cx + W * .3, H * .4, cx + W * .26, H * .78); x.closePath(); sh(x, '#d42a2f', lw);
    rr(x, cx - W * .28, H * .74, W * .56, H * .05, 10); sh(x, '#fff8ee', lw);
    rr(x, cx - W * .27, H * .58, W * .54, H * .05, 4); sh(x, '#1d1b1a', lw); rr(x, cx - W * .05, H * .575, W * .1, H * .06, 4); sh(x, '#f2c84b', lw * .8);
    // brazo al saco
    x.beginPath(); x.moveTo(cx + W * .15, H * .4); x.quadraticCurveTo(cx + W * .32, H * .36, W * .7, H * .2); x.lineWidth = W * .07; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = W * .05; x.strokeStyle = '#d42a2f'; x.stroke();
    // cabeza, barba, gorro
    x.beginPath(); x.arc(cx, H * .25, W * .13, 0, TAU); sh(x, '#ffd9b8', lw);
    blob(x, cx, H * .36, W * .16, H * .09, .08, 9); sh(x, '#fffdf7', lw);
    cara(x, cx, H * .245, W * .13, p.e || EXPR.neutra, { parpadeo: p.parpadeo || 0, boca: false });
    x.beginPath(); x.arc(cx, H * .27, W * .028, 0, TAU); sh(x, '#f2a48a', lw * .6);
    { const e = p.e || EXPR.neutra, mw = W * .05 * e.ancho, mh = W * .06 * e.abre, my = H * .33; x.beginPath(); x.ellipse(cx, my + e.curva * -2, mw, Math.max(mh, W * .008), 0, 0, TAU); x.fillStyle = '#3a1a1a'; x.fill(); }
    x.beginPath(); x.moveTo(cx - W * .14, H * .17); x.quadraticCurveTo(cx - W * .02, H * .02, cx + W * .2, H * .1); x.lineTo(cx + W * .14, H * .17); x.closePath(); sh(x, '#d42a2f', lw);
    rr(x, cx - W * .16, H * .155, W * .32, H * .04, 10); sh(x, '#fff8ee', lw); x.beginPath(); x.arc(cx + W * .21, H * .1, W * .04, 0, TAU); sh(x, '#fff8ee', lw);
  }, { border: 12 });
}
// Abuela en el umbral, brazos cruzados, ceño fruncido
export function abuela(hm, p = {}) {
  return cut(hm * .55, hm, (x, W, H) => {
    const cx = W / 2, lw = W * .03;
    x.beginPath(); x.moveTo(cx - W * .32, H * .97); x.quadraticCurveTo(cx - W * .34, H * .45, cx - W * .18, H * .36); x.lineTo(cx + W * .18, H * .36); x.quadraticCurveTo(cx + W * .34, H * .45, cx + W * .32, H * .97); x.closePath(); sh(x, '#2f2a3a', lw);
    x.beginPath(); x.moveTo(cx - W * .3, H * .42); x.lineTo(cx, H * .62); x.lineTo(cx + W * .3, H * .42); x.lineTo(cx + W * .2, H * .36); x.lineTo(cx - W * .2, H * .36); x.closePath(); sh(x, '#6d4b7a', lw);
    rr(x, cx - W * .28, H * .5, W * .56, H * .09, 18); sh(x, '#2f2a3a', lw);
    x.beginPath(); x.arc(cx, H * .24, W * .2, 0, TAU); sh(x, '#f1cfae', lw);
    x.beginPath(); x.arc(cx, H * .2, W * .21, Math.PI * 1.02, Math.PI * 1.98); sh(x, '#c9c6c2', lw); x.beginPath(); x.arc(cx, H * .055, W * .1, 0, TAU); sh(x, '#c9c6c2', lw);
    cara(x, cx, H * .25, W * .19, p.e || EXPR.enfado, { parpadeo: p.parpadeo || 0 });
  }, { border: 12 });
}
// Fachada madrileña de los años treinta con hueco de puerta y balcón
export function fachada(wm, hm) {
  return cut(wm, hm, (x, W, H) => {
    const lw = 7;
    x.beginPath(); x.rect(0, H * .08, W, H * .92); sh(x, '#e9c99b', lw);
    x.beginPath(); x.moveTo(-10, H * .1); x.lineTo(W * .5, 0); x.lineTo(W + 10, H * .1); x.closePath(); sh(x, '#b5553a', lw);
    // puerta (hueco oscuro con arco)
    const dw = W * .34, dx = W * .5 - dw / 2, dy = H * .52;
    x.beginPath(); x.moveTo(dx, H); x.lineTo(dx, dy + dw / 2); x.arc(W * .5, dy + dw / 2, dw / 2, Math.PI, 0); x.lineTo(dx + dw, H); x.closePath(); sh(x, '#3a2418', lw);
    x.beginPath(); x.moveTo(dx - 14, H); x.lineTo(dx - 14, dy + dw / 2); x.arc(W * .5, dy + dw / 2, dw / 2 + 14, Math.PI, 0); x.lineTo(dx + dw + 14, H); x.lineWidth = 16; x.strokeStyle = '#cdb08a'; x.stroke();
    // balcón y ventanas
    for (const u of [.2, .8]) { rr(x, W * u - W * .09, H * .22, W * .18, H * .22, 6); sh(x, '#ffcf6b', lw); x.beginPath(); x.moveTo(W * u, H * .22); x.lineTo(W * u, H * .44); x.lineWidth = 6; x.stroke(); }
    rr(x, W * .36, H * .2, W * .28, H * .24, 6); sh(x, '#5a8a7a', lw);
    x.beginPath(); x.rect(W * .32, H * .4, W * .36, H * .045); sh(x, '#6b6b6b', lw); x.strokeStyle = INK; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(W * .32 + i * W * .045, H * .35); x.lineTo(W * .32 + i * W * .045, H * .4); x.stroke(); } x.beginPath(); x.moveTo(W * .32, H * .35); x.lineTo(W * .68, H * .35); x.stroke();
    // corona navideña en la puerta: no (en 1935 no era costumbre); farol a la izquierda
    rr(x, W * .06, H * .55, W * .06, H * .09, 6); sh(x, '#ffd766', lw);
  }, { border: 14 });
}
export function hoja(hm) { // hoja de la puerta, bisagra a la izquierda
  return cut(hm * .52, hm, (x, W, H) => {
    x.beginPath(); x.moveTo(0, H); x.lineTo(0, W / 2); x.arc(W / 2, W / 2, W / 2, Math.PI, 0); x.lineTo(W, H); x.closePath(); sh(x, '#3f6b4f', 7);
    for (const v of [.3, .62]) { rr(x, W * .15, H * v, W * .7, H * .22, 8); sh(x, '#355a42', 5); }
    x.beginPath(); x.arc(W * .82, H * .58, 10, 0, TAU); sh(x, '#e0b84a', 4);
  }, { border: 8, ax: 0 });
}

export function sombrero(wm) { return cut(wm, wm * .6, (x, W, H) => {
  x.beginPath(); x.ellipse(W / 2, H * .82, W * .48, H * .14, 0, 0, TAU); sh(x, '#1d1b1a', 6);
  x.beginPath(); x.moveTo(W * .17, H * .8); x.bezierCurveTo(W * .14, -H * .1, W * .86, -H * .1, W * .83, H * .8); x.closePath(); sh(x, '#1d1b1a', 6); }, { border: 10, ay: .5 }); }
export function regalo(wm, col, cinta) { return cut(wm, wm, (x, W, H) => {
  rr(x, 0, H * .25, W, H * .75, 6); sh(x, col, 7); x.fillStyle = cinta; x.fillRect(W * .42, H * .25, W * .16, H * .75); x.fillRect(0, H * .52, W, H * .14);
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(W / 2 + s * W * .17, H * .16, W * .17, H * .1, s * .5, 0, TAU); sh(x, cinta, 6); } }, { border: 10, ay: .5 }); }
