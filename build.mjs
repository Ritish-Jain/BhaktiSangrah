// Turns the text files in content/ into the website in dist/. Run: npm run build (Vercel does this after every push)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as v from './views.mjs';
import { transliterate } from './translit.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FIELDS = ['title_hi', 'title_en', 'type', 'language', 'author', 'tags', 'youtube', 'audio', 'note', 'also', 'meaning_videos'];
const INDIC = /[\u0900-\u0DFF]/;

function readPrayer(file, god, types) {
  const name = `content/${god.slug}/${file}`, fail = why => { throw new Error(`${name}: ${why}`); };
  const slug = file.slice(0, -4);
  if (!/^[a-z0-9-]+$/.test(slug)) fail('use only small English letters, numbers and - in the file name.');
  const [head, ...rest] = fs.readFileSync(path.join(ROOT, name), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split(/\n[ \t]*\n/);
  const m = {};
  for (const l of head.split('\n')) {
    const at = l.indexOf(':'), key = l.slice(0, at).trim();
    if (at < 0 || !FIELDS.includes(key)) fail(`"${l}" is not understood. The top lines can be ${FIELDS.join(', ')}, followed by an empty line.`);
    m[key] = l.slice(at + 1).trim();
  }
  for (const k of ['title_hi', 'title_en', 'type']) if (!m[k]) fail(`the line "${k}: ..." is missing.`);
  const type = types.find(t => t.slug === m.type) || fail(`type "${m.type}" is not known. Use one of: ${types.map(t => t.slug).join(', ')}.`);
  const language = m.language || 'Hindi';
  if (!v.LANGUAGES.includes(language)) fail(`language "${language}" is not known. Use one of: ${v.LANGUAGES.join(', ')}.`);
  const youtube = (m.youtube || '').split(/[\s,]+/).filter(Boolean).map(v.youtubeId); // one link, or several with a space between
  if (youtube.includes('')) fail('a youtube link was not recognised. Copy the link of a single video, and leave a space between two links.');

  // A recording we may share: "file in the same folder | title and singer | page it is from | licence | link of the licence"
  // and, for a sound that repeats without a break, "| loop 17.297": the file is that many seconds and then its first second again
  let song = null;
  if (m.audio) {
    const [f, by, from, licence, terms, again] = m.audio.split('|').map(x => x.trim()), at = path.join(ROOT, 'content', god.slug, f);
    if (!/^[a-z0-9-]+\.m4a$/.test(f) || !fs.existsSync(at)) fail(`audio: "${f}" is not an .m4a file in content/${god.slug}.`);
    if (!by || !licence || ![from, terms].every(x => /^https:\/\//.test(x || ''))) fail('audio: write "file.m4a | title and singer | page it is from | licence | link of the licence".');
    const loop = again ? +(again.match(/^loop\s+(\d+(?:\.\d+)?)$/)?.[1] || NaN) : 0;
    if (Number.isNaN(loop)) fail('audio: the last part, for a sound that repeats, is written "loop 17.297", the length of one round in seconds.');
    song = { loop, file: at, u: `/voice/${god.slug}/${f.slice(0, -4)}.${createHash('sha1').update(fs.readFileSync(at)).digest('hex').slice(0, 8)}.m4a`, by, from, licence, terms, b: fs.statSync(at).size };
  }

  // After a line with only ---, everything is the meaning
  const cut = rest.findIndex(b => b.trim() === '---'), blocks = cut < 0 ? rest : rest.slice(0, cut);
  const hi = [], en = [], changes = [];
  const pair = s => s ? (([h, e = '']) => ({ hi: h.trim(), en: e.trim() }))(s.split('|')) : null;
  for (const b of blocks) {
    const h = [], e = [], fixed = [], words = x => x.filter(l => !l.startsWith('#'));
    for (const l of b.split('\n').map(l => l.trim()).filter(Boolean)) {
      // "~ old line | in English letters | why | why in English" under a line that was corrected
      if (l.startsWith('~')) { if (!words(h).length) fail('a line with ~ must come just below the corrected line.'); fixed.push([words(h).length - 1, l.slice(1).split('|').map(x => x.trim())]); }
      else if (l.startsWith('#')) { const [x, y] = l.slice(1).split('|'); h.push('# ' + x.trim()); e.push('# ' + (y || transliterate(x)).trim()); }
      else (INDIC.test(l) ? h : e).push(l);
    }
    for (const [n, [old, oldEn = '', why = '', whyEn = '']] of fixed) changes.push({ old, oldEn, why, whyEn, now: words(h)[n], nowEn: words(e)[n] || '' });
    if (h.length) hi.push(h.join('\n'));
    if (e.length) en.push(e.join('\n'));
  }
  if (!hi.length && !en.length) fail('there are no lyrics.');
  const lyrics_hi = hi.join('\n\n');
  // With no English lines in the file, they are written by simple spelling rules
  const typed = en.some(b => b.split('\n').some(l => !l.startsWith('#')));
  const lyrics_en = typed ? en.join('\n\n') : transliterate(lyrics_hi, ['Sanskrit', 'Prakrit'].includes(language));
  // One block of meaning for each verse: the verse is shown above its meaning
  // meaning_videos: one YouTube id for each block of meaning, in order; - where there is none
  const videos = (m.meaning_videos || '').split(/\s+/).filter(Boolean).map(x => x === '-' ? '' : x);
  if (videos.some(x => x && !/^[A-Za-z0-9_-]{11}$/.test(x))) fail('meaning_videos: write the YouTube ids (11 letters each) in order, with - for a verse that has none.');
  const meaning = cut < 0 ? [] : rest.slice(cut + 1).map(b => b.trim()).filter(Boolean), lines = b => b.split('\n').filter(l => !l.startsWith('#'));
  const of = (hi.length ? hi : en).map(lines).filter(b => b.length), paired = of.length === meaning.length;
  if (meaning.length && !paired) console.warn(`Note: ${name} has ${of.length} verses and ${meaning.length} meanings, so the meanings are shown without the verses.`);
  return { id: `${god.slug}/${slug}`, slug, title_hi: m.title_hi, title_en: m.title_en, author: m.author || '', tags: m.tags || '', note: pair(m.note), changes, language, youtube, song, lyrics_hi, lyrics_en,
    meaning: meaning.map((m, n) => ({ video: videos[n], verse: paired ? of[n] : [], lines: lines(m).map(l => ({ text: l.trim(), hi: INDIC.test(l) })) })), god, type,
    also: (m.also || '').split(/[\s,]+/).filter(Boolean), god_id: god.slug, god_slug: god.slug, god_hi: god.hi, god_en: god.en, color: god.color, icon: god.icon, type_id: type.slug, type_hi: type.hi, type_en: type.en };
}

// The lines that are read aloud, in the order they are on the page
export const voiceLines = i => ({
  hi: i.lyrics_hi.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')),
  meaning: i.meaning.flatMap(m => [...m.verse.map(l => l.trim()), ...m.lines.filter(l => l.hi).map(l => l.text)]),
});

// Recordings made with tools/voice, as long as the words have not changed since
function readVoice(i) {
  const base = path.join(ROOT, 'voice', i.id), now = voiceLines(i), out = {};
  if (!fs.existsSync(base + '.json')) { console.warn(`Note: ${i.id} has no recording, so Listen uses the voice of the phone.`); return out; }
  const made = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  for (const part of ['hi', 'meaning']) {
    const file = `${base}.${part}.m4a`;
    if (!made[part] || !fs.existsSync(file)) continue;
    if (made[part].lines.join('\n') !== now[part].join('\n')) { console.warn(`Note: the words of ${i.id} (${part === 'hi' ? 'lyrics' : 'meaning'}) changed after the recording, so Listen uses the voice of the phone there.`); continue; }
    out[part] = { file, u: `/voice/${i.id}.${part}.${createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8)}.m4a`, s: made[part].start, b: fs.statSync(file).size };
  }
  return out;
}

export function readAll() {
  let site;
  try { site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8')); } catch (e) { throw new Error(`content/site.json: ${e.message}`); }
  for (const c of [...site.gods, ...site.types]) c.id = c.slug;
  for (const d of fs.readdirSync(path.join(ROOT, 'content'), { withFileTypes: true }))
    if (d.isDirectory() && !site.gods.some(g => g.slug === d.name)) throw new Error(`content/${d.name}: add this god to content/site.json first.`);
  // The god's small picture: content/<god>/icon.webp, .png or .jpg
  for (const g of site.gods) {
    const file = ['webp', 'png', 'jpg', 'jpeg'].map(x => `icon.${x}`).find(f => fs.existsSync(path.join(ROOT, 'content', g.slug, f)));
    if (file) { g.file = `content/${g.slug}/${file}`; g.icon = `/assets/gods/${g.slug}${path.extname(file)}`; }
  }
  const items = site.gods.flatMap(g => {
    const dir = path.join(ROOT, 'content', g.slug);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.txt')).map(f => readPrayer(f, g, site.types)) : [];
  }).sort((a, b) => a.title_en.localeCompare(b.title_en));
  for (const i of items) for (const g of i.also) if (!site.gods.some(x => x.slug === g)) throw new Error(`content/${i.id}.txt: also "${g}" is not a god in content/site.json.`);
  return { site, items };
}

export function build(out = path.join(ROOT, 'dist')) {
  const { site, items } = readAll();
  const used = k => c => items.some(i => i[k] === c.slug);
  const gods = site.gods.filter(used('god_slug')), types = site.types.filter(used('type_id'));

  // Build next to the old result and swap, so a mistake in a file never leaves half a website
  const tmp = out + '.new';
  fs.rmSync(tmp, { recursive: true, force: true });
  const write = (p, text) => { const f = path.join(tmp, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, base = host ? `https://${host}` : '';
  const urls = [];
  // The picture shown when a link is shared: the god's card, else the site's (made by tools/share.mjs)
  const shareOf = slug => base && `${base}/assets/share/${fs.existsSync(path.join(ROOT, 'assets', 'share', `${slug}.jpg`)) ? slug : 'site'}.jpg`;
  const page = (p, o) => { if (!o.noindex) urls.push(p); write(p + 'index.html', v.page({ channel: site.channel, maker: site.maker, canonical: base && base + (o.canonicalPath || p), share: shareOf(o.god || 'site'), ...o })); };
  // A description names what is on the page and stays within what search results show
  const clip = (t, n = 155) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '') + '…';
  const names = list => list.map(i => i.title_en).join(', ');

  page('/', { nav: 'home', title: `${v.SITE.hi} | ${v.SITE.en}`, desc: 'Aarti, chalisa, bhajan, stotra and mantra lyrics in Hindi and English.',
    body: v.home({ gods, types, channel: site.channel }) });
  page('/library/', { nav: 'library', title: `Library | ${v.SITE.en}`, desc: clip(`All ${items.length} prayers in Hindi and English: ${types.map(t => t.en.toLowerCase()).join(', ')} for ${gods.filter(g => g.slug !== 'jain').map(g => g.en).join(', ')}.`), body: v.library({ gods, types, items }) });
  page('/jap/', { nav: 'jap', title: `जाप | Jap counter | ${v.SITE.en}`, desc: 'A free jap (naam jaap) counter for your phone: tap to count, malas of 108 with a bell, works without internet.', body: v.jap() });
  page('/saved/', { nav: 'saved', title: `Saved | ${v.SITE.en}`, body: v.saved(), noindex: true });
  page('/recent/', { nav: 'recent', title: `Recently read | ${v.SITE.en}`, body: v.recent(), noindex: true });
  page('/settings/', { nav: 'settings', title: `Settings | ${v.SITE.en}`, body: v.settings(site.maker), noindex: true });
  page('/offline/', { title: `Offline | ${v.SITE.en}`, body: v.offline(), noindex: true });
  for (const c of [...gods, ...types]) page(`/${c.slug}/`, { nav: 'library', god: gods.includes(c) ? c.slug : 'site', title: `${c.hi} | ${c.en} lyrics in Hindi and English`,
    desc: clip(`${c.en} lyrics in Hindi and English, with meaning: ${names(items.filter(i => i.god_slug === c.slug || i.type_id === c.slug || i.also.includes(c.slug)))}.`),
    body: v.category({ ...c, kind: gods.includes(c) ? 'god' : 'type' }, gods.includes(c) ? types : gods, items) });

  const reader = (p, i, nav, extra) => {
    const title = `${i.title_hi} | ${i.title_en} lyrics`, first = i.lyrics_hi.split('\n').find(l => l && !l.startsWith('#')) || '';
    const has = [i.meaning.length && 'meaning', (i.song || i.youtube.length) && 'audio'].filter(Boolean).join(' and ');
    page(p, { reader: true, god: i.god_slug, view: i.lyrics_hi ? 'hi' : 'en', title: title.length > 60 ? `${i.title_hi} | ${i.title_en}` : title,
      desc: clip(`${i.title_en} lyrics in Hindi and English${has ? `, with ${has}` : ''}. ${first}`), body: v.reader(i, nav), ...extra });
  };
  for (const i of items) {
    i.voice = readVoice(i);
    for (const x of [...Object.values(i.voice), ...(i.song ? [i.song] : [])]) { fs.mkdirSync(path.dirname(path.join(tmp, x.u)), { recursive: true }); fs.copyFileSync(x.file, path.join(tmp, x.u)); }
    // Previous and next follow the god's page: by type, then by name
    const line = types.flatMap(t => items.filter(x => x.god_id === i.god_id && x.type_id === t.slug)), at = line.indexOf(i);
    reader(v.itemUrl(i), i, { prev: line[at - 1], next: line[at + 1] });
  }
  write('/404.html', v.page({ title: `Page not found | ${v.SITE.en}`, body: v.notFound(), noindex: true }));
  write('/index.json', JSON.stringify({
    items: items.map(i => ({ id: i.id, u: v.itemUrl(i), h: i.title_hi, e: i.title_en, g: `${i.god_hi} ${i.god_en}`, m: v.initial(i.god_hi), c: i.color, p: i.icon, y: i.type_hi, ye: i.type_en, a: i.youtube.length > 0 || !!i.song,
      x: [i.god_hi, i.god_en, i.type_hi, i.type_en, i.author, i.tags, i.language, i.lyrics_hi, i.lyrics_en, ...i.changes.flatMap(c => [c.old, c.oldEn])].join(' ').replace(/\s+/g, ' '),
      n: i.meaning.flatMap(m => m.lines.map(l => l.text)) })), // the meaning, line by line, so a search can show the line it found
  }));
  write('/robots.txt', `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
  if (base) write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${base}${u}</loc></url>`).join('')}</urlset>`);
  fs.cpSync(path.join(ROOT, 'assets'), path.join(tmp, 'assets'), { recursive: true });
  for (const g of gods) if (g.icon) fs.cpSync(path.join(ROOT, g.file), path.join(tmp, g.icon));
  for (const f of ['sw.js', 'manifest.webmanifest']) fs.renameSync(path.join(tmp, 'assets', f), path.join(tmp, f));
  fs.rmSync(out, { recursive: true, force: true });
  fs.renameSync(tmp, out);
  return items.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log(`Built ${build()} prayers into dist/`); } catch (e) { console.error(`\nNot built. ${e.message}\n`); process.exit(1); }
}
