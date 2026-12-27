// Runs the real PHP API against a throwaway copy of the site.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process'; import { createHmac } from 'node:crypto'; import { renderSite } from '../src/render.js';
const root = new URL('..', import.meta.url).pathname, port = 8300 + process.pid % 600, base = `http://127.0.0.1:${port}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kalash-')); let php;
const client = () => { let cookie = ''; return async (r, body, { headers = {}, raw } = {}) => { const res = await fetch(`${base}/api/index.php?r=${r}`, body === undefined ? { headers: { cookie } } : { method: 'POST', headers: { cookie, 'X-Kalash': '1', ...headers }, body: raw ? body : JSON.stringify(body) }); for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0]; return { status: res.status, d: await res.json(), set: res.headers.getSetCookie() }; }; };
const owner = client(), pw = 'a-long-password-1', at = p => `${tmp}/site/${p}`, text = async p => (await fetch(base + p)).text(), status = async p => (await fetch(base + p)).status; let build;
/** What the dashboard knows when it publishes: the last publishing, the state of every section and the program it runs. */
const now = async () => { const { d } = await owner('content'); return { at: d.published, revs: Object.fromEntries(Object.entries(d.content).map(([n, x]) => [n, x.rev])), build }; };
/** The site drawn from what is saved, as the dashboard does it. */
const drawn = async (site = {}) => { const { d } = await owner('content'); return { files: renderSite(Object.fromEntries(Object.entries(d.content).map(([n, x]) => [n, x.data])), { siteUrl: site.url, index: site.index }), site, ...await now() }; };
const change = async (name, fn) => { const { rev, data } = (await owner('content')).d.content[name]; assert.equal((await owner('save', { name, rev, data: fn(data) })).status, 200); };
before(async () => {
  execFileSync('node', ['build.mjs'], { cwd: root }); ({ BUILD: build } = await import(root + 'dist/admin/src/version.js')); fs.cpSync(root + 'dist', tmp + '/site', { recursive: true }); fs.writeFileSync(tmp + '/site/api/setup-code.txt', 'setup-code-for-test\n');
  php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', tmp + '/site', tmp + '/site/api/dev-router.php'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
});
after(() => { php.kill(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('setup needs the code, works once and removes the file', async () => {
  assert.equal((await client()('setup', { user: 'evil', password: 'أحد عشر حر', code: 'setup-code-for-test' })).status, 400, 'ten letters are too short, however many bytes they are');
  assert.equal((await client()('setup', { user: 'evil', password: pw, code: 'wrong-code-here' })).status, 403);
  const r = await owner('setup', { user: 'tester', password: pw, code: 'setup-code-for-test' }); assert.equal(r.status, 200); assert.match(r.set.join(), /HttpOnly.*SameSite=Strict/i);
  assert.ok(!fs.existsSync(tmp + '/site/api/setup-code.txt')); assert.equal((await client()('setup', { user: 'evil', password: pw, code: 'setup-code-for-test' })).status, 403);
});
test('nothing works signed out or from another site', async () => {
  for (const r of ['content', 'media', 'users']) assert.equal((await client()(r)).status, 401, r);
  for (const r of ['save', 'publish', 'media', 'users', 'password', 'totp']) assert.equal((await client()(r, {})).status, 401, r);
  assert.equal((await owner('save', {}, { headers: { 'X-Kalash': '' } })).status, 403); assert.equal((await owner('save', {}, { headers: { Origin: 'https://evil.example' } })).status, 403);
});
test('data, seed and account files cannot be read', async () => {
  for (const p of ['/api/data/users.php', '/api/seed.php', '/api/data/content/events.php', '/api/dev-router.php']) { const r = await fetch(base + p); assert.equal(r.status, 404, p); assert.doesNotMatch(await r.text(), /"hash"|"content"/); }
  assert.match(fs.readFileSync(tmp + '/site/api/data/users.php', 'utf8'), /^<\?php http_response_code\(404\); exit; \?>/);
});
test('saving keeps history and refuses a stale copy', async () => {
  const { d } = await owner('content'), ev = d.content.events; const data = [{ ...ev.data[0], city: { ar: 'اختبار', en: 'Test' } }, ...ev.data.slice(1)];
  assert.equal((await owner('save', { name: 'events', rev: ev.rev, data })).d.rev, ev.rev + 1); assert.equal((await owner('save', { name: 'events', rev: ev.rev, data })).status, 409);
  assert.equal((await owner('content')).d.content.events.data[0].city.en, 'Test'); assert.equal(fs.readdirSync(tmp + '/site/api/data/history').length, 1);
  assert.equal((await owner('save', { name: '../users', rev: 0, data: [] })).status, 400);
});
test('a page that is hidden before anything was published is gone after the first publishing, and what else lies on the hosting stays', async () => {
  const all = (await owner('content')).d.content, [hide, keep] = all.events.data.filter(e => e.published).map(e => e.id), goods = all.products.data.filter(p => p.line === 'clothes').map(p => p.id); assert.ok(goods.length > 1);
  fs.mkdirSync(at('other-app')); fs.writeFileSync(at('other-app/index.html'), 'mine'); fs.writeFileSync(at(`events/${hide}/list.pdf`), 'mine'); for (const l of ['/', '/en/']) assert.equal(await status(`${l}events/${hide}/`), 200);
  await change('events', d => d.map(e => e.id === hide ? { ...e, published: false } : e)); await change('lines', d => d.map(x => x.id === 'clothes' ? { ...x, published: false } : x)); assert.equal((await owner('publish', await drawn())).status, 200);
  for (const l of ['/', '/en/']) { for (const p of [`events/${hide}/`, 'clothes/', ...goods.map(g => `products/${g}/`)]) assert.equal(await status(l + p), 404, l + p); for (const p of ['', 'events/', `events/${keep}/`, 'fabrics/', 'search/']) assert.equal(await status(l + p), 200, l + p); }
  for (const p of ['clothes', 'en/clothes', `en/events/${hide}`, `products/${goods[0]}`]) assert.ok(!fs.existsSync(at(p)), `${p}: an empty folder would answer "forbidden"`); assert.equal(await text('/other-app/'), 'mine'); assert.ok(fs.existsSync(at(`events/${hide}/list.pdf`))); assert.equal((await owner('content')).d.waiting, false);
});
test('a new upload puts hidden pages back: the dashboard says so, and publishing takes them away again', async () => {
  fs.cpSync(root + 'dist', tmp + '/site', { recursive: true }); assert.equal(await status('/clothes/'), 200); assert.equal((await owner('content')).d.waiting, true);
  assert.equal((await owner('publish', await drawn())).status, 200); assert.equal(await status('/clothes/'), 404); assert.equal((await owner('content')).d.waiting, false);
  await change('events', d => d.map(e => ({ ...e, published: e.published || !!e.start }))); await change('lines', d => d.map(x => ({ ...x, published: true }))); assert.equal((await owner('publish', await drawn())).status, 200); assert.equal(await status('/clothes/'), 200, 'shown again');
});
test('a tab that stood open cannot undo what others did', async () => {
  const old = await drawn(); await change('faqs', d => d.map((q, i) => i ? q : { ...q, question: { ar: 'سؤال جديد', en: 'A new question' } })); const late = await owner('publish', old); assert.equal(late.status, 409, 'somebody saved'); assert.equal(late.d.error, 'changed by someone else');
  const fresh = await drawn({ url: 'https://example.com', index: true }); assert.equal((await owner('publish', fresh)).status, 200); assert.match(await text('/en/'), /A new question/);
  assert.equal((await owner('publish', { ...fresh, site: {} })).status, 409, 'somebody published'); assert.deepEqual((await owner('content')).d.site, { url: 'https://example.com', index: true }); assert.match(await text('/robots.txt'), /Allow: \/\n/); assert.doesNotMatch(await text('/'), /noindex/);
  for (const [k, v] of [['at', undefined], ['revs', undefined], ['revs', {}]]) assert.equal((await owner('publish', { ...await drawn(), [k]: v })).status, 409, k);
  const r = await owner('publish', { ...await drawn(), build: 'older' }); assert.equal(r.status, 409); assert.equal(r.d.error, 'new version', 'pages of an older program are not taken');
});
test('publishing writes only site pages and removes dropped ones', async () => {
  const ok = { 'index.html': 'A', 'en/index.html': 'B', 'events/x/index.html': 'C' };
  for (const p of ['api/index.php', 'api/index.html', 'admin/index.html', '../x/index.html', '.htaccess', 'events/a.php', 'app.js', 'en/../api/index.html']) assert.equal((await owner('publish', { files: { ...ok, [p]: 'x' }, site: {}, ...await now() })).status, 400, p);
  assert.equal((await owner('publish', { files: ok, site: { url: 'https://example.com', index: true }, ...await now() })).status, 200); assert.equal(await (await fetch(base + '/events/x/')).text(), 'C');
  const old = new Date(2020, 1, 1), year = p => fs.statSync(at(p)).mtime.getFullYear(); for (const p of ['index.html', 'en/index.html']) fs.utimesSync(at(p), old, old);
  assert.equal((await owner('publish', { files: { ...ok, 'en/index.html': 'B2' }, site: {}, ...await now() })).status, 200); assert.equal(year('index.html'), 2020, 'what has not changed is not written again: browsers keep their copy'); assert.notEqual(year('en/index.html'), 2020); assert.equal(await (await fetch(base + '/en/')).text(), 'B2');
  delete ok['events/x/index.html']; await owner('publish', { files: ok, site: {}, ...await now() }); assert.equal((await fetch(base + '/events/x/')).status, 404);
});
test('only real pictures upload, re-encoded as WebP', async () => {
  assert.equal((await owner('media&name=x', '<?php echo 1;', { raw: true })).status, 400);
  const r = await owner('media&name=../../Evil%20Name.php', fs.readFileSync(root + 'public/img/logo.webp'), { raw: true }); assert.equal(r.status, 200); assert.match(r.d.name, /^uploads\/evil-name-php-[0-9a-f]{8}(-av)?$/, 'ending in -av where the hosting can write AVIF');
  assert.equal(fs.readFileSync(`${tmp}/site/img/${r.d.name}-480.webp`).subarray(8, 12).toString(), 'WEBP'); assert.equal((await owner('media')).d[0], r.d.name);
});
test('editors cannot touch settings or accounts, and removal signs them out', async () => {
  assert.equal((await owner('users', { user: 'editor1', password: pw, role: 'editor' })).status, 200); const ed = client(); assert.equal((await ed('login', { user: 'editor1', password: pw })).status, 200);
  const s = (await ed('content')).d.content.settings; assert.equal((await ed('save', { name: 'settings', rev: s.rev, data: s.data })).status, 403); assert.equal((await ed('users')).status, 403);
  await owner('users', { user: 'editor1', remove: true }); assert.equal((await ed('content')).status, 401);
});
test('two-step sign-in: a code is needed and cannot be reused', async () => {
  const { d } = await owner('totp', { old: pw }); const key = Buffer.from(d.secret.split('').map(c => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('').match(/.{8}/g).map(b => parseInt(b, 2)));
  const code = t => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(t)); const m = createHmac('sha1', key).update(b).digest(), o = m[19] & 15; return String((m.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); }, now = Math.floor(Date.now() / 30000);
  assert.equal((await owner('totp', { old: pw, code: code(now) })).status, 200); const c = client();
  assert.equal((await c('login', { user: 'tester', password: pw })).d.error, 'code'); assert.equal((await c('login', { user: 'tester', password: pw, code: code(now) })).status, 401); assert.equal((await c('login', { user: 'tester', password: pw, code: code(now + 1) })).status, 200);
});
test('repeated wrong passwords are locked out', async () => { const c = client(); let last; for (let i = 0; i < 7; i++) last = await c('login', { user: 'nobody', password: 'x' }); assert.equal(last.status, 429); });
