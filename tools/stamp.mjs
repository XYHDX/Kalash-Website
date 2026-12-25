// A word that changes with the scripts and the style sheet of the site. render.js puts it behind their addresses (?v=…), so browsers may keep them for a year.
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
export const stamp = dir => { const h = createHash('sha256'); for (const f of fs.readdirSync(dir).filter(f => /\.(js|css)$/.test(f)).sort()) h.update(f).update(fs.readFileSync(path.join(dir, f))); return h.digest('hex').slice(0, 10); };
