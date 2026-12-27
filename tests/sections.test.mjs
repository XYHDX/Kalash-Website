// What the dashboard does under "Sections": show, hide, move and write every part of every page. And the search, which lists everything there is.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { renderSite, sortEvents } from '../src/render.js'; import { PAGES, SCHEMA, arrange, fill, sections, textName, validate } from '../src/schema.js';
const root = new URL('..', import.meta.url).pathname, content = () => Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(`${root}content/${n}.json`, 'utf8'))])), today = '2026-12-23';
/** The site after a change; mark: as the dashboard draws it. */
const site = (change = () => {}, mark = false) => { const c = content(); change(c); return renderSite(c, { mark, today }); }, file = path => path.replace(/^\//, '') + (path.endsWith('/') ? 'index.html' : ''), html = s => Object.entries(s).filter(([f]) => f.endsWith('.html'));
const parts = PAGES.flatMap(page => page.parts.map(x => ({ ...x, page, key: `${page.id}.${x.id}` }))), marks = h => [...h.matchAll(/data-sec="([^"]+)"/g)].map(m => m[1]);
// These have no place of their own in a page: an extra page in the menu, the size of the letters, what only moves, the first message.
const NOWHERE = new Set(['menu.extra', 'every.size', 'every.knit', 'every.loom', 'every.needle', 'every.whatsapp']), FREE = SCHEMA.texts.fields[0].free;
const placeOf = (x, c) => x.at ? `/${x.at === 'posts' ? 'blog' : x.at}/${(x.at === 'events' ? sortEvents(c.events, today) : c[x.at]).find(r => r.published !== false).id}/` : x.path ?? x.page.path;
const empty = (c, ...ids) => { for (const t of c.texts) if (ids.includes(t.id)) t.value = { ar: '', en: '' }; };

/** Links to pages, or to places in a page, that are not there. */
const dead = s => { const out = new Set(); for (const [f, h] of html(s)) for (const [, to] of h.matchAll(/href="([/#][^"]*)"/g)) { const [, path, , id] = /^([^?#]*)(\?[^#]*)?(?:#(.*))?$/.exec(to), there = path === '' ? h : s[file(path)]; if (/\.\w+$/.test(path) && path !== '/404.html') continue; if (!there || id && !there.includes(`id="${id}"`)) out.add(`${f} → ${to}`); } return [...out]; };
const whole = (s, say) => { assert.deepEqual(dead(s), [], say); for (const [f, h] of html(s)) { assert.ok(!h.includes('undefined'), `${say}: ${f}`); assert.equal(h.match(/<h1[ >]/g)?.length, 1, `${say}: ${f}`); } };

test('every section stands once in the page the dashboard shows for it, and visitors see no trace of the dashboard', () => {
  const open = c => { c.projects[0].published = true; }, c = content(); open(c); const marked = site(open, true), plain = site(open), known = new Set([...parts.map(x => x.key), 'menu']);
  for (const x of parts) if (!NOWHERE.has(x.key)) assert.equal(marks(marked[file(placeOf(x, c))] ?? '').filter(k => k === x.key).length, 1, x.key);
  for (const [f, h] of html(marked)) { for (const k of marks(h)) assert.ok(known.has(k), k); assert.equal(h.replace(/ data-sec="[^"]*"/g, ''), plain[f], f); assert.doesNotMatch(plain[f], /data-sec/); }
});

test('every text has its place in a section, and a name of its own there in both languages', () => {
  const all = content().texts.map(t => t.id), used = new Set(parts.flatMap(x => x.texts ?? [])); assert.deepEqual(all.filter(id => !used.has(id)), []); assert.deepEqual([...used].filter(id => !all.includes(id)), []);
  for (const x of parts) for (const l of ['ar', 'en']) { const names = (x.texts ?? []).map(id => textName(id)[l]); assert.ok(names.every(n => n && !/^[a-z0-9]+\.[a-z0-9]+$/.test(n)), `${x.key}: ${names}`); if (!x.texts?.some(id => id.startsWith('word.'))) assert.equal(new Set(names).size, names.length, `${x.key}: ${names}`); }
  const fields = new Set(SCHEMA.settings.fields.map(f => f.key)); for (const x of parts) for (const k of [x.show, ...(x.fields ?? [])]) if (k) assert.ok(fields.has(k), k); for (const p of PAGES) for (const k of [p.show, p.order]) if (k) assert.ok(fields.has(k), k);
});

test('every switch hides exactly its section, and no link is left that leads nowhere', () => {
  const c = content(), before = site(() => {}, true);
  for (const x of parts.filter(x => x.show)) {
    const s = site(c => { c.settings[x.show] = false; }, true); whole(s, x.show); if (NOWHERE.has(x.key)) continue; const f = file(placeOf(x, c)); assert.ok(marks(before[f]).includes(x.key), x.key);
    assert.deepEqual(marks(s[f]), marks(before[f]).filter(k => k !== x.key), x.show); assert.equal(site(c => { c.settings[x.show] = undefined; }, true)[f], before[f], `${x.show}: a switch nobody has touched is on`);
  }
  const off = site(c => { for (const k of ['showKnit', 'showLoom', 'showCursor', 'showSearch', 'showBlog']) c.settings[k] = false; }); whole(off, 'five switches'); assert.doesNotMatch(off['index.html'], /id="load"|data-loom|data-look|id="seek"|id="asked"|\/blog\//);
  assert.ok(!Object.keys(off).some(f => /(^|\/)(blog|search)\//.test(f)));
  whole(site(c => { for (const f of SCHEMA.settings.fields) if (f.type === 'bool') c.settings[f.key] = false; }), 'everything off');
});

test('sections stand in the order somebody chose, and one that came later finds its usual place', () => {
  assert.deepEqual(arrange(['a', 'b', 'c', 'd'], ['d', 'b']), ['a', 'd', 'b', 'c'], 'the first one at the top, the others behind the one they usually follow'); assert.deepEqual(arrange(['a', 'b', 'c'], ['c', 'x', 'c', 'a']), ['c', 'a', 'b']); assert.deepEqual(arrange(['a', 'b'], undefined), ['a', 'b']);
  for (const p of PAGES.filter(p => p.order)) {
    const usual = p.parts.filter(x => !x.fixed && !x.at).map(x => x.id), other = [...usual].reverse(), change = c => { c.settings[p.order] = other; }, c = content(); change(c); assert.deepEqual(validate('settings', c.settings), []); assert.deepEqual(sections(c.settings, p.id), other);
    const seen = marks(site(change, true)[file(p.path)]).filter(k => k.startsWith(p.id + '.')).map(k => k.slice(p.id.length + 1)).filter(k => usual.includes(k)); assert.deepEqual(seen, other, p.id);
  }
  assert.ok(validate('settings', { ...content().settings, homeOrder: ['../x'] }).length);
});

test('a text that is left empty leaves nothing behind, and one that names something cannot be left empty', () => {
  const c = content(), hollow = /<(p|h1|h2|h3|b|small|figcaption|li(?! class="mid")|dt|dd|blockquote|button|summary|label)(?: [^>]*)?>\s*<\/\1>|<a class="(?:btn|lnk)"[^>]*>(?:<svg[^]*?<\/svg>)?<\/a>/, look = (s, say) => { whole(s, say); for (const [f, h] of html(s)) { const m = hollow.exec(h); assert.ok(!m, `${say}: ${f}: ${m?.[0]}`); } };
  for (const id of FREE) { assert.ok(c.texts.some(t => t.id === id), id); look(site(c => empty(c, id)), id); } look(site(c => empty(c, ...FREE)), 'all of them');
  empty(c, ...FREE); assert.deepEqual(validate('texts', c.texts), []); for (const t of c.texts.filter(t => !FREE.has(t.id))) assert.equal(validate('texts', [{ ...t, value: { ar: 'ن', en: ' ' } }]).length, 1, t.id);
});

test('the letters can be smaller or larger on the whole site', () => {
  const css = fs.readFileSync(root + 'public/style.css', 'utf8'); for (const z of ['s', 'l']) { const s = site(c => { c.settings.textSize = z; }); for (const [f, h] of html(s)) assert.match(h, new RegExp(`<html [^>]*data-size="${z}"`), f); assert.ok(css.includes(`html[data-size=${z}]`)); }
  assert.doesNotMatch(site(c => { c.settings.textSize = 'm'; })['index.html'], /data-size/); assert.ok(validate('settings', { ...content().settings, textSize: 'xxl' }).length);
});

test('what a newer version of the site brings along joins what was saved earlier, and what somebody emptied stays empty', () => {
  const own = { events: [{ id: 'a', city: 'x', logo: 'events/a' }, { id: 'b' }], texts: [{ id: 'one', value: 1 }, { id: 'two', value: 2 }], settings: { siteName: 'old', textSize: 'm' } };
  assert.deepEqual(fill('events', [{ id: 'a', city: 'y' }, { id: 'c' }], own.events), [{ id: 'a', city: 'y', logo: 'events/a' }, { id: 'c' }], 'a row that was deleted does not come back'); assert.deepEqual(fill('events', [{ id: 'a', city: '', logo: '' }], own.events), [{ id: 'a', city: '', logo: '' }]);
  assert.deepEqual(fill('texts', [{ id: 'two', value: 9 }], own.texts), [{ id: 'two', value: 9 }, { id: 'one', value: 1 }]); assert.deepEqual(fill('settings', { siteName: 'new' }, own.settings), { siteName: 'new', textSize: 'm' }); for (const none of [undefined, null]) assert.equal(fill('events', none, own.events), own.events);
  const lines = ['a', 'b', 'c'].map(id => ({ id, published: true })), ids = rows => rows.map(r => r.id).join(''); assert.equal(ids(fill('lines', [{ id: 'b' }, { id: 'a' }, { id: 'c' }], lines)), 'abc', 'saved before lines could be moved'); assert.equal(ids(fill('lines', [lines[1], { ...lines[0], published: false }, lines[2]], lines)), 'bac', 'the order somebody chose');
});

test('every fair shows its logo wherever it is named, and without one its name is woven into a label', () => {
  const c = content(), fairs = c.events.filter(e => e.published), with_ = fairs.filter(e => e.logo), s = site(); assert.equal(with_.length, fairs.filter(e => e.type === 'exhibition').length, 'all fairs have one');
  for (const e of with_) { for (const w of [240, 480, 1000]) assert.ok(fs.existsSync(`${root}public/img/${e.logo}-${w}.avif`), e.logo); for (const f of ['index.html', 'events/index.html', 'search/index.html', `events/${e.id}/index.html`, `en/events/${e.id}/index.html`]) assert.match(s[f], new RegExp(`<span class="fair[^"]*" aria-hidden="true"><span><picture class="bare">[^>]*/img/${e.logo}-`), `${f}: ${e.id}`); }
  const bare = site(c => { for (const e of c.events) e.logo = ''; }); for (const e of with_) assert.match(bare[`events/${e.id}/index.html`], /<span class="fair worded" aria-hidden="true"><span><b lang="en" dir="ltr">[^<]+<\/b>/, e.id);
  assert.match(site(c => { c.events.find(e => e.id === fairs[0].id).type = 'meeting'; c.events.find(e => e.id === fairs[0].id).logo = ''; })[`events/${fairs[0].id}/index.html`], /<span class="fair own" aria-hidden="true"><span><svg class="mark"/);
});

test('the Trade House leads to its own website in the language of the page, and without an address nothing promises one', () => {
  const to = content().settings.houseSite, ways = (h, url) => h.split(`href="${url}"`).length - 1, s = site();
  for (const [l, dir] of [['ar', ''], ['en', 'en/']]) { assert.match(to[l], /^https:\/\/syrianuzbekhouse\.vercel\.app\//); for (const p of ['', 'uzbak/']) assert.equal(ways(s[`${dir}${p}index.html`], to[l]), 3, `${dir}${p}: in the menu, at the end of the exhibition and in the line below it`); assert.equal(ways(s[`${dir}blog/index.html`], to[l]), 1, 'in the menu of every page'); }
  assert.equal(ways(site(c => { c.settings.houseSite.en = ''; })['en/index.html'], to.ar), 3, 'one address serves both languages');
  for (const [say, change] of [['no address', c => { c.settings.houseSite = { ar: '', en: '' }; }], ['no Trade House', c => { c.lines.find(x => x.id === 'uzbak').published = false; }]]) { const none = site(change); whole(none, say); for (const [f, h] of html(none)) assert.ok(!h.includes('syrianuzbekhouse') && !h.includes('class="site"'), `${say}: ${f}`); }
  for (const bad of ['http://a.example/', 'javascript:alert(1)', 'a.example', 'https://a.example/"onclick']) assert.ok(validate('settings', { ...content().settings, houseSite: { ar: bad, en: '' } }).length, bad);
});

test('every desk greets in its own words, a product leads to the desk of its line, and without desks the form writes to the company', () => {
  const c = content(), s = site(), hello = c.texts.find(t => t.id === 'contact.hello').value, own = c.desks.find(d => d.line === 'uzbak');
  for (const [l, dir] of [['ar', ''], ['en', 'en/']]) {
    assert.doesNotMatch(own.hello[l], /textile|fabric|yarn|نسيج|منسوجات|أقمشة|خيوط/i, 'the Trade House sells appliances');
    for (const d of c.desks.filter(d => d.published)) assert.ok(s[`${dir}contact-us/index.html`].includes(`https://wa.me/${d.whatsapp}?text=${encodeURIComponent(d.hello?.[l] || hello[l])}"`), `${dir}${d.id}`);
    for (const p of c.products.filter(p => p.published)) assert.ok(s[`${dir}products/${p.id}/index.html`].includes(`class="btn" href="https://wa.me/${(c.desks.find(d => d.published && d.line === p.line) ?? { whatsapp: c.settings.phone }).whatsapp}?text=`), `${dir}${p.id}`);
  }
  const alone = site(c => { for (const d of c.desks) d.published = false; }); whole(alone, 'no desks'); assert.match(alone['contact-us/index.html'], new RegExp(`<input type="hidden" name="desk" value="${c.settings.phone}">`)); assert.doesNotMatch(alone['contact-us/index.html'], /id="w-desk"/);
});

test('the lines stand in the order of the dashboard, and a hidden one takes its page and its products along', () => {
  const all = content().lines.map(x => x.id), heads = s => [...s['en/index.html'].matchAll(/<h3><a href="\/en\/([a-z]+)\/"/g)].map(m => m[1]); assert.deepEqual(heads(site(c => { c.lines.reverse(); })), [...all].reverse().filter(id => id !== 'uzbak'));
  for (const id of all) { const s = site(c => { c.lines.find(x => x.id === id).published = false; }); whole(s, id); for (const [f, h] of html(s)) assert.ok(!f.includes(id + '/') && !h.includes(`/${id}/`), `${id}: ${f}`); for (const p of content().products.filter(p => p.line === id)) assert.ok(!(`products/${p.id}/index.html` in s), p.id); }
  whole(site(c => { for (const x of c.lines) x.published = false; }), 'no line at all');
});

test('a picture that is left empty leaves no gap, and the kinds of events have names of their own', () => {
  const s = site(c => { for (const k of ['storyImage', 'storyImage2', 'shareImage']) c.settings[k] = ''; }); whole(s, 'no pictures'); assert.match(s['index.html'], /class="band story alone"/); assert.doesNotMatch(s['index.html'], /og:image/); for (const [f, h] of html(s)) assert.doesNotMatch(h, /\/img\/(?:-|undefined|null)/, f);
  const named = site(c => { c.texts.find(t => t.id === 'kind.exhibition').value = { ar: 'ملتقى', en: 'Showcase' }; }), page = named['en/events/index.html']; assert.match(page, /<small>Showcase<\/small>/); assert.doesNotMatch(page, /<small>Exhibition<\/small>/); assert.match(named['events/index.html'], /<small>ملتقى<\/small>/);
});

test('the search lists everything there is in both languages, and nothing that is hidden', () => {
  const c = content(), s = site(), of = l => s[`${l === 'en' ? 'en/' : ''}search/index.html`]; assert.match(of('ar'), /noindex/);
  for (const l of ['ar', 'en']) {
    const page = of(l), way = l === 'en' ? '/en' : '', rows = [...page.matchAll(/<li data-find="([^"]*)">([^]*?)<\/li>/g)].map(m => ({ find: m[1], body: m[2] })), shown = n => c[n].filter(x => x.published !== false);
    for (const [n, path] of [['events', '/events/'], ['products', '/products/'], ['posts', '/blog/'], ['lines', '/'], ['pages', '/']]) for (const x of c[n]) {
      const row = rows.find(r => r.body.includes(`href="${way}${path}${x.id}/"`)); assert.equal(!!row, x.published !== false, `${n}/${x.id}`);
      if (row && n !== 'pages') for (const k of ['ar', 'en']) assert.ok(row.find.includes((x.name ?? x.title)[k].replaceAll('&', '&amp;').replaceAll("'", '&#39;')), `${n}/${x.id}: found by its name in both languages`);
    }
    for (const n of ['desks', 'brands']) for (const x of shown(n)) assert.ok(rows.some(r => r.body.includes(`<b>${x.name[l].replaceAll('&', '&amp;')}</b>`)), x.id); for (const q of shown('faqs')) assert.ok(rows.some(r => r.body.includes(q.question[l].replaceAll('&', '&amp;'))), q.id);
    // every page has the field at hand, and without scripts the magnifier in the bar is a link to the list
    for (const [f, h] of html(s).filter(([f]) => f.startsWith('en/') === (l === 'en') && f !== '404.html')) { assert.match(h, new RegExp(`<a id="seek" href="${way}/search/"`), f); assert.equal(h.match(/<form class="find" id="search" role="search" action="[^"]*"><div><input id="q" type="search"/g)?.length, 1, f); }
    // the words that are offered find something, and words that mean the same find the same
    const plain = x => x.toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'), text = id => c.texts.find(t => t.id === id).value; for (const w of text('search.words')[l].split('\n')) assert.ok(rows.some(r => plain(r.find).includes(plain(w.trim()))), w);
    assert.ok(text('search.same')[l].split('\n').length > 3); for (const line of text('search.same')[l].split('\n')) { const same = line.split(/[,،]/).map(w => w.trim()).filter(Boolean), hits = rows.filter(r => same.some(w => ` ${r.find} `.includes(` ${w} `))); for (const r of hits) for (const w of same) assert.ok(r.find.includes(w.replaceAll('&', '&amp;')), `${w}: ${r.find.slice(0, 60)}`); }
  }
});
