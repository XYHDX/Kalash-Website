// Where the Vercel version keeps what the dashboard saves: a private Vercel Blob store,
// or a plain folder for local runs and tests. Every write can be tied to the version it replaces.
import fs from 'node:fs/promises'; import path from 'node:path'; import { createHash } from 'node:crypto';

/** Thrown when someone else wrote the same document first. */
export class Conflict extends Error {}

export async function blobStore() {
  const { get, put, BlobPreconditionFailedError } = await import('@vercel/blob');
  const read = async (key, fresh = true) => {
    const r = await get(key, { access: 'private', useCache: !fresh }); if (r?.statusCode !== 200) return null;
    return { bytes: Buffer.from(await new Response(r.stream).arrayBuffer()), etag: r.blob.etag };
  };
  return {
    read,
    /** etag null means "only if it does not exist yet". */
    async write(key, bytes, etag, type = 'application/json') {
      try { await put(key, bytes, { access: 'private', addRandomSuffix: false, contentType: type, ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }) }); }
      catch (e) { if (e instanceof BlobPreconditionFailedError || (!etag && await read(key))) throw new Conflict(key); throw e; }
    },
  };
}

export function folderStore(dir) {
  const at = key => path.join(dir, key), tag = b => createHash('sha256').update(b).digest('hex');
  const read = async key => { try { const bytes = await fs.readFile(at(key)); return { bytes, etag: tag(bytes) }; } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  let line = Promise.resolve();
  return { read, write: (key, bytes, etag) => line = line.catch(() => {}).then(async () => { const old = await read(key); if ((old?.etag ?? null) !== (etag ?? null)) throw new Conflict(key); await fs.mkdir(path.dirname(at(key)), { recursive: true }); await fs.writeFile(at(key), bytes); }) };
}

export const readJson = async (store, key) => { const r = await store.read(key); return r ? { data: JSON.parse(r.bytes), etag: r.etag } : { data: null, etag: null }; };

/** Read, change, write; starts over when another request got there first. `change` returns the new document, or undefined to leave it. */
export async function update(store, key, change) {
  for (let i = 0; i < 6; i++) {
    const old = await readJson(store, key), next = await change(old.data); if (next === undefined) return;
    try { return await store.write(key, JSON.stringify(next), old.etag); } catch (e) { if (!(e instanceof Conflict)) throw e; }
    await new Promise(r => setTimeout(r, 40 * 2 ** i * Math.random()));
  }
  throw new Conflict(key);
}
