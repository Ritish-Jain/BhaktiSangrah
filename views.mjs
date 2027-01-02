// The HTML of every page.
export const SITE = { hi: 'भक्ति संग्रह', en: 'BhaktiSangrah', tagHi: 'आपकी भक्ति, आपका संग्रह', tagEn: 'Your devotion. Your collection.' };
export const LANGUAGES = ['Hindi', 'Sanskrit', 'Prakrit', 'Gujarati', 'Marathi', 'Punjabi', 'English', 'Other'];
const LANG_LABEL = { Hindi: 'हिन्दी', Sanskrit: 'संस्कृत', Prakrit: 'प्राकृत', Gujarati: 'ગુજરાતી', Marathi: 'मराठी', Punjabi: 'ਪੰਜਾਬੀ', English: 'Original', Other: 'मूल' };
const LANG_CODE = { Hindi: 'hi', Sanskrit: 'sa', Prakrit: 'pra', Gujarati: 'gu', Marathi: 'mr', Punjabi: 'pa', English: 'en' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const itemUrl = i => `/${i.god_slug}/${i.slug}/`;
export const youtubeId = s => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(s || '')?.[1] || '';
const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
export const initial = s => seg.segment(s)[Symbol.iterator]().next().value?.segment || '';

const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const I = {
  home: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
  book: ic('<path d="M12 6C9.500 4.500 6.500 4 3 4.500V19c3.500-.500 6.500 0 9 1.500 2.500-1.500 5.500-2 9-1.500V4.500C17.500 4 14.500 4.500 12 6zM12 6v14"/>'),
  prev: ic('<path d="M14.500 5.500L8 12l6.500 6.500"/>'),
  next: ic('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  heart: ic('<path d="M12 20C6 15.700 3 12.700 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.700-3 6.700-9 11z"/>'),
  clock: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'),
  full: ic('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  sound: ic('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>'),
  mala: ic('<circle cx="12" cy="10" r="6.500" stroke-dasharray="0 3.400" stroke-width="3"/><path d="M12 16.500v4M10.500 21h3"/>'),
  gear: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
};

export function page({ title, desc = '', body, canonical, share, channel, maker, reader, view, nav, noindex }) {
  const link = (href, icon, text, key) => `<a href="${href}"${nav === key ? ' aria-current="page"' : ''}>${icon}<span>${text}</span></a>`;
  const main = [link('/', I.home, 'Home', 'home'), link('/library/', I.book, 'Library', 'library'), link('/jap/', I.mala, 'Jap', 'jap'), link('/saved/', I.heart, 'Saved', 'saved'), link('/recent/', I.clock, 'Recent', 'recent')].join('');
  return `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${reader ? 'article' : 'website'}"><meta property="og:site_name" content="${SITE.hi} ${SITE.en}"><meta property="og:locale" content="hi_IN">
${canonical ? `<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">` : ''}
${share ? `<meta property="og:image" content="${esc(share)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">` : ''}`}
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
<a class="skip" href="#main">सीधे पाठ पर जाएँ <span lang="en">Skip to content</span></a>
<header class="bar"><div class="wrap">
<a class="brand" href="/">${SITE.hi}</a>
<nav class="mainnav" aria-label="Main">${main}</nav>
${nav === 'settings' ? '<a class="icon" id="closesettings" href="/" aria-label="सेटिंग बंद करें Close settings">✕</a>' : `<a class="icon" href="/settings/" aria-label="Settings">${I.gear}</a>`}
</div></header>
<main id="main" tabindex="-1">${body}</main>
${channel || maker ? `<footer class="wrap foot">${channel ? `<p>YouTube पर भजन, जाप और हनुमान चालीसा का अर्थ: <a href="${esc(channel.url)}" target="_blank" rel="noopener">${esc(channel.name)}</a></p>` : ''}${maker ? `<p>बनाया <span lang="en">Made by</span> ${esc(maker.name)}${links(maker)}</p>` : ''}</footer>` : ''}
</body>
</html>
`;
}

// The god's picture, or the first letter of the name when there is no picture
const emblem = (name, color, icon) => `<span class="emblem" style="--god:${esc(color)}" aria-hidden="true">${icon ? `<img src="${esc(icon)}" alt="" width="46" height="46">` : esc(initial(name))}</span>`;
const row = (i, tag) => `<li><a href="${itemUrl(i)}">${emblem(i.god_hi, i.color, i.icon)}
<span class="names"><span class="t-hi">${esc(i.title_hi)}</span><span class="t-en" lang="en">${esc(i.title_en)}</span></span><span class="tag">${esc(tag)}${i.youtube.length || i.song ? ' <span title="Video or recording">♪</span>' : ''}</span></a></li>`;
const list = (items, tag = i => i.type_hi) => `<ul class="list">${items.map(i => row(i, tag(i))).join('')}</ul>`;
const heading = (hi, en) => `<h2>${esc(hi)} <span lang="en">${esc(en)}</span></h2>`;
const top = (hi, en, extra = '') => `<div class="top wrap"><h1>${esc(hi)}</h1><p lang="en">${esc(en)}</p>${extra}</div>`;
const searchBox = '<input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="खोजें Search" placeholder="Search a name, a line or a meaning…">';
const typeLinks = types => `<ul class="types">${types.map(t => `<li><a href="/${t.slug}/">${esc(t.hi)} <span lang="en">${esc(t.en)}</span></a></li>`).join('')}<li><a href="/saved/">पसंदीदा <span lang="en">Favourites</span></a></li></ul>`;
const godLinks = gods => `<ul class="gods">${gods.map(g => `<li><a href="/${g.slug}/">${emblem(g.hi, g.color, g.icon)}<span class="names"><span class="t-hi">${esc(g.hi)}</span><span class="t-en" lang="en">${esc(g.en)}</span></span></a></li>`).join('')}</ul>`;

export const home = ({ gods, types, channel }) => `<div class="cover wrap"><h1>${SITE.hi}</h1><p>${SITE.tagHi}</p><p lang="en">${SITE.tagEn}</p>${searchBox}</div>
<section id="results" class="wrap" aria-live="polite" hidden></section>
<div id="browse">
<section class="wrap">${heading('देवी-देवता', 'By god')}${godLinks(gods)}</section>
<section class="wrap">${heading('संग्रह', 'Library')}${typeLinks(types)}</section>
${channel ? `<section class="wrap videos">${heading('वीडियो', 'Videos')}<p>${esc(channel.name)}, YouTube पर <span lang="en">on YouTube</span></p>
<ul class="plain">${channel.playlists.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">▶ ${esc(l.hi)} <span lang="en">${esc(l.en)}</span></a></li>`).join('')}
<li><a href="${esc(channel.url)}" target="_blank" rel="noopener">सारे वीडियो <span lang="en">All videos</span></a></li></ul></section>` : ''}
</div>`;

export const library = ({ types, gods, items }) => `${top('संग्रह', `Library · ${items.length} prayers`, searchBox)}
<section id="results" class="wrap" aria-live="polite" hidden></section>
<div id="browse"><section class="wrap" aria-label="Types">${typeLinks(types)}</section>
${types.map(t => `<section class="wrap">${heading(t.hi, t.en)}${list(items.filter(i => i.type_id === t.id), i => i.god_hi)}</section>`).join('\n')}</div>`;

export const category = (cat, groups, items) => {
  const own = cat.kind === 'god' ? 'god_id' : 'type_id', by = cat.kind === 'god' ? 'type_id' : 'god_id';
  const mine = items.filter(i => i[own] === cat.id || (cat.kind === 'god' && i.also.includes(cat.id)));
  return (cat.kind === 'god' ? `<div class="top wrap godtop">${emblem(cat.hi, cat.color, cat.icon)}<div><h1>${esc(cat.hi)}</h1><p lang="en">${esc(cat.en)}</p></div></div>` : top(cat.hi, cat.en)) + (mine.length ? groups.filter(g => mine.some(i => i[by] === g.id))
    .map(g => `<section class="wrap">${heading(g.hi, g.en)}${list(mine.filter(i => i[by] === g.id), () => '')}</section>`).join('')
    : '<section class="wrap"><p class="empty">जल्द आ रहा है। <span lang="en">Nothing here yet.</span></p></section>');
};

// Reading settings
const step = (k, label, less, more) => `<div class="pref"><span>${label} <output data-show="${k}"></output></span><span class="seg"><button type="button" data-step="${k}" data-by="-1" aria-label="${less}">−</button><button type="button" data-step="${k}" data-by="1" aria-label="${more}">+</button></span></div>`;
const prefs = () => `<div class="pref themes" role="group" aria-label="Theme">${[['cream', 'Traditional'], ['dark', 'Dark'], ['minimal', 'Minimal'], ['granth', 'Granth']].map(([v, t]) => `<button type="button" data-choice="theme" data-default="cream" value="${v}" data-theme="${v}">${t}</button>`).join('')}</div>
${step('size', 'Text size', 'Smaller text', 'Larger text')}${step('lead', 'Line spacing', 'Less line spacing', 'More line spacing')}
<label class="pref"><span>Keep screen awake while reading</span><input type="checkbox" id="awake"></label>`;

const verses = (text, marked = []) => text.trim().split(/\n\s*\n/).map(b => {
  const ls = b.split('\n').map(l => l.trim()).filter(Boolean);
  const heads = ls.filter(l => l.startsWith('#')), rest = ls.filter(l => !l.startsWith('#'));
  return heads.map(h => `<h3>${esc(h.replace(/^#+\s*/, ''))}</h3>`).join('') + (rest.length ? `<p>${rest.map(l => `<span${marked.includes(l) ? ' class="fixed"' : ''}>${esc(l)}</span>`).join('\n')}</p>` : '');
}).join('\n');

export const reader = (i, { prev, next } = {}) => {
  const label = LANG_LABEL[i.language] || LANG_LABEL.Hindi;
  const views = [...(i.lyrics_hi ? [['hi', label]] : []), ...(i.lyrics_en ? [['en', 'English']] : []), ...(i.meaning.length ? [['meaning', 'Meaning']] : [])];
  // Small previous and next buttons at the top; one that has no prayer stays in place, greyed
  const hop = (x, k, icon, hi, en) => x ? `<a class="icon" data-hop="${k}" data-say="${hi} ${en}" href="${itemUrl(x)}" aria-label="${hi} ${en}: ${esc(x.title_hi)}" title="${en}: ${esc(x.title_en)}">${icon}</a>` : `<span class="icon off" data-hop="${k}" data-say="${hi} ${en}" aria-hidden="true">${icon}</span>`;
  const step = (x, cls, hi, en) => x ? `<a class="${cls}" href="${itemUrl(x)}"><small>${hi} <span lang="en">${en}</span></small>${esc(x.title_hi)}</a>` : '';
  return `<div class="top wrap title"><div class="line"><a class="back" href="/${i.god_slug}/">${esc(i.god_hi)}</a>
<span class="icons">${hop(prev, 'prev', I.prev, 'पिछला पाठ', 'Previous prayer')}${hop(next, 'next', I.next, 'अगला पाठ', 'Next prayer')}<button id="fav" class="icon" aria-pressed="false" aria-label="पसंदीदा Favourite" title="Favourite">${I.heart}</button></span></div>
<h1>${esc(i.title_hi)}</h1><p lang="en">${esc(i.title_en)}${i.author ? ` · ${esc(i.author)}` : ''}</p>
<button id="resume" class="btn" hidden>जहाँ छोड़ा था वहीं से पढ़ें <span lang="en">Continue</span></button></div>
<div class="wrap tools">
${views.length > 1 ? `<div class="seg" role="group" aria-label="Language">${views.map(([v, t]) => `<button type="button" data-lang="${v}" aria-pressed="${v === views[0][0]}">${esc(t)}</button>`).join('')}</div>` : ''}
<div class="seg" role="group" aria-label="Text size"><button type="button" data-step="size" data-by="-1" aria-label="छोटे अक्षर Smaller text">A−</button><button type="button" data-step="size" data-by="1" aria-label="बड़े अक्षर Larger text">A+</button></div></div>
${i.changes.length || i.note ? `<details class="wrap fixes" id="sudhar"><summary>${i.changes.length ? `${i.changes.length} पंक्तियों में सुधार <span lang="en">${i.changes.length} corrected lines</span>` : 'टिप्पणी <span lang="en">Note</span>'}</summary>
${i.changes.length ? `<ol>${i.changes.map(c => `<li><p><small>प्रचलित <span lang="en">Usual</span></small> ${esc(c.old)}<span lang="hi-Latn">${esc(c.oldEn)}</span></p><p class="now-line"><small>सुधरा हुआ <span lang="en">Corrected</span></small> ${esc(c.now)}<span lang="hi-Latn">${esc(c.nowEn)}</span></p>${c.why ? `<p class="why">${esc(c.why)}<span lang="en">${esc(c.whyEn)}</span></p>` : ''}</li>`).join('')}</ol>` : ''}
${i.note ? `<p class="why">${esc(i.note.hi)}<span lang="en">${esc(i.note.en)}</span></p>` : ''}</details>` : ''}
<article class="wrap lyrics" data-id="${i.id}" data-voice="${esc(JSON.stringify(Object.fromEntries(Object.entries(i.voice || {}).map(([k, x]) => [k, { u: x.u, s: x.s }]))))}">
${i.lyrics_hi ? `<section class="hi" lang="${LANG_CODE[i.language] || 'hi'}" aria-label="${esc(label)}">${verses(i.lyrics_hi, i.changes.map(c => c.now))}</section>` : ''}
${i.lyrics_en ? `<section class="en" lang="hi-Latn" aria-label="English">${verses(i.lyrics_en, i.changes.map(c => c.nowEn))}</section>` : ''}
${i.meaning.length ? `<section class="meaning" lang="hi" aria-label="अर्थ Meaning">${i.meaning.map(m => `<div>${m.verse.length ? `<p class="verse" lang="${LANG_CODE[i.language] || 'hi'}">${m.verse.map(l => `<span>${esc(l)}</span>`).join('\n')}</p>` : ''}${m.lines.map(l => `<p${l.hi ? '' : ' lang="en"'}>${esc(l.text)}</p>`).join('')}${m.video ? `<p class="vid"><a href="https://www.youtube.com/shorts/${m.video}" target="_blank" rel="noopener">▶ इसका अर्थ वीडियो में <span lang="en">Watch the meaning</span></a></p>` : ''}</div>`).join('\n')}</section>` : ''}
</article>
<div class="after">
${i.youtube.length || i.song ? `<section class="wrap audio" id="listen">${heading('सुनें', 'Listen')}
${i.song ? `<audio id="song" controls${i.song.loop ? " loop" : ""} preload="none" src="${i.song.u}"${i.song.loop ? ` data-loop="${i.song.loop}"` : ''} data-by="${esc(i.song.by)}" aria-label="${esc(i.song.by)}"></audio>${i.song.loop ? `
<button type="button" class="btn" id="songloop" aria-pressed="false" hidden>▶ चलाएँ <span lang="en">Play</span></button>` : ''}
<p class="soft"><a href="${esc(i.song.from)}" target="_blank" rel="noopener">${esc(i.song.by.endsWith(', ' + i.song.licence.replace(/^©\s*/, '')) ? i.song.by.slice(0, i.song.by.lastIndexOf(', ')) : i.song.by)}</a> · <a href="${esc(i.song.terms)}" target="_blank" rel="noopener license">${esc(i.song.licence)}</a></p>
<p class="soft" id="songnote" role="status" hidden></p>` : ''}
${i.youtube.map((id, n) => `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(i.title_en)}${n ? ` ${n + 1}` : ''}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">YouTube पर खोलें <span lang="en">Open in YouTube</span></a></p>`).join('')}</section>` : ''}
<nav class="wrap steps" aria-label="More prayers">${step(prev, 'prev', '← पिछला', 'Previous')}${step(next, 'next', 'अगला →', 'Next')}</nav>
<p class="wrap links"><a href="/library/">Back to library</a><a id="wa" target="_blank" rel="noopener" href="https://wa.me/" data-path="${itemUrl(i)}" data-title="${esc(`${i.title_hi} | ${i.title_en}`)}">Share on WhatsApp</a></p>
</div>
<div class="controls" role="group" aria-label="Reading controls"><p class="wrap" id="speaknote" role="status" hidden></p>
<div class="wrap counter" id="counter" role="group" aria-label="आज कितनी बार पढ़ा Times read today" hidden>
<button type="button" class="btn ghost" id="tallyless" aria-label="एक कम करें One less">−1</button>
<button type="button" id="tally"><output id="tallyn">0</output><span>आज <span lang="en">today</span></span></button>
<button type="button" class="btn ghost" id="tallyreset" aria-label="गिनती 0 करें Reset">0 करें</button>
<button type="button" class="btn ghost" id="tallyclose" aria-label="बंद करें Close">✕</button></div>
<div class="wrap">
<button id="count" aria-expanded="false" aria-controls="counter" aria-label="गिनती Count" title="गिनती Count">${I.mala}<b id="countn" hidden></b></button>
<button id="speak" aria-pressed="false" hidden>${I.sound}<span>Listen</span></button>
<button id="play" aria-pressed="false"><b aria-hidden="true">▶</b> <span>Auto-scroll</span></button>
<span class="seg speed"><button data-step="speed" data-by="-1" aria-label="Slower">−</button><output data-show="speed" aria-label="Speed"></output><button data-step="speed" data-by="1" aria-label="Faster">+</button></span>
<span class="seg vspeed"><button data-step="voice" data-by="-1" aria-label="धीमी आवाज़ Slower voice">−</button><output data-show="voice" aria-label="Voice speed"></output><button data-step="voice" data-by="1" aria-label="तेज़ आवाज़ Faster voice">+</button></span>
<button id="full" aria-pressed="false" aria-label="Full screen" title="Full screen">${I.full}</button></div></div>`;
};

// Jap counter: a tap is one bead. The count is kept on this device.
export const jap = () => `${top('जाप', 'Jap counter')}
<section class="wrap jap"><button type="button" id="bead"><output id="japcount">0</output><span>छूकर गिनें <span lang="en">Tap to count</span></span></button>
<p id="japinfo" aria-live="polite"></p>
<div class="japtools"><button type="button" class="btn ghost" id="japless" aria-label="एक कम करें One less">−1</button><button type="button" class="btn ghost" id="japreset">0 करें <span lang="en">Reset</span></button></div>
<div class="pref"><span>माला में मनके <span lang="en">Beads in a mala</span></span><span class="seg" role="group" aria-label="Beads in a mala">${[108, 54, 27, 21, 11].map(n => `<button type="button" data-choice="mala" data-default="108" value="${n}">${n}</button>`).join('')}</span></div>
<label class="pref"><span>माला पूरी होने पर घंटी <span lang="en">Bell after each mala</span></span><input type="checkbox" id="bell" checked></label>
<p class="soft">गिनती इसी डिवाइस पर रहती है। <span lang="en">The count is kept on this device, also after closing the page.</span></p></section>`;

export const recent = () => `${top('हाल में पढ़ा', 'Recently read')}<section class="wrap" id="recent"></section>`;
export const saved = () => `${top('पसंदीदा', 'Saved prayers')}
<div class="wrap" id="savedbar" hidden><a class="btn" id="startsaved">शुरू करें <span lang="en">Start</span></a><span id="savedcount" lang="en"></span></div>
<section class="wrap"><ul class="list num" id="savedlist"></ul><p class="empty" id="savedempty" hidden>अभी कुछ नहीं है। <span lang="en">Nothing saved yet. Add prayers below.</span></p>
<p class="soft">क्रम बदलने के लिए ≡ को पकड़कर खींचें। <span lang="en">Drag ≡ to change the order.</span></p></section>
<section class="wrap">${heading('पाठ जोड़ें', 'Add prayers')}<input id="pick" type="search" autocomplete="off" aria-label="खोजें Search" placeholder="Search aarti, bhajan, mantra…"><ul class="list" id="picklist"></ul></section>`;

const links = m => m.links.map(l => ` · <a href="${esc(l.url)}" target="_blank" rel="noopener me">${esc(l.name)}</a>`).join('');
export const settings = (maker) => `${top('सेटिंग', 'Settings')}
<section class="wrap narrow"><h2>Reading</h2>${prefs()}
<h2>फ़ोन पर ऐप <span lang="en">Put it on your home screen</span></h2>
<div id="install"><p>Opens like an app, with its own icon.</p>
<button class="btn" id="installnow" hidden>Add to home screen</button>
<div data-phone="iphone"><h3>iPhone, iPad</h3><ol><li>Open this website in Safari.</li><li>Tap Share <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 6.5 12 3l4 3.5M8 10H5v11h14V10h-3"/></svg>. If you do not see it, tap ••• first.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol></div>
<div data-phone="android"><h3>Android</h3><ol><li>Open this website in Chrome.</li><li>Tap the three dots ⋮ at the top right.</li><li>Tap <b>Add to Home screen</b>, then <b>Install</b> or <b>Add</b>.</li></ol></div></div>
<p id="installed" hidden>यह ऐप आपके फ़ोन पर है। <span lang="en">It is on your home screen.</span></p>
<h2>Without internet</h2><p>Prayers you open are kept on this device by themselves. You can also keep all of them now. Videos always need internet.</p>
<button class="btn" id="saveall">Save all prayers on this device</button><p id="saveall-note" class="soft" role="status"></p>
<p class="soft">Favourites and settings are kept on this device only.</p>
<h2>पाठ जोड़ें <span lang="en">Add a prayer</span></h2>
<form id="ask"><label for="askname">नाम <span lang="en">Name of the prayer</span></label><input id="askname" autocomplete="off" placeholder="जैसे: शिव चालीसा" maxlength="120">
<label for="asklink">लिंक <span lang="en">Link, if you have one (YouTube or a page)</span></label><input id="asklink" type="url" inputmode="url" autocomplete="off" placeholder="https://" maxlength="500">
<input name="website" id="askweb" tabindex="-1" autocomplete="off" aria-hidden="true" class="trap">
<button class="btn">भेजें <span lang="en">Send</span></button><p id="ask-note" class="soft" role="status">हम इसे देखकर वेबसाइट पर जोड़ेंगे। <span lang="en">We will look at it and add it to the website.</span></p></form>${maker ? `
<h2>परिचय <span lang="en">About</span></h2>
<p>भक्ति संग्रह ${esc(maker.name)} ने बनाया है, ताकि आरती, चालीसा, भजन और मंत्र सही शब्दों और सरल अर्थ के साथ फ़ोन पर हमेशा पास रहें। <span lang="en">BhaktiSangrah is made by ${esc(maker.name)}, so that prayers are always at hand on your phone, with the right words and a simple meaning. It is free, with no ads.</span></p>
<p class="links">${maker.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener me">${esc(l.name)}</a>`).join(' ')}</p>` : ''}</section>`;
export const offline = () => `${top('इंटरनेट नहीं है', 'You are offline')}<section class="wrap"><p>यह पेज इस डिवाइस पर नहीं है। <span lang="en">This page is not saved on this device. These are:</span></p><div id="offlinelist"></div></section>`;
export const notFound = () => `${top('पेज नहीं मिला', 'Page not found')}<section class="wrap"><p class="links"><a href="/">मुख्य पेज पर जाएँ <span lang="en">Go to the home page</span></a></p></section>`;

