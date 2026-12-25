// Runs the Vercel version here: node tools/dev.mjs [port]. Edits go to .data/ (KALASH_DATA_DIR).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.join(import.meta.dirname, '..'), port = Number(process.argv[2] ?? 8080); process.chdir(root);
process.env.KALASH_DATA_DIR ||= path.join(root, '.data'); process.env.KALASH_SETUP_CODE ||= 'local-setup-code';
execFileSync(process.execPath, ['build.mjs', 'vercel'], { stdio: 'inherit' });
const { default: app } = await import('../api/index.js'), T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', avif: 'image/avif', png: 'image/png', woff2: 'font/woff2', mp4: 'video/mp4', m4a: 'audio/mp4' };
const headers = Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers.map(h => [h.key, h.value.replace('; upgrade-insecure-requests', '')]));
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`); let f = path.join(root, 'dist', decodeURIComponent(url.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (f.startsWith(path.join(root, 'dist')) && fs.existsSync(f)) { res.writeHead(200, { ...headers, 'Content-Type': f.endsWith('speculation.json') ? 'application/speculationrules+json' : T[f.split('.').pop()] ?? 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); }
  const chunks = []; for await (const c of req) chunks.push(c); const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
  // Same shape as the rewrite in vercel.json
  const to = new URL('/api', url); to.search = url.search; to.searchParams.set('__p', url.pathname);
  const r = await app.fetch(new Request(to, { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'), body }));
  // Browsers drop Secure cookies on some plain-http setups
  const h = { ...headers, ...Object.fromEntries(r.headers) }; if (h['set-cookie']) h['set-cookie'] = h['set-cookie'].replace('; Secure', '');
  res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
