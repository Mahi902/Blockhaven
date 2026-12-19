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
// Bakes the Rhino Rampage placement pictures: furniture/monstertruck/<colour>.svg (+ <colour>~1.svg twin), 144 x 192, nose DOWN on the build grid,
// plus preview images in docs/monstertruck/. It runs the exact drawing code the game uses (js/monstertruck.js), so the picture and the live car match.
// Needs node-canvas once: npm i canvas   Then: node tools/render_monstertruck.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { createCanvas } = require(process.env.CANVAS_PATH || 'canvas');
const tmp = path.join(os.tmpdir(), 'monstertruck_draw.mjs'); fs.copyFileSync(path.join(base, 'js', 'monstertruck.js'), tmp);
const { drawMonster } = await import(pathToFileURL(tmp).href);
const COLORS = { 'white': '#ffffff', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#3a3c44', 'brown': '#8a5a3b', 'red': '#e03c3c', 'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6', 'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9' };
const mkCanvas = (w, h) => { const cv = createCanvas(w, h), c = cv.getContext('2d'); if (!c.roundRect) c.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; return [cv, c]; };
const out = path.join(base, 'furniture', 'monstertruck'), docs = path.join(base, 'docs', 'monstertruck'); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(docs, { recursive: true });
const sprite = hex => { const [cv, c] = mkCanvas(288, 384); c.scale(2, 2); drawMonster(c, { x: 72, y: 96, ang: Math.PI / 2, v: 0, spin: 0 }, hex, { still: true }); return cv; };
for (const [name, hex] of Object.entries(COLORS)) {
  const png = sprite(hex).toBuffer('image/png').toString('base64');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="288" height="384" viewBox="0 0 144 192"><ellipse cx="72" cy="104" rx="68" ry="84" fill="#000" fill-opacity=".15"/><image width="144" height="192" xlink:href="data:image/png;base64,${png}"/></svg>`;
  for (const suffix of ['', '~1']) fs.writeFileSync(path.join(out, name + suffix + '.svg'), svg);
  fs.writeFileSync(path.join(docs, name.replace(/ /g, '-') + '.png'), sprite(hex).toBuffer('image/png'));
}
// docs/monstertruck/all-colours.png: every colour, nose down
{ const [cv, c] = mkCanvas(4 * 300, 4 * 392); c.fillStyle = '#4a8c3a'; c.fillRect(0, 0, cv.width, cv.height);
  Object.values(COLORS).forEach((hex, i) => { c.drawImage(sprite(hex), (i % 4) * 300 + 4, Math.floor(i / 4) * 392 + 4); });
  fs.writeFileSync(path.join(docs, 'all-colours.png'), cv.toBuffer('image/png')); }
// docs/monstertruck/in-action.png: doors, tailgate, nitro fire, braking, headlights, hazards (nose to the right)
{ const [cv, c] = mkCanvas(1200, 640); c.fillStyle = '#4a8c3a'; c.fillRect(0, 0, 1200, 320); c.fillStyle = '#23262c'; c.fillRect(0, 320, 1200, 320);
  const truck = (x, y, ang, col, b, o) => drawMonster(c, { x, y, ang, v: 0, spin: 3, ...b }, col, o);
  truck(170, 160, 0, '#e03c3c', {}, {});
  truck(480, 160, 0, '#2bc9d8', {}, { da: [1, 1], tra: 1 });
  truck(800, 160, 0, '#f28a2e', { v: 300, bst: 1 }, { bob: 0.8 });
  truck(1060, 160, 0.3, '#9ee03a', { v: 200 }, { bob: -0.8 });
  truck(170, 480, 0, '#8c52d8', { v: 100, brk: 1 }, { lights: true });
  truck(480, 480, 0, '#f6d43c', {}, { lights: true, hz: true, now: 0 });
  truck(800, 480, 0, '#3166e0', {}, { lights: true, hz: true, now: 400, da: [0.5, 0] });
  fs.writeFileSync(path.join(docs, 'in-action.png'), cv.toBuffer('image/png')); }
console.log('monstertruck: wrote', Object.keys(COLORS).length * 2, 'pictures and the docs/monstertruck previews');
