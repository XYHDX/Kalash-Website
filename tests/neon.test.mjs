// The same dashboard API on a real Postgres engine running inside the test.
import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../vercel/app.js'; import { Conflict, pgStore, readJson, update } from '../vercel/store.js'; import { SCHEMA } from '../src/schema.js';
const root = new URL('..', import.meta.url).pathname, db = new PGlite(); after(() => db.close());
let down = false; const query = (text, values) => down ? Promise.reject(Error('no connection')) : db.query(text, values), store = pgStore(query), host = 'https://kalash.test', pw = 'a-long-password-1';
const seed = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(`${root}content/${n}.json`, 'utf8'))])), bytes = Buffer.from([0, 255, 1, 92, 39]);
const app = createApp({ store, seed, shrink: async () => ({ '480.webp': bytes, '1000.webp': bytes, '2000.webp': bytes, '240.avif': bytes }), setupCode: 'setup-code-for-test' }); let cookie = '';
const api = async (r, body, raw) => { const res = await app(new Request(`${host}/api/index.php?r=${r}`, body === undefined ? { headers: { cookie } } : { method: 'POST', headers: { cookie, 'X-Kalash': '1' }, body: raw ? body : JSON.stringify(body) })); for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0]; return { status: res.status, d: await res.json() }; };
const page = async p => (await app(new Request(host + p))).text(), now = async () => { const { d } = await api('content'); return { at: d.published, revs: Object.fromEntries(Object.entries(d.content).map(([n, x]) => [n, x.rev])) }; };

test('first use makes the table, even when several requests arrive at once', async () => { const s = [1, 2, 3].map(() => pgStore(query)); assert.deepEqual(await Promise.all(s.map(x => x.read('nothing'))), [null, null, null]); });
test('bytes come back unchanged and only one of two writers wins', async () => {
  await store.write('a', bytes, null, 'image/webp'); const old = await store.read('a'); assert.deepEqual(old.bytes, bytes); await assert.rejects(store.write('a', 'x', null), Conflict);
  await store.write('a', 'new', old.etag); await assert.rejects(store.write('a', 'late', old.etag), Conflict); assert.equal((await store.read('a')).bytes.toString(), 'new');
  await Promise.all([1, 2, 3].map(() => update(store, 'n.json', n => (n ?? 0) + 1))); assert.equal((await readJson(store, 'n.json')).data, 3);
});
test('account, edit, photo and publishing', async () => {
  assert.equal((await api('setup', { user: 'tester', password: pw, code: 'setup-code-for-test' })).status, 200); assert.equal((await api('login', { user: 'tester', password: pw })).status, 200);
  const { d } = await api('content'); assert.deepEqual(Object.keys(d.content), Object.keys(SCHEMA));
  const extra = { id: 'careers', title: { ar: 'اعمل معنا', en: 'Work with us' }, name: { ar: 'وظائف', en: 'Careers' }, summary: { ar: 'مقدمة', en: 'Intro' }, body: { ar: '', en: '' }, image: '', gallery: [], menu: 'top', published: true };
  assert.equal((await api('save', { name: 'pages', rev: 0, data: [{ ...extra, id: 'events' }] })).status, 400, 'a page cannot take the address of the events page');
  assert.equal((await api('save', { name: 'pages', rev: 0, data: [extra, ...d.content.pages.data] })).status, 200); assert.equal((await app(new Request(host + '/careers/'))).status, 404);
  assert.equal((await api('publish', { site: { url: '' }, ...await now() })).status, 200); assert.match(await page('/en/careers/'), /Work with us/); assert.match(await page('/'), /href="\/careers\/"/);
  const { d: photo } = await api('media&name=me', bytes, true), got = await app(new Request(`${host}/img/${photo.name}-480.webp`)); assert.equal(got.status, 200); assert.match(photo.name, /-av$/); assert.deepEqual(Buffer.from(await got.arrayBuffer()), bytes);
});
test('texts added by a newer version of the site join what was saved before', async () => {
  const later = createApp({ store, seed: { ...seed, texts: [...seed.texts, { id: 'new.text', group: 'other', value: { ar: 'جديد', en: 'New' } }] } }), r = await later(new Request(`${host}/api/index.php?r=content`, { headers: { cookie } })); assert.ok((await r.json()).content.texts.data.some(t => t.id === 'new.text'));
  const seen = await (await later(new Request(host + '/en/careers/'))).text(); assert.match(seen, /Work with us/, 'what was published before is still shown');
});
test('events saved before they had a logo get the one that comes with a newer version', async () => {
  const get = async a => (await (await a(new Request(`${host}/api/index.php?r=content`, { headers: { cookie } }))).json()).content.events, { rev, data } = await get(app), id = data.find(e => e.published && e.logo).id;
  assert.equal((await api('save', { name: 'events', rev, data: data.map(({ logo, dark, ...e }) => e) })).status, 200); assert.equal((await api('publish', { site: { url: '' }, ...await now() })).status, 200); assert.ok((await get(app)).data.find(e => e.id === id).logo); assert.match(await page(`/en/events/${id}/`), /<span class="fair[^"]*" aria-hidden="true"><span><picture class="bare">/);
  const kept = await get(app); assert.equal((await api('save', { name: 'events', rev: kept.rev, data: kept.data.map(e => ({ ...e, logo: '' })) })).status, 200); assert.equal((await get(app)).data.find(e => e.id === id).logo, '', 'a logo that somebody took away stays away');
});
test('when the database does not answer, visitors still get the last published pages', async () => { down = true; const e = console.error; console.error = () => {}; try { const r = await app(new Request(host + '/en/careers/')); assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal((await api('content')).status, 500); } finally { down = false; console.error = e; } });
