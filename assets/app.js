const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; n.textContent = text || ''; return n; };
const signedIn = !!document.body.dataset.user;

// Favourites, reading position and settings. Every entry is {v: value, t: time}, and the newest wins when devices sync.
let state = bhakti.load();
const get = (group, key) => state[group][key]?.v;
const painters = [];
const repaint = () => { bhakti.apply(state); painters.forEach(f => f()); };
let timer;
const set = (group, key, v) => {
  state = merge(bhakti.load(), state); // another tab may have saved something
  state[group][key] = { v, t: Date.now() };
  bhakti.save(state);
  if (signedIn) { clearTimeout(timer); timer = setTimeout(sync, 2000); }
};
function merge(a, b) {
  const out = {};
  for (const g of ['favs', 'recents', 'prefs']) {
    out[g] = { ...a[g] };
    for (const [k, e] of Object.entries(b[g] || {})) if (!out[g][k] || e.t > out[g][k].t) out[g][k] = e;
  }
  return out;
}
async function sync() {
  timer = clearTimeout(timer);
  try {
    const r = await fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state), keepalive: true });
    if (!r.ok) return;
    state = merge(state, await r.json()); bhakti.save(state); repaint();
  } catch {} // offline: tried again on reconnection
}
// The first sync finishes before the reader uses the saved position, so another device's newer one is not lost
const ready = signedIn ? Promise.race([sync(), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
if (signedIn) {
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) sync(); });
}

// All prayers, for search, recently read and saved lists
let indexP;
const index = () => indexP ??= fetch('/index.json').then(r => { if (!r.ok || r.redirected) throw 0; return r.json(); }).catch(() => { indexP = undefined; return { items: [], pujas: [] }; });
const list = items => {
  const ul = el('ul', 'list');
  for (const i of items) {
    const a = el('a'); a.href = i.u;
    const em = el('span', 'emblem', i.m); em.style.setProperty('--god', i.c); em.setAttribute('aria-hidden', 'true');
    const n = el('span', 'names'); n.append(el('span', 't-hi', i.h), el('span', 't-en', i.e));
    a.append(em, n, el('span', 'tag', i.y + (i.a ? ' ♪' : '')));
    const li = el('li'); li.append(a); ul.append(li);
  }
  return ul;
};

// Search titles, lyrics and tags. Spelling is loosened so "arti" finds "aarti" and "shree" finds "shri".
const q = $('#q');
if (q) {
  const loosen = s => s.toLowerCase().normalize('NFC')
    .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/([a-z])\1+/g, '$1');
  let data;
  const search = async () => {
    data ??= (await index()).items.map(i => ({ ...i, t: loosen(`${i.h} ${i.e}`), x: loosen(i.x) }));
    if (!data.length) data = undefined;
    const words = loosen(q.value).split(/\s+/).filter(Boolean);
    $('#results').hidden = !words.length; $('#browse').hidden = !!words.length;
    if (!words.length) return;
    const score = i => words.filter(w => i.t.includes(w)).length;
    const hits = (data || []).filter(i => words.every(w => i.t.includes(w) || i.x.includes(w))).sort((a, b) => score(b) - score(a));
    $('#results').replaceChildren(hits.length ? list(hits) : el('p', 'empty', 'कुछ नहीं मिला। No matches. Try a name, a god or a line from the lyrics.'));
  };
  q.addEventListener('input', search);
  if (q.value) search();
}

// Recently read (home) and saved prayers
const recentBox = $('#recent'), savedBox = $('#savedlist');
if (recentBox) painters.push(async () => {
  const by = new Map((await index()).items.map(i => [String(i.id), i]));
  const items = Object.entries(state.recents).sort((a, b) => b[1].t - a[1].t).map(([id]) => by.get(id)).filter(Boolean).slice(0, 4);
  recentBox.hidden = !items.length;
  recentBox.querySelector('div').replaceChildren(list(items));
});
if (savedBox) painters.push(async () => {
  const by = new Map((await index()).items.map(i => [String(i.id), i]));
  const items = Object.entries(state.favs).filter(([, e]) => e.v).sort((a, b) => b[1].t - a[1].t).map(([id]) => by.get(id)).filter(Boolean);
  savedBox.replaceChildren(items.length ? list(items) : el('p', 'empty', 'अभी कुछ नहीं है। Nothing saved yet. Open a prayer and tap the heart to keep it here.'));
});

// Settings controls, and text size and speed inside the reader
const LIMITS = { size: [0.8, 2, 0.1, 1], lead: [1.4, 2.6, 0.2, 1.8], speed: [1, 10, 1, 3] };
const num = k => get('prefs', k) ?? LIMITS[k][3];
$$('[data-step]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.step, [lo, hi, by] = LIMITS[k];
  set('prefs', k, +Math.min(hi, Math.max(lo, num(k) + by * b.dataset.by)).toFixed(1)); repaint();
}));
$$('[data-choice]').forEach(b => b.addEventListener('click', () => { set('prefs', b.dataset.choice, b.value); repaint(); }));
const awake = $('#awake');
awake?.addEventListener('change', () => { set('prefs', 'awake', awake.checked ? 1 : 0); keepAwake(); });
painters.push(() => {
  $$('[data-choice]').forEach(b => b.setAttribute('aria-pressed', b.value === (get('prefs', b.dataset.choice) || b.dataset.default)));
  $$('[data-show]').forEach(o => { const k = o.dataset.show; o.textContent = k === 'size' ? Math.round(num(k) * 100) + '%' : num(k); });
  if (awake) awake.checked = get('prefs', 'awake') !== 0;
});

// Reader
const lyrics = $('.lyrics');
let lock;
async function keepAwake() {
  if (!lyrics || !navigator.wakeLock) return;
  if (get('prefs', 'awake') === 0) { lock?.release(); lock = undefined; return; }
  if (document.hidden || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch {}
}
if (lyrics) {
  const id = lyrics.dataset.id, body = document.body;
  // Every prayer opens in its own script; English and Meaning are one tap away
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    body.dataset.view = b.dataset.lang;
    $$('[data-lang]').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
  keepAwake();
  document.addEventListener('visibilitychange', keepAwake);

  const fav = $('#fav');
  if (id) {
    fav.addEventListener('click', () => { set('favs', id, get('favs', id) ? 0 : 1); repaint(); });
    painters.push(() => fav.setAttribute('aria-pressed', !!get('favs', id)));

    // Reading position, as a share of the lyrics' height so it survives text size changes
    const share = () => { const r = lyrics.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight * 0.7))); };
    ready.then(() => {
    const before = get('recents', id) || 0;
    set('recents', id, before);
    let st, last = before;
    addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => {
      const p = share(), v = p > 0.96 ? 0 : +p.toFixed(3);
      if (v !== last) set('recents', id, last = v);
    }, 600); }, { passive: true });
    const resume = $('#resume');
    if (before > 0.04) {
      resume.hidden = false;
      resume.addEventListener('click', () => {
        const r = lyrics.getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + before * (r.height - innerHeight * 0.7) });
        resume.hidden = true;
      });
    }
    });
  }

  // Auto-scroll
  const play = $('#play');
  let on = false, prev, rest = 0;
  const stop = () => { on = false; paintPlay(); };
  const paintPlay = () => { play.setAttribute('aria-pressed', on); play.querySelector('span').textContent = on ? 'Pause' : 'Auto-scroll'; play.querySelector('b').textContent = on ? '❚❚' : '▶'; };
  const tick = now => {
    if (!on) return;
    rest += Math.min(100, now - (prev ?? now)) / 1000 * (6 + num('speed') * 7); prev = now;
    const px = Math.floor(rest);
    if (px) { rest -= px; scrollBy({ top: px, behavior: 'instant' }); }
    if (lyrics.getBoundingClientRect().bottom < innerHeight * 0.6) return stop();
    requestAnimationFrame(tick);
  };
  play.addEventListener('click', () => {
    on = !on; prev = undefined; paintPlay();
    if (!on) return;
    const t = lyrics.getBoundingClientRect().top;
    if (t > innerHeight * 0.5) scrollBy({ top: t - innerHeight * 0.3, behavior: 'instant' });
    requestAnimationFrame(tick);
  });

  // Full screen. iPhones do not allow real full screen for pages, so the page also hides its own extras.
  const full = $('#full');
  const focus = v => { body.classList.toggle('focus', v); full.setAttribute('aria-pressed', v); };
  full.addEventListener('click', () => {
    const v = !body.classList.contains('focus'); focus(v);
    if (v) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) focus(false); });

  const wa = $('#wa');
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(`${wa.dataset.title}\n${location.origin}${location.pathname}`);
}

// Offline copies (needs https, or localhost)
const keep = async urls => {
  const c = await caches.open(bhakti.CACHE); let n = 0;
  for (const u of urls) { const r = await fetch(u); if (r.ok && !r.redirected) { await c.put(u, r); n++; } }
  return n;
};
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(async () => {
    const c = await caches.open(bhakti.CACHE), want = ['/', '/library/', '/saved/', '/puja/', '/settings/', '/offline/', '/index.json'];
    if (lyrics?.dataset.id) want.push(location.pathname);
    const have = await Promise.all(want.map(u => c.match(u)));
    await keep(want.filter((_, i) => !have[i]));
  }).catch(() => {});
}
const saveAll = $('#saveall');
saveAll?.addEventListener('click', async () => {
  const out = $('#saveall-note');
  if (!window.caches) { out.textContent = 'This needs a secure (https) address.'; return; }
  saveAll.disabled = true; out.textContent = 'Saving…';
  try {
    const { items, pujas } = await index(), by = new Map(items.map(i => [i.id, i.u]));
    const n = await keep(items.map(i => i.u));
    await keep(['/', '/library/', '/saved/', '/puja/', '/settings/', '/index.json', ...pujas.flatMap(p => [`/puja/${p.id}/`, ...p.items.filter(x => by.has(x)).map(x => `${by.get(x)}?puja=${p.id}`)])]);
    out.textContent = `${n} prayers can now be read without internet on this device.`;
  } catch { out.textContent = 'Could not save everything. Check the internet connection and try again.'; }
  saveAll.disabled = false;
});
const offBox = $('#offlinelist');
if (offBox && window.caches) (async () => {
  const c = await caches.open(bhakti.CACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  offBox.replaceChildren(list((await index()).items.filter(i => have.has(i.u))));
})().catch(() => {});

repaint();
addEventListener('pageshow', e => { if (e.persisted) { state = merge(bhakti.load(), state); repaint(); } });
