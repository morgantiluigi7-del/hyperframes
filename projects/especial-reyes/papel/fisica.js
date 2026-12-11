// Física determinista: todo se calcula desde t = 0 con paso fijo, así cada fotograma sale igual en cada render.
// muelle amortiguado: impulsos [[t, fuerza]] → desplazamiento (rebotes, temblores, bamboleos)
export function muelle(t, impulsos, w = 18, z = 5) {
  let y = 0; for (const [ti, a] of impulsos) if (t > ti) { const d = t - ti; y += a * Math.exp(-z * d) * Math.sin(w * d); } return y;
}
// objeto lanzado con gravedad, rebotes en el suelo (y = 0), rozamiento y giro
export function lanzado(t, o) {
  const { t0, x0 = 0, y0 = 0, vx = 0, vy = 0, g = 1.2, rest = .45, roce = .6, giro = 0, suelo = 0 } = o;
  if (t <= t0) return { x: x0, y: y0, rot: 0, quieto: true };
  let x = x0, y = y0, ux = vx, uy = vy, r = 0, w = giro; const dt = 1 / 480;
  for (let s = t0; s < t; s += dt) {
    uy -= g * dt; x += ux * dt; y += uy * dt; r += w * dt;
    if (y < suelo) { y = suelo; uy = -uy * rest; ux *= roce; w *= roce; if (Math.abs(uy) < .02) uy = 0; }
  }
  return { x, y, rot: r, quieto: false };
}
// generador pseudoaleatorio con semilla (sin Math.random)
export function semilla(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }
