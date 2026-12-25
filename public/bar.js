// The bar at the top of every page, set in motion. app.js loads this file; without it the bar is an ordinary one (style.css).
// - The bar is a piece of cloth whose lower edge is a row of springs. The pointer presses a fold into it, the fold runs along the bar, and everything on the cloth rides on it.
// - The five pieces of the mark fold into a picture of what the pointer is on: a spool, a tent, a gate, a book, a pencil, a letter, a globe, a magnifier.
// - The name is pulled out thread by thread and written again in the other language.
// - A shuttle runs along the edge to the item under the pointer and weaves the cloth longer for what that item holds. While the bar is rolled up, it shows how far the visitor has read.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- the pictures of the mark: five pieces each, on the same sheet as the mark (38 34 632 672). '' is the piece before it, mirrored. */
const SIGNS = {
  lines: ['M97 42H611Q661 42 661 92V130Q661 160 631 160H77Q47 160 47 130V92Q47 42 97 42Z', 'M150 185H558V300L150 370Z', 'M585 240H661V420Z', 'M77 580H631Q661 580 661 610V648Q661 698 611 698H97Q47 698 47 648V610Q47 580 77 580Z', 'M150 400L558 330V555H150Z'],
  goods: ['M102 84H560V204H102Q47 204 47 144Q47 84 102 84Z', 'M102 396H661V516H102Q47 516 47 456Q47 396 102 396Z', 'M585 84H661V204H585Z', 'M47 240H606Q661 240 661 300Q661 360 606 360H47Z', 'M47 552H606Q661 552 661 612Q661 672 606 672H47Z'],
  shirt: ['M47 190L190 70L215 330L120 360Z', '', 'M265 60H443L354 160Z', 'M215 70L340 150V698H195V380L235 360Z', ''],
  sofa: ['M150 200Q150 120 230 120H478Q558 120 558 200V380H150Z', 'M170 410H538V520H170Z', 'M270 230H438V370H270Z', 'M47 340Q47 280 92 280Q137 280 137 340V550H340V620H120V698H47Z', ''],
  events: ['M338 215L47 420V470H338Z', '', 'M340 42H372L490 92L372 140V200H340Z', 'M47 500H250Q240 640 120 698H47Z', ''],
  house: ['M47 120L100 42L153 120V698H47Z', '', 'M354 400L420 500V698H288V500Z', 'M185 200H340V290Q250 350 250 470V698H185Z', ''],
  story: ['M47 625Q200 585 340 665V698H97Q47 698 47 648Z', '', 'M480 42H570V150H480Z', 'M47 150Q200 110 340 190V640Q200 560 47 600Z', ''],
  blog: ['M47 650H400V698H47Z', 'M440 650H661V698H440Z', 'M140 425L275 560L90 610Z', 'M500 60L540 42Q600 42 640 100Q661 140 640 200L630 210Z', 'M470 90L610 230L300 540L160 400Z'],
  contact: ['M70 120H638L354 370Z', 'M75 630L300 425L354 470L408 425L633 630Z', 'M354 300L440 386L354 472L268 386Z', 'M47 160L262 380L47 600Z', ''],
  lang: ['M330 64Q100 100 47 370Q100 640 330 676Q190 560 190 370Q190 180 330 64Z', '', 'M560 42H661V143Z', 'M340 90Q225 200 225 370Q225 540 340 650Z', ''],
  seek: ['M48 267Q52 178 111 117Q170 55 256 40Q342 25 420 64L452 100L391 168Q316 111 234 139Q143 171 138 272Z', 'M452 460Q386 519 298 522Q210 525 141 470Q72 415 48 293L138 288Q145 347 181 390Q217 432 272 432Q340 437 391 393Z', 'M290 180Q372 190 392 270L336 276Q328 238 286 234Z', 'M470 118Q532 191 532 280Q532 369 470 442L403 382Q442 336 442 280Q442 224 403 178Z', 'M440 490L500 430L648 578Q661 600 661 618Q661 661 618 661Q600 661 588 648Z']
};
const mirrored = d => d.replace(/([MLHQ])([^MLHVQZ]*)/g, (_, c, a) => c + a.trim().split(/[ ,]+/).map((n, i) => c === 'H' || i % 2 === 0 ? 708 - n : n).join(' '));
for (const all of Object.values(SIGNS)) all.forEach((d, i) => { all[i] = d || mirrored(all[i - 1]); });

/** Points at equal distances along an outline, always the same way round. */
const COUNT = 72, points = d => {
  const c = []; let x, y;
  for (const [, k, a] of d.matchAll(/([MLHVQ])([^MLHVQZ]*)/g)) {
    const n = a.trim().split(/[ ,]+/).map(Number); while (n.length) {
      if (k === 'H') x = n.shift(); else if (k === 'V') y = n.shift(); else if (k === 'Q') { const [p, q, X, Y] = n.splice(0, 4); for (const t of [.2, .4, .6, .8]) c.push([(1 - t) ** 2 * x + 2 * t * (1 - t) * p + t * t * X, (1 - t) ** 2 * y + 2 * t * (1 - t) * q + t * t * Y]); x = X; y = Y; } else [x, y] = n.splice(0, 2);
      c.push([x, y]);
    }
  }
  if (c.reduce((s, [a, b], i) => { const [p, q] = c[(i + 1) % c.length]; return s + a * q - p * b; }, 0) < 0) c.reverse();
  const ring = [...c, c[0]], long = c.map((p, i) => Math.hypot(p[0] - ring[i + 1][0], p[1] - ring[i + 1][1])), all = long.reduce((a, b) => a + b), out = []; let i = 0, gone = 0;
  for (let k = 0; k < COUNT; k++) { const want = all * k / COUNT; while (gone + long[i] < want) gone += long[i++]; const f = (want - gone) / (long[i] || 1), a = ring[i], b = ring[i + 1]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return out;
};
const centre = p => p.reduce((c, q) => [c[0] + q[0] / p.length, c[1] + q[1] / p.length], [0, 0]);
/** The same outline, beginning where it lies nearest to the one it grows out of. */
const facing = (p, from) => { const a = centre(from), b = centre(p); let best = 0, least = Infinity; for (let o = 0; o < COUNT; o++) { let s = 0; for (let i = 0; i < COUNT; i += 4) { const q = p[(i + o) % COUNT], r = from[i]; s += (q[0] - b[0] - r[0] + a[0]) ** 2 + (q[1] - b[1] - r[1] + a[1]) ** 2; } if (s < least) { least = s; best = o; } } return p.map((_, i) => p[(i + best) % COUNT]); };

/* ---------- the name as the pen draws it: the middle lines of its strokes, [x, y, radius of the bend] in thousandths of the letter size. From tools/font: arabic.mjs and latin.mjs. */
const WORDS = {
  'كلش': [1629, [[[1483, -760], [1178, -295, 64], [1525, -295, 100], [1525, -55, 100], [1115, -55]], [[1125, -55], [885, -55]], [[1005, -101], [1005, -760]], [[895, -55], [480, -55]], [[790, -101], [790, -335]], [[612, -101], [612, -335]], [[434, -335], [434, 150, 130], [104, 150, 130], [104, -235]], [[737, -439], [629, -439]], [[595, -439], [487, -439]], [[666, -581], [558, -581]]]],
  Kalash: [2610, [[[102, -700], [102, 0]], [[400, -700], [148, -307]], [[247, -377], [412, 0]], [[606, -465], [859, -465, 132], [859, 0]], [[813, -280], [591, -280, 112], [591, -55, 112], [813, -55]], [[1062, -750], [1062, -55, 92], [1167, -55]], [[1330, -465], [1583, -465, 132], [1583, 0]], [[1537, -280], [1315, -280, 112], [1315, -55, 112], [1537, -55]], [[2026, -465], [1786, -465, 102], [1786, -260, 102], [2036, -260, 102], [2036, -55, 102], [1786, -55]], [[2240, -750], [2240, 0]], [[2286, -465], [2508, -465, 132], [2508, 0]]]]
};
/** The line that runs beside the middle of a stroke, d to its side. */
const beside = (p, d) => p.map(([x, y, r], i) => {
  const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, u = i && way(p[i - 1], p[i]), w = i < p.length - 1 && way(p[i], p[i + 1]), at = (t, k) => `${Math.round(x + t[0] * k - t[1] * d)} ${Math.round(y + t[1] * k + t[0] * d)}`;
  if (!u) return 'M' + at(w, 0); if (!w) return 'L' + at(u, 0);
  const turn = u[0] * w[1] - u[1] * w[0], k = r * Math.tan(Math.acos(clamp(u[0] * w[0] + u[1] * w[1], -1, 1)) / 2), R = Math.round(r - Math.sign(turn) * d); return `L${at(u, -k)}A${R} ${R} 0 0 ${turn > 0 ? 1 : 0} ${at(w, k)}`;
}).join('');

const DYES = ['#32349a', '#15a3a1', '#d23a22', '#f2ab27'], smooth = t => t * t * (3 - 2 * t);
/** Which picture stands for the page behind a link. */
const PLACES = { '#lines': 'lines', products: 'goods', events: 'events', uzbak: 'house', 'our-story': 'story', blog: 'blog', 'contact-us': 'contact', clothes: 'shirt', fabrics: 'sofa', fibers: 'lines', search: 'seek' };
const signOf = a => a.id === 'lang' ? 'lang' : a.host !== location.host ? 'contact' : PLACES[a.hash] ?? PLACES[a.pathname.replace(/^\/en(?=\/)/, '').split('/')[1]] ?? '';

/** What app.js lends: draw, make (elements), go, rest (the clock), hears (states of the page), mouse, ring (the sound of a thread), speed (of scrolling), note (for this visit). Gives back what app.js calls: weft (look again where the shuttle should be), pockets (fetch what the items hold). */
export default ({ draw, make, go, rest, hears, mouse, ring, speed, note }) => {
  const $ = s => document.querySelector(s), root = document.documentElement, body = document.body, bar = $('header'), rtl = root.dir === 'rtl', opening = !!$('#load canvas') && !root.classList.contains('ready');
  const logo = $('.logo'), mark = $('.logo .mark'), links = [...document.querySelectorAll('nav a:not(.call)')], seek = $('#seek'), lang = $('#lang'), here = $('header [aria-current]') ?? logo, small = () => innerWidth < 861;

  /* ---------- the mark folds: every piece grows out of the shape it has now, turns a little on its way, and overshoots like stiff cloth */
  const folds = [...mark.children].map((e, i) => { const d = e.getAttribute('d'); return { e, home: d, now: points(d), turn: [.42, -.5, 1.1, -.42, .5][i], late: [0, .04, .11, .07, .02][i] }; }); let sign = '';
  const folding = dt => {
    let busy = false; for (const f of folds) {
      if (!f.to) continue; busy = true; if ((f.wait -= dt) > 0) continue; f.v += ((1 - f.t) * 230 - f.v * 19.5) * dt; f.t += f.v * dt;
      if (Math.abs(1 - f.t) < .004 && Math.abs(f.v) < .08) { f.now = f.to; f.to = null; f.e.setAttribute('d', f.end); continue; }
      const t = f.t, b = Math.sin(Math.PI * clamp(t)), k = 1 - .16 * b, c = Math.cos(f.turn * b) * k, s = Math.sin(f.turn * b) * k, X = f.a[0] + (f.b[0] - f.a[0]) * t, Y = f.a[1] + (f.b[1] - f.a[1]) * t;
      f.now = f.from.map((p, i) => { const q = f.to[i], x = p[0] + (q[0] - p[0]) * t - X, y = p[1] + (q[1] - p[1]) * t - Y; return [X + x * c - y * s, Y + x * s + y * c]; }); f.e.setAttribute('d', `M${f.now.map(p => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join('L')}Z`);
    }
    if (!busy) rest(folding);
  };
  /** now: without the way there */
  const fold = (name = '', now = false) => {
    if (name === sign) return; sign = name;
    folds.forEach((f, i) => { f.end = SIGNS[name]?.[i] ?? f.home; if (now) { f.now = points(f.end); f.to = null; f.e.setAttribute('d', f.end); return; } f.from = f.now; f.to = facing(points(f.end), f.from); f.a = centre(f.from); f.b = centre(f.to); f.t = f.v = 0; f.wait = f.late; }); if (!now) go(folding);
  };
  /* what the company does, told by the mark alone: yarn, clothes, upholstery */
  let tale; const tell = (all, each) => { clearTimeout(tale); const next = i => { fold(all[i]); if (i < all.length - 1) tale = setTimeout(next, each, i + 1); }; next(0); };

  /* ---------- the name: P goes from 0, the name of this page, to 1, the name in the other language. First the ink goes and shows five threads in every stroke, then they are pulled out; the other name comes thread by thread, and the ink follows. */
  const name = logo.querySelector('b'), words = [name.textContent.trim(), name.dataset.other].map(w => WORDS[w]); let P = 0, aim = 0, alone = false, lines;
  const write = () => {
    if (!lines) {
      const wide = Math.max(words[0][0], words[1][0]), svg = draw('svg', { class: 'pen', viewBox: `0 -1000 ${wide} 1420`, 'aria-hidden': 'true' }); svg.style.width = `${wide / 1000}em`; name.append(svg);
      lines = words.flatMap(([w, strokes], other) => { const g = draw('g', { transform: `translate(${rtl ? wide - w : 0} 0)` }); svg.append(g); return strokes.flatMap((p, i) => [0, 1, 2, 3, 4, 5].map(k => { const ink = k === 5, e = draw('path', { d: beside(p, ink ? 0 : (k - 2) * 22), pathLength: 100, ...(ink ? { class: 'ink' } : { stroke: ['#32349a', '#15a3a1', '#d23a22', '#f2ab27', '#3fa639'][k] }) }); g.append(e); const f = i / strokes.length; return { e, other, from: other ? (ink ? .52 : .36 + k * .016) + .24 * f : (ink ? 0 : .08 + k * .016) + .2 * f, time: ink ? .22 : .28 }; })); });
    }
    for (const l of lines) { const k = (smooth(clamp((P - l.from) / l.time)) * 100).toFixed(1); l.e.setAttribute('stroke-dasharray', l.other ? `${alone ? 0 : k} 200` : `0 ${k} 100 200`); } name.classList.toggle('penned', P > 0);
  };
  const writing = dt => { P = aim > P ? Math.min(aim, P + dt / 1.05) : Math.max(aim, P - dt / 1.05); write(); if (P === aim) { alone = false; rest(writing); } };
  const call = to => { if (!words[0] || !words[1] || to === aim && P === aim) return; aim = to; go(writing); };

  /* ---------- the cloth */
  const strip = draw('svg', { class: 'linen', 'aria-hidden': 'true' }), top = draw('svg', { class: 'weft', 'aria-hidden': 'true' });
  strip.innerHTML = `<pattern id="weave" width="3" height="3" patternUnits="userSpaceOnUse"><path fill="#fcfcfa" d="M0 0H3V3H0Z"/><path d="M.5 0V3M0 .5H3" stroke="#12143a" stroke-opacity=".043"/></pattern><path class="hem"/><path class="hem"/><path fill="url(#weave)"/><path fill="#12143a" fill-opacity=".17"/>${DYES.map(d => `<path fill="${d}"/>`).join('')}`;
  top.innerHTML = '<linearGradient id="dyes" gradientUnits="userSpaceOnUse" x1="0" x2="260" y1="0" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#d23a22"/><stop offset=".34" stop-color="#d23a22"/><stop offset=".36" stop-color="#f2ab27"/><stop offset=".6" stop-color="#f2ab27"/><stop offset=".62" stop-color="#15a3a1"/><stop offset=".97" stop-color="#15a3a1"/><stop offset="1" stop-color="#d23a22"/></linearGradient><path/><path class="dyed"/><g><path d="M-34 0Q-22-8.5-10-8.5H10Q22-8.5 34 0 22 8.5 10 8.5H-10Q-22 8.5-34 0Z" fill="#f2ab27" stroke="#12143a" stroke-width="1.6"/><rect x="-14" y="-4" width="28" height="8" rx="4" fill="#12143a"/><path d="M-8-4V4M-4-4V4M0-4V4M4-4V4M8-4V4" stroke="#6fe3de" stroke-width="2.2"/></g>';
  const [, hem, hem2, cloth, quiet, ...dyed] = strip.children, [, thread, spun, boat] = top.children; bar.prepend(strip); bar.append(top); bar.classList.add('sprung');
  const tall = () => small() && body.classList.contains('nav') ? innerHeight - bar.offsetTop - 16 : bar.offsetHeight;
  let W = NaN, L, end, wide, gap, Y, V, G, rides = [], over = false, at = null, waiting = opening;
  let x, v = 0, tx, h = opening ? 0 : tall(), u = 0, th = h, turn = 0, wrote = NaN;  // the shuttle and the length of the cloth, each with its speed and its goal
  let mx = 0, my = 0, px = 0, act = 0, inside = false;  // the pointer, where the fold is, and how much of it there is
  const place = el => { let x = 0; for (let e = el; e && e !== bar; e = e.offsetParent) x += e.offsetLeft; return x + el.offsetWidth / 2; };
  const size = () => {
    const w = root.clientWidth || 1; L = bar.offsetLeft; wide = bar.offsetWidth; end = Math.max(1, root.scrollHeight - innerHeight); if (w !== W) { W = w; const n = Math.ceil(W / 26); gap = W / n; [Y, V, G] = [0, 0, 0].map(() => new Float32Array(n + 1)); }
    for (const r of rides) r.el.style.translate = r.el.style.scale = r.el.style.rotate = ''; rides = (small() ? [logo, seek, lang] : [logo, ...links, seek, lang]).filter(Boolean).map(el => ({ el, x: place(el), w: el.offsetWidth, grows: el !== logo && !small(), gives: el === logo ? 0 : el === lang ? .35 : 1 })).sort((a, b) => a.x - b.x);
  };
  /** How far the edge is from its place at x, and how steep it is there. */
  const off = X => { const f = clamp((X + L) / gap, 0, Y.length - 1.001), i = Math.floor(f); return Y[i] + (Y[i + 1] - Y[i]) * (f - i); }, steep = X => (off(X + 24) - off(X - 24)) / 48;
  const hit = (X, force, reach = 50) => { for (let i = 1; i < Y.length - 1; i++) V[i] += force * Math.exp(-(((i * gap - L - X) / reach) ** 2)); go(step); };
  /** The edge from a to b as a smooth line, without its first command. */
  const run = (a, b) => { let s = `${a.toFixed(1)} ${(h + off(a)).toFixed(1)}`; const last = Math.floor((b + L) / gap - .01); for (let i = Math.ceil((a + L) / gap + .01); i <= last; i++) { const X = i * gap - L, y = h + Y[i]; s += i === last ? `Q${X.toFixed(1)} ${y.toFixed(1)} ${b.toFixed(1)} ${(h + off(b)).toFixed(1)}` : `Q${X.toFixed(1)} ${y.toFixed(1)} ${(X + gap / 2).toFixed(1)} ${(y + (Y[i + 1] - Y[i]) / 2).toFixed(1)}`; } return s; };
  const gem = (X, y, s) => `M${X.toFixed(1)} ${(y - s).toFixed(1)}l${s.toFixed(1)} ${s.toFixed(1)}-${s.toFixed(1)} ${s.toFixed(1)}-${s.toFixed(1)}-${s.toFixed(1)}z`;

  const step = dt => {
    v += ((tx - x) * 130 - v * 17) * dt; x += v * dt; u += ((th - h) * 210 - u * 25) * dt; h = Math.max(0, h + u * dt); px += (mx - px) * Math.min(1, dt * 16); act += ((inside ? 1 : 0) - act) * Math.min(1, dt * 9);
    const busy = clamp((Math.abs(th - h) - 3) / 60); turn += dt * 21 * busy; const sx = x + (wide / 2 + Math.sin(turn) * wide * .47 - x) * busy, n = Y.length - 1;
    /* the springs: each is pulled by its neighbours, by its own place, and by the pointer, more the nearer the pointer is to the edge */
    const press = act * (2100 + 2500 * clamp(1 - (h - my) / 80)) * Math.exp(-Math.max(0, h - 90 - my) / 90); let force = 0; for (let i = 1; i < n; i++) G[i] = press * Math.exp(-(((i * gap - L - px) / 78) ** 2));
    for (let k = 0; k < 3; k++) { for (let i = 1; i < n; i++) V[i] += ((Y[i - 1] + Y[i + 1] - 2 * Y[i]) * 2500 - Y[i] * 150 - V[i] * 3.6 + G[i]) * dt / 3; for (let i = 1; i < n; i++) Y[i] += V[i] * dt / 3; } for (let i = 1; i < n; i++) force = Math.max(force, Math.abs(V[i]));
    if (!(Math.abs(h - wrote) <= .3)) { wrote = h; bar.style.setProperty('--h', `${h.toFixed(1)}px`); }

    /* words and logo ride on the cloth; words near the pointer grow, and the others make room for them */
    let sum = 0, mine = 0; for (const r of rides) { r.k = r.grows ? .26 * act * Math.exp(-(((px - r.x) / 100) ** 2)) : 0; r.more = r.w * r.k; mine += r.more * smooth(clamp((px - r.x) / r.w + .5)); }
    for (const r of rides) { const e = r.el.style; e.translate = `${((sum + r.more / 2 - mine) * r.gives).toFixed(2)}px ${(off(r.x) * .6).toFixed(2)}px`; e.rotate = `${(steep(r.x) * 30).toFixed(2)}deg`; if (r.grows) e.scale = (1 + r.k).toFixed(3); sum += r.more; }

    /* cloth with pinked sides, a border of small diamonds, and a fringe. The diamonds near the pointer swell and take on their dyes. */
    const teeth = Math.max(0, Math.floor((h - 1) / 8)), l = 4, r = wide - 4; cloth.setAttribute('d', h < 2 ? '' : `M${l} 0${'l-4 4 4 4'.repeat(teeth)}L${run(l, r)}V${teeth * 8}${'l4-4-4-4'.repeat(teeth)}Z`);
    let a = '', b = '', grey = ''; const colours = ['', '', '', ''], now = over || here, o = rides.find(q => q.el === now), rows = h > 30;
    for (let X = 9, i = 0; X < wide - 6; X += 6, i++) { const y = h + off(X), d = X - px, near = act * clamp(1 - Math.abs(my - h - 5) / 30) * clamp(1 - Math.abs(d) / 48) ** 2, lean = clamp(-steep(X) * 13, -7, 7) + Math.sign(d) * near * 11 + v * .004 * Math.exp(-(((X - sx) / 44) ** 2)), s = `M${X} ${y.toFixed(1)}l${lean.toFixed(1)} ${((i % 2 ? 8 : 11) - Math.abs(lean) * .22).toFixed(1)}`; if (i % 2) b += s; else a += s; }
    if (rows) for (let X = 13.5, i = 0; X < wide - 10; X += 13, i++) { const y = h - 12 + off(X), s = act * Math.exp(-(((X - px) / 92) ** 2)), mine = o && !small() && Math.abs(X - o.x) < o.w / 2 ? .22 : 0, big = Math.max(s, mine); if (big > .05) colours[i % 4] += gem(X, y, 2.3 + 4.4 * big); else grey += gem(X, y, 2.3); }
    hem.setAttribute('d', h > 6 ? a : ''); hem2.setAttribute('d', h > 6 ? b : ''); quiet.setAttribute('d', grey); dyed.forEach((e, i) => e.setAttribute('d', colours[i]));

    /* the thread along the edge, across the whole screen, and the shuttle on it */
    const from = -L, to = W - L, S = clamp(sx, from + 1, to - 1); thread.setAttribute('d', `M${run(from, to)}`); spun.setAttribute('d', `M${rtl ? run(S, to) : run(from, S)}`);
    const fast = Math.min(.3, Math.abs(v) / 7000 + busy * .16); boat.setAttribute('transform', `translate(${sx.toFixed(1)} ${(h + off(sx)).toFixed(1)}) rotate(${clamp(steep(sx) * 46 + v * .002, -16, 16).toFixed(1)}) scale(${(1 + fast).toFixed(3)} ${(1 - fast * .6).toFixed(3)})`);
    if (force < 1.5 && Math.abs(v) + Math.abs(tx - x) < .6 && Math.abs(u) + Math.abs(th - h) < .6 && Math.abs(mx - px) < .5 && Math.abs((inside ? 1 : 0) - act) < .01) { h = th; if (h === bar.offsetHeight) { bar.style.removeProperty('--h'); wrote = NaN; if (box && at === null) box.hidden = true; } rest(step); }
  };

  /** Where should the shuttle be, and how long the cloth? */
  const weft = (pluck = 0) => {
    if (x === undefined || waiting) return; const seeking = body.classList.contains('seeking'), rolled = body.classList.contains('away') && !over && !seeking && !body.classList.contains('nav') && !bar.matches(':has(:focus-visible)'), p = clamp(scrollY / end); th = at === null ? tall() : bar.offsetHeight + box.children[at].offsetHeight;
    const goal = rolled ? (rtl ? 1 - p : p) * W - L : place(small() && !seeking ? logo : over || (seeking ? seek : here)); if (Math.abs(goal - tx) > 60) pluck ||= 1; tx = goal; if (pluck) hit(x, pluck * 110, 90); else go(step);
  };

  /* ---------- what an item holds: woven when the mouse stays on it */
  let box, wait; const hang = () => { if (box) return; box = make('div', 'pocket', { ariaHidden: 'true' }); box.append($('#under').content.cloneNode(true)); bar.append(box); box.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); };
  const pockets = () => { if (!mouse) return; hang(); if (at === null) box.hidden = true; }, show = i => {
    hang(); box.hidden = false; const lists = [...box.children]; if (!lists[i]?.children.length) i = null;
    lists.forEach((b, n) => { b.classList.toggle('on', n === i); b.style.setProperty('--side', `${(n < i) === rtl ? 46 : -46}px`); }); at = i; weft(1); };
  const hide = () => { clearTimeout(wait); clearTimeout(tale); over = false; bar.querySelectorAll('.at').forEach(a => a.classList.remove('at')); if (at !== null) { at = null; box.querySelector('.on')?.classList.remove('on'); } fold(body.classList.contains('seeking') ? 'seek' : ''); call(0); weft(); };
  /** The pointer or the keyboard is on this item. */
  const on = a => { if (a === over) return; over = a; bar.querySelectorAll('.at').forEach(b => b.classList.remove('at')); a.classList.add('at'); if (a === logo) { tell(['lines', 'shirt', 'sofa', ''], 640); call(1); } else { clearTimeout(tale); fold(signOf(a)); call(0); } weft(); };
  const ITEMS = 'nav a,#seek,#lang,.logo';
  bar.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || small()) return; clearTimeout(wait); const a = e.target.closest(ITEMS), held = !a && e.target.closest('.pocket a'); if (held) { clearTimeout(tale); fold(signOf(held)); } if (!a) return; on(a); const i = links.indexOf(a); wait = setTimeout(() => i < 0 ? at !== null && show(null) : show(i), at === null ? 130 : 70); });
  bar.addEventListener('pointerenter', e => { size(); mx = e.clientX - L; if (act < .05) px = mx; }); bar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; px = mx = e.clientX - L; const a = e.target.closest(ITEMS); if (a) fold(signOf(a)); });
  const point = e => { inside = true; mx = e.clientX - L; my = e.clientY - bar.getBoundingClientRect().top; go(step); }, away = () => { inside = false; go(step); }; bar.addEventListener('pointermove', point); bar.addEventListener('pointerdown', point); for (const e of ['pointerup', 'pointercancel']) bar.addEventListener(e, e => e.pointerType !== 'mouse' && away());
  bar.addEventListener('pointerleave', () => { away(); clearTimeout(wait); wait = setTimeout(hide, 240); }); addEventListener('keydown', e => e.key === 'Escape' && hide());
  bar.addEventListener('focusin', e => { const a = e.target.closest(ITEMS); if (a && e.target.matches(':focus-visible')) on(a); }); bar.addEventListener('focusout', () => { if (!inside) hide(); });
  bar.addEventListener('click', e => { const a = e.target.closest('a'); if (a) note('sign', signOf(a)); });
  let was = scrollY; addEventListener('scroll', () => { if (at !== null && Math.abs(scrollY - was) > 40) hide(); if (at === null) was = scrollY; const s = speed(); if (Math.abs(s) > .3 && Y) for (let i = 1; i < Y.length - 1; i++) V[i] += clamp(s, -3, 3) * 9 * Math.sin(Math.PI * i / (Y.length - 1)); weft(); }, { passive: true });
  let open = false, asks = false; new MutationObserver(() => { weft(); const s = body.classList.contains('seeking'); if (s !== asks) { asks = s; clearTimeout(tale); fold(s ? 'seek' : over ? signOf(over) : ''); } const is = body.classList.contains('nav'); if (is === open) return; open = is; if (open) { tell(['lines', 'events', 'house', 'story', 'blog', 'contact', ''], 340); call(1); } else { clearTimeout(tale); if (sign !== note('sign')) fold(); call(0); } }).observe(body, { attributes: true, attributeFilter: ['class'] });
  /* the thread can be plucked, also when the bar is rolled up */
  let py = 0; if (mouse) addEventListener('pointermove', e => { const y = bar.getBoundingClientRect().top + h; if ((py < y) !== (e.clientY < y) && py) { hit(e.clientX - L, clamp((e.clientY - py) * 22, -300, 300), 44); ring(e.clientX / W, 0, .6); } py = e.clientY; }, { passive: true });

  /* ---------- the knitted mark of the loading screen comes apart: its pieces fly to their places in the bar, and each one makes the cloth swing where it lands */
  const fly = from => {
    const sky = draw('svg', { class: 'sky', 'aria-hidden': 'true' }); body.append(sky); let t = 0;
    const all = folds.map((f, i) => { const e = f.e.cloneNode(); sky.append(e); f.e.style.visibility = 'hidden'; return { f, e, c: centre(points(f.home)), wait: .3 + [0, .11, .36, .2, .29][i], turn: [-60, 70, 200, -80, 65][i], side: [-.1, .12, -.2, .16, -.12][i] }; });
    const flying = dt => {
      t += dt; const r = mark.getBoundingClientRect(), s0 = from.size / 672, s1 = r.width / 632; let left = false;
      for (const p of all) {
        if (p.there) continue; left = true; const k = clamp((t - p.wait) / 1), q = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, arc = Math.sin(Math.PI * q), x0 = from.x + (p.c[0] - 354) * s0, y0 = from.y + (p.c[1] - 370) * s0, x1 = r.left + (p.c[0] - 38) * s1, y1 = r.top + (p.c[1] - 34) * s1, X = x0 + (x1 - x0) * q - (y1 - y0) * arc * p.side, y = y0 + (y1 - y0) * q + (x1 - x0) * arc * p.side;
        p.e.setAttribute('transform', `translate(${X.toFixed(1)} ${y.toFixed(1)}) rotate(${(p.turn * arc).toFixed(1)}) scale(${(s0 * (s1 / s0) ** q).toFixed(4)}) translate(${-p.c[0]} ${-p.c[1]})`);
        if (k === 1) { p.there = true; p.f.e.style.visibility = ''; p.e.remove(); hit(x1 - L, 230, 46); }
      }
      if (!left) { sky.remove(); rest(flying); }
    }; go(flying);
  };

  size(); x = tx = opening ? (rtl ? W - L + 60 : -L - 60) : place(small() ? logo : here); if (opening) { bar.style.setProperty('--h', '0px'); h = th = 0; if (words[0] && words[1]) { P = aim = .62; alone = true; write(); } } go(step); new ResizeObserver(() => { size(); weft(); }).observe(body); document.fonts?.ready.then(() => { size(); go(step); });
  if (opening) hears('ready').then(() => { waiting = false; const from = $('#load')?.mark; if (from) fly(from); weft(1); setTimeout(() => call(0), 700); });
  else {  // a page further in: the mark shows what page it is, and folds back into the logo
    const s = signOf(location), known = note('sign') === s; note('sign', ''); if (s) { if (known) fold(s, true); else setTimeout(() => over || fold(s), 700); setTimeout(() => over || fold(), known ? 800 : 1900); }
  }
  return { weft, pockets };
};
