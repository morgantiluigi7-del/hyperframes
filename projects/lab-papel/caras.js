// Caras fluidas: cada expresión es un conjunto de números; entre dos expresiones se interpola, así la cara cambia suave.
import { INK } from './paper.js';
const TAU = Math.PI * 2;
// ojo: 0 cerrado … 1 normal … 1.4 muy abierto · ceja: -1 enfado … 0 neutra … 1 sorpresa/pena · cejaS: separación vertical
// boca: abre 0…1, curva -1 triste … 1 sonrisa, ancho 0.6…1.4 · mira: [x,y] pupilas · rubor 0…1 · sudor 0…1
export const EXPR = {
  neutra:   { ojo: 1,   ceja: 0,    alto: 0,   abre: 0,   curva: .15, ancho: .8, mira: [0, 0], rubor: 0, sudor: 0, guino: 0 },
  feliz:    { ojo: .95, ceja: .35,  alto: .1,  abre: .35, curva: 1,   ancho: 1.1, mira: [0, 0], rubor: .5, sudor: 0, guino: 0 },
  risa:     { ojo: .15, ceja: .5,   alto: .2,  abre: .9,  curva: 1,   ancho: 1.3, mira: [0, 0], rubor: .8, sudor: 0, guino: 0 },
  asombro:  { ojo: 1.4, ceja: 1,    alto: .5,  abre: .8,  curva: 0,   ancho: .55, mira: [0, 0], rubor: 0, sudor: 0, guino: 0 },
  susto:    { ojo: 1.45, ceja: .9,  alto: .6,  abre: .55, curva: -.7, ancho: 1.2, mira: [0, 0], rubor: 0, sudor: 1, guino: 0 },
  enfado:   { ojo: .7,  ceja: -1,   alto: -.2, abre: .05, curva: -.9, ancho: .9, mira: [0, 0], rubor: .3, sudor: 0, guino: 0 },
  triste:   { ojo: .8,  ceja: .8,   alto: 0,   abre: .05, curva: -1,  ancho: .7, mira: [0, .6], rubor: 0, sudor: 0, guino: 0 },
  picaro:   { ojo: .9,  ceja: -.3,  alto: .1,  abre: .1,  curva: .8,  ancho: .9, mira: [.6, 0], rubor: .2, sudor: 0, guino: 1 },
  pensativo:{ ojo: .85, ceja: .4,   alto: .2,  abre: 0,   curva: -.2, ancho: .5, mira: [-.6, -.7], rubor: 0, sudor: 0, guino: 0 },
  pasmado:  { ojo: 1.3, ceja: .6,   alto: .3,  abre: .35, curva: -.3, ancho: .6, mira: [0, 0], rubor: 0, sudor: .4, guino: 0 },
};
const L = (a, b, t) => a + (b - a) * t;
export function mezcla(a, b, t) {
  const r = {}; for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => L(v, b[k][i], t)) : L(a[k], b[k], t); return r;
}
// cx,cy centro de la cara, r radio de la cabeza; parpadeo 0..1 multiplica el ojo
export function cara(x, cx, cy, r, e, o = {}) {
  const { parpadeo = 0, boca = true, piel = '#ffffff', tinta = INK } = o;
  const sep = r * .34, oy = cy - r * .08, oh = r * .19 * e.ojo * (1 - parpadeo), ow = r * .12 * (.85 + e.ojo * .15);
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const ex = cx + s * sep, cerrado = oh < r * .03 || (e.guino > .5 && s === -1);
    if (cerrado) { // ojo cerrado: arco (feliz si sonríe)
      x.beginPath(); const k = e.curva > .3 ? -1 : 1; x.moveTo(ex - ow, oy); x.quadraticCurveTo(ex, oy + k * r * .12, ex + ow, oy); x.lineWidth = r * .07; x.strokeStyle = tinta; x.stroke();
    } else {
      x.beginPath(); x.ellipse(ex, oy, ow, oh, 0, 0, TAU);
      if (e.ojo > 1.15) { x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = r * .045; x.strokeStyle = tinta; x.stroke(); // ojo grande con pupila
        x.beginPath(); x.arc(ex + e.mira[0] * ow * .4, oy + e.mira[1] * oh * .4, ow * .5, 0, TAU); x.fillStyle = tinta; x.fill();
      } else { x.fillStyle = tinta; x.fill(); }
      x.beginPath(); x.arc(ex + e.mira[0] * ow * .3 - ow * .3, oy + e.mira[1] * oh * .3 - oh * .35, ow * .25, 0, TAU); x.fillStyle = '#ffffff'; x.fill();
    }
    // ceja: inclinación (enfado baja hacia dentro, pena sube hacia dentro)
    const by = oy - r * .3 - e.alto * r * .14 - (e.ojo - 1) * r * .12, inn = e.ceja * r * .1;
    x.beginPath(); const xi = ex - s * ow * 1.25, xo = ex + s * ow * 1.25; x.moveTo(xo, by + r * .02); x.quadraticCurveTo(ex, by - r * .06, xi, by - inn);
    x.lineWidth = r * .065; x.strokeStyle = tinta; x.stroke();
  }
  if (e.rubor > .01) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * r * .55, cy + r * .2, r * .15, r * .08, 0, 0, TAU); x.fillStyle = `rgba(255,120,140,${.5 * e.rubor})`; x.fill(); }
  if (e.sudor > .01) { x.save(); x.globalAlpha = e.sudor; x.beginPath(); const sx = cx + r * .78, sy = cy - r * .45; x.moveTo(sx, sy - r * .18); x.quadraticCurveTo(sx + r * .12, sy, sx, sy + r * .06); x.quadraticCurveTo(sx - r * .12, sy, sx, sy - r * .18); x.fillStyle = '#8fd3ff'; x.fill(); x.lineWidth = r * .03; x.strokeStyle = tinta; x.stroke(); x.restore(); }
  if (!boca) return;
  const my = cy + r * .42, mw = r * .3 * e.ancho, mh = r * .32 * e.abre, cv = e.curva * r * .16;
  x.beginPath();
  if (mh < r * .03) { x.moveTo(cx - mw, my - cv * .5); x.quadraticCurveTo(cx, my + cv, cx + mw, my - cv * .5); x.lineWidth = r * .065; x.strokeStyle = tinta; x.stroke(); }
  else { x.moveTo(cx - mw, my - cv * .5); x.quadraticCurveTo(cx, my + cv - mh * .3, cx + mw, my - cv * .5); x.quadraticCurveTo(cx, my + cv + mh * 1.6, cx - mw, my - cv * .5); x.closePath(); x.fillStyle = '#3a1a1a'; x.fill(); x.lineWidth = r * .05; x.strokeStyle = tinta; x.stroke();
    x.save(); x.clip(); x.beginPath(); x.ellipse(cx, my + cv + mh * 1.1, mw * .55, mh * .45, 0, 0, TAU); x.fillStyle = '#e8737a'; x.fill(); x.restore(); }
}
