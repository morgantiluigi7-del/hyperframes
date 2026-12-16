// Kit de cámara: movimientos de cine como funciones de t. Cada plano devuelve { pos, mira, fov, rollo }.
// Se combinan con temblor de mano, golpes de impacto y barridos con desenfoque real.
import { THREE, V, clamp, lerp, seg, ss, EASE, ruidoF, TAU } from './nucleo.js';
const vec = a => a instanceof THREE.Vector3 ? a.clone() : V(...a);
const pt = (o, t) => typeof o === 'function' ? o(t) : vec(o);
const ez = (e, k) => (EASE[e] || EASE.suave)(k);

// ---------- movimientos ----------
export const MOV = {
  // fija
  fijo: ({ pos, mira, fov = 40 }) => t => ({ pos: pt(pos, t), mira: pt(mira, t), fov }),
  // travelling recto entre dos posiciones mirando a un objetivo
  dolly: ({ desde, hasta, mira, fov = 40, fov2, t0, t1, ease = 'suave' }) => t => { const k = ez(ease, seg(t, t0, t1)); return { pos: vec(desde).lerp(vec(hasta), k), mira: pt(mira, t), fov: lerp(fov, fov2 ?? fov, k) }; },
  // empuje hacia una cara: se acerca a lo largo de la línea cámara-objetivo
  empuje: ({ objetivo, dir = [0, .1, 1], de = 4, a = 1.2, fov = 38, fov2 = 30, t0, t1, ease = 'suave', alto = 0 }) => t => { const k = ez(ease, seg(t, t0, t1)), o = pt(objetivo, t), d = vec(dir).normalize(); return { pos: o.clone().addScaledVector(d, lerp(de, a, k)).add(V(0, alto, 0)), mira: o, fov: lerp(fov, fov2, k) }; },
  // seguir a un personaje desde un lado/detrás/delante, con retraso suave (sin estado: promedia el pasado)
  seguir: ({ objetivo, off = [1.5, .6, -3], mira = [0, .7, 0], fov = 40, retraso = .35, local = true, yaw }) => t => {
    const prom = (fn, n = 6) => { const acc = V(); for (let i = 0; i < n; i++) acc.add(fn(t - retraso * i / (n - 1))); return acc.multiplyScalar(1 / n); };
    const o = prom(x => pt(objetivo, x)); let of = vec(off);
    if (local && yaw) { const y = typeof yaw === 'function' ? yaw(t) : yaw; of = of.applyAxisAngle(V(0, 1, 0), y); }
    return { pos: o.clone().add(of), mira: o.clone().add(vec(mira)), fov };
  },
  // grúa: baja (o sube) en arco mientras mira al objetivo
  grua: ({ objetivo, de = [0, 6, -6], a = [0, 1.2, -3], fov = 40, fov2, t0, t1, ease = 'suave' }) => t => { const k = ez(ease, seg(t, t0, t1)), o = pt(objetivo, t), p = vec(de).lerp(vec(a), k); p.y = lerp(vec(de).y, vec(a).y, ez('sale', seg(t, t0, t1))); return { pos: o.clone().add(p), mira: o, fov: lerp(fov, fov2 ?? fov, k) }; },
  // órbita alrededor del objetivo
  orbita: ({ objetivo, radio = 3, alto = 1, ang0 = 0, ang1 = 1, fov = 38, t0, t1, ease = 'suave', mira = [0, 0, 0] }) => t => { const k = ez(ease, seg(t, t0, t1)), a = lerp(ang0, ang1, k), o = pt(objetivo, t); return { pos: o.clone().add(V(Math.sin(a) * radio, alto, Math.cos(a) * radio)), mira: o.clone().add(vec(mira)), fov }; },
  // vértigo: se aleja mientras cierra el zoom (el sujeto no cambia de tamaño, el fondo sí)
  vertigo: ({ objetivo, dir = [0, 0, 1], de = 1.6, a = 4.5, fov = 55, t0, t1, ease = 'suave', alto = 0 }) => t => { const k = ez(ease, seg(t, t0, t1)), o = pt(objetivo, t), d = lerp(de, a, k), ancho = de * Math.tan(fov * Math.PI / 360);
    return { pos: o.clone().addScaledVector(vec(dir).normalize(), d).add(V(0, alto, 0)), mira: o, fov: Math.atan(ancho / d) * 360 / Math.PI }; },
  // revelar (pull-back reveal): empieza pegada a un detalle y se aleja en arco hasta descubrir el escenario
  revelar: ({ objetivo, desde = [.3, .1, .6], hasta = [2.6, 1.7, 6.5], mira = [0, 0, 0], miraFin, fov = 36, fov2 = 42, arco = .5, t0, t1, ease = 'suave' }) => t => {
    const k = ez(ease, seg(t, t0, t1)), o = pt(objetivo, t), a = vec(desde), b = vec(hasta), p = a.clone().lerp(b, k);
    const lat = V(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(Math.sin(k * Math.PI) * arco); // se desvía de lado: no es un simple alejarse
    return { pos: o.clone().add(p).add(lat), mira: o.clone().add(vec(mira).lerp(vec(miraFin || mira), k)), fov: lerp(fov, fov2, k) };
  },
  // subir la mirada (tilt reveal): la cámara casi no se mueve, la mirada sube desde abajo hasta descubrir al personaje o al edificio
  subir_mirada: ({ pos, abajo, arriba, retroceso = [0, 0, .7], fov = 42, fov2, t0, t1, ease = 'suave' }) => t => {
    const k = ez(ease, seg(t, t0, t1));
    return { pos: pt(pos, t).addScaledVector(vec(retroceso), k), mira: pt(abajo, t).lerp(pt(arriba, t), k), fov: lerp(fov, fov2 ?? fov, k) };
  },
  // atravesar (push through): recorre una ruta que pasa por una abertura (cartel, puerta, arco, ventana) mirando hacia donde va
  atravesar: ({ ruta, adelante = .22, fov = 40, fov2, t0, t1, ease = 'suave', mira }) => {
    const c = new THREE.CatmullRomCurve3(ruta.map(vec), false, 'centripetal'), L = c.getLength();
    return t => { const k = ez(ease, seg(t, t0, t1)), p = c.getPoint(k);
      const m = mira ? pt(mira, t) : (k + adelante <= 1 ? c.getPoint(k + adelante) : p.clone().addScaledVector(c.getTangent(1), (k + adelante - 1) * L));
      return { pos: p, mira: m, fov: lerp(fov, fov2 ?? fov, k) }; };
  },
  // picado cenital que gira (para mapas y plazas)
  cenital: ({ objetivo, alto = 8, a = 3, ang0 = 0, ang1 = .6, fov = 40, t0, t1, ease = 'suave' }) => t => { const k = ez(ease, seg(t, t0, t1)), o = pt(objetivo, t), an = lerp(ang0, ang1, k), h = lerp(alto, a, k); return { pos: o.clone().add(V(Math.sin(an) * .01, h, Math.cos(an) * .01 - .001)), mira: o, fov, arriba: V(Math.sin(an), 0, -Math.cos(an)) }; },
};

// ---------- encuadre: a qué distancia poner la cámara para que algo ocupe una fracción de la pantalla ----------
export const distanciaPara = (alturaM, fraccion, fov) => alturaM / fraccion / (2 * Math.tan(fov * Math.PI / 360));
export const PLANOS = { general: .22, entero: .33, medio: .55, americano: .45, primer: 1.1, detalle: 2.2 }; // fracción de la pantalla que ocupa el personaje (alto 1,25 m)

// ---------- la cámara del vídeo: lista de planos con cortes o barridos, más temblor e impactos ----------
// planos: [{ desde, hasta, mov: MOV.x({...}), entrada: 'corte'|'barrido', mano: 0..1 (temblor), rollo }]
export class Camara {
  // wipes: [{ t, dur, obj, ancho, dist, dir }] objeto cercano a la lente que cruza la pantalla y tapa el cambio de plano (el corte va a t + dur/2)
  constructor(cam, planos, { impactos = [], wipes = [] } = {}) { this.cam = cam; this.planos = planos; this.impactos = impactos; this.wipes = wipes; for (const w of wipes) w.obj.visible = false; }
  plano(t) { let i = 0; while (i + 1 < this.planos.length && this.planos[i + 1].desde <= t) i++; return i; }
  estado(t) {
    const i = this.plano(t), P = this.planos[i]; let st = P.mov(t);
    // barrido: el giro rápido sale del plano anterior y entra en este (0,25 s)
    const B = .26;
    if (P.entrada === 'barrido' && i > 0 && t < P.desde + B / 2) { const ant = this.planos[i - 1].mov(t), k = ss(.5 + (t - P.desde) / B); st = this.mezclaGiro(ant, P.mov(t), k); st.barrido = 1 - Math.abs(k - .5) * 2; }
    const sig = this.planos[i + 1]; if (sig && sig.entrada === 'barrido' && t > sig.desde - B / 2) { const k = ss(.5 + (t - sig.desde) / B); st = this.mezclaGiro(st, sig.mov(t), k); st.barrido = 1 - Math.abs(k - .5) * 2; }
    st.mano = P.mano ?? .25; if (P.dof) st.dof = P.dof; st.rollo = (st.rollo || 0) + (P.rollo || 0); return st;
  }
  mezclaGiro(a, b, k) { // de un encuadre a otro girando la cabeza de la cámara (sin atravesar el mundo)
    const pos = a.pos.clone().lerp(b.pos, ss(seg(k, .35, .65)));
    const da = a.mira.clone().sub(a.pos).normalize(), db = b.mira.clone().sub(b.pos).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(da, db), q0 = new THREE.Quaternion(); q0.slerp(q, k);
    return { pos, mira: pos.clone().add(da.applyQuaternion(q0)), fov: lerp(a.fov, b.fov, k) };
  }
  // disolvencia en movimiento: durante `dur` se mezclan el plano anterior y el siguiente, y los dos siguen moviéndose
  disuelve(t) {
    for (let i = 1; i < this.planos.length; i++) { const P = this.planos[i]; if (P.entrada !== 'disuelve') continue;
      const d = P.dur ?? .7, u = (t - (P.desde - d / 2)) / d;
      if (u > 0 && u < 1) { const A = this.planos[i - 1], mA = A.mov(t), mB = P.mov(t); mA.mano = A.mano ?? .25; mB.mano = P.mano ?? .25; mA.dof = A.dof; mB.dof = P.dof;
        return { k: ss(u), A: mA, B: mB, tagA: A.escena, tagB: P.escena }; } }
    return null;
  }
  aplica(t, i = 0, sub = 1) { return this.aplicaSt(this.estado(t), t, i, sub); }
  aplicaSt(st, t, i = 0, sub = 1) {
    const c = this.cam;
    // temblor de mano (ruido suave) + impactos amortiguados
    const m = st.mano * .012; let im = 0; for (const [ti, f = 1] of this.impactos) { const u = t - ti; if (u >= 0 && u < .6) im += f * Math.exp(-u * 9) * .06; }
    const sh = V(ruidoF(t * 1.7 + 1) * m + ruidoF(t * 23 + 5) * im, ruidoF(t * 1.3 + 9) * m + ruidoF(t * 21 + 2) * im, ruidoF(t * 1.1 + 4) * m * .5);
    const pos = st.pos.clone().add(sh);
    // profundidad de campo real: cada submuestra mueve la cámara por el disco de la lente mirando siempre al punto de enfoque
    if (st.dof && sub > 1) { const f = pt(st.dof.foco || st.mira, t), dir = f.clone().sub(st.pos).normalize(), der = dir.clone().cross(V(0, 1, 0)).normalize(), arr = der.clone().cross(dir).normalize();
      const r = (st.dof.apertura ?? .04) * Math.sqrt((i + .5) / sub), th = i * 2.399963; pos.addScaledVector(der, Math.cos(th) * r).addScaledVector(arr, Math.sin(th) * r); }
    c.position.copy(pos); c.up.copy(st.arriba || V(0, 1, 0)); c.lookAt(st.dof && sub > 1 ? pt(st.dof.foco || st.mira, t) : st.mira.clone().add(sh.clone().multiplyScalar(.6)));
    const roll = (st.rollo || 0) + ruidoF(t * .9 + 3) * m * .6 + ruidoF(t * 19) * im * .5; if (roll) c.rotateZ(roll);
    c.fov = st.fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
    // wipe: el objeto viaja pegado a la lente de un lado a otro
    for (const w of this.wipes) { const u = seg(t, w.t, w.t + w.dur); w.obj.visible = u > 0 && u < 1; if (!w.obj.visible) continue;
      const d = w.dist ?? .5, h = 2 * d * Math.tan(c.fov * Math.PI / 360), an = h * c.aspect, ex = (an + w.ancho) / 2 * (w.dir ?? 1), x = lerp(ex, -ex, ez(w.ease || 'suave', u));
      const fw = V(0, 0, -1).applyQuaternion(c.quaternion), rt = V(1, 0, 0).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion);
      w.obj.position.copy(c.position).addScaledVector(fw, d).addScaledVector(rt, x).addScaledVector(up, w.y ?? 0); w.obj.quaternion.copy(c.quaternion); w.obj.updateMatrixWorld(true); }
    return st;
  }
  subfotogramas(t) { const st = this.estado(t); return st.barrido > .05 ? 6 : st.dof ? (st.dof.muestras ?? 10) : 1; }
  abre(t) { return this.estado(t).dof ? 0 : 1 / 60; } // la profundidad de campo promedia posiciones, no instantes
  corteWipe(w) { return w.t + w.dur / 2; }
}
