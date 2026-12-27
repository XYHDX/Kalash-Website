// The first page of a visit is knitted: rows of stitches rise over the dark screen with the Kalash mark in the middle, and below it, in stitches too, how many percent are done.
// When the page behind them is ready, the yarn is pulled and the rows come undone. render.js puts this file right after the empty screen, so it draws with the first paint, before any other script.
// The piece grows with what has arrived: app.js writes on the root element how much of the letters and first pictures is there (data-load). It works while the finished piece rests ("knitted"),
// and says when it is done ("loaded"). On a very slow line the page opens after about eleven seconds at most, and at once for whoever presses a key or the screen. Without this file the screen leaves by itself (style.css).
(() => {
  const root = document.documentElement, load = document.getElementById('load'); if (!load) return; if (!root.classList.contains('first') || location.hash) return load.remove();
  const W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1), sw = Math.min(21, Math.max(10, W / 68)), rh = sw * .8, cols = Math.ceil(W / sw / 2) * 2 + 1, rows = Math.ceil(H / rh) + 2, left = (W - cols * sw) / 2, rtl = root.dir === 'rtl';
  const YARN = ['#f3f1ea', '#32349a', '#3fa639', '#15a3a1', '#d23a22', '#f2ab27'], canvas = load.appendChild(document.createElement('canvas')), g = canvas.getContext('2d'); canvas.width = W * k; canvas.height = H * k; g.scale(k, k);

  /* one stitch of each colour: a V of two plump, twisted strands */
  const stitch = YARN.map(color => {
    const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = Math.ceil((sw + 2) * k); c.height = Math.ceil(rh * 2 * k); p.scale(k, k);
    for (const side of [1, -1]) {
      p.save(); p.translate(sw / 2 + 1, 0); p.scale(side, 1); p.translate(-sw * .255, rh * .94); p.rotate(-.4); const a = sw * .27, b = rh * .92, light = p.createLinearGradient(-a, 0, a, 0); for (const [at, x] of [[0, '#0006'], [.3, '#0000'], [.5, '#fff5'], [.72, '#0000'], [1, '#0007']]) light.addColorStop(at, x);
      p.beginPath(); p.ellipse(0, 0, a, b, 0, 0, 7); p.fillStyle = color; p.fill(); p.fillStyle = light; p.fill(); p.clip(); p.strokeStyle = '#0000001f'; p.lineWidth = Math.max(.7, sw * .05); for (let y = -b; y < b * 1.4; y += rh * .3) { p.beginPath(); p.moveTo(-a, y); p.quadraticCurveTo(0, y - rh * .1, a, y - rh * .34); p.stroke(); } p.restore();
    }
    return c;
  });

  /* the pattern: the mark in its own colours, and two bands of diamonds above and below it. The lower band leaves room for the number. */
  const mark = [...load.querySelectorAll('.mark path')].map((p, i) => [new Path2D(p.getAttribute('d')), [1, 1, 2, 3, 3][i]]), size = Math.min(W * .62, H * .46), one = 672 / size, mid = Math.round(rows / 2), up = Math.ceil(size / rh / 2) + 4, half = (cols - 1) / 2, low = Math.max(0, mid - up - 8), ROOM = 13;
  const colour = (c, r) => {
    const x = 354 + (c - half) * sw * one, y = 370 - (r - mid) * rh * one; if (Math.abs(y - 370) < 350) { for (const [path, dye] of mark) if (g.isPointInPath(path, x, y)) return dye; return 0; }
    if (Math.abs(c - half) <= ROOM && r >= low && r < low + 9) return 0; for (const s of [up, -up - 8]) { const j = r - mid - s; if (j === 0 || j === 8) return 1; if (j > 0 && j < 8) { const d = Math.abs((c - half + 400) % 8 - 4) + Math.abs(j - 4); return d === 3 ? 4 : d === 4 ? 0 : d < 2 ? 5 : d > 5 ? 3 : 0; } } return 0;
  };
  g.save(); g.resetTransform(); const plan = Uint8Array.from({ length: cols * rows }, (_, i) => colour(i % cols, Math.floor(i / cols))); g.restore();

  /* the number: every digit and the sign % are five stitches wide and seven high. Bright on the dark screen, blue once the piece has grown around them */
  const DIGITS = ['0e1b1b1b1b1b0e', '060e060606060f', '0e1b03060c181f', '1e03030e03031e', '060e1e161f0606', '1f181e03031b0e', '0e181e1b1b1b0e', '1f0306060c0c0c', '0e1b1b0e1b1b0e', '0e1b1b0f03030e', '191b0204081b13'];
  const lit = new Uint8Array(cols * 9), have = new Int16Array(cols), knot = (c, r, dye) => g.drawImage(stitch[dye], left + c * sw - 1, H - (r + 1) * rh - rh * .8, sw + 2, rh * 2), place = (c, r) => r >= low && r < low + 9 && lit[(r - low) * cols + c] ? 1 : plan[r * cols + c]; let told = -1;
  const near = x => Math.round(x * k) / k, from0 = Math.max(0, half - ROOM), to0 = Math.min(cols, half + ROOM + 1), box = [near(left + from0 * sw), near(H - (low + 9) * rh), near((to0 - from0) * sw), near(9 * rh)];  // whole pixels, so no seam stays where the number changes
  const number = n => {
    if (n === told) return; told = n; const signs = [...String(n)].map(Number).concat(10), start = half - signs.length * 3 + 1; lit.fill(0);
    signs.forEach((d, i) => { for (let j = 0; j < 7; j++) for (let b = 0, row = parseInt(DIGITS[d].substr(j * 2, 2), 16); b < 5; b++) if (row >> (4 - b) & 1) lit[(7 - j) * cols + start + i * 6 + b] = 1; });
    g.save(); g.beginPath(); g.rect(...box); g.clip(); g.clearRect(...box);
    for (let c = from0; c < to0; c++) for (let r = Math.max(0, low - 1); r < low + 11; r++) if (r < have[c]) knot(c, r, place(c, r)); else if (r >= low && r < low + 9 && lit[(r - low) * cols + c]) knot(c, r, 5);
    g.restore();
  };

  /* two needles and the yarn */
  const NS = 'http://www.w3.org/2000/svg', svg = load.appendChild(document.createElementNS(NS, 'svg')), long = Math.min(W, H) * .5, thick = Math.max(5, sw * .42);
  const needle = `<path d="M0 0L${-long} 0" stroke="#12143a" stroke-width="${thick + 3}" stroke-linecap="round"/><path d="M0 0L${-long} 0" stroke="#f2ab27" stroke-width="${thick}" stroke-linecap="round"/><circle cx="${-long}" r="${thick * 1.2}" fill="#d23a22" stroke="#12143a" stroke-width="1.5"/>`;
  svg.innerHTML = `<path fill="none" stroke="#12143a" stroke-width="${sw * .42}"/><path fill="none" stroke="#f3f1ea" stroke-width="${sw * .3}"/><g><g>${needle}</g><g>${needle}</g></g>`; const [shade, yarn, pair] = svg.children;

  const RISE = 1900, FALL = 800, TURNS = 8, BACK = 5, MOST = 8200; let from, rest = 0, end = 0, u = 0, was, hurry = false; const press = () => { hurry = true; }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, press, { once: true });
  /** Rows finished in column c when the work has gone t of the way, back and forth in so many turns. Returns the needle's place too. */
  const front = (t, turns) => { const at = Math.min(turns - 1e-6, t * turns), p = Math.floor(at), f = at - p, tall = rows / turns, spread = .42; return { x: p % 2 ? 1 - f : f, y: tall * (p + .5), rows: c => { const x = (c + .5) / cols, s = Math.min(1, Math.max(0, (f * (1 + spread) - (p % 2 ? 1 - x : x)) / spread)); return Math.min(rows, tall * (p + s * s * (3 - 2 * s))); } }; };
  const strand = (x, y, X, Y, wave, t) => { let d = ''; const n = 26; for (let i = 0; i <= n; i++) { const u = i / n, sag = Math.sin(u * Math.PI); d += `${i ? 'L' : 'M'}${(x + (X - x) * u).toFixed(1)} ${(y + (Y - y) * u + sag * (wave ? Math.sin(i * 2.4 + t * .03) * 7 : 50)).toFixed(1)}`; } shade.setAttribute('d', d); yarn.setAttribute('d', d); };
  const draw = now => {
    from ??= was ??= now; const t = now - from, dt = Math.min(100, now - was); was = now;
    if (!end) {
      // never faster than the needles can go, and never quite still: without news it creeps on
      const goal = hurry || t > MOST - RISE ? 1 : Math.max(Math.min(.86, .3 * (1 - Math.exp(-t / 500)) + t / 14000), Number(root.dataset.load) || 0); u = Math.min(1, u + Math.min(dt / (hurry ? 380 : RISE), Math.max(0, goal - u) * dt / 260 + (goal === 1 ? dt / 4000 : 0))); const w = front(u, TURNS); for (let c = 0; c < cols; c++) { const n = u === 1 ? rows : Math.floor(w.rows(c)); for (let r = have[c]; r < n; r++) knot(c, r, place(c, r)); have[c] = Math.max(have[c], n); } number(Math.floor(u * 100));
      const x = left + w.x * cols * sw, y = H - w.y * rh, beat = Math.sin(t * .045) * 7; pair.setAttribute('transform', `translate(${x.toFixed(1)} ${Math.max(-long, y).toFixed(1)})`); pair.children[0].setAttribute('transform', `rotate(${38 + beat}) translate(${sw} 0)`); pair.children[1].setAttribute('transform', `rotate(${142 - beat}) translate(${sw} 0)`); strand(x, y, rtl ? W + 30 : -30, -30, false, t);
      if (u === 1 && !rest) { rest = now; pair.setAttribute('visibility', 'hidden'); shade.setAttribute('d', ''); yarn.setAttribute('d', ''); root.classList.add('knitted'); }
      // the page is ready, or has had time enough
      if (rest && now - rest > 300 && (root.classList.contains('loaded') || now - rest > 2500)) { end = now; delete root.dataset.load; g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#0b0c24'; g.fillRect(0, 0, W, H); load.classList.add('off'); load.mark = { x: W / 2, y: H - (mid + .86) * rh, size }; root.classList.add('ready'); }  // from here the mark flies into the bar (bar.js)
      return requestAnimationFrame(draw);
    }
    const f = Math.min(1, (now - end) / FALL), w = front(f, BACK); for (let c = 0; c < cols; c++) g.clearRect(left + c * sw - .5, -1, sw + 1, w.rows(c) * rh); strand(left + w.x * cols * sw, w.y * rh, rtl ? W + 10 : -10, 70, true, now); f < 1 ? requestAnimationFrame(draw) : load.remove();
  };
  document.prerendering ? document.addEventListener('prerenderingchange', () => requestAnimationFrame(draw), { once: true }) : requestAnimationFrame(draw);
})();
