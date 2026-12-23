'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, rtl = document.documentElement.dir === 'rtl', home = document.body.classList.contains('home');
document.documentElement.style.setProperty('--d', rtl ? -1 : 1);

/* menu */
const menu = on => { document.body.classList.toggle('nav', on); $('#menu').setAttribute('aria-expanded', on); };
$('#menu').onclick = () => menu(!document.body.classList.contains('nav')); $('#nav').onclick = () => menu(false);
addEventListener('keydown', e => e.key === 'Escape' && menu(false));

/* events: each row hangs from a thread that rings like a string */
const list = $('#list');
let strings = $$('.ev').map(li => ({ li, path: li.querySelector('path'), x: .5, a: 0, t: 0 })), ringing = false;
const curve = (s, y) => { const w = s.li.clientWidth; s.path.setAttribute('d', `M0 30Q${w * s.x} ${30 + y * 2} ${w} 30`); };
const rest = () => strings.forEach(s => curve(s, 0));
function pluck(s, x, a) { if (still || !s) return; s.x = Math.min(.92, Math.max(.08, x)); s.a = a; s.t = performance.now(); if (!ringing) { ringing = true; requestAnimationFrame(ring); } }
function ring(now) { let live = false; for (const s of strings) if (s.a) { const t = (now - s.t) / 1000, k = s.a * Math.exp(-t * 3.4); if (k < .15) { s.a = 0; curve(s, 0); } else { live = true; curve(s, k * Math.cos(t * 34)); } } if (ringing = live) requestAnimationFrame(ring); }
const wave = a => strings.filter(s => !s.li.hidden).forEach((s, i) => setTimeout(() => pluck(s, .5, a), i * 70));
if (list) {
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const li of $$('.ev[data-end]')) li.classList.add(li.dataset.end >= today ? 'soon' : 'past');
  const toggle = (li, on) => { li.classList.toggle('open', on); li.querySelector('button').setAttribute('aria-expanded', on); };
  list.addEventListener('pointerover', e => { const li = e.target.closest('.ev'); if (!li || li.contains(e.relatedTarget)) return; const r = li.getBoundingClientRect(); pluck(strings.find(s => s.li === li), (e.clientX - r.left) / r.width, 13); });
  list.addEventListener('click', e => {
    const a = e.target.closest('.more a'); if (a) { a.closest('.ev').querySelector('.city').style.viewTransitionName = 'city'; return; }
    const b = e.target.closest('.ev>button'); if (!b) return; const li = b.parentNode, on = !li.classList.contains('open');
    $$('.ev').forEach(x => toggle(x, x === li && on));
    const r = li.getBoundingClientRect(), x = e.clientX ? (e.clientX - r.left) / r.width : .5, n = strings.findIndex(s => s.li === li);
    strings.forEach((s, k) => setTimeout(() => pluck(s, x, 22 / (1 + Math.abs(k - n))), Math.abs(k - n) * 60));
  });
  $('#filters')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.ev').forEach(li => { li.hidden = b.dataset.f !== 'all' && li.dataset.type !== b.dataset.f; toggle(li, false); }); rest(); wave(14); });
  rest(); new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { o.disconnect(); wave(16); } }, { threshold: .1 }).observe(list);
}
const cityName = $('.vt-city'); if (cityName) cityName.style.viewTransitionName = 'city';

/* contact form opens WhatsApp with the message written */
$('#wa')?.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target); location.href = `https://wa.me/${f.get('desk')}?text=${encodeURIComponent(f.get('name') + '\n\n' + f.get('msg'))}`; });

/* the cloth follows the scroll; it only draws while a window onto it is on screen */
const wins = $$('.win'), lineWins = $$('.line');
let cloth = null; if (wins.length) try { cloth = createCloth($('#cloth')); } catch (e) { console.warn(e); }
let s = +document.body.dataset.state, running = false, t0 = 0;
function target() {
  const vh = innerHeight; if (!home) return [+document.body.dataset.state, 0];
  const h = $('#house'); if (h && h.getBoundingClientRect().top < vh) return [4, 1 - (1 - Math.max(0, h.getBoundingClientRect().top / vh)) * 1.15];
  let v = 0; for (const l of lineWins) v += Math.min(1, Math.max(0, 1 - l.getBoundingClientRect().top / vh)); return [v, 0];
}
const seen = () => wins.some(w => { const r = w.getBoundingClientRect(); return r.bottom > 64 && r.top < innerHeight; });
function frame(now) {
  if (document.hidden || !seen()) { running = false; return; }
  t0 ||= now; const [goal, spread] = target();
  s = Math.abs(goal - s) > 1.5 || still ? goal : s + (goal - s) * .11;
  const intro = still ? 0 : Math.max(0, 1 - (now - t0) / (home ? 2600 : 1500));
  cloth.draw(Math.min(4, s), still ? 4 : now / 1000, Math.max(0, intro * intro * (home ? 1.1 : .7), spread));
  if (still) running = false; else requestAnimationFrame(frame);
}
function kick() { if (cloth && !running) { running = true; requestAnimationFrame(frame); } }
if (cloth) {
  cloth.setDir(rtl); kick(); addEventListener('scroll', kick, { passive: true }); document.addEventListener('visibilitychange', kick);
  if (matchMedia('(hover:hover)').matches) { addEventListener('pointermove', e => cloth.point(e.clientX / innerWidth * 2 - 1, 1 - (e.clientY - 64) / (innerHeight - 64) * 2, true)); document.addEventListener('pointerleave', () => cloth.point(0, 0, false)); }
}
let rw = innerWidth; addEventListener('resize', () => { rest(); if (innerWidth !== rw || innerWidth > 860) { rw = innerWidth; cloth?.resize(); } kick(); });
