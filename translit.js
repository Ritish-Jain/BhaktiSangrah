// Draft Hindi (Devanagari) to English letters. A starting point for manual review, not a final text.
const C = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const NUKTA = { क: 'q', ख: 'kh', ग: 'g', ज: 'z', ड: 'd', ढ: 'dh', फ: 'f', य: 'y' };
const V = { अ: 'a', आ: 'aa', इ: 'i', ई: 'i', उ: 'u', ऊ: 'oo', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e' };
const M = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' };

function word(w, keepA) {
  // Each unit: consonant cluster c, vowel v ("a" marked as schwa when it is only implied), nasal n
  const u = [];
  const ch = [...w.normalize('NFD')];
  for (let i = 0; i < ch.length; i++) {
    const x = ch[i], last = u[u.length - 1];
    if (C[x]) {
      let c = C[x];
      if (ch[i + 1] === '़') { c = NUKTA[x] || c; i++; }
      const join = last && last.v === '';
      if (join && last.raw === 'ज' && x === 'ञ') { last.c = last.c.slice(0, -1) + 'gy'; last.raw = x; }
      else if (join) { last.c += last.raw === 'क' && x === 'ष' ? 'sh' : c; last.raw = x; last.cluster = true; }
      else u.push({ c, raw: x, v: '', n: '' });
      const t = u[u.length - 1];
      if (ch[i + 1] === '्') i++;
      else if (M[ch[i + 1]]) t.v = M[ch[++i]];
      else { t.v = 'a'; t.schwa = true; }
    } else if (V[x]) u.push({ c: '', v: V[x], n: '' });
    else if ((x === 'ं' || x === 'ँ') && last) last.n = x;
    else if (x === 'ः' && last) last.n = 'h';
    else if (x === 'ॐ') u.push({ c: '', v: 'om', n: '' });
    else if (x === 'ऽ') u.push({ c: "'", v: '', n: '' });
  }
  if (!keepA) {
    const end = u[u.length - 1];
    if (u.length > 1 && end.schwa && !end.n && !(end.cluster && /[yrv]$/.test(end.c))) end.v = '';
    for (let i = u.length - 2; i > 0; i--)
      if (u[i].schwa && !u[i].n && !u[i].cluster && u[i - 1].v && !u[i - 1].n && u[i + 1].v && u[i + 1].c && !u[i + 1].cluster) u[i].v = '';
  }
  return u.map((s, i) => {
    let n = s.n;
    if (n === 'ं') n = !u[i + 1] ? (keepA ? 'm' : 'n') : /^[pbmf]/.test(u[i + 1].c) ? 'm' : 'n';
    else if (n === 'ँ') n = 'n';
    return s.c + (i && s.v === 'aa' ? 'a' : s.v) + n;
  }).join('');
}

export function transliterate(text, keepA = false) {
  return text.split('\n').map(line => {
    const s = line.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/\s*॥\s*([0-9]+)\s*॥\s*$/, ' ($1)').replace(/\s*[।॥|]+\s*$/, '').replace(/[।॥]/g, ',')
      .replace(/[\u0900-\u0963\u0970-\u097F]+/g, w => word(w, keepA));
    return s.replace(/[a-z]/, c => c.toUpperCase());
  }).join('\n');
}
