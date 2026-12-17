// All HTML for the prayer book and its editing pages.
export const SITE = { hi: 'भक्ति संग्रह', en: 'BhaktiSangrah', tagHi: 'आपकी भक्ति, आपका संग्रह', tagEn: 'Your devotion. Your collection.' };
export const LANGUAGES = ['Hindi', 'Sanskrit', 'Prakrit', 'Gujarati', 'Marathi', 'Punjabi', 'English', 'Other'];
const LANG_LABEL = { Hindi: 'हिन्दी', Sanskrit: 'संस्कृत', Prakrit: 'प्राकृत', Gujarati: 'ગુજરાતી', Marathi: 'मराठी', Punjabi: 'ਪੰਜਾਬੀ', English: 'Original', Other: 'मूल' };
const LANG_CODE = { Hindi: 'hi', Sanskrit: 'sa', Prakrit: 'pra', Gujarati: 'gu', Marathi: 'mr', Punjabi: 'pa', English: 'en' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const itemUrl = i => `/${i.god_slug}/${i.slug}/`;
export const youtubeId = s => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(s || '')?.[1] || '';
export const hasAudio = i => !!(i.audio || youtubeId(i.youtube));
const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
export const initial = s => seg.segment(s)[Symbol.iterator]().next().value?.segment || '';

const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const I = {
  home: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
  book: ic('<path d="M12 6C9.500 4.500 6.500 4 3 4.500V19c3.500-.500 6.500 0 9 1.500 2.500-1.500 5.500-2 9-1.500V4.500C17.500 4 14.500 4.500 12 6zM12 6v14"/>'),
  heart: ic('<path d="M12 20C6 15.700 3 12.700 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.700-3 6.700-9 11z"/>'),
  edit: ic('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'),
  add: ic('<path d="M12 4v16M4 12h16"/>'),
  puja: ic('<path d="M12 3c2.500 3 3.500 4.700 3.500 6.500a3.500 3.500 0 0 1-7 0C8.500 7.700 9.500 6 12 3zM3 15h18c-1 4-4.500 6-9 6s-8-2-9-6z"/>'),
  full: ic('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  gear: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
};

export function page({ title, desc = '', body, canonical, user, admin, reader, view, nav, isPrivate }) {
  const link = (href, icon, text, key) => `<a href="${href}"${nav === key ? ' aria-current="page"' : ''}>${icon}<span>${text}</span></a>`;
  const main = [link('/', I.home, 'Home', 'home'), link('/library/', I.book, 'Library', 'library'), link('/saved/', I.heart, 'Saved', 'saved'), link('/add', I.add, 'Add', 'add')].join('');
  return `<!doctype html>
<html lang="${admin ? 'en' : 'hi'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${admin || isPrivate ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}`}
<meta name="theme-color" content="#fdf8ee">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/style.css">
<script src="/assets/theme.js"></script>
${admin ? (admin === 'in' ? '<script type="module" src="/assets/admin.js"></script>' : '') : '<script src="/assets/app.js" defer></script>'}
</head>
<body class="${admin ? 'admin' : ''}${reader ? 'reader' : ''}"${user ? ' data-user="1"' : ''}${view ? ` data-view="${view}"` : ''}>
<header class="bar"><div class="wrap">
<a class="brand" href="/">${SITE.hi}</a>
${admin === 'out' ? '' : `<nav class="mainnav" aria-label="Main">${main}</nav>
<a class="icon" href="/settings/"${nav === 'settings' ? ' aria-current="page"' : ''} aria-label="Settings">${I.gear}</a>`}
</div></header>
${admin === 'in' ? `<nav class="subnav wrap" aria-label="Manage">${[['/manage', 'Prayers'], ['/manage/puja', 'Puja'], ['/manage/categories', 'Gods and types'], ['/manage/site', 'Privacy and backup']].map(([h, t]) => `<a href="${h}"${nav === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>` : ''}
<main>${body}</main>
</body>
</html>
`;
}

const row = (i, tag, href) => `<li><a href="${href || itemUrl(i)}"><span class="emblem" style="--god:${esc(i.color)}" aria-hidden="true">${esc(initial(i.god_hi))}</span>
<span class="names"><span class="t-hi">${esc(i.title_hi)}</span><span class="t-en" lang="en">${esc(i.title_en)}</span></span><span class="tag">${esc(tag)}${hasAudio(i) ? ' <span title="Audio">♪</span>' : ''}</span></a></li>`;
const list = (items, tag = i => i.type_hi) => `<ul class="list">${items.map(i => row(i, tag(i))).join('')}</ul>`;
const heading = (hi, en) => `<h2>${esc(hi)} <span lang="en">${esc(en)}</span></h2>`;
const top = (hi, en, extra = '') => `<div class="top wrap"><h1>${esc(hi)}</h1><p lang="en">${esc(en)}</p>${extra}</div>`;
const searchBox = '<input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="खोजें Search" placeholder="Search aarti, bhajan, mantra…">';
const typeLinks = types => `<ul class="types">${types.map(t => `<li><a href="/${t.slug}/">${esc(t.hi)} <span lang="en">${esc(t.en)}</span></a></li>`).join('')}<li><a href="/saved/">पसंदीदा <span lang="en">Favourites</span></a></li></ul>`;
const godLinks = gods => `<ul class="gods">${gods.map(g => `<li><a href="/${g.slug}/"><span class="emblem" style="--god:${esc(g.color)}" aria-hidden="true">${esc(initial(g.hi))}</span><span class="names"><span class="t-hi">${esc(g.hi)}</span><span class="t-en" lang="en">${esc(g.en)}</span></span></a></li>`).join('')}</ul>`;

export const home = ({ gods, types, daily }) => `<div class="cover wrap"><h1>${SITE.hi}</h1><p>${SITE.tagHi}</p><p lang="en">${SITE.tagEn}</p>${searchBox}</div>
<section id="results" class="wrap" aria-live="polite" hidden></section>
<div id="browse">
${daily ? `<div class="wrap"><a class="daily" href="${daily.href}"><span class="flame">${I.puja}</span><span><strong>दैनिक पूजा शुरू करें</strong><span lang="en">Start daily puja · ${daily.n} ${daily.n === 1 ? 'prayer' : 'prayers'}</span></span></a><p class="under"><a href="/puja/">सभी पूजा क्रम <span lang="en">All puja sequences</span></a></p></div>` : ''}
<div class="wrap"><a class="btn quiet wide" href="/add">${I.add} <span>नया जोड़ें <span lang="en">Add a prayer</span></span></a></div>
<section class="wrap" id="recent" hidden>${heading('हाल में पढ़ा', 'Recently read')}<div></div></section>
<section class="wrap">${heading('संग्रह', 'Library')}${typeLinks(types)}</section>
<section class="wrap">${heading('देवी-देवता', 'By god')}${godLinks(gods)}</section>
</div>`;

export const library = ({ types, gods, items }) => `${top('संग्रह', `Library · ${items.length} prayers`, searchBox)}
<section id="results" class="wrap" aria-live="polite" hidden></section>
<div id="browse"><section class="wrap" aria-label="Types">${typeLinks(types)}</section>
${types.map(t => `<section class="wrap">${heading(t.hi, t.en)}${list(items.filter(i => i.type_id === t.id), i => i.god_hi)}</section>`).join('\n')}</div>`;

export const category = (cat, groups, items) => {
  const own = cat.kind === 'god' ? 'god_id' : 'type_id', by = cat.kind === 'god' ? 'type_id' : 'god_id';
  const mine = items.filter(i => i[own] === cat.id);
  return top(cat.hi, cat.en) + (mine.length ? groups.filter(g => mine.some(i => i[by] === g.id))
    .map(g => `<section class="wrap">${heading(g.hi, g.en)}${list(mine.filter(i => i[by] === g.id), () => '')}</section>`).join('')
    : '<section class="wrap"><p class="empty">जल्द आ रहा है। <span lang="en">Nothing here yet.</span></p></section>');
};

// Reading settings
const step = (k, label, less, more) => `<div class="pref"><span>${label} <output data-show="${k}"></output></span><span class="seg"><button type="button" data-step="${k}" data-by="-1" aria-label="${less}">−</button><button type="button" data-step="${k}" data-by="1" aria-label="${more}">+</button></span></div>`;
const prefs = () => `<div class="pref themes" role="group" aria-label="Theme">${[['cream', 'Traditional'], ['dark', 'Dark'], ['minimal', 'Minimal'], ['granth', 'Granth']].map(([v, t]) => `<button type="button" data-choice="theme" data-default="cream" value="${v}" data-theme="${v}">${t}</button>`).join('')}</div>
${step('size', 'Text size', 'Smaller text', 'Larger text')}${step('lead', 'Line spacing', 'Less line spacing', 'More line spacing')}
<label class="pref"><span>Keep screen awake while reading</span><input type="checkbox" id="awake"></label>`;

const verses = text => text.trim().split(/\n\s*\n/).map(b => {
  const ls = b.split('\n').map(l => l.trim()).filter(Boolean);
  const heads = ls.filter(l => l.startsWith('#')), rest = ls.filter(l => !l.startsWith('#'));
  return heads.map(h => `<h3>${esc(h.replace(/^#+\s*/, ''))}</h3>`).join('') + (rest.length ? `<p>${rest.map(l => `<span>${esc(l)}</span>`).join('\n')}</p>` : '');
}).join('\n');

export const reader = (i, { prev, next, seq, files = [], share, preview }) => {
  const yt = youtubeId(i.youtube), label = LANG_LABEL[i.language] || LANG_LABEL.Hindi;
  const views = [...(i.lyrics_hi ? [['hi', label]] : []), ...(i.lyrics_en ? [['en', 'English']] : []), ...(i.meaning ? [['meaning', 'Meaning']] : [])];
  const q = seq ? `?puja=${seq.id}` : '';
  const step = (x, cls, hi, en) => x ? `<a class="${cls}" href="${itemUrl(x)}${q}"><small>${hi} <span lang="en">${en}</span></small>${esc(x.title_hi)}</a>` : '';
  return `${preview ? '<p class="msg wrap">Preview only. Nothing has been saved. Close this tab to go back to the form.</p>' : ''}
<div class="top wrap title"><div class="line"><a class="back" href="${seq ? `/puja/${seq.id}/` : `/${i.god_slug}/`}">${esc(seq ? `${seq.name} ${seq.at}/${seq.of}` : i.god_hi)}</a>
<span class="icons">${preview ? '' : `<a class="icon" href="/edit/${i.id}" aria-label="बदलें Edit" title="Edit">${I.edit}</a>`}<button id="fav" class="icon" aria-pressed="false" aria-label="पसंदीदा Favourite" title="Favourite">${I.heart}</button></span></div>
<h1>${esc(i.title_hi)}</h1><p lang="en">${esc(i.title_en)}${i.author ? ` · ${esc(i.author)}` : ''}</p>
<button id="resume" class="btn" hidden>जहाँ छोड़ा था वहीं से पढ़ें <span lang="en">Continue</span></button></div>
<div class="wrap tools">
${views.length > 1 ? `<div class="seg" role="group" aria-label="Language">${views.map(([v, t]) => `<button type="button" data-lang="${v}" aria-pressed="${v === views[0][0]}">${esc(t)}</button>`).join('')}</div>` : ''}
<div class="seg" role="group" aria-label="Text size"><button type="button" data-step="size" data-by="-1" aria-label="छोटे अक्षर Smaller text">A−</button><button type="button" data-step="size" data-by="1" aria-label="बड़े अक्षर Larger text">A+</button></div></div>
<article class="wrap lyrics" data-id="${preview ? '' : i.id}">
${i.lyrics_hi ? `<section class="hi" lang="${LANG_CODE[i.language] || 'hi'}" aria-label="${esc(label)}">${verses(i.lyrics_hi)}</section>` : ''}
${i.lyrics_en ? `<section class="en" lang="hi-Latn" aria-label="English">${verses(i.lyrics_en)}</section>` : ''}
${i.meaning ? `<section class="meaning" lang="en" aria-label="Meaning">${verses(i.meaning)}</section>` : ''}
</article>
<div class="after">
${hasAudio(i) || i.credit ? `<section class="wrap audio" id="audio">${heading('सुनें', 'Listen')}
${i.audio ? `<audio controls preload="metadata" src="/media/${esc(i.audio)}"></audio><p><a href="/media/${esc(i.audio)}" download="${esc(i.slug)}.mp3">MP3 डाउनलोड करें <span lang="en">Download MP3</span></a></p>` : ''}
${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="${esc(i.title_en)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p><a href="https://www.youtube.com/watch?v=${yt}" target="_blank" rel="noopener">YouTube पर खोलें <span lang="en">Open in YouTube</span></a></p>` : ''}
${i.credit ? `<p class="soft">${esc(i.credit)}</p>` : ''}</section>` : `<section class="wrap audio">${heading('सुनें', 'Listen')}<p class="soft">ऑडियो अभी नहीं है। <span lang="en">No audio yet.</span></p></section>`}
${files.length ? `<section class="wrap">${heading('चित्र और PDF', 'Pictures and PDF')}<div class="files">${files.map(f => /\.pdf$/.test(f.file) ? `<a href="/media/${esc(f.file)}" target="_blank" rel="noopener">${esc(f.name)}</a>` : `<a href="/media/${esc(f.file)}" target="_blank" rel="noopener"><img src="/media/${esc(f.file)}" alt="${esc(f.name)}" loading="lazy"></a>`).join('')}</div></section>` : ''}
<nav class="wrap steps" aria-label="More prayers">${step(prev, 'prev', '← पिछला', 'Previous')}${step(next, 'next', 'अगला →', 'Next')}
${seq && !next ? '<p class="done">पूजा सम्पन्न हुई 🙏 <span lang="en">Your puja is complete.</span></p>' : ''}</nav>
<p class="wrap links"><a href="${seq ? '/puja/' : '/library/'}">${seq ? 'All puja sequences' : 'Back to library'}</a>${share ? `<a id="wa" target="_blank" rel="noopener" href="https://wa.me/" data-title="${esc(`${i.title_hi} | ${i.title_en}`)}">Share on WhatsApp</a>` : ''}${preview ? '' : `<a href="/edit/${i.id}">Edit this prayer</a>`}</p>
</div>
<div class="controls" role="group" aria-label="Reading controls"><div class="wrap">
<button id="play" aria-pressed="false"><b aria-hidden="true">▶</b> <span>Auto-scroll</span></button>
<span class="seg speed"><button data-step="speed" data-by="-1" aria-label="Slower">−</button><output data-show="speed" aria-label="Speed"></output><button data-step="speed" data-by="1" aria-label="Faster">+</button></span>
<button id="full" aria-pressed="false" aria-label="Full screen" title="Full screen">${I.full}</button></div></div>`;
};

export const saved = () => `${top('पसंदीदा', 'Saved prayers')}<section class="wrap" id="savedlist"></section>`;
export const pujas = ({ cols }) => `${top('पूजा क्रम', 'Puja sequences')}<section class="wrap">${cols.length ? `<ul class="list">${cols.map(c => `<li><a href="/puja/${c.id}/"><span class="names"><span class="t-hi">${esc(c.name)}</span><span class="t-en" lang="en">${c.list.length} ${c.list.length === 1 ? 'prayer' : 'prayers'}</span></span><span class="tag">${c.daily ? 'Daily puja' : ''}</span></a></li>`).join('')}</ul>` : '<p class="empty">No puja sequences yet.</p>'}
<p class="links"><a href="/manage/puja/new">Make a new sequence</a></p></section>`;
export const puja = ({ col }) => `${top(col.name, `${col.list.length} ${col.list.length === 1 ? 'prayer' : 'prayers'} in order`, col.list.length ? `<a class="btn" href="${itemUrl(col.list[0])}?puja=${col.id}">शुरू करें <span lang="en">Start</span></a>` : '')}
<section class="wrap">${col.list.length ? `<ol class="list num">${col.list.map(i => row(i, i.type_hi, `${itemUrl(i)}?puja=${col.id}`)).join('')}</ol>` : '<p class="empty">This sequence is empty.</p>'}
<p class="links"><a href="/puja/">All puja sequences</a><a href="/manage/puja/${col.id}">Change or reorder</a></p></section>`;

export const settings = ({ user }) => `${top('सेटिंग', 'Settings')}
<section class="wrap narrow"><h2>Reading</h2>${prefs()}
<h2>Without internet</h2><p>Prayers you open are kept on this device by themselves. You can also keep all of them now. Audio always needs internet.</p>
<button class="btn" id="saveall">Save all prayers on this device</button><p id="saveall-note" class="soft" role="status"></p>
<h2>Your account</h2>${user ? `<p>You are logged in. Favourites, reading position and these settings are the same on every device where you log in.</p>
<p class="links"><a href="/manage">Manage prayers</a><a href="/manage/puja">Puja sequences</a><a href="/manage/site">Privacy and backup</a></p>
<form method="post" action="/logout" data-logout><button class="link">Log out and remove saved copies from this device</button></form>`
    : '<p>Favourites and settings are kept on this device only.</p><p class="links"><a href="/login?next=/settings/">Log in to add or edit</a></p>'}</section>`;
export const offline = () => `${top('इंटरनेट नहीं है', 'You are offline')}<section class="wrap"><p>यह पेज इस डिवाइस पर नहीं है। <span lang="en">This page is not saved on this device. These are:</span></p><div id="offlinelist"></div></section>`;
export const notFound = () => `${top('पेज नहीं मिला', 'Page not found')}<section class="wrap"><p class="links"><a href="/">मुख्य पेज पर जाएँ <span lang="en">Go to the home page</span></a></p></section>`;

// Adding and editing (needs the password)
const msg = (text, bad) => text ? `<p class="msg${bad ? ' bad' : ''}" role="${bad ? 'alert' : 'status'}">${esc(text)}</p>` : '';

export const login = ({ error, ready, isPrivate }) => `<section class="wrap narrow login"><p class="flame">${I.puja}</p><h1>${SITE.hi}</h1><p>${isPrivate ? 'This is a private prayer book. Log in to open it.' : 'Enter the password to add or change prayers.'}</p>${msg(error, true)}
${ready ? `<form method="post" class="form"><label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label><button class="btn">Log in</button></form>`
    : '<p>No password is set yet. In the project folder, run <code>npm run set-password</code>, then reload this page.</p>'}</section>`;

export const adminList = ({ items, note }) => `<section class="wrap"><div class="row"><h1>Prayers</h1><a class="btn" href="/add">Add new</a></div>${msg(note)}
<input id="filter" type="search" aria-label="Filter prayers" placeholder="Filter by name, god, type or tag">
<ul class="rows">${items.map(i => `<li><a href="/edit/${i.id}"><strong>${esc(i.title_hi)}</strong><span>${esc(i.title_en)}</span><small>${esc(i.god_en)} · ${esc(i.type_en)}${hasAudio(i) ? ' · ♪ audio' : ' · no audio'}${i.tags ? ` · ${esc(i.tags)}` : ''}${i.published ? '' : ' · <b>Draft</b>'}</small></a></li>`).join('')}</ul></section>`;

const opts = (arr, sel) => arr.map(c => `<option value="${c.id}"${c.id === Number(sel) ? ' selected' : ''}>${esc(c.hi)} · ${esc(c.en)}</option>`).join('');
export const adminForm = ({ i, gods, types, files = [], error, note }) => `<section class="wrap narrow"><h1>${i.id ? 'Edit prayer' : 'Add a prayer'}</h1>${msg(error, true)}${msg(note)}
<form method="post" enctype="multipart/form-data" class="form" id="itemform" action="${i.id ? `/edit/${i.id}` : '/add'}">
<label>Title<input name="title_hi" value="${esc(i.title_hi)}" required maxlength="200" placeholder="श्री हनुमान चालीसा"></label>
<label>Title in English (optional)<input name="title_en" value="${esc(i.title_en)}" maxlength="200" placeholder="Shri Hanuman Chalisa"></label>
<div class="two"><label>God<select name="god_id">${opts(gods, i.god_id)}</select></label><label>Category<select name="type_id">${opts(types, i.type_id)}</select></label>
<label>Language<select name="language">${LANGUAGES.map(l => `<option${l === (i.language || 'Hindi') ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label>Written by (optional)<input name="author" value="${esc(i.author)}" maxlength="200"></label></div>
<p class="hint">Leave an empty line between verses. Start a line with # to make it a heading, such as # दोहा.</p>
<label>Lyrics<textarea name="lyrics_hi" rows="14">${'\n' + esc(i.lyrics_hi)}</textarea></label>
<div class="field"><div class="row"><label for="len">Lyrics in English letters (optional)</label><button type="button" class="link" id="fill">Make a draft from the lyrics</button></div><textarea id="len" name="lyrics_en" rows="14">${'\n' + esc(i.lyrics_en)}</textarea></div>
<p class="hint">The draft is made by simple spelling rules. Check it line by line before you save.</p>
<label>Meaning in English (optional)<textarea name="meaning" rows="5">${'\n' + esc(i.meaning)}</textarea></label>
<label>Tags (optional)<input name="tags" value="${esc(i.tags)}" maxlength="300" placeholder="diwali, evening, jain"></label>
<fieldset><legend>Audio</legend>
<label>YouTube link<input name="youtube" value="${esc(i.youtube)}" inputmode="url" placeholder="https://www.youtube.com/watch?v=..."></label>
<label>${i.audio ? 'Replace the MP3' : 'MP3 file'}<input type="file" name="mp3" accept=".mp3,audio/mpeg"></label>
<p class="hint">Up to 40 MB. Before opening the site to the public, keep only recordings you made or have permission to share.</p>
${i.audio ? `<audio controls preload="none" src="/media/${esc(i.audio)}"></audio><label class="check"><input type="checkbox" name="remove_audio" value="1"> Remove the current MP3</label>` : ''}
<label>Credit (optional)<input name="credit" value="${esc(i.credit)}" maxlength="300" placeholder="Singer or source"></label></fieldset>
<fieldset><legend>Pictures and PDF</legend><label>Add files<input type="file" name="files" multiple accept=".pdf,.jpg,.jpeg,.png,.webp"></label><p class="hint">PDF, JPG, PNG or WebP, up to 10 MB each.</p>
${files.map(f => `<label class="check"><input type="checkbox" name="remove_file" value="${f.id}"> Remove ${esc(f.name)}</label>`).join('')}</fieldset>
<label class="check"><input type="checkbox" name="published" value="1"${i.published ? ' checked' : ''}> Show in the library (untick to keep a draft)</label>
<div class="row"><button class="btn" data-save>Save</button><button class="btn quiet" formaction="/manage/preview" formtarget="_blank">Preview</button>${i.id && i.published ? `<a href="${itemUrl(i)}">Open prayer</a>` : ''}</div></form>
${i.id ? `<form method="post" action="/delete/${i.id}" data-confirm="Delete this prayer and its files? This cannot be undone."><button class="link danger">Delete this prayer</button></form>` : ''}</section>`;

export const adminPujas = ({ cols, note }) => `<section class="wrap"><div class="row"><h1>Puja sequences</h1><a class="btn" href="/manage/puja/new">Add new</a></div>${msg(note)}
<ul class="rows">${cols.map(c => `<li><a href="/manage/puja/${c.id}"><strong>${esc(c.name)}</strong><small>${c.list.length} prayers${c.daily ? ' · <b>Daily puja</b>' : ''}</small></a></li>`).join('')}</ul></section>`;

const seqRow = (id, text) => `<li><input type="hidden" name="item" value="${id}"><span>${esc(text)}</span><button type="button" value="up" aria-label="Move up">↑</button><button type="button" value="down" aria-label="Move down">↓</button><button type="button" value="remove" aria-label="Remove">×</button></li>`;
export const adminPuja = ({ col, items, error }) => `<section class="wrap narrow"><h1>${col.id ? 'Change sequence' : 'New sequence'}</h1>${msg(error, true)}
<form method="post" class="form"><label>Name<input name="name" value="${esc(col.name)}" required maxlength="100" placeholder="शाम की आरती"></label>
<div><b>Prayers in order</b><ol id="seq">${col.list.map(i => seqRow(i.id, `${i.title_hi} · ${i.title_en}`)).join('')}</ol><p id="seqempty" class="hint"${col.list.length ? ' hidden' : ''}>No prayers yet. Choose one below.</p></div>
<template id="seqrow">${seqRow('', '')}</template>
<label>Add a prayer<select id="addprayer"><option value="">Choose…</option>${items.map(i => `<option value="${i.id}">${esc(i.title_hi)} · ${esc(i.title_en)}</option>`).join('')}</select></label>
<label class="check"><input type="checkbox" name="daily" value="1"${col.daily ? ' checked' : ''}> Use as my daily puja (the button on the home page)</label>
<div class="row"><button class="btn">Save</button>${col.id ? `<a href="/puja/${col.id}/">Open</a>` : ''}</div></form>
${col.id ? '<form method="post" data-confirm="Delete this sequence? The prayers in it are kept."><input type="hidden" name="delete" value="1"><button class="link danger">Delete this sequence</button></form>' : ''}</section>`;

const catRow = (c, kind) => `<form method="post" action="/manage/categories" class="cat"><input type="hidden" name="kind" value="${kind}">${c ? `<input type="hidden" name="id" value="${c.id}">` : ''}
<label>Hindi<input name="hi" value="${esc(c?.hi)}" required maxlength="60"></label><label>English<input name="en" value="${esc(c?.en)}" required maxlength="60"></label>
${kind === 'god' ? `<label>Colour<input type="color" name="color" value="${esc(c?.color || '#7a1710')}"></label>` : ''}<label>Order<input type="number" name="pos" value="${c?.pos ?? 99}" min="0" max="999"></label>
<button class="btn">${c ? 'Save' : 'Add'}</button>${c && !c.n ? '<button class="link danger" name="delete" value="1" formnovalidate>Delete</button>' : ''}</form>`;
export const adminCats = ({ gods, types, error, note }) => `<section class="wrap"><h1>Gods and types</h1>${msg(error, true)}${msg(note)}
<p class="hint">Lower order numbers come first. Choose dark colours, because the letter on them is white. Only empty ones can be deleted.</p>
<h2>Gods</h2>${gods.map(g => catRow(g, 'god')).join('')}<h3>Add a god</h3>${catRow(null, 'god')}
<h2>Types</h2>${types.map(t => catRow(t, 'type')).join('')}<h3>Add a type</h3>${catRow(null, 'type')}</section>`;

export const adminSite = ({ isPrivate, error, note }) => `<section class="wrap narrow"><h1>Privacy and backup</h1>${msg(error, true)}${msg(note)}
<h2>Who can open the website</h2><form method="post" class="form">
<label class="check"><input type="radio" name="private" value="1"${isPrivate ? ' checked' : ''}> Only me. Everything needs the password.</label>
<label class="check"><input type="radio" name="private" value="0"${isPrivate ? '' : ' checked'}> Anyone can read and listen. Only I can change things.</label>
<p class="hint">Before choosing "Anyone", remove recordings, pictures and PDFs you do not have permission to share. A WhatsApp button appears on every prayer.</p>
<div><button class="btn">Save</button></div></form>
<h2>Backup</h2><p>The backup file holds all prayers, categories, puja sequences, favourites and settings. MP3s, pictures and PDFs are not inside it. To keep those, copy the <code>data/uploads</code> folder.</p>
<p><a class="btn" href="/manage/backup.json" download>Download backup</a></p>
<h2>Restore</h2><form method="post" action="/manage/restore" enctype="multipart/form-data" class="form" data-confirm="Replace everything in the library with this backup?">
<label>Backup file<input type="file" name="backup" accept=".json,application/json" required></label><p class="hint">This replaces the whole library. A copy of the current one is first kept in <code>data/backups</code>.</p><div><button class="btn">Restore</button></div></form></section>`;
