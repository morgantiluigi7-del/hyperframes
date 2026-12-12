// Kit de expresiones: 24 caras como números, transiciones escalonadas (cejas → ojos → boca, ~10 fotogramas),
// parpadeos automáticos que esconden los cambios de ojo, microsacadas de la mirada, boca que habla con la voz,
// y la cara dibujada sobre una esfera: al girar la cabeza los rasgos se desplazan y se estrechan (vista 3/4).
import { clamp, lerp, seg, ss, back, hash, INK, TAU } from './nucleo.js';

// ojo 0 cerrado…1 normal…1.5 desorbitado · parpI párpado de abajo (ojos sonrientes) · pupila tamaño
// ceja -1 enfado … +1 pena · cejaAlto · cejaAsim (+ sube la derecha) · cejaCurva arco
// boca: abre, curva (-1 triste … +1 sonrisa), ancho, asim (+ sube la comisura derecha), dientes, redondo (morritos/«o»), lengua
// extras: mejilla, rubor, sudor, lagrima, venas, miedo (rayas azules), arruga (entrecejo), guino (-1 izq, +1 der)
const B = { rejilla: 0, ojo: 1, parpI: 0, pupila: 1, ceja: 0, cejaAlto: 0, cejaAsim: 0, cejaCurva: .3, abre: 0, curva: .15, ancho: .8, asim: 0, dientes: 0, redondo: 0, lengua: 0, mejilla: 0, rubor: 0, sudor: 0, lagrima: 0, venas: 0, miedo: 0, arruga: 0, guino: 0, mira: [0, 0] };
const X = o => ({ ...B, ...o });
export const EXPR = {
  neutra: X({}),
  sonrisa: X({ curva: .75, ancho: .95, parpI: .25, mejilla: .4, cejaAlto: .1, ceja: .15 }),
  feliz: X({ ojo: .95, parpI: .35, ceja: .3, cejaAlto: .2, abre: .38, curva: 1, ancho: 1.1, dientes: .7, mejilla: .7, rubor: .35 }),
  risa: X({ ojo: .05, parpI: .5, ceja: .45, cejaAlto: .3, abre: .85, curva: 1, ancho: 1.25, dientes: .8, lengua: .6, mejilla: 1, rubor: .7 }),
  carcajada: X({ ojo: 0, parpI: .6, ceja: .6, cejaAlto: .5, abre: 1.15, curva: .9, ancho: 1.35, dientes: 1, lengua: .9, mejilla: 1, rubor: .9, lagrima: .35 }),
  picaro: X({ ojo: .75, parpI: .3, ceja: -.35, cejaAsim: .6, abre: .05, curva: .7, asim: .8, ancho: .85, mira: [.5, 0], mejilla: .3 }),
  guino: X({ ojo: .95, parpI: .3, guino: -1, cejaAsim: -.4, abre: .2, curva: .95, asim: .4, ancho: 1, dientes: .6, mejilla: .6, rubor: .2 }),
  asombro: X({ ojo: 1.4, pupila: .7, ceja: .9, cejaAlto: .55, cejaCurva: .7, abre: .75, curva: 0, ancho: .55, redondo: .9 }),
  susto: X({ ojo: 1.5, pupila: .45, ceja: .95, cejaAlto: .6, abre: .5, curva: -.75, ancho: 1.25, dientes: .9, sudor: 1, miedo: .5 }),
  terror: X({ ojo: 1.55, pupila: .35, ceja: 1, cejaAlto: .7, abre: 1, curva: -.9, ancho: 1.1, dientes: 1, lengua: .3, sudor: 1, miedo: 1 }),
  enfado: X({ ojo: .72, ceja: -1, cejaAlto: -.25, cejaCurva: 0, abre: .06, curva: -.85, ancho: .9, arruga: .8, rubor: .25 }),
  furia: X({ ojo: .85, pupila: .6, ceja: -1.25, cejaAlto: -.35, cejaCurva: 0, abre: .55, curva: -.6, ancho: 1.3, dientes: 1, arruga: 1, venas: 1, rubor: .6 }),
  triste: X({ ojo: .78, ceja: .85, cejaAlto: .05, abre: .05, curva: -1, ancho: .7, mira: [0, .6] }),
  llorar: X({ ojo: .2, parpI: .2, ceja: 1, cejaAlto: .15, abre: .55, curva: -1, ancho: 1.05, dientes: .3, lagrima: 1, rubor: .4 }),
  pensativo: X({ ojo: .82, ceja: .25, cejaAsim: .7, abre: 0, curva: -.15, asim: -.4, ancho: .55, mira: [-.6, -.7] }),
  duda: X({ ojo: .95, ceja: .1, cejaAsim: 1, cejaAlto: .1, abre: .05, curva: -.25, asim: .7, ancho: .7, mira: [.3, 0] }),
  pasmado: X({ ojo: 1.3, pupila: .55, ceja: .55, cejaAlto: .35, abre: .35, curva: -.3, ancho: .6, sudor: .4 }),
  asco: X({ ojo: .6, parpI: .45, ceja: -.4, cejaAsim: -.6, abre: .2, curva: -.6, asim: -1, ancho: .95, dientes: .8, arruga: 1, lengua: .4 }),
  orgullo: X({ ojo: .55, parpI: .15, ceja: -.15, cejaAlto: .15, abre: 0, curva: .6, asim: .9, ancho: .9, mira: [0, -.2] }),
  verguenza: X({ ojo: .8, ceja: .6, abre: 0, curva: .35, ancho: .55, rubor: 1, mira: [-.7, .5], sudor: .3 }),
  aburrido: X({ ojo: .42, ceja: .15, cejaAlto: -.05, cejaCurva: 0, abre: 0, curva: -.25, ancho: .7, asim: -.3, mira: [.4, .2] }),
  aliviado: X({ ojo: 0, parpI: .25, ceja: .6, cejaAlto: .2, abre: .18, curva: .7, ancho: 1, redondo: .3, sudor: .6 }),
  decidido: X({ ojo: .85, pupila: .9, ceja: -.55, cejaAlto: -.1, abre: 0, curva: .25, asim: .3, ancho: .95, mira: [0, 0] }),
  // sonrisa de dientes cuadrados en rejilla (Papá Noel y los Reyes)
  sonrisa_rejilla: X({ ojo: .7, parpI: .35, ceja: .25, cejaAlto: .15, abre: .42, curva: 1, ancho: 1.3, dientes: 1, rejilla: 1, mejilla: .8, rubor: .3 }),
  confundido: X({ ojo: 1.15, pupila: .75, ceja: .45, cejaAsim: -1, abre: .12, curva: -.2, asim: -.7, ancho: .75, mira: [-.3, -.3] }),
};
export const NOMBRES = Object.keys(EXPR);
const L = (a, b, k) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k);
export function mezcla(a, b, k) { const r = {}; for (const c in a) r[c] = L(a[c], b[c] ?? a[c], k); return r; }
const GR_CEJAS = ['ceja', 'cejaAlto', 'cejaAsim', 'cejaCurva', 'arruga', 'venas', 'miedo'];
const GR_OJOS = ['ojo', 'parpI', 'pupila', 'mira', 'guino', 'lagrima', 'mejilla'];
// pista de expresiones: [[t, nombre|objeto, dur?]]. Cejas primero, ojos +2 fotogramas, boca +4.
export function expresionEn(pista, t, { dur = .33 } = {}) {
  const res = x => typeof x === 'string' ? EXPR[x] : X(x);
  const at = tt => { let i = 0; while (i + 1 < pista.length && pista[i + 1][0] <= tt) i++; return i; };
  const parte = (ret, curva) => { const tt = t - ret, i = at(tt), [t1, e1, d = dur] = pista[i], a = res(pista[Math.max(0, i - 1)][1]), b = res(e1); return mezcla(a, b, i === 0 ? 1 : curva(seg(tt, t1, t1 + d))); };
  const cej = parte(0, k => back(k, 1.2)), ojo = parte(.06, ss), boc = parte(.12, ss), out = { ...boc };
  for (const c of GR_CEJAS) out[c] = cej[c]; for (const c of GR_OJOS) out[c] = ojo[c];
  // parpadeo que esconde el cambio de ojo si salta mucho
  let p = 0; for (let i = 1; i < pista.length; i++) { const a = res(pista[i - 1][1]), b = res(pista[i][1]); if (Math.abs(a.ojo - b.ojo) > .45 || Math.abs(a.pupila - b.pupila) > .3) p = Math.max(p, 1 - Math.abs(t - pista[i][0] - .08) / .09); }
  out.parpadeo = clamp(p);
  return out;
}
// parpadeos naturales (cada 2,5-4,5 s; a veces doble) y microsacadas de la mirada
export function vida(t, semilla = 1) {
  let p = 0, tt = 0, i = 0; while (tt < t + 1) { tt += 2.5 + hash(i * 7.1 + semilla) * 2; const d = Math.abs(t - tt); p = Math.max(p, 1 - d / .075); if (hash(i * 3.3 + semilla) < .2) p = Math.max(p, 1 - Math.abs(t - tt - .22) / .07); i++; }
  const n = Math.floor(t * 1.3 + semilla), mx = (hash(n * 1.7 + semilla) - .5) * .25, my = (hash(n * 2.9 + semilla) - .5) * .15;
  return { parpadeo: clamp(p), sac: [mx, my] };
}
// boca que habla: palabras [{text,start,end}] → formas de boca suaves (visemas)
const VIS = { a: [.75, 1.05, 0, .3], e: [.45, 1.2, 0, .7], i: [.3, 1.25, 0, .9], o: [.6, .7, .85, .2], u: [.38, .55, 1, .1], m: [0, .9, .1, 0], f: [.12, 1, 0, 1], s: [.18, 1.1, 0, .9], r: [.3, .95, .1, .4], c: [.25, .95, 0, .4] };
const visema = ch => { ch = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); if ('aeiou'.includes(ch)) return VIS[ch]; if ('mbp'.includes(ch)) return VIS.m; if ('fv'.includes(ch)) return VIS.f; if ('szcxj'.includes(ch)) return VIS.s; if ('rlnd'.includes(ch)) return VIS.r; if ('yh'.includes(ch)) return null; return VIS.c; };
export function habla(palabras, t, gan = 1) {
  if (!palabras) return null; let w = null, wi = -1; for (let i = 0; i < palabras.length; i++) { const p = palabras[i]; if (t >= p.start - .04 && t <= p.end + .06) { w = p; wi = i; break; } if (p.start > t) break; }
  if (!w) return { k: 0, abre: 0, ancho: .9, redondo: 0, dientes: 0 };
  const letras = [...w.text].map(visema).filter(Boolean); if (!letras.length) return { k: 0, abre: 0, ancho: .9, redondo: 0, dientes: 0 };
  const u = clamp((t - w.start) / Math.max(.05, w.end - w.start)) * letras.length - .5, i0 = clamp(Math.floor(u), 0, letras.length - 1), i1 = clamp(i0 + 1, 0, letras.length - 1), f = ss(u - Math.floor(u));
  const v = letras[i0].map((x, j) => lerp(x, letras[i1][j], f)), env = ss(seg(t, w.start - .04, w.start + .03)) * (1 - ss(seg(t, w.end - .02, w.end + .06)));
  return { k: env * gan, abre: v[0] * gan, ancho: v[1], redondo: v[2], dientes: v[3] };
}
export function conHabla(e, h) {
  if (!h || h.k < .01) return e; const r = { ...e }, k = h.k;
  r.abre = lerp(e.abre, Math.max(h.abre, e.abre * .3), k); r.ancho = lerp(e.ancho, h.ancho * (.85 + e.ancho * .15), k * .8); r.redondo = lerp(e.redondo, h.redondo, k); r.dientes = lerp(e.dientes, Math.max(e.dientes * .5, h.dientes), k);
  return r;
}

// ---------- dibujo ----------
// g contexto, (cx,cy) centro de la cabeza, r radio, e expresión, o: { yaw, pitch (radianes de la cabeza respecto a la cámara), t, parpadeo, tinta, sx, sy (aplastado) }
export function cara(g, cx, cy, r, e, o = {}) {
  const { yaw = 0, pitch = 0, t = 0, parpadeo = 0, tinta = INK, sx = 1, sy = 1 } = o;
  // rasgo en la esfera: (u,v) en la cara (u derecha, v abajo, en radios) → pantalla y estrechamiento
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const sobre = (u, v) => { const z = Math.sqrt(Math.max(0, 1 - u * u - v * v)); let X = u * cyw + z * syw, Z = -u * syw + z * cyw; let Y = v * cp - Z * sp; Z = v * sp + Z * cp;
    return { x: cx + X * r * sx, y: cy + Y * r * sy, esc: Math.max(.05, Z), vis: Z > .05 }; };
  const rasgo = (u, v, fn, escX = 1) => { const p = sobre(u, v); if (!p.vis) return; const fx = clamp(Math.cos(Math.asin(clamp(u * cyw + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * syw, -1, 1))), .15, 1);
    g.save(); g.translate(p.x, p.y); g.scale(fx * sx * escX, sy * (.85 + .15 * p.esc)); fn(); g.restore(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  const lw = r * .062;
  // mejillas y rubor
  for (const s of [-1, 1]) {
    if (e.rubor > .01) rasgo(s * .55, .22, () => { g.beginPath(); g.ellipse(0, 0, r * .16, r * .085, 0, 0, TAU); g.fillStyle = `rgba(255,110,130,${.55 * e.rubor})`; g.fill(); });
    if (e.mejilla > .05) rasgo(s * .43, .2, () => { g.beginPath(); g.arc(0, 0, r * .12, Math.PI * (s > 0 ? 1.05 : 1.55), Math.PI * (s > 0 ? 1.45 : 1.95)); g.lineWidth = lw * .5 * e.mejilla; g.strokeStyle = tinta; g.globalAlpha = e.mejilla * .5; g.stroke(); g.globalAlpha = 1; });
  }
  // ojos
  for (const s of [-1, 1]) {
    const gu = (e.guino < -.5 && s < 0) || (e.guino > .5 && s > 0);
    const ab = gu ? 0 : e.ojo * (1 - parpadeo);
    const ow = r * .12 * (.85 + Math.min(e.ojo, 1.5) * .15), ohBase = r * .2 * Math.max(1, e.ojo) ** 1.2;
    const blanco = ss((e.ojo - 1.05) / .2);
    rasgo(s * .34, -.08, () => {
      const top = -ohBase * Math.min(1, ab) + ohBase * 0, bot = ohBase * (1 - e.parpI * .75) * Math.min(1, ab * 1.6 + .2);
      if (ab < .08 || bot - top < r * .035) { // cerrado: arco (feliz hacia arriba si sonríe)
        const k = (e.curva > .3 || e.parpI > .3) ? -1 : 1; g.beginPath(); g.moveTo(-ow * 1.05, 0); g.quadraticCurveTo(0, k * r * .1, ow * 1.05, 0); g.lineWidth = lw * 1.05; g.strokeStyle = tinta; g.stroke(); return; }
      g.save(); g.beginPath(); g.ellipse(0, 0, ow * (1 + blanco * .25), ohBase, 0, 0, TAU); g.clip();
      g.beginPath(); g.rect(-ow * 2, top, ow * 4, bot - top); g.clip();
      g.beginPath(); g.ellipse(0, 0, ow * (1 + blanco * .25), ohBase, 0, 0, TAU); g.fillStyle = blanco > .5 ? '#ffffff' : tinta; g.fill();
      const mx = (e.mira[0] + (o.sac?.[0] || 0)) * ow * .45, my = (e.mira[1] + (o.sac?.[1] || 0)) * ohBase * .4;
      if (blanco > .01) { g.globalAlpha = blanco; g.beginPath(); g.ellipse(mx, my, ow * .62 * e.pupila, ow * .7 * e.pupila, 0, 0, TAU); g.fillStyle = tinta; g.fill(); g.globalAlpha = 1; }
      g.beginPath(); g.arc(mx - ow * .32, my - ohBase * .38, ow * .26 * (blanco > .5 ? e.pupila : 1), 0, TAU); g.fillStyle = '#ffffff'; g.fill();
      g.beginPath(); g.arc(mx + ow * .2, my + ohBase * .2, ow * .1, 0, TAU); g.fill();
      g.restore();
      if (blanco > .05) { g.beginPath(); g.ellipse(0, 0, ow * 1.25, ohBase, 0, 0, TAU); g.lineWidth = lw * .7 * blanco; g.strokeStyle = tinta; g.stroke(); }
      if (ab < .98 && ab > .08) { g.beginPath(); g.moveTo(-ow * 1.2, top); g.lineTo(ow * 1.2, top); g.lineWidth = lw * .8; g.strokeStyle = tinta; g.stroke(); } // párpado
      if (e.parpI > .25) { g.beginPath(); g.moveTo(-ow * 1.1, bot + r * .01); g.quadraticCurveTo(0, bot - r * .05 * e.parpI, ow * 1.1, bot + r * .01); g.lineWidth = lw * .55; g.strokeStyle = tinta; g.stroke(); }
    });
    // ceja
    const alto = e.cejaAlto + s * e.cejaAsim * .35 + (e.ojo > 1 ? (e.ojo - 1) * .5 : 0);
    rasgo(s * .33, -.36 - alto * .15, () => {
      const w = r * .17;
      g.beginPath(); g.moveTo(-s * w, -e.ceja * r * .1); g.quadraticCurveTo(0, -r * .07 * (e.cejaCurva + .3), s * w, r * .02 + e.ceja * r * .03);
      g.lineWidth = lw * 1.05 * (e.ceja < -.5 ? 1.25 : 1); g.strokeStyle = tinta; g.stroke();
    });
  }
  // arruga del entrecejo, venas de enfado, rayas de miedo
  if (e.arruga > .05) rasgo(0, -.3, () => { g.globalAlpha = e.arruga; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .035, -r * .06); g.lineTo(s * r * .05, r * .04); g.lineWidth = lw * .45; g.strokeStyle = tinta; g.stroke(); } g.globalAlpha = 1; });
  if (e.venas > .05) rasgo(.48, -.62, () => { const k = r * .11 * (1 + Math.sin(t * 18) * .12); g.globalAlpha = e.venas; g.strokeStyle = '#d62828'; g.lineWidth = lw * .9; for (const a of [0, 1, 2, 3]) { g.save(); g.rotate(a * Math.PI / 2 + .78); g.beginPath(); g.moveTo(k * .25, -k * .45); g.quadraticCurveTo(k * .5, 0, k * .25, k * .45); g.stroke(); g.restore(); } g.globalAlpha = 1; });
  if (e.miedo > .05) rasgo(0, -.68, () => { g.save(); g.globalAlpha = e.miedo * .7; g.strokeStyle = '#6b7cd6'; g.lineWidth = lw * .5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * r * .1, -r * .2); g.lineTo(i * r * .1, r * (.05 - Math.abs(i) * .02)); g.stroke(); } g.restore(); });
  if (e.sudor > .01) rasgo(.72, -.42, () => { g.save(); g.globalAlpha = e.sudor; const dy = (t * .6 % 1) * r * .12; g.translate(0, dy); g.beginPath(); g.moveTo(0, -r * .16); g.quadraticCurveTo(r * .11, 0, 0, r * .06); g.quadraticCurveTo(-r * .11, 0, 0, -r * .16); g.fillStyle = '#9fdcff'; g.fill(); g.lineWidth = lw * .45; g.strokeStyle = tinta; g.stroke(); g.beginPath(); g.arc(-r * .025, -r * .02, r * .02, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.restore(); });
  if (e.lagrima > .05) for (const s of [-1, 1]) rasgo(s * .34, .08, () => { g.save(); g.globalAlpha = Math.min(1, e.lagrima * 1.5); const L = r * .5 * e.lagrima;
    g.beginPath(); g.moveTo(-r * .03, 0); g.quadraticCurveTo(-r * .05, L * .6, -r * .02, L); g.lineTo(r * .02, L); g.quadraticCurveTo(r * .05, L * .6, r * .03, 0); g.fillStyle = 'rgba(120,200,255,.85)'; g.fill();
    const k = (t * 1.6 + (s > 0 ? .5 : 0)) % 1; g.beginPath(); g.arc(0, L + k * r * .3, r * .04 * (1 - k * .5), 0, TAU); g.fill(); g.restore(); });
  // boca
  rasgo(e.asim * .03, .42, () => {
    const mw = r * .3 * e.ancho * (1 - e.redondo * .45), mh = r * .34 * e.abre * (1 + e.redondo * .3), cv = e.curva * r * .17, as = e.asim * r * .08;
    const izq = [-mw, -cv * .55 + as], dch = [mw, -cv * .55 - as];
    if (mh < r * .03) { // cerrada
      g.beginPath(); g.moveTo(...izq); g.bezierCurveTo(-mw * .4, cv * .8 + as * .3, mw * .4, cv * .8 - as * .3, ...dch); g.lineWidth = lw; g.strokeStyle = tinta; g.stroke();
      if (e.redondo > .4) { g.beginPath(); g.ellipse(0, cv * .3, r * .06, r * .045, 0, 0, TAU); g.lineWidth = lw * .8; g.stroke(); }
      if (e.curva > .45) for (const [p, sg] of [[izq, -1], [dch, 1]]) { g.beginPath(); g.moveTo(p[0] + sg * r * .02, p[1] - r * .045); g.quadraticCurveTo(p[0] + sg * r * .05, p[1], p[0] + sg * r * .02, p[1] + r * .045); g.lineWidth = lw * .55; g.stroke(); }
      return; }
    const arriba = cv * .35 - mh * .35 * (1 - e.redondo * .5), abajo = cv * .7 + mh * 1.25;
    const boca = new Path2D(); boca.moveTo(...izq); boca.bezierCurveTo(-mw * .45, arriba + as * .4, mw * .45, arriba - as * .4, ...dch);
    boca.bezierCurveTo(mw * .55, abajo - as * .2, -mw * .55, abajo + as * .2, ...izq); boca.closePath();
    g.fillStyle = '#3b1618'; g.fill(boca);
    g.save(); g.clip(boca);
    if (e.lengua > .05) { g.beginPath(); g.ellipse(mw * .1, abajo - mh * .15, mw * .55, mh * .45 * e.lengua + r * .02, 0, 0, TAU); g.fillStyle = '#e8707a'; g.fill(); }
    if (e.dientes > .05) { g.beginPath(); g.moveTo(-mw * 1.2, arriba - r * .3); g.lineTo(mw * 1.2, arriba - r * .3); g.lineTo(mw * 1.2, arriba + mh * .28 * e.dientes); g.quadraticCurveTo(0, arriba + mh * .42 * e.dientes, -mw * 1.2, arriba + mh * .28 * e.dientes); g.fillStyle = '#ffffff'; g.fill(); }
    if (e.rejilla > .05) { // dientes cuadrados: toda la boca blanca con una rejilla de tinta
      g.globalAlpha = e.rejilla; g.fillStyle = '#ffffff'; g.fillRect(-mw * 1.3, arriba - r * .4, mw * 2.6, abajo - arriba + r * .5);
      g.strokeStyle = tinta; g.lineWidth = lw * .55; const mid = (arriba + abajo) / 2;
      g.beginPath(); g.moveTo(-mw * 1.3, mid); g.lineTo(mw * 1.3, mid); for (let i = -2; i <= 2; i++) { g.moveTo(i * mw * .36, arriba - r * .4); g.lineTo(i * mw * .36, abajo + r * .1); } g.stroke(); g.globalAlpha = 1; }
    g.restore();
    g.lineWidth = lw * .9; g.strokeStyle = tinta; g.stroke(boca);
  });
}
