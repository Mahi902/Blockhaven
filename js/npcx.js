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
// Blockhaven - NPCs. An NPC is a furniture folder with npc=1 in info.txt; the piece on the grid is its dock/home,
// Blockhaven - NPC creatures and vehicles: Go-Kart and Lawn Mower (drivable), Crab (roams), Bees (a swarm round its hive).
// Like the cat and the robot, each placed piece has a live body kept here; npc.js and render.js call in.
import { TILE, COLOR_HEX } from './config.js';
import { S } from './state.js';
import * as W from './world.js';
import { catalog } from './catalog.js';
import { sound } from './audio.js';

const live = new Map();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexOf = it => COLOR_HEX[it.color] || '#e03c3c';
export const kindOf = it => { const d = catalog.get(it.type); return d && d.live ? d.kind : ''; };

export function xOf(it) {
  let b = live.get(it.id);
  if (b) return b;
  const c = W.itemCenter(it), st = it.state || (it.state = {});
  let x = c.x, y = c.y, ang = it.rot * Math.PI / 2;
  if (st.hx === Math.round(c.x) && st.hy === Math.round(c.y) && st.px != null) { x = st.px; y = st.py; ang = st.pa || 0; }
  b = { kind: kindOf(it), x, y, ang, v: 0, t: Math.random() * 9, hx: c.x, hy: c.y, driver: false, wait: 1 + Math.random() * 2, tx: x, ty: y, claw: 0, flee: 0, swarm: 0, fx: c.x, fy: c.y, snd: 0, spin: 0, bubble: null, parts: [] };
  live.set(it.id, b);
  return b;
}
export const xDepth = it => { const b = xOf(it); return b.y + (b.driver ? 6 : b.kind === 'bees' ? 4 : 12); };

const blocked = (x, y, r) => x < r || y < r || x > W.world.w * TILE - r || y > W.world.h * TILE - r || W.circleHits(x, y, r);

function park(it, b) {
  const st = it.state || (it.state = {});
  st.px = Math.round(b.x); st.py = Math.round(b.y); st.pa = Math.round(b.ang * 100) / 100; st.hx = Math.round(b.hx); st.hy = Math.round(b.hy);
  W.touch();
}

// ---- driving (kart: sit and steer; mower: walk behind it)
export function driveStart(it) {
  const b = xOf(it); b.driver = true; b.v = 0; b.snd = 0;
  return b;
}
export function driveEnd(it) {
  const b = xOf(it); b.driver = false; b.v = 0; park(it, b);
  const out = [];
  for (const r of [34, 46, 60]) for (let i = 0; i < 8; i++) { const a = b.ang + Math.PI / 2 + i * Math.PI / 4; out.push({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r }); }
  return out.find(p => !blocked(p.x, p.y, 13)) || { x: b.x, y: b.y };
}
export function driveUpdate(it, dt, dx, dy) {
  const b = xOf(it), kart = b.kind === 'kart', max = kart ? 215 : 80, acc = kart ? 430 : 280, R = kart ? 15 : 12;
  if (dx || dy) {
    let da = Math.atan2(dy, dx) - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = (kart ? 4.4 : 7) * dt; b.ang += clamp(da, -turn, turn);
    b.v = Math.min(max, b.v + acc * dt * (Math.abs(da) < 1.2 ? 1 : 0.25));
  } else b.v = Math.max(0, b.v - acc * 0.9 * dt);
  const sp = b.v * dt, nx = b.x + Math.cos(b.ang) * sp, ny = b.y + Math.sin(b.ang) * sp;
  if (!blocked(nx, b.y, R)) b.x = nx; else b.v *= 0.35;
  if (!blocked(b.x, ny, R)) b.y = ny; else b.v *= 0.35;
  b.t += dt; b.snd -= dt; b.spin += dt * (kart ? b.v * 0.2 : 40);
  if (b.v > 8 && b.snd <= 0) { sound('engine'); b.snd = kart ? 0.2 : 0.28; }
  if (!kart && b.v > 6) for (let i = 0; i < 2; i++) b.parts.push({ x: b.x + Math.cos(b.ang + 1.57) * 8, y: b.y + Math.sin(b.ang + 1.57) * 8, vx: Math.cos(b.ang + 1.2 + Math.random() * .8) * 45 + (Math.random() - .5) * 20, vy: -30 - Math.random() * 30, z: 4, l: 0.7 });
  return b;
}

// ---- roaming and swarming
export function xStep(it, b, dt) {
  b.t += dt;
  if (b.bubble && (b.bubble.ttl -= dt) <= 0) b.bubble = null;
  b.parts = b.parts.filter(p => (p.l -= dt) > 0);
  for (const p of b.parts) { p.x += p.vx * dt; p.z += p.vy * dt * -1; p.vy += 120 * dt; p.y += 0; }
  if (b.kind === 'crab') {
    b.claw = Math.max(0, b.claw - dt);
    const tx = b.tx - b.x, ty = b.ty - b.y, d = Math.hypot(tx, ty);
    if (b.flee > 0) { b.flee -= dt; const px = b.x - S.player.x, py = b.y - S.player.y, pd = Math.hypot(px, py) || 1; b.tx = b.x + px / pd * 40; b.ty = b.y + py / pd * 40; }
    if (d > 2) {
      const sp = (b.flee > 0 ? 80 : 24) * dt, nx = b.x + tx / d * sp, ny = b.y + ty / d * sp;
      if (!blocked(nx, ny, 9) && Math.hypot(nx - b.hx, ny - b.hy) < TILE * 3.2) { b.x = nx; b.y = ny; b.moving = 1; } else { b.tx = b.x; b.ty = b.y; b.moving = 0; }
    } else {
      b.moving = 0; b.wait -= dt;
      if (b.wait <= 0) { b.wait = 1.5 + Math.random() * 4; const a = Math.random() * 6.28, r = 20 + Math.random() * 70; b.tx = b.hx + Math.cos(a) * r; b.ty = b.hy + Math.sin(a) * r; }
    }
  } else if (b.kind === 'bees') {
    if (b.swarm > 0) {
      b.swarm -= dt; b.snd -= dt;
      b.fx += (S.player.x - b.fx) * Math.min(1, dt * 2.2); b.fy += (S.player.y - 20 - b.fy) * Math.min(1, dt * 2.2);
      if (b.snd <= 0 && Math.hypot(S.player.x - b.x, S.player.y - b.y) < 260) { sound('buzz'); b.snd = 0.45; }
    } else { b.fx += (b.hx - b.fx) * Math.min(1, dt * 3); b.fy += (b.hy - 14 - b.fy) * Math.min(1, dt * 3); }
  }
}
export function xApi(it) {
  const b = () => xOf(it), st = () => it.state || (it.state = {});
  return {
    get kind() { return b().kind; },
    get name() { return st().name || ''; },
    rename: n => { st().name = String(n || '').trim().slice(0, 16); W.touch(); },
    get driven() { return b().driver; },
    poke: () => {
      const x = b();
      if (x.kind === 'crab') { x.claw = 1.4; x.flee = 2.2; sound('click'); }
      if (x.kind === 'bees') { x.swarm = 5; sound('buzz'); }
    },
  };
}

// ---- drawing
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function drawX(c, it) {
  const b = xOf(it), col = hexOf(it), k = b.kind;
  c.save();
  if (k === 'kart' || k === 'mower') {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(b.x, b.y + 6, k === 'kart' ? 20 : 15, k === 'kart' ? 11 : 9, 0, 0, 7); c.fill();
    c.translate(b.x, b.y); c.rotate(b.ang);
    const dark = '#23262c';
    if (k === 'kart') {
      c.fillStyle = dark;
      for (const [wx, wy] of [[-10, -12], [-10, 8], [9, -12], [9, 8]]) { rr(c, wx - 4, wy, 9, 5, 2); c.fill(); }
      c.fillStyle = '#4a4f58'; rr(c, -19, -5, 6, 10, 2); c.fill();
      c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6; rr(c, -14, -9, 31, 18, 6); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, 6, -6, 9, 12, 3); c.fill();
      c.fillStyle = dark; rr(c, -9, -5, 10, 10, 3); c.fill();
      c.strokeStyle = '#d8dce2'; c.lineWidth = 2; c.beginPath(); c.arc(5, 0, 3.6, 0, 7); c.stroke();
      c.fillStyle = '#fff6c2'; c.beginPath(); c.arc(17, -5, 1.6, 0, 7); c.arc(17, 5, 1.6, 0, 7); c.fill();
      if (b.v > 20) { c.fillStyle = 'rgba(210,210,215,' + Math.min(0.5, b.v / 400) + ')'; c.beginPath(); c.arc(-22 - Math.random() * 5, (Math.random() - .5) * 4, 2.5 + Math.random() * 2, 0, 7); c.fill(); }
    } else {
      c.strokeStyle = '#8b8f96'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-9, -6); c.lineTo(-27, -8); c.moveTo(-9, 6); c.lineTo(-27, 8); c.moveTo(-27, -8); c.lineTo(-27, 8); c.stroke();
      c.fillStyle = dark;
      for (const [wx, wy] of [[-7, -12], [-7, 8], [6, -12], [6, 8]]) { rr(c, wx - 3.5, wy, 7, 4, 1.5); c.fill(); }
      c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6; rr(c, -10, -9, 22, 18, 5); c.fill(); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(1, 0, 6, 0, 7); c.fill();
      c.strokeStyle = b.v > 4 ? '#e8ecf2' : '#8b8f96'; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i < 2; i++) { const a = b.spin + i * Math.PI; c.moveTo(1 + Math.cos(a) * 5.5, Math.sin(a) * 5.5); c.lineTo(1 - Math.cos(a) * 5.5, -Math.sin(a) * 5.5); } c.stroke();
      c.fillStyle = dark; rr(c, 8, 8, 6, 5, 1.5); c.fill();
    }
    c.restore();
    if (k === 'mower') { c.fillStyle = '#6cc04a'; for (const p of b.parts) { c.globalAlpha = Math.max(0, p.l / 0.7); c.fillRect(p.x, p.y - p.z, 2.2, 2.2); } c.globalAlpha = 1; }
    return;
  }
  const t = b.t;
  if (k === 'crab') {
    c.translate(b.x, b.y);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 4, 13, 4, 0, 0, 7); c.fill();
    const walk = b.moving ? Math.sin(t * 16) * 2 : 0, up = b.claw > 0;
    c.strokeStyle = shade(col, -0.35); c.lineWidth = 1.8; c.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 5, -1 + i * 2); c.lineTo(s * (11 + i), 2 + i * 2 + (i % 2 ? walk : -walk)); c.stroke(); }
    c.fillStyle = col; c.strokeStyle = shade(col, -0.45); c.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      const cx = s * 13, cy = up ? -12 + Math.sin(t * 30) * 1.4 : -5;
      c.beginPath(); c.moveTo(s * 6, -3); c.lineTo(cx, cy); c.stroke();
      c.beginPath(); c.arc(cx, cy, 3.8, 0, 7); c.fill(); c.stroke();
      c.fillStyle = shade(col, -0.45); c.beginPath(); c.moveTo(cx, cy - 1); c.lineTo(cx + s * 3.6, cy - (up ? 5 : 1)); c.lineTo(cx + s * 4, cy + 1); c.fill(); c.fillStyle = col;
    }
    c.beginPath(); c.ellipse(0, -2, 10, 6.5, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3.4, -6); c.lineTo(s * 3.6, -10); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 3.6, -10.5, 1.7, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(s * 3.6, -10.5, .8, 0, 7); c.fill(); }
    c.restore(); return;
  }
  if (k === 'bees') {
    c.translate(b.x, b.y);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 3, 15, 5, 0, 0, 7); c.fill();
    const base = shade(col, 0.1), dk = shade(col, -0.4);
    c.fillStyle = base; c.strokeStyle = dk; c.lineWidth = 1.4;
    for (const [y, w, h] of [[-1, 15, 6.5], [-7, 13, 5.5], [-12.5, 10.5, 4.8], [-17, 7, 3.6]]) { c.beginPath(); c.ellipse(0, y, w, h, 0, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#2a1c12'; c.beginPath(); c.ellipse(0, 0, 4, 3, 0, 0, 7); c.fill();
    c.restore(); c.save();
    const mix = Math.min(1, Math.max(0, b.swarm) * 1.2), cx = b.x + (b.fx - b.x) * mix, cy = b.y - 12 + (b.fy - b.y + 12) * mix;
    for (let i = 0; i < 7; i++) {
      const ph = i * 1.7 + 0.5, r = 12 + (i % 3) * 5 + (mix ? 8 : 0), sp = mix ? 5.5 : 2.2;
      const x = cx + Math.cos(t * sp + ph) * r + Math.sin(t * 3.1 + ph) * 3, y = cy + Math.sin(t * sp * 1.3 + ph) * r * 0.55 + Math.cos(t * 4 + ph) * 2;
      const wing = Math.sin(t * 60 + i) * 1.6;
      c.fillStyle = 'rgba(235,245,255,.75)'; c.beginPath(); c.ellipse(x - 1, y - 3 - wing * .3, 2.8, 1.5 + Math.abs(wing) * .3, -0.5, 0, 7); c.ellipse(x + 2, y - 3 - wing * .3, 2.8, 1.5 + Math.abs(wing) * .3, 0.5, 0, 7); c.fill();
      c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(x, y, 3.6, 2.4, 0, 0, 7); c.fill();
      c.fillStyle = '#1a1a1a'; c.fillRect(x - 1.8, y - 2.2, 1.1, 4.4); c.fillRect(x + 0.4, y - 2.2, 1.1, 4.4);
      c.beginPath(); c.arc(x + 3.6, y, 1.3, 0, 7); c.fill();
    }
  }
  c.restore();
}
function shade(hex, f) {
  const n = parseInt(String(hex).slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return 'rgb(' + m(r) + ',' + m(g) + ',' + m(bl) + ')';
}
