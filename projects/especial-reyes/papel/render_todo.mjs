// node render_todo.mjs [workers] [planos…] → clips/<plano>.mp4, varios navegadores a la vez
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs'; import { execFileSync } from 'child_process'; import fs from 'fs';
const fps = 30, W = Number(process.argv[2] || 3), base = '/tmp/claude-0/s/030307356193/scratchpad/frames_reyes';
const cola = process.argv.length > 3 ? process.argv.slice(3) : ['s09', 's11', 's15', 's10', 's17', 's12', 's18', 's06', 's16', 's04', 's07', 's02', 's05', 's08', 's13'];
const { server, port } = await serve(process.cwd()); fs.mkdirSync('clips', { recursive: true });
async function trabajador(k) {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  while (cola.length) { const id = cola.shift(), dir = `${base}/${id}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log(id, 'ERR', e.message));
    await p.goto(`http://127.0.0.1:${port}/index.html?shot=${id}`); await p.waitForFunction(() => window.READY, null, { timeout: 300000 });
    const n = Math.round(await p.evaluate(() => window.DUR) * fps), t0 = Date.now();
    for (let i = 0; i < n; i++) { await p.evaluate(t => window.render(t), i / fps); await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
    await p.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/f%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', `clips/${id}.mp4`]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(new Date().toISOString().slice(11, 19), 'w' + k, id, n, 'fotogramas', ((Date.now() - t0) / n / 1000).toFixed(2), 's/fot'); }
  await b.close(); }
await Promise.all(Array.from({ length: W }, (_, k) => trabajador(k))); server.close(); console.log('LISTO');
