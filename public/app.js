'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches, phone = innerWidth < 860;
const make = (tag, name, more = {}) => Object.assign(document.createElement(tag), { className: name, ...more });
const draw = (tag, more = {}) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in more) e.setAttribute(k, more[k]); return e; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

let ring = () => {};  // the sound of a touched thread; the music below fills it in

/* one clock for everything that moves on every frame; it rests when nothing needs it */
const beats = new Set(); let last = 0, due = 0;
const beat = now => { const dt = clamp((now - last) / 1000, 0, .05); last = now;  // the time of a frame can lie before the moment that asked for it
  due = 0; for (const f of beats) try { f(dt, now); } catch (e) { beats.delete(f); console.error(e); }  // one broken piece must not stop the others
  if (beats.size) due ||= requestAnimationFrame(beat); };
const go = f => { beats.add(f); if (!due) { last = performance.now(); due = requestAnimationFrame(beat); } }, rest = f => beats.delete(f);
/* is it on screen? On a busy page several reports arrive together, and only the last one counts. */
const watch = (el, f, rootMargin = '0px') => { const o = new IntersectionObserver(s => f(s.at(-1).isIntersecting, o), { rootMargin }); o.observe(el); return o; };
const whenNear = (el, f, rootMargin) => watch(el, (yes, o) => { if (yes) { o.disconnect(); f(); } }, rootMargin);
/* how fast the page is being scrolled, in screens per second */
let speed = 0; { let y = scrollY, t = performance.now(); addEventListener('scroll', () => { const n = performance.now(), d = n - t; if (d > 8) { speed = clamp((scrollY - y) / innerHeight / d * 1000, -6, 6); y = scrollY; t = n; } }, { passive: true }); }

/* what is going on is written on the root element: knitted, loaded, ready (see knit.js) */
const ready = () => root.classList.add('ready'), hears = name => new Promise(ok => { const has = () => root.classList.contains(name); if (has()) return ok(); const o = new MutationObserver(() => { if (has()) { o.disconnect(); ok(); } }); o.observe(root, { attributes: true, attributeFilter: ['class'] }); });

/* menu */
const bar = $('header'), body = document.body, tall = () => innerWidth < 861 && body.classList.contains('nav') ? innerHeight - bar.offsetTop - 16 : bar.offsetHeight; let weft = () => {};
const menu = on => { body.classList.toggle('nav', on); $('#menu').setAttribute('aria-expanded', on); $('main').inert = $('footer').inert = on; weft(); };
$('#menu').onclick = () => menu(!body.classList.contains('nav')); $('#nav').onclick = () => menu(false); addEventListener('resize', () => innerWidth > 860 && body.classList.contains('nav') && menu(false));
addEventListener('keydown', e => e.key === 'Escape' && menu(false));

/* The bar at the top is cloth on a loom. A thread runs along its lower edge across the whole screen, and a shuttle rides on it. The shuttle flies to the item under the pointer
   and weaves the cloth longer for what that item holds; while the bar is rolled up, it shows how far the visitor has read. */
if (!still) {
  const svg = draw('svg', { class: 'weft', 'aria-hidden': 'true' }), first = root.classList.contains('first'), rtl = root.dir === 'rtl', links = $$('nav a:not(.call)'), here = $('nav [aria-current]') ?? $('.logo');
  svg.innerHTML = '<linearGradient id="dyes" gradientUnits="userSpaceOnUse" x1="0" x2="260" y1="0" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#d23a22"/><stop offset=".34" stop-color="#d23a22"/><stop offset=".36" stop-color="#f2ab27"/><stop offset=".6" stop-color="#f2ab27"/><stop offset=".62" stop-color="#15a3a1"/><stop offset=".97" stop-color="#15a3a1"/><stop offset="1" stop-color="#d23a22"/></linearGradient><path/><path class="dyed"/><g><path d="M-34 0Q-22-8.5-10-8.5H10Q22-8.5 34 0 22 8.5 10 8.5H-10Q-22 8.5-34 0Z" fill="#f2ab27" stroke="#12143a" stroke-width="1.6"/><rect x="-14" y="-4" width="28" height="8" rx="4" fill="#12143a"/><path d="M-8-4V4M-4-4V4M0-4V4M4-4V4M8-4V4" stroke="#6fe3de" stroke-width="2.2"/></g>';
  const [, thread, dyed, boat] = svg.children; bar.append(svg); let W, L, end, at = null, over = false;
  let x, v = 0, tx, h = first ? 0 : tall(), u = 0, th = h, d = 0, w = 0, turn = 0, wrote = NaN, waiting = first;  // where the shuttle is, how long the cloth is, how far the thread sags; each with its speed
  const size = () => { W = root.clientWidth; L = bar.offsetLeft; end = Math.max(1, root.scrollHeight - innerHeight); };
  const middle = el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2 - L; };
  const step = dt => {
    v += ((tx - x) * 130 - v * 17) * dt; x += v * dt; u += ((th - h) * 210 - u * 25) * dt; h = Math.max(0, h + u * dt); w += (-d * 560 - w * 6.5) * dt; d += w * dt;
    const busy = clamp((Math.abs(th - h) - 3) / 60); turn += dt * 21 * busy; const wide = bar.offsetWidth, sx = x + (wide / 2 + Math.sin(turn) * wide * .47 - x) * busy, y = h, low = y + d, from = -L, to = W - L, sag = y + d * .3;
    if (!(Math.abs(h - wrote) <= .3)) { wrote = h; bar.style.setProperty('--h', `${h.toFixed(1)}px`); }
    const a = `${sx.toFixed(1)} ${low.toFixed(1)}`, q = (e, m) => `Q${m.toFixed(1)} ${sag.toFixed(1)} ${e}`; thread.setAttribute('d', `M${from} ${y}${q(a, (from + sx) / 2)}${q(`${to} ${y}`, (sx + to) / 2)}`); dyed.setAttribute('d', rtl ? `M${to} ${y}${q(a, (sx + to) / 2)}` : `M${from} ${y}${q(a, (from + sx) / 2)}`);
    const fast = Math.min(.3, Math.abs(v) / 7000 + busy * .16); boat.setAttribute('transform', `translate(${a}) rotate(${clamp(d * .5 + v * .002, -9, 9).toFixed(1)}) scale(${(1 + fast).toFixed(3)} ${(1 - fast * .6).toFixed(3)})`);
    if (Math.abs(v) + Math.abs(tx - x) < .6 && Math.abs(u) + Math.abs(th - h) < .6 && Math.abs(w) < 2 && Math.abs(d) < .15) { h = th; if (h === bar.offsetHeight) { bar.style.removeProperty('--h'); wrote = NaN; if (box && at === null) box.hidden = true; } bar.classList.remove('sewing'); rest(step); }
  };
  /** Where should the shuttle be, and how long the cloth? */
  weft = (pluck = 0) => {
    if (x === undefined || waiting) return; const rolled = body.classList.contains('away') && !over && !body.classList.contains('nav') && !bar.matches(':has(:focus-visible)'), p = clamp(scrollY / end); th = at === null ? tall() : bar.offsetHeight + box.children[at].offsetHeight;
    const goal = rolled ? (rtl ? 1 - p : p) * W - L : middle(over || here); if (Math.abs(goal - tx) > 60) pluck ||= 1; tx = goal; w += pluck * 170; go(step);
  };
  /* what an item holds: woven when the mouse stays on it */
  let box, wait; const show = i => {
    if (!box) { box = make('div', 'pocket', { ariaHidden: 'true' }); box.append($('#under').content.cloneNode(true)); bar.append(box); } box.hidden = false; const lists = [...box.children]; if (!lists[i]?.children.length) i = null;
    lists.forEach((b, n) => { b.classList.toggle('on', n === i); b.style.setProperty('--side', `${(n < i) === rtl ? 46 : -46}px`); }); at = i; weft(1); };
  const hide = () => { clearTimeout(wait); over = false; links.forEach(a => a.classList.remove('at')); if (at !== null) { at = null; box.querySelector('.on')?.classList.remove('on'); } weft(); };
  bar.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || innerWidth < 861) return; clearTimeout(wait); const a = e.target.closest('nav a,#lang,.logo'); if (!a) return; over = a; const i = links.indexOf(a); links.forEach(l => l.classList.toggle('at', l === a)); weft(); wait = setTimeout(() => i < 0 ? at !== null && show(null) : show(i), at === null ? 130 : 70); });
  bar.addEventListener('pointerleave', () => { clearTimeout(wait); wait = setTimeout(hide, 240); }); addEventListener('keydown', e => e.key === 'Escape' && hide()); bar.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { over = e.target.closest('nav a,#lang,.logo') || false; weft(); } }); bar.addEventListener('focusout', () => { over = false; weft(); });
  let was = scrollY; addEventListener('scroll', () => { if (at !== null && Math.abs(scrollY - was) > 40) hide(); if (at === null) was = scrollY; weft(clamp(speed * .08, -.4, .4)); }, { passive: true }); new MutationObserver(() => weft()).observe(body, { attributes: true, attributeFilter: ['class'] });
  /* the thread can be plucked */
  let py = 0; if (mouse) addEventListener('pointermove', e => { const y = bar.getBoundingClientRect().top + h; if ((py < y) !== (e.clientY < y) && py) { w += clamp((e.clientY - py) * 26, -330, 330); go(step); ring(e.clientX / W, 0, .6); } py = e.clientY; }, { passive: true });
  new ResizeObserver(() => { size(); if (x === undefined) { x = tx = first ? (rtl ? W - L + 60 : -L - 60) : middle(here); if (first) { bar.classList.add('sewing'); bar.style.setProperty('--h', '0px'); h = th = 0; if (!waiting) weft(1); } go(step); } else weft(); }).observe(body);
  if (first) hears('ready').then(() => { waiting = false; weft(1); });
}

/* ---------- opening: patterns, a film or photographs, seen through the letters only */
const hero = $('.hero'), tabs = $$('.tabs [data-i]'), film = $('.hero video'), hold = $('#pause'), cover = $('#load'); let held = still, turn = 0, sync = () => {};
const opening = !!cover?.querySelector('canvas');  // the loading screen is at work (knit.js); it says "ready" when it opens
if (hero) {
  const slides = $$('.slide'), show = n => { turn = n; tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); slides.forEach((x, i) => x.classList.toggle('on', i === n)); };
  tabs.forEach((b, i) => { b.onclick = () => show(i); b.addEventListener('animationend', () => show((i + 1) % tabs.length)); });
  hold.onclick = () => { held = !held; hero.classList.toggle('stop', held); hold.setAttribute('aria-label', held ? hold.dataset.play : hold.dataset.hold); sync(); };
}

/* ---------- live threads: loom.js draws them. Without it, or when the machine cannot keep up, the ordinary pictures stay. */
const shown = new Promise(ok => document.prerendering ? document.addEventListener('prerenderingchange', ok, { once: true }) : ok());
const plain = () => {
  root.classList.add('plain'); if (!house?.classList.contains('live')) return; const inside = walked() > 0;  // the Trade House becomes an ordinary section again
  house.classList.remove('live', 'in'); $('.hall').classList.remove('woven', 'open'); $$('.house canvas').forEach(x => x.remove()); $('.stands').innerHTML = stands; if (inside) house.scrollIntoView({ behavior: 'instant' });  // the hall was many screens long
}, weaving = 'loom' in root.dataset && !root.classList.contains('plain') ? import('/loom.js').catch(() => null) : Promise.resolve(null);

/** Fetches the font a text is set in. Only the first one of the list: asked for the whole list, a browser fetches every fallback too. */
const face = (el, from) => { const c = getComputedStyle(el), list = from ? c.getPropertyValue(from) : c.fontFamily; return document.fonts.load(`${c.fontWeight} 40px ${list.trim().split(',')[0]}`, el.textContent); };
/** Puts a live cloth into a box and draws it while it is on screen. Returns the loom, or null. Its threads give way to the pointer only with play: true (the foot of the page);
    the cloth at the top of every page hangs still under the mouse, so nothing disturbs the reading. */
function dress(L, box, { play, ...options }, frame) {
  const canvas = make('canvas', 'loom', { ariaHidden: 'true' }); box.prepend(canvas); let loom; try { loom = new L.Loom(canvas, { max: phone ? 1.5 : 1.6, pitch: phone ? 6.5 : 9, span: mouse ? 4 : 2, ...options }); } catch { canvas.remove(); plain(); return null; }
  let slow = 0, crawl = 0, was = 0, frames = 0, worn = false; const drop = () => { rest(step); plain(); box.classList.remove('woven'); canvas.remove(); };
  const step = (dt, now) => {
    if (!canvas.isConnected) return rest(step);
    // Under 24 pictures a second? First fewer pixels, then no threads at all; under 9, none at once. (A phone saving its battery shows 30, which is fine.)
    crawl = crawl * .9 + (now - was > 110 ? .1 : 0); was = now; if (crawl > .7) return drop();
    if (document.visibilityState === 'visible' && ++frames > 20) { slow = slow * .96 + (dt > .042 ? .04 : 0); if (slow > .6) { slow = 0; frames = 0; if (loom.quality > .5) { loom.quality *= .75; loom.resize(); } else return drop(); } }
    frame(loom, dt, now); if (!worn && loom.drawn) { worn = true; box.classList.add('woven'); loom.onworn?.(); }  // only now may the ordinary picture go
  };
  loom.redraw = () => { if (loom.drawn && beats.has(step)) frame(loom, 0, performance.now()); };  // a canvas is empty after its size has changed: without this it flickers while the window is pulled
  loom.onlost = drop; new ResizeObserver(() => { loom.resize(); loom.redraw(); }).observe(canvas);
  watch(canvas, yes => { frames = 0; yes ? go(step) : rest(step); }, '60px');
  if (!play) return loom;
  // the pointer goes between the threads
  if (mouse) {
    let was = -1; const area = box.closest('.head') ?? box;
    area.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (y < 0 || y > 1) return loom.touch(null); loom.touch(x, y); const n = Math.floor(x * loom.count / 4); if (n !== was) { if (was >= 0) ring(x, y, Math.min(1, Math.abs(n - was) / 4 + .25)); was = n; } }, { passive: true });
    area.addEventListener('pointerleave', () => { loom.touch(null); was = -1; });
  } else box.addEventListener('pointerdown', e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; for (let k = -2; k <= 2; k++) loom.pluck(x + k * .035, y, 1 - Math.abs(k) * .25); ring(x, y, .8); }, { passive: true });
  return loom;
}

/** Words of the page as a stencil for a cloth: white on black, each at the place where the page sets it. */
function stencil(words, box) {
  const c = make('canvas', ''), g = c.getContext('2d'), k = Math.min(1.6, devicePixelRatio || 1), family = getComputedStyle(root).getPropertyValue('--type');
  return { canvas: c, draw() {
    const r = box.getBoundingClientRect(); c.width = Math.max(2, Math.round(r.width * k)); c.height = Math.max(2, Math.round(r.height * k)); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fff'; g.direction = root.dir; g.textAlign = 'start';
    for (const w of words) { const q = w.getBoundingClientRect(); g.font = `700 ${getComputedStyle(w).fontSize} ${family}`; g.fillText(w.textContent, (root.dir === 'rtl' ? q.right : q.left) - r.left, q.top - r.top + g.measureText(w.textContent).fontBoundingBoxAscent); }
  } };
}

/* the opening: the second sentence is dyed into the threads, which lie calm everywhere else */
function setHero(L) {
  const { seed, ease } = L, shape = stencil($$('.say-2 .thr'), hero), BATHS = [[4, 3, 0], [2, 3, 0], [5, 3, 0]]; let t = 0, since = 0, p = 0, slip = 0, from, to, bath = 0;
  // the night blue and the indigo would tear holes in letters on a night-blue ground, so these letters take the bright dyes only
  const loom = dress(L, hero, { pitch: phone ? 4.4 : 5.6, motif: phone ? 130 : 250, behind: seed('silk'), dyes: ['#f3f1ea', '#5b60e6', '#d23a22', '#f2ab27', '#15a3a1', '#3fa639', '#d23a22'] }, (loom, dt) => {
    if (opening && !root.classList.contains('ready')) dt = 0; const now = loom.now, go = held ? 0 : dt; t += dt; speed *= Math.exp(-dt * 5);
    since += go; const next = turns[tabs.length ? turn : Math.floor(since / 7) % turns.length]; if (to === from && next !== from && loom.sources[next].ready) { to = next; p = 0; if (loom.sources[next].film) now.bath = BATHS[bath++ % 3]; } if (to !== from && (p += go / 2.4) >= 1) { from = to; p = 0; }
    slip += (Math.min(.16, Math.abs(speed) * .03) - slip) * Math.min(1, dt * 8); Object.assign(now, { thick: .9, fold: .4, detail: .6, edge: 1, gain: 1.16, ground: [.033, .036, .112], veil: [0, 0, .5, 1], low: [.8, 1] });
    loom.from = from; loom.to = to; loom.draw(go, { slip: .004 + slip + (1 - ease((t - .1) / 2)) * .75, progress: p, drop: ease(t / 1.1) });
  });
  if (!loom) return; shape.draw(); loom.cut(shape.canvas); const patterns = ['kalash', 'aleppo', 'khan'].map(w => loom.add(seed(w))), reel = film ? loom.add(film) : -1, pictures = $$('.slide img').map(i => { i.loading = 'eager'; return loom.add(i); });
  const turns = pictures.length ? pictures : film ? [patterns[0], reel, patterns[1], reel, patterns[2], reel] : patterns; from = to = pictures.length ? patterns[0] : turns[0];
  const again = () => { shape.draw(); loom.load(loom.sources[loom.shape]); }; new ResizeObserver(again).observe(hero); face($('.say-2 .thr'), '--type').then(again, () => {}); hero.classList.add('go');
  /* the film comes last, after everything the visitor waits for; the small file on phones and slow lines, none at all if the visitor saves data */
  if (film && !navigator.connection?.saveData) {
    const s = loom.sources[reel], see = () => { s.ready ? s.fresh = true : loom.load(s); film.requestVideoFrameCallback?.(see); }; film.requestVideoFrameCallback ? film.requestVideoFrameCallback(see) : film.addEventListener('timeupdate', see); let inView = true, late = false;
    sync = () => { if (!late || held || !inView) return film.pause(); if (!film.src) film.src = innerWidth < 860 || /2g|3g/.test(navigator.connection?.effectiveType || '') ? film.dataset.small : film.dataset.wide; film.play().catch(() => {}); };
    watch(hero, yes => { inView = yes; sync(); }); setTimeout(() => { late = true; sync(); }, 4000);
  }
}

/* very large words are ribbons of threads (style.css: .thr). They open near the pointer. The first sentence of the opening and the names below it also open towards the edges of the screen
   and close on the way to its middle. Words that a cloth has dyed into its own threads stay as they are. */
if (!still) {
  const words = new Map($$('.thr').map(el => [el, { roll: !!el.closest('.range,.hero'), first: !!el.closest('.hero'), cloth: el.closest('.say-2,.sign')?.closest('.hero,.hall'), rest: 32, full: 100, near: 94, now: NaN, set: NaN }])), seen = new Set(); let px = -1e4, py = -1e4, quiet = 0;
  // The opening sentence is smaller than the names. Its threads open only so far that each stays about a pixel wide, or a word under the pointer would fade away. (A thread is 22/1000 of the type size; tools/font/pen.mjs has the rule.)
  const fit = () => { for (const [el, w] of words) if (w.first) w.full = w.near = 100 * clamp((1.07 - (.7 + .3 / devicePixelRatio) / (.022 * parseFloat(getComputedStyle(el).fontSize))) / .97, .5, .94); }; fit(); addEventListener('resize', fit);
  const step = dt => {
    let moved = 0; const all = [...seen].map(el => [el, words.get(el), el.getBoundingClientRect()]).filter(([, w]) => !w.cloth?.classList.contains('woven')), off = y => Math.abs(y / innerHeight - .5) * 2;  // off: 0 in the middle of the screen, 1 at its edge
    for (const [el, w, r] of all) {
      const far = Math.hypot(Math.max(r.left - px, 0, px - r.right), Math.max(r.top + r.height * .2 - py, 0, py - r.bottom + r.height * .2)), y = (r.top + r.bottom) / 2;
      const shut = w.first ? clamp(off(y + scrollY), .42, .68) : .42, wide = w.first ? Math.max(.78, shut + .16) : .92;  // the opening sentence is closed where the page begins, however high that is on a phone, and open before it slips under the bar
      const base = w.roll ? 12 + (w.full - 12) * clamp((off(y) - shut) / (wide - shut)) : w.rest, to = base + (w.near - base) * clamp(1 - far / 150) ** 2;
      if (Number.isNaN(w.now)) w.now = to; w.now += (to - w.now) * (1 - Math.exp(-dt * 6)); const q = Math.round(w.now / 2) * 2; if (q !== w.set) { w.set = q; el.style.setProperty('--w', q); moved = 1; }
    }
    quiet = moved ? 0 : quiet + dt; if (quiet > .7) rest(step);
  };
  const wake = () => { if (seen.size) { quiet = 0; go(step); } };
  const eye = new IntersectionObserver(s => { for (const x of s) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target); wake(); }, { rootMargin: '20% 0px' }); for (const el of words.keys()) eye.observe(el);
  addEventListener('scroll', wake, { passive: true }); if (mouse) { addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; wake(); }, { passive: true }); root.addEventListener('pointerleave', () => { px = py = -1e4; wake(); }); }
}

/* ---------- the Trade House: an exhibition one walks through by scrolling. Its name is woven into a curtain that parts in the middle; behind it hall.js draws the hall and leads the visitor from picture to picture.
   Without live threads it is an ordinary large section with all its pictures. */
const house = root.classList.contains('plain') || !('loom' in root.dataset) ? null : $('.hall')?.closest('.house'), walked = () => -house.getBoundingClientRect().top / $('.world').clientHeight;  // in screens
const stands = house && $('.stands').innerHTML;  // as the page brought it
if (house) { const all = $$('.stand'); if (innerWidth / innerHeight < 1.05) all.slice(7).forEach(x => { x.hidden = true; }); house.style.setProperty('--n', all.filter(x => !x.hidden).length);  // seven stops are a long walk for a thumb
  // A returning visitor stands where they left, counted in the long page, but the page is still short: growing must not push them on. Anyone else keeps what they are looking at.
  const back = /back|reload/.test(performance.getEntriesByType('navigation')[0]?.type); if (back) root.style.overflowAnchor = 'none'; house.classList.add('live'); if (back) { house.offsetHeight; root.style.overflowAnchor = ''; } }
const parted = a => clamp((a - .12) / .95);  // how far the curtain is open at this point of the walk
async function openHall() {
  const { Hall, Tour } = await import('/hall.js'), tour = new Tour(house, root.dir === 'rtl'); let at = walked();
  const hall = dress({ Loom: Hall }, $('.world'), { max: phone ? 1.4 : 1.6 }, (hall, dt) => { if (tour.fits()) at = walked(); tour.frame(hall, dt, at, parted(at)); }); if (!hall) return;
  // a phone is turned, a window changes: the hall is measured again, and the visitor still stands before the same picture
  new ResizeObserver(() => {
    if (tour.fits()) return; tour.measure(); if (at > 0 && at < tour.all) { const away = body.classList.contains('away'); scrollTo({ top: scrollY + (at - walked()) * tour.H, behavior: 'instant' }); requestAnimationFrame(() => body.classList.toggle('away', away)); }  // the bar at the top stays as it is
    hall.redraw();
  }).observe($('.hall'));
  const word = $('.tag .thr'); if (word) face(word).then(() => tour.measure(), () => {});
  // whoever comes with the keyboard is taken to the picture that has the focus
  const lead = () => { const a = house.querySelector(':focus-visible'); if (!a) return; const i = tour.stops.findIndex(x => x.li.contains(a)); scrollTo({ top: tour.scroll(i < 0 ? tour.stops.length : i), behavior: 'instant' }); }; house.addEventListener('focusin', lead); lead();
}
function hangCurtain(L) {
  const { seed, ease } = L, hall = $('.hall'), shape = stencil($$('.sign .thr'), hall); let near = 0, bare = false;
  const loom = dress(L, hall, { pitch: phone ? 4.6 : 6, motif: phone ? 150 : 300, behind: seed('silk road'), dyes: ['#f3f1ea', '#5b60e6', '#d23a22', '#f2ab27', '#15a3a1', '#3fa639', '#15a3a1'] }, (loom, dt) => {
    const a = walked(), part = parted(a), gone = part >= 1; if (gone !== bare) { bare = gone; loom.canvas.style.visibility = gone ? 'hidden' : ''; hall.classList.toggle('open', gone); } if (gone) return; near += (clamp(1 + a) - near) * Math.min(1, dt * 6); hall.style.setProperty('--near', (1 + part * .3).toFixed(3));
    Object.assign(loom.now, { thick: .92, fold: .5, detail: .6, edge: 1, gain: 1.16, ground: [.033, .036, .112], part }); loom.draw(dt, { slip: .004 + (1 - ease(near * 1.12 - .1)) * .8 });
  });
  if (!loom) return; shape.draw(); loom.cut(shape.canvas); loom.from = loom.to = loom.add(seed('atlas'));  // atlas: the ikat silk of Uzbekistan
  const again = () => { shape.draw(); loom.load(loom.sources[loom.shape]); }; new ResizeObserver(again).observe(hall); face($('.sign .thr'), '--type').then(again, () => {});
}

/* every inner page hangs its cloth from the top edge */
function hangCloth(L, box) {
  const { seed, ease, soft, mix } = L, img = box.querySelector('img'), kind = box.dataset.weave, lost = box.dataset.cloth === 'lost'; let t = 0, began, a, b = -1, p = 0, slip = 0;
  const loom = dress(L, box, { motif: phone ? 200 : 300, behind: seed(box.dataset.cloth + '-back') }, (loom, dt, clock) => {
    t = (clock - (began ??= clock)) / 1000 + (root.classList.contains('peeked') ? 5 : 0); speed *= Math.exp(-dt * 5); if (b >= 0 && loom.sources[b].ready && t > .9) p = Math.min(1, p + dt / 1.9); const now = loom.now, w = soft(p), woven = kind && kind !== 'fibers' ? 1 : 0;
    now.loose = phone ? .16 : .2; now.weft = img ? w * woven : lost ? 0 : ease((t - .9) / 2.4) * .8; now.twill = kind === 'clothes' ? 1 : 0; now.fold = mix(.4, .3, w); now.detail = mix(.5, .8, w); now.gain = mix(1, 1.12, w); now.thick = kind === 'fibers' ? mix(.98, .88, w) : .99;
    slip += (Math.abs(speed) * .02 - slip) * Math.min(1, dt * 10); loom.from = a; loom.to = b < 0 ? a : b;
    loom.draw(dt, { slip: (lost ? .09 + .05 * Math.sin(t * .7) : mix(.013, .002, w)) + slip + (1 - ease((t - .15) / 1.7)) * .5, progress: p, drop: ease(t / 1.2) });
  });
  if (!loom) return; a = loom.add(seed(box.dataset.cloth)); if (img) b = loom.add(img);
}

/* the name at the foot of the page, dyed into the threads */
async function weaveName(L, box) {
  const text = box.textContent.trim(), family = getComputedStyle(box).fontFamily; await face(box).catch(() => {});
  const shape = make('canvas', ''); const draw = () => { const w = shape.width = 1600, h = shape.height = Math.max(2, Math.round(1600 * box.clientHeight / box.clientWidth)), g = shape.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.direction = root.dir; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `700 400px ${family}`; const m = g.measureText(text), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, room = h * (1 - parseFloat(getComputedStyle(box).paddingBottom) / box.clientHeight), k = Math.min(w * .88 / m.width, room * .8 / tall); g.font = `700 ${400 * k}px ${family}`; g.fillText(text, w / 2, room / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k / 2); };
  draw(); let t = 0, near = 0; const { seed, ease } = L;
  const loom = dress(L, box, { play: true, motif: phone ? 150 : 250, behind: seed('footer') }, (loom, dt) => { t += dt; const r = box.getBoundingClientRect(), come = clamp((innerHeight - r.top) / Math.min(r.height, innerHeight)); near += (come - near) * Math.min(1, dt * 5); Object.assign(loom.now, { thick: .8, fold: .3, detail: .4, veil: [0, 0, 1, 0] }); loom.draw(dt, { slip: .012 + (1 - ease(near * 1.08)) * .7 }); });
  if (!loom) return; loom.cut(shape); loom.from = loom.to = loom.add(seed(text)); new ResizeObserver(() => { draw(); loom.load(loom.sources[loom.shape]); }).observe(box);
}

/* the cloth of an event follows the pointer over the list */
function peek(L) {
  const list = $('#list'); if (!mouse || !list?.querySelector('.ev')) return; let box, loom, x = 0, y = 0, X, Y, a, b, p = 1, t = 0; const known = new Map();
  const step = dt => {
    X ??= x; Y ??= y; X += (x - X) * Math.min(1, dt * 9); Y += (y - Y) * Math.min(1, dt * 9); box.style.transform = `translate(${X + (root.dir === 'rtl' ? -200 : 200)}px,${Y}px) rotate(${clamp((x - X) * .05, -9, 9)}deg)`; t += dt; p = Math.min(1, p + dt / .75); if (p >= 1) a = b; loom.from = a; loom.to = b;
    Object.assign(loom.now, { loose: .14, weft: .84, fold: .5, detail: .6, thick: 1, gain: 1 }); loom.draw(dt, { slip: .014 + clamp(Math.abs(x - X) / 900, 0, .2), progress: p }); if (!box.classList.contains('on') && t > 1) rest(step);
  };
  const show = li => {
    if (!box) { box = make('div', '', { id: 'peek', ariaHidden: 'true' }); const c = make('canvas', ''); box.append(c); document.body.append(box); try { loom = new L.Loom(c, { pitch: 6, motif: 150, max: 1.6, span: 2 }); } catch { box.remove(); return list.removeEventListener('pointerover', over); } }
    const id = li.dataset.cloth; if (!known.has(id)) known.set(id, loom.add(L.seed(id)));
    if (a === undefined) a = b = known.get(id); else if (known.get(id) !== b) { a = b; b = known.get(id); p = 0; } if (!box.classList.contains('on')) { X = x; Y = y; t = 0; } box.classList.add('on'); go(step);
  };
  const over = e => { const li = e.target.closest('.ev'); if (li && e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; show(li); } };
  list.addEventListener('pointerover', over); list.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true }); const hide = () => { box?.classList.remove('on'); t = 0; }; list.addEventListener('pointerleave', hide); addEventListener('scroll', hide, { passive: true });
}

/** A still piece of cloth for the style sheet, used inside the city names. Without white threads: they would vanish on the page. */
function sample(L) {
  if (!$('.run')) return; const c = make('canvas', ''); Object.assign(c.style, { position: 'fixed', width: '1400px', height: '420px', visibility: 'hidden' }); document.body.append(c);
  try { const loom = new L.Loom(c, { pitch: 7, motif: 210, max: 1, dyes: ['#f2ab27', ...L.DYES.slice(1)] }); loom.add(L.seed('cities')); loom.now.weft = 1; loom.now.fold = .2; loom.draw(.5, { slip: .012 }); c.toBlob(b => { if (b) { $('.run').style.setProperty('--cloth', `url(${URL.createObjectURL(b)})`); $('.diary').classList.add('cloth-type'); } loom.gl.getExtension('WEBGL_lose_context')?.loseContext(); c.remove(); }); } catch { c.remove(); }
}

if (!opening) shown.then(ready);
// The knitted piece waits for the letters of the first screen only, not for every font of the page.
const letters = () => Promise.all(['h1 .thr', '.hero-foot p', 'nav a'].map($).filter(Boolean).map(x => face(x))).catch(() => {});
weaving.then(async L => {
  await shown; if (opening) await hears('knitted');  // heavy work waits until the knitted piece is finished and rests
  if (!L) plain(); else if (hero) setHero(L); if (opening) Promise.race([letters(), new Promise(ok => setTimeout(ok, 1500))]).then(() => requestAnimationFrame(() => root.classList.add('loaded'))); if (!L) return; if (house) whenNear(house, () => { hangCurtain(L); openHall().catch(plain); }, '1100px'); $$('.cloth').forEach(x => hangCloth(L, x)); const later = window.requestIdleCallback ?? (f => setTimeout(f, 300)); later(() => { peek(L); sample(L); const name = $('.big'); if (name) whenNear(name, () => weaveName(L, name), '500px'); });
});
/* ---------- motion on scroll. Only what is still below the screen is marked, so nothing is hidden without this file. */
if (!still) {
  /* headings are woven in, line by line; no letter is ever cut from its neighbour, so Arabic stays joined */
  const lines = h => {
    const kept = [...h.childNodes]; if (h.children.length) { [...h.children].forEach((x, i) => { x.classList.add('ln'); x.style.setProperty('--i', i); }); return () => [...h.children].forEach(x => x.classList.remove('ln')); }
    const words = h.textContent.trim().split(/\s+/).map(w => make('span', '', { textContent: w })); h.replaceChildren(...words.flatMap((w, i) => i ? [' ', w] : [w])); const rows = []; let top;
    for (const w of words) { const y = w.offsetTop; if (top === undefined || Math.abs(y - top) > 8) { rows.push([]); top = y; } rows.at(-1).push(w.textContent); }
    h.replaceChildren(...rows.map((r, i) => { const x = make('span', 'ln', { textContent: r.join(' ') }); x.style.setProperty('--i', i); return x; })); return () => h.replaceChildren(...kept);
  };
  const weave = h => { if (h.dataset.done) return; h.dataset.done = 1; const undo = lines(h); h.classList.remove('wait'); h.classList.add('weave'); const n = h.querySelectorAll('.ln').length; setTimeout(() => { h.classList.remove('weave'); undo(); }, 1250 + n * 130); };
  const below = x => x.getBoundingClientRect().top > innerHeight * .92, titles = $$('h1:not(.hero h1,.house h1),h2:not(.ranges-top h2,#faq h2,.house h2),.three h3,.head .city'), parts = $$('.top p,.top .lnk,.ev,.range-in>.pic,.range-say>*,.bits li,.story>div>:not(h2),.brands li,#desks li,.facts li,.prose:not(.post)>*,.post>:not(h1,.lead,img),#wa>*,footer .cols>*,footer .end,.quote figcaption,.stats div,.since li,.where p,.map,.places li,.tags li,.invite>*');
  const count = dd => { const m = /^(\D*)(\d+)(\D*)$/.exec(dd.textContent.trim()); if (!m) return; const from = performance.now(), step = now => { const k = clamp((now - from) / 1700); dd.textContent = m[1] + Math.round(m[2] * (1 - (1 - k) ** 4)) + m[3]; if (k < 1) requestAnimationFrame(step); }; step(from); };
  const eye = new IntersectionObserver(seen => { let n = 0; for (const { target: x, isIntersecting } of seen) { if (!isIntersecting) continue; eye.unobserve(x); if (titles.includes(x)) { weave(x); continue; } x.style.animationDelay = `${Math.min(n++ * 70, 420)}ms`; x.classList.replace('wait', 'seen'); const dd = x.querySelector('dd'); if (dd) count(dd); } }, { rootMargin: '0px 0px -9% 0px' });
  // a heading that can already be read stays as it is
  const start = opened => { for (const h of titles) if (!below(h) && (opened || getComputedStyle(h).opacity < 1 || !performance.getEntriesByType('paint').length)) weave(h); }; for (const h of titles.filter(below)) { h.classList.add('wait'); eye.observe(h); } for (const x of parts.filter(below)) { x.classList.add('wait'); eye.observe(x); }
  if (opening) hears('ready').then(() => start(true)); else shown.then(() => start());
  /* photographs come in strip by strip, small ones only glide */
  const settle = new IntersectionObserver(seen => { let n = 0; for (const { target: x, isIntersecting } of seen) if (isIntersecting) { settle.unobserve(x); x.style.animationDelay = x.style.transitionDelay = `${Math.min(n++ * 60, 300)}ms`; x.classList.remove('low'); x.classList.add('there'); } }, { rootMargin: '0px 0px -6% 0px' });
  for (const x of $$('.cards li,.posts li').filter(below)) { x.classList.add('photo', 'low'); settle.observe(x); } for (const x of $$('.story>.pic,.strip img,.gallery img,.shots img+img').filter(below)) { x.classList.add('strips', 'low'); settle.observe(x); }
  /* the quotation, word by word */
  const q = $('.quote blockquote'); if (q) { const w = q.textContent.trim().split(/\s+/); q.replaceChildren(...w.flatMap((x, i) => { const s = make('span', 'wd', { textContent: x }); s.style.setProperty('--k', (i / w.length).toFixed(3)); return i ? [' ', s] : [s]; })); }
  /* hung samples and fringes swing with the scroll */
  const hung = $$('.hung'), on = new Set(); if (hung.length) { let reach = 1; new ResizeObserver(() => { reach = Math.min(1, 380 / hung[0].offsetWidth); }).observe(hung[0]);  // wide pieces swing less, or they would touch
    const swing = hung.map((_, i) => ({ a: 0, v: 0, k: 34 + i * 7 })), step = dt => { hung.forEach((x, i) => { const s = swing[i]; s.v += (-s.a * s.k - s.v * 1.5 + speed * (i % 2 ? -16 : 20)) * dt; s.a += s.v * dt; x.style.rotate = `${(s.a * reach).toFixed(3)}deg`; }); if (!hero) speed *= Math.exp(-dt * 5); }; new IntersectionObserver(s => { for (const x of s) x.isIntersecting ? on.add(x.target) : on.delete(x.target); on.size ? go(step) : rest(step); }).observe(hung[0].parentElement); }
  let before = scrollY; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - before) < 8) return; body.classList.toggle('away', y > before && y > 500); before = y; }, { passive: true });
}

/* ---------- mouse: the pointer is a needle (style.css) and pulls a thread; labels, buttons and photographs answer it */
if (!still && mouse) {
  const look = root.dataset.look; let x = -99, y = -99, pull, lean, tag, line; const middle = b => { const r = b.getBoundingClientRect(); return [(x - r.left) / r.width * 2 - 1, (y - r.top) / r.height * 2 - 1]; };
  if (look) {
    const svg = draw('svg', { id: 'thread', 'aria-hidden': 'true' }); line = draw('path'); svg.append(line); tag = make('div', '', { id: 'tag', ariaHidden: 'true', textContent: look }); document.body.append(svg, tag);
    const N = 20, L = 8.5, pts = []; let quiet = 0, dx = 0, dy = 0;
    const step = dt => {
      const f = Math.min(1, dt * 60), eyeX = x + 21, eyeY = y + 23; if (!pts.length) for (let i = 0; i < N; i++) pts.push({ x: eyeX, y: eyeY, a: eyeX, b: eyeY }); let moved = 0;
      for (const p of pts) { const vx = (p.x - p.a) * .9, vy = (p.y - p.b) * .9; p.a = p.x; p.b = p.y; p.x += vx * f; p.y += (vy + .42) * f; moved += Math.abs(vx) + Math.abs(vy); } pts[0].x = eyeX; pts[0].y = eyeY;
      for (let k = 0; k < 5; k++) for (let i = 1; i < N; i++) { const a = pts[i - 1], b = pts[i], ux = b.x - a.x, uy = b.y - a.y, d = Math.hypot(ux, uy) || .01, m = (d - L) / d; if (d <= L) continue; if (i === 1) { b.x -= ux * m; b.y -= uy * m; } else { a.x += ux * m / 2; a.y += uy * m / 2; b.x -= ux * m / 2; b.y -= uy * m / 2; } }
      let s = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`; for (let i = 1; i < N - 1; i++) s += `Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${((pts[i].x + pts[i + 1].x) / 2).toFixed(1)} ${((pts[i].y + pts[i + 1].y) / 2).toFixed(1)}`; line.setAttribute('d', s);
      dx += (x - dx) * Math.min(1, dt * 14); dy += (y - dy) * Math.min(1, dt * 14); tag.style.transform = `translate(${dx}px,${dy}px)`; quiet = moved < 1.2 ? quiet + dt : 0; if (quiet > .6) rest(step);
    };
    document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; svg.classList.toggle('on', !e.target.closest?.('.hero,.head')); go(step); } }, { passive: true });  // over the top of a page the needle comes without its thread
    root.addEventListener('pointerleave', () => { svg.classList.remove('on'); tag.className = ''; });
    /* a cross stitch where the mouse is pressed */
    document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; const s = make('i', 'stitch'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; document.body.append(s); setTimeout(() => s.remove(), 900); });
    addEventListener('scroll', () => tag.className = '', { passive: true });
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; const over = e.target.closest ? e.target : document.body; if (tag) tag.className = over.closest('.cards .pic,.posts .pic') ? 'on' : '';
    const b = over.closest('.btn,.lnk'); if (pull && pull !== b) pull.style.translate = ''; pull = b; if (b) { const [i, j] = middle(b); b.style.translate = `${i * 8}px ${j * 6}px`; }
    const p = over.closest('.cards a,.posts a'); if (lean && lean !== p) { lean.style.removeProperty('--px'); lean.style.removeProperty('--py'); } lean = p; if (p) { const [i, j] = middle(p); p.style.setProperty('--px', i.toFixed(2)); p.style.setProperty('--py', j.toFixed(2)); }
  }, { passive: true });
}

/* common questions */
const faq = $('#faq');
if (faq) { $('#ask').onclick = () => faq.showModal(); $('#faq-x').onclick = () => faq.close(); faq.addEventListener('click', e => e.target === faq && faq.close()); }

/* music: browsers allow sound only after a click, so it begins with the first one, unless the visitor turned it off before */
const tune = $('#tune');
if (tune) {
  const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const song = new Audio(); song.loop = true; song.preload = 'none'; song.volume = 0; let want = keep('music') !== 'off', fade;
  const level = to => { clearInterval(fade); fade = setInterval(() => { const v = song.volume + (to > song.volume ? .02 : -.04); song.volume = Math.min(.4, Math.max(0, v)); if (to ? v >= to : v <= 0) { clearInterval(fade); if (!to) song.pause(); } }, 60); };
  const start = async () => { if (!song.src) { song.src = '/audio/calm.m4a'; const at = Number(keep('music-at')); if (at) song.currentTime = at; } try { await song.play(); tune.setAttribute('aria-pressed', 'true'); level(.4); return true; } catch { return false; } };
  const stop = () => { tune.setAttribute('aria-pressed', 'false'); level(0); };
  const first = e => { if (e.target.closest?.('#tune')) return off(); if (want) start().then(ok => ok && off()); }, off = () => { removeEventListener('click', first); removeEventListener('keydown', first); };
  addEventListener('click', first); addEventListener('keydown', first);
  tune.onclick = () => { want = tune.getAttribute('aria-pressed') !== 'true'; keep('music', want ? 'on' : 'off'); want ? start() : stop(); };
  // It carries on from the same second on the next page, and is silent while the tab is hidden.
  if (want && keep('music-at')) start().then(ok => ok && off());
  addEventListener('pagehide', () => { if (!song.paused) keep('music-at', String(song.currentTime)); });
  document.addEventListener('visibilitychange', () => { if (tune.getAttribute('aria-pressed') === 'true') document.hidden ? song.pause() : song.play().catch(() => {}); });
  // While the music is on, a touched thread sounds like a plucked string: low on the left, high on the right, in the key of the song (D minor, which is maqam Nahawand on D).
  const NOTES = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81], RATE = 22050, strings = []; let air, before = 0;
  const string = note => { // a burst of noise goes round and round, a little softer each time
    const f = 440 * 2 ** ((note - 69) / 12), n = Math.round(RATE / f - .5), b = air.createBuffer(1, RATE * 2, RATE), d = b.getChannelData(0); let soft = 0;
    for (let i = 0; i < d.length; i++) d[i] = i <= n ? (soft += (Math.random() * 2 - 1 - soft) * .45) : .4985 * (d[i - n] + d[i - n - 1]);
    for (let i = 0; i < 6000; i++) d[d.length - 1 - i] *= i / 6000;  // no click where it ends
    return { b, rate: f * (n + .5) / RATE };
  };
  ring = (x, y, force) => {
    const now = performance.now(), gap = now - before; if (tune.getAttribute('aria-pressed') !== 'true' || gap < 60) return; before = now;
    try { air ??= new AudioContext(); if (air.state === 'suspended') air.resume(); } catch { return; } const i = Math.min(NOTES.length - 1, Math.floor(clamp(x) * NOTES.length)), { b, rate } = strings[i] ??= string(NOTES[i]);
    const s = new AudioBufferSourceNode(air, { buffer: b, playbackRate: rate }), g = new GainNode(air, { gain: .2 * force * Math.min(1, .45 + gap / 400) }), p = new StereoPannerNode(air, { pan: x * 1.2 - .6 }); s.connect(g).connect(p).connect(air.destination); s.start();
  };
}

/* choosing a kind of event or product */
{
  const things = $$('[data-type]'), field = $('#find'), found = $('#found'), none = $('#none'), pop = $$('.pop button'); let kind = 'all';
  // One Arabic word can be written in several ways, so signs above and below letters do not count, and neither does "the".
  const flat = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/شنيل/g, 'شانيل').replace(/(^|\s)ال(?=\S{2})/g, '$1'), texts = new Map(things.map(x => [x, flat(x.dataset.find ?? '')]));
  const sift = () => {
    const words = field ? flat(field.value).split(/\s+/).filter(Boolean) : []; let n = 0; for (const x of things) { x.hidden = (kind !== 'all' && x.dataset.type !== kind) || !words.every(w => texts.get(x).includes(w)); if (!x.hidden) n++; }
    if (!field) return; found.textContent = words.length ? n : ''; none.hidden = n > 0; for (const b of pop) b.setAttribute('aria-pressed', flat(b.textContent) === words.join(' '));
  };
  const change = f => { document.startViewTransition && !still ? document.startViewTransition(f) : f(); };
  $('#filters')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) change(() => { kind = b.dataset.f; $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); sift(); }); });
  if (field) { field.addEventListener('input', sift); field.addEventListener('keydown', e => { if (e.key === 'Enter') field.blur(); }); for (const b of pop) b.onclick = () => change(() => { field.value = b.getAttribute('aria-pressed') === 'true' ? '' : b.textContent; sift(); }); if (field.value) sift(); }
}

/* events */
const list = $('#list');
if (list) {
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const li of $$('.ev[data-end]')) if (li.dataset.end >= today) li.classList.add('soon');
}

/* the photograph or name you press carries over to the next page */
document.addEventListener('click', e => {
  const a = e.target.closest('.cards a,.ev a,.bits a,.stand a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; $$('.morph').forEach(x => { x.style.viewTransitionName = 'none'; }); const x = a.querySelector('img,.city'); if (!x) return; x.style.viewTransitionName = 'morph';
  // in the exhibition the photograph lies unseen over the woven one (hall.js): now it steps out, in its true shape
  if (!a.closest('.live')) return; const r = x.getBoundingClientRect(), was = x.style.cssText, back = () => { x.style.cssText = was; };
  x.style.cssText += `;width:${r.width}px;height:${r.height}px;transform:translate(${r.left}px,${r.top}px);opacity:1`; setTimeout(back, 2500); addEventListener('pageshow', back, { once: true });  // if the visitor stays, or comes back
});
const m = $('.morph'); if (m) m.style.viewTransitionName = 'morph';

/* contact form opens WhatsApp with the message written */
$('#wa')?.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target); location.href = `https://wa.me/${f.get('desk')}?text=${encodeURIComponent([['name', 'company', 'phone', 'reason'].map(k => f.get(k)).filter(Boolean).join('\n'), f.get('msg')].join('\n\n'))}`; });
