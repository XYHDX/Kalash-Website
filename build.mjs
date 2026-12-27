// node build.mjs            → dist/, hidden from search engines
// node build.mjs vercel     → only the files Vercel serves itself; api/index.js draws the pages
// SITE_URL=https://example.com INDEX=1 node build.mjs → the real site
import fs from 'node:fs'; import path from 'node:path';
import { renderSite } from './src/render.js'; import { SCHEMA, validate } from './src/schema.js'; import { stamp } from './tools/stamp.mjs';
const root = import.meta.dirname, out = path.join(root, 'dist');
const content = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(`${root}/content/${n}.json`, 'utf8'))]));
const bad = Object.keys(SCHEMA).flatMap(n => validate(n, content[n])); if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const siteUrl = process.env.SITE_URL || '', index = process.env.INDEX === '1';
if (siteUrl && !/^https?:\/\/[a-z0-9.:-]+$/i.test(siteUrl)) { console.error('SITE_URL must look like https://example.com'); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true, maxRetries: 9, retryDelay: 100 });  // Finder and iCloud may write into dist/ while it is being deleted
const copy = (from, to) => fs.cpSync(from, to, { recursive: true, filter: f => path.basename(f) !== '.DS_Store' });  // Finder leaves such files in the folders it shows; they do not belong on a server
copy(`${root}/public`, out);
copy(`${root}/admin`, `${out}/admin`);
copy(`${root}/src`, `${out}/admin/src`);
const version = stamp(`${root}/public`), build = version + stamp(`${root}/src`);  // build: the program that draws the pages; server/index.php takes no pages from a dashboard that still runs an older one
fs.writeFileSync(`${out}/admin/src/version.js`, `export const VERSION = '${version}', BUILD = '${build}';\n`);
const save = files => { for (const [f, html] of Object.entries(files)) { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); } };
if (process.argv[2] === 'vercel') {
  // With no storage connected nobody can publish changes, so the pages can be plain files, which open fastest.
  const files = renderSite(content, { version }), plain = process.env.VERCEL && !process.env.DATABASE_URL && !process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN;
  if (plain) save(Object.fromEntries(Object.entries(files).filter(([f]) => !f.endsWith('404.html'))));
  console.log(`dist/ ready for Vercel${plain ? ' with plain pages' : ''}`); process.exit(0);
}
copy(`${root}/server`, `${out}/api`);
const files = renderSite(content, { siteUrl, index, version });
save(files);
// files: every page that lies open after an upload. What is hidden in the dashboard must go away from among them (server/index.php, publish).
fs.writeFileSync(`${out}/api/seed.php`, '<?php http_response_code(404); exit; ?>\n' + JSON.stringify({ content, site: { url: siteUrl, index }, files: Object.keys(files), build }));
const old = content.posts.flatMap(p => (p.oldSlugs || []).map(s => `RewriteRule ^blog/${s.replace(/[^\w-]/g, '')}/?$ /blog/${p.id}/ [R=301,L]`)).filter(r => { const m = /\^blog\/(.*?)\/\?\$ \/blog\/(.*?)\//.exec(r); return m[1] !== m[2]; });
fs.writeFileSync(`${out}/.htaccess`, fs.readFileSync(`${root}/server/site.htaccess`, 'utf8').replace('# OLD-ADDRESSES', old.join('\n')));
fs.writeFileSync(`${out}/en/.htaccess`, '# English addresses that do not exist get the English page\nErrorDocument 404 /en/404.html\n');
fs.rmSync(`${out}/api/site.htaccess`);
console.log(`${Object.keys(files).length} files in dist/${index ? '' : ' (hidden from search engines)'}`);
