// node video.mjs salida.mp4 [fps]  → fotogramas con window.render(t) y ffmpeg
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs'; import { execFileSync } from 'child_process'; import fs from 'fs';
const fps = Number(process.argv[3] || 30), dir = '/tmp/claude-0/s/030307356193/scratchpad/frames'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const { server, port } = await serve(process.cwd());
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${port}/index.html?${process.argv[3] || ""}`); await p.waitForFunction(() => window.READY, null, { timeout: 300000 });
const dur = await p.evaluate(() => window.DUR), n = Math.round(dur * fps), t0 = Date.now();
for (let i = 0; i < n; i++) { await p.evaluate(t => window.render(t), i / fps); await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
console.log('frames', n, ((Date.now() - t0) / n / 1000).toFixed(2), 's/frame'); await b.close(); server.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/f%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', process.argv[2]]);
