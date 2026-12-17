// Offline reading: use the network first, and fall back to the last saved copy.
const CACHE = 'bhakti-v3';
const CORE = ['/assets/style.css', '/assets/app.js', '/assets/theme.js', '/assets/icon.svg', '/assets/fonts/fonts.css',
  ...['mukta-400', 'mukta-600', 'tiro-400'].flatMap(f => [`/assets/fonts/${f}-devanagari.woff2`, `/assets/fonts/${f}-latin.woff2`])];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(login|logout|add|edit|delete|manage|media|api)(\/|$)/.test(url.pathname)) return;
  const key = url.pathname + (/^\?puja=\d+$/.test(url.search) ? url.search : '');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key) || await cache.match(url.pathname);
    const net = fetch(e.request).then(async r => {
      if (r.ok && !r.redirected) await cache.put(key, r.clone()); // a redirect means the login page: never save that
      else if (r.status === 404) await cache.delete(key);
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    try {
      // With a saved copy, do not wait more than 3 seconds on a weak signal
      return await (saved ? Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]) : net);
    } catch {
      return saved || (e.request.mode === 'navigate' && await cache.match('/offline/')) || Response.error();
    }
  })());
});
