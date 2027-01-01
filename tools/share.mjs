// Makes the pictures shown when a link is shared on WhatsApp and elsewhere: assets/share/<god>.jpg and site.jpg, 1200 × 630.
// Needs Google Chrome and a Mac (sips). Run it again after adding a god or changing a god's picture:  node tools/share.mjs
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'share');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'site.json'), 'utf8'));
const fonts = pathToFileURL(path.join(ROOT, 'assets', 'fonts')).href;
const picture = slug => ['webp', 'png', 'jpg', 'jpeg'].map(x => path.join(ROOT, 'content', slug, `icon.${x}`)).find(f => fs.existsSync(f));

const card = ({ hi, en, color, icon }) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Tiro; src: url(${fonts}/tiro-400-devanagari.woff2); }
@font-face { font-family: Tiro; src: url(${fonts}/tiro-400-latin.woff2); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: Mukta; src: url(${fonts}/mukta-600-devanagari.woff2); }
@font-face { font-family: Mukta; src: url(${fonts}/mukta-600-latin.woff2); unicode-range: U+0000-00FF, U+2000-206F; }
html, body { margin: 0; width: 1200px; height: 630px; }
body { background: #fdf8ee; font-family: Mukta, sans-serif; color: #3b2a1a; display: flex; align-items: center; gap: 64px; padding: 0 90px; box-sizing: border-box;
  box-shadow: inset 0 0 0 18px #fdf8ee, inset 0 0 0 21px #d9a441; }
.pic { flex: none; width: 300px; height: 300px; border-radius: 50%; border: 10px solid ${color}; background: ${color} center / cover no-repeat ${icon ? `url(${icon})` : ''};
  display: grid; place-items: center; color: #fff; font: 150px Tiro, serif; }
h1 { font: 104px/1.15 Tiro, serif; color: ${color}; margin: 0; }
.en { font-size: 46px; margin: 4px 0 40px; color: #6b5540; }
.site { font-size: 40px; color: #8a4b12; border-top: 3px solid #e7cf9a; padding-top: 24px; }
.site small { display: block; font-size: 30px; color: #7a6650; margin-top: 6px; }
</style><div class="pic">${icon ? '' : hi[0]}</div><div><h1>${hi}</h1><p class="en">${en}</p>
<p class="site">भक्ति संग्रह · BhaktiSangrah<small>आरती, चालीसा, भजन, मंत्र · हिन्दी और English में</small></p></div>`;

const cards = [
  { name: 'site', hi: 'भक्ति संग्रह', en: 'Aarti, chalisa, bhajan and mantra lyrics', color: '#c2310f', icon: pathToFileURL(path.join(ROOT, 'assets', 'icon-512.png')).href },
  ...site.gods.map(g => ({ name: g.slug, hi: g.hi, en: g.en, color: g.color, icon: picture(g.slug) && pathToFileURL(picture(g.slug)).href })),
];

const port = 9377, dir = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'share-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 50 && !list; i++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d.result); wait.delete(d.id); } };
const cmd = (method, params = {}) => new Promise(r => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });

fs.mkdirSync(OUT, { recursive: true });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
for (const c of cards) {
  const html = path.join(dir, `${c.name}.html`), png = path.join(dir, `${c.name}.png`), jpg = path.join(OUT, `${c.name}.jpg`);
  fs.writeFileSync(html, card(c));
  await cmd('Page.navigate', { url: pathToFileURL(html).href }); await sleep(900);
  fs.writeFileSync(png, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], { stdio: 'ignore' });
  console.log(path.relative(ROOT, jpg), Math.round(fs.statSync(jpg).size / 1024), 'KB');
}
chrome.kill(); await new Promise(r => chrome.once('exit', r));
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
