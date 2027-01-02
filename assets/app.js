const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text instanceof Node) n.append(text); else n.textContent = text || ''; return n; };
// The site's own words in both languages; the style shows the one chosen in Settings, so a switch changes them at once
const L = (hi, en) => { const f = document.createDocumentFragment(), e = el('span', 'l-en', en); e.lang = 'en'; f.append(el('span', 'l-hi', hi), e); return f; };
const T = (hi, en) => document.documentElement.dataset.ui === 'hi' ? hi : en; // for an alert or a label, which cannot hold both

// Favourites, reading position and settings. Every entry is {v: value, t: time}, and the newest wins when two tabs are open.
let state = bhakti.load();
if (state.lists) { // the older "My lists" are now part of Saved
  Object.values(state.lists).flatMap(e => e.v?.items || []).forEach((id, n) => { if (!state.favs[id]?.v) state.favs[id] = { v: 1, t: Date.now() + n }; });
  delete state.lists; bhakti.save(state);
}
const get = (group, key) => state[group][key]?.v;
const painters = [];
const repaint = () => { bhakti.apply(state); painters.forEach(f => f()); };
// Attributes kept in both languages (data-hi-placeholder beside placeholder, and so on) get the chosen one
painters.push(() => {
  for (const a of ['aria-label', 'placeholder', 'title']) $$(`[data-hi-${a}]`).forEach(n => {
    if (!n.hasAttribute(`data-en-${a}`)) n.setAttribute(`data-en-${a}`, n.getAttribute(a) || '');
    n.setAttribute(a, n.getAttribute(`data-${T('hi', 'en')}-${a}`));
  });
});
const set = (group, key, v) => {
  state = merge(bhakti.load(), state); // another tab may have saved something
  state[group][key] = { v, t: Date.now() };
  bhakti.save(state);
};
function merge(a, b) {
  const out = {};
  for (const g of ['favs', 'recents', 'prefs']) {
    out[g] = { ...a[g] };
    for (const [k, e] of Object.entries(b[g] || {})) if (!out[g][k] || e.t > out[g][k].t) out[g][k] = e;
  }
  return out;
}
// All prayers, for search, recently read and saved lists
let indexP;
const index = () => indexP ??= fetch('/index.json').then(r => { if (!r.ok || r.redirected) throw 0; return r.json(); }).catch(() => { indexP = undefined; return { items: [] }; });
const list = (items, href = i => i.u) => {
  const ul = el('ul', 'list');
  for (const i of items) {
    const a = el('a'); a.href = href(i);
    const em = el('span', 'emblem', i.p ? '' : i.m); em.style.setProperty('--god', i.c); em.setAttribute('aria-hidden', 'true');
    if (i.p) { const img = el('img'); img.src = i.p; img.alt = ''; img.width = img.height = 46; em.append(img); }
    const n = el('span', 'names'); n.append(el('span', 't-hi', i.h), el('span', 't-en', i.e));
    const tag = el('span', 'tag', L(i.y, i.ye || i.y)); if (i.a) tag.append(' ♪');
    a.append(em, n, tag);
    const li = el('li'); li.append(a); ul.append(li);
  }
  return ul;
};

// Search titles, lyrics, tags and meanings. Spelling is loosened so "arti" finds "aarti" and "shree" finds "shri".
const q = $('#q');
const loosen = s => s.toLowerCase().normalize('NFC')
  .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/([a-z])\1+/g, '$1');
if (q) {
  let data;
  const search = async () => {
    // A meaning is matched from the start of its words, so "art" does not find "heart"
    data ??= (await index()).items.map(i => ({ ...i, t: loosen(`${i.h} ${i.e}`), g: loosen(i.g || ''), x: loosen(i.x), n: (i.n || []).map(l => [l, ' ' + loosen(l).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')]) }));
    if (!data.length) data = undefined;
    const words = loosen(q.value).split(/\s+/).filter(Boolean), raw = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    $('#results').hidden = !words.length; $('#browse').hidden = !!words.length;
    if (!words.length) return;
    const inMeaning = (l, w) => l.includes(' ' + w);
    // Words in the title count most, then the lyrics and tags, then the meaning
    const hits = (data || []).map(i => {
      let score = 0, why;
      for (const w of words) {
        if (i.t.includes(w)) score += 4; else if (i.x.includes(w)) score += 2;
        else if (i.n.some(([, l]) => inMeaning(l, w))) { score += 1; why = true; } else return;
      }
      // Found by its meaning: show the line of meaning with the most of the words, from just before the first one
      let near = 0;
      if (why) {
        const [text, n] = i.n.map(([text, l]) => [text, words.filter(w => inMeaning(l, w)).length]).sort((a, b) => b[1] - a[1])[0];
        const at = Math.min(...raw.map(w => text.toLowerCase().indexOf(w)).filter(x => x >= 0)), from = at > 60 && at < Infinity ? text.lastIndexOf(' ', at - 25) : -1;
        why = from > 0 ? '…' + text.slice(from + 1) : text; near = n;
      }
      return { ...i, score, why, near, own: words.every(w => i.t.includes(w) || i.g.includes(w)) };
    }).filter(Boolean).sort((a, b) => b.score - a.score || b.near - a.near);
    // Prayers named by the words (title or god) come first; ones that only mention them in the text wait behind a link, so "shani" does not list Ganesh Chalisa
    const own = hits.filter(i => i.own), more = own.length ? hits.filter(i => !i.own) : [];
    const show = items => { const ul = list(items, i => i.why ? `${i.u}#meaning` : i.u); items.forEach((i, n) => { if (i.why) ul.children[n].querySelector('.names').append(el('span', 'why', `${T('अर्थ', 'Meaning')} · ${i.why}`)); }); return ul; };
    const out = [show(own.length ? own : hits)];
    if (more.length) {
      const b = el('button', 'linkish', L(`${more.length} और ${more.length > 1 ? "पाठों" : "पाठ"} में भी यह शब्द है`, `Also mentioned in ${more.length} more prayer${more.length > 1 ? 's' : ''}`)); b.type = 'button'; b.id = 'more';
      b.addEventListener('click', () => b.replaceWith(show(more)));
      out.push(b);
    }
    $('#results').replaceChildren(...(hits.length ? out : [el('p', 'empty', L('कुछ नहीं मिला। कोई नाम, भगवान का नाम, पाठ की कोई पंक्ति या अर्थ के शब्द लिखकर देखें।', 'No matches. Try a name, a god, a line from the lyrics or words from the meaning.'))]));
  };
  // ?q=shani in the address fills the box, and the address follows what is typed, so a search can be shared or reopened
  const asked = new URLSearchParams(location.search).get('q');
  if (asked && !q.value) q.value = asked;
  q.addEventListener('input', () => {
    const u = new URL(location.href); if (q.value.trim()) u.searchParams.set('q', q.value.trim()); else u.searchParams.delete('q');
    history.replaceState(history.state, '', u);
    search();
  });
  if (q.value) search();
}

// Recently read and saved prayers
const recentBox = $('#recent'), savedBox = $('#savedlist');
if (recentBox) painters.push(async () => {
  const by = new Map((await index()).items.map(i => [String(i.id), i]));
  const items = Object.entries(state.recents).sort((a, b) => b[1].t - a[1].t).map(([id]) => by.get(id)).filter(Boolean).slice(0, 20);
  recentBox.replaceChildren(items.length ? list(items) : el('p', 'empty', L('अभी कुछ नहीं पढ़ा। जो पाठ आप खोलेंगे, वे यहाँ दिखेंगे।', 'Nothing here yet. Prayers you open will show here.')));
});
// Saved prayers, in the order chosen by dragging. New ones go to the end.
const savedIds = () => {
  const on = Object.entries(state.favs).filter(([, e]) => e.v).sort((a, b) => a[1].t - b[1].t).map(([id]) => id);
  const order = (get('prefs', 'order') || []).filter(id => on.includes(id));
  return [...order, ...on.filter(id => !order.includes(id))];
};
const save = (id, on) => {
  const rest = savedIds().filter(x => x !== id);
  set('favs', id, on ? 1 : 0); set('prefs', 'order', on ? [...rest, id] : rest); repaint();
  // Saved prayers are also kept for reading without internet
  if (on && window.caches) index().then(async d => {
    const c = await caches.open(bhakti.CACHE), u = d.items.find(i => i.id === id)?.u;
    if (u && !await c.match(u)) await keep([u]);
  }).catch(() => {});
};
if (savedBox) {
  const btn = (cls, text, label, key) => { const b = el('button', cls, text); b.type = 'button'; b.dataset.key = key; b.setAttribute('aria-label', label); return b; };
  const setOrder = ids => { set('prefs', 'order', ids); repaint(); };
  painters.push(async () => {
    const { items } = await index(), by = new Map(items.map(i => [i.id, i]));
    const mine = savedIds().map(id => by.get(id)).filter(Boolean), ids = mine.map(i => i.id), key = document.activeElement?.dataset.key;
    $('#savedempty').hidden = !!mine.length; $('#savedbar').hidden = !mine.length;
    if (mine.length) $('#startsaved').href = `${mine[0].u}?list=saved`;
    $('#savedcount').replaceChildren(L(`${mine.length} पाठ`, mine.length === 1 ? '1 prayer' : `${mine.length} prayers`));
    const rows = [...list(mine, i => `${i.u}?list=saved`).children];
    rows.forEach((li, n) => {
      const i = mine[n], del = btn('icon', '✕', T(`${i.h}: हटाएँ`, `${i.e}: remove`), `del ${i.id}`), grip = btn('icon grip', '≡', T(`${i.h}: खींचें, या ऊपर-नीचे के तीर दबाएँ`, `${i.e}: drag, or use the up and down arrow keys, to move`), `grip ${i.id}`);
      li.dataset.id = i.id; li.append(del, grip);
      del.addEventListener('click', () => save(i.id, false));
      grip.addEventListener('keydown', e => {
        const to = n + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0);
        if (to === n) return;
        e.preventDefault();
        if (mine[to]) { const x = [...ids]; [x[n], x[to]] = [x[to], x[n]]; setOrder(x); }
      });
    });
    savedBox.replaceChildren(...rows);
    const words = loosen($('#pick').value).split(/\s+/).filter(Boolean);
    $('#picklist').replaceChildren(...items.filter(i => !ids.includes(i.id) && words.every(w => loosen(`${i.h} ${i.e} ${i.x}`).includes(w))).map(i => {
      const li = list([i]).firstChild, b = btn('pickrow', '', T(`${i.h}: जोड़ें`, `${i.e}: add`), `add ${i.id}`);
      b.append(...li.firstChild.childNodes); b.lastChild.textContent = '+';
      b.addEventListener('click', () => save(i.id, true));
      li.replaceChildren(b); return li;
    }));
    if (key && document.activeElement === document.body) $(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  });
  $('#pick').addEventListener('input', repaint);

  // Drag by the handle, with a finger or a mouse
  savedBox.addEventListener('pointerdown', e => {
    const grip = e.target.closest('.grip');
    if (!grip || e.button) return;
    const li = grip.closest('li'), hold = e.clientY - li.getBoundingClientRect().top;
    const from = e.clientY;
    let y = from, going = true;
    grip.setPointerCapture(e.pointerId); li.classList.add('drag');
    const frame = () => {
      if (!going) return;
      if (y < 90 && y < from) scrollBy({ top: -8, behavior: 'instant' }); else if (y > innerHeight - 110 && y > from) scrollBy({ top: 8, behavior: 'instant' });
      place();
      requestAnimationFrame(frame);
    };
    const place = () => {
      const mid = y - hold + li.offsetHeight / 2, middle = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
      // The neighbour is moved, not this row, so the finger keeps its hold
      while (li.previousElementSibling && mid < middle(li.previousElementSibling)) li.after(li.previousElementSibling);
      while (li.nextElementSibling && mid > middle(li.nextElementSibling)) li.before(li.nextElementSibling);
      li.style.transform = '';
      li.style.transform = `translateY(${y - hold - li.getBoundingClientRect().top}px)`;
    };
    const move = ev => { y = ev.clientY; };
    const end = ev => {
      if (!going) return;
      if (ev.type === 'pointerup') { y = ev.clientY; place(); } // a quick drag can end before the next frame
      going = false; li.classList.remove('drag'); li.style.transform = '';
      grip.removeEventListener('pointermove', move);
      setOrder([...savedBox.children].map(x => x.dataset.id));
    };
    grip.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(t, end, { once: true });
    requestAnimationFrame(frame);
  });
}

// The settings icon closes settings again, back to the page and place it was opened from
$('#closesettings')?.addEventListener('click', e => {
  if (history.length > 1 && document.referrer.startsWith(location.origin + '/')) { e.preventDefault(); history.back(); }
});

// Settings controls, and text size and speed inside the reader
const LIMITS = { size: [0.8, 2, 0.1, 1], lead: [1.4, 2.6, 0.2, 1.8], speed: [1, 10, 1, 3], voice: [0.6, 1.6, 0.1, 1] };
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
  $$('[data-show]').forEach(o => { const k = o.dataset.show; o.textContent = k === 'size' ? Math.round(num(k) * 100) + '%' : k === 'voice' ? num(k).toFixed(1) + '×' : num(k); });
  if (awake) awake.checked = get('prefs', 'awake') !== 0;
});

// Reader
const lyrics = $('.lyrics'), bead = $('#bead');
let lock, asking;
async function keepAwake() {
  if (!(lyrics || bead) || !navigator.wakeLock) return;
  if (get('prefs', 'awake') === 0) { lock?.release(); lock = undefined; return; }
  if (document.hidden || asking || (lock && !lock.released)) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    // The phone can take it back by itself (a call, Control Center, a notification): ask again while the page is in front
    lock.addEventListener('release', () => setTimeout(keepAwake, 1000), { once: true });
  } catch {} finally { asking = false; }
}
if (lyrics || bead) for (const e of ['pointerdown', 'pageshow', 'focus']) addEventListener(e, keepAwake, { passive: true }); // and at the next touch, if it was lost or refused
if (lyrics) {
  if (location.hash === '#sudhar' && $('#sudhar')) $('#sudhar').open = true;
  const id = lyrics.dataset.id, body = document.body;
  // Every prayer opens in its own script; English and Meaning are one tap away
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    body.dataset.view = b.dataset.lang;
    $$('[data-lang]').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
  if (location.hash === '#meaning') $('[data-lang="meaning"]')?.click(); // found in search by its meaning
  keepAwake();
  document.addEventListener('visibilitychange', keepAwake);

  // Swipe left for the next prayer and right for the previous one, like the links at the end. Not from the screen's edges,
  // which belong to the phone's own back gesture, nor while zoomed in, selecting text or using the bottom bar
  let sx = null, sy, st;
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    sx = e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !e.target.closest('.controls, input, iframe, .seg, .video') ? t.clientX : null;
    sy = t.clientY; st = Date.now();
  }, { passive: true });
  addEventListener('touchend', e => {
    if (sx === null || (visualViewport?.scale || 1) > 1.05 || String(getSelection()).length) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) / 2 || Date.now() - st > 700) return;
    const to = $(dx < 0 ? '.steps .next' : '.steps .prev');
    if (to) location.href = to.href;
  }, { passive: true });

  const fav = $('#fav');
  if (id) {
    // Times read today: each prayer has its own count, and it starts again at 0 each day
    const box = $('#counter'), opener = $('#count'), tally = $('#tally');
    const today = () => new Date().toLocaleDateString('en-CA'), times = () => { const c = get('prefs', `times:${id}`); return c?.d === today() ? c.n : 0; };
    const putTimes = n => { set('prefs', `times:${id}`, { d: today(), n: Math.max(0, n) }); repaint(); };
    const show = open => { box.hidden = !open; opener.setAttribute('aria-expanded', open); if (open) tally.focus(); else opener.focus(); };
    opener.addEventListener('click', () => show(box.hidden));
    $('#tallyclose').addEventListener('click', () => show(false));
    box.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
    // Counted as the finger touches, like the jap bead; the touch is not passed on, so two quick taps do not zoom
    tally.addEventListener('pointerdown', e => { if (!e.button) { putTimes(times() + 1); navigator.vibrate?.(12); } });
    tally.addEventListener('touchend', e => e.preventDefault(), { passive: false });
    tally.addEventListener('click', e => { if (!e.detail) putTimes(times() + 1); }); // Enter or Space
    $('#tallyless').addEventListener('click', () => putTimes(times() - 1));
    $('#tallyreset').addEventListener('click', () => { if (times() && confirm(T('गिनती 0 करें?', 'Reset the count to 0?'))) putTimes(0); });
    painters.push(() => {
      const n = times();
      $('#tallyn').textContent = n.toLocaleString('en-IN');
      tally.setAttribute('aria-label', T(`${n}. छूकर गिनें`, `${n}. Tap to count`));
      $('#countn').hidden = !n; $('#countn').textContent = n;
      opener.setAttribute('aria-label', T('गिनती', 'Count') + (n ? `, ${n}` : ''));
    });

    fav.addEventListener('click', () => save(id, !get('favs', id)));
    painters.push(() => fav.setAttribute('aria-pressed', !!get('favs', id)));

    // Reading position, as a share of the lyrics' height so it survives text size changes
    const share = () => { const r = lyrics.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight * 0.7))); };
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
        resume.style.visibility = 'hidden'; // it keeps its space, so the lyrics do not move while the page scrolls
        const r = lyrics.getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + before * (r.height - innerHeight * 0.7) });
      });
    }
  }

  // Opened from Saved: previous and next follow that order
  const line0 = savedIds();
  if (new URLSearchParams(location.search).get('list') === 'saved' && line0.includes(id)) index().then(({ items }) => {
    const by = new Map(items.map(i => [i.id, i])), line = line0.map(x => by.get(x)).filter(Boolean), at = line.findIndex(i => i.id === id);
    if (at < 0) return;
    const back = $('.back'); back.href = '/saved/'; back.replaceChildren(L(`पसंदीदा ${at + 1}/${line.length}`, `Saved ${at + 1}/${line.length}`));
    const step = (i, cls, hi, en) => { const a = el('a', cls), s = el('small', '', L(hi, en)); a.href = `${i.u}?list=saved`; a.append(s, i.h); return a; };
    const end = el('p', 'done', L('पाठ सम्पन्न हुआ 🙏', 'You have read all your saved prayers 🙏'));
    $('.steps').replaceChildren(...(line[at - 1] ? [step(line[at - 1], 'prev', '← पिछला', '← Previous')] : []), line[at + 1] ? step(line[at + 1], 'next', 'अगला →', 'Next →') : end);
    // The small ‹ › buttons at the top follow the same order (the swipe reads the links above)
    for (const [k, i] of [['prev', line[at - 1]], ['next', line[at + 1]]]) {
      const old = $(`[data-hop="${k}"]`), a = el(i ? 'a' : 'span', i ? 'icon' : 'icon off');
      a.dataset.hop = k; a.dataset.say = old.dataset.say; a.innerHTML = old.innerHTML;
      if (i) { a.href = `${i.u}?list=saved`; a.setAttribute('aria-label', `${old.dataset.say}: ${i.h}`); a.title = T(i.h, i.e); } else a.setAttribute('aria-hidden', 'true');
      old.replaceWith(a);
    }
  });

  // Read aloud: the recording of the prayer, or the voice of the phone or computer when there is none. The line being read is marked.
  const speak = $('#speak'), note = $('#speaknote'), synth = window.SpeechSynthesisUtterance && window.speechSynthesis;
  const tapes = JSON.parse(lyrics.dataset.voice || '{}'), kept = {}, player = new Audio();
  let speaking = false, tape, loaded, parts = [], part = 0, utter, late, slow, rate = num('voice'), heard = -1;
  const VOICE = { gu: 'gu-IN', mr: 'mr-IN', pa: 'pa-IN', en: 'en-IN', 'hi-Latn': 'en-IN' }; // Sanskrit and Prakrit are read by the Hindi voice
  const spoken = t => t.replace(/ॐ/g, 'ओम').replace(/ऽ/g, '').replace(/[।॥|]+/g, ',').replace(/[-–—]/g, ' ').trim();
  const collect = (device = false) => {
    const now = $(`.lyrics .${body.dataset.view}`), hindi = $('.lyrics .hi');
    let rows = [...now.querySelectorAll('p span')], words = rows, kind = hindi && 'hi';
    if (now.matches('.meaning')) {
      const inHindi = now.querySelector('p:not(.verse):not(.vid):not([lang])');
      kind = inHindi && 'meaning';
      words = rows = [...now.querySelectorAll(inHindi ? '.verse span, p:not(.verse):not(.vid):not([lang])' : 'p[lang="en"]')];
    } else if (now.matches('.en') && hindi) {
      // English letters are read from the Hindi lines, which sound right
      words = [...hindi.querySelectorAll('p span')];
      if (words.length !== rows.length) rows = [];
    }
    tape = !device && tapes[kind]?.s.length === words.length ? kind : undefined;
    if (tape) return words.map((w, n) => ({ row: rows[n], line: n, at: tapes[tape].s[n] }));
    return words.flatMap((w, n) => (w.textContent.match(/[^।॥.?!]+[।॥.?!]*/g) || [])
      .map(t => ({ row: rows[n], line: n, text: spoken(t), lang: VOICE[w.closest('[lang]').lang] || 'hi-IN' })).filter(x => /\p{L}/u.test(x.text)));
  };
  const mark = row => { $$('.lyrics .now').forEach(x => x.classList.remove('now')); row?.classList.add('now'); };
  const follow = () => { const row = parts[part]?.row; mark(row); row?.scrollIntoView({ block: 'center' }); };
  const say = text => { note.replaceChildren(text || ''); note.hidden = !text; };
  const paintSpeak = on => {
    speaking = on; body.classList.toggle('speaking', on);
    speak.setAttribute('aria-pressed', on); speak.querySelector('span').replaceChildren(on ? L('रोकें', 'Pause') : L('सुनें', 'Listen'));
  };
  const hush = (again = false) => {
    clearTimeout(late); clearTimeout(slow);
    const was = speaking; utter = undefined; mark(); paintSpeak(false);
    player.pause(); if (was) synth?.cancel();
    if (again) parts = [];
  };
  const voiceFor = lang => {
    const all = synth.getVoices(), fit = all.filter(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    return { none: all.length > 0 && !fit.length, voice: fit.find(v => /natural|neural|premium|enhanced/i.test(v.name)) || fit.find(v => v.localService) || fit[0] }; // the clearest voice, then the device's own, which needs no internet
  };
  const speakNext = () => {
    const p = parts[part];
    if (!p) return hush(true);
    const { none, voice } = voiceFor(p.lang);
    if (none) { hush(true); return say(L('इस डिवाइस में हिन्दी आवाज़ नहीं है। इसकी text-to-speech सेटिंग में हिन्दी जोड़ें।', 'This device has no Hindi voice. Add Hindi in its text-to-speech settings.')); }
    const u = utter = new SpeechSynthesisUtterance(p.text);
    u.lang = p.lang; u.rate = 0.85 * rate; if (voice) u.voice = voice;
    u.onend = () => { if (utter === u) { part++; speakNext(); } };
    u.onerror = () => { if (utter === u) { hush(); say(L('आवाज़ नहीं चल सकी। कृपया फिर से सुनें दबाएँ।', 'The voice could not play. Please tap Listen again.')); } };
    clearTimeout(late); late = setTimeout(u.onerror, 8000); // some voices never start and give no error
    u.onstart = () => { if (utter === u) clearTimeout(late); };
    follow();
    synth.speak(u);
  };
  // The recording did not load, perhaps without internet: go on from the same line with the device's voice
  const useDevice = () => {
    if (!speaking || !tape) return;
    const line = parts[part]?.line;
    clearTimeout(late); clearTimeout(slow); player.pause(); player.removeAttribute('src'); loaded = undefined;
    if (!synth) { hush(true); return say(L('आवाज़ नहीं चल सकी। इंटरनेट देखकर फिर से सुनें दबाएँ।', 'The voice could not play. Please check the internet and tap Listen again.')); }
    say(''); parts = collect(true); part = Math.max(0, parts.findIndex(p => p.line === line));
    speakNext();
  };
  const playTape = jump => {
    const at = parts[part].at, t = tapes[tape];
    if (loaded !== tape) {
      loaded = tape; player.src = kept[tape] || t.u; jump = true;
      player.defaultPlaybackRate = player.playbackRate = rate;
    }
    heard = -1;
    if (jump) { if (player.readyState) player.currentTime = at; else player.onloadedmetadata = () => { player.onloadedmetadata = null; if (parts[part]?.at) player.currentTime = parts[part].at; }; }
    clearTimeout(late); late = setTimeout(useDevice, 10000);
    follow();
    player.play().catch(e => { if (e.name !== 'AbortError') useDevice(); });
  };
  player.addEventListener('playing', () => {
    clearTimeout(late); clearTimeout(slow); say('');
  });
  player.addEventListener('waiting', () => {
    if (!speaking || !tape) return;
    clearTimeout(slow); slow = setTimeout(() => say(L('आवाज़ आ रही है…', 'Loading the voice…')), 700);
    clearTimeout(late); late = setTimeout(useDevice, 10000);
  });
  player.addEventListener('timeupdate', () => {
    if (!speaking || !tape || player.seeking || player.readyState < 2) return;
    // The recording is moving on: not stalled. Safari sends no new "playing" after a jump while it plays, so this is what stops the 10-second timer there
    if (!player.paused && player.currentTime !== heard) { if (heard >= 0) { clearTimeout(late); clearTimeout(slow); if (note.textContent) say(''); } heard = player.currentTime; }
    let n = parts.length - 1;
    while (n > 0 && parts[n].at > player.currentTime + 0.1) n--;
    if (n !== part) { part = n; follow(); }
  });
  player.addEventListener('error', useDevice);
  player.addEventListener('ended', () => { if (speaking && tape) hush(true); });
  // Paused or started from the lock screen, earphones or a phone call
  player.addEventListener('pause', () => { if (speaking && tape && !player.ended) hush(); });
  player.addEventListener('play', () => { if (!speaking && tape && parts.length) { song?.pause(); loopStop(); stop(); paintSpeak(true); follow(); } });

  // The sung recording, on the pages that have one. Only one of the two sounds plays at a time.
  const song = $('#song');
  let loopStop = () => {};
  if (song) {
    const u = song.getAttribute('src'), say = text => { const p = $('#songnote'); p.replaceChildren(text || ''); p.hidden = !text; };
    if (window.caches) caches.open(bhakti.CACHE).then(c => c.match(u)).then(async r => { // kept on this device by the visitor
      if (!r) return;
      const b = await r.blob();
      if (song.paused && !song.currentTime) song.src = URL.createObjectURL(b);
    }).catch(() => {});
    song.addEventListener('play', () => {
      hush(); say('');
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: document.title.split(' | ')[0], artist: song.dataset.by });
    });
    const failed = () => say(L('यह नहीं चल सका। इंटरनेट देखकर पेज फिर से खोलें।', 'This could not play. Please check the internet and open the page again.'));
    song.addEventListener('error', failed);

    // A sound that repeats: the file is one round and then its first second again, so the round can start over without a break.
    // Web Audio repeats it exactly; a plain player would stop for a moment at the end of the file.
    const round = +song.dataset.loop, AC = window.AudioContext || window.webkitAudioContext, btn = $('#songloop');
    if (round) song.addEventListener('timeupdate', () => { if (song.currentTime >= round + 0.5) song.currentTime -= round; });
    if (round && AC && btn) {
      let ctx, buf, src, on = false, busy = false;
      const paint = () => {
        btn.setAttribute('aria-pressed', on);
        btn.replaceChildren(on ? '❚❚ ' : '▶ ', on ? L('रोकें', 'Pause') : L('चलाएँ', 'Play'));
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
      };
      loopStop = () => { if (!on) return; on = false; ctx.suspend(); paint(); };
      const start = async () => {
        if (busy) return; busy = true;
        hush(); song.pause(); say('');
        try {
          try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // like the plain player: plays with the silent switch on
          ctx ||= new AC();
          if (!buf) {
            const slow = setTimeout(() => say(L('आवाज़ आ रही है…', 'Loading…')), 500);
            const r = (window.caches && await caches.match(u)) || await fetch(u);
            if (!r.ok) throw new Error(r.status);
            buf = await ctx.decodeAudioData(await r.arrayBuffer());
            clearTimeout(slow); say('');
          }
          if (!src) {
            src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
            src.loopStart = 0.5; src.loopEnd = 0.5 + round; // inside the file, away from any silence the encoder adds at its ends
            src.connect(ctx.destination); src.start();
          }
          await ctx.resume(); on = true; paint();
          if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({ title: document.title.split(' | ')[0], artist: song.dataset.by });
            navigator.mediaSession.setActionHandler('play', start);
            navigator.mediaSession.setActionHandler('pause', loopStop);
          }
        } catch { failed(); }
        busy = false;
      };
      btn.addEventListener('click', () => on ? loopStop() : start());
      song.hidden = true; btn.hidden = false;
    }
  }

  const startSpeaking = jump => {
    song?.pause(); loopStop(); try { for (const a of ['play', 'pause']) navigator.mediaSession?.setActionHandler(a, null); } catch {} stop(); say(''); utter = undefined; synth?.cancel();
    if (!parts.length) { parts = collect(); part = 0; jump = true; }
    if (!parts.length) return;
    paintSpeak(true);
    tape ? playTape(jump) : speakNext();
  };
  painters.push(() => {
    if (rate === num('voice')) return;
    rate = num('voice'); player.defaultPlaybackRate = player.playbackRate = rate;
    if (speaking && !tape) { utter = undefined; synth.cancel(); speakNext(); } // a device voice changes speed only at the start of a line
  });
  if (synth || Object.keys(tapes).length) {
    speak.hidden = false; synth?.getVoices(); // the first call makes the browser load its voices
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: document.title.split(' | ')[0], artist: T('भक्ति संग्रह', 'BhaktiSangrah') });
    if (window.caches) caches.open(bhakti.CACHE).then(async c => { // recordings heard before are ready without internet
      for (const [k, t] of Object.entries(tapes)) { const r = await c.match(t.u); if (r) kept[k] = URL.createObjectURL(await r.blob()); }
    }).catch(() => {});
    speak.addEventListener('click', () => speaking ? hush() : startSpeaking());
    $$('[data-lang]').forEach(b => b.addEventListener('click', () => { hush(true); say(''); }));
    // While it reads, tap any line to go there
    lyrics.addEventListener('click', e => {
      const at = speaking ? parts.findIndex(p => p.row?.contains(e.target)) : -1;
      if (at >= 0) { part = at; startSpeaking(true); }
    });
    addEventListener('pagehide', () => hush());
  }

  // Auto-scroll
  const play = $('#play');
  let on = false, prev, rest = 0;
  const stop = () => { on = false; paintPlay(); };
  const paintPlay = () => { play.setAttribute('aria-pressed', on); body.classList.toggle('scrolling', on); play.querySelector('span').replaceChildren(on ? L('रोकें', 'Pause') : L('स्क्रॉल', 'Auto-scroll')); play.querySelector('b').textContent = on ? '❚❚' : '▶'; };
  const tick = now => {
    if (!on) return;
    rest += Math.min(100, now - (prev ?? now)) / 1000 * (6 + num('speed') * 7); prev = now;
    const px = Math.floor(rest);
    if (px) { rest -= px; scrollBy({ top: px, behavior: 'instant' }); }
    if (lyrics.getBoundingClientRect().bottom < innerHeight * 0.6) return stop();
    requestAnimationFrame(tick);
  };
  play.addEventListener('click', () => {
    on = !on; prev = undefined; paintPlay(); if (on) hush();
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

  // Recordings are kept on this device only when the visitor asks (the button under the prayer): they can be large
  const kv = $('#keepvoice');
  if (kv && window.caches) {
    const urls = JSON.parse(kv.dataset.urls), note = $('#keepnote');
    const paint = async () => {
      const c = await caches.open(bhakti.CACHE), all = (await Promise.all(urls.map(u => c.match(u)))).every(Boolean);
      kv.hidden = all; $('#keptvoice').hidden = !all;
    };
    kv.addEventListener('click', async () => {
      kv.disabled = true; note.hidden = false; note.replaceChildren(L('रख रहे हैं…', 'Saving…'));
      try { if (await keep(urls) < urls.length) throw 0; note.hidden = true; }
      catch { note.replaceChildren(L('नहीं रखा जा सका। इंटरनेट देखकर फिर कोशिश करें।', 'Could not save. Check the internet connection and try again.')); }
      kv.disabled = false; paint();
    });
    $('#dropvoice').addEventListener('click', async () => {
      const c = await caches.open(bhakti.CACHE); await Promise.all(urls.map(u => c.delete(u)));
      for (const k of Object.keys(kept)) delete kept[k];
      paint();
    });
    paint().catch(() => {});
  }

  const wa = $('#wa');
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(`${wa.dataset.title}\n${location.origin}${wa.dataset.path}`);
}

// Jap counter. Each tap is one bead; a full mala rings a bell and is felt as a longer buzz.
if (bead) {
  const count = () => get('prefs', 'jap') || 0, size = () => +(get('prefs', 'mala') || 108);
  const put = n => { set('prefs', 'jap', Math.max(0, n)); repaint(); };
  const tap = () => {
    const n = count() + 1, full = n % size() === 0;
    put(n);
    navigator.vibrate?.(full ? [80, 60, 80] : 12);
    if (full && bellOn()) ring();
    if (full) { bead.classList.remove('done'); void bead.offsetWidth; bead.classList.add('done'); }
  };
  // A soft temple bell, made here from a few fading tones, so there is no sound file to load
  const bellOn = () => get('prefs', 'bell') !== 0, Sound = window.AudioContext || window.webkitAudioContext;
  let sound;
  // Phones allow sound only from a touch that has ended or a click, so it is made ready there, before a mala is full
  const ready = () => {
    if (!Sound || !bellOn()) return;
    if (!sound) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} // plays along with music, and the silent switch is respected
      sound = new Sound();
    }
    if (sound.state !== 'running') sound.resume().catch(() => {});
  };
  const ring = () => {
    ready();
    if (!sound) return;
    const t = sound.currentTime + 0.02, out = sound.createGain();
    out.gain.value = 0.5; out.connect(sound.destination);
    for (const [pitch, loud, long] of [[1, 0.4, 3.5], [2.01, 0.2, 2.4], [2.98, 0.1, 1.5], [4.17, 0.05, 0.8]]) {
      const tone = sound.createOscillator(), g = sound.createGain();
      tone.frequency.value = 528 * pitch;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
      tone.connect(g).connect(out); tone.start(t); tone.stop(t + long);
    }
  };
  const bell = $('#bell');
  bell.addEventListener('change', () => { set('prefs', 'bell', bell.checked ? 1 : 0); if (bell.checked) ring(); });
  painters.push(() => { bell.checked = bellOn(); });
  // Counted as the finger touches, so quick taps are not lost. The touch itself is not passed on: two quick taps would zoom the page.
  bead.addEventListener('pointerdown', e => { if (!e.button) tap(); });
  bead.addEventListener('touchend', e => { e.preventDefault(); ready(); }, { passive: false });
  bead.addEventListener('click', e => { ready(); if (!e.detail) tap(); }); // Enter or Space on the keyboard
  $('#japless').addEventListener('click', () => put(count() - 1));
  $('#japreset').addEventListener('click', () => { if (count() && confirm(T('गिनती 0 करें?', 'Reset the count to 0?'))) put(0); });
  keepAwake();
  document.addEventListener('visibilitychange', keepAwake);
  painters.push(() => {
    const n = count(), s = size(), malas = Math.floor(n / s), at = n % s;
    $('#japcount').textContent = n.toLocaleString('en-IN');
    bead.style.setProperty('--p', at / s);
    bead.setAttribute('aria-label', T(`${n}. छूकर गिनें`, `${n}. Tap to count`));
    $('#japinfo').replaceChildren(L(`${at} / ${s}` + (malas ? ` · ${malas} माला पूरी` : ''), `${at} / ${s}` + (malas ? ` · ${malas} ${malas === 1 ? 'mala' : 'malas'} done` : '')));
  });
}

// Add to the home screen: Android and computers can offer a button, iPhones only allow it from the Share menu
if ($('#install')) {
  const ua = navigator.userAgent, iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const only = iphone ? 'iphone' : /Android/.test(ua) ? 'android' : '';
  const steps = on => $$('[data-phone]').forEach(d => { d.hidden = !on || (!!only && d.dataset.phone !== only); });
  const done = () => { $('#install').hidden = true; $('#installed').hidden = false; };
  steps(true);
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) done();
  let offer;
  addEventListener('beforeinstallprompt', e => { if (iphone) return; e.preventDefault(); offer = e; $('#installnow').hidden = false; if (only) steps(false); });
  addEventListener('appinstalled', done);
  $('#installnow').addEventListener('click', async () => {
    if (!offer) return;
    const o = offer; offer = undefined; // it can be used only once
    o.prompt(); await o.userChoice;
    $('#installnow').hidden = true; steps(true);
  });
}

// Ask for a new prayer. api/ask.js turns it into a GitHub issue, so visitors need no account.
const askedAt = Date.now();
$('#ask')?.addEventListener('submit', async e => {
  e.preventDefault();
  const note = $('#ask-note'), btn = $('#ask button'), name = $('#askname').value.trim(), link = $('#asklink').value.trim();
  if (!name && !link) { note.replaceChildren(L('नाम या लिंक लिखें।', 'Please write a name or a link.')); return $('#askname').focus(); }
  btn.disabled = true; note.replaceChildren(L('भेज रहे हैं…', 'Sending…'));
  try {
    const r = await fetch('/api/ask/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, link, website: $('#askweb').value, ms: Date.now() - askedAt }) });
    const d = await r.json().catch(() => ({}));
    // Until the token is set in Vercel, GitHub's own form takes it (the project is public, so any GitHub account can send)
    if (r.status === 503 || r.status === 404) return void (location.href = `https://github.com/Ritish-Jain/BhaktiSangrah/issues/new?title=${encodeURIComponent('Add prayer: ' + (name || link))}&body=${encodeURIComponent(`Name: ${name || '-'}\nLink: ${link || '-'}\n`)}`);
    if (!r.ok) throw new Error(d.msg || 'Could not send now. Please try again later.');
    e.target.reset(); note.replaceChildren(L('धन्यवाद, भेज दिया। हम जल्द ही इसे जोड़ेंगे।', 'Thank you, it is sent. We will add it soon.'));
  } catch (err) {
    const off = navigator.onLine === false;
    note.replaceChildren(L(`नहीं भेजा जा सका। ${off ? 'आप ऑफ़लाइन हैं, इंटरनेट के साथ फिर कोशिश करें।' : 'कृपया बाद में फिर कोशिश करें।'}`, `Could not send. ${off ? 'You are offline. Please try again with internet.' : err.message || 'Please try again later.'}`));
  } finally { btn.disabled = false; }
});

// Offline copies (needs https, or localhost)
const icons = async () => [...new Set((await index()).items.map(i => i.p).filter(Boolean))];
const keep = async urls => {
  const c = await caches.open(bhakti.CACHE); let n = 0;
  for (const u of urls) { const r = await fetch(u); if (r.ok && !r.redirected) { await c.put(u, r); n++; } }
  return n;
};
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  // The offline copy waits until the page has settled, and is skipped where the visitor saves data or the connection is slow
  const thin = navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''));
  if (!thin) navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 6000))).then(async () => {
    const c = await caches.open(bhakti.CACHE), want = ['/', '/library/', '/jap/', '/saved/', '/recent/', '/settings/', '/offline/', '/index.json', ...await icons()];
    if (lyrics?.dataset.id) want.push(location.pathname);
    const have = await Promise.all(want.map(u => c.match(u)));
    await keep(want.filter((_, i) => !have[i]));
  }).catch(() => {});
}
const saveAll = $('#saveall');
saveAll?.addEventListener('click', async () => {
  const out = $('#saveall-note');
  if (!window.caches) { out.replaceChildren(L('इसके लिए सुरक्षित (https) पता चाहिए।', 'This needs a secure (https) address.')); return; }
  saveAll.disabled = true; out.replaceChildren(L('रख रहे हैं…', 'Saving…'));
  try {
    const { items } = await index();
    const n = await keep(items.map(i => i.u));
    await keep(['/', '/library/', '/jap/', '/saved/', '/recent/', '/settings/', '/index.json', ...await icons()]);
    out.replaceChildren(L(`अब ${n} पाठ इस डिवाइस पर बिना इंटरनेट पढ़े जा सकते हैं।`, `${n} prayers can now be read without internet on this device.`));
  } catch { out.replaceChildren(L('सब कुछ नहीं रखा जा सका। इंटरनेट देखकर फिर कोशिश करें।', 'Could not save everything. Check the internet connection and try again.')); }
  saveAll.disabled = false;
});
const offBox = $('#offlinelist');
if (offBox && window.caches) (async () => {
  const c = await caches.open(bhakti.CACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  offBox.replaceChildren(list((await index()).items.filter(i => have.has(i.u))));
})().catch(() => {});

repaint();
addEventListener('pageshow', e => { if (e.persisted) { state = merge(bhakti.load(), state); repaint(); } });
