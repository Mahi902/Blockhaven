// BLOCKHAVEN: THE VANILLA BLOCKHAVEN GAME AT ITS CORE, AND EVERYTHING IN IT,
// INCLUDING ITS GAMEPLAY, WORLDS, BUILDING, FURNITURE, CHARACTERS, EMOTES,
// MUSIC, ARTWORK, CODE AND THE SERVER SOFTWARE THAT HOSTS ITS ONLINE WORLDS,
// BELONGS TO MOHTADI AZAD MAHI (GITHUB: MAHI902, HTTPS://GITHUB.COM/MAHI902).
// COPYRIGHT (C) 2026 MOHTADI AZAD MAHI. ALL RIGHTS RESERVED. PERMISSION IS
// GRANTED ONLY FOR PERSONAL, NON-COMMERCIAL, UNPUBLISHED, EDUCATIONAL USE
// UNDER THE BLOCKHAVEN PERSONAL USE LICENSE (SEE THE FILE NAMED LICENSE).
// PUBLISHING, SHARING, HOSTING FOR OTHERS, OR ANY COMMERCIAL USE IS NOT
// ALLOWED WITHOUT WRITTEN PERMISSION FROM THE OWNER. THIS NOTICE AND THE
// ORIGINAL LICENSE MUST STAY IN EVERY FILE YOU COPY OR CHANGE, AND MUST NEVER
// BE REMOVED, HIDDEN OR ALTERED. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
// WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, AND THE OWNER IS NOT LIABLE FOR
// ANY CLAIM, DAMAGES OR OTHER LIABILITY ARISING FROM IT OR ITS USE.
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
