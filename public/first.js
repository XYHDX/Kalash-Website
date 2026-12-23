// Runs before the page is drawn: marks the first visit (loading screen, menu entrance) and a change of language.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { if (!sessionStorage.getItem('seen')) { sessionStorage.setItem('seen', '1'); if (!still) root.classList.add('first'); } } catch {}
  const lang = u => { try { return /^\/en(\/|$)/.test(new URL(u).pathname); } catch { return null; } };
  addEventListener('pageswap', e => { const to = e.activation?.entry?.url; if (e.viewTransition && to && lang(to) !== lang(location.href)) e.viewTransition.types.add('lang'); });
  addEventListener('pagereveal', e => { const from = window.navigation?.activation?.from?.url; if (e.viewTransition && from && lang(from) !== lang(location.href)) e.viewTransition.types.add('lang'); });
})();
