// node tools/font/build.mjs          → public/fonts/nawl-*.woff2, for the site: small, each script in a file of its own
// node tools/font/build.mjs ttf font → font/*.ttf, to install on a computer: Arabic and Latin together, in Regular and Bold, and the two thread fonts
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { outline, solid, box, move, J, H, UNIT } from './pen.mjs';
import { letters, marks, signs } from './arabic.mjs'; import { latin } from './latin.mjs'; import { figures, points } from './figures.mjs';
import { sfnt, ttf, woff2, single, shift, ligatures, attach, kern, layout } from './sfnt.mjs';
const root = path.join(import.meta.dirname, '../..'), U = v => Math.round(v * UNIT);
const FONT = { upm: 1000 * UNIT, ascent: U(1000), descent: U(-420), weight: 700, cap: U(700), x: U(520), about: 'Kalash Nawl. Drawn thread by thread for kalashco.net; the drawings are in tools/font.' };

/** Gives a letter its room: none where it is joined to a neighbour. Returns { strokes, advance } */
function fit(strokes, room = 50) {
  const b = box(strokes), ends = strokes.flatMap(s => s.closed ? [] : [[s.a, s.pts[0]], [s.b, s.pts.at(-1)]]).filter(e => e[0] === J).map(e => e[1][0]), joinedLeft = ends.includes(0), right = Math.max(...ends, 0);
  const dx = joinedLeft ? 0 : room - b[0]; return { dx, advance: (right || b[2] + room) + dx };
}
/** threads: true for the open font, false for the plain one of single strokes */
function draw(item, threads, room) {
  const f = item.advance === undefined ? fit(item.strokes, item.room ?? room) : { dx: item.dx ?? 0, advance: item.advance }, o = threads ? outline(item.strokes, f.dx) : solid(item.strokes, f.dx), tight = item.strokes.filter(s => s.tight); if (tight.length && threads) console.log('tight bend', item.name ?? String.fromCodePoint(item.code), tight.map(s => s.tight).join(' '));
  return { ...item, ...o, advance: U(f.advance), dx: f.dx };
}
const missing = { name: 'missing', code: 0, strokes: [], advance: 500 }, space = (code, advance) => ({ code, strokes: [], advance }), spaces = [space(32, 230), space(160, 230)], joiners = [0x200c, 0x200d, 0x200e, 0x200f].map(c => space(c, 0));

/**
 * The open font holds every letter again three times, in the same order: its outer threads with the middle one, its second and its fourth. A page that lays the three over one another gives each a colour of its own (features ss01, ss02, ss03).
 * Colour tables would do the same in one go, but Safari lets the last colour run into the next letters. The letter itself is put together from the three, so nothing is stored twice.
 * The sign for a missing letter (0) is not exchanged: a browser would take the copy for a letter this font has, show nothing, and never look into the font of the other script.
 */
const SETS = [[0, 2, 4], [1], [3]], TAGS = ['ss01', 'ss02', 'ss03'];
function open(glyphs) {
  const n = glyphs.length, copies = SETS.map((set, k) => glyphs.map(g => { const keep = a => a.filter((_, i) => g.mark ? !k : set.includes(g.threads[i])); return { ...g, code: 0, set: k + 1, contours: keep(g.contours), moves: keep(g.moves) }; }));
  glyphs.forEach((g, i) => { if (g.contours.length) g.parts = copies.flatMap((c, k) => c[i].contours.length ? [(k + 1) * n + i] : []); });
  return { all: [...glyphs, ...copies.flat()], lookups: SETS.map((_, k) => shift(glyphs.flatMap((g, i) => !i || g.mark && !k ? [] : [i]), (k + 1) * n)) };
}

// letters and signs that never stand in the large headings stay out of the thread font, so it loads fast
const RARE = /^(peh|tcheh|jeh|veh|gaf|keheh|farsiYeh|ar\d|arabicPercent|arabicDecimal|arabicThousands|arabicSemicolon|kashida)$/, FEW = new Set('.,:!?-–/+%()«»·');
/** latinKern: the spacing of the Latin letters, when they are in the same file */
export function arabic(threads, latinKern) {
  const some = l => threads ? l.filter(g => !RARE.test(g.name ?? '') && (!points.includes(g) || FEW.has(String.fromCodePoint(g.code)))) : l;
  const plain = [missing, ...spaces, ...joiners, ...some(letters), ...marks.map(m => ({ ...m, mark: true, advance: 0 })), ...some(signs).map(s => ({ ...s, room: 48 })), ...figures, ...some(points)].map(g => draw(g, threads, 48)), wide = threads ? open(plain) : { all: plain, lookups: [] }, glyphs = wide.all, id = new Map(glyphs.map((g, i) => [g, i])), named = (name, form) => plain.findIndex(g => g.name === name && g.form === form);
  const map = new Map(glyphs.flatMap((g, i) => g.code ? [[g.code, i]] : [])); for (const g of glyphs) if (/^lamAlef/.test(g.name ?? '')) g.ligature = true;
  const forms = f => single(plain.flatMap((g, i) => g.form === 'isol' && named(g.name, f) > 0 ? [[i, named(g.name, f)]] : [])), alefs = { alef: 'lamAlef', alefHamza: 'lamAlefHamza', alefHamzaLow: 'lamAlefHamzaLow', alefMadda: 'lamAlefMadda' };
  const lams = ligatures(Object.entries(alefs).flatMap(([a, l]) => [{ from: [named('lam', 'init'), named(a, 'fina')], to: named(l, 'isol') }, { from: [named('lam', 'medi'), named(a, 'fina')], to: named(l, 'fina') }]));
  const extra = wide.lookups.map((_, i) => ({ tag: TAGS[i], lookups: [4 + i] })), all = ['init', 'medi', 'fina', 'rlig', ...extra.map(x => x.tag)];
  const gsub = layout([{ tag: 'init', lookups: [0] }, { tag: 'medi', lookups: [1] }, { tag: 'fina', lookups: [2] }, { tag: 'rlig', lookups: [3] }, ...extra], [forms('init'), forms('medi'), forms('fina'), lams, ...wide.lookups], { DFLT: all, arab: all });
  // signs sit over the middle of what is highest, or under what is lowest
  const spot = (g, up) => { const p = g.contours.flat(), e = up ? Math.max(...p.map(q => q.y)) : Math.min(...p.map(q => q.y)), near = p.filter(q => Math.abs(q.y - e) < 60).map(q => q.x); return [Math.round((Math.min(...near) + Math.max(...near)) / 2), e]; };
  const M = plain.filter(g => g.mark), of = m => { const [x] = [Math.round((Math.min(...m.contours.flat().map(p => p.x)) + Math.max(...m.contours.flat().map(p => p.x))) / 2)], y = m.contours.flat().map(p => p.y); return [x, m.up ? Math.min(...y) - U(46) : Math.max(...y) + U(46)]; };
  const signsOf = M.map(m => ({ id: id.get(m), kind: m.up ? 0 : 1, at: of(m) })), bases = glyphs.filter(g => g.form && !(g.set > 1)).map(g => ({ id: id.get(g), at: [spot(g, true), spot(g, false)] }));
  // after letters that do not join, the next one may come closer
  const left = new Map(), right = new Map(); glyphs.forEach((g, i) => { if (!g.form) return; if (/^(reh|zain|jeh|waw|wawHamza)$/.test(g.name)) left.set(i, 1); else if (/^(dal|thal)$/.test(g.name)) left.set(i, 2); const low = Math.min(...g.contours.flat().map(p => p.y)); if (/isol|init/.test(g.form)) right.set(i, low > U(-60) ? 1 : 2); });
  const gpos = layout([{ tag: 'mark', lookups: [0] }, { tag: 'mkmk', lookups: [1] }, { tag: 'kern', lookups: latinKern ? [2, 3] : [2] }], [attach(signsOf, bases, 2), attach(signsOf, M.map(m => ({ id: id.get(m), at: m.up ? [spot(m, true), null] : [null, spot(m, false)] })), 2, 6), kern(left, right, [[], [0, U(-62), U(-20)], [0, U(-14), 0]], true), ...(latinKern ? [latinKern] : [])], { DFLT: ['mark', 'mkmk', 'kern'], arab: ['mark', 'mkmk', 'kern'], ...(latinKern ? { latn: ['kern'] } : {}) });
  return { glyphs, font: { ...FONT, map, gsub, gpos } };
}

const axis = { tag: 'WEAV', name: 'Weave' };
const sets = { arabic, latin: threads => latin(threads, { draw, open, TAGS, FONT, U, kern, layout }) };
/** Both scripts in one file. The Latin letters come after the Arabic ones; what both have (figures, points) is there once. */
sets.both = () => {
  let spacing; const { glyphs, font } = arabic(false), more = latin(false, { draw, open, TAGS, FONT, U, layout, kern: (...a) => { spacing = a; return kern(...a); } }), all = [...glyphs], to = more.glyphs.map((g, i) => i ? font.map.get(g.code) ?? all.push(g) - 1 : 0), moved = m => new Map([...m].map(([i, group]) => [to[i], group]));
  return { glyphs: all, font: { ...font, map: new Map([...[...more.font.map].map(([c, i]) => [c, to[i]]), ...font.map]), gpos: arabic(false, kern(moved(spacing[0]), moved(spacing[1]), spacing[2])).font.gpos } };
};
export function make(name, threads, more = {}) { const { glyphs, font } = sets[name](threads); return sfnt(glyphs, { ...font, family: threads ? 'Kalash Nawl Threads' : 'Kalash Nawl', ...(threads ? { axis } : {}), ...more }); }

/* For the site there are three fonts for each script: 500 and 700 are plain, "open" is the one in threads. Browsers keep these files for a year, so a font that changes needs a new name. The width of the pen is fixed when pen.mjs loads, so each weight has a run of its own. */
const [, self, kind, folder, weight] = process.argv;
if (self === import.meta.filename) {
  const install = kind === 'ttf', out = install ? folder : `${root}/public/fonts`; fs.mkdirSync(out, { recursive: true });
  const save = (file, b) => { fs.writeFileSync(`${out}/${file}`, b); console.log(file, b.length, 'bytes'); };
  if (!weight) { for (const [w, stroke] of [['500', 78], ['700', 110]]) execFileSync(process.execPath, [self, kind ?? 'woff2', folder ?? '-', w], { env: { ...process.env, STROKE: stroke }, stdio: 'inherit' }); }
  else {
    FONT.weight = Number(weight); const bold = weight === '700';
    if (!install) for (const name of ['arabic', 'latin']) { save(`nawl-${name}-${weight}.woff2`, woff2(make(name, false))); if (bold) save(`nawl-${name}-open.woff2`, woff2(make(name, true))); }
    else { save(`KalashNawl-${bold ? 'Bold' : 'Regular'}.ttf`, ttf(make('both', false))); if (bold) for (const [name, own] of [['arabic', ''], ['latin', ' Latin']]) save(`KalashNawlThreads${own.trim()}-Regular.ttf`, ttf(make(name, true, { weight: 400, family: `Kalash Nawl Threads${own}` }))); }
  }
}
