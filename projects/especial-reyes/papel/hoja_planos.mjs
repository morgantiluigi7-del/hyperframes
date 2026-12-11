// node hoja_planos.mjs out_dir "s02:0.3 s09:2.5 ..." → una foto por plano
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs';
const { server, port } = await serve(process.cwd());
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const it of process.argv[3].split(' ')) { const [s, t] = it.split(':');
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log(s, 'ERR', e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html?shot=${s}&t=${t}`);
  try { await p.waitForFunction(() => window.READY, null, { timeout: 120000 }); await p.screenshot({ path: `${process.argv[2]}/${s}.png` }); } catch (e) { console.log(s, 'TIMEOUT'); }
  await p.close(); }
await b.close(); server.close();
