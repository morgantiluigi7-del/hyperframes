// Personajes y objetos nuevos del especial de Reyes (dibujo propio, estilo papel recortado)
import { cut } from './art.js';
import { sh, blob, rr, INK } from './paper.js';
import { cara, EXPR } from './caras.js';
const TAU = Math.PI * 2;
// Rey Mago genérico: manto, capa, barba, corona o turbante
export function rey(hm, p = {}) {
  const { manto = '#7a3fa0', capa = '#e0b43a', barba = '#f4f1ea', piel = '#f1cfae', turbante = false, e = EXPR.neutra, parpadeo = 0 } = p;
  return cut(hm * .62, hm, (x, W, H) => {
    const cx = W / 2, lw = W * .025;
    x.beginPath(); x.moveTo(cx - W * .42, H * .98); x.quadraticCurveTo(cx - W * .4, H * .45, cx - W * .2, H * .36); x.lineTo(cx + W * .2, H * .36); x.quadraticCurveTo(cx + W * .4, H * .45, cx + W * .42, H * .98); x.closePath(); sh(x, capa, lw);
    x.beginPath(); x.moveTo(cx - W * .3, H * .98); x.quadraticCurveTo(cx - W * .27, H * .5, cx - W * .14, H * .4); x.lineTo(cx + W * .14, H * .4); x.quadraticCurveTo(cx + W * .27, H * .5, cx + W * .3, H * .98); x.closePath(); sh(x, manto, lw);
    x.beginPath(); x.moveTo(cx, H * .42); x.lineTo(cx, H * .98); x.lineWidth = lw * 1.6; x.strokeStyle = capa; x.stroke();
    blob(x, cx, H * .41, W * .2, H * .12, .07, 4); sh(x, barba, lw);
    x.beginPath(); x.arc(cx, H * .28, W * .2, 0, TAU); sh(x, piel, lw);
    blob(x, cx, H * .375, W * .17, H * .06, .07, 7); sh(x, barba, lw);
    cara(x, cx, H * .275, W * .19, e, { parpadeo, boca: false });
    x.beginPath(); x.ellipse(cx, H * .345, W * .045 * e.ancho, Math.max(W * .01, W * .04 * e.abre), 0, 0, TAU); x.fillStyle = '#3a1a1a'; x.fill();
    if (turbante) { blob(x, cx, H * .13, W * .25, H * .075, .05, 3); sh(x, turbante, lw); x.beginPath(); x.arc(cx, H * .12, W * .045, 0, TAU); sh(x, capa, lw * .7); }
    else { x.beginPath(); x.moveTo(cx - W * .2, H * .17); for (let i = 0; i <= 4; i++) { x.lineTo(cx - W * .2 + i * W * .1, i % 2 ? H * .12 : H * .04); } x.lineTo(cx + W * .2, H * .17); x.closePath(); sh(x, '#f2c84b', lw);
      for (const u of [-.1, 0, .1]) { x.beginPath(); x.arc(cx + u * W, H * .145, W * .02, 0, TAU); sh(x, '#c8203a', lw * .4); } }
  }, { border: 12 });
}
export const REYES = [
  { nombre: 'Melchor', manto: '#7a3fa0', capa: '#e0b43a', barba: '#f4f1ea', piel: '#f1cfae' },
  { nombre: 'Gaspar', manto: '#2f8a5a', capa: '#e0b43a', barba: '#8a5530', piel: '#f1cfae' },
  { nombre: 'Baltasar', manto: '#c0392b', capa: '#e0b43a', barba: '#2b1d16', piel: '#7a4b2e', turbante: '#f6efe2' },
];
// camello de perfil con manta y borlas; guiño opcional
export function camello(hm, p = {}) {
  const { manta = '#c0392b', guino = 0 } = p;
  return cut(hm * 1.15, hm, (x, W, H) => {
    const lw = W * .018, C = '#d9a865';
    for (const u of [.25, .35, .62, .72]) { rr(x, W * u, H * .55, W * .055, H * .43, 10); sh(x, C, lw); }
    x.beginPath(); x.moveTo(W * .2, H * .6); x.quadraticCurveTo(W * .2, H * .3, W * .38, H * .32); x.quadraticCurveTo(W * .45, H * .1, W * .55, H * .3); x.quadraticCurveTo(W * .68, H * .25, W * .78, H * .4); x.quadraticCurveTo(W * .8, H * .62, W * .7, H * .62); x.lineTo(W * .2, H * .62); x.closePath(); sh(x, C, lw);
    x.beginPath(); x.moveTo(W * .75, H * .42); x.quadraticCurveTo(W * .9, H * .32, W * .86, H * .12); x.lineTo(W * .78, H * .1); x.quadraticCurveTo(W * .8, H * .3, W * .7, H * .36); sh(x, C, lw);
    blob(x, W * .87, H * .11, W * .09, H * .065, .05, 2); sh(x, C, lw);
    if (guino > .5) { x.beginPath(); x.moveTo(W * .85, H * .085); x.quadraticCurveTo(W * .87, H * .07, W * .9, H * .085); x.lineWidth = lw; x.strokeStyle = INK; x.stroke(); }
    else { x.beginPath(); x.arc(W * .87, H * .085, W * .012, 0, TAU); x.fillStyle = INK; x.fill(); }
    x.beginPath(); x.moveTo(W * .3, H * .33); x.lineTo(W * .6, H * .3); x.lineTo(W * .64, H * .55); x.lineTo(W * .28, H * .58); x.closePath(); sh(x, manta, lw);
    for (let i = 0; i < 6; i++) { const u = .29 + i * .065; x.beginPath(); x.arc(W * u, H * (.58 - i * .005), W * .014, 0, TAU); sh(x, '#f2c84b', lw * .6); }
  }, { border: 12 });
}
export function reno(hm) {
  return cut(hm * 1.1, hm, (x, W, H) => {
    const lw = W * .02, C = '#b07a48';
    for (const u of [.25, .35, .62, .72]) { rr(x, W * u, H * .55, W * .05, H * .42, 8); sh(x, C, lw); }
    blob(x, W * .48, H * .5, W * .32, H * .16, .04, 3); sh(x, C, lw);
    x.beginPath(); x.moveTo(W * .7, H * .45); x.lineTo(W * .78, H * .25); x.lineTo(W * .86, H * .28); x.lineTo(W * .8, H * .48); sh(x, C, lw);
    blob(x, W * .84, H * .24, W * .1, H * .07, .04, 5); sh(x, C, lw);
    x.beginPath(); x.arc(W * .93, H * .25, W * .025, 0, TAU); sh(x, '#3a2418', lw * .6);
    x.beginPath(); x.arc(W * .83, H * .21, W * .012, 0, TAU); x.fillStyle = INK; x.fill();
    x.lineWidth = lw * 1.2; x.strokeStyle = '#7b4a28';
    for (const s of [0, 1]) { const bx = W * (.78 + s * .06); x.beginPath(); x.moveTo(bx, H * .18); x.lineTo(bx - W * .05, H * .04); x.moveTo(bx - W * .02, H * .11); x.lineTo(bx - W * .1, H * .08); x.stroke(); }
    x.beginPath(); x.moveTo(W * .3, H * .44); x.lineTo(W * .66, H * .44); x.lineWidth = lw * 1.5; x.strokeStyle = '#c8202a'; x.stroke();
  }, { border: 12 });
}
export function trineo(wm) {
  return cut(wm, wm * .55, (x, W, H) => {
    const lw = W * .015;
    x.beginPath(); x.moveTo(W * .05, H * .9); x.lineTo(W * .85, H * .9); x.quadraticCurveTo(W * 1, H * .9, W * .95, H * .7); x.lineWidth = lw * 2; x.strokeStyle = '#d9a82c'; x.stroke();
    for (const u of [.25, .65]) { x.beginPath(); x.moveTo(W * u, H * .9); x.lineTo(W * u, H * .72); x.lineWidth = lw * 1.5; x.stroke(); }
    x.beginPath(); x.moveTo(W * .05, H * .2); x.quadraticCurveTo(W * .02, H * .75, W * .12, H * .75); x.lineTo(W * .82, H * .75); x.quadraticCurveTo(W * .92, H * .55, W * .8, H * .45); x.lineTo(W * .3, H * .45); x.quadraticCurveTo(W * .22, H * .2, W * .05, H * .2); x.closePath(); sh(x, '#c8202a', lw);
    x.beginPath(); x.moveTo(W * .3, H * .6); x.lineTo(W * .75, H * .6); x.lineWidth = lw; x.strokeStyle = '#f2c84b'; x.stroke();
  }, { border: 12 });
}
export function nino(hm, p = {}) {
  const { ropa = '#2f7bd6', pelo = '#5a3a22', piel = '#f3d2b3', coleta = false, e = EXPR.neutra, parpadeo = 0 } = p;
  return cut(hm * .6, hm, (x, W, H) => {
    const cx = W / 2, lw = W * .03;
    for (const s of [-1, 1]) { rr(x, cx + s * W * .1 - W * .05, H * .72, W * .1, H * .24, 8); sh(x, '#3b3b5a', lw); }
    x.beginPath(); x.moveTo(cx - W * .25, H * .78); x.lineTo(cx - W * .18, H * .46); x.lineTo(cx + W * .18, H * .46); x.lineTo(cx + W * .25, H * .78); x.closePath(); sh(x, ropa, lw);
    x.beginPath(); x.arc(cx, H * .3, W * .27, 0, TAU); sh(x, piel, lw);
    x.beginPath(); x.arc(cx, H * .26, W * .28, Math.PI * 1.05, Math.PI * 1.95); x.lineTo(cx, H * .2); x.closePath(); sh(x, pelo, lw);
    if (coleta) for (const s of [-1, 1]) { blob(x, cx + s * W * .32, H * .27, W * .08, H * .06, .05, 3); sh(x, pelo, lw); }
    cara(x, cx, H * .32, W * .25, e, { parpadeo });
  }, { border: 12 });
}
export function tele(wm, pinta) {
  return cut(wm, wm * 1.05, (x, W, H) => {
    const lw = W * .02;
    x.beginPath(); x.moveTo(W * .5, H * .2); x.lineTo(W * .3, H * .02); x.moveTo(W * .5, H * .2); x.lineTo(W * .72, H * .03); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
    rr(x, W * .02, H * .2, W * .96, H * .62, 26); sh(x, '#8a5a34', lw);
    rr(x, W * .08, H * .26, W * .64, H * .5, 30); sh(x, '#2a3a3a', lw);
    x.save(); rr(x, W * .08, H * .26, W * .64, H * .5, 30); x.clip(); pinta(x, W * .08, H * .26, W * .64, H * .5);
    x.fillStyle = 'rgba(255,255,255,.07)'; for (let y = H * .26; y < H * .76; y += 8) x.fillRect(W * .08, y, W * .64, 3); x.restore();
    for (const v of [.36, .52]) { x.beginPath(); x.arc(W * .86, H * v, W * .05, 0, TAU); sh(x, '#d9c6a0', lw * .7); }
    for (const u of [.12, .82]) { rr(x, W * u, H * .82, W * .06, H * .16, 4); sh(x, '#5a3a22', lw); }
  }, { border: 12 });
}
export function calendario(wm, num, mes, col = '#c8202a') {
  return cut(wm, wm * 1.15, (x, W, H) => {
    const lw = W * .02;
    rr(x, 0, H * .08, W, H * .92, 14); sh(x, '#fffaf0', lw);
    rr(x, 0, H * .08, W, H * .22, 14); sh(x, col, lw);
    for (const u of [.25, .75]) { x.beginPath(); x.arc(W * u, H * .08, W * .05, 0, TAU); sh(x, '#9a9a9a', lw * .7); }
    x.fillStyle = '#fffaf0'; x.font = `900 ${W * .16}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(mes, W / 2, H * .2);
    x.fillStyle = INK; x.font = `900 ${W * .5}px sans-serif`; x.fillText(num, W / 2, H * .62);
  }, { border: 10, ay: 1 });
}
export function zapato(wm, col = '#5a3a22') {
  return cut(wm, wm * .55, (x, W, H) => {
    x.beginPath(); x.moveTo(W * .05, H * .95); x.lineTo(W * .05, H * .25); x.quadraticCurveTo(W * .25, H * .1, W * .42, H * .3); x.quadraticCurveTo(W * .7, H * .45, W * .95, H * .7); x.lineTo(W * .95, H * .95); x.closePath(); sh(x, col, W * .04);
    x.beginPath(); x.moveTo(W * .05, H * .9); x.lineTo(W * .95, H * .9); x.lineWidth = W * .06; x.strokeStyle = '#2b1d16'; x.stroke();
  }, { border: 8 });
}
export function caramelo(wm, col) {
  return cut(wm, wm * .5, (x, W, H) => {
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + s * W * .2, H / 2); x.lineTo(W / 2 + s * W * .48, H * .1); x.lineTo(W / 2 + s * W * .48, H * .9); x.closePath(); sh(x, col, W * .03); }
    x.beginPath(); x.ellipse(W / 2, H / 2, W * .22, H * .36, 0, 0, TAU); sh(x, col, W * .03);
    x.beginPath(); x.moveTo(W * .38, H * .25); x.lineTo(W * .55, H * .8); x.lineWidth = W * .04; x.strokeStyle = '#ffffff'; x.stroke();
  }, { border: 6, ay: .5 });
}
export function ventana(wm, hm, hueco = false) {
  return cut(wm, hm, (x, W, H) => {
    rr(x, 0, 0, W, H, 10); sh(x, '#7b4a28', 10);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c2350'); g.addColorStop(1, '#4a3f72');
    rr(x, W * .08, H * .06, W * .84, H * .8, 6); if (hueco) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fill(); x.restore(); } else { x.fillStyle = g; x.fill(); } x.lineWidth = 8; x.strokeStyle = INK; x.stroke();
    if (!hueco) {
    x.fillStyle = '#ffeeb0'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(W * (.12 + (i * 37 % 80) / 100), H * (.1 + (i * 53 % 70) / 100), 4, 0, TAU); x.fill(); } }
    x.beginPath(); x.moveTo(W / 2, H * .06); x.lineTo(W / 2, H * .86); x.moveTo(W * .08, H * .45); x.lineTo(W * .92, H * .45); x.lineWidth = 12; x.strokeStyle = '#7b4a28'; x.stroke();
    rr(x, -W * .04, H * .86, W * 1.08, H * .12, 6); sh(x, '#a8683a', 8);
  }, { border: 10 });
}
export function sofa(wm) {
  return cut(wm, wm * .5, (x, W, H) => {
    rr(x, W * .05, H * .05, W * .9, H * .6, 30); sh(x, '#6d8a4a', 8);
    rr(x, 0, H * .4, W, H * .4, 24); sh(x, '#7fa058', 8);
    for (const u of [.06, .9]) { rr(x, W * u, H * .78, W * .04, H * .2, 4); sh(x, '#5a3a22', 6); }
  }, { border: 10 });
}
export function nieveMonton(wm) {
  return cut(wm, wm * .45, (x, W, H) => { blob(x, W / 2, H * .6, W * .48, H * .4, .1, 9); sh(x, '#ffffff', 6, '#9fb3c8'); }, { border: 6, ay: .9 });
}
export function telarana(wm) {
  return cut(wm, wm, (x, W, H) => {
    x.strokeStyle = '#ffffff'; x.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.cos(a) * W * .48, H / 2 + Math.sin(a) * H * .48); x.stroke(); }
    for (const r of [.12, .24, .36, .46]) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; x.lineTo(W / 2 + Math.cos(a) * W * r, H / 2 + Math.sin(a) * H * r); } x.stroke(); }
  }, { border: 0, grain: false, ay: .5 });
}
