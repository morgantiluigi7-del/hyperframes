// node render.mjs <modulo> <salida.png|.mp4> [fps=30] [hilos=3] [query extra]
// .png → un fotograma (t de la query, por defecto 0); .mp4 → todos, repartidos entre varios navegadores en paralelo.
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs'; import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const [mod, out, fpsA = '30', hilosA = '3', extra = ''] = process.argv.slice(2), fps = +fpsA, hilos = +hilosA;
const root = path.dirname(new URL(import.meta.url).pathname), { server, port } = await serve(root);
const lanza = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function pagina(b) { const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('[err]', m.text().slice(0, 400)); });
  await p.goto(`http://127.0.0.1:${port}/pagina.html?m=${mod}&${extra}`); await p.waitForFunction(() => window.READY || document.title.startsWith('ERR'), null, { timeout: 300000 });
  const tt = await p.title(); if (tt.startsWith('ERR')) { console.log(tt); process.exit(1); } return p; }
if (out.endsWith('.png') || out.endsWith('.jpg')) {
  const b = await lanza(), p = await pagina(b); const t = Number(new URLSearchParams(extra).get('t') || 0);
  await p.evaluate(t => window.render(t), t); await p.screenshot({ path: out }); await b.close(); server.close(); process.exit(0);
}
const dir = path.join('/tmp/claude-0/s/030307356193/scratchpad', 'fr_' + path.basename(out, '.mp4')); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const t0 = Date.now(); let dur = 0;
await Promise.all(Array.from({ length: hilos }, async (_, w) => {
  const b = await lanza(), p = await pagina(b); dur = await p.evaluate(() => window.DUR); const n = Math.round(dur * fps);
  for (let i = w; i < n; i += hilos) { await p.evaluate(t => window.render(t), i / fps); await p.screenshot({ path: `${dir}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 }); if (w === 0 && i % 60 === 0) console.log('fotograma', i, '/', n); }
  await b.close();
}));
server.close(); console.log('listo en', ((Date.now() - t0) / 1000).toFixed(0), 's');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/f%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', out]);
fs.rmSync(dir, { recursive: true, force: true });
