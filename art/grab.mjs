// 重畫插圖（平常用不到）。先 npm i --no-save playwright、pip install opencv-python pillow，在專案資料夾執行：
//   node art/grab.mjs raw art/scenes.js [代號,代號]   用 Chrome 畫出每張圖的四層
//   python art/paint.py raw docs/art                  變成水彩加鉛筆線
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '../docs'), [, , dir, src, only] = process.argv;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/x.html') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset=utf8><link rel=stylesheet href="/fonts/GoRound.css"><body style="margin:0;background:#eee;font:12px sans-serif"></body>'); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => (m.type() === 'error' ? !/404/.test(m.text()) && console.log('ERR', m.text().slice(0, 400)) : console.log(m.text())));
await p.goto(`http://localhost:${srv.address().port}/x.html`); const fn = (only ? `window.ONLY = '${only}';\n` : '') + fs.readFileSync(src, 'utf8');
const got = await p.evaluate(`(async () => { ${fn} })()`); fs.mkdirSync(dir, { recursive: true }); for (const [k, v] of Object.entries(got || {})) fs.writeFileSync(path.join(dir, k), Buffer.from(v.split(',')[1], 'base64')); await b.close(); srv.close();
