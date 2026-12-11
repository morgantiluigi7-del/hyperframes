// node shot.mjs out.png [query]
import { chromium } from 'playwright-core'; import { serve } from './serve.mjs';
const { server, port } = await serve(process.cwd());
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('[err]', m.text()); });
await p.goto(`http://127.0.0.1:${port}/${process.argv[4] || "index.html"}?${process.argv[3] || ""}`);
await p.waitForFunction(() => window.READY, null, { timeout: 300000 });
await p.screenshot({ path: process.argv[2] }); await b.close(); server.close();
