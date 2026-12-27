// Checks api/ask.js without reaching GitHub: node tools/ask.test.mjs
import assert from 'node:assert/strict';
const { POST } = await import('../api/ask.js');
let sent = [];
globalThis.fetch = async (url, o) => { sent.push({ url, ...o, body: JSON.parse(o.body) }); return new Response('{}', { status: 201 }); };
const req = (data, origin = 'https://mybhaktisangrah.vercel.app') => new Request('https://mybhaktisangrah.vercel.app/api/ask', { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) }, body: typeof data === 'string' ? data : JSON.stringify(data) });
const call = async d => { const r = await POST(d); return [r.status, (await r.json()).msg]; };
const ok = { name: 'शिव चालीसा', link: 'https://youtu.be/abc', ms: 5000 };

delete process.env.GITHUB_TOKEN;
assert.deepEqual(await call(req(ok)), [503, 'Requests are not open yet.']);
process.env.GITHUB_TOKEN = 't';
assert.deepEqual(await call(req(ok)), [200, 'sent']);
assert.equal(sent.length, 1);
assert.equal(sent[0].url, 'https://api.github.com/repos/Ritish-Jain/BhaktiSangrah/issues');
assert.equal(sent[0].headers.authorization, 'Bearer t');
assert.equal(sent[0].body.title, 'Add prayer: शिव चालीसा');
assert.match(sent[0].body.body, /```text\nName: शिव चालीसा\nLink: https:\/\/youtu.be\/abc\n```/);
// bots: honeypot or instant send get a fake "sent" and nothing reaches GitHub
assert.deepEqual(await call(req({ ...ok, website: 'x' })), [200, 'sent']);
assert.deepEqual(await call(req({ ...ok, ms: 300 })), [200, 'sent']);
assert.deepEqual(await call(req({ name: 'a' })), [200, 'sent']);
assert.equal(sent.length, 1);
// other sites, bad input
assert.equal((await call(req(ok, 'https://evil.example')))[0], 403);
assert.equal((await call(req('{not json')))[0], 400);
assert.equal((await call(req({ ms: 5000 })))[0], 400);
assert.equal((await call(req({ name: 'x'.repeat(121), ms: 5000 })))[0], 400);
assert.equal((await call(req({ link: 'javascript:alert(1)', ms: 5000 })))[0], 400);
assert.equal((await call(req({ link: 'https://a.com b', ms: 5000 })))[0], 400);
// no mentions or code-block escape from visitors' words
sent = [];
await call(req({ name: '@Ritish-Jain ```\n![x](http://e/x.png)', ms: 5000 }));
assert.ok(!sent[0].body.body.includes('```\n!['), 'cannot close the code block');
assert.equal(sent[0].body.body.match(/```/g).length, 2);
// GitHub failing
globalThis.fetch = async () => new Response('bad credentials', { status: 401 });
const oldErr = console.error; console.error = () => {};
assert.equal((await call(req(ok)))[0], 502);
globalThis.fetch = async () => { throw new Error('down'); };
assert.equal((await call(req(ok)))[0], 502);
console.error = oldErr;
console.log('all ask tests pass');
