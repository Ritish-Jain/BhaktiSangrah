// The HTML of every page.
export const SITE = { hi: 'भक्ति संग्रह', en: 'BhaktiSangrah', tagHi: 'आपकी भक्ति, आपका संग्रह', tagEn: 'Your devotion. Your collection.' };
export const LANGUAGES = ['Hindi', 'Sanskrit', 'Prakrit', 'Gujarati', 'Marathi', 'Punjabi', 'English', 'Other'];
const LANG_LABEL = { Hindi: 'हिन्दी', Sanskrit: 'संस्कृत', Prakrit: 'प्राकृत', Gujarati: 'ગુજરાતી', Marathi: 'मराठी', Punjabi: 'ਪੰਜਾਬੀ', English: 'Original', Other: 'मूल' };
const LANG_CODE = { Hindi: 'hi', Sanskrit: 'sa', Prakrit: 'pra', Gujarati: 'gu', Marathi: 'mr', Punjabi: 'pa', English: 'en' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const itemUrl = i => `/${i.god_slug}/${i.slug}/`;
export const pujaUrl = (c, i) => `/puja/${c.slug}/${i.slug}/`;
export const youtubeId = s => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(s || '')?.[1] || '';
const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
export const initial = s => seg.segment(s)[Symbol.iterator]().next().value?.segment || '';

const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const I = {
  home: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
  book: ic('<path d="M12 6C9.500 4.500 6.500 4 3 4.500V19c3.500-.500 6.500 0 9 1.500 2.500-1.500 5.500-2 9-1.500V4.500C17.500 4 14.500 4.500 12 6zM12 6v14"/>'),
  heart: ic('<path d="M12 20C6 15.700 3 12.700 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.700-3 6.700-9 11z"/>'),
  puja: ic('<path d="M12 3c2.500 3 3.500 4.700 3.500 6.500a3.500 3.500 0 0 1-7 0C8.500 7.700 9.500 6 12 3zM3 15h18c-1 4-4.500 6-9 6s-8-2-9-6z"/>'),
  full: ic('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  add: ic('<path d="M4 6h16M4 12h9M4 18h9M18 13v8M14 17h8"/>'),
  gear: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
};

export function page({ title, desc = '', body, canonical, reader, view, nav, noindex }) {
  const link = (href, icon, text, key) => `<a href="${href}"${nav === key ? ' aria-current="page"' : ''}>${icon}<span>${text}</span></a>`;
  const main = [link('/', I.home, 'Home', 'home'), link('/library/', I.book, 'Library', 'library'), link('/saved/', I.heart, 'Saved', 'saved'), link('/puja/', I.puja, 'Puja', 'puja')].join('');
  return `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}`}
<meta name="theme-color" content="#fdf8ee">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/style.css">
<script src="/assets/theme.js"></script>
<script src="/assets/app.js" defer></script>
</head>
<body class="${reader ? 'reader' : ''}"${view ? ` data-view="${view}"` : ''}>
<header class="bar"><div class="wrap">
<a class="brand" href="/">${SITE.hi}</a>
<nav class="mainnav" aria-label="Main">${main}</nav>
<a class="icon" href="/settings/"${nav === 'settings' ? ' aria-current="page"' : ''} aria-label="Settings">${I.gear}</a>
</div></header>
<main>${body}</main>
</body>
</html>
`;
}

// The god's picture, or the first letter of the name when there is no picture
const emblem = (name, color, icon) => `<span class="emblem" style="--god:${esc(color)}" aria-hidden="true">${icon ? `<img src="${esc(icon)}" alt="" width="46" height="46">` : esc(initial(name))}</span>`;
const row = (i, tag, href) => `<li><a href="${href || itemUrl(i)}">${emblem(i.god_hi, i.color, i.icon)}
<span class="names"><span class="t-hi">${esc(i.title_hi)}</span><span class="t-en" lang="en">${esc(i.title_en)}</span></span><span class="tag">${esc(tag)}${i.youtube ? ' <span title="Video">♪</span>' : ''}</span></a></li>`;
const list = (items, tag = i => i.type_hi) => `<ul class="list">${items.map(i => row(i, tag(i))).join('')}</ul>`;
const heading = (hi, en) => `<h2>${esc(hi)} <span lang="en">${esc(en)}</span></h2>`;
const top = (hi, en, extra = '') => `<div class="top wrap"><h1>${esc(hi)}</h1><p lang="en">${esc(en)}</p>${extra}</div>`;
const searchBox = '<input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="खोजें Search" placeholder="Search aarti, bhajan, mantra…">';
const typeLinks = types => `<ul class="types">${types.map(t => `<li><a href="/${t.slug}/">${esc(t.hi)} <span lang="en">${esc(t.en)}</span></a></li>`).join('')}<li><a href="/saved/">पसंदीदा <span lang="en">Favourites</span></a></li></ul>`;
const godLinks = gods => `<ul class="gods">${gods.map(g => `<li><a href="/${g.slug}/">${emblem(g.hi, g.color, g.icon)}<span class="names"><span class="t-hi">${esc(g.hi)}</span><span class="t-en" lang="en">${esc(g.en)}</span></span></a></li>`).join('')}</ul>`;

export const home = ({ gods, types, daily }) => `<div class="cover wrap"><h1>${SITE.hi}</h1><p>${SITE.tagHi}</p><p lang="en">${SITE.tagEn}</p>${searchBox}</div>
<section id="results" class="wrap" aria-live="polite" hidden></section>
<div id="browse">
${daily ? `<div class="wrap"><a class="daily" href="${daily.href}"><span class="flame">${I.puja}</span><span><strong>दैनिक पूजा शुरू करें</strong><span lang="en">Start daily puja · ${daily.n} ${daily.n === 1 ? 'prayer' : 'prayers'}</span></span></a></div>` : ''}
<section class="wrap mine">${heading('मेरी सूची', 'My lists')}<ul class="list" data-lists></ul><p class="links"><a href="/puja/#newlist">+ नई सूची बनाएँ <span lang="en">Make a list</span></a></p></section>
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
  return (cat.kind === 'god' ? `<div class="top wrap godtop">${emblem(cat.hi, cat.color, cat.icon)}<div><h1>${esc(cat.hi)}</h1><p lang="en">${esc(cat.en)}</p></div></div>` : top(cat.hi, cat.en)) + (mine.length ? groups.filter(g => mine.some(i => i[by] === g.id))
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

const newList = `<form class="newlist" id="newlist"><label for="newname">नई सूची का नाम <span lang="en">Name of the new list</span></label><div><input id="newname" maxlength="40" required autocomplete="off" placeholder="जैसे: सुबह की पूजा"><button class="btn plain">बनाएँ <span lang="en">Make</span></button></div></form>`;

export const reader = (i, { prev, next, seq } = {}) => {
  const label = LANG_LABEL[i.language] || LANG_LABEL.Hindi;
  const views = [...(i.lyrics_hi ? [['hi', label]] : []), ...(i.lyrics_en ? [['en', 'English']] : []), ...(i.meaning.length ? [['meaning', 'Meaning']] : [])];
  const url = x => seq ? pujaUrl(seq, x) : itemUrl(x);
  const step = (x, cls, hi, en) => x ? `<a class="${cls}" href="${url(x)}"><small>${hi} <span lang="en">${en}</span></small>${esc(x.title_hi)}</a>` : '';
  return `<div class="top wrap title"><div class="line"><a class="back" href="${seq ? `/puja/${seq.slug}/` : `/${i.god_slug}/`}">${esc(seq ? `${seq.hi} ${seq.at}/${seq.of}` : i.god_hi)}</a>
<span class="icons"><button id="addto" class="icon" aria-haspopup="dialog" aria-label="सूची में जोड़ें Add to a list" title="Add to a list">${I.add}</button><button id="fav" class="icon" aria-pressed="false" aria-label="पसंदीदा Favourite" title="Favourite">${I.heart}</button></span></div>
<h1>${esc(i.title_hi)}</h1><p lang="en">${esc(i.title_en)}${i.author ? ` · ${esc(i.author)}` : ''}</p>
<button id="resume" class="btn" hidden>जहाँ छोड़ा था वहीं से पढ़ें <span lang="en">Continue</span></button></div>
<div class="wrap tools">
${views.length > 1 ? `<div class="seg" role="group" aria-label="Language">${views.map(([v, t]) => `<button type="button" data-lang="${v}" aria-pressed="${v === views[0][0]}">${esc(t)}</button>`).join('')}</div>` : ''}
<div class="seg" role="group" aria-label="Text size"><button type="button" data-step="size" data-by="-1" aria-label="छोटे अक्षर Smaller text">A−</button><button type="button" data-step="size" data-by="1" aria-label="बड़े अक्षर Larger text">A+</button></div></div>
<article class="wrap lyrics" data-id="${i.id}">
${i.lyrics_hi ? `<section class="hi" lang="${LANG_CODE[i.language] || 'hi'}" aria-label="${esc(label)}">${verses(i.lyrics_hi)}</section>` : ''}
${i.lyrics_en ? `<section class="en" lang="hi-Latn" aria-label="English">${verses(i.lyrics_en)}</section>` : ''}
${i.meaning.length ? `<section class="meaning" lang="hi" aria-label="अर्थ Meaning">${i.meaning.map(m => `<div>${m.verse.length ? `<p class="verse" lang="${LANG_CODE[i.language] || 'hi'}">${m.verse.map(l => `<span>${esc(l)}</span>`).join('\n')}</p>` : ''}${m.lines.map(l => `<p${l.hi ? '' : ' lang="en"'}>${esc(l.text)}</p>`).join('')}</div>`).join('\n')}</section>` : ''}
</article>
<div class="after">
${i.youtube ? `<section class="wrap audio" id="listen">${heading('सुनें', 'Listen')}
<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${i.youtube}?rel=0" title="${esc(i.title_en)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p><a href="https://www.youtube.com/watch?v=${i.youtube}" target="_blank" rel="noopener">YouTube पर खोलें <span lang="en">Open in YouTube</span></a></p></section>` : ''}
<nav class="wrap steps" aria-label="More prayers">${step(prev, 'prev', '← पिछला', 'Previous')}${step(next, 'next', 'अगला →', 'Next')}
${seq && !next ? '<p class="done">पूजा सम्पन्न हुई 🙏 <span lang="en">Your puja is complete.</span></p>' : ''}</nav>
<p class="wrap links"><a href="${seq ? '/puja/' : '/library/'}">${seq ? 'All puja sequences' : 'Back to library'}</a><a id="wa" target="_blank" rel="noopener" href="https://wa.me/" data-path="${itemUrl(i)}" data-title="${esc(`${i.title_hi} | ${i.title_en}`)}">Share on WhatsApp</a></p>
</div>
<dialog id="listbox" aria-labelledby="listbox-h"><h2 id="listbox-h">सूची में जोड़ें <span lang="en">Add to a list</span></h2>
<div id="listchoices"></div>${newList}
<button type="button" class="btn" id="listclose">हो गया <span lang="en">Done</span></button></dialog>
<div class="controls" role="group" aria-label="Reading controls"><div class="wrap">
<button id="play" aria-pressed="false"><b aria-hidden="true">▶</b> <span>Auto-scroll</span></button>
<span class="seg speed"><button data-step="speed" data-by="-1" aria-label="Slower">−</button><output data-show="speed" aria-label="Speed"></output><button data-step="speed" data-by="1" aria-label="Faster">+</button></span>
<button id="full" aria-pressed="false" aria-label="Full screen" title="Full screen">${I.full}</button></div></div>`;
};

export const saved = () => `${top('पसंदीदा', 'Saved prayers')}<section class="wrap" id="savedlist"></section>`;
export const pujas = ({ cols }) => `${top('पूजा', 'Daily routine')}<section class="wrap">${heading('मेरी सूची', 'My lists')}<ul class="list" data-lists></ul>${newList}
<p class="soft" lang="en">Your lists are kept on this device only.</p></section>
<section class="wrap">${heading('तैयार पूजा क्रम', 'Ready-made')}${cols.length ? `<ul class="list">${cols.map(c => `<li><a href="/puja/${c.slug}/"><span class="names"><span class="t-hi">${esc(c.hi)}</span><span class="t-en" lang="en">${c.list.length} ${c.list.length === 1 ? 'prayer' : 'prayers'}</span></span><span class="tag">${esc(c.en)}</span></a></li>`).join('')}</ul>` : '<p class="empty">No puja sequences yet.</p>'}</section>`;
export const puja = ({ col }) => `${top(col.hi, `${col.list.length} ${col.list.length === 1 ? 'prayer' : 'prayers'} in order`, col.list.length ? `<a class="btn" href="${pujaUrl(col, col.list[0])}">शुरू करें <span lang="en">Start</span></a>` : '')}
<section class="wrap">${col.list.length ? `<ol class="list num">${col.list.map(i => row(i, i.type_hi, pujaUrl(col, i))).join('')}</ol>` : '<p class="empty">This sequence is empty.</p>'}
<p class="links"><a href="/puja/">All puja sequences</a></p></section>`;

export const myList = () => `<div id="mylist" hidden><div class="top wrap"><a class="back" href="/puja/">मेरी सूची</a><h1 id="listname"></h1><p id="listcount" lang="en"></p>
<p class="acts"><a class="btn" id="startlist">शुरू करें <span lang="en">Start</span></a><button type="button" class="btn plain" id="editlist" aria-pressed="false"></button></p></div>
<section class="wrap narrow" id="rename" hidden><label for="editname">सूची का नाम <span lang="en">Name of the list</span></label><input id="editname" maxlength="40" autocomplete="off"></section>
<section class="wrap"><ol class="list num" id="listitems"></ol><p class="empty" id="listempty" hidden>अभी कोई पाठ नहीं है। <span lang="en">Nothing here yet. Add prayers below.</span></p></section>
<section class="wrap" id="picker" hidden>${heading('पाठ जोड़ें', 'Add prayers')}<input id="pick" type="search" autocomplete="off" aria-label="खोजें Search" placeholder="Search aarti, bhajan, mantra…"><ul class="list" id="picklist"></ul>
<p class="links"><button type="button" class="btn plain" id="dellist">सूची हटाएँ <span lang="en">Delete this list</span></button></p></section></div>
<section class="wrap" id="nolist" hidden><p class="empty">यह सूची इस डिवाइस पर नहीं है। <span lang="en">This list is not on this device.</span></p><p class="links"><a href="/puja/">मेरी सूची <span lang="en">My lists</span></a></p></section>`;

export const settings = () => `${top('सेटिंग', 'Settings')}
<section class="wrap narrow"><h2>Reading</h2>${prefs()}
<h2>Without internet</h2><p>Prayers you open are kept on this device by themselves. You can also keep all of them now. Videos always need internet.</p>
<button class="btn" id="saveall">Save all prayers on this device</button><p id="saveall-note" class="soft" role="status"></p>
<p class="soft">Favourites, lists and settings are kept on this device only.</p></section>`;
export const offline = () => `${top('इंटरनेट नहीं है', 'You are offline')}<section class="wrap"><p>यह पेज इस डिवाइस पर नहीं है। <span lang="en">This page is not saved on this device. These are:</span></p><div id="offlinelist"></div></section>`;
export const notFound = () => `${top('पेज नहीं मिला', 'Page not found')}<section class="wrap"><p class="links"><a href="/">मुख्य पेज पर जाएँ <span lang="en">Go to the home page</span></a></p></section>`;

