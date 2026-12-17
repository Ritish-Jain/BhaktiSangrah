// Database, first-run starter content, and password handling.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
export const UPLOADS = path.join(DATA, 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });

export const db = new DatabaseSync(path.join(DATA, 'bhakti.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 3000;
CREATE TABLE IF NOT EXISTS cats (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('god','type')),
  slug TEXT NOT NULL UNIQUE, hi TEXT NOT NULL, en TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#7a1710', pos INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL,
  god_id INTEGER NOT NULL REFERENCES cats(id), type_id INTEGER NOT NULL REFERENCES cats(id),
  title_hi TEXT NOT NULL, title_en TEXT NOT NULL, author TEXT NOT NULL DEFAULT '',
  lyrics_hi TEXT NOT NULL DEFAULT '', lyrics_en TEXT NOT NULL DEFAULT '',
  youtube TEXT NOT NULL DEFAULT '', audio TEXT NOT NULL DEFAULT '', credit TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1,
  updated TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (god_id, slug)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
`);


const getSetting = k => db.prepare('SELECT value FROM settings WHERE key = ?').get(k)?.value;
export const setting = (k, v) => v === undefined ? getSetting(k)
  : db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, String(v));
export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

const SEED = path.join(ROOT, 'seed');
const catId = slug => db.prepare('SELECT id FROM cats WHERE slug = ?').get(slug)?.id;
const addCat = (kind, c, pos) => db.prepare('INSERT OR IGNORE INTO cats (kind, slug, hi, en, color, pos) VALUES (?,?,?,?,?,?)').run(kind, c.slug, c.hi, c.en, c.color || '#7a1710', pos);

function seedItem(god, file) {
  const [head, ...blocks] = fs.readFileSync(path.join(SEED, god, file), 'utf8').trim().split(/\n\s*\n/);
  const m = Object.fromEntries(head.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  const hi = [], en = [];
  for (const b of blocks) {
    const h = [], e = [];
    for (const l of b.split('\n')) {
      if (l.startsWith('#')) { const [x, y] = l.slice(1).split('|'); h.push('# ' + x.trim()); e.push('# ' + y.trim()); }
      else (/[\u0900-\u097F]/.test(l) ? h : e).push(l.trim());
    }
    hi.push(h.join('\n')); en.push(e.join('\n'));
  }
  db.prepare('INSERT OR IGNORE INTO items (slug, god_id, type_id, title_hi, title_en, author, lyrics_hi, lyrics_en, language, tags) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(file.slice(0, -4), catId(god), catId(m.type), m.title_hi, m.title_en, m.author || '', hi.join('\n\n'), en.join('\n\n'), m.language || 'Hindi', m.tags || '');
}
function seedPuja() {
  const ids = ['jai-ganesh-deva', 'hanuman-chalisa', 'om-jai-jagdish-hare'].map(s => db.prepare('SELECT id FROM items WHERE slug = ?').get(s)?.id).filter(Boolean);
  db.prepare("INSERT INTO collections (name, daily, items) VALUES ('दैनिक पूजा', 1, ?)").run(JSON.stringify(ids));
}

let upgraded = false;
function backupBefore() {
  fs.mkdirSync(path.join(DATA, 'backups'), { recursive: true });
  db.prepare('VACUUM INTO ?').run(path.join(DATA, 'backups', `before-upgrade-${Date.now()}.db`));
}

// Version 2: puja sequences, attachments, tags, meaning, private access and sync
if (db.prepare('PRAGMA user_version').get().user_version < 2) {
  const site = JSON.parse(fs.readFileSync(path.join(SEED, 'site.json'), 'utf8'));
  const existing = !!getSetting('seeded');
  upgraded = true;
  if (existing) backupBefore();
  transaction(() => {
    for (const c of ['language', 'tags', 'meaning']) db.exec(`ALTER TABLE items ADD COLUMN ${c} TEXT NOT NULL DEFAULT '${c === 'language' ? 'Hindi' : ''}'`);
    db.exec(`
    CREATE TABLE attachments (id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE, file TEXT NOT NULL, name TEXT NOT NULL);
    CREATE TABLE collections (id INTEGER PRIMARY KEY, name TEXT NOT NULL, daily INTEGER NOT NULL DEFAULT 0, items TEXT NOT NULL DEFAULT '[]');`);
    if (existing) {
      db.prepare("UPDATE OR IGNORE cats SET slug='stotra', hi='स्तोत्र', en='Stotra' WHERE slug='stuti'").run();
      db.prepare("UPDATE items SET language='Sanskrit' WHERE slug='mahamrityunjaya-mantra'").run();
      db.prepare("UPDATE items SET tags='stuti' WHERE slug='shri-ramchandra-kripalu'").run();
    }
    site.gods.forEach((c, i) => addCat('god', c, i + 1));
    site.types.forEach((c, i) => addCat('type', c, i + 1));
    for (const g of existing ? [{ slug: 'mahavir' }] : site.gods)
      for (const f of fs.readdirSync(path.join(SEED, g.slug)).filter(f => f.endsWith('.txt'))) seedItem(g.slug, f);
    seedPuja();
    setting('seeded', 1); setting('private', 1);
    db.exec('PRAGMA user_version = 2');
  });
}

// Version 3: more prayers, and open to everyone for reading (the owner's choice; editing still needs the password)
if (db.prepare('PRAGMA user_version').get().user_version < 3) {
  if (!upgraded && getSetting('seeded')) backupBefore();
  transaction(() => {
    for (const f of ['hanuman/bajrang-baan', 'krishna/krishnaya-vasudevaya', 'krishna/jo-kachhu-kiyo-so-ladli', 'durga/durga-chalisa', 'durga/sarva-mangala-mangalye', 'durga/ya-devi-sarvabhuteshu']) {
      const [god, name] = f.split('/');
      if (catId(god)) seedItem(god, name + '.txt');
    }
    setting('private', 0);
    db.exec('PRAGMA user_version = 3');
  });
}

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => e ? no(e) : ok(k)));

export async function setPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(pw, salt)).toString('hex');
  db.prepare("INSERT INTO settings VALUES ('password', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(`${salt}:${hash}`);
  db.exec('DELETE FROM sessions');
}
const storedPassword = () => db.prepare("SELECT value FROM settings WHERE key='password'").get()?.value;
export const hasPassword = () => !!(process.env.ADMIN_PASSWORD || storedPassword());
export async function checkPassword(pw) {
  if (process.env.ADMIN_PASSWORD) return crypto.timingSafeEqual(Buffer.from(sha(pw)), Buffer.from(sha(process.env.ADMIN_PASSWORD)));
  const [salt, hash] = (storedPassword() || ':').split(':');
  if (!hash) return false;
  return crypto.timingSafeEqual(await scrypt(pw, salt), Buffer.from(hash, 'hex'));
}

export const SESSION_DAYS = 30;
export const session = {
  create() {
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?, ?)').run(sha(token), Date.now() + SESSION_DAYS * 864e5);
    return token;
  },
  valid: t => !!t && !!db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires > ?').get(sha(t), Date.now()),
  remove: t => db.prepare('DELETE FROM sessions WHERE token = ?').run(sha(t)),
};
