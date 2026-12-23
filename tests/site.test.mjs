import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { renderSite, rich, when, sortEvents } from '../src/render.js'; import { SCHEMA, validate } from '../src/schema.js';
const root = new URL('..', import.meta.url).pathname;
const content = () => Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(`${root}content/${n}.json`, 'utf8'))]));
const site = renderSite(content(), { siteUrl: 'https://example.com', index: true, today: '2026-12-23' });

test('the stored content is valid', () => assert.deepEqual(Object.entries(content()).flatMap(([n, d]) => validate(n, d)), []));
test('every internal link, picture and script exists', () => {
  const missing = new Set();
  for (const [f, html] of Object.entries(site)) if (f.endsWith('.html')) for (const m of html.matchAll(/(?:href|src)="(\/[^"#]*)|srcset="(\/\S+)/g)) {
    const p = (m[1] || m[2]).slice(1); if (!(p.endsWith('/') || p === '' ? site[p + 'index.html'] : site[p] || fs.existsSync(root + 'public/' + p))) missing.add(`${f} → /${p}`);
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

test('the opening video and the mouse ring can be switched off in the settings', () => {
  const read = n => JSON.parse(fs.readFileSync(`content/${n}.json`, 'utf8')), content = Object.fromEntries(['events', 'products', 'lines', 'brands', 'projects', 'pages', 'posts', 'desks', 'faqs', 'texts', 'settings'].map(n => [n, read(n)]));
  const on = renderSite(content)['index.html']; assert.match(on, /<video muted loop playsinline preload="none"/); assert.match(on, /data-look=/); assert.doesNotMatch(on, / style="/);
  for (const f of on.match(/\/video\/[a-z0-9-]+\.mp4/g)) assert.ok(fs.existsSync('public' + f), f);
  const off = renderSite({ ...content, settings: { ...content.settings, showVideo: false, showCursor: false } })['index.html']; assert.doesNotMatch(off, /<video|data-look/); assert.match(off, /class="slide on"/);
});

test('questions, music and the loading screen are on the page and can be switched off', () => {
  const c = content(), page = renderSite(c)['index.html'];
  for (const q of c.faqs) assert.ok(page.includes(q.question.ar), q.id);
  assert.match(page, /id="load"/); assert.match(page, /id="tune"/); assert.ok(fs.existsSync(root + 'public/audio/calm.m4a'));
  const off = renderSite({ ...c, faqs: undefined, settings: { ...c.settings, showMusic: false, showVideo: false } })['index.html']; assert.doesNotMatch(off, /id="(load|tune|faq|ask)"/);
});

test('the catalogue holds every product, and extra pages, brands and projects follow the dashboard', () => {
  const c = content(), all = renderSite(c)['products/index.html']; for (const p of c.products.filter(p => p.published)) assert.ok(all.includes(`/products/${p.id}/`), p.id); for (const l of c.lines) assert.ok(all.includes(`data-type="${l.id}"`), l.id);
  assert.ok(renderSite(c)['our-partners/index.html']); assert.equal(renderSite(c)['projects/index.html'], undefined, 'the sample projects stay hidden');
  c.projects[0].published = true; assert.match(renderSite(c)['projects/index.html'], /gallery/); assert.match(renderSite(c)['index.html'], /href="\/projects\/"/);
});
