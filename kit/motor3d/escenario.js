// Kit de escenario: calle del Madrid antiguo por piezas (casas, tiendas con toldo, balcones de forja, persianas,
// farolas con luz, bancos, árboles, puesto de castañas, carro, barriles, fuente), clima (nieve, lluvia), humo y ventanas
// que se encienden de noche. Todo se coloca con una semilla: la misma semilla da la misma calle.
import { THREE, V, clamp, lerp, ss, rng, toon, caja, cilindro, esfera, malla, conTinta, textura, brillo, INK, TAU } from './nucleo.js';

const PALETA = ['#e3b77c', '#d98f6a', '#e8d3a6', '#c9876a', '#e6c08e', '#b9a07c', '#d6a56f', '#c99a7e'];
const FORJA = '#26232a', PIEDRA = '#f1e6cf';
export class Escenario {
  constructor(scene, luz, { semilla = 1935, nieve = true } = {}) {
    this.scene = scene; this.luz = luz; this.R = rng(semilla); this.nieve = nieve;
    this.ventanas = []; this.humos = []; this.puertas = []; this.anim = []; this.copos = null;
  }
  add(...o) { for (const x of o) this.scene.add(x); return o[0]; }
  // ---------- suelo de adoquines y aceras ----------
  calle({ z0 = -50, z1 = 50, ancho = 5.2, acera = 1.3 } = {}) {
    const L = z1 - z0, zc = (z0 + z1) / 2, R = rng(7), nv = this.nieve;
    const adoq = textura(512, 512, (x, w, h) => { x.fillStyle = '#6d6a72'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let k = (y / 32 % 2) * 22; k < w + 44; k += 44) { x.beginPath(); x.ellipse(k, y + 16, 19, 13, 0, 0, TAU); x.fillStyle = ['#8a8790', '#7e7b85', '#938f97', '#86828c'][R() * 4 | 0]; x.fill(); x.beginPath(); x.ellipse(k - 5, y + 11, 8, 4, 0, 0, TAU); x.fillStyle = 'rgba(255,255,255,.12)'; x.fill(); }
      if (nv) { x.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 110; i++) { x.beginPath(); x.ellipse(R() * w, R() * h, 4 + R() * 14, 2 + R() * 5, R() * 3, 0, TAU); x.fill(); } } }, [ancho / 1.4, L / 1.4]);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(ancho, L), toon('#ffffff', { map: adoq })); s.rotation.x = -Math.PI / 2; s.position.z = zc; s.receiveShadow = true; this.add(s);
    // alcantarilla cada tanto y charcos helados
    for (let z = z0 + 4; z < z1; z += 9) this.add(caja(.5, .02, .3, '#3a3840', ancho / 2 - .35, .01, z, .01, false));
    for (const sg of [-1, 1]) {
      const xa = sg * (ancho / 2 + acera / 2);
      this.add(caja(acera, .14, L, '#c9bfae', xa, .07, zc, .02));
      const losas = textura(256, 256, (x, w, h) => { x.fillStyle = '#d3c9b8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,80,70,.35)'; x.lineWidth = 3; for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, [acera / .8, L / .8]);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(acera, L), toon('#ffffff', { map: losas })); top.rotation.x = -Math.PI / 2; top.position.set(xa, .141, zc); top.receiveShadow = true; this.add(top);
      if (this.nieve) { const n = new THREE.Mesh(new THREE.PlaneGeometry(acera * .55, L), toon('#f4f6ff')); n.rotation.x = -Math.PI / 2; n.position.set(xa + sg * acera * .22, .143, zc); n.receiveShadow = true; this.add(n); }
    }
    this.anchoCalle = ancho; this.acera = acera; return this;
  }
  // ---------- casa ----------
  // lado -1 izquierda / +1 derecha; tipo: vivienda | tienda | portal
  casa(z, lado, { w = 3, pisos = 3, color, tipo = 'vivienda', fondo = 1.4 } = {}) {
    const R = this.R; color = color || PALETA[(R() * PALETA.length) | 0];
    const g0 = new THREE.Group(), h = 1.1 + pisos * 1.35, x = lado * (this.anchoCalle / 2 + this.acera + fondo / 2);
    g0.position.set(x, 0, z); this.add(g0); const fx = -lado * (fondo / 2 + .005), cara = (o) => (o.rotation.y = -lado * Math.PI / 2, o);
    g0.add(caja(fondo, h, w, color, 0, h / 2, 0, .035));
    g0.add(caja(fondo + .03, .5, w + .02, new THREE.Color(color).multiplyScalar(.78), 0, .25, 0, .02)); // zócalo
    g0.add(caja(fondo + .12, .14, w + .12, PIEDRA, 0, h, 0, .02)); // cornisa
    for (let p = 1; p < pisos; p++) g0.add(caja(fondo + .05, .06, w + .02, PIEDRA, 0, 1.1 + p * 1.35 - .1, 0, .012, false)); // impostas
    const tej = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, w + .2, 3, 1), toon('#b5553a')); tej.rotation.set(-Math.PI / 2, 0, 0); tej.scale.set(fondo * .6, 1, .62); tej.position.set(0, h + .3, 0); tej.castShadow = true; conTinta(tej, .03); g0.add(tej);
    if (this.nieve) g0.add(caja(fondo * .85, .08, w + .15, '#f6f8ff', 0, h + .58, 0, .02));
    if (R() < .8) { const cz = (R() - .5) * w * .6; g0.add(caja(.3, .75, .3, '#9c5a45', 0, h + .62, cz, .025)); g0.add(caja(.38, .06, .38, '#7a4535', 0, h + 1.0, cz, .015)); this.humos.push(V(x, h + 1.1, z + cz)); }
    const n = Math.max(1, Math.round(w / 1.55));
    for (let p = 0; p < pisos; p++) for (let i = 0; i < n; i++) {
      const zz = -w / 2 + (i + .5) * w / n, yy = 1.35 + p * 1.35 + (p === 0 ? -.05 : 0);
      if (p === 0) {
        if (i === 0 || (tipo === 'portal' && i === Math.floor(n / 2))) { this.puerta(g0, fx, zz, lado, tipo === 'portal'); continue; }
        if (tipo === 'tienda') { this.escaparate(g0, fx, zz, lado, w / n * .85); continue; }
      }
      this.ventana(g0, fx, yy, zz, lado, p);
    }
    return g0;
  }
  ventana(g0, fx, yy, zz, lado, piso) {
    const R = this.R, luz = R() < .6;
    const m = new THREE.MeshBasicMaterial({ color: '#3b3f6e' }); const v = new THREE.Mesh(new THREE.PlaneGeometry(.52, .8), m); v.rotation.y = -lado * Math.PI / 2; v.position.set(fx - lado * .004, yy, zz); g0.add(v);
    this.ventanas.push({ m, luz, f: R() * 10, c: ['#ffcf7a', '#ffd99a', '#ffbf6a'][R() * 3 | 0] });
    // cruz del marco y marco
    const marco = (a, b, c, d, e) => g0.add(caja(.05, a, b, PIEDRA, fx - lado * c, d, e, .012, false));
    marco(.9, .08, 0, yy, zz - .3); marco(.9, .08, 0, yy, zz + .3); marco(.08, .68, 0, yy + .45, zz); marco(.03, .52, .01, yy, zz).scale.set(1, .06, 1);
    g0.add(caja(.04, .8, .03, '#e9dcc0', fx - lado * .01, yy, zz, 0, false));
    if (piso > 0 && R() < .6) { // balcón de forja con macetas
      g0.add(caja(.42, .06, .92, '#d8cbb4', fx - lado * .2, yy - .42, zz, .015));
      for (let b = -4; b <= 4; b++) g0.add(caja(.018, .32, .018, FORJA, fx - lado * .39, yy - .24, zz + b * .1, 0, false));
      g0.add(caja(.03, .03, .92, FORJA, fx - lado * .39, yy - .07, zz, 0, false), caja(.03, .03, .92, FORJA, fx - lado * .39, yy - .38, zz, 0, false));
      if (R() < .5) for (const dz of [-.3, .25]) { g0.add(caja(.12, .1, .12, '#b0553a', fx - lado * .3, yy - .34, zz + dz, .012)); g0.add(esfera(.07, this.nieve ? '#f4f6ff' : '#d8303a', fx - lado * .3, yy - .24, zz + dz, .012)); }
    } else g0.add(caja(.14, .05, .64, PIEDRA, fx - lado * .06, yy - .44, zz, .012));
    if (R() < .45) for (const sg of [-1, 1]) { const ab = R() < .7; const p = caja(.03, .82, .3, '#3e6b4a', fx - lado * (ab ? .2 : .03), yy, zz + sg * (ab ? .44 : .17), .012); if (ab) p.rotation.y = sg * lado * .9; g0.add(p); } // persianas
  }
  puerta(g0, fx, zz, lado, portal) {
    const alto = portal ? 1.75 : 1.35, ancho = portal ? 1.0 : .7;
    g0.add(caja(.1, alto + .14, ancho + .16, PIEDRA, fx, alto / 2 + .07, zz, .015));
    const bisagra = new THREE.Group(); bisagra.position.set(fx - lado * .02, 0, zz - ancho / 2); g0.add(bisagra);
    const hoja = caja(.06, alto, ancho, '#5a3a24', 0, alto / 2, ancho / 2, .015); bisagra.add(hoja);
    for (const y of [.35, .95].filter(y => y < alto - .2)) hoja.add(caja(.03, .4, ancho * .7, '#4a2e1c', -lado * .035, y - alto / 2 + .15, 0, .01, false));
    hoja.add(esfera(.035, '#d8b24a', -lado * .05, 0, ancho * .32, .008));
    const hueco = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ color: '#2a1a14' })); hueco.rotation.y = -lado * Math.PI / 2; hueco.position.set(fx + lado * .02, alto / 2, zz); g0.add(hueco);
    const p = { bisagra, lado, abre: k => { bisagra.rotation.y = lado * k * 1.6; } }; this.puertas.push(p); return p;
  }
  escaparate(g0, fx, zz, lado, w) {
    const m = new THREE.MeshBasicMaterial({ color: '#ffd28a' }); const v = new THREE.Mesh(new THREE.PlaneGeometry(w * .9, 1.05), m); v.rotation.y = -lado * Math.PI / 2; v.position.set(fx - lado * .004, .95, zz); g0.add(v);
    this.ventanas.push({ m, luz: true, tienda: true, f: 0, c: '#ffd28a' });
    g0.add(caja(.08, 1.25, .08, '#4a2e1c', fx, .95, zz - w * .47, .012), caja(.08, 1.25, .08, '#4a2e1c', fx, .95, zz + w * .47, .012), caja(.08, .1, w, '#4a2e1c', fx, 1.52, zz, .012), caja(.14, .1, w, '#4a2e1c', fx - lado * .03, .4, zz, .012));
    // cosas en el escaparate (siluetas de juguetes y tarros)
    for (let i = 0; i < 4; i++) g0.add(caja(.12, .14 + (i % 2) * .1, .12, ['#c8202a', '#2a6ad0', '#f2c230', '#3e8a4a'][i], fx - lado * .12, .55 + .07 + (i % 2) * .05, zz - w * .3 + i * w * .2, .01));
    g0.add(caja(.05, .28, w * .95, '#7a2a2a', fx - lado * .02, 1.75, zz, .015)); // tablón del cartel (sin texto)
    const rayas = textura(128, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f3ead8' : '#b8323a'; x.fillRect(i * 16, 0, 16, 32); } });
    const toldo = new THREE.Mesh(new THREE.BoxGeometry(.75, .03, w), toon('#ffffff', { map: rayas })); toldo.position.set(fx - lado * .36, 1.98, zz); toldo.rotation.z = lado * .35; toldo.castShadow = true; conTinta(toldo, .012); g0.add(toldo);
    if (this.nieve) { const n = caja(.6, .03, w * .98, '#f6f8ff', fx - lado * .34, 2.03, zz, .008, false); n.rotation.z = lado * .35; g0.add(n); }
  }
  // fila de casas a un lado de la calle
  fila(lado, z0, z1, { tiendas = .25, portales = .15, pisos = [2, 3] } = {}) {
    const R = this.R; let z = z1;
    while (z > z0) { const w = 2.3 + R() * 1.4, r = R(); this.casa(z - w / 2, lado, { w, pisos: pisos[(R() * pisos.length) | 0], tipo: r < tiendas ? 'tienda' : r < tiendas + portales ? 'portal' : 'vivienda' }); z -= w + .03; }
    return this;
  }
  // ---------- objetos ----------
  farola(x, z) {
    const f = new THREE.Group(); f.position.set(x, .14, z); this.add(f);
    f.add(cilindro(.06, .09, .25, '#2b2a33', 0, .12, 0, .012), cilindro(.035, .045, 2.5, '#2b2a33', 0, 1.35, 0, .012));
    f.add(caja(.3, .06, .3, '#2b2a33', 0, 2.62, 0, .015));
    const vid = new THREE.Mesh(new THREE.CylinderGeometry(.15, .11, .32, 6), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); vid.position.y = 2.82; f.add(vid); conTinta(vid, .012);
    f.add(new THREE.Mesh(new THREE.ConeGeometry(.22, .14, 6), toon('#2b2a33')).translateY(3.04));
    this.luz.lampara(V(x, 2.95, z), '#ffb35c', 6, 7.5);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color: '#ffcf8a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(x, 2.96, z); halo.scale.set(1.3, 1.3, 1); this.add(halo);
    this.anim.push(t => { const n = this.luz.noche; vid.material.color.set(n > .3 ? '#ffe2a0' : '#d8d2c0'); halo.material.opacity = ss((n - .2) / .5) * .8; });
    return f;
  }
  banco(x, z, rot = 0) {
    const b = new THREE.Group(); b.position.set(x, .14, z); b.rotation.y = rot; this.add(b);
    for (const dz of [-.04, .06, .16]) b.add(caja(1.3, .04, .08, '#8a5a34', 0, .36, dz, .01));
    for (const dy of [.5, .62]) b.add(caja(1.3, .08, .03, '#8a5a34', 0, dy, -.12, .01));
    for (const dx of [-.55, .55]) { b.add(caja(.04, .36, .04, FORJA, dx, .18, .12, .008)); b.add(caja(.04, .7, .04, FORJA, dx, .35, -.12, .008)); b.add(caja(.04, .04, .3, FORJA, dx, .33, 0, .008)); }
    if (this.nieve) b.add(caja(1.25, .025, .25, '#f6f8ff', 0, .39, .06, .006, false));
    return b;
  }
  arbol(x, z, { hojas = !this.nieve, alto = 3.2 } = {}) {
    const a = new THREE.Group(); a.position.set(x, .14, z); this.add(a);
    a.add(cilindro(.09, .14, alto * .55, '#6a4a34', 0, alto * .27, 0, .015));
    const R = this.R;
    for (let i = 0; i < 6; i++) { const r = cilindro(.025, .05, alto * .4, '#6a4a34', 0, 0, 0, .01); const an = i / 6 * TAU + R(); r.position.set(Math.cos(an) * .25, alto * .62, Math.sin(an) * .25); r.rotation.set(Math.sin(an) * .7, 0, -Math.cos(an) * .7); a.add(r); }
    if (hojas) for (let i = 0; i < 5; i++) a.add(esfera(.5 + R() * .2, '#4f8a3e', (R() - .5) * .8, alto * .8 + R() * .4, (R() - .5) * .8, .02));
    else if (this.nieve) for (let i = 0; i < 4; i++) a.add(esfera(.12, '#f6f8ff', (R() - .5) * .6, alto * .75 + R() * .3, (R() - .5) * .6, .01));
    a.add(caja(.6, .1, .6, '#5a4a3a', 0, .05, 0, .01));
    return a;
  }
  barril(x, z) { const b = cilindro(.2, .2, .5, '#7a5230', x, .39, z, .015, 14); this.add(b); b.add(cilindro(.205, .205, .04, FORJA, 0, .15, 0, 0), cilindro(.205, .205, .04, FORJA, 0, -.15, 0, 0)); return b; }
  carro(x, z, rot = 0) {
    const c = new THREE.Group(); c.position.set(x, .14, z); c.rotation.y = rot; this.add(c);
    c.add(caja(.9, .35, 1.5, '#8a5a34', 0, .55, 0, .015)); c.add(caja(.95, .05, 1.55, '#6a4224', 0, .38, 0, .01));
    for (const [dx, dz] of [[-.5, -.45], [.5, -.45], [-.5, .45], [.5, .45]]) { const w = cilindro(.3, .3, .06, '#5a3a24', dx, .3, dz, .012, 16); w.rotation.z = Math.PI / 2; c.add(w); }
    c.add(caja(.05, .05, 1.2, '#6a4224', -.25, .45, 1.2, .01), caja(.05, .05, 1.2, '#6a4224', .25, .45, 1.2, .01));
    if (this.nieve) c.add(caja(.85, .05, 1.45, '#f6f8ff', 0, .75, 0, .008));
    return c;
  }
  castanas(x, z, rot = 0) { // puesto de castañas asadas: luz cálida siempre encendida y humo
    const p = new THREE.Group(); p.position.set(x, .14, z); p.rotation.y = rot; this.add(p);
    p.add(caja(.9, .75, .55, '#7a2a2a', 0, .45, 0, .015), caja(1.0, .05, .65, '#5a1a1a', 0, .85, 0, .01));
    p.add(cilindro(.22, .25, .2, '#2b2a33', .2, .97, 0, .01), cilindro(.05, .05, .7, '#2b2a33', -.3, 1.2, 0, .01));
    for (const dx of [-.45, .45]) p.add(caja(.04, 1.0, .04, '#4a2e1c', dx, 1.35, -.25, .008));
    p.add(caja(1.1, .05, .8, '#e9dcc0', 0, 1.86, -.05, .01));
    const pos = V(x, 1.15, z); this.luz.lampara(pos, '#ff8a3a', 3, 3.5, true); this.humos.push(V(x - .3 * Math.cos(rot), 1.6, z + .3 * Math.sin(rot)));
    const brasa = esfera(.12, new THREE.MeshBasicMaterial({ color: '#ff6a2a' }), .2, 1.05, 0, .008); p.add(brasa);
    return p;
  }
  fuente(x, z) {
    const f = new THREE.Group(); f.position.set(x, 0, z); this.add(f);
    f.add(cilindro(1.2, 1.3, .5, '#cfc3ad', 0, .25, 0, .02, 20), cilindro(1.05, 1.05, .04, '#6f9fd8', 0, .46, 0, 0, 20));
    f.add(cilindro(.18, .25, 1.2, '#cfc3ad', 0, .9, 0, .015), cilindro(.5, .3, .2, '#cfc3ad', 0, 1.5, 0, .015, 16), esfera(.18, '#cfc3ad', 0, 1.75, 0, .012));
    return f;
  }
  fondo({ z = 60, ancho = 60, alto = 8 } = {}) { // siluetas lejanas de tejados y torres (parallax)
    const t = textura(1024, 256, (x, w, h) => { const R = rng(11); x.clearRect(0, 0, w, h); x.fillStyle = '#7a6f8a'; let px = 0; while (px < w) { const bw = 30 + R() * 60, bh = 70 + R() * 110; x.fillRect(px, h - bh, bw, bh); x.beginPath(); x.moveTo(px - 4, h - bh); x.lineTo(px + bw / 2, h - bh - 18 - R() * 16); x.lineTo(px + bw + 4, h - bh); x.fill(); if (R() < .12) { x.fillRect(px + bw / 2 - 8, h - bh - 90, 16, 90); x.beginPath(); x.arc(px + bw / 2, h - bh - 90, 14, Math.PI, 0); x.fill(); } px += bw; } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: true })); m.position.set(0, alto / 2 - .5, z); m.rotation.y = Math.PI; this.add(m);
    const m2 = m.clone(); m2.position.z = -z; m2.rotation.y = 0; this.add(m2);
  }
  // ---------- clima y humo ----------
  clima({ tipo = 'nieve', n = 2600, caja: cj = [10, 9, 40], centro = V(0, 0, 0) } = {}) {
    const R = rng(3), pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) base.push([(R() - .5) * cj[0], R() * cj[1], (R() - .5) * cj[2], .35 + R() * .4, R() * 6]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: tipo === 'nieve' ? .06 : .03, map: brillo(), transparent: true, depthWrite: false, color: tipo === 'nieve' ? '#ffffff' : '#bcd0ff' })); this.add(pts);
    const vel = tipo === 'nieve' ? 1 : 9;
    this.anim.push((t, cam) => { const c = cam ? cam.position : centro; for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = c.x + b[0] + (tipo === 'nieve' ? Math.sin(t * 1.2 + b[4]) * .15 : 0); pos[i * 3 + 1] = ((b[1] - b[3] * vel * t) % cj[1] + cj[1]) % cj[1]; pos[i * 3 + 2] = c.z + b[2] + 8; } geo.attributes.position.needsUpdate = true; });
  }
  humo() {
    const tex = textura(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,230,240,.85)'); gr.addColorStop(1, 'rgba(235,230,240,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
    const bs = this.humos.flatMap((p, j) => Array.from({ length: 6 }, (_, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); this.add(s); return { s, p, f: k / 6 + j * .13 }; }));
    this.anim.push(t => bs.forEach(o => { const u = (t * .25 + o.f) % 1; o.s.position.set(o.p.x + u * .9 + Math.sin(u * 6) * .1, o.p.y + u * 1.6, o.p.z); const sc = .25 + u * .9; o.s.scale.set(sc, sc, 1); o.s.material.opacity = .7 * (1 - u); }));
  }
  actualiza(t, cam) {
    const n = this.luz.noche;
    for (const v of this.ventanas) { const on = v.tienda ? Math.max(.35, ss(n * 1.5)) : (v.luz ? ss((n - .1) / .4) : 0); const dia = new THREE.Color('#5d6b8c').lerp(new THREE.Color('#9fb2d0'), 1 - n);
      v.m.color.copy(dia).lerp(new THREE.Color(v.c), on * (1 + Math.sin(t * 2 + v.f) * .03)); }
    for (const f of this.anim) f(t, cam);
  }
}
