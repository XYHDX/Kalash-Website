'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* menu */
const menu = on => { document.body.classList.toggle('nav', on); $('#menu').setAttribute('aria-expanded', on); };
$('#menu').onclick = () => menu(!document.body.classList.contains('nav')); $('#nav').onclick = () => menu(false);
addEventListener('keydown', e => e.key === 'Escape' && menu(false));

/* opening photographs: the bar under each name is the clock */
const hero = $('.hero'), tabs = $$('.tabs [data-i]');
if (tabs.length > 1) {
  const slides = $$('.slide'), show = n => { tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); slides.forEach((x, i) => x.classList.toggle('on', i === n)); };
  const hold = on => { hero.classList.toggle('stop', on); const p = $('#pause'); p.setAttribute('aria-label', on ? p.dataset.play : p.dataset.hold); };
  tabs.forEach((b, i) => { b.onclick = () => show(i); b.addEventListener('animationend', () => show((i + 1) % tabs.length)); });
  $('#pause').onclick = () => hold(!hero.classList.contains('stop')); if (!still) hero.classList.add('go');
}

/* opening video: the small file on phones and slow lines, none at all if the visitor saves data or wants less motion */
const film = $('.media video');
if (film) {
  const button = $('#pause'), net = navigator.connection || {}; let held = still || !!net.saveData, inView = true;
  const play = () => { if (!film.src) film.src = innerWidth < 860 || /2g|3g/.test(net.effectiveType || '') ? film.dataset.small : film.dataset.wide; film.play().catch(() => {}); };
  const sync = () => { hero.classList.toggle('stop', held); button.setAttribute('aria-label', held ? button.dataset.play : button.dataset.hold); held || !inView ? film.pause() : play(); };
  film.addEventListener('playing', () => film.classList.add('on'));
  /* loading screen: leaves when the video can play, or after 3.5 seconds at the latest */
  const root = document.documentElement, cover = $('#load');
  if (cover && root.classList.contains('first')) {
    const bar = cover.querySelector('i'), leave = () => { clearInterval(tick); bar.style.transform = 'none'; root.classList.add('ready'); }, began = performance.now();
    const tick = setInterval(() => { const t = performance.now() - began, got = film.buffered.length && film.duration ? film.buffered.end(film.buffered.length - 1) / film.duration : 0; bar.style.transform = `scaleX(${Math.max(got, Math.min(t / 4500, .9))})`; if (t > 3500 || (t > 1100 && film.readyState > 2) || held) leave(); }, 80);
  }
  button.onclick = () => { held = !held; sync(); };
  new IntersectionObserver(([x]) => { inView = x.isIntersecting; sync(); }).observe(hero);
  hero.classList.add('go');
}

/* motion on scroll: headings rise word by word, everything else follows in order */
if (!still) {
  const words = $$('h2'), parts = $$('.top p,.diary>div:first-child>:not(h2),.ev,.house>div:last-child>:not(h1,h2),.story>div>:not(h2,dl),dl div,.three>div>p,.quote>*,.brands li,#desks li,.facts li,.prose:not(.post)>*,.post>:not(h1,.lead),#wa>*,footer .cols>*,footer .end,footer .big');
  const below = x => x.getBoundingClientRect().top > innerHeight * .92;
  const count = dd => { const m = /^(\D*)(\d+)(\D*)$/.exec(dd.textContent.trim()); if (!m) return; const from = performance.now(), step = now => { const k = Math.min(1, (now - from) / 1500); dd.textContent = m[1] + Math.round(m[2] * (1 - (1 - k) ** 4)) + m[3]; if (k < 1) requestAnimationFrame(step); }; step(from); };
  const eye = new IntersectionObserver(seen => { let n = 0; for (const { target: x, isIntersecting } of seen) { if (!isIntersecting) continue; eye.unobserve(x); const kids = x.classList.contains('words') ? [...x.querySelectorAll('.w>span')] : [x]; kids.forEach((k, i) => { k.style.animationDelay = `${kids.length > 1 ? Math.min(i * 55, 600) : Math.min(n * 60, 300)}ms`; }); n++; x.classList.replace('wait', 'seen'); const dd = x.querySelector('dd'); if (dd) count(dd); } }, { rootMargin: '0px 0px -7% 0px' });
  for (const h of words.filter(below)) {
    if (!h.children.length) h.replaceChildren(...h.textContent.trim().split(/\s+/).flatMap((w, i) => { const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = w; a.append(b); return i ? [' ', a] : [a]; }));
    h.classList.add('words', 'wait'); eye.observe(h);
  }
  for (const x of parts.filter(below)) { x.classList.add('wait'); eye.observe(x); }
  /* photographs glide into place but are never hidden, so they show as soon as they arrive */
  const settle = new IntersectionObserver(seen => { let n = 0; for (const { target: x, isIntersecting } of seen) if (isIntersecting) { settle.unobserve(x); x.style.transitionDelay = `${Math.min(n++ * 50, 200)}ms`; x.classList.remove('low'); } });
  for (const x of $$('.cards li,.posts li').filter(below)) { x.classList.add('photo', 'low'); settle.observe(x); }
  let last = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - last) < 8) return; document.body.classList.toggle('away', y > last && y > 400); last = y; }, { passive: true });
}

/* mouse: a ring that follows, buttons that pull, photographs that lean */
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const look = document.documentElement.dataset.look, ring = look && document.createElement('div'); let x = 0, y = 0, rx, ry, moving = 0, pull, lean;
  if (ring) { ring.id = 'ring'; ring.setAttribute('aria-hidden', 'true'); const s = document.createElement('span'); s.textContent = look; ring.append(s); document.body.append(ring); }
  const follow = () => { rx += (x - rx) * .2; ry += (y - ry) * .2; ring.style.transform = `translate(${rx}px,${ry}px)`; moving = Math.abs(x - rx) + Math.abs(y - ry) > .2 ? requestAnimationFrame(follow) : 0; };
  const middle = b => { const r = b.getBoundingClientRect(); return [(x - r.left) / r.width * 2 - 1, (y - r.top) / r.height * 2 - 1]; };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; const over = e.target.closest ? e.target : document.body;
    if (ring) {
      rx ??= x; ry ??= y; const photo = !over.closest('.door>div') && over.closest('.door,.cards .pic,.posts .pic');
      ring.className = `on${over.closest('input,textarea,select') ? ' off' : photo ? ' look' : over.closest('a,button,label,summary') ? ' link' : ''}`; moving ||= requestAnimationFrame(follow);
    }
    const b = over.closest('.btn,.lnk'); if (pull && pull !== b) pull.style.translate = ''; pull = b; if (b) { const [i, j] = middle(b); b.style.translate = `${i * 7}px ${j * 5}px`; }
    const p = over.closest('.door,.cards a,.posts a'); if (lean && lean !== p) { lean.style.removeProperty('--px'); lean.style.removeProperty('--py'); } lean = p; if (p) { const [i, j] = middle(p); p.style.setProperty('--px', i.toFixed(2)); p.style.setProperty('--py', j.toFixed(2)); }
  }, { passive: true });
  if (ring) { addEventListener('scroll', () => ring.classList.remove('look', 'link'), { passive: true }); document.addEventListener('pointerdown', () => ring.classList.add('press')); document.addEventListener('pointerup', () => ring.classList.remove('press')); document.documentElement.addEventListener('pointerleave', () => ring.classList.remove('on')); }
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
}

/* choosing a kind of event or product */
$('#filters')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const go = () => { $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-type]').forEach(li => { li.hidden = b.dataset.f !== 'all' && li.dataset.type !== b.dataset.f; }); }; document.startViewTransition && !still ? document.startViewTransition(go) : go(); });

/* events */
const list = $('#list');
if (list) {
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const li of $$('.ev[data-end]')) if (li.dataset.end >= today) li.classList.add('soon');
}

/* the photograph or name you press carries over to the next page */
document.addEventListener('click', e => { const a = e.target.closest('.cards a,.ev a'); if (!a) return; $$('.morph').forEach(x => { x.style.viewTransitionName = 'none'; }); const x = a.querySelector('img,.city'); if (x) x.style.viewTransitionName = 'morph'; });
const m = $('.morph'); if (m) m.style.viewTransitionName = 'morph';

/* contact form opens WhatsApp with the message written */
$('#wa')?.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target); location.href = `https://wa.me/${f.get('desk')}?text=${encodeURIComponent([['name', 'company', 'phone', 'reason'].map(k => f.get(k)).filter(Boolean).join('\n'), f.get('msg')].join('\n\n'))}`; });
