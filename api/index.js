// The one Vercel function. vercel.json sends it everything that is not a file in dist/.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { attachDatabasePool, dangerouslyDeleteByTag } from '@vercel/functions';
import { createApp } from '../vercel/app.js'; import { blobStore, folderStore, pgStore } from '../vercel/store.js'; import { SCHEMA } from '../src/schema.js'; import { stamp } from '../tools/stamp.mjs';

const root = process.cwd(), env = process.env;
const seed = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, JSON.parse(fs.readFileSync(path.join(root, 'content', n + '.json'), 'utf8'))]));
const pictures = fs.globSync('*/*-480.webp', { cwd: path.join(root, 'public/img') }).map(f => f.replaceAll('\\', '/').slice(0, -9)).sort();
// KALASH_DATA_DIR is for local runs only: a Vercel function cannot keep files.
/** A few connections, let go before the function is put to sleep. */
async function database() { const { default: pg } = await import('pg'), pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 }); attachDatabasePool(pool); pool.on('error', e => console.error(e)); return pgStore((text, values) => pool.query(text, values)); }
const store = env.DATABASE_URL && env.VERCEL ? await database() : env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN ? await blobStore() : env.KALASH_DATA_DIR && !env.VERCEL ? folderStore(env.KALASH_DATA_DIR) : null;

/** Real JPEG, PNG or WebP only, drawn again at every size so nothing hidden in the file survives. Photos lie on white; a logo keeps its transparent ground.
    AVIF is what nearly every visitor gets, WebP is for older browsers and for link previews. The same sizes stand in render.js. */
async function shrink(bytes, logo = false) {
  const open = () => sharp(bytes, { limitInputPixels: 40e6 }), { format } = await open().metadata(); if (!['jpeg', 'png', 'webp'].includes(format)) throw Error('format');
  const at = w => { const s = open().rotate(); return (logo ? s : s.flatten({ background: '#fff' })).resize({ width: w, height: w * 1.5, fit: 'inside', withoutEnlargement: true }); };
  const webp = w => at(w).webp(logo ? { quality: 90, smartSubsample: true } : { quality: 78 }).toBuffer(), avif = w => at(w).avif(logo ? { quality: 62, effort: 3 } : { quality: w > 1000 ? 45 : 50, effort: 3, chromaSubsampling: '4:2:0' }).toBuffer();
  return Object.fromEntries(await Promise.all([...[480, 1000, 2000].map(async w => [`${w}.webp`, await webp(w)]), ...[240, 480, 1000, 2000].map(async w => [`${w}.avif`, await avif(w)])]));
}
const handle = createApp({ store, seed, pictures, shrink, version: stamp(path.join(root, 'public')), setupCode: env.KALASH_SETUP_CODE ?? '', purge: () => dangerouslyDeleteByTag('pages') });
export default { fetch: handle };
