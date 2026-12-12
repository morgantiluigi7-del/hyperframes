// Kit de personaje: dibuja un personaje plano (2D, tinta) sobre su esqueleto 3D, con la luz de la escena en la cara,
// y lo mete en el mundo como una lámina a su profundidad: así lo tapan farolas, bancos o puertas, y le cae la niebla.
import { THREE, V, clamp, lerp, seg, ss, INK, TAU, W, H } from './nucleo.js';
import { Esqueleto, M } from './esqueleto.js';
import { cara, expresionEn, vida, habla, conHabla, EXPR } from './caras.js';

const ESTILO = { piel: '#ffffff', sombrero: 'bombin', pajarita: '#d42a2a', ropa: null, colorRopa: '#7a3b2e', barba: false, guantes: '#ffffff', zapatos: INK, grosor: 1 };
const sombraMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const Y = V(0, 1, 0);
const col = c => new THREE.Color(c);

export class Personaje {
  // anim: lo del esqueleto + expr: [[t, nombre]], voz: { palabras, desde, hasta }, sombreroSalta: [t…]
  constructor(scene, cam, luz, anim = {}, estilo = {}) {
    this.scene = scene; this.cam = cam; this.luz = luz; this.est = { ...ESTILO, ...estilo }; this.a = anim;
    this.esq = new Esqueleto(anim); this.expr = anim.expr || [[0, 'neutra']];
    // lámina en el mundo
    this.can = document.createElement('canvas'); this.can.width = 64; this.can.height = 64; this.g = this.can.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.can); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false, fog: true, alphaTest: .02 });
    this.lam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.lam.renderOrder = 10; this.lam.frustumCulled = false; scene.add(this.lam);
    // sombras: cápsulas invisibles
    this.huesos = Array.from({ length: 11 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 6), sombraMat); m.castShadow = true; scene.add(m); return m; });
    this.cabS = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), sombraMat); this.cabS.castShadow = true; scene.add(this.cabS);
    this.somS = new THREE.Mesh(new THREE.CylinderGeometry(.16, .26, .16, 12), sombraMat); this.somS.castShadow = true; scene.add(this.somS);
    this.cabCan = document.createElement('canvas'); this.cabG = this.cabCan.getContext('2d');
    this.semilla = anim.semilla ?? 1;
  }
  pose(t) { return this.esq.en(t, { cam: this.cam }); }

  actualiza(t) {
    const s = this.pose(t), cam = this.cam; cam.updateMatrixWorld(); this.s = s;
    // sombras
    const L = [[s.caderas[0], s.rodillas[0]], [s.rodillas[0], s.pies[0]], [s.caderas[1], s.rodillas[1]], [s.rodillas[1], s.pies[1]], [s.cad, s.pecho], [s.pecho, s.cuello], ...s.brazos.flatMap(b => [[b.hombro, b.codo], [b.codo, b.mano]]), [s.cuello, s.cabeza]];
    L.forEach(([a, b], i) => { const m = this.huesos[i], d = b.clone().sub(a), l = d.length(); m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(s.E, Math.max(l, 1e-3), s.E); m.quaternion.setFromUnitVectors(Y, d.normalize()); });
    this.cabS.position.copy(s.cabeza); this.cabS.scale.setScalar(s.E); this.somS.position.copy(s.cabeza).addScaledVector(s.cabUp, .23 * s.E); this.somS.scale.setScalar(this.est.sombrero ? s.E : .001);
    // proyección
    const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
    const prof = v => -v.clone().applyMatrix4(cam.matrixWorldInverse).z;
    const dCab = prof(s.cabeza); if (dCab < .08) { this.lam.visible = false; return; }
    const pxm = H / 2 / Math.tan(cam.fov * Math.PI / 360) / dCab, r = M.cabeza * s.E * pxm * 1.0;
    // caja en pantalla
    const pts = [s.cabeza, s.cad, ...s.pies, ...s.brazos.map(b => b.mano), ...s.brazos.map(b => b.codo), ...s.rodillas].map(P);
    let x0 = Math.min(...pts.map(p => p[0])) - r * 2.2, x1 = Math.max(...pts.map(p => p[0])) + r * 2.2, y0 = Math.min(...pts.map(p => p[1])) - r * 3.2, y1 = Math.max(...pts.map(p => p[1])) + r * .8;
    x0 = Math.max(-200, Math.floor(x0)); y0 = Math.max(-200, Math.floor(y0)); x1 = Math.min(W + 200, Math.ceil(x1)); y1 = Math.min(H + 200, Math.ceil(y1));
    if (x1 - x0 < 4 || y1 - y0 < 4) { this.lam.visible = false; return; }
    const cw = Math.ceil((x1 - x0) / 32) * 32, ch = Math.ceil((y1 - y0) / 32) * 32;
    if (this.can.width !== cw || this.can.height !== ch) { this.can.width = cw; this.can.height = ch; this.tex.dispose(); this.tex = new THREE.CanvasTexture(this.can); this.tex.colorSpace = THREE.SRGBColorSpace; this.mat.map = this.tex; }
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.translate(-x0, -y0);
    this.dibuja(g, t, s, P, r, pxm);
    this.tex.needsUpdate = true;
    // lámina: a la profundidad del personaje (un poco hacia la cámara), cubriendo justo su caja de pantalla
    const d = Math.max(.1, Math.min(prof(s.cad), dCab) - .22 * s.E), alto = 2 * d * Math.tan(cam.fov * Math.PI / 360), m = alto / H;
    const cx = (x0 + cw / 2 - W / 2) * m, cy = -(y0 + ch / 2 - H / 2) * m;
    this.lam.visible = true; this.lam.position.copy(cam.position).add(V(cx, cy, -d).applyQuaternion(cam.quaternion)); this.lam.quaternion.copy(cam.quaternion); this.lam.scale.set(cw * m, ch * m, 1);
  }

  // luz en espacio de cámara: lo usa la cabeza (píxel a píxel) y las manos
  luzVista(p) {
    const l = this.luz.en(p), inv = this.cam.matrixWorldInverse;
    const aV = v => v.clone().transformDirection(inv);
    return { dir: aV(l.dir), sol: l.sol, cielo: l.cielo, suelo: l.suelo, lamparas: l.lamparas.map(x => ({ dir: aV(x.dir), col: x.col })), upV: aV(V(0, 1, 0)) };
  }
  // cabeza sombreada: blanca con 3 tonos de cel shading, filo de luz, luz de farolas y sombra del ala del sombrero
  cabeza(g, hx, hy, r, sx, sy, rot, lv) {
    const n = Math.max(24, Math.min(Math.ceil(r * 2.2), 380)), c = this.cabCan, x = this.cabG; if (c.width !== n) { c.width = c.height = n; }
    const img = x.createImageData(n, n), d = img.data, base = col(this.est.piel), up = lv.upV, sd = lv.dir;
    const ala = this.est.sombrero ? clamp(sd.dot(up) * 1.4) : 0; const ss3 = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
    const cr2 = Math.cos(rot), sr2 = Math.sin(rot);
    // niveles artísticos (cel shading de dibujo animado): sombra clara teñida de cielo, luz con el color del sol
    const tinte = (c, sat = 1) => { const m = Math.max(c.r, c.g, c.b, 1e-3); return [lerp(1, c.r / m, sat), lerp(1, c.g / m, sat), lerp(1, c.b / m, sat)]; };
    const tc = tinte(lv.cielo, .5), ts = tinte(lv.sol, .8), tg = tinte(lv.suelo, .6), fuerzaSol = clamp(Math.max(lv.sol.r, lv.sol.g, lv.sol.b));
    const nivA = clamp(.45 + .45 * Math.max(lv.cielo.r, lv.cielo.g, lv.cielo.b) / .66, .42, .84), nivS = .4 * fuerzaSol;
    const lamps = lv.lamparas.map(L => ({ d: L.dir, t: tinte(L.col), k: clamp(Math.max(L.col.r, L.col.g, L.col.b)) * .55 }));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1, v = (j + .5) / n * 2 - 1, q = u * u + v * v; if (q > 1) continue;
      const nz = Math.sqrt(1 - q), nx = u * cr2 - v * sr2, ny = -(u * sr2 + v * cr2); // normal en marco de pantalla (la imagen se pega girada)
      const amb = ny * .5 + .5, rebote = (1 - amb) * .25;
      let R = nivA * (tc[0] * (1 - rebote) + tg[0] * rebote), G = nivA * (tc[1] * (1 - rebote) + tg[1] * rebote), Bc = nivA * (tc[2] * (1 - rebote) + tg[2] * rebote);
      const dd = nx * sd.x + ny * sd.y + nz * sd.z, k = ss3(-.06, .02, dd) * .6 + ss3(.45, .52, dd) * .4; // dos escalones duros
      const sombraAla = ala > 0 ? ss3(.6 - ala * .25, .64 - ala * .25, -v) : 0;
      const ks = k * (1 - sombraAla * .9) * nivS; R += ts[0] * ks; G += ts[1] * ks; Bc += ts[2] * ks;
      for (const L of lamps) { const kl = ss3(-.02, .08, nx * L.d.x + ny * L.d.y + nz * L.d.z) * L.k; R += L.t[0] * kl; G += L.t[1] * kl; Bc += L.t[2] * kl; }
      const rim = ss3(.55, .7, 1 - nz) * ss3(-.2, .3, nx * sd.x + ny * sd.y) * .35 * fuerzaSol; R += ts[0] * rim; G += ts[1] * rim; Bc += ts[2] * rim;
      const o = (j * n + i) * 4; d[o] = clamp(base.r * R) * 255; d[o + 1] = clamp(base.g * G) * 255; d[o + 2] = clamp(base.b * Bc) * 255; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    g.save(); g.translate(hx, hy); g.rotate(rot); g.scale(sx, sy); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(c, -r, -r, 2 * r, 2 * r); g.restore();
  }

  dibuja(g, t, s, P, r, pxm) {
    const est = this.est, lw = Math.max(2.2, .028 * s.E * pxm) * est.grosor, cam = this.cam, inv = cam.matrixWorldInverse;
    const lv = this.luzVista(s.cabeza), sd2 = [lv.dir.x, -lv.dir.y]; { const l = Math.hypot(...sd2) || 1; sd2[0] /= l; sd2[1] /= l; }
    // trazo suave que pasa por todas las articulaciones (Catmull-Rom): extremidades de goma, sin esquinas
    const trazo = (pts, w = lw, c = INK) => { g.beginPath(); g.moveTo(...pts[0]);
      for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], k = .5 / 3;
        g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]); }
      g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    // arrastre: manos y codos se quedan un pelín atrás cuando el cuerpo acelera (inercia), las rodillas un poco menos
    const dt = 1 / 30, s1 = this.esq.en(t - dt, { cam }), s2 = this.esq.en(t - 2 * dt, { cam }); this.s1 = s1; this.s2 = s2;
    const D = (f, gan) => { const a = P(f(s)), b = P(f(s1)), c = P(f(s2)); let ax = (a[0] - 2 * b[0] + c[0]) * .8 + (a[0] - b[0]) * .35, ay = (a[1] - 2 * b[1] + c[1]) * .8 + (a[1] - b[1]) * .35; const m = Math.hypot(ax, ay), mx = r * .5; if (m > mx) { ax *= mx / m; ay *= mx / m; } return [a[0] - ax * gan, a[1] - ay * gan]; };
    const z = v => v.clone().applyMatrix4(inv).z; // más negativo = más lejos
    const piezas = [];
    // piernas y zapatos
    for (let i = 0; i < 2; i++) piezas.push([z(s.rodillas[i]) - .001, () => {
      trazo([P(s.cad), P(s.caderas[i]), D(x => x.rodillas[i], .5), P(s.pies[i])]);
      const pp = P(s.pies[i]), pt = P(s.pies[i].clone().addScaledVector(s.fwd, .12 * s.E)), ang = Math.atan2(pt[1] - pp[1], pt[0] - pp[0]), lz = Math.max(r * .3, Math.hypot(pt[0] - pp[0], pt[1] - pp[1]) * 1.15);
      g.save(); g.translate((pp[0] + pt[0]) / 2, (pp[1] + pt[1]) / 2 - r * .04); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, lz * .62, r * .16, 0, 0, TAU); g.fillStyle = est.zapatos; g.fill();
      g.beginPath(); g.ellipse(-lz * .1 + sd2[0] * lz * .1, -r * .06, lz * .26, r * .04, 0, 0, TAU); g.fillStyle = 'rgba(255,230,200,.4)'; g.fill(); g.restore(); }]);
    // tronco (y ropa si la lleva)
    piezas.push([z(s.pecho), () => {
      if (est.ropa) this.ropa(g, s, P, r, lw, sd2);
      trazo([P(s.cad), P(s.pecho), P(s.cuello)]);
    }]);
    // brazos con guantes
    for (let i = 0; i < 2; i++) { const b = s.brazos[i]; piezas.push([z(b.codo) + (z(b.mano) > z(s.pecho) ? .002 : -.002), () => { const pc = D(x => x.brazos[i].codo, 1.0), pm = D(x => x.brazos[i].mano, 1.8); trazo([P(s.pecho.clone().lerp(s.cuello, .3)), P(b.hombro), pc, pm]); this.mano(g, pc, pm, b.forma, r, lw, sd2); }]); }
    // cabeza, cara, sombrero, pajarita
    piezas.push([z(s.cabeza) + .001, () => this.cabezaCompleta(g, t, s, P, r, lw, lv, sd2)]);
    piezas.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  }
  mano(g, codo, m, forma, r, lw, sd2) {
    const ang = Math.atan2(m[1] - codo[1], m[0] - codo[0]), rr = r * .2, est = this.est;
    const dedos = clamp(1 - forma), indice = clamp(1 - Math.abs(forma - 2)) + dedos * .8;
    g.save(); g.translate(...m); g.rotate(ang);
    const dedo = (a, l, w) => { if (l < .05) return; g.save(); g.rotate(a); g.beginPath(); g.ellipse(rr * .7 + rr * .55 * l, 0, rr * .6 * l + rr * .15, w, 0, 0, TAU); g.fillStyle = est.guantes; g.fill(); g.lineWidth = lw * .55; g.strokeStyle = INK; g.stroke(); g.restore(); };
    dedo(-.75, dedos * .8, rr * .26); dedo(.35, dedos, rr * .25); dedo(.9, dedos * .85, rr * .24); dedo(-1.5, Math.max(dedos, clamp(forma - 1) * .7), rr * .26); // pulgar incluido
    dedo(-.15, indice, rr * .25);
    g.beginPath(); g.arc(0, 0, rr * (1 - dedos * .05), 0, TAU); g.fillStyle = est.guantes; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = INK; g.stroke();
    if (forma > .6 && forma < 1.6) { g.beginPath(); g.arc(rr * .2, 0, rr * .55, -.9, .9); g.lineWidth = lw * .4; g.stroke(); }
    g.restore();
    // sombra del guante del lado contrario a la luz
    g.save(); g.beginPath(); g.arc(...m, rr, 0, TAU); g.clip(); g.beginPath(); g.arc(m[0] + sd2[0] * rr * .45, m[1] + sd2[1] * rr * .45, rr * 1.05, 0, TAU); g.rect(m[0] - 2 * rr, m[1] - 2 * rr, 4 * rr, 4 * rr); g.fillStyle = 'rgba(120,130,190,.35)'; g.fill('evenodd'); g.restore();
  }
  ropa(g, s, P, r, lw, sd2) {
    const est = this.est, [hI, hD] = s.brazos.map(b => P(b.hombro)), [cI, cD] = s.caderas.map(c => P(c)), cu = P(s.cuello);
    const ancho = est.ropa === 'vestido' || est.ropa === 'tunica' ? 2.4 : 1.4, bajo = est.ropa === 'tunica' ? .85 : est.ropa === 'vestido' ? .55 : .15;
    const piesM = s.pies.map(P), baseY = lerp((cI[1] + cD[1]) / 2, (piesM[0][1] + piesM[1][1]) / 2, bajo), mx = (cI[0] + cD[0]) / 2, half = Math.abs(cD[0] - cI[0]) / 2 * ancho + r * .35 * ancho;
    g.beginPath(); g.moveTo(hI[0], hI[1] - r * .05); g.quadraticCurveTo(cu[0], cu[1] - r * .1, hD[0], hD[1] - r * .05); g.lineTo(mx + half, baseY); g.quadraticCurveTo(mx, baseY + r * .15, mx - half, baseY); g.closePath();
    g.fillStyle = est.colorRopa; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(30,20,60,.28)'; g.fillRect(mx + sd2[0] * -half * .2 - (sd2[0] > 0 ? 3 * half : 0), 0, 3 * half, 99999); g.restore();
    g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
  }
  cabezaCompleta(g, t, s, P, r, lw, lv, sd2) {
    const est = this.est, cam = this.cam, inv = cam.matrixWorldInverse;
    const [hx, hy] = P(s.cabeza), upV = s.cabUp.clone().transformDirection(inv), fwV = s.cabFwd.clone().transformDirection(inv);
    const rot = Math.atan2(upV.x, upV.y), yaw = Math.atan2(fwV.x, fwV.z), pitch = Math.asin(clamp(fwV.y, -1, 1));
    const sq = 1 + clamp(s.squash, -.3, .3) * 1.4, sy = sq, sx = 1 / Math.sqrt(sq);
    // sombrero que se queda atrás un poquito (inercia) y salta en los sustos
    const p1 = P(this.s1.cabeza), p2 = P(this.s2.cabeza);
    const acc = [hx - 2 * p1[0] + p2[0], hy - 2 * p1[1] + p2[1]];
    let salto = 0, giroS = 0; for (const ts of this.a.sombreroSalta || []) { const u = seg(t, ts, ts + .5); if (u > 0 && u < 1) { salto += Math.sin(u * Math.PI) * r * 1.1; giroS += Math.sin(u * TAU) * .5; } }
    // cuerpo de la cabeza
    if (est.barba) { g.save(); g.translate(hx, hy); g.rotate(rot); g.beginPath(); g.moveTo(-r * .95, 0); g.quadraticCurveTo(-r * .9, r * 1.6, 0, r * 1.75); g.quadraticCurveTo(r * .9, r * 1.6, r * .95, 0); g.fillStyle = '#f7f3ea'; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); g.restore(); }
    this.cabeza(g, hx, hy, r, sx, sy, rot, lv);
    g.save(); g.translate(hx, hy); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, r * sx, r * sy, 0, 0, TAU); g.lineWidth = lw * 1.2; g.strokeStyle = INK; g.stroke(); g.restore();
    // cara
    if (Math.abs(yaw) < 1.75) {
      const ex = expresionEn(this.expr, t), vi = vida(t, this.semilla); let e = ex;
      const v = this.a.voz; if (v && t >= (v.desde ?? 0) && t <= (v.hasta ?? 1e9)) e = conHabla(ex, habla(v.palabras, t - (v.desfase || 0), v.gan ?? 1));
      e = { ...e, mira: [clamp(e.mira[0] + s.ojos[0], -1, 1), clamp(e.mira[1] + s.ojos[1], -1, 1)] };
      g.save(); g.translate(hx, hy); g.rotate(rot); cara(g, 0, 0, r, e, { yaw, pitch, t, parpadeo: Math.max(ex.parpadeo, vi.parpadeo), sac: vi.sac, sx, sy }); g.restore();
    }
    // sombrero
    if (est.sombrero) { g.save(); g.translate(hx - acc[0] * .5, hy - acc[1] * .5 - salto); g.rotate(rot + clamp(-acc[0] * .01, -.25, .25) + giroS); g.translate(0, -r * sy * .78); this.sombrero(g, r, lw, sd2, yaw); g.restore(); }
    // pajarita
    if (est.pajarita) { const [bx, by] = P(s.cuello), bw = r * .42, dv = s.derT.clone().transformDirection(inv), ang = Math.atan2(-dv.y, dv.x), f = clamp(Math.abs(dv.x) * 1.1, .35, 1);
      g.save(); g.translate(bx, by); g.rotate(ang); g.scale(f, 1);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-bw, -bw * .5); g.quadraticCurveTo(-bw * 1.1, 0, -bw, bw * .5); g.closePath(); g.moveTo(0, 0); g.lineTo(bw, -bw * .5); g.quadraticCurveTo(bw * 1.1, 0, bw, bw * .5); g.closePath();
      g.fillStyle = est.pajarita; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(0, 0, bw * .22, 0, TAU); g.fillStyle = '#9a1616'; g.fill(); g.stroke(); g.restore(); }
  }
  sombrero(g, r, lw, sd2, yaw) {
    const tipo = this.est.sombrero; g.lineWidth = lw; g.strokeStyle = INK;
    const brillo = (x, y) => { g.beginPath(); g.moveTo(x - r * .08, y); g.quadraticCurveTo(x, y - r * .15, x + r * .1, y + r * .05); g.lineWidth = r * .07; g.strokeStyle = 'rgba(255,215,170,.5)'; g.stroke(); };
    if (tipo === 'bombin') {
      g.beginPath(); g.ellipse(0, 0, r * 1.05, r * .17, 0, 0, TAU); g.fillStyle = INK; g.fill();
      g.beginPath(); g.moveTo(-r * .7, -r * .02); g.bezierCurveTo(-r * .76, -r * .95, r * .76, -r * .95, r * .7, -r * .02); g.closePath(); g.fill();
      g.fillStyle = '#5a1414'; g.fillRect(-r * .71, -r * .2, r * 1.42, r * .1); brillo(sd2[0] * r * .4 + Math.sin(yaw) * r * .1, -r * .55);
    } else if (tipo === 'boina') {
      g.beginPath(); g.ellipse(r * .1, -r * .12, r * 1.0, r * .38, -.08, 0, TAU); g.fillStyle = '#2e3346'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(r * .1, -r * .5); g.lineTo(r * .14, -r * .62); g.stroke();
    } else if (tipo === 'gorro_noel') {
      g.beginPath(); g.moveTo(-r * .85, 0); g.quadraticCurveTo(-r * .3, -r * 1.3, r * .9, -r * .9); g.quadraticCurveTo(r * .5, -r * .5, r * .85, 0); g.closePath(); g.fillStyle = '#c8202a'; g.fill(); g.stroke();
      g.beginPath(); g.arc(r * .95, -r * .9, r * .17, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, 0, r * .95, r * .2, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.stroke();
    } else if (tipo === 'corona') {
      g.beginPath(); g.moveTo(-r * .7, 0); for (let i = 0; i <= 4; i++) { const x = -r * .7 + i * r * .35; g.lineTo(x, i % 2 ? -r * .45 : -r * .75); } g.lineTo(r * .7, 0); g.closePath(); g.fillStyle = '#f2c230'; g.fill(); g.stroke();
      for (const x of [-.35, 0, .35]) { g.beginPath(); g.arc(x * r, -r * .18, r * .07, 0, TAU); g.fillStyle = x ? '#2a7de0' : '#d42a2a'; g.fill(); }
    } else if (tipo === 'panuelo') {
      g.beginPath(); g.moveTo(-r * 1.0, r * .35); g.quadraticCurveTo(-r * 1.0, -r * .75, 0, -r * .78); g.quadraticCurveTo(r * 1.0, -r * .75, r * 1.0, r * .35); g.quadraticCurveTo(0, -r * .1, -r * 1.0, r * .35); g.fillStyle = '#3e2c4a'; g.fill(); g.stroke();
    }
  }
}
