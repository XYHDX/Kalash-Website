import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
import { renderSite, rich, when, sortEvents } from '../src/render.js'; import { SCHEMA, LINES, ID, address, validate } from '../src/schema.js'; import { MAP } from '../src/map.js'; import { stamp } from '../tools/stamp.mjs'; import { arabic } from '../tools/font/build.mjs'; import { latin } from '../tools/font/latin.mjs';
const root = new URL('..', import.meta.url).pathname;
const content = () => Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(`${root}content/${n}.json`, 'utf8'))]));
const site = renderSite(content(), { siteUrl: 'https://example.com', index: true, today: '2026-12-23' });

test('the stored content is valid', () => assert.deepEqual(Object.entries(content()).flatMap(([n, d]) => validate(n, d)), []));
test('every internal link, picture and script exists', () => {
  const missing = new Set();
  for (const [f, html] of Object.entries(site)) if (f.endsWith('.html')) for (const [, all] of html.matchAll(/(?:href|src|srcset|data-wide|data-small)="(\/[^"#]*)/g)) for (const one of all.split(/,\s+/)) {
    const p = one.split(/[ ?]/)[0].slice(1); if (!(p.endsWith('/') || p === '' ? site[p + 'index.html'] : site[p] || fs.existsSync(root + 'public/' + p))) missing.add(`${f} → /${p}`);
  }
  assert.deepEqual([...missing], []);
});
test('both languages have the same pages, each with one h1, a title and both alternates', () => {
  const pages = Object.keys(site).filter(f => f.endsWith('index.html')), ar = pages.filter(f => !f.startsWith('en/'));
  assert.deepEqual(ar.map(f => 'en/' + f).sort(), pages.filter(f => f.startsWith('en/')).sort());
  for (const f of pages) { assert.equal(site[f].match(/<h1[ >]/g)?.length, 1, f); assert.equal(site[f].match(/rel="alternate"/g).length, 3, f); assert.ok(!/<title>(undefined)?\s*[|<]/.test(site[f]), f); assert.ok(!site[f].includes('undefined'), f); }
  const titles = ar.map(f => /<title>(.*?)<\/title>/.exec(site[f])[1]); assert.equal(new Set(titles).size, titles.length, titles.filter((x, i) => titles.indexOf(x) !== i).join());
});
test('structured data parses and only dated events are described as events', () => {
  for (const [f, h] of Object.entries(site)) for (const m of h.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  assert.match(site['events/nastex-2026/index.html'], /"@type":"Event"/); assert.doesNotMatch(site['events/index-saudi/index.html'], /"@type":"Event"/);
});
test('drafts are never published', () => { for (const [f, h] of Object.entries(site)) assert.ok(!h.includes('sample-contract') && !h.includes('sample-travel'), f); });
test('a build without INDEX hides itself from search engines', () => { const s = renderSite(content(), { siteUrl: 'https://example.com' }); assert.match(s['index.html'], /noindex/); assert.match(s['robots.txt'], /Disallow: \/\n/); assert.doesNotMatch(site['index.html'], /noindex/); assert.match(site['404.html'], /noindex/); });
test('text typed in the dashboard cannot become markup', () => {
  const c = content(), x = '"><img src=x onerror=alert(1)></script><script>alert(2)</script>'; Object.assign(c.events[0], { name: { ar: x, en: x }, summary: { ar: x, en: x }, body: { ar: x, en: x } });
  for (const [f, h] of Object.entries(renderSite(c, { siteUrl: 'https://example.com' }))) if (f.endsWith('.html')) { assert.ok(!h.includes('<img src=x')); assert.ok(!h.includes('<script>alert')); }
  assert.equal(rich('<p onclick="x">a<script>b</script><a href="javascript:1">c</a><b>d'), '<p>ac<b>d</b></p>');
  assert.equal(rich('one\n\ntwo & <3'), '<p>one</p><p>two &amp; &lt;3</p>');
});
test('dates and event order', () => {
  assert.equal(when({ start: '2027-03-30', end: '2027-04-02' }, 'en'), '30 March – 2 April 2027'); assert.equal(when({ start: '2027-03-01' }, 'en'), '1 March 2027');
  assert.deepEqual(sortEvents([{ id: 'none' }, { id: 'old', start: '2025-01-01' }, { id: 'past', start: '2026-01-01' }, { id: 'later', start: '2028-01-01' }, { id: 'now', start: '2026-12-20', end: '2026-12-24' }], '2026-12-23').map(e => e.id), ['now', 'later', 'past', 'old', 'none']);
});
test('validation refuses bad rows', () => { const e = content().events[0]; for (const bad of [{ id: '../x' }, { end: '2020-01-01' }, { type: 'constructor' }, { image: '../../a' }, { name: { ar: 'x', en: '' } }]) assert.ok(validate('events', [{ ...e, ...bad }]).length, JSON.stringify(bad)); });

test('the opening video, the live threads and the needle can be switched off in the settings', () => {
  const read = n => JSON.parse(fs.readFileSync(`content/${n}.json`, 'utf8')), content = Object.fromEntries(['events', 'products', 'lines', 'brands', 'projects', 'pages', 'posts', 'desks', 'faqs', 'texts', 'settings'].map(n => [n, read(n)]));
  const on = renderSite(content)['index.html']; assert.match(on, /<video muted loop playsinline preload="none"/); assert.match(on, /data-look=/); assert.doesNotMatch(on, / style="/);
  for (const f of on.match(/\/video\/[a-z0-9-]+\.mp4/g)) assert.ok(fs.existsSync('public' + f), f);
  assert.match(on, /<html[^>]* data-loom>/); assert.match(on, /<link rel="modulepreload" href="\/loom\.js"/);
  const off = renderSite({ ...content, settings: { ...content.settings, showVideo: false, showCursor: false, showLoom: false } })['index.html']; assert.doesNotMatch(off, /<video|data-look|loom/); assert.match(off, /class="slide on"/);
  const { showLoom, ...older } = content.settings; assert.match(renderSite({ ...content, settings: older })['index.html'], / data-loom>/, 'content saved before this setting existed keeps the threads');
});

test('every page hangs its own cloth, and the security policy holds: no inline styles, no scripts from elsewhere', () => {
  assert.match(site['events/nastex-2026/index.html'], /data-cloth="nastex-2026"/); assert.match(site['en/fabrics/index.html'], /class="cloth photo"[^>]*data-weave="fabrics"/);
  for (const [f, h] of Object.entries(site)) if (f.endsWith('.html')) { assert.doesNotMatch(h, / style="/, f); assert.doesNotMatch(h, /<script(?! src="\/| type="application\/ld\+json")/, f); }
  const css = fs.readFileSync(root + 'public/style.css', 'utf8'); for (const [, f] of css.matchAll(/url\((\/[^)]+)\)/g)) assert.ok(fs.existsSync(root + 'public' + f), f);
});

test('questions, music and the loading screen are on the page and can be switched off', () => {
  const c = content(), page = renderSite(c)['index.html'];
  for (const q of c.faqs) assert.ok(page.includes(q.question.ar), q.id);
  assert.match(page, /id="load"/); assert.match(page, /id="tune"/); assert.ok(fs.existsSync(root + 'public/audio/calm.m4a'));
  assert.match(page, /id="load"[^]*?<\/div><script src="\/knit\.js"><\/script>/, 'the loading screen is knitted before anything else runs'); assert.doesNotMatch(site['products/index.html'], /knit\.js|id="load"/, 'inner pages open without it');
  const off = renderSite({ ...c, faqs: undefined, settings: { ...c.settings, showMusic: false, showKnit: false } })['index.html']; assert.doesNotMatch(off, /id="(load|tune|faq|ask)"|knit\.js/);
});

test('the catalogue holds every product, and extra pages, brands and projects follow the dashboard', () => {
  const c = content(), all = renderSite(c)['products/index.html']; for (const p of c.products.filter(p => p.published)) assert.ok(all.includes(`/products/${p.id}/`), p.id); for (const l of c.lines) assert.ok(all.includes(`data-type="${l.id}"`), l.id);
  assert.ok(renderSite(c)['our-partners/index.html']); assert.equal(renderSite(c)['projects/index.html'], undefined, 'the sample projects stay hidden');
  c.projects[0].published = true; assert.match(renderSite(c)['projects/index.html'], /gallery/); assert.match(renderSite(c)['index.html'], /href="\/projects\/"/);
});

test('every brand stands on the home page and leads to its website or to the page of its line', () => {
  const c = content(), shown = c.brands.filter(b => b.published), part = page => page.match(/<ul class="brands[^]*?<\/ul>/)?.[0] ?? '', count = html => (html.match(/<li>/g) ?? []).length; assert.ok(shown.length > 1);
  for (const [l, way] of [['ar', ''], ['en', 'en/']]) {
    const home = part(site[`${way}index.html`]); assert.equal(count(home), shown.length);
    for (const b of shown) assert.ok(home.includes(`<b>${b.name[l]}</b>`) && home.includes(b.url ? `href="${b.url}"` : `href="/${way}${b.line}/"`), b.id);
    for (const line of LINES) assert.equal(count(part(site[`${way}${line}/index.html`])), shown.filter(b => b.url && b.line === line).length, `${line}: only brands with a website of their own`);
  }
  const some = n => part(renderSite({ ...c, brands: Array.from({ length: n }, (_, i) => ({ ...c.brands[0], id: `b${i}`, line: '', url: '' })) })['index.html']);
  assert.equal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => /class="brands by(\d)"/.exec(some(n))[1]).join(), '1,2,3,4,5,3,4,4,3,5,4,4', 'full rows for any number'); assert.doesNotMatch(some(3), /href=|class="lnk"/, 'a brand without a line or a website is no link');
});

test('the dashboard makes the address of a new page from its English name', () => {
  assert.equal(address('events', { name: { en: 'Hometex Istanbul' }, start: '2027-05-18' }), 'hometex-istanbul-2027'); assert.equal(address('events', { name: { en: 'NASTEX 2027!' }, start: '2027-01-02' }), 'nastex-2027'); assert.equal(address('events', { name: { en: 'Şölen & Çağrı' }, start: '' }, ['solen-cagri', 'solen-cagri-2']), 'solen-cagri-3');
  assert.equal(address('pages', { title: { en: 'Events' } }), 'events-2', 'the site has a page of that name');
  for (const [n, s] of Object.entries(SCHEMA)) if (s.add) for (const en of [undefined, '', 'معرض', '-- 100 % --', 'word '.repeat(40), 'x'.repeat(90)]) assert.match(address(n, { [s.title]: { en } }), ID, n);
});

test('the scripts of the site can be read', () => { for (const f of ['first.js', 'knit.js', 'app.js']) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(`${root}public/${f}`, 'utf8')), f); });

test('the exhibition is ordinary content: every piece is a link with its name and code, and the Trade House page shows its rooms', () => {
  const c = content(), goods = c.products.filter(p => p.published && p.line === 'uzbak').slice(0, 12); assert.ok(goods.length > 5);
  for (const [l, way] of [['ar', ''], ['en', 'en/']]) {
    const hall = site[`${way}index.html`].match(/<ul class="stands">[^]*?<\/ul>/)[0]; assert.equal(hall.match(/<li class="stand">/g).length, goods.length);
    for (const p of goods) assert.ok(hall.includes(`href="/${way}products/${p.id}/"`) && hall.includes(`<b>${p.name[l]}</b><small>${p.code}`), p.id);
    assert.match(site[`${way}uzbak/index.html`], /<li class="stand wide"><picture/);
  }
});

test('the walk through the Trade House stops before every picture, and on every screen the whole picture is in view', async () => {
  const { Tour } = await import('../public/hall.js');
  for (const [W, H, low, n, named] of [[1440, 820, 820, 10, true], [2560, 1100, 1100, 12, true], [844, 390, 390, 7, true], [390, 664, 754, 7, true], [320, 480, 568, 7, true], [1440, 820, 820, 6, false], [390, 664, 754, 6, false]]) {
    const stops = Array.from({ length: n }, (_, i) => ({ i, side: i % 2 ? 1 : -1, wide: [1.5, .66, 1, 1.78][i % 4], tail: .26, tag: named })), tour = Object.assign(Object.create(Tour.prototype), { W, H, low, tall: W / H < 1.05, stops, end: { tail: 0 }, all: 3.5 + .48 * n - low / H }); tour.place();
    stops.forEach((x, i) => {
      const a = tour.first + i * tour.step, at = tour.stand(i + 1), c = Math.cos(at.turn), s = Math.sin(at.turn), say = `${W}x${H}, picture ${i + 1}`;
      assert.ok(Math.abs(tour.where(a) - i - 1) < 1e-9, say); assert.ok(a > 1.07 && a < tour.all - 1.3, `${say}: after the curtain and before the showroom`);
      for (const u of [-.5, .5]) for (const v of [-.5, .5]) {
        const dx = x.at[0] + u * x.size[0] * x.face[0] - at.x, dz = x.at[2] - u * x.size[0] * x.face[1] - at.z, z = dx * s + dz * c, px = W / 2 + (dx * c - dz * s) * tour.F / z * H / 2, py = (1 - (x.home + v * x.size[1] - tour.up) * tour.F / z) * H / 2;
        assert.ok(z > 1 && px > 0 && px < W && py > 0 && py < H, `${say}: ${Math.round(px)}, ${Math.round(py)}`);
      }
    });
  }
});

test('every picture is offered in AVIF first, in small sizes for small places, and a photograph brings its colours along', () => {
  const html = Object.entries(site).filter(([f]) => f.endsWith('.html')).map(([, h]) => h).join(''), all = [...html.matchAll(/<picture([^>]*)>([^]*?)<\/picture>/g)]; assert.ok(all.length > 500);
  for (const [, own, inner] of all) { assert.match(inner, /^<source type="image\/avif" srcset="\/img\/[a-z0-9-]+\/[a-z0-9-]+-240\.avif 240w, [^"]+" sizes="[^"]+"><img [^>]*src="[^"]+\.webp" srcset="[^"]+480w[^"]*" sizes="[^"]+" alt="/); assert.match(own, /class="bare"|data-dye="[0-9a-f]{15}"/); }
  assert.doesNotMatch(html.replace(/<picture[^]*?<\/picture>/g, ''), /<img/, 'no picture without its small sizes');
  const heavy = fs.globSync('*/*-480.avif', { cwd: root + 'public/img' }).filter(f => fs.statSync(`${root}public/img/${f}`).size > 60e3); assert.deepEqual(heavy, [], 'a picture for a phone stays below 60 KB');
  const c = content(); c.lines[1].image = 'uploads/old-1a2b3c4d'; c.lines[1].slides = ['uploads/new-1a2b3c4d-av']; const page = renderSite(c)[`${c.lines[1].id}/index.html`]; assert.match(page, /<picture><img src="\/img\/uploads\/old-1a2b3c4d-1000\.webp"/, 'an upload from before AVIF has only WebP'); assert.doesNotMatch(page, /old-1a2b3c4d-\d+\.avif/);
});

test('scripts and the style sheet carry a word that changes with them, so browsers may keep them for a year', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalash-stamp-')); try { fs.writeFileSync(dir + '/a.js', '1'); fs.writeFileSync(dir + '/b.css', '1'); fs.writeFileSync(dir + '/c.woff2', '1'); const one = stamp(dir); assert.match(one, /^[0-9a-f]{10}$/); fs.writeFileSync(dir + '/c.woff2', '2'); assert.equal(stamp(dir), one); fs.writeFileSync(dir + '/b.css', '2'); assert.notEqual(stamp(dir), one); } finally { fs.rmSync(dir, { recursive: true }); }
  for (const [f, h] of Object.entries(renderSite(content(), { version: 'abc123' }))) if (f.endsWith('.html')) for (const [, to] of h.matchAll(/(?:href|src)="(\/[^"]+\.(?:js|css)[^"]*)"/g)) assert.match(to, /\?v=abc123$/, `${f}: ${to}`);
  const app = fs.readFileSync(root + 'public/app.js', 'utf8'); for (const [all, to] of app.matchAll(/import\((.)\/[a-z]+\.js/g)) assert.equal(to, '`', `${all}: what app.js fetches carries the word too`); assert.doesNotMatch(app, /import\('\//);
});

test('the font of the site has every letter it needs, for the web and to install', () => {
  const ar = arabic(false).font.map, en = latin(false, { draw: g => ({ ...g, contours: [], moves: [], threads: [] }), open: null, TAGS: [], FONT: {}, U: x => x, kern: () => {}, layout: () => {} }).font.map, lacks = (m, s) => [...s].filter(c => !m.has(c.codePointAt(0))).join('');
  assert.equal(lacks(ar, 'ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىيپچڤگ٠١٢٣٤٥٦٧٨٩0123456789،؛؟.:!-–()«»%+/ '), ''); assert.equal(lacks(en, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789éüöçşğı.,:;!?&@–-()+/%’“”© '.replace('©', '')), '');
  for (const f of ['arabic-500', 'arabic-700', 'arabic-open', 'latin-500', 'latin-700', 'latin-open']) assert.equal(fs.readFileSync(`${root}public/fonts/nawl-${f}.woff2`).toString('latin1', 0, 4), 'wOF2', f);
  for (const f of ['KalashNawl-Regular', 'KalashNawl-Bold', 'KalashNawlThreads-Regular', 'KalashNawlThreadsLatin-Regular']) assert.equal(fs.readFileSync(`${root}font/${f}.ttf`).readUInt32BE(0), 0x00010000, f);
});

test('products can be searched by name in both languages, by code and by material', () => {
  const c = content(), of = page => [...page.matchAll(/data-find="([^"]*)"/g)].map(m => m[1].toLowerCase()), cards = of(site['products/index.html']); assert.match(site['products/index.html'], /id="find"/); assert.equal(cards.length, c.products.filter(p => p.published).length);
  for (const p of c.products.filter(p => p.published)) assert.ok(cards.some(x => x.includes(p.name.en.toLowerCase().replaceAll('&', '&amp;')) && x.includes(p.name.ar.toLowerCase()) && (!p.code || x.includes(p.code.toLowerCase()))), p.id);
  for (const [l, page] of [['ar', site['products/index.html']], ['en', site['en/products/index.html']]]) for (const word of c.texts.find(t => t.id === 'find.words').value[l].split('\n')) assert.ok(of(page).some(x => x.includes(word.trim().toLowerCase())), word);
});

test('the map lights up every country that has an office', () => {
  const places = content().texts.find(t => t.id === 'map.places').value; for (const l of ['ar', 'en']) { const names = places[l].split('\n'); for (const n of names) assert.ok(MAP.some(m => m[0].includes(n.trim())), n); const page = site[l === 'ar' ? 'contact-us/index.html' : 'en/contact-us/index.html']; for (const i of names.keys()) assert.match(page, new RegExp(`<path class="p${i + 1}"`)); }
});

test('pictures under an open licence name their author', () => {
  const some = content().products.filter(p => p.published && p.credit); assert.ok(some.length); for (const p of some) { const page = site[`en/products/${p.id}/index.html`]; assert.ok(page.includes(p.credit.replaceAll('&', '&amp;')), p.id); if (p.creditUrl) assert.ok(page.includes(`href="${p.creditUrl.replaceAll('&', '&amp;')}"`), p.id); }
});

test('content published before these sections existed still gives whole pages', () => {
  const c = content(), later = /^(legacy|channels|map|samples|find|fabrics|search)\.|^(story\.craft|contact\.hello|product\.credit|blog\.text|blog\.other)$/; c.texts = c.texts.filter(t => !later.test(t.id)); for (const k of ['company', 'showKnit']) delete c.settings[k]; for (const p of c.products) { delete p.credit; delete p.creditUrl; } for (const p of c.posts) { delete p.tags; delete p.minutes; } for (const e of c.events) for (const k of ['fair', 'logo', 'dark']) delete e[k];
  for (const [f, h] of Object.entries(renderSite(c, { siteUrl: 'https://example.com' }))) if (f.endsWith('.html')) { const main = /<main[^]*<\/main>/.exec(h)[0]; assert.ok(!h.includes('undefined'), f); assert.doesNotMatch(main, /class="(band where|direct|since|invite)|<h2><\/h2>/, f); if (!f.includes('search/')) assert.doesNotMatch(main, /class="find"/, f); }
});

test('the server accepts the address of every text', () => { for (const t of content().texts) assert.match(t.id, /^[a-z0-9.]+$/); });
