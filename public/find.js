// Search. Everything there is on the site stands in one list on the page /search/ (render.js). This file sifts that list, there or in a cloth that comes down over any other page,
// and writes what is typed in open threads over the field, whose own letters are not seen. app.js loads it; without it the magnifier in the bar leads to the page.

const WORD = /[^\p{L}\p{N}]+/u, FEW = { lines: 4, events: 3, pages: 6 }, SOME = 6;  // before anything is typed: how many of each kind. After that: how many before "all"

/** Is a typed word one slip away from the beginning of another (two slips when it is long)? A slip: a letter too many, too few, wrong, or two exchanged. */
const near = (a, b) => {
  const may = a.length > 7 ? 2 : 1; if (a.length < 4 || b.length < a.length - may) return false; b = b.slice(0, a.length + may); let older, old = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) { row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1); } if (Math.min(...row) > may) return false; older = old; old = row; }
  return Math.min(...old) <= may;
};

/** flat: from app.js, takes away what does not count when words are compared. still: less motion. menu: closes the menu of a phone. */
export default ({ flat, make, still, menu }) => {
  const $ = s => document.querySelector(s), root = document.documentElement, body = document.body, seek = $('#seek');

  /** Joins a field with a list. Gives back show(), which sifts. */
  const join = (looking, finds) => {
    const field = looking.querySelector('#q'), out = looking.querySelector('output'), pop = [...looking.querySelectorAll('.pop button')], none = finds.querySelector('.nothing');
    const groups = [...finds.querySelectorAll('section')].map((el, i) => {
      const ul = el.querySelector('ul'), more = make('button', 'more lnk', { type: 'button', hidden: true }), g = { el, ul, more, i, kind: el.dataset.kind, open: false }; ul.after(more); more.onclick = () => { g.open = true; show(); g.hits[SOME]?.li.querySelector('a,summary')?.focus(); };
      g.all = [...ul.children].map((li, i) => { const name = flat((li.querySelector('b,summary') ?? li).textContent).trim(), text = flat(li.dataset.find); return { li, i, name, names: name.split(WORD), text, texts: [...new Set(text.split(WORD))] }; }); return g;
    });
    /** The smaller, the better it fits. Infinity: not at all. */
    const fits = (x, w, loose) => x.name.startsWith(w) ? 0 : x.names.some(n => n.startsWith(w)) ? 1 : x.name.includes(w) ? 2 : x.texts.some(n => n.startsWith(w)) ? 3 : x.text.includes(w) ? 4 : loose && (x.names.some(n => near(w, n)) || x.texts.some(n => near(w, n))) ? 6 : Infinity;
    let was = null; const show = () => {
      const words = flat(field.value).split(WORD).filter(Boolean), key = words.join(' '); if (key !== was) for (const g of groups) g.open = false; was = key;
      // First what has every word, then what has every word but for small slips, and at last what has most of them (long words count more). With nothing at all the desks stay: they can be asked.
      const all = groups.flatMap(g => g.all), weigh = loose => { for (const x of all) x.fits = words.reduce((s, w) => s + fits(x, w, loose), 0); return all.some(x => x.fits < Infinity); };
      if (!weigh(false) && !weigh(true) && words.length > 1) { for (const x of all) x.has = words.reduce((s, w) => s + (fits(x, w, true) < Infinity ? w.length : 0), 0); const most = Math.max(...all.map(x => x.has)); if (most > 2) for (const x of all) if (x.has >= most * .75) x.fits = 100 - x.has; }
      const n = all.filter(x => x.fits < Infinity).length; for (const g of groups) { g.hits = g.all.filter(x => x.fits < Infinity || !n && g.kind === 'desks').sort((a, b) => (n ? a.fits - b.fits : 0) || a.i - b.i); g.best = g.hits[0]?.fits ?? Infinity; } groups.sort((a, b) => (words.length && a.best !== b.best ? a.best - b.best : 0) || a.i - b.i);
      for (const g of groups) {
        const most = words.length ? g.open ? Infinity : g.hits.length > SOME + 2 ? SOME : SOME + 2 : FEW[g.kind] ?? 0, rest = g.hits.length - most; g.el.hidden = !Math.min(most, g.hits.length); if (g.el.hidden) continue;
        g.ul.append(...g.hits.map(x => x.li)); for (const x of g.all) x.li.hidden = true; g.hits.forEach((x, i) => { x.li.hidden = i >= most; }); g.more.hidden = !words.length || rest <= 0; g.more.textContent = `${finds.dataset.all} ${g.hits.length}`;
      }
      const now = groups.map(g => g.el); if (now.some((e, i) => finds.children[i] !== e)) finds.prepend(...now);
      out.textContent = words.length ? n : ''; none.hidden = n > 0; finds.classList.toggle('told', words.length > 0); for (const b of pop) b.setAttribute('aria-pressed', flat(b.textContent).trim() === key);
    };
    return show;
  };

  /** The field: large open threads over it, which are plucked by every key; long words become smaller, so all of what is typed can be seen. */
  const dress = (looking, change) => {
    const field = looking.querySelector('#q'), row = field.parentNode, typed = make('span', 'typed thr', { ariaHidden: 'true' }); field.after(typed); row.classList.add('dressed');
    const write = () => { const t = field.value; typed.textContent = t || field.placeholder; row.style.removeProperty('--fit'); const k = Math.min(1, (field.clientWidth - 12) / (typed.offsetWidth || 1)); if (k < 1) row.style.setProperty('--fit', Math.max(.2, k).toFixed(3)); typed.textContent = typed.dataset.t = t; typed.style.translate = `${-field.scrollLeft}px 0`; };
    const typedOne = () => { write(); if (!still) { typed.classList.remove('pluck'); void typed.offsetWidth; typed.classList.add('pluck'); } change(); };
    field.addEventListener('input', typedOne); field.addEventListener('scroll', () => { typed.style.translate = `${-field.scrollLeft}px 0`; }); addEventListener('resize', write); looking.querySelectorAll('.pop button').forEach(b => { b.onclick = () => { field.value = b.getAttribute('aria-pressed') === 'true' ? '' : b.textContent; typedOne(); }; }); write(); return field;
  };
  /** Arrows go from hit to hit, Enter in the field opens the first one. */
  const keys = (box, field) => box.addEventListener('keydown', e => {
    if (e.isComposing) return; const all = () => [...box.querySelectorAll('.finds :is(a,summary,.more)')].filter(x => x.offsetParent), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'Enter' && e.target === field) { e.preventDefault(); if (!field.value.trim() || !box.querySelector('.nothing')?.hidden) return; const first = all()[0]; if (first?.matches('a')) first.click(); else if (first) { first.focus(); first.click(); } }
    if (step) { const list = all(), at = list.indexOf(document.activeElement) + step; e.preventDefault(); if (at < 0) field.focus(); else list[Math.min(at, list.length - 1)]?.focus(); }
  });

  /* the page of its own */
  const page = $('main .looking'); if (page) {
    const show = join(page, $('#finds')), asked = new URLSearchParams(location.search).get('q'), field = page.querySelector('#q'); if (asked) field.value = asked;
    dress(page, () => { show(); const q = field.value.trim(); if (location.protocol !== 'about:') history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname); });  /* about: is the picture in the dashboard, which has no address of its own */ show(); keys($('main'), field); $('#search').onsubmit = e => e.preventDefault(); if (matchMedia('(hover:hover)').matches) field.focus({ preventScroll: true }); return () => field.focus();
  }

  /* the cloth over any other page */
  let box, field, list, before; const fetched = () => list ??= fetch(seek.href).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => new DOMParser().parseFromString(t, 'text/html').querySelector('#finds')).catch(() => { list = null; });
  const hang = () => {
    box = make('div', 'seeker', { role: 'dialog', ariaLabel: seek.textContent.trim() }); box.append($('#asked').content.cloneNode(true)); $('header').after(box); let show = () => {};
    field = dress(box, () => show()); keys(box, field); box.querySelector('form').onsubmit = e => e.preventDefault(); box.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.pathname === location.pathname && a.hash) close(); });
    fetched().then(finds => { if (!finds) { location.href = seek.href; return; } box.append(finds); show = join(box, finds); show(); });
  };
  const set = on => { body.classList.toggle('seeking', on); seek.setAttribute('aria-expanded', on); for (const x of ['main', 'footer', '.dock']) { const e = $(x); if (e) e.inert = on; } };
  const close = () => { if (!body.classList.contains('seeking')) return; set(false); if (still) box.hidden = true; else { box.classList.add('up'); box.addEventListener('animationend', e => { if (e.target === box && !body.classList.contains('seeking')) box.hidden = true; }, { once: true }); } if (box.contains(document.activeElement) || document.activeElement === body) (before?.isConnected ? before : seek).focus({ preventScroll: true, focusVisible: false }); };
  const open = () => { if (body.classList.contains('seeking')) return close(); menu(false); before = document.activeElement; if (!box) hang(); box.hidden = false; box.classList.remove('up'); set(true); field.focus({ preventScroll: true }); field.select(); };
  seek.setAttribute('aria-haspopup', 'dialog'); seek.setAttribute('aria-expanded', 'false'); for (const e of ['pointerenter', 'focus', 'touchstart']) seek.addEventListener(e, fetched, { once: true, passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); const writes = e.target.closest?.('input,textarea,select,[contenteditable]'); if ((e.key === '/' || e.code === 'Slash' && !e.shiftKey) && !writes && !e.metaKey && !e.ctrlKey && !e.altKey || e.code === 'KeyK' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open(); } });
  return open;
};
