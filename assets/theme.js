// Runs before the page is drawn, so the chosen theme does not flash. Shared by every page.
(() => {
  const root = document.documentElement;
  window.bhakti = {
    CACHE: 'bhakti-v4',
    load() {
      let s; try { s = JSON.parse(localStorage.getItem('state')); } catch {}
      return { favs: {}, recents: {}, prefs: {}, ...(s && typeof s === 'object' ? s : {}) };
    },
    save(s) { try { localStorage.setItem('state', JSON.stringify(s)); } catch {} },
    apply(s) {
      const p = k => s.prefs[k]?.v;
      root.dataset.theme = p('theme') || 'cream';
      root.dataset.ui = p('ui') === 'hi' ? 'hi' : 'en'; // the site's own words; English unless Hindi is chosen
      root.style.setProperty('--size', p('size') || 1);
      root.style.setProperty('--lead', p('lead') || 1.8);
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg); // the browser's own bar
    },
  };
  bhakti.apply(bhakti.load());
})();
