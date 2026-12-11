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
// Blockhaven - weather. Purely decorative, chosen by hand (never automatic) and synced in multiplayer by multiplayer.js.
// sunny | rain | autumn | lateautumn | spring | winter
// Rain: slippery. Winter: snow piles up on open floors, water freezes, outside you shiver, you leave footprints.
// Autumn / late autumn / spring: leaf (petal) piles on open floors that scatter when walked over. Spring also has wind.
// A room only shelters you from weather if it has a roof (a ceiling). Rooms without one get rained / snowed on.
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
export const frozenCell = (cx, cy) => ice > 0.6 && !shelteredCell(cx, cy) && !litCell(cx, cy);   // a roofed room, or a light, keeps its water liquid

// ---- which cells are inside a room (rebuilt only when the world changes)
let roomKey = null, roomVer = -1, roomCells = new Set(), anyRoom = new Set();
function rooms() {   // cells of rooms that have a roof: only those are sheltered
  if (roomKey !== W.world || roomVer !== W.version || fcount !== W.world.rooms.length) {
    roomKey = W.world; roomVer = W.version; fcount = W.world.rooms.length; roomCells = new Set(); anyRoom = new Set();
    for (const r of W.world.rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { anyRoom.add(x + ',' + y); if (r.ceiling) roomCells.add(x + ',' + y); }
  }
  return roomCells;
}
const shelteredCell = (cx, cy) => rooms().has(cx + ',' + cy);
const anyRoomCell = (cx, cy) => { rooms(); return anyRoom.has(cx + ',' + cy); };
const groundAt = (cx, cy) => { const f = W.world.floors[cx + ',' + cy]; return f || (cx >= 0 && cy >= 0 && cx < W.world.w && cy < W.world.h ? 'ground' : null); };   // no floor set still counts as a floor (bare ground), as long as it is inside the world
const sheltered = (x, y) => shelteredCell(Math.floor(x / TILE), Math.floor(y / TILE));
export const isSheltered = e => !!e && sheltered(e.x, e.y);
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// ---- cold / shiver (works for any entity with x, y: you and the other players)
const UNDIES = '#f1f5f9';
export const undressed = L => !!L && !!L.shirt && String(L.shirt).toLowerCase() === String(L.skin).toLowerCase() && String(L.pants).toLowerCase() === UNDIES;
// Winter warmth is three points: clothes (1), being in a room (1), the room having a roof (1). Light near you is all three at once.
// Cold level = 3 - points: 0 none, 1 slight, 2 medium, 3 very cold. Only in winter.
let zones = [], zKey = '', zT = 0;
function lightZones() {                // every piece of furniture glowing right now, with its reach (winter only)
  const now = performance.now(); if (now - zT < 150) return zones; zT = now;
  zones = []; if (get() !== 'winter') { zKey = ''; return zones; }
  const dn = Date.now();
  for (const it of W.funcItems()) {
    const st = it.state; if (!st) continue;
    const g = st.glow || st._glow; if (!g || (g.until && dn > g.until)) continue;
    const c = W.itemCenter(it); zones.push({ x: c.x, y: c.y, r: Math.max(1, g.r) * TILE });
  }
  zKey = zones.map(z => (z.x | 0) + ',' + (z.y | 0) + ',' + (z.r | 0)).join(';'); return zones;
}
const litPoint = (x, y) => { for (const z of lightZones()) if (Math.hypot(z.x - x, z.y - y) <= z.r) return true; return false; };
const litCell = (cx, cy) => litPoint(cx * TILE + TILE / 2, cy * TILE + TILE / 2);
const lit = e => litPoint(e.x, e.y);   // standing near a light
export function coldLevel(e) {
  if (get() !== 'winter' || !e) return 0;
  if (lit(e)) return 0;
  const clothes = !(e.swimming || (e.seat && e.seat.scrub)) && !undressed(e.look);   // water / shower / clothes in the washer = no clothes
  const cx = Math.floor(e.x / TILE), cy = Math.floor(e.y / TILE);
  const room = anyRoomCell(cx, cy), roof = shelteredCell(cx, cy);
  return 3 - ((clothes ? 1 : 0) + (room ? 1 : 0) + (roof ? 1 : 0));
}
export const cold = e => coldLevel(e) > 0;
export function jitter(e) {
  const l = coldLevel(e); if (!l) return 0;
  return Math.sin(performance.now() / 22 + (e.x || 0)) * (0.5 * l);
}

// ---- slippery: rain everywhere, and the ice
export function slippery(x, y) {
  const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
  if (get() === 'rain') return !shelteredCell(cx, cy);
  if (W.world.floors[cx + ',' + cy] === 'water' && frozenCell(cx, cy)) return true;
  return false;
}


// ---- wind (spring only). Gusts come and go; after 6-10 gusts the direction changes. Mostly weak breezes.
// strength: 0 calm, 1 breeze (nothing but leaves), 2 normal (pulls you, you stay), 3 high (moves you a little), 4 max
export const hooks = { auth: () => true, send: () => {} };   // multiplayer.js: only the host runs the wind and tells the others
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [.707, .707], [-.707, .707], [.707, -.707], [-.707, -.707]];
const wind = { dx: 1, dy: 0, s: 0, es: 0, blows: 0, limit: 8, phase: 'lull', t: 2, ox: 0, oy: 0, ax: 0, ay: 0 };
const rnd = (a, b) => a + Math.random() * (b - a);
const pushPx = es => es <= 2 ? 0 : es <= 3 ? (es - 2) * 34 : 34 + (es - 3) * 46;          // px/s you are actually moved
const driftPx = es => [0, 30, 75, 140, 230][Math.min(4, Math.round(es))];                   // px/s falling leaves and petals are blown
function pickStrength() { const r = Math.random(); return r < 0.56 ? 1 : r < 0.83 ? 2 : r < 0.95 ? 3 : 4; }
function announce() { hooks.send({ dx: wind.dx, dy: wind.dy, s: wind.s, ox: wind.ox, oy: wind.oy, blows: wind.blows }); }
export function applyWind(w) {                      // from the host (or from our own generator)
  if (!w) return;
  wind.dx = w.dx; wind.dy = w.dy; wind.s = w.s;
  if (w.ox !== wind.ox || w.oy !== wind.oy) { wind.ax += wind.ox - w.ox; wind.ay += wind.oy - w.oy; wind.ox = w.ox; wind.oy = w.oy; pileVer++; }   // the whole pile pattern slides one step downwind
}
export const windSnap = () => ({ dx: wind.dx, dy: wind.dy, s: wind.s, ox: wind.ox, oy: wind.oy });
export function restoreWind(w) { if (w) { applyWind(w); wind.ax = wind.ay = 0; wind.es = w.s; } }
function tickWind(dt) {
  const sp = get() === 'spring';
  if (sp && hooks.auth()) {
    wind.t -= dt;
    if (wind.t <= 0) {
      if (wind.phase === 'gust') { wind.phase = 'lull'; wind.s = 0; wind.t = Math.random() < 0.25 ? rnd(6, 14) : rnd(1.5, 4); }
      else {
        wind.phase = 'gust'; wind.blows++;
        if (wind.blows > wind.limit) {               // 6-10 blows, then a new direction
          let d; do { d = DIRS[Math.floor(Math.random() * DIRS.length)]; } while (d[0] === wind.dx && d[1] === wind.dy);
          wind.dx = d[0]; wind.dy = d[1]; wind.blows = 1; wind.limit = 6 + Math.floor(Math.random() * 5);
        }
        wind.s = pickStrength(); wind.t = rnd(2.5, 5);
        if (wind.s >= 2) { const st = wind.s >= 4 ? 2 : 1; wind.ox += Math.round(wind.dx) * st; wind.oy += Math.round(wind.dy) * st; wind.ax -= Math.round(wind.dx) * st; wind.ay -= Math.round(wind.dy) * st; pileVer++; }
      }
      announce();
    }
  } else if (!sp) wind.s = 0;
  wind.es += (wind.s - wind.es) * Math.min(1, dt * 2.2);
  if (wind.es < 0.01) wind.es = 0;
  wind.ax *= 1 - Math.min(1, dt * 4); wind.ay *= 1 - Math.min(1, dt * 4);
  if (Math.abs(wind.ax) < 0.01) wind.ax = 0; if (Math.abs(wind.ay) < 0.01) wind.ay = 0;
}
/** Movement the wind adds to a player standing in the open (high and max wind only). */
export function windForce(e) {
  if (get() !== 'spring' || e.seat || e.swimming || sheltered(e.x, e.y)) return null;
  const f = pushPx(wind.es); if (f < 1) return null;
  return { x: wind.dx * f, y: wind.dy * f };
}
/** Normal wind: it pulls on you (speed with / against it) but you stay where you are. */
export function pull(e, mx, my) {
  if (get() !== 'spring' || wind.es < 1.2 || sheltered(e.x, e.y)) return 1;
  return 1 + 0.2 * Math.min(1, wind.es / 2) * (mx * wind.dx + my * wind.dy);
}
/** Lean (radians) while the wind pulls at you. */
export function lean(e) {
  if (get() !== 'spring' || wind.es < 1.5 || e.seat || sheltered(e.x, e.y)) return 0;
  return wind.dx * Math.min(1, (wind.es - 1) / 3) * 0.17 + Math.sin(performance.now() / 160) * 0.012 * wind.es;
}

// ---- leaf piles: where they are is a pure function of the cell (and how far the wind has slid the pattern), so everyone sees the same piles
let leaf = 0, pileVer = 0, lastW = '';
const gone = new Map(), flying = [];            // scattered piles (by pattern cell) and the leaves in the air
const PILE_W = { autumn: 1, lateautumn: 0.7, spring: 0.5 };
const PAL = { autumn: [0xd9541e, 0xe8892b, 0xc23b22, 0xf0b13a], lateautumn: [0x8a5a2b, 0x6b4a2a, 0xa07040, 0x7c6a55], spring: [0xffd1e3, 0xffe4ee, 0xffffff, 0xf9b6d2] };
const pileHash = (px, py) => hash(px * 7 + 13, py * 11 + 5);
function pileAt(cx, cy) {
  if (!leaf) return null;
  const px = cx - wind.ox, py = cy - wind.oy, h = pileHash(px, py);
  if (h > 0.3 * leaf) return null;
  if (gone.has(px + ',' + py)) return null;
  const f = groundAt(cx, cy); if (!f || f === 'water' || shelteredCell(cx, cy)) return null;
  return { px, py, h };
}
function scatter(e) {
  const cx = Math.floor(e.x / TILE), cy = Math.floor(e.y / TILE), p = pileAt(cx, cy); if (!p) return;
  gone.set(p.px + ',' + p.py, performance.now()); pileVer++;
  const pal = PAL[get()] || PAL.autumn;
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * 6.28, v = 40 + Math.random() * 90;
    flying.push({ x: cx * TILE + TILE * (0.2 + Math.random() * 0.6), y: cy * TILE + TILE * (0.2 + Math.random() * 0.6), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, z: 0, vz: 60 + Math.random() * 90, r: Math.random() * 6, life: 1.1 + Math.random() * 0.6, max: 1.7, col: pal[i & 3] });
  }
}

// ---- footprints in the snow
const prints = [];
function stamp(e) {
  const dx = e.x - (e._fx ?? e.x), dy = e.y - (e._fy ?? e.y);
  if (e._fx === undefined) { e._fx = e.x; e._fy = e.y; return; }
  if (Math.hypot(dx, dy) < 15) return;
  const cx = Math.floor(e.x / TILE), cy = Math.floor(e.y / TILE), fl = groundAt(cx, cy);
  const a = Math.atan2(dy, dx);
  e._fx = e.x; e._fy = e.y; e._fs = !e._fs;
  if (!fl || fl === 'water' || sheltered(e.x, e.y) || snow < 0.3 || litPoint(e.x, e.y)) return;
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
  const lt = PILE_W[w] || 0, lk = leaf;
  leaf += (lt - leaf) * Math.min(1, dt * (lt ? 0.06 : 0.4)); if (leaf < 0.004) leaf = 0;
  if (Math.round(leaf * 30) !== Math.round(lk * 30)) pileVer++;
  if (w !== lastW) { lastW = w; if (!lt) gone.clear(); }
  tickWind(dt);
  if (leaf > 0.05) {
    const moving = [S.player.moving ? S.player : null, ...S.remote.filter(r => r.mv)];
    for (const e of moving) if (e) scatter(e);
    for (const [k, t] of gone) if (now - t > 50000) { gone.delete(k); pileVer++; }   // after a while the leaves have gathered again
  }
  const dr = driftPx(wind.es);
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i]; f.life -= dt; if (f.life <= 0) { flying.splice(i, 1); continue; }
    f.x += (f.vx + wind.dx * dr) * dt; f.y += (f.vy + wind.dy * dr) * dt; f.vx *= 1 - dt * 1.5; f.vy *= 1 - dt * 1.5; f.z += f.vz * dt; f.vz -= 220 * dt; if (f.z < 0) { f.z = 0; f.vz = 0; }
  }
  if (snow > 0.2) {
    if (S.player.moving) stamp(S.player); else S.player._fx = undefined;
    for (const r of S.remote) if (r.mv) stamp(r); else r._fx = undefined;
  }
  for (let i = prints.length - 1; i >= 0; i--) { prints[i].a -= dt / (w === 'winter' ? 70 : 6); if (prints[i].a <= 0) prints.splice(i, 1); }
  // how cold the screen feels: smooth, so the blue tint fades in and out
  const c = coldLevel(S.player); shiverK += (c - shiverK) * Math.min(1, dt * 2.5);   // 0..3, smoothed so the tint fades
  shelterK += ((isSheltered(S.player) ? 1 : 0) - shelterK) * Math.min(1, dt * 3);   // under a roof the falling stuff fades from view
}
let shiverK = 0, shelterK = 0;

// ---- ground layer, drawn into the WebGL layer between floors and furniture: (g = PIXI.Graphics, visible world rect)
let gKey = '', gWorld = null;
export function drawGround(g, x0, y0, x1, y1) {
  const cx0 = Math.max(0, Math.floor(x0 / TILE)), cy0 = Math.max(0, Math.floor(y0 / TILE)), cx1 = Math.floor(x1 / TILE), cy1 = Math.floor(y1 / TILE);
  const key = [Math.round(snow * 50), Math.round(ice * 50), cx0, cy0, cx1, cy1, W.floorVersion(), W.version, prints.length, prints.length ? Math.floor(prints[0].a * 12) : 0, prints.length ? Math.round(prints[prints.length - 1].x) : 0, pileVer, Math.round(wind.ax * 8), Math.round(wind.ay * 8), get(), (lightZones(), zKey)].join('|');
  if (key === gKey && W.world === gWorld) return;               // nothing changed: the layer keeps what it drew
  gKey = key; gWorld = W.world; g.clear();
  if (!snow && !ice && !leaf) return;
  const fl = W.world.floors, rc = rooms();
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const name = groundAt(cx, cy); if (!name) continue;
    const px = cx * TILE, py = cy * TILE, h = hash(cx, cy);
    if (leaf && name !== 'water') {
      const pl = pileAt(cx, cy);
      if (pl) {
        const pal = PAL[get()] || PAL.autumn, ox = px + wind.ax * TILE, oy = py + wind.ay * TILE, n = 11 + Math.floor(pl.h * 20);
        for (let i = 0; i < n; i++) {
          const a = hash(pl.px * 31 + i * 7, pl.py * 17 + i * 3), b = hash(pl.px * 13 + i * 5, pl.py * 29 + i * 11), d = Math.hypot(a - .5, b - .5);
          if (d > 0.5) continue;
          g.beginFill(pal[(i * 7 + pl.px) & 3 & (pal.length - 1)], 0.95 * Math.min(1, leaf * 3));
          g.drawEllipse(ox + TILE * (0.12 + a * 0.76), oy + TILE * (0.18 + b * 0.68), 3.2 + a * 3, 2.1 + b * 1.6); g.endFill();
        }
      }
    }
    if (name === 'water') {                                   // ice: pale glassy sheet with a couple of cracks
      if (!ice || shelteredCell(cx, cy) || litCell(cx, cy)) continue;
      g.beginFill(0xcfeaff, 0.78 * ice); g.drawRect(px, py, TILE, TILE); g.endFill();
      g.beginFill(0xffffff, 0.22 * ice); g.drawRect(px + 3, py + 3, TILE * 0.55, 5); g.endFill();
      g.lineStyle(1.2, 0xffffff, 0.55 * ice);
      g.moveTo(px + h * TILE, py); g.lineTo(px + TILE * 0.5, py + TILE * 0.45); g.lineTo(px + (1 - h) * TILE, py + TILE);
      g.moveTo(px + TILE * 0.5, py + TILE * 0.45); g.lineTo(px + TILE, py + TILE * 0.3 + h * 8);
      g.lineStyle(0);
      continue;
    }
    if (!snow || rc.has(cx + ',' + cy) || litCell(cx, cy)) continue;   // a light means no snow at all there. Snow lies on floors outside roofed rooms (a room with no roof gets covered)
    g.beginFill(0xe8f1fb, 0.92 * snow); g.drawRect(px, py, TILE, TILE); g.endFill();
    g.beginFill(0xffffff, 0.95 * snow);                           // soft mounds
    g.drawEllipse(px + TILE * (0.25 + h * 0.2), py + TILE * 0.3, TILE * 0.3, TILE * 0.16);
    g.drawEllipse(px + TILE * (0.6 - h * 0.15), py + TILE * 0.68, TILE * 0.32, TILE * 0.17);
    g.endFill();
    g.beginFill(0xa9c3e0, 0.35 * snow); g.drawRect(px, py + TILE - 3, TILE, 3); g.endFill();   // shaded lower edge of the pile
  }
  if (snow > 0.2) {
    for (const p of prints) {
      if (litPoint(p.x, p.y)) continue;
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
    const name = groundAt(cx, cy); if (!name) continue;
    if (name === 'water') { if (ice && !rc.has(cx + ',' + cy) && !litCell(cx, cy)) { c.fillStyle = `rgba(207,234,255,${0.78 * ice})`; c.fillRect(cx * TILE, cy * TILE, TILE, TILE); } continue; }
    if (snow && !rc.has(cx + ',' + cy) && !litCell(cx, cy)) { c.fillStyle = `rgba(236,244,252,${0.92 * snow})`; c.fillRect(cx * TILE, cy * TILE, TILE, TILE); }
  }
  if (snow > 0.2) { c.fillStyle = `rgba(138,165,200,${0.5 * snow})`; for (const p of prints) { c.beginPath(); c.ellipse(p.x, p.y, 3.2, 5, 0, 0, 7); c.fill(); } }
}

// ---- wind streaks: thin curved lines that sweep across the screen along the wind
const streaks = []; let streakAcc = 0;
function drawWindStreaks(c, V, dt) {
  const es = wind.es, dx = wind.dx, dy = wind.dy, nx = -dy, ny = dx;
  streakAcc += dt * (1.5 + es * 7);
  while (streakAcc >= 1 && streaks.length < 90) {
    streakAcc -= 1;
    const ext = (Math.abs(dx) * V.w + Math.abs(dy) * V.h) / 2 + 40, span = Math.abs(nx) * V.w + Math.abs(ny) * V.h, r = Math.random() - .5;
    streaks.push({ x: V.w / 2 - dx * ext + nx * r * span, y: V.h / 2 - dy * ext + ny * r * span, t: 0, life: 0.9 + Math.random() * 0.7, len: 30 + Math.random() * 30, ph: Math.random() * 6.28 });
  }
  streakAcc = Math.min(streakAcc, 3);
  const sp = 160 + es * 170, len = 1 + es * 0.7;
  c.lineCap = 'round';
  for (let i = streaks.length - 1; i >= 0; i--) {
    const st = streaks[i]; st.t += dt; if (st.t > st.life) { streaks.splice(i, 1); continue; }
    st.x += dx * sp * dt; st.y += dy * sp * dt;
    const k = Math.sin(Math.PI * st.t / st.life), L = st.len * len, w = Math.sin(st.t * 5 + st.ph) * (4 + es * 2);
    c.strokeStyle = `rgba(255,255,255,${(0.1 + es * 0.07) * k})`; c.lineWidth = 1 + es * 0.35;
    c.beginPath(); c.moveTo(st.x - dx * L / 2, st.y - dy * L / 2);
    c.quadraticCurveTo(st.x + nx * w, st.y + ny * w, st.x + dx * L / 2, st.y + dy * L / 2); c.stroke();
  }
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
const TINT = { rain: 'rgba(52,72,110,.16)', autumn: 'rgba(255,150,50,.07)', lateautumn: 'rgba(110,100,105,.16)', spring: 'rgba(160,255,180,.05)' };

export function drawOverlay(c, dpr) {
  const w = get(), V = S.view, z = S.camera.zoom;
  if (w === 'sunny' && !shiverK && !flying.length) { parts.length = 0; puffs.length = 0; ripples.length = 0; return; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dt = Math.min(0.05, 1 / 60), t = performance.now() / 1000;
  const sh = 1 - 0.85 * shelterK;   // indoors under a roof the weather is mostly out of sight
  c.globalAlpha = 1 - 0.6 * shelterK;
  if (TINT[w]) { c.fillStyle = TINT[w]; c.fillRect(0, 0, V.w, V.h); }
  c.globalAlpha = 1;
  if (shiverK > 0.01) { c.fillStyle = `rgba(70,120,255,${0.065 * shiverK})`; c.fillRect(0, 0, V.w, V.h); }   // blue screen: slight / medium / very cold = 0.065 / 0.13 / 0.195   // screen turns slightly blue while you are freezing
  if (partsFor !== w) { partsFor = w; parts = []; streaks.length = 0; }
  const want = Math.round((COUNT[w] || 0) * (w === 'spring' ? 1 + wind.es * 0.45 : 1)), area = Math.min(1.6, (V.w * V.h) / (900 * 600));
  const n = Math.round(want * area);
  while (parts.length < n) parts.push(spawn(w, V.w, V.h, true));
  if (parts.length > n) parts.length = n;
  c.save(); c.globalAlpha = sh;
  const wdx = w === 'spring' ? wind.dx * driftPx(wind.es) : 0, wdy = w === 'spring' ? wind.dy * driftPx(wind.es) * 0.5 : 0;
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
      p.y += (p.vy + wdy) * dt; p.x += Math.sin(t * 1.6 + p.ph) * 34 * dt + (w === 'spring' ? 14 : 22) * dt + wdx * dt;
      if (p.y > V.h + 14 || p.x > V.w + 50 || p.x < -60 || p.y < -40) Object.assign(p, spawn(w, V.w, V.h, false));
      c.save(); c.translate(p.x, p.y); c.rotate(t * (1 + p.r * 2) + p.ph); c.fillStyle = p.col;
      c.beginPath(); c.ellipse(0, 0, p.s, p.s * (w === 'spring' ? 0.62 : 0.5), 0, 0, 7); c.fill();
      if (w !== 'spring') { c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-p.s, 0); c.lineTo(p.s, 0); c.stroke(); }
      c.restore();
    }
  }
  if (w === 'spring' && wind.es > 0.05) drawWindStreaks(c, V, dt);   // the faster the wind, the more and longer the streaks
  // leaves kicked up from a pile
  for (const f of flying) {
    const sx = V.w / 2 + (f.x - S.camera.x) * z, sy = V.h / 2 + (f.y - f.z - S.camera.y) * z;
    c.save(); c.globalAlpha = Math.min(1, f.life / 0.5); c.translate(sx, sy); c.rotate(f.r + (f.max - f.life) * 6); c.fillStyle = '#' + f.col.toString(16).padStart(6, '0');
    c.beginPath(); c.ellipse(0, 0, 4.2 * z, 2.4 * z, 0, 0, 7); c.fill(); c.restore();
  }
  // breath clouds while you are cold
  const cl = coldLevel(S.player);
  if (cl) {
    puffT -= dt; if (puffT <= 0) { puffT = [0, 1.7, 1.2, 0.8][cl]; puffs.push({ x: S.player.x + (S.player.dir === 'left' ? -8 : S.player.dir === 'right' ? 8 : 0), y: S.player.y - 38, a: 0.7, r: 3 }); }
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.r += 10 * dt; p.y -= 12 * dt; p.a -= dt * 0.9;
    if (p.a <= 0) { puffs.splice(i, 1); continue; }
    const sx = V.w / 2 + (p.x - S.camera.x) * z, sy = V.h / 2 + (p.y - S.camera.y) * z;
    c.fillStyle = `rgba(255,255,255,${p.a})`; c.beginPath(); c.arc(sx, sy, p.r * z, 0, 7); c.fill();
  }
  c.restore();
}
