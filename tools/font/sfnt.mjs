// Writes a font file: the tables of an OpenType font, and WOFF2 around them. No library; brotli comes with Node.
import { brotliCompressSync, constants as Z } from 'node:zlib';

/** Bytes, big end first, the way fonts want them. */
export class Bytes {
  constructor() { this.a = []; }
  get length() { return this.a.length; }
  u8(...v) { for (const x of v) this.a.push(x & 255); return this; }
  u16(...v) { for (const x of v) { if (x < 0 || x > 65535 || x % 1) throw Error('u16: ' + x); this.a.push(x >> 8, x & 255); } return this; }
  i16(...v) { for (const x of v) { if (x < -32768 || x > 32767 || x % 1) throw Error('i16: ' + x); this.a.push((x >> 8) & 255, x & 255); } return this; }
  u32(...v) { for (const x of v) this.a.push((x / 16777216) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return this; }
  fixed(x) { return this.u32(Math.round(x * 65536) >>> 0); }
  f2dot14(...v) { return this.i16(...v.map(x => Math.round(x * 16384))); }
  tag(s) { for (const c of s.padEnd(4)) this.a.push(c.charCodeAt(0)); return this; }
  add(b) { const x = b.a ?? b; for (let i = 0; i < x.length; i++) this.a.push(x[i]); return this; }
  pad(n = 4) { while (this.a.length % n) this.a.push(0); return this; }
  buffer() { return Buffer.from(this.a); }
}
/** A table whose parts are found by 16-bit offsets: head(offsets) writes the front, then the parts follow. */
const linked = (front, parts, write) => { const b = new Bytes(); let at = front; const offs = parts.map(p => { if (!p) return 0; const o = at; at += p.length; return o; }); write(b, offs); if (b.length !== front) throw Error(`front is ${b.length}, not ${front}`); for (const p of parts) if (p) b.add(p); return b; };

/* ---------- glyphs: contours of { x, y, on }, whole numbers; a letter with parts is put together from other glyphs */
const edges = g => { const p = g.contours.flat(), x = p.map(q => q.x), y = p.map(q => q.y); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const pieces = g => { const b = new Bytes(); g.parts.forEach((id, i) => b.u16(0x0406 | (i < g.parts.length - 1 ? 0x20 : 0), id).u8(0, 0)); return b; };
export function glyf(g) {
  const { contours } = g; if (!contours.length) return new Bytes(); if (g.parts) return new Bytes().i16(-1, ...edges(g)).add(pieces(g)).pad(4); const pts = contours.flat(), b = new Bytes(), xs = pts.map(p => p.x), ys = pts.map(p => p.y); let end = -1;
  b.i16(contours.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)); for (const c of contours) b.u16(end += c.length); b.u16(0);
  const flags = [], X = new Bytes(), Y = new Bytes(); let px = 0, py = 0;
  pts.forEach(p => {
    let f = p.on ? 1 : 0; const dx = p.x - px, dy = p.y - py; px = p.x; py = p.y;
    if (!dx) f |= 16; else if (Math.abs(dx) < 256) { f |= 2 | (dx > 0 ? 16 : 0); X.u8(Math.abs(dx)); } else X.i16(dx);
    if (!dy) f |= 32; else if (Math.abs(dy) < 256) { f |= 4 | (dy > 0 ? 32 : 0); Y.u8(Math.abs(dy)); } else Y.i16(dy); flags.push(f);
  });
  for (let i = 0; i < flags.length;) { let n = 1; while (i + n < flags.length && flags[i + n] === flags[i] && n < 256) n++; if (n > 2) b.u8(flags[i] | 8, n - 1); else for (let k = 0; k < n; k++) b.u8(flags[i]); i += n; }
  return b.add(X).add(Y).pad(4);
}
/** Deltas in runs: zeros, small ones, large ones. */
function runs(v) {
  const b = new Bytes();
  for (let i = 0; i < v.length;) {
    const kind = x => x === 0 ? 0 : x >= -128 && x < 128 ? 1 : 2, k = kind(v[i]); let n = 1; while (i + n < v.length && n < 64 && kind(v[i + n]) === k) n++;
    b.u8((k === 0 ? 128 : k === 2 ? 64 : 0) | (n - 1)); if (k) for (let j = 0; j < n; j++) k === 1 ? b.u8(v[i + j]) : b.i16(v[i + j]); i += n;
  }
  return b;
}
/** One axis with one end: every point moves in a straight line from its place at the start to its place at the end. */
function gvar(glyphs) {
  const data = glyphs.map(g => {
    if (!g.moves || g.parts) return new Bytes(); const dx = [], dy = []; g.contours.forEach((c, i) => c.forEach((p, k) => { dx.push(g.moves[i][k].x - p.x); dy.push(g.moves[i][k].y - p.y); })); if (!dx.some(Boolean) && !dy.some(Boolean)) return new Bytes();
    dx.push(0, 0, 0, 0); dy.push(0, 0, 0, 0); const body = new Bytes().add(runs(dx)).add(runs(dy)); return new Bytes().u16(0x8001, 8, body.length, 0).u8(0).add(body).pad(2);
  });
  const b = new Bytes(), n = glyphs.length, start = 20 + (n + 1) * 4 + 2; b.u16(1, 0, 1, 1).u32(20 + (n + 1) * 4).u16(n, 1).u32(start); let at = 0; for (const d of data) { b.u32(at); at += d.length; } b.u32(at); b.f2dot14(1); for (const d of data) b.add(d); return b;
}

/* ---------- which letter is which, and how letters change beside one another */
function cmap(map) {
  const codes = [...map.keys()].sort((a, b) => a - b), seg = []; for (const c of codes) { const g = map.get(c), s = seg.at(-1); if (s && c === s.end + 1 && g - c === s.delta) s.end = c; else seg.push({ start: c, end: c, delta: g - c }); } seg.push({ start: 65535, end: 65535, delta: 1 });
  const n = seg.length, p = 2 ** Math.floor(Math.log2(n)) * 2, t = new Bytes().u16(4, 16 + n * 8, 0, n * 2, p, Math.log2(p / 2), n * 2 - p); for (const s of seg) t.u16(s.end); t.u16(0); for (const s of seg) t.u16(s.start); for (const s of seg) t.u16((s.delta + 65536) % 65536); for (const s of seg) t.u16(0);
  return new Bytes().u16(0, 2, 0, 3).u32(20).u16(3, 1).u32(20).add(t);
}
const coverage = ids => { const r = []; ids.forEach((id, i) => { const l = r.at(-1); if (l && l[1] === id - 1) l[1] = id; else r.push([id, id, i]); }); return r.length * 3 < ids.length ? new Bytes().u16(2, r.length, ...r.flat()) : new Bytes().u16(1, ids.length, ...ids); };
const lookup = (type, flag, subs) => linked(6 + subs.length * 2, subs, (b, o) => b.u16(type, flag, subs.length, ...o));
/** pairs: [from, to] */
export const single = pairs => { const p = [...pairs].sort((a, b) => a[0] - b[0]), cov = coverage(p.map(x => x[0])); return lookup(1, 8, [linked(6 + p.length * 2, [cov], (b, [c]) => b.u16(2, c, p.length, ...p.map(x => x[1])))]); };
/** Every letter of the list becomes the one so many places further on. */
export const shift = (ids, by) => { const c = coverage([...ids].sort((a, b) => a - b)); return lookup(1, 0, [linked(6, [c], (b, [o]) => b.u16(1, o, by))]); };
/** list: { from: [a, b], to } */
export const ligatures = list => {
  const firsts = [...new Set(list.map(x => x.from[0]))].sort((a, b) => a - b), sets = firsts.map(f => { const l = list.filter(x => x.from[0] === f).map(x => new Bytes().u16(x.to, x.from.length, ...x.from.slice(1))); return linked(2 + l.length * 2, l, (b, o) => b.u16(l.length, ...o)); });
  return lookup(4, 8, [linked(6 + sets.length * 2, [coverage(firsts), ...sets], (b, [c, ...o]) => b.u16(1, c, sets.length, ...o))]);
};
const anchor = ([x, y]) => new Bytes().u16(1).i16(x, y);
/** marks: { id, kind, at }, bases: { id, at: [[x, y] or null for each kind] } */
export const attach = (marks, bases, kinds, type = 4, flag = 0) => {
  marks = [...marks].sort((a, b) => a.id - b.id); bases = [...bases].sort((a, b) => a.id - b.id); const a = marks.map(m => anchor(m.at)), marksTable = linked(2 + marks.length * 4, a, (b, o) => { b.u16(marks.length); marks.forEach((m, i) => b.u16(m.kind, o[i])); });
  const spots = bases.flatMap(x => Array.from({ length: kinds }, (_, k) => x.at[k] ? anchor(x.at[k]) : null)), baseTable = linked(2 + spots.length * 2, spots, (b, o) => b.u16(bases.length, ...o));
  return lookup(type, flag, [linked(12, [coverage(marks.map(m => m.id)), coverage(bases.map(x => x.id)), marksTable, baseTable], (b, [m, c, d, e]) => b.u16(1, m, c, kinds, d, e))]);
};
/** Space between two letters, by group. left and right: Map id → group from 1; table[left][right] */
export const kern = (left, right, table, rtl = false) => {
  const classes = m => { const e = [...m].sort((a, b) => a[0] - b[0]), r = []; for (const [id, c] of e) { const l = r.at(-1); if (l && l[1] === id - 1 && l[2] === c) l[1] = id; else r.push([id, id, c]); } return new Bytes().u16(2, r.length, ...r.flat()); };
  const L = Math.max(...left.values()) + 1, Rn = Math.max(...right.values()) + 1, w = rtl ? 2 : 1;
  return lookup(2, 8, [linked(16 + L * Rn * 2 * w, [coverage([...left.keys()].sort((a, b) => a - b)), classes(left), classes(right)], (b, [c, d, e]) => { b.u16(2, c, rtl ? 5 : 4, 0, d, e, L, Rn); for (let i = 0; i < L; i++) for (let k = 0; k < Rn; k++) { const v = table[i]?.[k] ?? 0; rtl ? b.i16(v, v) : b.i16(v); } })]);
};
/** features: { tag, lookups: [number] }, lookups: the tables above, scripts: { arab: [tags] } */
export function layout(features, lookups, scripts) {
  features = [...features].sort((a, b) => a.tag < b.tag ? -1 : 1);
  const names = Object.keys(scripts).sort(), scriptParts = names.map(s => { const f = features.flatMap((x, i) => scripts[s].includes(x.tag) ? [i] : []); return new Bytes().u16(4, 0, 0, 0xffff, f.length, ...f); });
  const S = linked(2 + names.length * 6, scriptParts, (b, o) => { b.u16(names.length); names.forEach((n, i) => b.tag(n).u16(o[i])); });
  const F = linked(2 + features.length * 6, features.map(f => new Bytes().u16(0, f.lookups.length, ...f.lookups)), (b, o) => { b.u16(features.length); features.forEach((f, i) => b.tag(f.tag).u16(o[i])); });
  const L = linked(2 + lookups.length * 2, lookups, (b, o) => b.u16(lookups.length, ...o));
  return linked(10, [S, F, L], (b, o) => b.u16(1, 0, ...o));
}

/**
 * glyphs: { contours, moves?, advance, mark?, ligature?, parts? }, the first one is the empty box for missing letters
 * font: { family, upm, ascent, descent, weight, cap, x, axis?: { tag, name }, map, gsub, gpos, about }
 */
export function sfnt(glyphs, font) {
  glyphs.forEach((g, i) => { g.id = i; }); const T = {}, all = glyphs.flatMap(g => g.contours.flat()), box = [Math.min(...all.map(p => p.x)), Math.min(...all.map(p => p.y)), Math.max(...all.map(p => p.x)), Math.max(...all.map(p => p.y))];
  const G = new Bytes(), at = []; for (const g of glyphs) { at.push(G.length); G.add(glyf(g)); } at.push(G.length); const long = G.length > 131000; T.glyf = G; T.loca = new Bytes(); for (const o of at) long ? T.loca.u32(o) : T.loca.u16(o / 2);
  const left = g => g.contours.length ? Math.min(...g.contours.flat().map(p => p.x)) : 0; T.hmtx = new Bytes(); for (const g of glyphs) T.hmtx.u16(g.advance).i16(left(g));
  T.head = new Bytes().u16(1, 0).fixed(1).u32(0, 0x5f0f3cf5).u16(0x080b, font.upm).u32(0, 3870000000, 0, 3870000000).i16(...box).u16(font.weight >= 600 ? 1 : 0, 6).i16(2, long ? 1 : 0, 0);
  T.hhea = new Bytes().u16(1, 0).i16(font.ascent, font.descent, 0).u16(Math.max(...glyphs.map(g => g.advance))).i16(Math.min(...glyphs.map(left)), 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0).u16(glyphs.length);
  T.maxp = new Bytes().u32(0x00010000).u16(glyphs.length, Math.max(...glyphs.map(g => g.contours.flat().length)), Math.max(...glyphs.map(g => g.contours.length)), ...(glyphs.some(g => g.parts) ? [Math.max(...glyphs.map(g => g.contours.flat().length)), Math.max(...glyphs.map(g => g.contours.length))] : [0, 0]), 2, 0, 0, 0, 0, 0, 0, ...(glyphs.some(g => g.parts) ? [3, 1] : [0, 0]));
  const codes = [...font.map.keys()], arabic = codes.some(c => c > 0x600 && c < 0x700);
  T['OS/2'] = new Bytes().u16(4).i16(Math.round(glyphs.reduce((s, g) => s + g.advance, 0) / glyphs.length)).u16(font.weight, 5, 0).i16(font.upm * .65, font.upm * .6, 0, font.upm * .075, font.upm * .65, font.upm * .6, 0, font.upm * .35, font.upm * .05, font.upm * .3, 0).u8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0).u32(arabic ? 0x2003 : 0x7, 0, 0, 0).tag('KLSH').u16(font.weight >= 600 ? 0xa0 : 0xc0, Math.min(...codes), Math.min(65535, Math.max(...codes))).i16(font.ascent, font.descent, 0).u16(Math.max(box[3], font.ascent), Math.max(-box[1], -font.descent)).u32(arabic ? 0x41 : 0x13, 0).i16(font.x, font.cap).u16(0, 32, 3);
  const style = font.weight >= 600 ? 'Bold' : 'Regular', names = [[0, font.about], [1, font.family], [2, style], [3, `${font.family} ${style} 1`], [4, style === 'Bold' ? `${font.family} Bold` : font.family], [5, 'Version 1.000'], [6, `${font.family.replace(/\s/g, '')}-${style}`], ...(font.axis ? [[256, font.axis.name]] : [])], text = new Bytes(), rec = new Bytes(); for (const [id, s] of names) { const o = text.length; for (const c of s) text.u16(c.charCodeAt(0)); rec.u16(3, 1, 0x409, id, text.length - o, o); }
  T.name = new Bytes().u16(0, names.length, 6 + names.length * 12).add(rec).add(text); T.post = new Bytes().u32(0x00030000, 0).i16(-font.upm * .1, font.upm * .05).u32(0, 0, 0, 0, 0); T.cmap = cmap(font.map);
  const kinds = []; for (const g of glyphs) { const k = g.mark ? 3 : g.ligature ? 2 : 1, l = kinds.at(-1); if (l && l[2] === k) l[1] = g.id; else kinds.push([g.id, g.id, k]); } T.GDEF = new Bytes().u16(1, 0, 12, 0, 0, 0).u16(2, kinds.length, ...kinds.flat());
  if (font.gsub) T.GSUB = font.gsub; if (font.gpos) T.GPOS = font.gpos;
  if (font.axis) { T.fvar = new Bytes().u16(1, 0, 16, 2, 1, 20, 0, 8).tag(font.axis.tag).fixed(0).fixed(0).fixed(100).u16(0, 256); T.gvar = gvar(glyphs); }
  return { tables: Object.fromEntries(Object.entries(T).map(([k, b]) => [k, b.buffer()])), glyphs };
}
const sum = b => { let s = 0; const p = Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
/** The plain font file, for tools that do not read WOFF2. */
export function ttf({ tables }) {
  const names = Object.keys(tables).sort(), n = names.length, p = 2 ** Math.floor(Math.log2(n)) * 16, head = new Bytes().u32(0x00010000).u16(n, p, Math.log2(p / 16), n * 16 - p); let at = 12 + n * 16; const parts = [];
  for (const t of names) { const b = tables[t]; head.tag(t).u32(sum(b), at, b.length); parts.push(b, Buffer.alloc((4 - b.length % 4) % 4)); at += Math.ceil(b.length / 4) * 4; } const all = Buffer.concat([head.buffer(), ...parts]);
  const spot = head.a.findIndex((_, i) => i >= 12 && (i - 12) % 16 === 0 && String.fromCharCode(...head.a.slice(i, i + 4)) === 'head'), h = Buffer.from(head.a).readUInt32BE(spot + 8); all.writeUInt32BE((0xb1b0afba - sum(all) + 2 ** 32) % 2 ** 32, h + 8); return all;
}
/** Outlines the way WOFF2 packs them best: the parts of all letters sorted into streams of their own, one to four bytes for a step. */
function outlines(glyphs, long) {
  const contours = new Bytes(), counts = new Bytes(), flags = new Bytes(), steps = new Bytes(), whole = new Bytes(), sizes = new Bytes(), bits = Array(4 * ((glyphs.length + 31) >> 5)).fill(0), short = (b, v) => v < 253 ? b.u8(v) : v < 506 ? b.u8(255, v - 253) : v < 762 ? b.u8(254, v - 506) : b.u8(253, v >> 8, v);
  for (const [i, g] of glyphs.entries()) {
    if (g.parts) { contours.i16(-1); whole.add(pieces(g)); sizes.i16(...edges(g)); bits[i >> 3] |= 128 >> (i & 7); continue; }
    contours.u16(g.contours.length); if (!g.contours.length) continue; let x = 0, y = 0;
    for (const c of g.contours) { short(counts, c.length); for (const p of c) {
      const dx = p.x - x, dy = p.y - y, a = Math.abs(dx), b = Math.abs(dy), off = p.on ? 0 : 128, sx = dx < 0 ? 0 : 1, sy = dy < 0 ? 0 : 1, both = sx + 2 * sy; x = p.x; y = p.y;
      if (!dx && b < 1280) { flags.u8(off + ((b & 0xf00) >> 7) + sy); steps.u8(b); } else if (!dy && a < 1280) { flags.u8(off + 10 + ((a & 0xf00) >> 7) + sx); steps.u8(a); }
      else if (a < 65 && b < 65) { flags.u8(off + 20 + ((a - 1) & 48) + (((b - 1) & 48) >> 2) + both); steps.u8((((a - 1) & 15) << 4) | ((b - 1) & 15)); }
      else if (a < 769 && b < 769) { flags.u8(off + 84 + 12 * (((a - 1) & 0x300) >> 8) + (((b - 1) & 0x300) >> 6) + both); steps.u8(a - 1, b - 1); }
      else if (a < 4096 && b < 4096) { flags.u8(off + 120 + both); steps.u8(a >> 4, ((a & 15) << 4) | (b >> 8), b); } else { flags.u8(off + 124 + both); steps.u8(a >> 8, a, b >> 8, b); }
    } } short(steps, 0);
  }
  return new Bytes().u16(0, 0, glyphs.length, long ? 1 : 0).u32(contours.length, counts.length, flags.length, steps.length, whole.length, bits.length + sizes.length, 0).add(contours).add(counts).add(flags).add(steps).add(whole).add(bits).add(sizes).buffer();
}
const KNOWN = 'cmap head hhea hmtx maxp name OS/2 post cvt fpgm glyf loca prep CFF VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar'.split(' ');
export function woff2({ tables, glyphs }) {
  const plain = ttf({ tables }), names = Object.keys(tables).sort().filter(t => t !== 'loca').flatMap(t => t === 'glyf' ? ['glyf', 'loca'] : [t]), spot = plain.indexOf('head', 12), fixed = plain.subarray(plain.readUInt32BE(spot + 8), plain.readUInt32BE(spot + 8) + tables.head.length);
  const dir = new Bytes(), base128 = v => { const o = []; do { o.unshift(v & 127); v >>>= 7; } while (v); o.forEach((x, i) => dir.u8(i < o.length - 1 ? x | 128 : x)); }; const long = tables.head.readInt16BE(50) === 1, packs = { head: fixed, glyf: outlines(glyphs, long), loca: Buffer.alloc(0) };
  for (const t of names) { dir.u8(KNOWN.indexOf(t)); base128(tables[t].length); if (t === 'glyf' || t === 'loca') base128(packs[t].length); }
  const data = Buffer.concat(names.map(t => packs[t] ?? tables[t])), packed = brotliCompressSync(data, { params: { [Z.BROTLI_PARAM_MODE]: Z.BROTLI_MODE_FONT, [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_LGWIN]: 22, [Z.BROTLI_PARAM_SIZE_HINT]: data.length } });
  const size = Math.ceil((48 + dir.length + packed.length) / 4) * 4, h = new Bytes().tag('wOF2').u32(0x00010000, size).u16(names.length, 0).u32(plain.length, packed.length).u16(1, 0).u32(0, 0, 0, 0, 0).add(dir); return Buffer.concat([h.buffer(), packed, Buffer.alloc(size - h.length - packed.length)]);
}
