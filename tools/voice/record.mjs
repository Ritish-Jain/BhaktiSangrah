// Records prayers with the Kokoro voice. See README.md here. Run: node tools/voice/record.mjs [god/prayer ...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readAll, voiceLines } from '../../build.mjs';

const HERE = import.meta.dirname, OUT = path.join(HERE, '../../voice'), KIT = process.env.VOICE_KIT, VOICE = 'hf_beta', RATE = 24000;
if (!KIT) throw new Error('Set VOICE_KIT to the folder with the voice model. See tools/voice/README.md');
const ort = createRequire(path.join(KIT, 'n/package.json'))('onnxruntime-node');
const vocab = JSON.parse(fs.readFileSync(path.join(KIT, 'kokoro.json'))).vocab;
const raw = fs.readFileSync(path.join(KIT, VOICE + '.bin')), styles = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const session = await ort.InferenceSession.create(path.join(KIT, 'kokoro.onnx'), { intraOpNumThreads: 3 });
const unknown = new Set();
const ids = p => [...p.normalize('NFD').replace(/r\.h/g, 'ɽʰ').replace(/r\./g, 'ɽ').replace(/ɟ/g, 'ʤ').replace(/c/g, 'ʧ').replace(/r/g, 'ɾ')].filter(c => c in vocab || (unknown.add(c), false)).map(c => vocab[c]);

const done = new Map();
async function say(p) {
  if (done.has(p)) return done.get(p);
  const x = ids(p), n = x.length;
  const r = await session.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...x, 0].map(BigInt)), [1, n + 2]),
    style: new ort.Tensor('float32', styles.slice(n * 256, n * 256 + 256), [1, 256]), speed: new ort.Tensor('float32', [0.85], [1]) });
  const a = Object.values(r)[0].data;
  let i = 0, j = a.length; // trim the silence at both ends, so every pause is the same
  while (i < j && Math.abs(a[i]) < 0.01) i++;
  while (j > i && Math.abs(a[j - 1]) < 0.01) j--;
  done.set(p, a.slice(Math.max(0, i - 1200), Math.min(a.length, j + 2400)));
  return done.get(p);
}
const wav = (chunks, n) => {
  const b = Buffer.alloc(44 + n * 2); let o = 44;
  b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (const c of chunks) for (const x of c) { b.writeInt16LE(Math.max(-1, Math.min(1, x)) * 32767 | 0, o); o += 2; }
  return b;
};

const only = process.argv.slice(2), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-'));
for (const i of readAll().items) {
  if (only.length && !only.includes(i.id)) continue;
  done.clear();
  const all = voiceLines(i), made = { voice: VOICE }, base = path.join(OUT, i.id), slow = [];
  if (!all.hi.length) continue;
  fs.mkdirSync(path.dirname(base), { recursive: true });
  for (const [part, lines] of Object.entries(all)) {
    if (!lines.length) continue;
    const exact = t => ['Sanskrit', 'Prakrit'].includes(i.language) && all.hi.includes(t);
    const pieces = lines.map(t => t.match(/[^।॥.?!]+/g)?.map(x => x.trim()).filter(x => /\p{L}/u.test(x)) || []);
    const sounds = JSON.parse(execFileSync(path.join(KIT, 'v/bin/python'), [path.join(HERE, 'phonemes.py')], { input: JSON.stringify(pieces.flatMap((p, n) => p.map(t => [t, exact(lines[n])]))) }));
    const chunks = [], start = []; let n = 0, k = 0;
    const add = c => { chunks.push(c); n += c.length; };
    for (const [m, p] of pieces.entries()) {
      start.push(+(n / RATE).toFixed(2));
      for (const t of p) { const a = await say(sounds[k]), per = a.length / RATE / ids(sounds[k]).length; if (per > 0.16 || per < 0.045) slow.push(`${per.toFixed(3)} ${t}`); add(a); add(new Float32Array(RATE * 0.2)); k++; }
      add(new Float32Array(RATE * (/॥/.test(lines[m]) ? 0.45 : 0.15)));
    }
    const f = path.join(tmp, 'x.wav'); fs.writeFileSync(f, wav(chunks, n));
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '32000', f, `${base}.${part}.m4a`]);
    made[part] = { lines, start, seconds: +(n / RATE).toFixed(2) };
  }
  fs.writeFileSync(`${base}.json`, JSON.stringify(made));
  console.log(i.id, Object.entries(made).filter(([, x]) => x.seconds).map(([k, x]) => `${k} ${Math.round(x.seconds)}s`).join(', '), slow.length ? '| check: ' + slow.join(' ; ') : '', unknown.size ? '| unknown ' + [...unknown] : '');
}
fs.rmSync(tmp, { recursive: true });
