// Runs before the page is drawn, so the chosen theme does not flash. Shared by every page.
(() => {
  const root = document.documentElement;
  window.bhakti = {
    CACHE: 'bhakti-v3',
    load() {
      let s; try { s = JSON.parse(localStorage.getItem('state')); } catch {}
      return { favs: {}, recents: {}, prefs: {}, ...(s && typeof s === 'object' ? s : {}) };
    },
    save(s) { try { localStorage.setItem('state', JSON.stringify(s)); } catch {} },
    apply(s) {
      const p = k => s.prefs[k]?.v;
      root.dataset.theme = p('theme') || 'cream';
      root.style.setProperty('--size', p('size') || 1);
      root.style.setProperty('--lead', p('lead') || 1.8);
    },
  };
  bhakti.apply(bhakti.load());
  // Logging out also removes the private copies kept on this device
  document.addEventListener('submit', async e => {
    if (!e.target.matches('[data-logout]')) return;
    e.preventDefault();
    try { localStorage.clear(); for (const k of await caches.keys()) await caches.delete(k); } catch {}
    e.target.submit();
  });
})();
