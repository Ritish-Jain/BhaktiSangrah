import { transliterate } from './translit.js';
const $ = s => document.querySelector(s);

document.querySelectorAll('form[data-confirm]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));

const form = $('#itemform');
let dirty = false;
if (form) {
  const save = form.querySelector('[data-save]');
  form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('submit', e => {
    const files = [...form.mp3.files, ...form.files.files];
    if ([...form.mp3.files].some(f => f.size > 40 * 2 ** 20) || [...form.files.files].some(f => f.size > 10 * 2 ** 20)) {
      e.preventDefault(); alert('MP3 files can be up to 40 MB, and each PDF or picture up to 10 MB.'); return;
    }
    if (e.submitter !== save) return; // preview opens in another tab
    dirty = false; save.disabled = true; save.textContent = files.length ? 'Uploading…' : 'Saving…';
  });
  addEventListener('pageshow', () => { save.disabled = false; save.textContent = 'Save'; });

  $('#fill').addEventListener('click', () => {
    const to = form.lyrics_en;
    if (!form.lyrics_hi.value.trim()) { alert('Add the lyrics in the original script first.'); return; }
    if (to.value.trim() && !confirm('Replace the lyrics in English letters with a new draft?')) return;
    const keepA = ['Sanskrit', 'Prakrit'].includes(form.language.value);
    to.value = transliterate(form.lyrics_hi.value, keepA);
    if (!form.title_en.value.trim()) form.title_en.value = transliterate(form.title_hi.value, keepA).replace(/(^|\s)[a-z]/g, c => c.toUpperCase());
    dirty = true; to.focus();
  });
}

// Puja sequence editor
const seq = $('#seq');
if (seq) {
  const add = $('#addprayer');
  const changed = () => { dirty = true; $('#seqempty').hidden = !!seq.children.length; };
  seq.addEventListener('click', e => {
    const b = e.target.closest('button'), li = b?.closest('li');
    if (!b) return;
    if (b.value === 'up') li.previousElementSibling?.before(li);
    if (b.value === 'down') li.nextElementSibling?.after(li);
    if (b.value === 'remove') li.remove(); else b.focus();
    changed();
  });
  add.addEventListener('change', () => {
    if (!add.value) return;
    const li = $('#seqrow').content.firstElementChild.cloneNode(true);
    li.querySelector('input').value = add.value;
    li.querySelector('span').textContent = add.selectedOptions[0].textContent;
    seq.append(li); add.value = ''; changed();
  });
  seq.closest('form').addEventListener('submit', () => { dirty = false; });
}
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

const filter = $('#filter');
filter?.addEventListener('input', () => {
  const w = filter.value.toLowerCase().trim();
  document.querySelectorAll('.rows li').forEach(li => { li.hidden = !li.textContent.toLowerCase().includes(w); });
});
