// Shows the website on this computer and rebuilds it whenever a file in content/ is saved. Run: npm start
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), DIST = path.join(ROOT, 'dist'), PORT = Number(process.env.PORT) || 3000;
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8' };
const headers = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers[0].headers.map(h => [h.key, h.value]));
const run = () => { try { console.log(`${build()} prayers ready. http://localhost:${PORT}`); } catch (e) { console.error(`Not updated. ${e.message}`); } };

run();
let timer;
for (const d of ['content', 'assets']) fs.watch(path.join(ROOT, d), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(run, 200); });

http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { p = '/404'; }
  let f = path.join(DIST, p), status = 200;
  if (f !== DIST && !f.startsWith(DIST + path.sep)) f = '';
  if (f && p.endsWith('/')) f = path.join(f, 'index.html');
  else if (f && fs.existsSync(path.join(f, 'index.html'))) return res.writeHead(308, { Location: p + '/' }).end();
  if (!f || !fs.existsSync(f)) { f = path.join(DIST, '404.html'); status = 404; }
  res.writeHead(status, { ...headers, 'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(fs.readFileSync(f));
}).listen(PORT, '127.0.0.1').on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the preview already open in another window?` : e.message); process.exit(1); });
