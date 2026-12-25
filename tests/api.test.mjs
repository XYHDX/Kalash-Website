// Runs the real PHP API against a throwaway copy of the site.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process'; import { createHmac } from 'node:crypto';
const root = new URL('..', import.meta.url).pathname, port = 8300 + process.pid % 600, base = `http://127.0.0.1:${port}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kalash-')); let php;
const client = () => { let cookie = ''; return async (r, body, { headers = {}, raw } = {}) => { const res = await fetch(`${base}/api/index.php?r=${r}`, body === undefined ? { headers: { cookie } } : { method: 'POST', headers: { cookie, 'X-Kalash': '1', ...headers }, body: raw ? body : JSON.stringify(body) }); for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0]; return { status: res.status, d: await res.json(), set: res.headers.getSetCookie() }; }; };
const owner = client(), pw = 'a-long-password-1';
before(async () => {
  execFileSync('node', ['build.mjs'], { cwd: root }); fs.cpSync(root + 'dist', tmp + '/site', { recursive: true }); fs.writeFileSync(tmp + '/site/api/setup-code.txt', 'setup-code-for-test\n');
  php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', tmp + '/site', tmp + '/site/api/dev-router.php'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
});
after(() => { php.kill(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('setup needs the code, works once and removes the file', async () => {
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
test('publishing writes only site pages and removes dropped ones', async () => {
  const ok = { 'index.html': 'A', 'en/index.html': 'B', 'events/x/index.html': 'C' };
  for (const p of ['api/index.php', 'api/index.html', 'admin/index.html', '../x/index.html', '.htaccess', 'events/a.php', 'app.js', 'en/../api/index.html']) assert.equal((await owner('publish', { files: { ...ok, [p]: 'x' }, site: {} })).status, 400, p);
  assert.equal((await owner('publish', { files: ok, site: { url: 'https://example.com', index: true } })).status, 200); assert.equal(await (await fetch(base + '/events/x/')).text(), 'C');
  const old = new Date(2020, 1, 1), at = p => fs.statSync(`${tmp}/site/${p}`).mtime.getFullYear(); for (const p of ['index.html', 'en/index.html']) fs.utimesSync(`${tmp}/site/${p}`, old, old);
  assert.equal((await owner('publish', { files: { ...ok, 'en/index.html': 'B2' }, site: {} })).status, 200); assert.equal(at('index.html'), 2020, 'what has not changed is not written again: browsers keep their copy'); assert.notEqual(at('en/index.html'), 2020); assert.equal(await (await fetch(base + '/en/')).text(), 'B2');
  delete ok['events/x/index.html']; await owner('publish', { files: ok, site: {} }); assert.equal((await fetch(base + '/events/x/')).status, 404);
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
