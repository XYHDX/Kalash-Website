// The Vercel version, with a folder standing in for the Blob store and real picture processing.
import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHmac } from 'node:crypto'; import sharp from 'sharp';
import { createApp } from '../vercel/app.js'; import { Conflict, folderStore, readJson, update } from '../vercel/store.js';
const root = path.join(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kalash-v-')); process.chdir(root);
Object.assign(process.env, { KALASH_DATA_DIR: tmp, KALASH_SETUP_CODE: 'setup-code-for-test' }); delete process.env.BLOB_STORE_ID; delete process.env.BLOB_READ_WRITE_TOKEN;
const { default: app } = await import('../api/index.js'), host = 'https://kalash.test'; after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const page = (p, init) => app.fetch(new Request(`${host}/api?__p=${p}`, init));
const client = (ip = '1.1.1.1') => { let cookie = ''; const f = async (r, body, { headers = {}, raw } = {}) => { const res = await app.fetch(new Request(`${host}/api?__p=/api/index.php&r=${r}`, body === undefined ? { headers: { cookie } } : { method: 'POST', headers: { cookie, 'X-Kalash': '1', 'x-real-ip': ip, ...headers }, body: raw ? body : JSON.stringify(body) })); for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0]; return { status: res.status, d: await res.json(), set: res.headers.getSetCookie().join() }; }; f.cookie = () => cookie; f.use = c => { cookie = c; }; return f; };
const owner = client(), pw = 'a-long-password-1';
/** What the dashboard knows when it publishes: the last publishing and the state of every section. */
const now = async () => { const { d } = await owner('content'); return { at: d.published, revs: Object.fromEntries(Object.entries(d.content).map(([n, x]) => [n, x.rev])) }; };

test('pages show without any storage, and saving says what is missing', async () => {
  const seed = Object.fromEntries(['events', 'products', 'lines', 'brands', 'projects', 'pages', 'posts', 'desks', 'faqs', 'texts', 'settings'].map(n => [n, JSON.parse(fs.readFileSync(`content/${n}.json`))])), bare = createApp({ store: null, seed, setupCode: 'setup-code-for-test' });
  assert.equal((await bare(new Request(host + '/'))).status, 200);
  const r = await bare(new Request(host + '/api/index.php?r=setup', { method: 'POST', headers: { 'X-Kalash': '1' }, body: '{}' })); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'storage is not connected');
});
test('pages, redirects and missing pages', async () => {
  const r = await page('/'); assert.equal(r.status, 200); assert.match(await r.text(), /<html lang="ar" dir="rtl"[^>]*>[\s\S]*noindex/); assert.equal(r.headers.get('vercel-cache-tag'), 'pages'); assert.match(await (await page('/en/events/')).text(), /<html lang="en"/);
  for (const [a, b] of [['/events', '/events/'], ['/en/uzbak', '/en/uzbak/'], ['/contact', '/contact-us/'], ['/products', '/products/']]) { const x = await page(a); assert.equal(x.status, 301, a); assert.equal(x.headers.get('location'), b); }
  for (const p of ['/nope/', '/../content/events.json', '/404.html', '/__proto__', '//evil.example/']) { const x = await page(p); assert.equal(x.status, 404, p); assert.equal(x.headers.get('cache-control'), 'no-store'); }
  assert.match((await page('/robots.txt')).headers.get('content-type'), /text\/plain/); assert.equal((await page('/', { method: 'POST' })).status, 405); assert.equal((await app.fetch(new Request(host + '/events/'))).status, 200);
  const old = JSON.parse(fs.readFileSync('content/posts.json')).flatMap(p => (p.oldSlugs ?? []).filter(s => s !== p.id).map(s => [s, p.id]))[0]; if (old) assert.equal((await page('/blog/' + old[0])).headers.get('location'), `/blog/${old[1]}/`);
});
test('setup needs the code and works once', async () => {
  assert.equal((await client()('setup', { user: 'evil', password: pw, code: 'wrong-code-here' })).status, 403);
  const r = await owner('setup', { user: 'tester', password: pw, code: 'setup-code-for-test' }); assert.equal(r.status, 200); assert.match(r.set, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await client()('setup', { user: 'evil', password: pw, code: 'setup-code-for-test' })).status, 403); assert.doesNotMatch(fs.readFileSync(tmp + '/accounts.json', 'utf8'), new RegExp(pw));
});
test('nothing works signed out, from another site or with a forged session', async () => {
  for (const r of ['content', 'media', 'users']) assert.equal((await client()(r)).status, 401, r);
  for (const r of ['save', 'publish', 'media', 'users', 'password', 'totp', 'logout']) assert.equal((await client()(r, {})).status, 401, r);
  assert.equal((await owner('save', {}, { headers: { 'X-Kalash': '' } })).status, 403); assert.equal((await owner('save', {}, { headers: { Origin: 'https://evil.example' } })).status, 403);
  const forged = client(), [text, sig] = owner.cookie().slice(7).split('.'); forged.use(`kalash=${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(text, 'base64url')), t: 9e9 })).toString('base64url')}.${sig}`); assert.equal((await forged('content')).status, 401);
});
test('an edit appears only after publishing; stale and broken edits are refused', async () => {
  const waiting = async () => (await owner('content')).d.waiting; assert.equal(await waiting(), false);
  const { d } = await owner('content'), ev = d.content.events, i = ev.data.findIndex(e => e.published), data = ev.data.map((e, k) => k === i ? { ...e, name: { ar: 'اختبار <b>', en: 'Fresh title <b>' } } : e);
  assert.equal((await owner('save', { name: 'events', rev: ev.rev, data })).d.rev, ev.rev + 1); assert.equal((await owner('save', { name: 'events', rev: ev.rev, data })).status, 409);
  assert.equal((await owner('save', { name: 'events', rev: ev.rev + 1, data: [{ id: 'x' }] })).status, 400); assert.equal((await owner('save', { name: '../accounts', rev: 0, data: [] })).status, 400);
  assert.doesNotMatch(await (await page('/en/events/')).text(), /Fresh title/); assert.equal(await waiting(), true, 'every device is told that something waits');
  assert.equal((await owner('publish', { site: { url: 'javascript:alert(1)' }, ...await now() })).status, 400); assert.equal((await owner('publish', { site: { url: 'https://example.com', index: true }, ...await now() })).status, 200); assert.equal(await waiting(), false);
  const html = await (await page('/en/events/')).text(); assert.match(html, /Fresh title &lt;b&gt;/); assert.match(html, /canonical" href="https:\/\/example.com/); assert.ok(fs.existsSync(tmp + '/history/events-0.json'));
});
test('the owner hides and moves sections, and the pages follow after publishing', async () => {
  const where = async () => { const h = await (await page('/')).text(); return ['id="brands"', 'id="lines"', 'class="quote"'].map(x => h.indexOf(x)); }, before = await where(); assert.ok(before[1] > 0 && before[1] < before[2] && before[2] < before[0]);
  const { d } = await owner('content'), s = d.content.settings; assert.equal((await owner('save', { name: 'settings', rev: s.rev, data: { ...s.data, homeOrder: ['brands', 'lines'], showQuote: false, textSize: 'l' } })).status, 200); assert.deepEqual(await where(), before, 'not before it is published');
  assert.equal((await owner('publish', { site: { url: 'https://example.com', index: true }, ...await now() })).status, 200); const after = await where(); assert.ok(after[0] > 0 && after[0] < after[1]); assert.equal(after[2], -1); assert.match(await (await page('/en/')).text(), /<html [^>]*data-size="l"/);
  assert.equal((await owner('save', { name: 'settings', rev: s.rev + 1, data: s.data })).status, 200); assert.equal((await owner('publish', { site: { url: 'https://example.com', index: true }, ...await now() })).status, 200); assert.deepEqual(await where(), before);
});
test('a tab that stood open cannot undo what others did', async () => {
  const change = async () => { const { rev, data } = (await owner('content')).d.content.faqs; assert.equal((await owner('save', { name: 'faqs', rev, data })).status, 200); }, site = { url: 'https://example.com', index: true }, opened = { site: { url: '', index: false }, ...await now() };
  assert.equal((await owner('publish', { site, ...await now() })).status, 200); const late = await owner('publish', opened); assert.equal(late.status, 409, 'somebody published'); assert.equal(late.d.error, 'changed by someone else');
  assert.deepEqual((await owner('content')).d.site, site); assert.doesNotMatch(await (await page('/')).text(), /noindex/);
  const before = await now(); await change(); assert.equal((await owner('publish', { site, ...before })).status, 409, 'somebody saved'); for (const k of ['at', 'revs']) assert.equal((await owner('publish', { site, ...await now(), [k]: undefined })).status, 409, k);
  const same = { site, ...await now() }, two = await Promise.all([owner('publish', same), owner('publish', same)]); assert.deepEqual(two.map(r => r.status).sort(), [200, 409], 'of two at once exactly one wins');
});
test('search engines are kept out until the switch is on, and then find every page', async () => {
  const all = ['/', '/en/', '/uzbak/', '/en/events/', '/contact-us/'], robots = async () => (await page('/robots.txt')).text(), put = async site => assert.equal((await owner('publish', { site, ...await now() })).status, 200);
  await put({ url: 'https://example.com', index: false }); for (const p of all) assert.match(await (await page(p)).text(), /<meta name="robots" content="noindex">/, p); assert.match(await robots(), /Disallow: \/\n/);
  await put({ url: 'https://example.com', index: true }); for (const p of all) assert.doesNotMatch(await (await page(p)).text(), /noindex/, p); assert.match(await robots(), /Allow: \/\n[^]*Sitemap: https:\/\/example\.com\/sitemap\.xml/); const map = await (await page('/sitemap.xml')).text(); for (const p of all) assert.ok(map.includes(`<loc>https://example.com${p}</loc>`), p);
});
test('what is hidden is gone everywhere as soon as it is published', async () => {
  const { d } = await owner('content'), { events, lines } = d.content, hide = events.data.find(e => e.published), line = 'clothes', goods = d.content.products.data.filter(p => p.line === line), ways = [`/events/${hide.id}/`, `/${line}/`, ...goods.map(p => `/products/${p.id}/`)]; for (const w of ways) assert.equal((await page(w)).status, 200, w);
  const back = []; for (const [name, x, id] of [['events', events, hide.id], ['lines', lines, line]]) { const r = await owner('save', { name, rev: x.rev, data: x.data.map(r => r.id === id ? { ...r, published: false } : r) }); assert.equal(r.status, 200); back.push([name, r.d.rev, x.data]); }
  const site = { url: 'https://example.com', index: true }; assert.equal((await owner('publish', { site, ...await now() })).status, 200); for (const w of ways) for (const l of ['', '/en']) assert.equal((await page(l + w)).status, 404, l + w);
  for (const p of ['/', '/en/', '/search/', '/en/search/', '/products/', '/events/', '/sitemap.xml', '/llms.txt', '/contact-us/']) { const h = await (await page(p)).text(); for (const w of ways) assert.ok(!h.includes(w), `${p} still names ${w}`); }
  for (const [name, rev, data] of back) assert.equal((await owner('save', { name, rev, data })).status, 200); assert.equal((await owner('publish', { site, ...await now() })).status, 200); for (const w of ways) assert.equal((await page(w)).status, 200, w);
});
test('two people saving at once: exactly one wins', async () => {
  const { d } = await owner('content'), x = d.content.lines, all = await Promise.all([1, 2, 3].map(() => owner('save', { name: 'lines', rev: x.rev, data: x.data }))); assert.deepEqual(all.map(r => r.status).sort(), [200, 409, 409]);
  const s = folderStore(tmp + '/x'); await Promise.all([1, 2, 3].map(() => update(s, 'n.json', n => (n ?? 0) + 1))); assert.equal((await readJson(s, 'n.json')).data, 3); await assert.rejects(s.write('n.json', '9', null), Conflict);
});
test('only real pictures upload, redrawn as AVIF and WebP in every size', async () => {
  for (const bad of ['<?php echo 1;', '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>']) assert.equal((await owner('media&name=x', bad, { raw: true })).status, 400);
  const r = await owner('media&name=../../Evil%20Name.php', fs.readFileSync('public/img/logo.webp'), { raw: true }); assert.equal(r.status, 200); assert.match(r.d.name, /^uploads\/evil-name-php-[0-9a-f]{8}-av$/, 'the end of the name says that there are AVIF files');
  const got = await page(`/img/${r.d.name}-480.webp`); assert.equal(got.status, 200); assert.equal(Buffer.from(await got.arrayBuffer()).subarray(8, 12).toString(), 'WEBP');
  for (const w of [240, 480, 1000, 2000]) { const a = await page(`/img/${r.d.name}-${w}.avif`); assert.equal(a.status, 200, String(w)); assert.equal(a.headers.get('content-type'), 'image/avif'); assert.match(a.headers.get('cache-control'), /max-age=31536000, immutable/); assert.equal(Buffer.from(await a.arrayBuffer()).subarray(4, 12).toString(), 'ftypavif'); }
  const list = (await owner('media')).d; assert.equal(list[0], r.d.name); assert.ok(list.length > 50); assert.equal((await page('/img/uploads/none-480.webp')).status, 404);
});
test('a logo keeps its transparent ground, a photo lies on white', async () => {
  const mark = await sharp({ create: { width: 600, height: 300, channels: 4, background: '#fff0' } }).composite([{ input: { create: { width: 200, height: 100, channels: 4, background: '#fff' } } }]).png().toBuffer();
  const corner = async query => { const { d } = await owner(`media&name=mark${query}`, mark, { raw: true }), { data } = await sharp(Buffer.from(await (await page(`/img/${d.name}-480.webp`)).arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return [...data.subarray(0, 4)]; };
  assert.equal((await corner('&logo=1'))[3], 0); assert.deepEqual(await corner(''), [255, 255, 255, 255]);
});
test('editors cannot touch settings or accounts, and removal signs them out', async () => {
  assert.equal((await owner('users', { user: 'editor1', password: pw, role: 'editor' })).status, 200); const ed = client(); assert.equal((await ed('login', { user: 'editor1', password: pw })).status, 200);
  const { settings: s, texts: x } = (await ed('content')).d.content; assert.equal((await ed('save', { name: 'settings', rev: s.rev, data: s.data })).status, 403); assert.equal((await ed('users')).status, 403); assert.equal((await ed('save', { name: 'texts', rev: x.rev, data: x.data })).status, 200, 'but they may write');
  await owner('users', { user: 'editor1', remove: true }); assert.equal((await ed('content')).status, 401);
});
test('two-step sign-in, sign out and password change', async () => {
  const { d } = await owner('totp', { old: pw }), key = Buffer.from([...d.secret].map(c => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('').match(/.{8}/g).map(b => parseInt(b, 2)));
  const code = t => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(t)); const m = createHmac('sha1', key).update(b).digest(), o = m[19] & 15; return String((m.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); }, t = Math.floor(Date.now() / 30000);
  assert.equal((await owner('totp', { old: pw, code: code(t) })).status, 200); const c = client(), sign = x => c('login', { user: 'tester', password: pw, code: x });
  assert.equal((await sign()).d.error, 'code'); assert.equal((await sign(code(t))).status, 401); assert.equal((await sign(code(t + 1))).status, 200);
  const was = c.cookie(); await c('logout', {}); c.use(was); assert.equal((await c('content')).status, 401, 'a copied cookie dies on sign out');
  const other = client(); other.use(owner.cookie()); assert.equal((await owner('password', { old: pw, password: pw + '2' })).status, 200); assert.equal((await owner('content')).status, 200); assert.equal((await other('content')).status, 401);
});
test('repeated wrong passwords are locked out', async () => {
  const c = client('9.9.9.9'), all = []; for (let i = 0; i < 7; i++) all.push((await c('login', { user: 'nobody', password: 'x' })).status); assert.deepEqual(all, [401, 401, 401, 401, 401, 401, 429]);
});
