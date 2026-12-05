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
// Blockhaven - Water floor: swimming, its own animation, ripples and the shimmering surface.
// Everything about water that is not "a floor name" lives here: render.js / player.js / world.js only call in.
import { S } from './state.js';
import * as W from './world.js';
import { TILE } from './config.js';
import { sound } from './audio.js';
import * as Weather from './weather.js';

export const WATER = 'water';
export const SWIM_FACTOR = 0.6;                        // swimming is slower than walking

export const isWaterCell = (cx, cy) => W.world.floors[cx + ',' + cy] === WATER;
export const inWater = (x, y) => { const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE); return isWaterCell(cx, cy) && !Weather.frozenCell(cx, cy); };   // frozen water is walked on, not swum in

/** Called every frame for the player and for each visible remote player (position is all we need, nothing is sent over the network). */
export function tick(e, moving, own) {
  const now = performance.now(), dt = Math.min(0.1, (now - (e._wt || now)) / 1000); e._wt = now;
  const was = !!e.swimming;
  e.swimming = !e.seat && inWater(e.x, e.y);
  let sw = e._sw;
  if (e.swimming && !sw) sw = e._sw = { t: 0, stroke: 0, rip: [], drops: [], bub: [], splT: 0, ripT: 0, bubT: 0 };
  if (!sw) return;
  if (e.swimming && !was) { splash(e, sw, 9); if (own) sound('splash'); }          // plunge in
  if (!e.swimming && was) { splash(e, sw, 5); if (own) sound('splash'); }          // climb out
  sw.t += dt; sw.splT -= dt; sw.ripT -= dt; sw.bubT -= dt;
  if (e.swimming) {
    if (moving) sw.stroke += dt * 7;
    if (moving && sw.splT <= 0) { sw.splT = 0.45; if (own) sound('splash'); for (let i = 0; i < 3; i++) sw.drops.push({ x: e.x + (Math.random() - .5) * 24, y: e.y - 8, vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 50, life: 0.35 + Math.random() * 0.25 }); }
    if (sw.ripT <= 0) { sw.ripT = moving ? 0.2 : 0.85; sw.rip.push({ x: e.x, y: e.y + 3, r: 6, a: moving ? 0.6 : 0.35 }); }
    if (sw.bubT <= 0) { sw.bubT = 0.6 + Math.random() * 0.8; sw.bub.push({ x: e.x + (Math.random() - .5) * 30, y: e.y, r: 1.5 + Math.random() * 2, life: 1.2 }); }
  }
  for (const r of sw.rip) { r.r += 28 * dt; r.a -= 0.55 * dt; } sw.rip = sw.rip.filter(r => r.a > 0);
  for (const d of sw.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; d.life -= dt; } sw.drops = sw.drops.filter(d => d.life > 0);
  for (const b of sw.bub) { b.y -= 16 * dt; b.life -= dt; } sw.bub = sw.bub.filter(b => b.life > 0);
  if (!e.swimming && !sw.rip.length && !sw.drops.length && !sw.bub.length) e._sw = null;
}
function splash(e, sw, n) { for (let i = 0; i < n; i++) sw.drops.push({ x: e.x + (Math.random() - .5) * 20, y: e.y - 4, vx: (Math.random() - .5) * 110, vy: -70 - Math.random() * 70, life: 0.45 + Math.random() * 0.3 }); for (let i = 0; i < 2; i++) sw.rip.push({ x: e.x, y: e.y + 3, r: 4 + i * 6, a: 0.7 }); }

/** Leftover ripples / drops after climbing out (drawn from the normal walking path). */
export function drawTrail(c, e) { if (e._sw) drawFx(c, e._sw); }
function drawFx(c, sw) {
  for (const r of sw.rip) { c.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.4, 0, 0, Math.PI * 2); c.stroke(); }
  for (const b of sw.bub) { c.strokeStyle = `rgba(255,255,255,${Math.min(0.8, b.life)})`; c.lineWidth = 1; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = 'rgba(210,240,255,.9)'; for (const d of sw.drops) { c.beginPath(); c.arc(d.x, d.y, 1.8, 0, Math.PI * 2); c.fill(); }
}

/** The swimmer: head and shoulders above the surface, front-crawl arms, body rolling with each stroke, a wake behind. */
export function drawSwimmer(c, e, img, sc, look) {
  const sw = e._sw; if (!sw || !img) return;
  const k = sc / 0.82, dw = 48 * sc, dh = 64 * sc, moving = !!e.moving;
  drawFx(c, sw);
  const lr = e.dir === 'left' ? -1 : e.dir === 'right' ? 1 : 0;
  if (moving) {                                                  // V-shaped wake trailing behind the swimmer
    const bx = e.dir === 'up' ? 0 : lr * -1, by = e.dir === 'up' ? 1 : e.dir === 'down' ? -1 : 0;
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.4;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(e.x, e.y + 4); c.lineTo(e.x + (bx * 22 + (by ? s * 14 : 0)), e.y + 4 + (by * 12 + (bx ? s * 8 : 0))); c.stroke(); }
  }
  const bob = Math.sin(sw.t * 2.6) * 1.5 + (moving ? Math.sin(sw.stroke * 2) * 1.6 : 0);
  const roll = moving ? Math.sin(sw.stroke) * 0.1 : 0;          // rolls with each stroke
  c.save();
  c.translate(e.x, e.y + 4 + bob); c.rotate(roll + lr * (moving ? 0.1 : 0));
  const WL = -13 * k;
  c.save(); c.beginPath(); c.rect(-34, -80, 68, 80 + WL); c.clip();
  c.drawImage(img, -dw / 2, -dh * 0.89, dw, dh);
  c.restore();
  for (const side of [-1, 1]) {                                  // alternating crawl strokes, or resting on the surface
    const ph = sw.stroke + (side > 0 ? Math.PI : 0), reach = moving ? Math.max(0, Math.sin(ph)) : 0;
    const hx = side * (17 * k + (moving ? Math.cos(ph) * 3 : 0)), hy = WL - 1 - reach * 14 * k + (moving ? 0 : Math.sin(sw.t * 2 + side) * 1.2);
    c.strokeStyle = look.shirt || '#4a6fd8'; c.lineWidth = 6 * k; c.lineCap = 'round';
    c.beginPath(); c.moveTo(side * 12 * k, -21 * k); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = look.skin || '#f1c27d'; c.beginPath(); c.arc(hx, hy, 3.4 * k, 0, Math.PI * 2); c.fill();
    if (reach > 0.85) { c.fillStyle = 'rgba(210,240,255,.9)'; c.beginPath(); c.arc(hx + side * 3, hy + 3, 1.6, 0, Math.PI * 2); c.fill(); }   // drip at the top of the stroke
  }
  c.beginPath(); c.moveTo(-24 * k, WL + 12);                      // water in front of the body with a foam line
  for (let x = -24 * k; x <= 24 * k; x += 4) c.lineTo(x, WL + Math.sin(x * 0.28 + sw.t * 4) * 1.3);
  c.lineTo(24 * k, WL + 12); c.closePath(); c.fillStyle = 'rgba(50,148,226,0.9)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.2; c.beginPath();
  for (let x = -24 * k, f = true; x <= 24 * k; x += 4, f = false) { const y = WL + Math.sin(x * 0.28 + sw.t * 4) * 1.3; if (f) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke(); c.restore();
}

// ---- the animated surface: 8 pre-rendered glint frames, one blit per visible water tile
let frames = null, xs = [], ys = [], cellsVer = -1, cellsWorld = null;
function buildFrames() {
  frames = [];
  for (let f = 0; f < 8; f++) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d');
    g.lineCap = 'round'; g.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      const ph = (f / 8 + r / 3) % 1, y = 8 + r * 15, x0 = ph * 48 - 12;
      g.strokeStyle = `rgba(255,255,255,${0.18 + 0.22 * Math.sin(ph * Math.PI)})`;
      g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + 6, y - 3, x0 + 12, y); g.stroke();
      g.beginPath(); g.moveTo(x0 - 48, y); g.quadraticCurveTo(x0 - 42, y - 3, x0 - 36, y); g.stroke();
    }
    frames.push(cv);
  }
}
export function drawSurface(c, x0, y0, x1, y1, zoom) {
  if (zoom < 0.3) return;                                        // too small to see: skip the work
  if (cellsWorld !== W.world || cellsVer !== W.floorVersion()) {
    cellsWorld = W.world; cellsVer = W.floorVersion(); xs = []; ys = [];
    for (const k in W.world.floors) if (W.world.floors[k] === WATER) { const i = k.indexOf(','); xs.push(+k.slice(0, i)); ys.push(+k.slice(i + 1)); }
  }
  if (!xs.length) return;
  if (!frames) buildFrames();
  const t = Math.floor(performance.now() / 140);
  let n = 0;
  for (let i = 0; i < xs.length && n < 2500; i++) {
    if (Weather.frozenCell(xs[i], ys[i])) continue;                 // frozen over: no glints
    const px = xs[i] * TILE, py = ys[i] * TILE;
    if (px + TILE < x0 || px > x1 || py + TILE < y0 || py > y1) continue;
    c.drawImage(frames[(t + xs[i] * 3 + ys[i] * 5) & 7], px, py, TILE, TILE); n++;
  }
}
