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
// Draws docs/misc/monstertruck/in-action.png: the truck with doors, tailgate, nitro, braking, headlights and hazards, using the same code as the game (js/monstertruck.js).
// Needs docs/misc/monstertruck/<colour>.png (python3 tools/gen_monstertruck.py) and node-canvas once: npm i canvas   Then: node tools/render_monstertruck_preview.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const { createCanvas, loadImage } = require(process.env.CANVAS_PATH || 'canvas');
const tmp = path.join(os.tmpdir(), 'monstertruck_draw.mjs'); fs.copyFileSync(path.join(base, 'js', 'monstertruck.js'), tmp);
const { drawMonster } = await import(pathToFileURL(tmp).href);
const docs = path.join(base, 'docs', 'misc', 'monstertruck'), cv = createCanvas(1200, 660), c = cv.getContext('2d');
if (!c.roundRect) c.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
c.fillStyle = '#4a8c3a'; c.fillRect(0, 0, 1200, 330); c.fillStyle = '#23262c'; c.fillRect(0, 330, 1200, 330);
const img = async n => loadImage(path.join(docs, n + '.png'));
const truck = async (x, y, ang, name, col, b, o) => drawMonster(c, { x, y, ang, v: 0, spin: 3, smk: [], ...b }, col, { img: await img(name), now: 0, ...o });
await truck(170, 165, 0, 'red', '#e03c3c', {}, {});
await truck(470, 165, 0, 'cyan', '#2bc9d8', {}, { da: [1, 1], tra: 1 });
await truck(790, 165, 0, 'orange', '#f28a2e', { v: 300, bst: 1 }, { bob: 0.8 });
await truck(1060, 165, 0.3, 'lime', '#9ee03a', { v: 200 }, { bob: -0.8 });
await truck(170, 495, 0, 'purple', '#8c52d8', { v: 100, brk: 1 }, { lights: true });
await truck(470, 495, 0, 'yellow', '#f6d43c', {}, { lights: true, hz: true, now: 0 });
await truck(790, 495, 0, 'blue', '#3166e0', {}, { lights: true, hz: true, now: 400, da: [0.5, 0], tra: 0.5 });
fs.writeFileSync(path.join(docs, 'in-action.png'), cv.toBuffer('image/png')); console.log('wrote docs/misc/monstertruck/in-action.png');
