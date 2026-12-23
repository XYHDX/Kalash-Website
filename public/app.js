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

/* events */
const list = $('#list');
if (list) {
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const li of $$('.ev[data-end]')) if (li.dataset.end >= today) li.classList.add('soon');
  $('#filters')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const go = () => { $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.ev').forEach(li => { li.hidden = b.dataset.f !== 'all' && li.dataset.type !== b.dataset.f; }); }; document.startViewTransition && !still ? document.startViewTransition(go) : go(); });
}

/* the photograph or name you press carries over to the next page */
document.addEventListener('click', e => { const a = e.target.closest('.cards a,.ev a'); if (!a) return; $$('.morph').forEach(x => { x.style.viewTransitionName = 'none'; }); const x = a.querySelector('img,.city'); if (x) x.style.viewTransitionName = 'morph'; });
const m = $('.morph'); if (m) m.style.viewTransitionName = 'morph';

/* contact form opens WhatsApp with the message written */
$('#wa')?.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target); location.href = `https://wa.me/${f.get('desk')}?text=${encodeURIComponent(f.get('name') + '\n\n' + f.get('msg'))}`; });
