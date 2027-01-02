// A prayer request from the website's form becomes an issue in the GitHub project, so visitors need no GitHub account.
// Needs GITHUB_TOKEN in Vercel: a fine-grained token for this one repository, with only "Issues: Read and write".
const REPO = 'Ritish-Jain/BhaktiSangrah';
const reply = (status, msg) => Response.json({ ok: status === 200, msg }, { status });
// Visitors' words go inside a code block: no @mentions, links or pictures in the issue
const plain = s => String(s ?? '').replace(/[`\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();

export async function POST(request) {
  const origin = request.headers.get('origin');
  let from; try { from = origin && new URL(origin).host; } catch {}
  if (origin && from !== new URL(request.url).host) return reply(403, 'Please send from the website.');
  let d;
  try { d = await request.json(); } catch { return reply(400, 'Could not read the form.'); }
  if (!d || typeof d !== 'object') return reply(400, 'Could not read the form.');
  const name = plain(d.name), link = plain(d.link);
  // Bots fill the hidden field or send at once: tell them it worked and do nothing
  if (d.website || !(d.ms >= 2000)) return reply(200, 'sent');
  if (!name && !link) return reply(400, 'Please write a name or a link.');
  if (name.length > 120 || link.length > 500 || /\s/.test(link)) return reply(400, 'That is too long.');
  if (link && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(link)) return reply(400, 'The link should start with https://');
  if (!process.env.GITHUB_TOKEN) return reply(503, 'Requests are not open yet.');
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'bhakti-sangrah', 'x-github-api-version': '2022-11-28' },
    body: JSON.stringify({ title: `Add prayer: ${(name || link).slice(0, 100)}`, body: `Sent from the website.\n\n\`\`\`text\nName: ${name || '-'}\nLink: ${link || '-'}\n\`\`\`\n` }),
  }).catch(() => null);
  if (!r?.ok) { console.error('GitHub said', r?.status, await r?.text().catch(() => '')); return reply(502, 'Could not send now. Please try again later.'); }
  return reply(200, 'sent');
}
