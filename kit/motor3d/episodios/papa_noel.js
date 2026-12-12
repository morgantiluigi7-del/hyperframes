// Episodio «Papá Noel contra los Reyes Magos» (Short 9:16, 30 fps). Las 15 escenas, sus límites y los subtítulos salen de
// papa_noel_config.json (generado desde los tiempos reales de la voz por projects/papa-noel-reyes/tools/config.py).
// Un solo mundo: la calle de Madrid con la plaza del árbol (diciembre a mediodía, enero al anochecer) y la puerta del cole.
import { THREE, crearLienzo, V, W, H, lerp, seg, ss, clamp, eo, eio, back, toon, caja, cilindro, esfera, conTinta, textura, INK, TAU } from '../nucleo.js';
import { Luz } from '../luz.js';
import { Escenario } from '../escenario.js';
import { Personaje } from '../personaje.js';
import { Camara, MOV } from '../camara.js';
import { POSES, combina } from '../esqueleto.js';

const CFG = await (await fetch('./episodios/papa_noel_config.json')).json();
const fuente = new FontFace('MontserratBlack', 'url(./fuentes/Montserrat-Black.woff2)', { weight: '900' }); await fuente.load(); document.fonts.add(fuente);
const ESC = CFG.escenas, SUBS = CFG.subtitulos, FPS = CFG.fps, DUR = CFG.duracion;
const T = i => ESC[i - 1].start_sec, TE = i => ESC[i - 1].end_sec;              // inicio / fin de la escena i (1-15)
const PAL = SUBS.map(s => ({ text: s.text, start: s.start_sec, end: s.end_sec }));
const palabra = (txt, n = 1) => { let c = 0; for (const p of PAL) if (p.text === txt && ++c === n) return p.start; throw new Error('palabra ' + txt); };
const habla = (a, b) => ({ palabras: PAL.filter(p => p.start >= a - .01 && p.end <= b + .01) });

const { renderer, g, final, pinta } = crearLienzo();
const salida = document.createElement('canvas'); salida.width = W; salida.height = H; salida.style.cssText = 'position:absolute;left:0;top:0';
document.getElementById('w').appendChild(salida); const o = salida.getContext('2d');
const bufA = document.createElement('canvas'); bufA.width = W; bufA.height = H; const a2 = bufA.getContext('2d');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .05, 220); scene.add(cam);
const luz = new Luz(scene, { hora: 13, niebla: [16, 70] });
const esc = new Escenario(scene, luz, { semilla: 1225, nieve: true });
esc.calle({ z0: -45, z1: 45 }).fila(-1, -45, 45, { tiendas: .35 }).fila(1, -45, 45, { tiendas: .35 });
for (const [x, z] of [[-2.75, -26], [2.75, -18], [-2.75, -9], [2.75, -1], [2.75, 15], [-2.75, 18], [2.75, 26]]) esc.farola(x, z);
esc.banco(3.05, 5.5, -Math.PI / 2); esc.arbol(3.3, 11.5); esc.arbol(-3.3, -14); esc.barril(-3.2, 12.4); esc.carro(1.9, 21, -.3); esc.castanas(-3.0, 15.5, Math.PI / 2);
esc.fondo({ z: 50 }); esc.clima({ tipo: 'nieve' }); esc.humo();
const sueloEn = (x, z) => Math.abs(x) > 2.6 ? .14 : 0;

// ---------- carteles legibles (texto en canvas, borde de tinta) ----------
function lienzoCartel(txt, { fondo = '#f4ead2', color = '#1d1b1a', borde = '#1d1b1a', w = 1024, h = 300, tam = 170 } = {}) {
  return textura(w, h, (c, W2, H2) => {
    c.fillStyle = fondo; c.fillRect(0, 0, W2, H2); c.lineWidth = 22; c.strokeStyle = borde; c.strokeRect(11, 11, W2 - 22, H2 - 22);
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; let t = tam; c.font = `900 ${t}px MontserratBlack`;
    while (c.measureText(txt).width > W2 - 90 && t > 40) { t -= 6; c.font = `900 ${t}px MontserratBlack`; }
    c.fillText(txt, W2 / 2, H2 / 2 + t * .05);
  });
}
function cartel(txt, w, h, x, y, z, rotY = 0, est = {}) {
  const tex = lienzoCartel(txt, { w: 1024, h: Math.round(1024 * h / w), ...est });
  const frente = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), lado = toon(est.borde || '#3a2a20');
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), [lado, lado, lado, lado, frente, lado]); m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = true; conTinta(m, .018);
  scene.add(m); m.userData.cambia = t2 => { frente.map = lienzoCartel(t2, { w: 1024, h: Math.round(1024 * h / w), ...est }); frente.needsUpdate = true; }; return m;
}
function poste(x, z, alto) { const p = cilindro(.03, .03, alto, '#4a3a2c', x, alto / 2 + sueloEn(x, z), z, .012, 8); scene.add(p); return p; }
// pancarta que cruza la calle (dos postes) y carteles de suelo
const pancCole = cartel('7 ENERO: COLE', 3.6, .9, 0, 2.35, -31.6, 0, { fondo: '#ffd23f', borde: '#1d1b1a' }); poste(-1.85, -31.6, 2.8); poste(1.85, -31.6, 2.8);
const pancFecha = cartel('25 DIC', 3.2, .85, 0, 2.95, -2, 0, { fondo: '#d7263d', color: '#ffffff', borde: '#5a0f17' }); poste(-1.65, -2, 3.4); poste(1.65, -2, 3.4);
pancFecha.rotation.y = Math.PI; // se lee desde el lado del cole (cámara mirando hacia +z)
const cTeam = cartel('TEAM PAPÁ NOEL', 1.25, .42, 1.9, .95, 7.8, Math.PI + .35, { fondo: '#c8202a', color: '#ffffff', borde: '#5a0f17' }); cTeam.userData.postes = [poste(1.9, 7.8, .78)];
const cSeis = cartel('6 ENERO', .62, .24, -3.45, .58, 2.55, Math.PI / 2 + .25, { fondo: '#f4ead2', color: '#1e6fd9' }); cSeis.userData.postes = [poste(-3.45, 2.55, .48)];
const cCero = cartel('0€ ENERO', .7, .26, -3.0, .62, 3.75, Math.PI / 2 + .5, { fondo: '#1e6fd9', color: '#ffffff', borde: '#0d2f5e' }); cCero.userData.postes = [poste(-3.0, 3.75, .5)];
const cTraidor = cartel('TRAIDOR', .62, .22, 0, -10, 0, 0, { fondo: '#ffffff', color: '#d7263d' }); // va en la mano de Gaspar
const cLejos = c => { c.visible = false; };

// ---------- árbol de Navidad, regalos, zapatos, lupa, muro ----------
const ARBOL = V(0, 0, 10);
{ const gA = new THREE.Group(); gA.position.copy(ARBOL); scene.add(gA);
  gA.add(cilindro(.12, .15, .5, '#5a3a22', 0, .25, 0, .015, 8));
  [[1.35, 1.3, .55], [1.08, 1.15, 1.35], [.8, 1.0, 2.05], [.5, .8, 2.65]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), toon('#2f7d3a')); c.position.y = y; c.castShadow = true; conTinta(c, .025); gA.add(c); });
  const cols = ['#d7263d', '#ffd23f', '#1e6fd9', '#f4ead2'];
  for (let i = 0; i < 26; i++) { const y = .55 + (i / 26) * 2.3, r = lerp(1.15, .25, (y - .55) / 2.3) + .03, a = i * 2.4; gA.add(esfera(.07, cols[i % 4], Math.sin(a) * r, y, Math.cos(a) * r, .01)); }
  const est = new THREE.Mesh(new THREE.OctahedronGeometry(.2), toon('#ffd23f', { emissive: '#ffb300', emissiveIntensity: .6 })); est.position.y = 3.15; conTinta(est, .015); gA.add(est); }
const regalos = [];
function regalo(x, z, w, h, d, col, cinta = '#ffd23f', tag = null) {
  const gR = new THREE.Group(); gR.position.set(x, sueloEn(x, z), z); scene.add(gR);
  const cuerpo = caja(w, h, d, col, 0, h / 2, 0, .015); gR.add(cuerpo);
  gR.add(caja(w + .01, h + .01, .06, cinta, 0, h / 2, 0, 0), caja(.06, h + .01, d + .01, cinta, 0, h / 2, 0, 0));
  const tapa = new THREE.Group(); tapa.position.y = h; gR.add(tapa); tapa.add(caja(w + .04, .07, d + .04, col, 0, .035, 0, .012), caja(.07, .08, d + .05, cinta, 0, .04, 0, 0));
  let etiqueta = null; if (tag) { etiqueta = caja(.16, .1, .015, tag, w / 2 - .05, h * .6, d / 2 + .02, .008); gR.add(etiqueta); }
  const R = { g: gR, tapa, h, etiqueta }; regalos.push(R); return R;
}
const rAbre = regalo(-.55, 7.0, .5, .38, .4, '#d7263d');                           // el que estrena (la tapa salta)
regalo(.55, 8.4, .6, .45, .5, '#1e6fd9', '#ffffff'); regalo(-1.4, 8.6, .4, .3, .4, '#ffd23f', '#d7263d'); regalo(1.2, 9.0, .35, .55, .35, '#7b3fa0');
regalo(-.9, 9.4, .7, .35, .5, '#2fa36b', '#ffffff'); regalo(.2, 9.2, .3, .25, .3, '#f4ead2', '#d7263d'); regalo(-1.75, 7.5, .35, .3, .35, '#7b3fa0', '#ffd23f');
const rTag = regalo(.35, 6.6, .42, .34, .36, '#f4ead2', '#d7263d', '#1e6fd9');        // etiqueta azul del corte de zoom
const cajaGig = regalo(0, -40, 1.0, .85, .8, '#c8202a', '#ffd23f', '#1e6fd9');       // cajas de enero (van en brazos)
const cajaGig2 = regalo(0, -40, .9, .7, .7, '#2fa36b', '#ffffff');
const cajaAzul = regalo(0, -40, .95, .95, .8, '#1e6fd9', '#ffffff', '#1e6fd9');      // el regalo estrella
// zapatos de Reyes en el portal
for (const [i, c] of [['#3a2418', 0], ['#7a1f2b', 1], ['#2a3550', 2]].map((x, k) => [k, x[0]])) {
  for (const s of [-1, 1]) { const zz = 2.65 + i * .3 + s * .06; const z0 = caja(.08, .07, .2, c, -3.1, .14 + .035, zz, .01); z0.rotation.y = Math.PI / 2; scene.add(z0); } }
{ const tela = new THREE.Mesh(new THREE.PlaneGeometry(.35, .3), new THREE.MeshBasicMaterial({ map: textura(128, 128, (c) => { c.strokeStyle = 'rgba(240,240,240,.85)'; c.lineWidth = 2; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(128 * Math.cos(k * .2), 128 * Math.sin(k * .2)); c.stroke(); } for (let r = 20; r < 128; r += 22) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI / 2); c.stroke(); } }), transparent: true, side: THREE.DoubleSide }));
  tela.position.set(-3.32, .45, 2.6); tela.rotation.y = Math.PI / 2; scene.add(tela); } // telaraña: los zapatos llevan días sin usar
const lupa = new THREE.Group(); { const aro = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 8, 24), toon('#c9a227')); conTinta(aro, .006);
  const vid = new THREE.Mesh(new THREE.CircleGeometry(.072, 24), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: .35 }));
  const mango = cilindro(.014, .016, .14, '#5a3a22', 0, -.145, 0, .006, 8); lupa.add(aro, vid, mango); scene.add(lupa); }
const muro = caja(2.4, .95, .3, '#b5653c', 1.85, .475, 1.15, .02); scene.add(muro);
for (let i = 0; i < 6; i++) muro.add(caja(.36, .04, .31, '#8c4a2b', -1.0 + i * .4, .12 + (i % 2) * .25, 0, 0)); // juntas de ladrillo

// ---------- reparto ----------
const NOEL = { sombrero: 'gorro_noel', barba: true, ropa: 'abrigo', colorRopa: '#c8202a', pajarita: null, guantes: '#f4ead2' };
const REY = c => ({ sombrero: 'corona', ropa: 'tunica', colorRopa: c, pajarita: null, guantes: '#f2c230' });
const VEC = (c, s = null) => ({ sombrero: s, ropa: 'abrigo', colorRopa: c, pajarita: null });
const CARGA = { ...POSES.de_pie, manoI: [.0, -.02, .3], manoD: [.0, -.02, .3], formaI: 0, formaD: 0, codos: .2, incl: -.06 };
const LUPA = { ...POSES.agachado, manoD: [-.02, -.12, .36], formaD: 1, cab: [0, -.35, .1] };
const P0 = (t, x, z, yaw, extra = {}) => ({ suelo: sueloEn, camino: [[t, x, z]], yaw0: yaw, ...extra });
const vozDe = (a, b) => ({ palabras: habla(a, b).palabras, desde: a - .05, hasta: b + .1 });
const pj = {};
// tú (El Testigo), una figura por lugar para no cruzar media ciudad entre escenas
pj.tesA = new Personaje(scene, cam, luz, P0(0, 0, -29.5, Math.PI - .15, { semilla: 3,
  poses: [[0, 'encogerse'], [.5, 'triste', .35], [1.2, 'senalar_arriba', .3, 'rebote'], [TE(14), 'de_pie']], mira: [[0, 'camara', .3], [1.15, V(0, 2.35, -31.6), .3]],
  expr: [[0, 'llorar'], [.55, 'triste'], [1.2, 'terror'], [TE(14) + .1, 'decidido']] }));
pj.tesB = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 5, yaw0: Math.PI + .2,
  camino: [[0, -.95, 6.3], [T(6) + .2, -.95, 6.3], [T(6) + 1.1, -1.35, 5.5], [T(9), -1.35, 5.5], [T(9) + .6, -.6, 5.2]],
  giros: [[0, Math.PI + .2, .01], [T(3), Math.PI - .6, .4], [T(5) - .1, Math.PI * .25, .35], [T(6) + 1.1, Math.PI - .35, .4], [T(9) + .6, Math.PI, .4]],
  poses: [[0, 'de_pie'], [T(3) + .3, 'pensar', .35], [palabra('convence') , 'presentar_izq', .35, 'rebote'], [palabra('abrir'), 'agachado', .3],
    [T(5), 'agachado'], [palabra('estrenas'), 'celebrar', .25, 'rebote'], [palabra('regalos') + .2, 'presentar', .3], [T(6), 'cruzar_brazos', .4], [T(6) + 1.2, combina('de_pie', 'manos_cadera'), .4],
    [T(7), 'de_pie', .4], [palabra('buah'), 'celebrar', .2, 'rebote'], [palabra('mejor'), 'brazos_arriba', .3, 'rebote'], [palabra('principio'), 'presentar', .35], [palabra('paraíso'), 'celebrar', .25, 'rebote']],
  saltos: [[palabra('buah') - .05, .42, .55], [palabra('paraíso') - .05, .3, .5]], sombreroSalta: [palabra('buah'), palabra('paraíso')],
  mira: [[0, 'camara', .3], [T(3) + .2, V(.95, 1.25, 6.9), .3], [palabra('abrir'), x => rAbre.g.position.clone().add(V(0, .3, 0)), .3], [T(6), 'camara', .3], [T(7), V(.95, 1.25, 6.9), .3], [T(9), 'camara', .3]],
  expr: [[0, 'duda'], [T(3) + .3, 'pensativo'], [palabra('convence'), 'picaro'], [palabra('abrir'), 'asombro'], [palabra('estrenas'), 'risa'], [palabra('regalos'), 'feliz'], [T(6), 'orgullo'], [palabra('semanas'), 'aliviado'],
    [T(7), 'sonrisa'], [T(8), 'feliz'], [palabra('buah'), 'carcajada'], [palabra('esto'), 'feliz'], [palabra('paraíso'), 'risa']] });
pj.tesC = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 7, yaw0: -2.55,
  camino: [[0, -2.6, 3.7], [T(14) - .1, -2.6, 3.7], [T(14) + .9, -1.15, 3.35]], giros: [[T(12) + .3, Math.PI - .3, .4], [T(14), Math.PI / 2 + .6, .4], [T(15), Math.PI - .4, .4]],
  poses: [[0, LUPA], [T(12) + .25, 'de_pie', .35], [palabra('reyes', 2) - .05, 'asustado', .15, 'golpe'], [T(13), 'encogerse', .3], [T(14), 'cruzar_brazos', .3], [palabra('rojo') , 'encogerse', .15, 'rebote']],
  mira: [[0, V(-3.1, .2, 2.95), .2], [T(12) + .3, x => cajaAzul.g.position.clone().add(V(0, .5, 0)), .3], [T(13) + .3, V(1.85, 1.3, 1.3), .4], [T(15), 'camara', .3]],
  expr: [[0, 'pasmado'], [palabra('lupa'), 'duda'], [T(12) + .2, 'confundido'], [palabra('estrella'), 'asombro'], [palabra('reyes', 2), 'terror'], [T(13) + .4, 'verguenza'], [palabra('gordo'), 'llorar'], [T(15), 'triste']],
  sombreroSalta: [palabra('reyes', 2)] });
pj.noel = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 11, escala: 1.12, yaw0: Math.PI - .35,
  camino: [[0, .95, 6.9], [T(8) + .4, .95, 6.9], [TE(8) + .2, 2.2, 8.8]], giros: [[0, Math.PI - .35, .01], [TE(8) + .25, Math.PI - .35, .3]],
  poses: [[0, 'de_pie'], [T(3), 'presentar_izq', .35, 'rebote'], [palabra('abrir'), 'senalar_izq', .3], [T(4), 'manos_cadera', .3], [T(7), 'presentar', .35], [palabra('sonrisa', 1), 'manos_cadera', .3], [T(8), 'saludar', .3, 'rebote']],
  mira: [[0, V(-.95, 1.0, 6.3), .3], [T(7), 'camara', .3], [T(8) + .5, V(-.95, 1.0, 6.3), .3]],
  expr: [[0, 'sonrisa_rejilla'], [palabra('convence'), 'picaro'], [palabra('abrir'), 'sonrisa_rejilla'], [T(7), 'picaro'], [palabra('sonrisa', 1) - .1, 'sonrisa_rejilla'], [T(8), 'feliz']],
  voz: { palabras: [...habla(T(7), palabra('dice')).palabras, ...habla(T(8), TE(8)).palabras], gan: 1 } }, NOEL);
const reyesX = [1.15, 1.85, 2.55], reyesCol = ['#6a2c91', '#1f6f5c', '#d08a1e'];
['gaspar', 'melchor', 'baltasar'].forEach((n, i) => {
  pj[n] = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 20 + i, yaw0: Math.PI + (i - 1) * .2,
    camino: [[0, reyesX[i], 1.65], [T(15) + .2 + i * .12, reyesX[i], 1.65], [T(15) + .9, reyesX[i] + .4, 2.6], [TE(15), reyesX[i] + .2, 7.5 + i * .5]], giros: [[0, Math.PI + (i - 1) * .2 - .5, .01], [T(15) + .1, .15, .35]],
    poses: [[0, 'agachado'], [palabra('asoman') - .1 + i * .09, 'de_pie', .4, 'rebote'], [palabra('sonrisa', 2), i === 1 ? 'presentar_izq' : 'manos_cadera', .3], [T(14), i === 0 ? { ...POSES.senalar, manoI: [.1, .05, .3], formaI: 1 } : 'senalar_izq', .3, 'rebote'],
      [palabra('rojo'), 'celebrar', .2, 'rebote'], [T(15), 'de_pie', .3]],
    mira: [[0, x => pj.tesC.pose(x).cabeza, .3], [T(15) + .3, null, .3]],
    expr: [[0, 'picaro'], [palabra('sonrisa', 2) - .1, 'sonrisa_rejilla'], [T(14), 'picaro'], [palabra('gordo'), 'carcajada'], [T(15), 'sonrisa_rejilla']] }, i === 1 ? { ...REY(reyesCol[i]), barba: true } : REY(reyesCol[i]));
});
// vecinos de enero con cajas gigantes
pj.vec1 = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 31, camino: [[T(10), .9, 9.5], [TE(10) + 1, .7, 2.0]], poses: [[0, CARGA]], expr: [[0, 'orgullo']] }, VEC('#2a3550', 'boina'));
pj.vec2 = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 32, camino: [[T(10) - .4, -1.1, 12.5], [TE(10) + 1, -1.2, 4.8]], poses: [[0, CARGA]], expr: [[0, 'feliz']] }, VEC('#6b4b2e'));
pj.nino = new Personaje(scene, cam, luz, { suelo: sueloEn, semilla: 33, escala: .82, camino: [[T(12), -.9, 8.2], [TE(12) + .4, -1.5, 5.0]], poses: [[0, CARGA]], expr: [[0, 'risa']], giros: [] }, VEC('#2fa36b'));
const CARGAS = [[pj.vec1, cajaGig], [pj.vec2, cajaGig2], [pj.nino, cajaAzul]];

// ---------- las 15 escenas: quién está, qué hora es y qué hace la cámara ----------
const cab = (p, dy = 0) => x => pj[p].pose(x).cabeza.add(V(0, dy, 0));
const cad = p => x => pj[p].pose(x).cad;
const S = [
  /* 1 */ { hora: 8.6, frio: 0, quien: ['tesA'], cam: [MOV.dolly({ desde: [.6, .55, -24.6], hasta: [.3, .65, -25.6], mira: x => V(0, lerp(1.05, 1.45, ss(seg(x, .9, 1.7))), -30), fov: 44, t0: 0, t1: T(2) })] },
  /* 2 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.grua({ objetivo: V(0, 1.4, 8), de: [0, 6.2, -15.5], a: [.35, .95, -13.2], fov: 44, t0: T(2), t1: TE(2) + .2 })] },
  /* 3 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.orbita({ objetivo: V(0, .8, 6.65), radio: 5.0, alto: .45, ang0: 2.75, ang1: 3.3, fov: 44, t0: T(3), t1: TE(3) })] },
  /* 4 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.dolly({ desde: [-2.55, .4, 2.0], hasta: [-1.3, 1.45, -1.6], mira: x => V(-3.1, .22, 2.95).lerp(V(-.4, 1.0, 7.5), ss(seg(x, T(4) + .7, TE(4)))), fov: 40, t0: T(4), t1: TE(4) })], zoomFinal: ARBOL.clone().add(V(0, 1.4, 0)) },
  /* 5 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.dolly({ desde: [-.2, 1.2, 9.2], hasta: [-.9, 1.05, 8.6], mira: x => pj.tesB.pose(x).cad.add(V(.15, .1, 0)), fov: 44, t0: T(5), t1: TE(5), ease: 'sale' })] },
  /* 6 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.dolly({ desde: [-2.6, .8, 2.6], hasta: [.3, .85, 2.4], mira: x => pj.tesB.pose(x).cad.add(V(0, .2, 0)), fov: 42, t0: T(6), t1: TE(6) })] },
  /* 7 */ { hora: 12.8, quien: ['noel', 'tesB'], cam: [MOV.empuje({ objetivo: cab('noel', -.05), dir: [-.25, .05, -1], de: 2.3, a: 1.45, fov: 36, fov2: 32, t0: T(7), t1: TE(7) })] },
  /* 8 */ { hora: 12.8, quien: ['noel', 'tesB'], cam: [MOV.dolly({ desde: [.3, 1.0, 3.9], hasta: [.6, 1.2, 3.2], mira: x => pj.noel.pose(x).cad.add(V(0, .3, 0)), fov: 42, t0: T(8), t1: TE(8) })] },
  /* 9 */ { hora: 12.8, quien: ['tesB', 'noel'], cam: [MOV.orbita({ objetivo: x => pj.tesB.pose(x).cad.add(V(0, .15, 0)), radio: 2.5, alto: .05, ang0: 2.55, ang1: 3.55, fov: 42, t0: T(9), t1: TE(9) - .35 })], zoomFinal: () => rTag.etiqueta.getWorldPosition(V()) },
  /* 10 */ { hora: 18.7, frio: 1, quien: ['vec1', 'vec2'], cam: [x => { const k = eio(seg(x, T(10), TE(10))), c = pj.vec1.pose(x).cad; return { pos: V(.35, .85, 2.2).lerp(V(.1, 2.3, .4), k), mira: c.clone().add(V(0, .25, 0)).lerp(V(0, 1.1, 7), ss(seg(x, T(10) + 1.2, TE(10)))), fov: 46 }; }], zoomInicial: () => cajaGig.etiqueta.getWorldPosition(V()) },
  /* 11 */ { hora: 18.7, frio: 1, quien: ['tesC'], cam: [MOV.dolly({ desde: [-1.7, .9, 1.7], hasta: [-2.45, .5, 2.35], mira: x => V(-3.0, .3, 3.05).lerp(V(-3.05, .25, 2.95), seg(x, T(11), TE(11))), fov: 40, t0: T(11), t1: T(11) + .6, ease: 'golpe' })] },
  /* 12 */ { hora: 18.7, frio: 1, quien: ['tesC', 'nino'], cam: [MOV.dolly({ desde: [-1.8, 1.25, -1.0], hasta: [-2.0, 1.1, .2], mira: x => pj.tesC.pose(x).cabeza.lerp(pj.nino.pose(x).cad.add(V(0, .3, 0)), .4), fov: 50, t0: T(12), t1: TE(12) })], impactos: [[palabra('reyes', 2), 1]] },
  /* 13 */ { hora: 18.7, frio: 1, quien: ['gaspar', 'melchor', 'baltasar', 'tesC'], cam: [MOV.dolly({ desde: [.5, .45, -1.9], hasta: [1.55, 1.15, -.15], mira: x => V(1.85, lerp(.55, 1.35, ss(seg(x, T(13), palabra('cabeza')))), 1.4), fov: 40, t0: T(13), t1: TE(13) })] },
  /* 14 */ { hora: 18.7, frio: 1, quien: ['gaspar', 'melchor', 'baltasar', 'tesC'], cam: [MOV.dolly({ desde: [-2.2, 1.3, 5.6], hasta: [-1.75, 1.15, 4.9], mira: V(1.0, 1.0, 1.6), fov: 48, t0: T(14), t1: TE(14) })], impactos: [[palabra('rojo'), .7]] },
  /* 15 */ { hora: 18.9, frio: 1, quien: ['gaspar', 'melchor', 'baltasar', 'tesC'], cam: [MOV.dolly({ desde: [.2, 1.1, -.6], hasta: [.6, 2.1, -4.2], mira: x => V(1.9, 1.0, lerp(2.0, 5.5, seg(x, T(15), TE(15)))), fov: 44, t0: T(15), t1: TE(15) })] },
];
S.forEach((s, i) => { s.camara = new Camara(cam, s.cam.map((m, k) => ({ desde: T(i + 1), mov: m, mano: .18 })), { impactos: s.impactos || [] }); });
const fechaDe = i => i <= 9 ? '25 DIC' : '6 ENERO'; let fechaAct = '';

// ---------- pintar una escena en el instante t ----------
const quitar = p => { p.lam.visible = false; p.huesos.forEach(h => h.visible = false); p.cabS.visible = p.somS.visible = false; };
const poner = p => { p.huesos.forEach(h => h.visible = true); p.cabS.visible = p.somS.visible = true; };
function sombraHabla(p, t) { // estirar y encoger (0,97-1,03) con la voz o la respiración, sin despegar los pies
  const v = p.a.voz; let k = Math.sin(t * TAU * 1.4 + p.semilla) * .012;
  if (v) for (const w of v.palabras) if (t > w.start - .03 && t < w.end + .03) { k = Math.sin((t - w.start) * TAU * 6) * .03; break; }
  if (p.esq.velocidad(t) > .3) k = Math.sin(p.esq.fase(t) * TAU) * .025;
  const sy = 1 + clamp(k, -.03, .03); p.lam.scale.y *= sy; const up = V(0, 1, 0).applyQuaternion(p.lam.quaternion); p.lam.position.addScaledVector(up, (sy - 1) * p.lam.scale.y / sy * -.5 + (sy - 1) * p.lam.scale.y * .0);
}
function escena(i, t) {
  const s = S[i - 1];
  luz.set(s.hora, t); s.camara.aplica(t);
  const f = fechaDe(i); if (f !== fechaAct) { pancFecha.userData.cambia(f); fechaAct = f; }
  const vis = (c, v) => { c.visible = v; for (const q of c.userData.postes || []) q.visible = v; };
  vis(cTraidor, i === 14 || i === 15); vis(cSeis, i === 4 || i >= 11); vis(cCero, i >= 11 && i <= 14); vis(cTeam, i <= 9);
  rTag.g.visible = rAbre.g.visible = i <= 9; cajaGig.g.visible = cajaGig2.g.visible = i === 10; cajaAzul.g.visible = i === 12 || i === 10; lupa.visible = i === 11 || i === 12 && t < T(12) + .25;
  // la tapa del regalo salta al «estrenas» y cae a un lado
  { const u = seg(t, palabra('estrenas'), palabra('estrenas') + .6); rAbre.tapa.position.set(-u * .35, rAbre.h + Math.sin(u * Math.PI) * .45 - u * (rAbre.h - .04), u * .1); rAbre.tapa.rotation.z = u * 1.6; }
  for (const n in pj) { const p = pj[n]; if (s.quien.includes(n)) poner(p); else quitar(p); }
  const foco = pj[s.quien[0]].pose(t); luz.enfoca(foco.cad, cam); esc.actualiza(t, cam);
  for (const n of s.quien) { pj[n].actualiza(t); sombraHabla(pj[n], t); }
  for (const [p, c] of CARGAS) { const st = p.pose(t), m = st.brazos[0].mano.clone().add(st.brazos[1].mano).multiplyScalar(.5); c.g.scale.setScalar(.5); c.g.position.copy(m).add(V(0, -c.h * .3, 0)); c.g.rotation.y = p.esq.yawEn(t); }
  if (lupa.visible) { const st = pj.tesC.pose(t), m = st.brazos[1].mano; lupa.position.copy(m).add(V(0, .12, 0)); lupa.lookAt(cam.position); }
  if (cTraidor.visible) { const st = pj.gaspar.pose(t), m = st.brazos[0].mano; cTraidor.position.copy(m).add(V(0, .16, 0)); cTraidor.rotation.set(0, Math.atan2(cam.position.x - m.x, cam.position.z - m.z), 0); }
  renderer.render(scene, cam);
}
const escenaEn = t => { let i = 0; while (i + 1 < ESC.length && ESC[i + 1].start_sec <= t) i++; return i + 1; };
const pantalla = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
const resolver = v => typeof v === 'function' ? v() : v;
function dibujaEscena(i, t, destino) { // pinta la escena i en el lienzo destino (con desenfoque si la cámara barre)
  pinta(x => escena(i, x), t, 1); destino.drawImage(final, 0, 0);
}
// rayos de sol diagonales (35°, #FFE885 al 22 %) en las escenas cálidas
function rayos(ctx, t, k) {
  if (k <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(W / 2, H / 2); ctx.rotate(-35 * Math.PI / 180);
  for (let i = -4; i <= 4; i++) { const x = i * 260 + Math.sin(t * .4 + i) * 40, w = 90 + 50 * Math.sin(i * 1.7) ** 2; const gr = ctx.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, 'rgba(255,232,133,0)'); gr.addColorStop(.5, `rgba(255,232,133,${.22 * k})`); gr.addColorStop(1, 'rgba(255,232,133,0)'); ctx.fillStyle = gr; ctx.fillRect(x - w, -H * 1.2, 2 * w, H * 2.4); }
  ctx.restore();
}
// subtítulo de una palabra: X 50 %, Y 72 % (1382 px), Montserrat Black 76 px, relleno blanco, borde negro de 8 px, salto 1,15 → 1,0 en 3 fotogramas
function subtitulo(ctx, t) {
  let w = null; for (let k = 0; k < PAL.length; k++) { const n = PAL[k + 1]; if (t >= PAL[k].start - .02 && t < (n ? Math.min(n.start - .02, PAL[k].end + .35) : PAL[k].end + .2)) { w = PAL[k]; break; } }
  if (!w) return; const u = clamp((t - w.start) / (3 / FPS)), sc = lerp(1.15, 1.0, u);
  ctx.save(); ctx.translate(W / 2, 1382); ctx.scale(sc, sc); ctx.font = '900 76px MontserratBlack'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 16; ctx.strokeStyle = '#000000'; ctx.strokeText(w.text, 0, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(w.text, 0, 0); ctx.restore();
}
function zoom2D(ctx, src, cx, cy, k) { ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); ctx.drawImage(src, 0, 0); ctx.restore(); }

function fotograma(t) {
  const i = escenaEn(t), s = S[i - 1], e = ESC[i - 1], tr = e.transicion_entrada, f = 1 / FPS;
  o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.filter = 'none';
  const sig = ESC[i], trSig = sig?.transicion_entrada;
  // salida hacia un PUSH_THROUGH o un MATCH_CUT_ZOOM: la escena actual se acerca en 2D al punto de paso
  const ventanaSal = trSig === 'PUSH_THROUGH' ? 10 * f : trSig === 'MATCH_CUT_ZOOM' ? 12 * f : 0;
  if (ventanaSal && t > sig.start_sec - ventanaSal && s.zoomFinal) {
    dibujaEscena(i, t, a2); const [cx, cy] = pantalla(resolver(s.zoomFinal)), u = seg(t, sig.start_sec - ventanaSal, sig.start_sec);
    o.clearRect(0, 0, W, H); o.filter = `blur(${(u * 6).toFixed(1)}px)`; zoom2D(o, bufA, cx, cy, 1 + ei3(u) * (trSig === 'MATCH_CUT_ZOOM' ? 7 : 2.6)); o.filter = 'none';
    if (trSig === 'MATCH_CUT_ZOOM') { o.globalAlpha = ss(seg(u, .55, 1)); o.fillStyle = '#1E6FD9'; o.fillRect(0, 0, W, H); o.globalAlpha = 1; }
  } else {
    dibujaEscena(i, t, a2); o.drawImage(bufA, 0, 0);
    const d = t - e.start_sec;
    if (tr === 'CROSS_DISSOLVE' && d < 9 * f && i > 1) { // 9 fotogramas: la anterior se funde sobre la nueva
      const k = 1 - d / (9 * f); dibujaEscena(i - 1, t, a2); o.globalAlpha = k; o.drawImage(bufA, 0, 0); o.globalAlpha = 1;
    } else if (tr === 'IRIS_WIPE' && d < 8 * f && i > 1) { // círculo que se abre en 8 fotogramas: la nueva escena dentro
      const r = eo(d / (8 * f)) * Math.hypot(W, H) * .55; dibujaEscena(i - 1, t, a2); o.drawImage(bufA, 0, 0); dibujaEscena(i, t, a2);
      o.save(); o.beginPath(); o.arc(W / 2, H * .45, r, 0, TAU); o.clip(); o.drawImage(bufA, 0, 0); o.restore();
      o.beginPath(); o.arc(W / 2, H * .45, r, 0, TAU); o.lineWidth = 14; o.strokeStyle = INK; o.stroke();
    } else if (tr === 'PUSH_THROUGH' && d < 8 * f) { // llega desde dentro del árbol: se abre desde más cerca y desenfocado
      const u = d / (8 * f); o.clearRect(0, 0, W, H); o.filter = `blur(${((1 - u) * 6).toFixed(1)}px)`; zoom2D(o, bufA, W / 2, H / 2, 1 + (1 - eo(u)) * 1.4); o.filter = 'none';
    } else if (tr === 'MATCH_CUT_ZOOM' && d < 12 * f && s.zoomInicial) { // sale del azul de la etiqueta y se aleja
      const u = d / (12 * f), [cx, cy] = pantalla(resolver(s.zoomInicial)); o.clearRect(0, 0, W, H); zoom2D(o, bufA, cx, cy, 1 + (1 - eo(u)) * 5);
      o.globalAlpha = 1 - ss(seg(u, 0, .45)); o.fillStyle = '#1E6FD9'; o.fillRect(0, 0, W, H); o.globalAlpha = 1;
    }
  }
  rayos(o, t, s.frio ? 0 : 1);
  if (s.frio) { o.save(); o.globalCompositeOperation = 'multiply'; o.fillStyle = 'rgba(150,170,230,.18)'; o.fillRect(0, 0, W, H); o.restore(); }
  subtitulo(o, t);
}
function ei3(k) { k = clamp(k); return k * k * k; }
window.DUR = Math.round(DUR * FPS) / FPS;
window.render = t => fotograma(t);
window.render(+(new URLSearchParams(location.search).get('t') || 0)); window.READY = true;
