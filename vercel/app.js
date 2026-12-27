// The Vercel version of the site's server: the same dashboard API as server/index.php,
// plus the public pages, which are drawn from the last published copy of the content.
import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual, createHash } from 'node:crypto'; import { promisify } from 'node:util';
import { renderSite } from '../src/render.js'; import { SCHEMA, fill, validate } from '../src/schema.js'; import { Conflict, readJson, update } from './store.js';

const NAMES = Object.keys(SCHEMA), HOURS8 = 28800, DAY = 86400, KEEP = 30;
class Refused extends Error { constructor(status, why) { super(why); this.status = status; } }
const fail = (status, why) => { throw new Refused(status, why); };
const now = () => Math.floor(Date.now() / 1000);
const same = (a, b) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };

const kdf = promisify(scrypt), COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const hash = async (pw, salt = randomBytes(16)) => salt.toString('hex') + ':' + (await kdf(pw.normalize('NFC'), salt, 32, COST)).toString('hex');
const NOBODY = '00'.repeat(16) + ':' + '00'.repeat(32);
const verify = async (pw, stored) => typeof pw === 'string' && pw.length <= 200 && same(await hash(pw, Buffer.from(stored.split(':')[0], 'hex')), stored);
const goodPassword = p => typeof p === 'string' && [...p].length >= 12 && Buffer.byteLength(p) <= 200;
const goodUser = u => typeof u === 'string' && /^[a-z0-9._-]{3,40}$/.test(u);

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const newSecret = () => Array.from({ length: 32 }, () => B32[randomInt(32)]).join('');
/** The time step a two-step code belongs to, or 0. */
export function totp(secret, code) {
  if (!/^\d{6}$/.test(code)) return 0;
  const key = Buffer.from([...secret].map(c => B32.indexOf(c).toString(2).padStart(5, '0')).join('').match(/.{8}/g).map(b => parseInt(b, 2))), t0 = Math.floor(now() / 30);
  for (let t = t0 - 1; t <= t0 + 1; t++) {
    const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(t)); const m = createHmac('sha1', key).update(b).digest(), n = (m.readUInt32BE(m[19] & 15) & 0x7fffffff) % 1e6;
    if (same(String(n).padStart(6, '0'), code)) return t;
  }
  return 0;
}

/**
 * store: see store.js, or null when no storage is connected. seed: content from the repository.
 * pictures: names of the pictures that ship with the site. shrink(bytes, logo) → { '480.webp': bytes, '240.avif': bytes, … }; a logo keeps its transparent ground.
 * version: a word that changes with the scripts and the style sheet (tools/stamp.mjs).
 * purge(): forget the pages kept at the edge.
 */
export function createApp({ store, seed, pictures = [], shrink, version = '', purge = async () => {}, setupCode = '' }) {
  const first = { content: seed, site: { url: '', index: false } };
  const need = () => store ?? fail(503, 'storage is not connected');
  const accounts = async () => store ? (await readJson(store, 'accounts.json')).data : null;

  // ---- who is asking: a signed cookie, checked against the account on every request
  const sign = (key, text) => createHmac('sha256', key).update(text).digest('base64url');
  const cookie = (value, age) => `kalash=${value}; Path=/api/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
  const enter = (acc, u) => { const text = Buffer.from(JSON.stringify({ u, v: acc.users[u].v, s: randomBytes(9).toString('base64url'), t: now() })).toString('base64url'); return cookie(`${text}.${sign(acc.key, text)}`, HOURS8); };
  const session = (request, acc) => {
    const raw = /(?:^|;\s*)kalash=([\w-]+)\.([\w-]+)/.exec(request.headers.get('cookie') ?? ''); if (!raw || !acc || !same(sign(acc.key, raw[1]), raw[2])) return null;
    const s = JSON.parse(Buffer.from(raw[1], 'base64url')), x = Object.hasOwn(acc.users, s.u) ? acc.users[s.u] : null;
    return x && x.v === s.v && now() - s.t < HOURS8 && !(acc.out ?? []).some(o => o[0] === s.s) ? s : null;
  };
  const body = async (request, max = 2e6) => {
    if (Number(request.headers.get('content-length') ?? 0) > max) fail(413, 'too large'); const raw = Buffer.from(await request.arrayBuffer()); if (raw.length > max) fail(413, 'too large'); return raw;
  };
  const json = async request => { let d; try { d = JSON.parse(await body(request)); } catch (e) { if (e instanceof Refused) throw e; } return d && typeof d === 'object' && !Array.isArray(d) ? d : fail(400, 'bad json'); };

  // Sections, texts and fields that a newer version of the site brought along are added to what was saved earlier (fill).
  const current = async n => { const { data: d } = await readJson(store, `content/${n}.json`); return d ? { ...d, data: fill(n, d.data, seed[n]) } : { rev: 0, data: seed[n] }; };
  const published = async () => { const d = store && (await readJson(store, 'published.json')).data; return d ? { ...d, content: Object.fromEntries(NAMES.map(n => [n, fill(n, d.content[n], seed[n])])) } : { ...first, at: null }; };
  // The public pages outlive a database that does not answer: last known content, not kept at the edge.
  let known = null; const shown = async () => { try { return known = await published(); } catch (e) { console.error(e); return { ...(known ?? first), stale: true }; } };
  const check = content => { const bad = NAMES.flatMap(n => validate(n, content[n])); if (bad.length) fail(400, bad[0]); };

  async function api(request, url) {
    const r = url.searchParams.get('r') ?? '', post = request.method === 'POST';
    if (post) {
      // Writes must come from the dashboard itself: same site, and a header a foreign form cannot send.
      if (request.headers.get('x-kalash') !== '1') fail(403, 'origin');
      const o = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
      if (o && (!URL.canParse(o) || new URL(o).host !== host)) fail(403, 'origin');
    }
    const acc = await accounts(), s = session(request, acc), me = s?.u, out = (d, set) => Response.json(d, { headers: set ? { 'Set-Cookie': set } : {} });
    if (r === 'me') return out({ user: me ?? null, role: me ? acc.users[me].role : null, totp: me ? !!acc.users[me].totp : false, setup: !acc, host: 'vercel' });

    if (r === 'setup' && post) {
      const d = await json(request); need(); if (acc) fail(403, 'already set up');
      if (setupCode.length < 12) fail(403, 'setup code missing');
      if (typeof d.code !== 'string' || !same(d.code, setupCode)) { await new Promise(x => setTimeout(x, 1000)); fail(403, 'wrong setup code'); }
      if (!goodUser(d.user) || !goodPassword(d.password)) fail(400, 'account');
      const made = { key: randomBytes(32).toString('hex'), users: { [d.user]: { hash: await hash(d.password), role: 'owner', v: 1 } } };
      await store.write('accounts.json', JSON.stringify(made), null); return out({ ok: true }, enter(made, d.user));
    }
    if (r === 'login' && post) {
      const d = await json(request); need(); const u = typeof d.user === 'string' ? d.user.toLowerCase() : '', ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? '';
      const keys = [['u', u], ['i', ip]].map(([k, x]) => k + createHash('sha256').update(x).digest('hex')), recent = t => Object.fromEntries(Object.entries(t ?? {}).filter(([, x]) => x[1] > now() - 900));
      // The try is counted before the password is checked, so parallel guesses cannot slip past the limit.
      await update(store, 'tries.json', t => { t = recent(t); if ((t[keys[0]]?.[0] ?? 0) >= 6 || (t[keys[1]]?.[0] ?? 0) >= 20) fail(429, 'wait'); for (const k of keys) t[k] = [(t[k]?.[0] ?? 0) + 1, now()]; return t; });
      const undo = () => update(store, 'tries.json', t => { t = recent(t); delete t[keys[0]]; if (t[keys[1]] && --t[keys[1]][0] <= 0) delete t[keys[1]]; return t; });
      const x = acc && Object.hasOwn(acc.users, u) ? acc.users[u] : null; if (!await verify(d.password, x?.hash ?? NOBODY) || !x) fail(401, 'login');
      if (x.totp) {
        if (!d.code) { await update(store, 'tries.json', t => { t = recent(t); for (const k of keys) if (t[k] && --t[k][0] <= 0) delete t[k]; return t; }); fail(401, 'code'); }
        const step = totp(x.totp, String(d.code)); if (!step) fail(401, 'login');
        await update(store, 'accounts.json', a => { const y = a.users[u]; if (!y || step <= (y.step ?? 0)) fail(401, 'login'); y.step = step; return a; });
      }
      await undo(); return out({ ok: true }, enter(acc, u));
    }
    if (!me) fail(401, 'signed out');
    const owner = acc.users[me].role === 'owner', mine = change => update(store, 'accounts.json', async a => { if (!Object.hasOwn(a.users, me)) fail(401, 'signed out'); await change(a.users[me], a); return a; });
    if (!post && !['content', 'media', 'users'].includes(r)) fail(['save', 'publish', 'logout', 'password', 'totp'].includes(r) ? 405 : 404, 'method');

    switch (r) {
      case 'logout': await mine((_, a) => { a.out = [...(a.out ?? []).filter(o => o[1] > now()), [s.s, s.t + HOURS8]]; }); return out({ ok: true }, cookie('', 0));

      case 'content': { const [pub, ...docs] = await Promise.all([published(), ...NAMES.map(current)]);
        // waiting: something was saved that the public pages do not show yet
        const waiting = NAMES.some((n, i) => pub.revs ? docs[i].rev !== pub.revs[n] : docs[i].rev > 0 && !(pub.at && docs[i].at <= pub.at)); return out({ content: Object.fromEntries(NAMES.map((n, i) => [n, docs[i]])), site: pub.site, published: pub.at, waiting }); }

      case 'save': {
        const d = await json(request), n = d.name; if (!NAMES.includes(n) || !d.data || typeof d.data !== 'object') fail(400, 'collection');
        if (n === 'settings' && !owner) fail(403, 'owner only'); const bad = validate(n, d.data); if (bad.length) fail(400, bad[0]);
        const key = `content/${n}.json`, { data, etag } = await readJson(store, key), old = data ?? { rev: 0, data: seed[n] }; if (old.rev !== d.rev) fail(409, 'changed by someone else');
        try { await store.write(key, JSON.stringify({ rev: old.rev + 1, data: d.data, by: me, at: new Date().toISOString() }), etag); } catch (e) { if (e instanceof Conflict) fail(409, 'changed by someone else'); throw e; }
        // Thirty numbered slots per section: slot = version % 30.
        const slot = `history/${n}-${old.rev % KEEP}.json`; await update(store, slot, () => old); return out({ rev: old.rev + 1 });
      }
      case 'media': {
        if (!post) return out([...((await readJson(store, 'pictures.json')).data ?? []), ...pictures]);
        const small = await shrink(await body(request, 4.4e6), url.searchParams.get('logo') === '1').catch(() => fail(400, 'picture'));
        const clean = (url.searchParams.get('name') ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '') || 'photo', name = `uploads/${clean}-${randomBytes(4).toString('hex')}${small['240.avif'] ? '-av' : ''}`;  // render.js: a name ending in -av has AVIF files
        await Promise.all(Object.entries(small).map(([file, bytes]) => store.write(`img/${name}-${file}`, bytes, null, `image/${file.split('.')[1]}`))); await update(store, 'pictures.json', l => [name, ...(l ?? [])]); return out({ name });
      }
      case 'publish': {
        const d = await json(request), site = { url: String(d.site?.url ?? ''), index: d.site?.index === true }; if (site.url && !/^https?:\/\/[a-z0-9.:-]+$/i.test(site.url)) fail(400, 'address');
        const docs = await Promise.all(NAMES.map(current)), content = Object.fromEntries(NAMES.map((n, i) => [n, docs[i].data])); check(content); renderSite(content, { siteUrl: site.url, index: site.index });
        const at = new Date().toISOString(), revs = Object.fromEntries(NAMES.map((n, i) => [n, docs[i].rev]));
        // A tab that does not know what was saved or published since it was opened has to look first; otherwise it would put back the old address of the site and hide it from search engines again.
        const news = () => fail(409, 'changed by someone else'); if (NAMES.some(n => d.revs?.[n] !== revs[n])) news();
        await update(store, 'published.json', old => (old?.at ?? null) === (d.at ?? null) ? { at, by: me, site, revs, content } : news()); await purge(); return out({ ok: true, at });
      }
      case 'password': {
        const d = await json(request); if (!await verify(d.old, acc.users[me].hash)) { await new Promise(x => setTimeout(x, 1000)); fail(403, 'password'); } if (!goodPassword(d.password)) fail(400, 'account');
        const h = await hash(d.password); let after; await mine((x, a) => { x.hash = h; x.v++; after = a; }); return out({ ok: true }, enter(after, me));
      }
      case 'totp': {
        const d = await json(request); if (!await verify(d.old, acc.users[me].hash)) { await new Promise(x => setTimeout(x, 1000)); fail(403, 'password'); }
        if (d.off) { await mine(x => { delete x.totp; delete x.step; delete x.pending; }); return out({ ok: true }); }
        if (!d.code) { const secret = newSecret(); await mine(x => { x.pending = secret; }); return out({ secret }); }
        await mine(x => { const step = x.pending ? totp(x.pending, String(d.code)) : 0; if (!step) fail(400, 'code'); x.totp = x.pending; x.step = step; delete x.pending; }); return out({ ok: true });
      }
      case 'users': {
        if (!owner) fail(403, 'owner only'); let all = acc;
        if (post) {
          const d = await json(request), u = d.user; if (!goodUser(u) || (d.remove && u === me)) fail(400, 'account'); const h = d.remove ? '' : goodPassword(d.password) ? await hash(d.password) : fail(400, 'account');
          await mine((_, a) => { if (d.remove) delete a.users[u]; else { if (Object.hasOwn(a.users, u)) fail(400, 'account'); a.users[u] = { hash: h, role: d.role === 'owner' ? 'owner' : 'editor', v: randomInt(1, 2 ** 40) }; } all = a; });
        }
        return out(Object.entries(all.users).map(([user, x]) => ({ user, role: x.role, totp: !!x.totp })));
      }
    }
    fail(404, 'unknown');
  }

  const TYPES = { html: 'text/html; charset=utf-8', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8' };
  // Kept at the edge for a day and dropped the moment someone publishes; browsers always ask again.
  const keep = { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Vercel-CDN-Cache-Control': `public, max-age=${DAY}, stale-while-revalidate=${DAY * 7}`, 'Vercel-Cache-Tag': 'pages' };

  async function page(path) {
    const { content, site, stale } = await shown(), files = renderSite(content, { siteUrl: site.url, index: site.index, version }), has = p => Object.hasOwn(files, p), kept = stale ? { 'Cache-Control': 'no-store' } : keep, go = to => new Response(null, { status: 301, headers: { Location: to, ...kept } });
    let p = path.slice(1); if (p === '' || p.endsWith('/')) p += 'index.html'; else if (has(p + '/index.html')) return go(`/${p}/`);
    if (has(p) && !p.endsWith('404.html')) return new Response(files[p], { headers: { 'Content-Type': TYPES[p.split('.').pop()], ...kept } });
    if (/^\/contact(us)?\/?$/.test(path)) return go('/contact-us/');
    const old = /^\/blog\/([\w-]+)\/?$/.exec(path), post = old && content.posts.find(x => x.oldSlugs?.includes(old[1])); if (post && post.id !== old[1] && has(`blog/${post.id}/index.html`)) return go(`/blog/${post.id}/`);
    return new Response(files[path.startsWith('/en/') ? 'en/404.html' : '404.html'], { status: 404, headers: { 'Content-Type': TYPES.html, 'Cache-Control': 'no-store' } });
  }
  async function picture(key) {
    const r = store && await store.read(key, false); if (!r) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    return new Response(r.bytes, { headers: { 'Content-Type': `image/${key.split('.').pop()}`, 'Cache-Control': 'public, max-age=31536000, immutable', 'Vercel-CDN-Cache-Control': 'public, max-age=31536000' } });
  }

  return async function handle(request) {
    const url = new URL(request.url), path = url.searchParams.get('__p') ?? url.pathname;
    if (/^\/api(\/|$)/.test(path)) {
      let res; try { res = path.replace(/\/$/, '') === '/api' || path === '/api/index.php' ? await api(request, url) : Response.json({ error: 'unknown' }, { status: 404 }); }
      catch (e) { if (!(e instanceof Refused || e instanceof Conflict)) console.error(e); res = Response.json({ error: e instanceof Refused ? e.message : e instanceof Conflict ? 'changed by someone else' : 'server' }, { status: e.status ?? (e instanceof Conflict ? 409 : 500) }); }
      res.headers.set('Cache-Control', 'no-store'); return res;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const up = /^\/img\/(uploads\/[a-z0-9-]+-(?:(?:480|1000|2000)\.webp|(?:240|480|1000|2000)\.avif))$/.exec(path); return up ? picture('img/' + up[1]) : page(path);
  };
}
