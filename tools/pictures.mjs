// node tools/pictures.mjs                                  → makes whatever is missing for the pictures in public/img, and src/tints.js
// node tools/pictures.mjs add photo.jpg products/new-name  → adds a picture in every size (a logo when the name ends in -mark or -logo)
//
// AVIF is what nearly every visitor gets: at the same quality it is half as heavy as WebP. WebP stays for older browsers, for the dashboard and for link previews.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import sharp from 'sharp';

const IMG = path.join(import.meta.dirname, '..', 'public/img'), BIG = /^(lines|brand)\//, FLAT = /(-mark|-logo)$|^events\//;  // BIG: also 2000 wide; FLAT: letters and plain colours, no photograph
const AVIF = b => [240, 480, 720, 1000, ...(BIG.test(b) && !FLAT.test(b) ? [2000] : [])], WEBP = b => [480, 1000, ...(BIG.test(b) && !FLAT.test(b) ? [2000] : [])];
const file = (b, w, type) => path.join(IMG, `${b}-${w}.${type}`), at = (from, w) => sharp(from).resize({ width: w, withoutEnlargement: true });

const avif = (from, b, w) => at(from, w).avif(FLAT.test(b) ? { quality: 62, effort: 6 } : { quality: w > 1000 ? 45 : 50, effort: 6, chromaSubsampling: '4:2:0' }).toFile(file(b, w, 'avif'));
const webp = (from, b, w) => at(from, w).webp(FLAT.test(b) ? { quality: 90, smartSubsample: true } : { quality: 78 }).toFile(file(b, w, 'webp'));

if (process.argv[2] === 'add') {
  const [, , , from, b] = process.argv; if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(b ?? '')) throw Error('The name must look like products/new-name');
  fs.mkdirSync(path.dirname(file(b, 480, 'webp')), { recursive: true }); await Promise.all(WEBP(b).map(w => webp(from, b, w))); await Promise.all(AVIF(b).map(w => avif(from, b, w)));
}

const all = fs.globSync('*/*-480.webp', { cwd: IMG }).map(f => f.replaceAll('\\', '/').slice(0, -9)).sort(), source = b => [2000, 1000, 480].map(w => file(b, w, 'webp')).find(f => fs.existsSync(f));
const jobs = all.flatMap(b => AVIF(b).filter(w => !fs.existsSync(file(b, w, 'avif'))).map(w => () => avif(source(b), b, w)));
await Promise.all(Array.from({ length: Math.max(2, os.cpus().length >> 1) }, async () => { for (let j; (j = jobs.pop());) await j(); }));

// Five colours of each photograph, from left to right: until it has arrived, threads in these colours hang in its place (app.js).
const tints = {};
for (const b of all) {
  if (FLAT.test(b)) continue; const p = await sharp(file(b, 480, 'webp')).flatten({ background: '#fff' }).resize(5, 1, { fit: 'fill', kernel: 'mitchell' }).removeAlpha().raw().toBuffer();
  tints[b] = Array.from({ length: 15 }, (_, i) => Math.round(p[i] / 17).toString(16)).join('');
}
fs.writeFileSync(path.join(import.meta.dirname, '..', 'src/tints.js'), `// Written by tools/pictures.mjs: five colours of every photograph, three signs each.\nexport const TINTS = ${JSON.stringify(tints, null, 1)};\n`);
console.log(`${all.length} pictures, ${Object.keys(tints).length} with colours`);
