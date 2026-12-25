// Runs before the page is drawn: marks the first visit (loading screen, menu entrance), a change of language, and the way from an event in the list to its page.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let weak;
  // asking for the page again by hand counts as a first visit
  try { if (!sessionStorage.getItem('seen') || performance.getEntriesByType('navigation')[0]?.type === 'reload') { sessionStorage.setItem('seen', '1'); sessionStorage.setItem('plain', ''); if (!still) root.classList.add('first'); } weak = sessionStorage.getItem('plain'); } catch {}
  // the first headline waits for app.js, which weaves it in, so it is not drawn, taken away and drawn again (style.css: held)
  if (!still) root.classList.add('moves');
  // no live threads for those who want less motion or save data, nor where the page before was too much for the machine (see loom.js, dress() in app.js): ordinary pictures at once
  if (still || weak || navigator.connection?.saveData) root.classList.add('plain');
  const lang = u => { try { return /^\/en(\/|$)/.test(new URL(u).pathname); } catch { return null; } };
  // an event's cloth was open over the list when its link was pressed: it grows into the cloth of the new page
  const event = u => { try { return /\/events\/[^/]+\/$/.test(new URL(u).pathname); } catch { return false; } };
  addEventListener('pageswap', e => { const to = e.activation?.entry?.url, v = e.viewTransition; if (!v || !to) return; if (lang(to) !== lang(location.href)) v.types.add('lang'); else if (event(to) && document.querySelector('#peek.on')) { root.classList.remove('peeked'); v.types.add('peek'); try { sessionStorage.setItem('peek', '1'); } catch {} } });
  addEventListener('pagereveal', e => { const from = window.navigation?.activation?.from?.url, v = e.viewTransition; let peek; try { peek = sessionStorage.getItem('peek'); sessionStorage.removeItem('peek'); } catch {} if (!v || !from) return; if (lang(from) !== lang(location.href)) v.types.add('lang'); else if (peek) { v.types.add('peek'); root.classList.add('peeked'); } });
})();
