// node hoja.mjs <modulo> <salida.jpg> t1,t2,...  → hoja de contactos con un fotograma por instante (6 por fila)
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs'; import { execFileSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const [mod, out, lista] = process.argv.slice(2); const ts = lista.split(',').map(Number);
const root = path.dirname(new URL(import.meta.url).pathname), { server, port } = await serve(root);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('[err]', m.text().slice(0, 300)); });
await p.goto(`http://127.0.0.1:${port}/pagina.html?m=${mod}`); await p.waitForFunction(() => window.READY || document.title.startsWith('ERR'), null, { timeout: 300000 });
if ((await p.title()).startsWith('ERR')) { console.log(await p.title()); process.exit(1); }
const dir = fs.mkdtempSync('/tmp/hoja_'); let i = 0;
for (const t of ts) { await p.evaluate(t => window.render(t), t); await p.screenshot({ path: `${dir}/h${String(i++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 85 }); }
await b.close(); server.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${dir}/h*.jpg`, '-vf', `scale=270:480,tile=6x${Math.ceil(ts.length / 6)}`, '-frames:v', '1', out]);
fs.rmSync(dir, { recursive: true, force: true }); console.log('hoja', out);
