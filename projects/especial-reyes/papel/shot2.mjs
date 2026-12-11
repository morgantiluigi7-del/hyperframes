import { chromium } from 'playwright-core'; import { serve } from './serve.mjs';
const { server, port } = await serve(process.cwd());
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 1150 } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${port}/${process.argv[3]}`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
await p.screenshot({ path: process.argv[2] }); await b.close(); server.close();
