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
// Bakes the Apex GT placement pictures: furniture/apexgt/<colour>.svg (+ <colour>~1.svg twin), 96 x 192, nose DOWN on the build grid,
// plus preview images in docs/misc/apexgt/. It runs the exact drawing code the game uses (js/apexgt.js), so the picture and the live car match.
// Needs node-canvas once: npm i canvas   Then: node tools/render_apexgt.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { createCanvas } = require(process.env.CANVAS_PATH || 'canvas');
const tmp = path.join(os.tmpdir(), 'apexgt_draw.mjs'); fs.copyFileSync(path.join(base, 'js', 'apexgt.js'), tmp);
const { drawApex } = await import(pathToFileURL(tmp).href);
const COLORS = { 'white': '#ffffff', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#3a3c44', 'brown': '#8a5a3b', 'red': '#e03c3c', 'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6', 'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9' };
const mkCanvas = (w, h) => { const cv = createCanvas(w, h), c = cv.getContext('2d'); if (!c.roundRect) c.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; return [cv, c]; };
const out = path.join(base, 'furniture', 'apexgt'), docs = path.join(base, 'docs', 'misc', 'apexgt'); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(docs, { recursive: true });
const sprite = hex => { const [cv, c] = mkCanvas(192, 384); c.scale(2, 2); drawApex(c, { x: 48, y: 96, ang: Math.PI / 2, v: 0, spin: 0 }, hex, { still: true }); return cv; };
for (const [name, hex] of Object.entries(COLORS)) {
  const png = sprite(hex).toBuffer('image/png').toString('base64');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#000" fill-opacity=".15"/><image width="96" height="192" xlink:href="data:image/png;base64,${png}"/></svg>`;
  for (const suffix of ['', '~1']) fs.writeFileSync(path.join(out, name + suffix + '.svg'), svg);
  fs.writeFileSync(path.join(docs, name.replace(/ /g, '-') + '.png'), sprite(hex).toBuffer('image/png'));
}
// docs/misc/apexgt/all-colours.png: every colour, nose down
{ const [cv, c] = mkCanvas(4 * 200, 4 * 392); c.fillStyle = '#4a8c3a'; c.fillRect(0, 0, cv.width, cv.height);
  Object.values(COLORS).forEach((hex, i) => { c.drawImage(sprite(hex), (i % 4) * 200 + 4, Math.floor(i / 4) * 392 + 4); });
  fs.writeFileSync(path.join(docs, 'all-colours.png'), cv.toBuffer('image/png')); }
// docs/misc/apexgt/in-action.png: doors, nitro flames, braking, headlight beams, hazards, engine cover (nose to the right)
{ const [cv, c] = mkCanvas(1040, 600); c.fillStyle = '#4a8c3a'; c.fillRect(0, 0, 1040, 300); c.fillStyle = '#23262c'; c.fillRect(0, 300, 1040, 300);
  const car = (x, y, ang, col, b, o) => drawApex(c, { x, y, ang, v: 0, spin: 2, ...b }, col, o);
  car(140, 150, 0, '#e03c3c', {}, {});
  car(400, 150, 0, '#f6d43c', {}, { da: [1, 1] });
  car(670, 150, 0, '#3166e0', { v: 520, bst: 1 }, {});
  car(900, 150, 0.35, '#2fa953', { v: 300 }, { tra: 1, da: [0, 0.5] });
  car(140, 450, 0, '#8c52d8', { v: 200, brk: 1 }, { lights: true });
  car(420, 450, 0, '#f8a5c9', {}, { lights: true, hz: true, da: [0.6, 0] });
  car(760, 450, -0.35, '#f28a2e', { v: 520, bst: 1 }, { lights: true });
  fs.writeFileSync(path.join(docs, 'in-action.png'), cv.toBuffer('image/png')); }
console.log('apexgt: wrote', Object.keys(COLORS).length * 2, 'pictures and the docs/misc/apexgt previews');
