// Kit de esqueleto 3D: poses, mezcla suave con acción superpuesta, caminar/correr con pies que no patinan,
// saltos con anticipación y aterrizaje, giros, mirar a un punto, respiración. Todo función de t.
import { THREE, V, clamp, lerp, seg, ss, sst, EASE, muelle, ruido, TAU } from './nucleo.js';

export const M = { cadera: .46, muslo: .25, tibia: .25, columna: .32, cuello: .08, cabeza: .2, brazo: .19, antebrazo: .19, hombros: .085, anchoCad: .055 };
const ARR = V(0, 1, 0);
// ---------- biblioteca de poses ----------
// Unidades en metros, marco del cuerpo. mano: [fuera, arriba, delante] desde el hombro. pie: [fuera, arriba, delante] desde la raíz.
// forma de mano: 0 abierta · 1 puño · 2 señala. cab: [giro, cabeceo(+arriba), ladeo]. pieW: cuánto mandan los pies de la pose.
const BASE = { alto: 0, incl: 0, lado: 0, giroT: 0, hombros: 0, cab: [0, 0, 0], manoI: [.06, -.36, .01], manoD: [.06, -.36, .01], formaI: 0, formaD: 0, codos: 0, pieI: [.085, 0, 0], pieD: [.085, 0, 0], pieW: 0, ola: 0, squash: 0 };
const P = o => ({ ...BASE, ...o });
export const POSES = {
  de_pie: P({}),
  firme: P({ incl: -.04, manoI: [.03, -.37, 0], manoD: [.03, -.37, 0], formaI: 1, formaD: 1 }),
  senalar: P({ incl: .05, giroT: -.12, manoD: [.16, .06, .34], formaD: 2, cab: [-.25, .05, 0], manoI: [.05, -.33, .04] }),
  senalar_izq: P({ incl: .05, giroT: .12, manoI: [.16, .06, .34], formaI: 2, cab: [.25, .05, 0], manoD: [.05, -.33, .04] }),
  senalar_arriba: P({ incl: -.06, manoD: [.06, .4, .1], formaD: 2, cab: [0, .35, 0] }),
  brazos_arriba: P({ alto: .02, incl: -.08, hombros: .04, manoI: [.2, .32, .06], manoD: [.2, .32, .06], cab: [0, .1, 0], squash: .1 }),
  manos_cadera: P({ incl: -.03, manoI: [.15, -.2, -.03], manoD: [.15, -.2, -.03], formaI: 1, formaD: 1, codos: 1, cab: [0, .05, .08] }),
  pensar: P({ incl: .03, lado: .04, manoD: [-.07, .17, .13], formaD: 1, manoI: [-.02, -.16, .1], formaI: 0, cab: [.22, .16, .14] }),
  encogerse: P({ hombros: .055, manoI: [.24, -.13, .14], manoD: [.24, -.13, .14], cab: [0, 0, .22], incl: -.02 }),
  saludar: P({ manoD: [.27, .24, .08], formaD: 0, ola: 1, codos: .6, cab: [0, .05, -.1], lado: -.03 }),
  cruzar_brazos: P({ incl: -.05, manoI: [-.1, -.12, .15], manoD: [-.1, -.1, .14], formaI: 1, formaD: 1, codos: .4, cab: [0, .08, 0] }),
  rascarse: P({ manoD: [-.03, .43, .02], formaD: 1, cab: [.1, -.05, -.18], lado: -.03 }),
  presentar: P({ giroT: -.1, manoD: [.32, .02, .2], formaD: 0, cab: [-.3, .02, 0] }),
  presentar_izq: P({ giroT: .1, manoI: [.32, .02, .2], formaI: 0, cab: [.3, .02, 0] }),
  triste: P({ alto: -.015, incl: .18, hombros: -.03, manoI: [.03, -.37, .05], manoD: [.03, -.37, .05], cab: [0, -.4, .06] }),
  celebrar: P({ alto: .02, incl: -.1, manoI: [.22, .4, .0], manoD: [.22, .4, .0], formaI: 1, formaD: 1, cab: [0, .25, 0] }),
  agachado: P({ alto: -.2, incl: .4, manoI: [.07, -.26, .2], manoD: [.07, -.26, .2], pieI: [.12, 0, .04], pieD: [.12, 0, .04], pieW: 1, cab: [0, .35, 0] }),
  sentado: P({ alto: -.07, incl: -.04, manoI: [.1, -.27, .14], manoD: [.1, -.27, .14], pieI: [.1, 0, .25], pieD: [.1, 0, .25], pieW: 1 }),
  mirar_lejos: P({ incl: .08, manoD: [-.06, .3, .14], formaD: 0, cab: [0, .04, 0], manoI: [.06, -.34, 0] }),
  asustado: P({ alto: -.04, incl: -.12, hombros: .05, manoI: [.08, .02, .17], manoD: [.08, .02, .17], formaI: 0, formaD: 0, cab: [0, -.05, 0], squash: -.06 }),
  hablar: P({ manoI: [.1, -.24, .16], manoD: [.12, -.2, .18], cab: [0, .03, 0] }),
  orgulloso: P({ incl: -.1, manoI: [.15, -.2, -.03], manoD: [.15, -.2, -.03], formaI: 1, formaD: 1, codos: 1, cab: [0, .2, 0] }),
  aburrido: P({ alto: -.01, incl: .06, lado: .05, hombros: -.02, manoI: [.03, -.37, .02], manoD: [.03, -.37, .02], cab: [.1, -.12, .2] }),
};
// partes del cuerpo y su retraso (acción superpuesta: la cadera manda, brazos y cabeza siguen)
const PARTES = [['cuerpo', 0, ['alto', 'incl', 'lado', 'giroT', 'hombros', 'pieI', 'pieD', 'pieW', 'squash']], ['brazos', .05, ['manoI', 'manoD', 'formaI', 'formaD', 'codos', 'ola']], ['cabeza', .09, ['cab']]];
const mez = (a, b, k) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k);
const res = p => typeof p === 'string' ? POSES[p] : { ...BASE, ...p };
// muelles por parte: [frecuencia Hz, amortiguación, respuesta]. Cuerpo pesado y asentado; brazos sueltos y que se pasan; cabeza ágil.
let OLA_SESGO = -.15; export const _olaSesgo = v => { OLA_SESGO = v; };
const MUELLE = { cuerpo: [1.7, .8, 0], pies: [2.6, .9, 0], brazos: [2.0, .42, 0], cabeza: [2.4, .5, .3], fijo: [0, 0, 0] };
const PARTE_DE = { alto: 'cuerpo', incl: 'cuerpo', lado: 'cuerpo', giroT: 'cuerpo', hombros: 'cuerpo', squash: 'cuerpo', pieI: 'pies', pieD: 'pies', pieW: 'pies',
  manoI: 'brazos', manoD: 'brazos', codos: 'brazos', ola: 'brazos', cab: 'cabeza', formaI: 'fijo', formaD: 'fijo' };
const CLAVES = Object.keys(BASE), CLAVE_PARTE = [];
for (const c of CLAVES) { const n = Array.isArray(BASE[c]) ? BASE[c].length : 1; for (let i = 0; i < n; i++) CLAVE_PARTE.push(PARTE_DE[c] || 'cuerpo'); }
const plano = o => { const out = []; for (const c of CLAVES) Array.isArray(BASE[c]) ? out.push(...o[c]) : out.push(o[c]); return out; };
const desplano = (y, ref) => { const o = { ...ref }; let i = 0; for (const c of CLAVES) { if (Array.isArray(BASE[c])) { o[c] = y.slice(i, i + BASE[c].length); i += BASE[c].length; } else o[c] = y[i++]; }
  o.formaI = ref.formaI; o.formaD = ref.formaD; return o; };

// ---------- interpolación monótona (para el avance a lo largo del camino) ----------
function monotona(xs, ys) {
  const n = xs.length; if (n === 1) return () => ys[0];
  const d = [], m = new Array(n); for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const s = 3 / Math.sqrt(h); m[i] = s * a * d[i]; m[i + 1] = s * b * d[i]; } }
  // paradas: velocidad 0 en las claves donde el tramo anterior o siguiente está quieto
  for (let i = 0; i < n; i++) if ((i > 0 && d[i - 1] === 0) || (i < n - 1 && d[i] === 0) || i === 0 || i === n - 1) m[i] = 0;
  return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
// IK de dos huesos (rodilla, codo): devuelve la articulación intermedia
// combina: piernas y cuerpo de una pose, brazos y cabeza de otra (p. ej. sentado + hablar)
export function combina(abajo, arriba) { const a = typeof abajo === 'string' ? POSES[abajo] : abajo, b = typeof arriba === 'string' ? POSES[arriba] : arriba; return { ...a, manoI: b.manoI, manoD: b.manoD, formaI: b.formaI, formaD: b.formaD, codos: b.codos, ola: b.ola, cab: b.cab, hombros: b.hombros, giroT: b.giroT }; }
export function ik(a, b, l1, l2, pista) {
  const d = b.clone().sub(a), L = clamp(d.length(), 1e-4, l1 + l2 - 1e-4), dir = d.clone().normalize();
  const x = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const perp = pista.clone().addScaledVector(dir, -pista.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1); perp.normalize();
  return a.clone().addScaledVector(dir, x).addScaledVector(perp, h);
}

// ---------- el esqueleto animado ----------
// anim = { poses: [[t, pose, dur?, ease?]], camino: [[t, x, z]], giros: [[t, yaw]], mira: [[t, V|fn|null]], saltos: [[t, alto, dur?]], suelo, escala }
export class Esqueleto {
  constructor(anim = {}) {
    this.a = { poses: [[0, 'de_pie']], camino: null, giros: [], mira: [], saltos: [], suelo: 0, escala: 1, paso: .4, carrera: .8, semilla: 1, ...anim };
    const c = this.a.camino || [[0, 0, 0]];
    this.pts = c.map(k => V(k[1], 0, k[2])); this.cum = [0]; for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.sDe = monotona(c.map(k => k[0]), this.cum); this.tc = c.map(k => k[0]);
  }
  // punto y tangente del camino a una distancia s (esquinas redondeadas)
  enCamino(s) {
    const { pts, cum } = this; if (pts.length === 1) return { p: pts[0].clone(), dir: V(0, 0, 1) };
    s = clamp(s, 0, cum[cum.length - 1]); let i = 0; while (i < pts.length - 2 && s > cum[i + 1]) i++;
    const d = pts[i + 1].clone().sub(pts[i]).normalize(), p = pts[i].clone().addScaledVector(d, s - cum[i]);
    let dir = d.clone(); const r = .35; // suaviza la tangente cerca de las esquinas
    if (i < pts.length - 2 && cum[i + 1] - s < r) { const d2 = pts[i + 2].clone().sub(pts[i + 1]).normalize(); dir.lerp(d2, ss(.5 - (cum[i + 1] - s) / r / 2)).normalize(); }
    if (i > 0 && s - cum[i] < r) { const d0 = pts[i].clone().sub(pts[i - 1]).normalize(); dir = d0.lerp(d, ss(.5 + (s - cum[i]) / r / 2)).normalize(); }
    return { p, dir };
  }
  // fase del paso integrada en el tiempo (en zancadas): no salta cuando cambia la velocidad o la longitud del paso
  fase(t) { this._fasePrep(); const F = this._F, k = clamp((t - F.t0) / F.dt, 0, F.phi.length - 1), i = Math.floor(k), j = Math.min(i + 1, F.phi.length - 1); return lerp(F.phi[i], F.phi[j], k - i); }
  sEnFase(ph) { this._fasePrep(); const F = this._F, A = F.phi; if (ph >= A[A.length - 1]) return F.s[A.length - 1]; if (ph <= A[0]) return F.s[0];
    let lo = 0, hi = A.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] < ph) lo = m; else hi = m; } const u = (ph - A[lo]) / Math.max(1e-9, A[hi] - A[lo]); return lerp(F.s[lo], F.s[hi], u); }
  _fasePrep() { if (this._F) return; const dt = 1 / 240, t0 = this.tc[0] - 1, t1 = this.tc[this.tc.length - 1] + 1, phi = [0], sv = [this.sDe(t0)];
    for (let t = t0 + dt; t <= t1 + 1e-9; t += dt) { const v = Math.max(0, this.velocidad(t)), St = lerp(this.a.paso, this.a.carrera, ss((v - 1.6) / 1.0)) * this.a.escala; phi.push(phi[phi.length - 1] + v / St * dt); sv.push(this.sDe(t)); }
    this._F = { t0, dt, phi, s: sv }; }
  velocidad(t) { const e = .02; return (this.sDe(t + e) - this.sDe(t - e)) / (2 * e); }
  // pose mezclada a tiempo t, con acción superpuesta por partes
  poseEn(t) {
    const L = this.a.poses, out = {};
    for (const [parte, ret, claves] of PARTES) {
      const tt = t - ret; let i = 0; while (i + 1 < L.length && L[i + 1][0] <= tt) i++;
      const [t1, p1, dur = .45, ease = 'suave'] = L[i], prev = res(L[Math.max(0, i - 1)][1]), cur = res(p1);
      const u = seg(tt, t1, t1 + dur), porDefecto = { cuerpo: sst, brazos: k => EASE.rebote(k, 1.1), cabeza: k => EASE.rebote(k, .9) }[parte];
      const k = i === 0 ? 1 : ease === 'suave' ? porDefecto(u) : (EASE[ease] || EASE.suave)(u);
      for (const c of claves) out[c] = mez(prev[c], cur[c], k);
    }
    return out;
  }
  // pose con muelles (dinámica de segundo orden): cada parte persigue su pose objetivo con su propia
  // frecuencia y amortiguación, así llega con retraso, se pasa un poco y se asienta (nada de llegar en seco).
  // Se integra desde el principio con paso fijo: determinista, sin depender del orden de los fotogramas.
  poseMuelle(t) {
    const DT = 1 / 240, t0 = (this.a.poses[0]?.[0] ?? 0) - .5;
    if (!this._sim) { this._sim = { n: 0, Y: [], V: [], X: null }; }
    const S = this._sim, objetivo = tt => this.objetivoVivo(tt);
    const n = Math.max(0, Math.floor((t - t0) / DT));
    if (S.n === 0) { const x = plano(objetivo(t0)); S.Y = [x.slice()]; S.V = [x.map(() => 0)]; S.X = x; S.n = 1; }
    while (S.n <= n) {
      const tt = t0 + S.n * DT, x = plano(objetivo(tt)), y = S.Y[S.n - 1].slice(), v = S.V[S.n - 1].slice(), xp = S.X;
      for (let i = 0; i < y.length; i++) { const [f, z, r] = MUELLE[CLAVE_PARTE[i]]; if (f === 0) { y[i] = x[i]; v[i] = 0; continue; }
        const w = TAU * f, k1 = z / (Math.PI * f), k2 = 1 / (w * w), k3 = r * z / w, xd = (x[i] - xp[i]) / DT;
        const k2s = Math.max(k2, DT * DT / 2 + DT * k1 / 2, DT * k1); y[i] += DT * v[i]; v[i] += DT * (x[i] + k3 * xd - y[i] - k1 * v[i]) / k2s; }
      S.Y.push(y); S.V.push(v); S.X = x; S.n++;
    }
    // mezcla lineal entre los dos pasos que rodean t
    const i = Math.min(n, S.Y.length - 1), j = Math.min(i + 1, S.Y.length - 1), u = clamp((t - t0) / DT - i, 0, 1);
    return desplano(S.Y[i].map((y, k) => lerp(y, S.Y[j][k], u)), this.poseEn(t));
  }
  // objetivo con «pose viva»: en las esperas el cuerpo nunca está quieto (cambia el peso, los brazos se mecen)
  objetivoVivo(t) {
    const o = this.poseEn(t), sm = this.a.semilla, v = this.velocidad(t), quieto = 1 - ss(v / .4);
    const r = (a, b) => ruido(t * a + sm * b);
    o.lado = o.lado + (Math.sin(t * TAU / 4.3 + sm) * .025 + r(.23, 5) * .015) * quieto;
    o.incl = o.incl + r(.19, 11) * .015 * quieto; o.giroT = o.giroT + r(.17, 13) * .04 * quieto;
    o.manoI = o.manoI.map((c, k) => c + r(.31, 17 + k) * .012 * quieto); o.manoD = o.manoD.map((c, k) => c + r(.29, 23 + k) * .012 * quieto);
    o.cab = o.cab.map((c, k) => c + r(.37, 29 + k) * .03 * quieto);
    return o;
  }
  yawEn(t) {
    const s = this.sDe(t), { dir } = this.enCamino(Math.max(s, .001)); let yaw = Math.atan2(dir.x, dir.z);
    if (this.pts.length === 1) yaw = this.a.yaw0 ?? 0;
    for (const [tg, y, dur = .45] of this.a.giros) { if (t < tg) break; let d = y - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * EASE.suave(seg(t, tg, tg + dur)); }
    return yaw;
  }
  saltoEn(t) { // altura de la raíz y aplastamiento
    let y = 0, sq = 0;
    for (const [ts, alto, dur = .55] of this.a.saltos) {
      const pre = seg(t, ts - .16, ts) * (1 - seg(t, ts, ts + .05)); sq -= Math.sin(pre * Math.PI / 2) * .08; // anticipación: se agacha
      if (t >= ts && t <= ts + dur) { const u = (t - ts) / dur; y += 4 * alto * u * (1 - u); sq += .06 * (1 - u * 2); }
      if (t > ts + dur) { const u = t - ts - dur; sq -= .09 * Math.exp(-u * 9) * Math.cos(u * 22) * (u < .5 ? 1 : 0); } // aterriza y rebota
    }
    return { y, sq };
  }
  // pies: zancadas plantadas a lo largo del camino; al parar, juntan los pies
  pie(t, lado, s, v, escala) {
    const fin = this.cum[this.cum.length - 1], carrera = ss((v - 1.6) / 1.0), ap = lerp(.6, .35, carrera), c = .1, ph = this.fase(t), o = lado > 0 ? 0 : 1;
    // cada pie se planta en el punto del camino donde el cuerpo estará a mitad de su apoyo y no se mueve hasta despegar
    // c: desfase para que, parado (fase 0), los dos pies estén apoyados
    const n = Math.floor((ph + c - o) / 2), u = (ph + c - o) / 2 - n;
    const sa = this.sEnFase(2 * n + o - c + ap), sb = Math.min(this.sEnFase(2 * n + 2 + o - c + ap), fin);
    let k = 0, alt = 0;
    if (u >= ap) { k = sst((u - ap) / (1 - ap)); alt = Math.sin(k * Math.PI) * lerp(.07, .15, carrera) * escala; }
    const lat = (lado > 0 ? 1 : -1) * M.anchoCad * escala * 1.1;
    const pa = this.enCamino(Math.max(0, Math.min(sa, fin))), pb = this.enCamino(Math.max(0, Math.min(sb, fin)));
    const latA = V(-pa.dir.z, 0, pa.dir.x).multiplyScalar(lat), latB = V(-pb.dir.z, 0, pb.dir.x).multiplyScalar(lat);
    const p = pa.p.clone().add(latA).lerp(pb.p.clone().add(latB), k); p.y = alt;
    // parado: el pie se junta con un pasito y, si el cuerpo gira en el sitio, los pies le siguen arrastrando el paso
    const quieto = s > fin - 1e-3 || v < .05;
    if (quieto) { const tl = this.pts.length > 1 ? this.tLlega(t) : -1, q = this.pts.length > 1 ? ss(seg(t, tl, tl + .32)) : 1, retr = lado > 0 ? .1 : 0;
      const y0 = this.yawEn(t - retr), derF = V(Math.cos(y0), 0, -Math.sin(y0)).multiplyScalar(-1);
      const dest = this.enCamino(s).p.addScaledVector(derF, lat);
      const giro = Math.abs(Math.atan2(Math.sin(this.yawEn(t - retr) - this.yawEn(t - retr - .12)), Math.cos(this.yawEn(t - retr) - this.yawEn(t - retr - .12))));
      const back = p.clone(); back.y = 0; const d = back.distanceTo(dest); p.lerp(dest, q); p.y = alt * (1 - q) + Math.sin(q * Math.PI) * Math.min(.06, d * .5) * (q < 1 ? 1 : 0) + Math.min(.06, giro * .25); }
    return p;
  }
  tLlega(t) { const tc = this.tc; let i = 0; while (i < tc.length - 1 && tc[i + 1] <= t) i++; for (let j = i; j > 0; j--) if (this.cum[j] !== this.cum[j - 1]) return tc[j]; return tc[0]; }

  // ---------- la pose completa en el mundo ----------
  en(t, ctx = {}) {
    const a = this.a, E = a.escala, pz = this.poseMuelle(t), s = this.sDe(t), v = this.velocidad(t);
    const { p: base } = this.enCamino(s); const yaw = this.yawEn(t), sal = this.saltoEn(t);
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), der = fwd.clone().cross(ARR);
    const anda = ss(v / .4), carrera = ss((v - 1.6) / 1.0), fase = Math.PI * this.fase(t);
    // respiración y peso
    const resp = Math.sin(t * TAU / 3.4 + a.semilla) * (1 - anda * .7), mic = ruido(t * .35 + a.semilla * 9);
    const sueloEn = typeof a.suelo === 'function' ? a.suelo : () => a.suelo;
    const raiz = base.clone(); raiz.y = sueloEn(base.x, base.z) + sal.y;
    // pies (caminar) o pies de la pose (sentado, agachado...)
    const pies = [-1, 1].map(l => { const p = this.pie(t, l, s, v, E); p.y += sueloEn(p.x, p.z) + sal.y;
      const pp = l < 0 ? pz.pieI : pz.pieD, loc = raiz.clone().addScaledVector(der, l * pp[0] * E).addScaledVector(ARR, pp[1] * E).addScaledVector(fwd, pp[2] * E);
      return p.lerp(loc, pz.pieW); });
    // cadera: altura limitada por lo que alcanzan las piernas (eso da el sube y baja natural)
    // cadera: sube y baja con el paso (más baja al apoyar, más alta al pasar por encima del pie), con las rodillas algo dobladas al andar
    const lp = (M.muslo + M.tibia) * E * .99, cont = .5 + .5 * Math.cos(fase * 2 + Math.PI * .2);
    let cy = raiz.y + (M.cadera + pz.alto + resp * .004 + sal.sq * .6 * M.cadera) * E - anda * (1 - carrera) * (.018 + .028 * cont) * E - carrera * (.05 + .05 * cont) * E;
    const cadXZ = raiz.clone().addScaledVector(fwd, (pz.pieW * -.02 + carrera * .05) * E);
    // seguridad: que las piernas alcancen (mínimo suave, sin picos)
    for (const p of pies) { const h = Math.hypot(p.x - cadXZ.x, p.z - cadXZ.z); const mx = p.y + Math.sqrt(Math.max(0, lp * lp - h * h)), kk = .02 * E; cy = Math.min(cy, mx) - kk * Math.log1p(Math.exp(-Math.abs(cy - mx) / kk)) + kk * Math.LN2 * 0; }
    const cad = V(cadXZ.x, cy, cadXZ.z).addScaledVector(der, anda * Math.sin(fase) * .018 * E * (1 - carrera));
    const wOla = t * TAU * 2.0 + Math.sin(t * 2.7) * .35; // ritmo del saludo, algo irregular
    const lado = pz.lado + pz.ola * Math.sin(wOla - 1.3) * .03 + mic * .02 + anda * Math.sin(fase) * .03 * (1 - carrera);
    const incl = pz.incl + carrera * .28 + anda * .04;
    // columna
    const q = new THREE.Quaternion().setFromAxisAngle(der, -incl).multiply(new THREE.Quaternion().setFromAxisAngle(fwd, lado));
    const up = ARR.clone().applyQuaternion(q);
    const giroT = pz.giroT + anda * Math.sin(fase) * .12 * (1 + carrera);
    const qT = new THREE.Quaternion().setFromAxisAngle(up, giroT), fwdT = fwd.clone().applyQuaternion(q).applyQuaternion(qT), derT = fwdT.clone().cross(up).normalize();
    const pecho = cad.clone().addScaledVector(up, (M.columna + resp * .006 + pz.squash * .05) * E);
    const cuello = pecho.clone().addScaledVector(up, M.cuello * E);
    const caderas = [-1, 1].map(l => cad.clone().addScaledVector(der, l * M.anchoCad * E));
    const rodillas = pies.map((p, i) => ik(caderas[i], p, M.muslo * E, M.tibia * E, fwd.clone().add(der.clone().multiplyScalar((i ? 1 : -1) * .05))));
    // brazos
    const hombros = [-1, 1].map(l => pecho.clone().addScaledVector(derT, l * M.hombros * E).addScaledVector(up, (pz.hombros + resp * .004 + (l > 0 ? pz.ola * (.02 + .008 * Math.sin(wOla + .4)) : 0)) * E));
    const brazos = [-1, 1].map((l, i) => {
      const m = i ? pz.manoD : pz.manoI; let [o, y, f] = m;
      const bal = anda * Math.sin(fase + (i ? 0 : Math.PI)) * lerp(.15, .26, carrera) * (1 - Math.min(1, Math.abs(y + .36) * 3)); f += bal; y += Math.max(0, bal) * .35; o += Math.abs(bal) * .08;
      if (carrera > .01 && Math.abs(y + .36) < .05) { y = lerp(y, -.2, carrera); f += .08 * carrera; }
      const mano = hombros[i].clone().addScaledVector(derT, l * o * E).addScaledVector(up, y * E).addScaledVector(fwdT, f * E);
      const pista = fwdT.clone().multiplyScalar(-.7).addScaledVector(derT, l * (.45 + pz.codos * 1.2)).addScaledVector(up, -.25);
      let codo = ik(hombros[i], mano, M.brazo * E, M.antebrazo * E, pista), manoF = mano;
      // saludo: el antebrazo pivota en el codo (arco, no deslizamiento); el brazo entero acompaña un poco antes (acción superpuesta)
      if (i && pz.ola > .01) {
        const th = pz.ola * (OLA_SESGO + (.42 + .1 * ruido(t * .9 + 5)) * Math.sin(wOla)), thU = pz.ola * .14 * Math.sin(wOla + .9);
        const qU = new THREE.Quaternion().setFromAxisAngle(fwdT, -thU), qF = new THREE.Quaternion().setFromAxisAngle(fwdT, -th);
        codo = hombros[i].clone().add(codo.clone().sub(hombros[i]).applyQuaternion(qU));
        const ant = manoF.clone().sub(hombros[i]).applyQuaternion(qU).add(hombros[i]).sub(codo);
        manoF = codo.clone().add(ant.setLength(M.antebrazo * E).applyQuaternion(qF));
      }
      return { hombro: hombros[i], codo, mano: manoF, forma: i ? pz.formaD : pz.formaI };
    });
    // cabeza: pose + mirar a un punto
    let [cy0, cp0, cr0] = pz.cab; cr0 += pz.ola * Math.sin(wOla - 2.0) * .08; cp0 += pz.ola * Math.abs(Math.sin(wOla - 1.0)) * .03;
    cp0 += ruido(t * .5 + 3) * .025 - anda * (.5 - .5 * Math.cos(2 * fase)) * .06 * (1 - carrera); cy0 += ruido(t * .4 + 7) * .03 - giroT * .75;
    const objetivo = this.miraEn(t, ctx);
    let ojos = [0, 0];
    if (objetivo) { const { pto, k } = objetivo, d = pto.clone().sub(cuello); const ly = Math.atan2(d.dot(derT) * -1, d.dot(fwdT)), lp2 = Math.atan2(d.dot(up), Math.hypot(d.dot(derT), d.dot(fwdT)));
      cy0 = lerp(cy0, clamp(ly, -1.15, 1.15), k); cp0 = lerp(cp0, clamp(lp2, -.5, .5), k); ojos = [clamp((ly - cy0) * 2, -1, 1) * k, clamp(-(lp2 - cp0) * 2, -1, 1) * k]; }
    const qc = new THREE.Quaternion().setFromAxisAngle(up, cy0); const fC = fwdT.clone().applyQuaternion(qc), dC0 = fC.clone().cross(up).normalize();
    const qp = new THREE.Quaternion().setFromAxisAngle(dC0, -cp0), qr = new THREE.Quaternion().setFromAxisAngle(fC, cr0);
    const cabUp = up.clone().applyQuaternion(qp).applyQuaternion(qr), cabFwd = fC.clone().applyQuaternion(qp).applyQuaternion(qr), cabDer = cabFwd.clone().cross(cabUp).normalize();
    const cabeza = cuello.clone().addScaledVector(cabUp, M.cabeza * E).addScaledVector(cabFwd, .01 * E);
    return { t, E, raiz, cad, pecho, cuello, cabeza, caderas, rodillas, pies, brazos, fwd, der, up, fwdT, derT, cabUp, cabFwd, cabDer, ojos, squash: pz.squash + sal.sq, yaw, v, anda, carrera, aire: sal.y > .01 };
  }
  miraEn(t, ctx) {
    const L = this.a.mira; if (!L.length) return null; let i = -1; while (i + 1 < L.length && L[i + 1][0] <= t) i++;
    const pt = x => x == null ? null : x === 'camara' ? ctx.cam?.position : typeof x === 'function' ? x(t) : x;
    const cur = i >= 0 ? pt(L[i][1]) : null, prev = i >= 1 ? pt(L[i - 1][1]) : null, k = i >= 0 ? ss(seg(t, L[i][0], L[i][0] + (L[i][2] ?? .35))) : 0;
    if (!cur && !prev) return null; if (!cur) return { pto: prev, k: 1 - k }; if (!prev) return { pto: cur, k };
    return { pto: prev.clone().lerp(cur, k), k: 1 };
  }
}
