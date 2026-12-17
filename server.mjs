import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, ROOT, DATA, UPLOADS, setting, transaction, hasPassword, checkPassword, session, SESSION_DAYS } from './db.mjs';
import * as v from './views.mjs';
import { transliterate } from './assets/translit.js';

const PORT = Number(process.env.PORT) || 4321;
const HOST = process.env.HOST || '127.0.0.1';
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
const MB = 1024 * 1024;
const MAX_UPLOAD = 80 * MB;
const RESERVED = new Set(['admin', 'login', 'logout', 'add', 'edit', 'delete', 'manage', 'api', 'assets', 'media', 'library', 'saved', 'puja', 'settings', 'favourites', 'offline', 'search']);
const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const FILE_NAME = /^[0-9a-f]{16}\.(mp3|pdf|jpg|png|webp)$/;

const SELECT = `SELECT i.*, g.slug god_slug, g.hi god_hi, g.en god_en, g.color, t.hi type_hi, t.en type_en
  FROM items i JOIN cats g ON g.id = i.god_id JOIN cats t ON t.id = i.type_id`;
const live = () => db.prepare(`${SELECT} WHERE i.published = 1 ORDER BY i.title_en COLLATE NOCASE`).all();
const isPrivate = () => setting('private') !== '0';
const attachments = id => db.prepare('SELECT * FROM attachments WHERE item_id = ? ORDER BY id').all(id);
// Puja sequences, with their prayers looked up in order
const collections = items => {
  const by = new Map(items.map(i => [i.id, i]));
  return db.prepare('SELECT * FROM collections ORDER BY daily DESC, id').all().map(c => ({ ...c, list: JSON.parse(c.items).map(id => by.get(id)).filter(Boolean) }));
};
const cats = kind => db.prepare('SELECT c.*, (SELECT COUNT(*) FROM items WHERE god_id = c.id OR type_id = c.id) n FROM cats c WHERE kind = ? ORDER BY pos, id').all(kind);

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

const send = (res, status, body, type = 'text/html; charset=utf-8', extra = {}) =>
  res.writeHead(status, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-cache', ...extra }).end(body);
const redirect = (res, to, extra = {}) => res.writeHead(303, { Location: to, ...extra }).end();

function sendFile(req, res, file, cache) {
  let size;
  try { const st = fs.statSync(file); if (!st.isFile()) return false; size = st.size; } catch { return false; }
  const head = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': cache };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let start = 0, end = size - 1, status = 200;
  if (r && (r[1] || r[2])) { // phones need range requests to play and seek audio
    if (r[1]) { start = +r[1]; if (r[2]) end = Math.min(+r[2], end); } else start = Math.max(0, size - +r[2]);
    if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return true; }
    status = 206; head['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  res.writeHead(status, { ...head, 'Content-Length': end - start + 1 });
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
  return true;
}

async function readForm(req, limit) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new HttpError(413, 'That is too large. MP3 files can be up to 40 MB, and all files together up to 80 MB.');
    chunks.push(c);
  }
  try { return await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': req.headers['content-type'] || '' } }).formData(); }
  catch { throw new HttpError(400, 'The form could not be read. Please try again.'); }
}

const slugify = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const uniqueSlug = (base, taken) => { let s = base, n = 2; while (taken(s)) s = `${base}-${n++}`; return s; };
const removeFile = name => { if (FILE_NAME.test(name)) fs.rmSync(path.join(UPLOADS, name), { force: true }); };
const storeFile = (buf, ext) => { const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`; fs.writeFileSync(path.join(UPLOADS, name), buf); return name; };
const isMp3 = b => b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2);
const docType = b => { // decided by the file's contents, not its name
  const h = b.subarray(0, 12).toString('latin1');
  return h.startsWith('%PDF-') ? 'pdf' : h.startsWith('\xff\xd8\xff') ? 'jpg' : h.startsWith('\x89PNG') ? 'png' : h.startsWith('RIFF') && h.slice(8) === 'WEBP' ? 'webp' : '';
};
const uploads = (form, key) => Promise.all(form.getAll(key).filter(f => typeof f !== 'string' && f.size).map(async f => ({ name: f.name.slice(0, 150) || 'File', size: f.size, buf: Buffer.from(await f.arrayBuffer()) })));

function itemFrom(form, old) {
  const s = k => String(form.get(k) ?? '').replace(/\r\n?/g, '\n').trim();
  const i = { ...old, god_id: Number(s('god_id')), type_id: Number(s('type_id')), published: form.get('published') ? 1 : 0 };
  for (const k of ['title_hi', 'title_en', 'author', 'lyrics_hi', 'lyrics_en', 'meaning', 'tags', 'youtube', 'credit']) i[k] = s(k);
  i.language = v.LANGUAGES.includes(s('language')) ? s('language') : 'Hindi';
  i.title_en ||= transliterate(i.title_hi).replace(/(^|\s)[a-z]/g, c => c.toUpperCase());
  return i;
}

const COLS = ['slug', 'god_id', 'type_id', 'title_hi', 'title_en', 'author', 'lyrics_hi', 'lyrics_en', 'meaning', 'language', 'tags', 'youtube', 'audio', 'credit', 'published'];
async function saveItem(form, old) {
  const i = itemFrom(form, old);
  const fail = error => ({ i, error });
  if (!i.title_hi) return fail('Please fill in the title.');
  if (!cats('god').some(c => c.id === i.god_id) || !cats('type').some(c => c.id === i.type_id)) return fail('Please choose a god and a category.');
  if (i.published && !i.lyrics_hi && !i.lyrics_en) return fail('Please add lyrics, or untick "Show in the library" to keep this as a draft.');
  if (i.youtube && !v.youtubeId(i.youtube)) return fail('That YouTube link was not recognised. Copy the link of a single video.');
  const base = old.slug || slugify(i.title_en);
  if (!base) return fail('Please add a title in English letters.');
  const [mp3] = await uploads(form, 'mp3'), docs = await uploads(form, 'files');
  if (mp3 && (mp3.size > 40 * MB || !isMp3(mp3.buf))) return fail('The audio must be an MP3 file of up to 40 MB.');
  if (docs.some(d => d.size > 10 * MB || !docType(d.buf))) return fail('Pictures and PDFs must be PDF, JPG, PNG or WebP files of up to 10 MB each.');

  // Everything is valid: store the files, then the record, then clear replaced files
  const made = [];
  const store = (buf, ext) => { const n = storeFile(buf, ext); made.push(n); return n; };
  const gone = [];
  try {
    i.audio = mp3 ? store(mp3.buf, 'mp3') : form.get('remove_audio') ? '' : (old.audio || '');
    const files = docs.map(d => [store(d.buf, docType(d.buf)), d.name]);
    transaction(() => {
      i.slug = uniqueSlug(base, x => db.prepare('SELECT 1 FROM items WHERE god_id = ? AND slug = ? AND id <> ?').get(i.god_id, x, old.id || 0));
      const vals = COLS.map(c => i[c]);
      if (old.id) db.prepare(`UPDATE items SET ${COLS.map(c => c + '=?').join(', ')}, updated=strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id=?`).run(...vals, old.id);
      else i.id = Number(db.prepare(`INSERT INTO items (${COLS}) VALUES (${COLS.map(() => '?')})`).run(...vals).lastInsertRowid);
      for (const f of old.id ? attachments(old.id) : []) if (form.getAll('remove_file').includes(String(f.id))) {
        db.prepare('DELETE FROM attachments WHERE id = ?').run(f.id); gone.push(f.file);
      }
      for (const f of files) db.prepare('INSERT INTO attachments (item_id, file, name) VALUES (?,?,?)').run(i.id, ...f);
    });
  } catch (e) { made.forEach(removeFile); throw e; }
  if (old.audio && old.audio !== i.audio) gone.push(old.audio);
  gone.forEach(removeFile);
  return { i };
}

function savePuja(form, old) {
  const ids = form.getAll('item').map(Number).filter(Number.isInteger);
  const col = { ...old, name: String(form.get('name') ?? '').trim().slice(0, 100), daily: form.get('daily') ? 1 : 0, items: JSON.stringify(ids) };
  if (!col.name) return { col, error: 'Please give the sequence a name.' };
  transaction(() => {
    if (col.daily) db.exec('UPDATE collections SET daily = 0');
    if (old.id) db.prepare('UPDATE collections SET name=?, daily=?, items=? WHERE id=?').run(col.name, col.daily, col.items, old.id);
    else db.prepare('INSERT INTO collections (name, daily, items) VALUES (?,?,?)').run(col.name, col.daily, col.items);
  });
  return { col };
}

// Backup and restore (text only: uploaded files stay in data/uploads)
const TABLES = {
  cats: ['id', 'kind', 'slug', 'hi', 'en', 'color', 'pos'],
  items: ['id', ...COLS, 'updated'],
  attachments: ['id', 'item_id', 'file', 'name'],
  collections: ['id', 'name', 'daily', 'items'],
};
const backup = () => JSON.stringify({ app: 'bhakti-sangrah', version: 2, date: new Date().toISOString(), state: JSON.parse(setting('state') || '{}'),
  ...Object.fromEntries(Object.entries(TABLES).map(([t, c]) => [t, db.prepare(`SELECT ${c} FROM ${t}`).all()])) }, null, 1);
function restore(text) {
  const bad = why => new HttpError(422, `This backup could not be restored. ${why} Nothing was changed.`);
  let d; try { d = JSON.parse(text); } catch { throw bad('It is not a backup file.'); }
  if (d?.app !== 'bhakti-sangrah' || d.version !== 2 || Object.keys(TABLES).some(t => !Array.isArray(d[t]))) throw bad('It is not a backup from this website.');
  for (const [t, cols] of Object.entries(TABLES)) for (const row of d[t])
    if (!row || cols.some(c => !['string', 'number'].includes(typeof row[c]))) throw bad('Some information in it is missing.');
  const okSlug = x => /^[a-z0-9-]{1,90}$/.test(x.slug), okFile = f => FILE_NAME.test(f) && fs.existsSync(path.join(UPLOADS, f));
  if (d.cats.some(c => !okSlug(c) || RESERVED.has(c.slug) || !/^#[0-9a-f]{6}$/i.test(c.color)) || d.items.some(i => !okSlug(i))) throw bad('Some addresses or colours in it are not valid.');
  for (const c of d.collections) { let l; try { l = JSON.parse(c.items); } catch {} if (!Array.isArray(l)) throw bad('A puja sequence in it is damaged.'); }
  let missing = 0;
  for (const i of d.items) if (i.audio && !okFile(i.audio)) { i.audio = ''; missing++; }
  d.attachments = d.attachments.filter(a => okFile(a.file) || !++missing);
  const dir = path.join(DATA, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `before-restore-${Date.now()}.json`), backup());
  try {
    transaction(() => {
      for (const t of ['attachments', 'collections', 'items', 'cats']) db.exec(`DELETE FROM ${t}`);
      for (const [t, cols] of Object.entries(TABLES)) {
        const q = db.prepare(`INSERT INTO ${t} (${cols}) VALUES (${cols.map(() => '?')})`);
        for (const row of d[t]) q.run(...cols.map(c => row[c]));
      }
      setting('state', JSON.stringify(mergeState({}, d.state)));
    });
  } catch { throw bad('Its contents do not fit together.'); }
  return missing;
}

// Favourites, reading positions and settings, shared between the owner's devices. Newest entry wins.
function mergeState(a, b) {
  const out = {}, latest = Date.now() + 6e4;
  for (const g of ['favs', 'recents', 'prefs']) {
    const m = new Map(Object.entries(a?.[g] || {}));
    for (const [k, e] of Object.entries(b?.[g] || {})) {
      if (!/^[\w-]{1,20}$/.test(k) || !Number.isFinite(e?.t) || !(Number.isFinite(e.v) || (typeof e.v === 'string' && e.v.length < 20))) continue;
      const t = Math.min(e.t, latest);
      if (!m.has(k) || t > m.get(k).t) m.set(k, { v: e.v, t });
    }
    out[g] = Object.fromEntries([...m].sort((x, y) => y[1].t - x[1].t).slice(0, g === 'recents' ? 100 : 2000));
  }
  return out;
}

function saveCat(form) {
  const s = k => String(form.get(k) ?? '').trim();
  const kind = s('kind') === 'type' ? 'type' : 'god', id = Number(s('id'));
  if (form.get('delete')) {
    if (db.prepare('SELECT 1 FROM items WHERE god_id = ? OR type_id = ?').get(id, id)) return 'Move or delete its items first.';
    db.prepare('DELETE FROM cats WHERE id = ?').run(id);
    return;
  }
  const hi = s('hi'), en = s('en'), pos = Math.trunc(Number(s('pos'))) || 0;
  const color = /^#[0-9a-f]{6}$/i.test(s('color')) ? s('color') : '#7a1710';
  if (!hi || !en) return 'Please fill in both names.';
  if (id) { db.prepare('UPDATE cats SET hi=?, en=?, color=?, pos=? WHERE id=?').run(hi, en, color, pos, id); return; }
  const base = slugify(en.replace(/\s+(ji|mata)$/i, ''));
  if (!base) return 'The English name needs English letters or numbers.';
  const slug = uniqueSlug(base, x => RESERVED.has(x) || db.prepare('SELECT 1 FROM cats WHERE slug = ?').get(x));
  db.prepare('INSERT INTO cats (kind, slug, hi, en, color, pos) VALUES (?,?,?,?,?,?)').run(kind, slug, hi, en, color, pos);
}

// Wrong-password limit: 8 tries per address in 15 minutes
const tries = new Map();
const clientIp = req => (process.env.TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
function tooMany(ip) {
  const t = tries.get(ip);
  if (t && t.until < Date.now()) { tries.delete(ip); return false; }
  return !!t && t.n >= 8;
}

const tokenOf = req => /(?:^|;\s*)bs_sid=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
function sameSite(req) {
  if (!req.headers.origin) return;
  let host; try { host = new URL(req.headers.origin).host; } catch {}
  if (host !== req.headers.host) throw new HttpError(403, 'This request came from another website.');
}

async function admin(req, res, p, url, user) {
  const post = req.method === 'POST';
  const cookie = (val, age) => ({ 'Set-Cookie': `bs_sid=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });
  const nav = p.startsWith('/manage/puja') ? '/manage/puja' : ['/manage/categories', '/manage/site'].includes(p) ? p : p === '/add' ? 'add' : '/manage';
  const show = (title, body, status = 200, state = 'in') => send(res, status, v.page({ title: `${title} | ${v.SITE.en}`, body, admin: state, user, nav }), undefined, { 'Cache-Control': 'no-store' });
  const loginPage = (status, error) => show('Login', v.login({ ready: hasPassword(), error, isPrivate: isPrivate() }), status, 'out');
  const note = !post && url.searchParams.has('saved') ? 'Saved.' : '';
  if (post) sameSite(req);

  if (p === '/login') {
    if (!post) return user ? redirect(res, '/') : loginPage(200);
    const ip = clientIp(req);
    if (tooMany(ip)) return loginPage(429, 'Too many wrong tries. Please wait 15 minutes.');
    const t = tries.get(ip) || { n: 0, until: Date.now() + 9e5 };
    t.n++; tries.set(ip, t); // counted before checking, so parallel guesses cannot slip through
    const form = await readForm(req, 1e4);
    if (!await checkPassword(String(form.get('password') ?? ''))) return loginPage(401, 'Wrong password.');
    tries.delete(ip);
    const next = url.searchParams.get('next') || '/';
    return redirect(res, /^\/(?![\/\\])[\w\/?=.-]*$/.test(next) ? next : '/', cookie(session.create(), SESSION_DAYS * 86400));
  }
  if (!user) return redirect(res, `/login?next=${encodeURIComponent(post ? '/manage' : p)}`);

  if (p === '/logout' && post) { session.remove(tokenOf(req)); return redirect(res, '/login', cookie('', 0)); }
  if (p === '/manage') {
    const items = db.prepare(`${SELECT} ORDER BY i.title_en COLLATE NOCASE`).all();
    return show('Prayers', v.adminList({ items, note: url.searchParams.has('deleted') ? 'Deleted.' : '' }));
  }
  if (p === '/manage/categories') {
    const error = post ? saveCat(await readForm(req, 1e5)) : '';
    if (post && !error) return redirect(res, '/manage/categories?saved');
    return show('Gods and types', v.adminCats({ gods: cats('god'), types: cats('type'), error, note }), error ? 422 : 200);
  }
  if (p === '/manage/site') {
    if (post) { setting('private', (await readForm(req, 1e4)).get('private') === '0' ? 0 : 1); return redirect(res, '/manage/site?saved'); }
    const lost = Number(url.searchParams.get('missing'));
    return show('Privacy and backup', v.adminSite({ isPrivate: isPrivate(), note: url.searchParams.has('restored') ? `Restored.${lost ? ` ${lost} uploaded file${lost === 1 ? ' was' : 's were'} not found in data/uploads, so add ${lost === 1 ? 'it' : 'them'} again.` : ''}` : note }));
  }
  if (p === '/manage/backup.json') return send(res, 200, backup(), 'application/json', { 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="bhakti-backup-${new Date().toISOString().slice(0, 10)}.json"` });
  if (p === '/manage/restore' && post) {
    try {
      const [f] = await uploads(await readForm(req, 30 * MB), 'backup');
      return redirect(res, `/manage/site?restored&missing=${restore(f ? f.buf.toString('utf8') : '')}`);
    } catch (e) { if (!e.status) throw e; return show('Privacy and backup', v.adminSite({ isPrivate: isPrivate(), error: e.message }), e.status); }
  }
  if (p === '/manage/preview' && post) {
    const i = itemFrom(await readForm(req, MAX_UPLOAD), { id: 0, slug: 'preview', audio: '' });
    const g = cats('god').find(c => c.id === i.god_id);
    Object.assign(i, { god_hi: g?.hi || '', god_slug: g?.slug || '' });
    return send(res, 200, v.page({ title: 'Preview', body: v.reader(i, { preview: true }), user, reader: true, view: i.lyrics_hi ? 'hi' : 'en', isPrivate: true }), undefined, { 'Cache-Control': 'no-store' });
  }
  const pm = /^\/manage\/puja(?:\/(new|\d+))?$/.exec(p);
  if (pm) {
    const items = live();
    if (!pm[1]) return show('Puja sequences', v.adminPujas({ cols: collections(items), note: url.searchParams.has('deleted') ? 'Deleted.' : note }));
    const old = pm[1] === 'new' ? { name: '', list: [] } : collections(items).find(c => c.id === Number(pm[1]));
    if (!old) throw new HttpError(404, 'That sequence does not exist.');
    let col = old, error;
    if (post) {
      const form = await readForm(req, 1e5);
      if (form.get('delete') && old.id) { db.prepare('DELETE FROM collections WHERE id = ?').run(old.id); return redirect(res, '/manage/puja?deleted'); }
      ({ col, error } = savePuja(form, old));
      if (!error) return redirect(res, '/manage/puja?saved');
      const by = new Map(items.map(i => [i.id, i]));
      col.list = JSON.parse(col.items).map(id => by.get(id)).filter(Boolean);
    }
    return show(old.id ? 'Change sequence' : 'New sequence', v.adminPuja({ col, items, error }), error ? 422 : 200);
  }
  const m = /^\/(add|edit|delete)(?:\/(\d+))?$/.exec(p);
  if (m) {
    const old = m[1] === 'add' ? { published: 1 } : db.prepare(`${SELECT} WHERE i.id = ?`).get(Number(m[2] || 0));
    if (!old) throw new HttpError(404, 'That prayer does not exist.');
    if (m[1] === 'delete') {
      if (!post) return redirect(res, `/edit/${old.id}`);
      const files = attachments(old.id).map(f => f.file);
      db.prepare('DELETE FROM items WHERE id = ?').run(old.id);
      [...files, old.audio].forEach(removeFile);
      return redirect(res, '/manage?deleted');
    }
    let i = old, error = '';
    if (post) {
      try { ({ i, error } = await saveItem(await readForm(req, MAX_UPLOAD), old)); } catch (e) { if (!e.status) throw e; error = e.message; }
      if (!error) return redirect(res, `/edit/${i.id}?saved`);
      if (!req.complete) res.setHeader('Connection', 'close');
    }
    return show(old.id ? 'Edit prayer' : 'Add a prayer', v.adminForm({ i, gods: cats('god'), types: cats('type'), files: old.id ? attachments(old.id) : [], error, note }), error ? 422 : 200);
  }
  throw new HttpError(404, 'Page not found.');
}

async function api(req, res, user) {
  if (!user) throw new HttpError(401, 'Please log in.');
  if (req.method !== 'POST') throw new HttpError(405, 'Not allowed.');
  sameSite(req);
  let n = 0; const chunks = [];
  for await (const c of req) { if ((n += c.length) > 5e5) throw new HttpError(413, 'Too large.'); chunks.push(c); }
  let sent; try { sent = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'Not readable.'); }
  const merged = JSON.stringify(mergeState(JSON.parse(setting('state') || '{}'), sent));
  setting('state', merged);
  return send(res, 200, merged, 'application/json', { 'Cache-Control': 'no-store' });
}

function site(req, res, p, url, user) {
  if (p === '/sw.js') return sendFile(req, res, path.join(ROOT, 'assets/sw.js'), 'no-cache');
  if (p === '/manifest.webmanifest') return sendFile(req, res, path.join(ROOT, 'assets/manifest.webmanifest'), 'no-cache');
  const asset = /^\/assets\/((?:fonts\/)?[\w-]+\.\w+)$/.exec(p);
  if (asset && sendFile(req, res, path.join(ROOT, 'assets', asset[1]), p.endsWith('.woff2') ? 'public, max-age=31536000' : 'no-cache')) return;
  const priv = isPrivate();
  if (p === '/robots.txt') return send(res, 200, priv ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /manage\nDisallow: /login\nDisallow: /add\nDisallow: /edit\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`, 'text/plain');

  // Everything below is the owner's content
  if (priv && !user) return redirect(res, `/login?next=${encodeURIComponent(p + url.search)}`);
  const media = p.startsWith('/media/') && p.slice(7);
  if (media && FILE_NAME.test(media) && sendFile(req, res, path.join(UPLOADS, media), 'private, max-age=31536000, immutable')) return;

  const items = live();
  const gods = cats('god').filter(g => items.some(i => i.god_id === g.id)), types = cats('type').filter(t => items.some(i => i.type_id === t.id));
  const show = (o, status = 200) => send(res, status, v.page({ user, isPrivate: priv, canonical: SITE_URL && status === 200 ? SITE_URL + p : '', ...o }), undefined, { 'Cache-Control': 'private, no-cache' });

  if (p === '/') {
    const d = collections(items).find(c => c.daily && c.list.length);
    return show({ nav: 'home', title: `${v.SITE.hi} | ${v.SITE.en}`, desc: 'Aarti, chalisa, bhajan, stotra and mantra lyrics in Hindi and English.', body: v.home({ gods, types, daily: d && { href: `${v.itemUrl(d.list[0])}?puja=${d.id}`, n: d.list.length } }) });
  }
  if (p === '/library/') return show({ nav: 'library', title: `Library | ${v.SITE.en}`, desc: 'All prayers.', body: v.library({ gods, types, items }) });
  if (p === '/saved/') return show({ nav: 'saved', title: `Saved | ${v.SITE.en}`, body: v.saved() });
  if (p === '/favourites/') return redirect(res, '/saved/');
  if (p === '/settings/') return show({ nav: 'settings', title: `Settings | ${v.SITE.en}`, body: v.settings({ user }) });
  if (p === '/offline/') return show({ title: `Offline | ${v.SITE.en}`, body: v.offline() });
  if (p === '/puja/') return show({ nav: 'puja', title: `Puja | ${v.SITE.en}`, body: v.pujas({ cols: collections(items) }) });
  const pj = /^\/puja\/(\d+)\/$/.exec(p), col = pj && collections(items).find(c => c.id === Number(pj[1]));
  if (col) return show({ nav: 'puja', title: `${col.name} | ${v.SITE.en}`, body: v.puja({ col }) });
  if (p === '/index.json') return send(res, 200, JSON.stringify({
    items: items.map(i => ({ id: i.id, u: v.itemUrl(i), h: i.title_hi, e: i.title_en, m: v.initial(i.god_hi), c: i.color, y: i.type_hi, a: v.hasAudio(i),
      x: [i.god_hi, i.god_en, i.type_hi, i.type_en, i.author, i.tags, i.language, i.lyrics_hi, i.lyrics_en, i.meaning].join(' ').replace(/\s+/g, ' ') })),
    pujas: collections(items).map(c => ({ id: c.id, items: c.list.map(i => i.id) })),
  }), 'application/json', { 'Cache-Control': 'private, no-cache' });
  if (p === '/sitemap.xml' && SITE_URL && !priv) return send(res, 200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/library/', ...[...gods, ...types].map(c => `/${c.slug}/`), ...items.map(v.itemUrl)].map(u => `<url><loc>${v.esc(SITE_URL + u)}</loc></url>`).join('')}</urlset>`, 'application/xml');

  const [, a, b, ...rest] = p.split('/');
  if (!p.endsWith('/') && /^[a-z0-9-]+$/.test(a) && (b === undefined || /^[a-z0-9-]+$/.test(b)) && !rest.length) return res.writeHead(301, { Location: p + '/' }).end();
  const cat = db.prepare('SELECT * FROM cats WHERE slug = ?').get(a);
  if (cat && b === '' && !rest.length) return show({ nav: 'library', title: `${cat.hi} | ${cat.en} lyrics in Hindi and English`, desc: `${cat.en}: lyrics in Hindi and English with audio.`, body: v.category(cat, cat.kind === 'god' ? types : gods, items) });
  const it = rest.length === 1 && rest[0] === '' && items.find(i => i.god_slug === a && i.slug === b);
  if (it) {
    // Previous and next come from the puja being read, or else from the same god
    const c = url.searchParams.has('puja') && collections(items).find(c => c.id === Number(url.searchParams.get('puja')) && c.list.includes(it));
    const line = c ? c.list : items.filter(x => x.god_id === it.god_id), at = line.indexOf(it);
    return show({ reader: true, view: it.lyrics_hi ? 'hi' : 'en', title: `${it.title_hi} | ${it.title_en} lyrics`, desc: `${it.title_en} lyrics in Hindi and English. ${it.lyrics_hi.split('\n').find(l => l && !l.startsWith('#')) || ''}`,
      body: v.reader(it, { prev: line[at - 1], next: line[at + 1], seq: c && { id: c.id, name: c.name, at: at + 1, of: line.length }, files: attachments(it.id), share: !priv }) });
  }
  return show({ title: `Page not found | ${v.SITE.en}`, body: v.notFound() }, 404);
}

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  try {
    const url = new URL(req.url, 'http://localhost');
    let p; try { p = decodeURIComponent(url.pathname); } catch { throw new HttpError(400, 'Bad address.'); }
    const user = session.valid(tokenOf(req));
    if (p === '/api/state') return await api(req, res, user);
    if (/^\/(login|logout|add|edit|delete|manage)(\/|$)/.test(p)) return await admin(req, res, p.replace(/\/$/, ''), url, user);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Not allowed.');
    site(req, res, p, url, user);
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent) return res.destroy();
    send(res, e.status || 500, e.status ? e.message : 'Something went wrong. Please try again.', 'text/plain; charset=utf-8', req.complete ? {} : { Connection: 'close' });
  }
}).listen(PORT, HOST, () => {
  console.log(`Website: http://localhost:${PORT}`);
  if (!hasPassword()) console.log('No password yet. Run: npm run set-password');
});
