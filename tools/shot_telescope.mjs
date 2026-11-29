// Renders the real eyepiece views (drawSky from furniture/telescope/function.js) with node-canvas:
//   npm i canvas && node tools/shot_telescope.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { createCanvas } = require('canvas');
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { drawSky } = await import(path.join(ROOT, 'furniture', 'telescope', 'function.js'));
const OUT = path.join(ROOT, 'docs', 'screenshots', 'telescope'); fs.mkdirSync(OUT, { recursive: true });
const ids = ['moon', 'saturn', 'jupiter', 'orion', 'andromeda', 'pleiades'];
const S = 300, cols = 3, rows = 2;
const views = [['', 1, 0, 0], ['_zoomed', 2, 0, 0], ['_panned', 1, 60, -40]];
for (const [suffix, z, px, py] of views) {
  const sheet = createCanvas(S * cols, S * rows); const sc = sheet.getContext('2d');
  ids.forEach((id, i) => { const c = createCanvas(S, S); drawSky(c.getContext('2d'), id, 3.2, z, px, py); sc.drawImage(c, (i % cols) * S, Math.floor(i / cols) * S); });
  fs.writeFileSync(path.join(OUT, `telescope_sky${suffix}.png`), sheet.toBuffer('image/png'));
}
