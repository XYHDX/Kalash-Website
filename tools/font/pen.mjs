// The pen: a letter is a few strokes, and every stroke is a ribbon of parallel threads that bends in true circles.
// Each point moves in a straight line while the threads open, so one file holds every state from solid to hairline.

export const S = Number(process.env.STROKE ?? 110), H = S / 2, UNIT = 2;  // width of a stroke, 110 for the heavy letters; font units for one unit of the drawings
const FRINGE = [16, -9, 24, 3, -15], reach = open => 5 - 4 * open;  // how unevenly open threads end; how far joined letters reach into one another: less for thin threads, or the joins show as dots
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1], dir = a => [Math.cos(a), Math.sin(a)];
const to = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, l]; };

/* how a stroke ends: free (cut square), joined to the next letter, or stopped by another stroke that lies over it */
export const F = { kind: 'free' }, J = { kind: 'join' };
/** Stops at a line through p; the stroke lies on the side n points to. */
export const stop = (p, n) => ({ kind: 'stop', p, n: to([0, 0], n) }), above = y => stop([0, y], [0, 1]), below = y => stop([0, y], [0, -1]), rightOf = x => stop([x, 0], [1, 0]), leftOf = x => stop([x, 0], [-1, 0]);

/** pts: [x, y, radius]; a closed one is a ring. n threads in a width of w. */
export const line = (pts, a = F, b = F, more = {}) => ({ pts, a, b, n: 5, w: S, ...more });
export const ring = (pts, more = {}) => ({ pts, closed: true, n: 5, w: S, ...more });

function bends(s) {
  const P = s.pts, n = P.length, out = [];
  for (let i = s.closed ? 0 : 1; i < (s.closed ? n : n - 1); i++) {
    const p = P[(i + n - 1) % n], v = P[i], q = P[(i + 1) % n], u = to(p, v), w = to(v, q), turn = Math.atan2(u[0] * w[1] - u[1] * w[0], dot(u, w)); if (Math.abs(turn) < 1e-3) continue;
    out.push({ i, v, u, w, turn, r: v[2] ?? 90, before: u[2], after: w[2] });
  }
  // two bends on one short piece share it
  const long = b => b.r * Math.tan(Math.abs(b.turn) / 2);
  for (let k = 0; k < 4; k++) out.forEach((b, i) => { const next = out[(i + 1) % out.length], last = !s.closed && i === out.length - 1; if (last || next === b) { return; } const need = long(b) + long(next), k2 = need / (b.after + 1e-6); if (k2 > 1) { b.r /= k2; next.r /= k2; } });
  return out.map(b => { const t = long(b), T = add(b.v, b.u, -t), side = Math.sign(b.turn), N = [-b.u[1], b.u[0]], C = add(T, N, side * b.r); if (b.r < s.w / 2 + 4) s.tight = Math.round(b.r); return { ...b, T, C, side, from: Math.atan2(T[1] - C[1], T[0] - C[0]), steps: Math.max(1, Math.ceil(Math.abs(b.turn) / .92)) }; });
}
/** The line that runs beside the middle of a stroke at distance d (positive: on the left). open: 0 to 1, i: which thread */
function beside(s, d, open, i, B) {
  const out = [], P = s.pts, end = (p, t, e, sign) => {
    const n = [-t[1], t[0]], q = add(p, n, d); if (e.kind === 'join') return add(q, t, sign * reach(open)); if (e.kind === 'free') return add(q, t, sign * (e.plain ? 0 : FRINGE[(i + (sign > 0 ? 0 : 2)) % 5] * open * s.w / S));
    const gap = -9 + open * (9 + s.w / s.n * .55); return add(q, t, (gap - dot(e.n, add(q, e.p, -1))) / dot(e.n, t));
  };
  if (!s.closed) { const t = to(P[0], P[1]); out.push([...end(P[0], t, s.a, -1), 1]); }
  for (const b of B) {
    const R = b.r - b.side * d, f = b.turn / b.steps, k = R / Math.cos(f / 2); out.push([...add(b.C, dir(b.from), R), 1]);
    for (let j = 0; j < b.steps; j++) out.push([...add(b.C, dir(b.from + (j + .5) * f), k), 0]); out.push([...add(b.C, dir(b.from + b.turn), R), 1]);
  }
  if (!s.closed) { const n = P.length, t = to(P[n - 2], P[n - 1]); out.push([...end(P[n - 1], t, s.b, 1), 1]); }
  return out;
}
/** All contours of one stroke when the threads are open by so much. Thread 0 is always the upper one of a word's base line. */
function contours(s, open) {
  const B = s.B ??= bends(s), pitch = s.w / s.n, wide = pitch * (1.07 - .97 * open), out = [];
  // ribbons that leave through the side of the letter towards the left run "upside down"
  const flip = s.flip ?? (!s.closed && ((s.b.kind === 'join' && to(s.pts.at(-2), s.pts.at(-1))[0] < 0) || (s.a.kind === 'join' && to(s.pts[0], s.pts[1])[0] < 0)));
  for (let k = 0; k < s.n; k++) {
    const i = flip ? s.n - 1 - k : k, mid = ((s.n - 1) / 2 - k) * pitch, left = beside(s, mid + wide / 2, open, i, B), right = beside(s, mid - wide / 2, open, i, B).reverse();
    out.push(...(s.closed ? [left, right] : [[...left, ...right]]).map(c => ({ c, thread: i })));
  }
  return out;
}
const round = (c, dx, dy) => c.map(([x, y, on]) => ({ x: Math.round((x + dx) * UNIT), y: Math.round((y + dy) * UNIT), on: !!on }));
/** The outline of a letter: solid (the first state) and fully open (moves), with the thread each contour belongs to. */
export function outline(strokes, dx = 0, dy = 0) {
  const a = strokes.flatMap(s => contours(s, 0)), b = strokes.flatMap(s => contours(s, 1));
  return { contours: a.map(x => round(x.c, dx, dy)), moves: b.map(x => round(x.c, dx, dy)), threads: a.map(x => x.thread) };
}
/** The same letter with one thread as wide as the stroke: for small sizes. */
export const solid = (strokes, dx, dy) => { const o = outline(strokes.map(s => ({ ...s, B: undefined, n: 1, w: s.w / 1.07 })), dx, dy); return { contours: o.contours, threads: o.threads }; };
export function box(strokes) { const p = strokes.flatMap(s => contours(s, 0)).flatMap(x => x.c); return p.length ? [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))] : [0, 0, 0, 0]; }
export const move = (strokes, dx, dy = 0) => strokes.map(s => { const e = x => x.kind === 'stop' ? { ...x, p: add(x.p, [dx, dy]) } : x; return { ...s, B: undefined, pts: s.pts.map(([x, y, r]) => [x + dx, y + dy, r]), ...(s.closed ? {} : { a: e(s.a), b: e(s.b) }) }; });
/** Left and right are exchanged. */
export const mirror = (strokes, at) => strokes.map(s => { const e = x => x.kind === 'stop' ? { ...x, p: [at - x.p[0], x.p[1]], n: [-x.n[0], x.n[1]] } : x; return { ...s, B: undefined, pts: s.pts.map(([x, y, r]) => [at - x, y, r]), ...(s.closed ? {} : { a: e(s.a), b: e(s.b) }) }; });
export const scale = (strokes, k) => strokes.map(s => { const e = x => x.kind === 'stop' ? { ...x, p: [x.p[0] * k, x.p[1] * k] } : x; return { ...s, B: undefined, w: s.w * k, pts: s.pts.map(([x, y, r]) => [x * k, y * k, r && r * k]), ...(s.closed ? {} : { a: e(s.a), b: e(s.b) }) }; });
/** A pointed bend like the foot of a V, set so that its round end stands on the line at y = to. up: 1 points down, -1 points up. */
export const tip = (wide, from, to, r = 62, up = 1) => { let y = to; for (let i = 0; i < 40; i++) { const half = Math.atan2(wide / 2, Math.abs(from - y)); y += up * ((to - up * 4) * up - (y * up + r / Math.sin(half) - r - H)); } return [wide / 2, y, r]; };
