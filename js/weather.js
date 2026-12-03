// Blockhaven - weather. Purely decorative, chosen by hand (never automatic) and synced in multiplayer by multiplayer.js.
// sunny | rain | autumn | lateautumn | spring | winter
// Rain: slippery. Winter: snow piles up on floors (not inside rooms), water freezes, outside you shiver, you leave footprints.
import { S } from './state.js';
import * as W from './world.js';
import { TILE } from './config.js';

export const TYPES = ['sunny', 'rain', 'autumn', 'lateautumn', 'spring', 'winter'];
export const LABEL = { sunny: 'Sunny', rain: 'Rain', autumn: 'Autumn', lateautumn: 'Late autumn', spring: 'Spring', winter: 'Winter' };

export function set(v) {
  v = TYPES.includes(v) ? v : 'sunny';
  if (S.weather === v) return;
  S.weather = v;
  document.dispatchEvent(new CustomEvent('bh-weather'));
}
export const get = () => S.weather || 'sunny';

// ---- slow-moving levels: snow depth on floors and ice on water (0..1)
let snow = 0, ice = 0, lastT = 0, fcount = 0;
export const frozen = () => ice > 0.6;

// ---- which cells are inside a room (rebuilt only when the world changes)
let roomKey = null, roomVer = -1, roomCells = new Set();
function rooms() {
  if (roomKey !== W.world || roomVer !== W.version || fcount !== W.world.rooms.length) {
    roomKey = W.world; roomVer = W.version; fcount = W.world.rooms.length; roomCells = new Set();
    for (const r of W.world.rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) roomCells.add(x + ',' + y);
  }
  return roomCells;
}
const inRoom = (x, y) => rooms().has(Math.floor(x / TILE) + ',' + Math.floor(y / TILE));
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// ---- cold / shiver (works for any entity with x, y: you and the other players)
const UNDIES = '#f1f5f9';
export const undressed = L => !!L && !!L.shirt && String(L.shirt).toLowerCase() === String(L.skin).toLowerCase() && String(L.pants).toLowerCase() === UNDIES;
export function cold(e) {
  if (get() !== 'winter' || !e) return false;
  if (e.swimming || (e.seat && e.seat.scrub)) return true;        // wet / unclothed: in water or in the shower
  if (undressed(e.look)) return true;                              // clothes in the washing machine (shirt = skin, pants = undies)
  return !inRoom(e.x, e.y);
}
export function jitter(e) {
  if (!cold(e)) return 0;
  return Math.sin(performance.now() / 22 + (e.x || 0)) * 1.3;
}

// ---- slippery: rain everywhere, and the ice
export function slippery(x, y) {
  if (get() === 'rain') return true;
  if (frozen() && W.world.floors[Math.floor(x / TILE) + ',' + Math.floor(y / TILE)] === 'water') return true;
  return false;
}

// ---- footprints in the snow
const prints = [];
function stamp(e) {
  const dx = e.x - (e._fx ?? e.x), dy = e.y - (e._fy ?? e.y);
  if (e._fx === undefined) { e._fx = e.x; e._fy = e.y; return; }
  if (Math.hypot(dx, dy) < 15) return;
  const cx = Math.floor(e.x / TILE), cy = Math.floor(e.y / TILE), fl = W.world.floors[cx + ',' + cy];
  const a = Math.atan2(dy, dx);
  e._fx = e.x; e._fy = e.y; e._fs = !e._fs;
  if (!fl || fl === 'water' || inRoom(e.x, e.y) || snow < 0.3) return;
  const side = e._fs ? 1 : -1;
  prints.push({ x: e.x - Math.sin(a) * 5 * side, y: e.y + 8 + Math.cos(a) * 3 * side, a: 1 });
  if (prints.length > 400) prints.shift();
}

// ---- per-frame update (called from render)
export function tick() {
  const now = performance.now(), dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
  const w = get();
  snow += ((w === 'winter' ? 1 : 0) - snow) * Math.min(1, dt * (w === 'winter' ? 0.07 : 0.35));   // piles up over about 40 s, melts in a few seconds
  ice += ((w === 'winter' ? 1 : 0) - ice) * Math.min(1, dt * (w === 'winter' ? 0.12 : 0.3));
  if (snow < 0.003) snow = 0; if (ice < 0.003) ice = 0;
  if (snow > 0.2) {
    if (S.player.moving) stamp(S.player); else S.player._fx = undefined;
    for (const r of S.remote) if (r.mv) stamp(r); else r._fx = undefined;
  }
  for (let i = prints.length - 1; i >= 0; i--) { prints[i].a -= dt / (w === 'winter' ? 70 : 6); if (prints[i].a <= 0) prints.splice(i, 1); }
  // how cold the screen feels: smooth, so the blue tint fades in and out
  const c = cold(S.player) ? 1 : 0; shiverK += (c - shiverK) * Math.min(1, dt * 2.5);
}
let shiverK = 0;

// ---- ground layer, drawn into the WebGL layer between floors and furniture: (g = PIXI.Graphics, visible world rect)
let gKey = '', gWorld = null;
export function drawGround(g, x0, y0, x1, y1) {
  const cx0 = Math.max(0, Math.floor(x0 / TILE)), cy0 = Math.max(0, Math.floor(y0 / TILE)), cx1 = Math.floor(x1 / TILE), cy1 = Math.floor(y1 / TILE);
  const key = [Math.round(snow * 50), Math.round(ice * 50), cx0, cy0, cx1, cy1, W.floorVersion(), W.version, prints.length, prints.length ? Math.floor(prints[0].a * 12) : 0, prints.length ? Math.round(prints[prints.length - 1].x) : 0].join('|');
  if (key === gKey && W.world === gWorld) return;               // nothing changed: the layer keeps what it drew
  gKey = key; gWorld = W.world; g.clear();
  if (!snow && !ice) return;
  const fl = W.world.floors, rc = rooms();
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const name = fl[cx + ',' + cy]; if (!name) continue;
    const px = cx * TILE, py = cy * TILE, h = hash(cx, cy);
    if (name === 'water') {                                   // ice: pale glassy sheet with a couple of cracks
      if (!ice) continue;
      g.beginFill(0xcfeaff, 0.78 * ice); g.drawRect(px, py, TILE, TILE); g.endFill();
      g.beginFill(0xffffff, 0.22 * ice); g.drawRect(px + 3, py + 3, TILE * 0.55, 5); g.endFill();
      g.lineStyle(1.2, 0xffffff, 0.55 * ice);
      g.moveTo(px + h * TILE, py); g.lineTo(px + TILE * 0.5, py + TILE * 0.45); g.lineTo(px + (1 - h) * TILE, py + TILE);
      g.moveTo(px + TILE * 0.5, py + TILE * 0.45); g.lineTo(px + TILE, py + TILE * 0.3 + h * 8);
      g.lineStyle(0);
      continue;
    }
    if (!snow || rc.has(cx + ',' + cy)) continue;               // snow only lies on floors that are outside rooms
    g.beginFill(0xe8f1fb, 0.92 * snow); g.drawRect(px, py, TILE, TILE); g.endFill();
    g.beginFill(0xffffff, 0.95 * snow);                           // soft mounds
    g.drawEllipse(px + TILE * (0.25 + h * 0.2), py + TILE * 0.3, TILE * 0.3, TILE * 0.16);
    g.drawEllipse(px + TILE * (0.6 - h * 0.15), py + TILE * 0.68, TILE * 0.32, TILE * 0.17);
    g.endFill();
    g.beginFill(0xa9c3e0, 0.35 * snow); g.drawRect(px, py + TILE - 3, TILE, 3); g.endFill();   // shaded lower edge of the pile
  }
  if (snow > 0.2) {
    for (const p of prints) {
      g.beginFill(0x8aa5c8, 0.5 * Math.min(1, p.a * 1.5) * Math.min(1, snow * 1.3));
      g.drawEllipse(p.x, p.y, 3.2, 5); g.endFill();
    }
  }
}

// ---- 2D fallback (only used if WebGL is not available)
export function drawGround2D(c, x0, y0, x1, y1) {
  if (!snow && !ice) return;
  const cx0 = Math.max(0, Math.floor(x0 / TILE)), cy0 = Math.max(0, Math.floor(y0 / TILE)), cx1 = Math.floor(x1 / TILE), cy1 = Math.floor(y1 / TILE);
  const fl = W.world.floors, rc = rooms();
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const name = fl[cx + ',' + cy]; if (!name) continue;
    if (name === 'water') { if (ice) { c.fillStyle = `rgba(207,234,255,${0.78 * ice})`; c.fillRect(cx * TILE, cy * TILE, TILE, TILE); } continue; }
    if (snow && !rc.has(cx + ',' + cy)) { c.fillStyle = `rgba(236,244,252,${0.92 * snow})`; c.fillRect(cx * TILE, cy * TILE, TILE, TILE); }
  }
  if (snow > 0.2) { c.fillStyle = `rgba(138,165,200,${0.5 * snow})`; for (const p of prints) { c.beginPath(); c.ellipse(p.x, p.y, 3.2, 5, 0, 0, 7); c.fill(); } }
}

// ---- screen-space weather: falling things, tint, breath
const COUNT = { rain: 150, autumn: 38, lateautumn: 26, spring: 44, winter: 120 };
let parts = [], partsFor = '', puffs = [], puffT = 0, ripples = [];
const LEAF = ['#d9541e', '#e8892b', '#c23b22', '#f0b13a'], LATE = ['#8a5a2b', '#6b4a2a', '#a07040', '#7c6a55'], PETAL = ['#ffd1e3', '#ffe4ee', '#fff', '#f9b6d2'];
function spawn(type, w, h, anywhere) {
  const p = { x: Math.random() * (w + 80) - 40, y: anywhere ? Math.random() * h : -20 - Math.random() * 40, r: Math.random(), ph: Math.random() * 6.28 };
  if (type === 'rain') { p.vy = 620 + Math.random() * 260; p.vx = -90; p.len = 12 + Math.random() * 10; }
  else if (type === 'winter') { p.vy = 40 + Math.random() * 60; p.vx = 0; p.s = 1.4 + Math.random() * 2.2; }
  else { p.vy = 38 + Math.random() * 50; p.vx = 0; p.s = 3 + Math.random() * 3; p.col = (type === 'autumn' ? LEAF : type === 'lateautumn' ? LATE : PETAL)[Math.floor(Math.random() * 4)]; }
  return p;
}
const TINT = { rain: 'rgba(52,72,110,.16)', autumn: 'rgba(255,150,50,.07)', lateautumn: 'rgba(110,100,105,.16)', spring: 'rgba(160,255,180,.05)', winter: 'rgba(160,200,255,.10)' };

export function drawOverlay(c, dpr) {
  const w = get(), V = S.view, z = S.camera.zoom;
  if (w === 'sunny' && !shiverK) { parts.length = 0; puffs.length = 0; ripples.length = 0; return; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dt = Math.min(0.05, 1 / 60), t = performance.now() / 1000;
  if (TINT[w]) { c.fillStyle = TINT[w]; c.fillRect(0, 0, V.w, V.h); }
  if (shiverK > 0.01) { c.fillStyle = `rgba(70,120,255,${0.13 * shiverK})`; c.fillRect(0, 0, V.w, V.h); }   // screen turns slightly blue while you are freezing
  if (partsFor !== w) { partsFor = w; parts = []; }
  const want = COUNT[w] || 0, area = Math.min(1.6, (V.w * V.h) / (900 * 600));
  const n = Math.round(want * area);
  while (parts.length < n) parts.push(spawn(w, V.w, V.h, true));
  if (parts.length > n) parts.length = n;
  c.save();
  if (w === 'rain') {
    c.strokeStyle = 'rgba(190,215,255,.55)'; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > V.h + 20) { Object.assign(p, spawn(w, V.w, V.h, false)); if (Math.random() < 0.18) ripples.push({ x: Math.random() * V.w, y: V.h * (0.25 + Math.random() * 0.7), r: 2, a: 0.5 }); }
      c.moveTo(p.x, p.y); c.lineTo(p.x + p.vx * 0.018, p.y - p.len);
    }
    c.stroke();
    c.lineWidth = 1;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.r += 40 * dt; r.a -= dt * 1.4;
      if (r.a <= 0) { ripples.splice(i, 1); continue; }
      c.strokeStyle = `rgba(210,230,255,${r.a})`; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.4, 0, 0, 7); c.stroke();
    }
  } else if (w === 'winter') {
    c.fillStyle = 'rgba(255,255,255,.88)';
    for (const p of parts) {
      p.y += p.vy * dt; p.x += Math.sin(t * 1.3 + p.ph) * 18 * dt + 8 * dt;
      if (p.y > V.h + 10) Object.assign(p, spawn(w, V.w, V.h, false));
      c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill();
    }
  } else if (w === 'autumn' || w === 'lateautumn' || w === 'spring') {
    for (const p of parts) {
      p.y += p.vy * dt; p.x += Math.sin(t * 1.6 + p.ph) * 34 * dt + (w === 'spring' ? 14 : 22) * dt;
      if (p.y > V.h + 14 || p.x > V.w + 50) Object.assign(p, spawn(w, V.w, V.h, false));
      c.save(); c.translate(p.x, p.y); c.rotate(t * (1 + p.r * 2) + p.ph); c.fillStyle = p.col;
      c.beginPath(); c.ellipse(0, 0, p.s, p.s * (w === 'spring' ? 0.62 : 0.5), 0, 0, 7); c.fill();
      if (w !== 'spring') { c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-p.s, 0); c.lineTo(p.s, 0); c.stroke(); }
      c.restore();
    }
  }
  // breath clouds while you are cold
  if (cold(S.player)) {
    puffT -= dt; if (puffT <= 0) { puffT = 1.1; puffs.push({ x: S.player.x + (S.player.dir === 'left' ? -8 : S.player.dir === 'right' ? 8 : 0), y: S.player.y - 38, a: 0.7, r: 3 }); }
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.r += 10 * dt; p.y -= 12 * dt; p.a -= dt * 0.9;
    if (p.a <= 0) { puffs.splice(i, 1); continue; }
    const sx = V.w / 2 + (p.x - S.camera.x) * z, sy = V.h / 2 + (p.y - S.camera.y) * z;
    c.fillStyle = `rgba(255,255,255,${p.a})`; c.beginPath(); c.arc(sx, sy, p.r * z, 0, 7); c.fill();
  }
  c.restore();
}
