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
import { TILE, COLOR_HEX, FLOOR_COLORS } from './config.js';
import { S } from './state.js';
import * as W from './world.js';
import { catalog } from './catalog.js';
import { sound, engineSound, engineStop } from './audio.js';
import { drawApexLive } from './apexgt.js';
import { drawMonsterLive } from './monstertruck.js';

// Go-Kart: 2 tiles wide, 3 long, one seat for the driver.
// Local kart coordinates: x points forward, y to the right. Speeds are in world px per second (walking is 175).
export const KART = {
  base: 340,           // cruising speed: clearly faster than walking (175)
  boost: 1.2,          // boost: up to 20% faster
  brake: 0.6,          // brake: up to 40% slower
  boostSecs: 4,        // a full boost tank lasts this long
  rechargeSecs: 7,     // and takes this long to refill when you are not boosting
  horn: 10,            // seconds between beeps
  len: 66, wid: 46,    // half length / half width of the body
  R: 30,               // collision circle
  seats: [[-18, 0]],   // one seat: the driver's
};
// Family Car: an SUV, 2 tiles wide and 4 long, six seats with a door beside each, a tailgate, lights and a roof rack.
export const CAR = {
  car: true, base: 440, boost: 1.25, brake: 0.55, boostSecs: 4, rechargeSecs: 7, horn: 3, acc: 520,
  len: 86, wid: 40, R: 34,
  seats: [[18, -12.5], [18, 12.5], [-10, -12.5], [-10, 12.5], [-37, -12], [-37, 12]],   // [0] is the driver
};
// Aeron Vantor: an open-top supercar, 2 tiles wide and 4 long, two seats with lifting doors. Ultra fast, low grip: it slides, and the handbrake (X) drifts it.
export const SUPER = {
  car: true, sc: true, base: 900, boost: 1.4, brake: 0.55, boostSecs: 5, rechargeSecs: 6, horn: 2, acc: 1150,
  len: 88, wid: 42, R: 30,
  seats: [[1, -17], [1, 17]],   // [0] is the driver
};
// Apex GT: a second supercar, 2 tiles wide and 4 long, two seats, butterfly doors. Same handling as the Vantor (grip, slide, handbrake drift) but with lower specs:
// about 70% of its top speed, a bit less boost and acceleration, a smaller nitro tank. Still far quicker than the family car (440).
export const APEX = {
  ...SUPER, ap: true, base: 620, boost: 1.3, brake: 0.55, boostSecs: 4, rechargeSecs: 8, acc: 820,
  len: 94, wid: 44, R: 32,
  seats: [[8, -13], [8, 13]],   // [0] is the driver
};
// Rhino Rampage: a monster truck, 3 tiles wide and 4 long, two seats with a door each, a drop-down tailgate, roof light bar, nitro stacks.
// Heavy and wide: modest top speed, slow to pick up speed, slow to stop, wide turns, and a big nitro kick. Collision uses a circle in the middle, front and rear.
export const TRUCK = {
  car: true, mt: true, base: 360, boost: 1.35, brake: 0.5, boostSecs: 3, rechargeSecs: 9, horn: 3, acc: 300, bd: 380, bs: 330, turn: 2.4,
  len: 96, wid: 72, R: 46, pts: [46, -46],
  seats: [[14, -17], [14, 17]],   // [0] is the driver
};
// Urbanline Metrobus: a city bus, 3 tiles wide and 7 long. A driver's seat plus 14 passenger seats (two rows of 7 either side of the aisle), two folding doors on the right.
// Heavy: slow to pick up speed, slow to turn, slow to stop. Checks three circles (middle, front, rear) so the long body does not clip walls.
export const BUS = {
  car: true, bus: true, base: 300, boost: 1.15, brake: 0.5, boostSecs: 3, rechargeSecs: 9, horn: 3, acc: 150, bd: 300, bs: 240, turn: 1.45,
  len: 164, wid: 47, R: 42, pts: [105, -105],
  seats: [[112, -24], ...[62, 34, 6, -22, -50, -78, -106].flatMap(x => [[x, -26], [x, 26]])],   // [0] is the driver
  doors: [96, -16],   // x of the two folding doors on the right side
};
// Zephyr Rapide: a sportbike, 1 tile wide and 3 long, rider + one passenger. Exactly the supercar's speed, boost, grip and handbrake drift.
export const BIKE = { ...SUPER, bike: true, len: 62, wid: 18, R: 15, seats: [[10, 0], [-14, 0]] };
KART.acc = 640;
const spec = b => b.spec || (b.mt ? TRUCK : b.ap ? APEX : b.bike ? BIKE : b.bus ? BUS : b.sc ? SUPER : b.car ? CAR : KART);
export const kartSpec = it => spec(xOf(it));
const live = new Map();
export const forget = id => { live.delete(id); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexOf = it => COLOR_HEX[it.color] || '#e03c3c';
export const kindOf = it => { const d = catalog.get(it.type); return d && d.live ? d.kind : ''; };

export function xOf(it) {
  let b = live.get(it.id);
  if (b) return b;
  const c = W.itemCenter(it), st = it.state || (it.state = {});
  let x = c.x, y = c.y, ang = it.rot * Math.PI / 2 + (kindOf(it) === 'kart' ? Math.PI / 2 : 0);   // the kart's nose points down on the build grid, like its picture
  if (st.hx === Math.round(c.x) && st.hy === Math.round(c.y) && st.px != null) { x = st.px; y = st.py; ang = st.pa || 0; }
  b = { id: it.id, car: it.type === 'familycar' || it.type === 'vantor' || it.type === 'metrobus' || it.type === 'sportbike' || it.type === 'apexgt' || it.type === 'monstertruck', mt: it.type === 'monstertruck', sc: it.type === 'vantor' || it.type === 'sportbike' || it.type === 'apexgt', ap: it.type === 'apexgt', bike: it.type === 'sportbike', bus: it.type === 'metrobus', vx: 0, vy: 0, sk: [], smk: [], dr: st.dr | 0, lt: st.lt | 0, hz: st.hz | 0, tr: st.tr | 0, kind: kindOf(it), x, y, ang, v: 0, t: Math.random() * 9, hx: c.x, hy: c.y, driver: false, wait: 1 + Math.random() * 2, tx: x, ty: y, claw: 0, flee: 0, swarm: 0, fx: c.x, fy: c.y, snd: 0, spin: 0, bubble: null, parts: [], en: 1, exh: 0, bst: 0, brk: 0, bm: 1, hcd: 0, hn: 0 };
  live.set(it.id, b);
  return b;
}
export const xDepth = it => { const b = xOf(it); return b.kind === 'kart' ? b.y - spec(b).len : b.y + (b.driver ? 6 : b.kind === 'bees' ? 4 : 12); };   // a kart lies flat: everybody sitting in or walking by it is drawn over it

/** The colour of whatever floor is under a point: the painted floor tile, or the plain grass ground where nothing is painted. */
const GROUND = '#6cc04a';
const groundAt = (x, y) => { const f = W.world.floors[W.ckey(Math.floor(x / TILE), Math.floor(y / TILE))]; return f ? (FLOOR_COLORS[f] || COLOR_HEX[f] || GROUND) : GROUND; };
const blocked = (x, y, r) => x < r || y < r || x > W.world.w * TILE - r || y > W.world.h * TILE - r || W.circleHits(x, y, r);

function park(it, b) {
  const st = it.state || (it.state = {});
  st.px = Math.round(b.x); st.py = Math.round(b.y); st.pa = Math.round(b.ang * 100) / 100; st.hx = Math.round(b.hx); st.hy = Math.round(b.hy);
  W.touch();
}

// ---- driving (kart: sit and steer; mower: walk behind it)
export function driveStart(it) {
  const b = xOf(it); b.driver = true; b.v = 0; b.vx = 0; b.vy = 0; b.snd = 0;
  return b;
}
export function driveEnd(it) {
  const b = xOf(it); engineStop(); b.driver = false; b.v = 0; b.vx = 0; b.vy = 0; b.bst = 0; b.brk = 0; park(it, b);
  return kartExit(it, 0);
}
const inKart = (b, x, y, m) => { const dx = x - b.x, dy = y - b.y, c = Math.cos(b.ang), n = Math.sin(b.ang); return Math.abs(dx * c + dy * n) < spec(b).len + m && Math.abs(-dx * n + dy * c) < spec(b).wid + m; };
/** A free spot beside the vehicle for someone getting off (the side of their own seat first). */
export function kartExit(it, slot = 0) {
  const b = xOf(it), Z = spec(b), side = b.kind === 'kart' && Z.seats[slot] && Z.seats[slot][1] > 0 ? 1 : -1, out = [];
  const radii = b.kind === 'kart' ? [Z.wid + 20, Z.wid + 36, Z.len + 20, Z.len + 38] : [34, 46, 60];
  for (const r of radii) for (let i = 0; i < 12; i++) { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2), a = b.ang + side * Math.PI / 2 + k * Math.PI / 6; out.push({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r }); }
  const free = p => !blocked(p.x, p.y, 13) && (b.kind !== 'kart' || !inKart(b, p.x, p.y, 16));
  return out.find(free) || { x: b.x + Math.cos(b.ang + side * Math.PI / 2) * (Z.wid + 24), y: b.y + Math.sin(b.ang + side * Math.PI / 2) * (Z.wid + 24) };
}
/** Where seat number `slot` is in the world right now. */
export function seatPos(it, slot) {
  const b = xOf(it), s = spec(b).seats[slot] || spec(b).seats[0], c = Math.cos(b.ang), n = Math.sin(b.ang);
  return { x: b.x + c * s[0] - n * s[1], y: b.y + n * s[0] + c * s[1] };
}
/** Beep. One beep every 10 seconds; returns false while it is still cooling down. */
export function kartHorn(it) {
  const b = xOf(it); if (b.kind !== 'kart' || b.hcd > 0) return false;
  b.hcd = spec(b).horn; b.hn++; sound('horn'); return true;
}
/** Family Car: doors (one per seat), headlights, hazards and the tailgate. The state lives on the item so everyone sees it. */
function carSave(it, b) { const st = it.state || (it.state = {}); st.dr = b.dr; st.lt = b.lt; st.hz = b.hz; st.tr = b.tr; W.touch(); }
export function carToggle(it, what, slot = 0) {
  const b = xOf(it); if (!b.car) return false;
  if ((b.bus || b.bike) && what !== 'trunk' && !(S.player.seat && S.player.seat.kart === it.id && S.player.seat.slot === 0)) return false;   // bus: only the driver works the doors and lights
  if (what === 'door') b.dr = b.bus ? (b.dr ? 0 : 3) : b.dr ^ (1 << slot); else if (what === 'lights') { b.lt = b.lt ? 0 : 1; sound('click'); } else if (what === 'hazard') { b.hz = b.hz ? 0 : 1; sound('click'); } else if (what === 'trunk') b.tr = b.tr ? 0 : 1;
  if (what === 'door' || what === 'trunk') sound('switch');
  carSave(it, b); return true;
}
export function carFlags(it) { const b = xOf(it); return { car: !!b.car, sc: !!b.sc, bus: !!b.bus, bike: !!b.bike, dr: b.dr, lt: !!b.lt, hz: !!b.hz, tr: !!b.tr }; }
/** What the driver's buttons show: boost tank (0-1), whether it ran dry, seconds left on the horn. */
export function kartStatus(it) { const b = xOf(it); return { en: b.en, exh: !!b.exh, hcd: b.hcd, bst: !!b.bst, brk: !!b.brk }; }
const heard = new Map();
/** Other players' devices: hear the horn when the driver beeps. */
export function xSync(it) {
  const b = xOf(it); if (b.kind !== 'kart') return;
  if (b.car && it.state) { b.dr = it.state.dr | 0; b.lt = it.state.lt | 0; b.hz = it.state.hz | 0; b.tr = it.state.tr | 0; }   // guests: follow the host's doors and lights
  const h = heard.get(it.id); heard.set(it.id, b.hn);
  if (h !== undefined && b.hn > h && Math.hypot(b.x - S.player.x, b.y - S.player.y) < 700) sound('horn');
}
export const xDist = (it, px, py) => {
  const b = xOf(it); if (b.kind !== 'kart') return Math.hypot(px - b.x, py - b.y) - 17;
  const dx = px - b.x, dy = py - b.y, c = Math.cos(b.ang), n = Math.sin(b.ang);
  return Math.hypot(Math.max(Math.abs(dx * c + dy * n) - spec(b).len, 0), Math.max(Math.abs(-dx * n + dy * c) - spec(b).wid, 0));
};
/** Solid NPC bodies: does a circle at (x,y) touch a kart, mower or crab? `skip` is an item id to ignore (the vehicle you ride / the one asking). */
export function npcBlocks(x, y, r, skip) {
  for (const it of W.npcItems()) {
    if (it.id === skip) continue;
    const k = kindOf(it); if (!k || k === 'bees') continue;
    const b = xOf(it);
    if (k === 'kart') { if (inKart(b, x, y, r)) return true; }
    else if (Math.hypot(x - b.x, y - b.y) < r + (k === 'crab' ? 12 : 20)) return true;
  }
  return false;
}
export function xRect(it) {
  const b = xOf(it); if (b.kind !== 'kart') return { x: b.x - 20, y: b.y - 20, w: 40, h: 40 };
  const c = Math.abs(Math.cos(b.ang)), n = Math.abs(Math.sin(b.ang)), ex = c * spec(b).len + n * spec(b).wid, ey = n * spec(b).len + c * spec(b).wid;
  return { x: b.x - ex, y: b.y - ey, w: ex * 2, h: ey * 2 };
}

/** Supercar physics: the car keeps its own velocity, so it slides. Grip falls with speed, the handbrake (brake) frees the rear for drifts, boost adds a launch. */
function superUpdate(b, dt, dx, dy, ctl) {
  const K = spec(b); b.hcd = Math.max(0, b.hcd - dt);
  const brake = !!ctl.brake, steer = !!(dx || dy);
  if (b.exh && b.en >= 0.3) b.exh = 0;
  const boosting = !!ctl.boost && !brake && !b.exh && b.en > 0 && (steer || b.v > 20);
  if (boosting) { b.en = Math.max(0, b.en - dt / K.boostSecs); if (b.en <= 0) b.exh = 1; } else b.en = Math.min(1, b.en + dt / K.rechargeSecs);
  b.bst = boosting ? 1 : 0; b.brk = brake ? 1 : 0;
  b.bm += ((boosting ? K.boost : brake ? K.brake : 1) - b.bm) * Math.min(1, dt * (boosting ? 3 : 4));
  const max = K.base * b.bm;
  let c = Math.cos(b.ang), n = Math.sin(b.ang), fwd = b.vx * c + b.vy * n, spd = Math.hypot(b.vx, b.vy);
  const hb = brake && spd > 140;
  if (steer) {
    let da = Math.atan2(dy, dx) - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = (hb ? 5.2 : 3.6) / (1 + Math.abs(fwd) / 650) * dt; b.ang += clamp(da, -turn, turn);
    c = Math.cos(b.ang); n = Math.sin(b.ang);
    const k = Math.abs(da) < 1.5 ? 1 : 0.35, a = K.acc * (boosting ? 1.5 : 1) * k * (spd < max ? 1 : 0) * dt * (hb ? 0.4 : 1);
    b.vx += c * a; b.vy += n * a;
  } else { const f = Math.max(0, spd - (brake ? 1700 : 300) * dt); const m = spd ? f / spd : 0; b.vx *= m; b.vy *= m; }
  if (brake && steer && !hb) { const f = Math.max(0, spd - 1400 * dt), m = spd ? f / spd : 0; b.vx *= m; b.vy *= m; }
  spd = Math.hypot(b.vx, b.vy);
  if (spd > max) { const f = Math.max(max, spd - (boosting ? 200 : 520) * dt), m = f / spd; b.vx *= m; b.vy *= m; }
  // grip: sideways speed bleeds away slowly at speed (slide) and hardly at all on the handbrake (drift)
  fwd = b.vx * c + b.vy * n; let lat = -b.vx * n + b.vy * c;
  const grip = hb ? 1.1 : 11 / (1 + spd / 420);
  lat *= Math.exp(-grip * dt);
  b.vx = c * fwd - n * lat; b.vy = n * fwd + c * lat;
  // move in small steps so it never tunnels through walls
  const R = K.R, hit = (x, y, r) => blocked(x, y, r) || npcBlocks(x, y, r * 0.8, b.id), steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 10)), sdt = dt / steps;
  for (let i = 0; i < steps; i++) {
    const nx = b.x + b.vx * sdt, ny = b.y + b.vy * sdt, stuck = hit(b.x, b.y, R);
    if (stuck || !hit(nx, b.y, R)) b.x = nx; else b.vx *= -0.2;
    if (stuck || !hit(b.x, ny, R)) b.y = ny; else b.vy *= -0.2;
  }
  b.v = Math.hypot(b.vx, b.vy); b.t += dt; b.snd -= dt; b.spin += b.v * dt;
  const slip = Math.abs(lat), now = performance.now();
  if (slip > 80 && b.v > 120) {   // tyre marks and smoke from both rear wheels
    for (const sy of (b.bike ? [0] : [-30, 30])) {
      const wx = b.x - c * (b.bike ? 48 : 56) - n * sy, wy = b.y - n * (b.bike ? 48 : 56) + c * sy;
      if (b.pw && b.pw[sy]) b.sk.push({ x1: b.pw[sy].x, y1: b.pw[sy].y, x2: wx, y2: wy, t: now });
      (b.pw || (b.pw = {}))[sy] = { x: wx, y: wy };
      if (Math.random() < 0.6) b.smk.push({ x: wx, y: wy, vx: -b.vx * 0.1 + (Math.random() - .5) * 30, vy: -b.vy * 0.1 + (Math.random() - .5) * 30, t: now, r: 6 + Math.random() * 6 });
    }
  } else b.pw = null;
  if (b.sk.length > 260) b.sk.splice(0, b.sk.length - 260);
  if (b.smk.length > 60) b.smk.splice(0, b.smk.length - 60);
  b.sl = b.v > 120 ? Math.min(1, slip / 260) : 0;
  return b;
}
function kartUpdate(b, dt, dx, dy, ctl) {
  if (b.sc) return superUpdate(b, dt, dx, dy, ctl);
  const KART = spec(b);
  b.hcd = Math.max(0, b.hcd - dt);
  const brake = !!ctl.brake, steer = dx || dy;
  // boost tank: drains while boosting, refills otherwise; run it dry and you wait until it is 30% full again
  if (b.exh && b.en >= 0.3) b.exh = 0;
  const boosting = !!ctl.boost && !brake && !b.exh && b.en > 0 && (steer || b.v > 20);
  if (boosting) { b.en = Math.max(0, b.en - dt / KART.boostSecs); if (b.en <= 0) b.exh = 1; }
  else b.en = Math.min(1, b.en + dt / KART.rechargeSecs);
  b.bst = boosting ? 1 : 0; b.brk = brake ? 1 : 0;
  // top speed eases towards 120% (boost), 60% (brake) or 100% of the base speed
  const goal = boosting ? KART.boost : brake ? KART.brake : 1;
  b.bm += (goal - b.bm) * Math.min(1, dt * (boosting ? 2.5 : 5));
  const max = KART.base * b.bm, acc = KART.acc * (boosting ? 1.4 : 1);
  if (steer) {
    let da = Math.atan2(dy, dx) - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = (KART.turn || (b.car ? 3.2 : 4.4)) * dt; b.ang += clamp(da, -turn, turn);
    if (b.v < max) b.v = Math.min(max, b.v + acc * dt * (Math.abs(da) < 1.2 ? 1 : 0.25));
  } else b.v = Math.max(0, b.v - acc * 0.9 * dt);
  if (b.v > max) b.v = Math.max(max, b.v - (brake ? (KART.bd || 620) : 260) * dt);   // braking, or a boost wearing off
  if (brake && !steer) b.v = Math.max(0, b.v - (KART.bs || 500) * dt);               // brake without throttle: stop faster
  const R = KART.R, sp = b.v * dt, hit = (x, y, r) => blocked(x, y, r) || npcBlocks(x, y, r * 0.8, b.id), ca = Math.cos(b.ang), sa = Math.sin(b.ang), nx = b.x + ca * sp, ny = b.y + sa * sp, hitP = (x, y) => hit(x, y, R) || (KART.pts ? KART.pts.some(o => hit(x + ca * o, y + sa * o, R)) : false), stuck = hitP(b.x, b.y);
  if (stuck || !hitP(nx, b.y)) b.x = nx; else b.v *= (b.bus ? 0.25 : 0.35);
  if (stuck || !hitP(b.x, ny)) b.y = ny; else b.v *= (b.bus ? 0.25 : 0.35);
  b.t += dt; b.snd -= dt; b.spin += b.v * dt;
  return b;
}
export function driveUpdate(it, dt, dx, dy, ctl) {
  const b = xOf(it);
  if (b.kind === 'kart') { const r = kartUpdate(b, dt, dx, dy, ctl || {}); engineSound(b.bike ? 'bike' : b.sc ? 'super' : b.bus || b.mt ? 'bus' : b.car ? 'car' : 'kart', { spd: b.v / spec(b).base, thr: dx || dy ? 1 : 0, boost: b.bst, slip: b.sc ? b.sl : 0, brake: b.brk }); return r; }
  const max = 80, acc = 280, R = 12;
  if (dx || dy) {
    let da = Math.atan2(dy, dx) - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = 7 * dt; b.ang += clamp(da, -turn, turn);
    b.v = Math.min(max, b.v + acc * dt * (Math.abs(da) < 1.2 ? 1 : 0.25));
  } else b.v = Math.max(0, b.v - acc * 0.9 * dt);
  const sp = b.v * dt, nx = b.x + Math.cos(b.ang) * sp, ny = b.y + Math.sin(b.ang) * sp;
  if (!blocked(nx, b.y, R)) b.x = nx; else b.v *= 0.35;
  if (!blocked(b.x, ny, R)) b.y = ny; else b.v *= 0.35;
  b.t += dt; b.snd -= dt; b.spin += dt * 40;
  if (b.v > 8 && b.snd <= 0) { sound('engine'); b.snd = 0.28; }
  if (b.v > 6) for (let i = 0; i < 2; i++) b.parts.push({ c: shade(groundAt(b.x, b.y), (Math.random() - .5) * .3), x: b.x + Math.cos(b.ang + 1.57) * 8, y: b.y + Math.sin(b.ang + 1.57) * 8, vx: Math.cos(b.ang + 1.2 + Math.random() * .8) * 45 + (Math.random() - .5) * 20, vy: -30 - Math.random() * 30, z: 4, l: 0.7 });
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
  const b = xOf(it), col = hexOf(it), k = b.kind; b.cn = it.color;
  c.save();
  if (k === 'kart') { if (b.mt) drawMonsterLive(c, b, col); else if (b.ap) drawApexLive(c, b, col); else if (b.bike) drawBike(c, b, col); else if (b.sc) drawSuper(c, b, col); else if (b.bus) drawBus(c, b, col); else if (b.car) drawCar(c, b, col); else drawKart(c, b, col); c.restore(); return; }
  if (k === 'mower') {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(b.x, b.y + 6, 15, 9, 0, 0, 7); c.fill();
    c.translate(b.x, b.y); c.rotate(b.ang);
    const dark = '#23262c';
    c.strokeStyle = '#8b8f96'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -6); c.lineTo(-27, -8); c.moveTo(-9, 6); c.lineTo(-27, 8); c.moveTo(-27, -8); c.lineTo(-27, 8); c.stroke();
    c.fillStyle = dark;
    for (const [wx, wy] of [[-7, -12], [-7, 8], [6, -12], [6, 8]]) { rr(c, wx - 3.5, wy, 7, 4, 1.5); c.fill(); }
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6; rr(c, -10, -9, 22, 18, 5); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(1, 0, 6, 0, 7); c.fill();
    c.strokeStyle = b.v > 4 ? '#e8ecf2' : '#8b8f96'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 2; i++) { const a = b.spin + i * Math.PI; c.moveTo(1 + Math.cos(a) * 5.5, Math.sin(a) * 5.5); c.lineTo(1 - Math.cos(a) * 5.5, -Math.sin(a) * 5.5); } c.stroke();
    c.fillStyle = dark; rr(c, 8, 8, 6, 5, 1.5); c.fill();
    c.restore();
    for (const p of b.parts) { c.fillStyle = p.c || GROUND; c.globalAlpha = Math.max(0, p.l / 0.7); c.fillRect(p.x, p.y - p.z, 2.2, 2.2); } c.globalAlpha = 1;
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
// ---- the go-kart, seen from above (the nose points along +x). Mirrors tools/gen_gokart.py, which draws its picture.
const kartImgs = new Map();
function kartImg(name) {
  let im = kartImgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/gokart/' + encodeURIComponent(name) + '.svg'; kartImgs.set(name, im); }
  return im;
}
/** The one-seat go-kart (nose along +x). The body is the baked picture furniture/gokart/<colour>.svg (tools/gen_gokart.py); brake lights, flames and smoke are live. */
function drawKart(c, b, col) {
  const K = KART;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(b.x, b.y + 8, K.len, K.wid - 4, b.ang, 0, 7); c.fill();
  c.translate(b.x, b.y); c.rotate(b.ang);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const im = kartImg(b.cn || 'red');
  c.save(); c.rotate(-Math.PI / 2); if (im.complete && im.naturalWidth) c.drawImage(im, -48, -72, 96, 144); c.restore();
  if (b.brk) { c.fillStyle = '#ff3030'; rr(c, -64, -18.5, 5, 37, 2); c.fill(); c.fillStyle = 'rgba(255,60,60,.3)'; c.beginPath(); c.arc(-66, -12, 10, 0, 7); c.arc(-66, 12, 10, 0, 7); c.fill(); }
  if (b.bst) { const f = 16 + Math.random() * 14; c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-64, -14); c.lineTo(-64 - f, -11); c.lineTo(-64, -8); c.closePath(); c.fill(); c.fillStyle = '#ffe36a'; c.beginPath(); c.moveTo(-64, -12.6); c.lineTo(-64 - f * 0.55, -11); c.lineTo(-64, -9.4); c.closePath(); c.fill(); }
  else if (b.v > 20) { c.fillStyle = 'rgba(210,210,215,' + Math.min(0.5, b.v / 400) + ')'; c.beginPath(); c.arc(-68 - Math.random() * 5, -11 + (Math.random() - .5) * 4, 2.5 + Math.random() * 2, 0, 7); c.fill(); }
}
// ---- the family car (an SUV), seen from above (nose along +x). The body is the baked picture furniture/familycar/<colour>.svg
// (made by tools/gen_familycar.py); doors, lights, trunk and flames are drawn live on top of it.
const carImgs = new Map();
function carImg(name) {
  let im = carImgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/familycar/' + encodeURIComponent(name) + '.svg'; carImgs.set(name, im); }
  return im;
}
function drawCar(c, b, col) {
  const K = CAR, dark = '#14161a', glass = '#1f3247', low = shade(col, -0.3);
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.da = b.da || [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 6; i++) b.da[i] += (((b.dr >> i) & 1) - b.da[i]) * Math.min(1, dt * 7);
  b.tra = (b.tra || 0) + ((b.tr ? 1 : 0) - (b.tra || 0)) * Math.min(1, dt * 6);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(b.x, b.y + 10, K.len, K.wid - 2, b.ang, 0, 7); c.fill();
  c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  if (b.lt) {   // headlight beams: two wide cones with a bright core
    for (const [r, a] of [[260, 0.5], [170, 0.35]]) {
      const g = c.createLinearGradient(80, 0, r, 0); g.addColorStop(0, 'rgba(255,246,170,' + a + ')'); g.addColorStop(1, 'rgba(255,246,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(80, -24); c.lineTo(r, -r * 0.42); c.lineTo(r, r * 0.42); c.lineTo(80, 24); c.closePath(); c.fill();
    }
  }
  const im = carImg(b.cn || 'red');
  c.save(); c.rotate(-Math.PI / 2); if (im.complete && im.naturalWidth) c.drawImage(im, -48, -96, 96, 192); c.restore();
  const tail = (a) => { c.fillStyle = 'rgba(255,40,40,' + a + ')'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-76, sg * 28); c.lineTo(-81, sg * 18.5); c.lineTo(-83, sg * 20.7); c.lineTo(-78.5, sg * 30); c.closePath(); c.fill(); } };
  if (b.lt) { c.fillStyle = 'rgba(255,248,190,.9)'; for (const sy of [-24, 24]) { c.beginPath(); c.arc(77, sy, 7, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.95)'; for (const sy of [-24, 24]) { c.beginPath(); c.arc(77, sy, 3.2, 0, 7); c.fill(); } tail(0.9); c.fillStyle = 'rgba(255,60,60,.3)'; c.beginPath(); c.arc(-82, -23, 10, 0, 7); c.arc(-82, 23, 10, 0, 7); c.fill(); }
  if (b.brk) { tail(1); c.fillStyle = 'rgba(255,60,60,.35)'; c.beginPath(); c.arc(-84, -23, 12, 0, 7); c.arc(-84, 23, 12, 0, 7); c.fill(); }
  if (b.hz && Math.floor(now / 380) % 2) { for (const [hx, hy] of [[80, -27], [80, 27], [-82, -26], [-82, 26]]) { c.fillStyle = 'rgba(255,162,26,.35)'; c.beginPath(); c.arc(hx, hy, 10, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 4, 0, 7); c.fill(); } }
  // open tailgate: cargo floor with luggage, and the lifted hatch behind the car
  if (b.tra > 0.02) {
    c.fillStyle = low; c.strokeStyle = dark; c.lineWidth = 1.8; rr(c, -90 - 32 * b.tra, -26, 32 * b.tra + 6, 52, 6); c.fill(); c.stroke();
    c.fillStyle = glass; rr(c, -87 - 28 * b.tra, -20, 24 * b.tra, 40, 4); c.fill();
    if (b.tra > 0.3) { c.fillStyle = '#2b2f36'; rr(c, -84, -22, 15, 44, 4); c.fill(); c.fillStyle = '#b4572b'; rr(c, -82, -18, 11, 16, 3); c.fill(); c.fillStyle = '#3a6ea5'; rr(c, -82, 2, 11, 15, 3); c.fill(); }
  }
  // open doors: the doorway goes dark and the door swings out from its front edge
  for (let i = 0; i < 6; i++) {
    const a = b.da[i]; if (a < 0.02) continue;
    const [sx, sy] = K.seats[i], s = sy < 0 ? -1 : 1;
    c.fillStyle = '#1b1e24'; rr(c, sx - 13, s < 0 ? -37 : 27, 26, 10, 3); c.fill();
    c.save(); c.translate(sx + 13, s * 35.5); c.rotate(-s * a * 1.15);
    c.fillStyle = col; c.strokeStyle = dark; c.lineWidth = 2; rr(c, -26, -3, 26, 6, 3); c.fill(); c.stroke();
    c.fillStyle = glass; rr(c, -22, -1.4, 16, 2.8, 1.4); c.fill();
    c.restore();
  }
  if (b.bst) { const f = 18 + Math.random() * 14; c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-90, 9); c.lineTo(-90 - f, 12); c.lineTo(-90, 15); c.closePath(); c.fill(); c.fillStyle = '#ffe36a'; c.beginPath(); c.moveTo(-90, 10.5); c.lineTo(-90 - f * 0.55, 12); c.lineTo(-90, 13.5); c.closePath(); c.fill(); }
  else if (b.v > 20) { c.fillStyle = 'rgba(210,210,215,' + Math.min(0.5, b.v / 500) + ')'; c.beginPath(); c.arc(-94 - Math.random() * 5, 12 + (Math.random() - .5) * 4, 2.5 + Math.random() * 2, 0, 7); c.fill(); }
}
// ---- the Urbanline Metrobus (nose along +x). Body picture: furniture/metrobus/<colour>.svg (tools/gen_metrobus.py); folding doors, lights, hazards and diesel exhaust smoke are live.
const busImgs = new Map();
function busImg(name) {
  let im = busImgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/metrobus/' + encodeURIComponent(name) + '.svg'; busImgs.set(name, im); }
  return im;
}
function drawBus(c, b, col) {
  const K = BUS, dark = '#14161a', now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.da = b.da || [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 2; i++) b.da[i] += (((b.dr >> i) & 1) - b.da[i]) * Math.min(1, dt * 3.2);
  // diesel exhaust: out of the pipe at the back while the engine runs; thick and dark when it is working hard, a thin grey wisp at idle
  const run = b.driver || b.v > 5, ca = Math.cos(b.ang), sa = Math.sin(b.ang);
  b.smkT = (b.smkT || 0) - dt;
  if (run && b.smkT <= 0) {
    const hard = Math.min(1, b.v / K.base) * 0.6 + (b.bst ? 0.4 : 0) + (b.driver && b.v < 40 ? 0.15 : 0);
    b.smkT = 0.05 + (1 - hard) * 0.07;
    const px = -170, py = -30, wx = b.x + ca * px - sa * py, wy = b.y + sa * px + ca * py;
    b.smk.push({ x: wx, y: wy, vx: -ca * (20 + b.v * 0.15) + (Math.random() - .5) * 26, vy: -sa * (20 + b.v * 0.15) + (Math.random() - .5) * 26 - 6, t: now, r: 5 + Math.random() * 5 + hard * 4, d: 0.25 + hard * 0.5 });
  }
  b.smk = b.smk.filter(s => now - s.t < 1500);
  if (b.smk.length > 70) b.smk.splice(0, b.smk.length - 70);
  for (const s of b.smk) { const k = (now - s.t) / 1500, g = Math.round(40 + 140 * k); c.fillStyle = 'rgba(' + g + ',' + g + ',' + (g + 4) + ',' + (s.d * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k * 1.4, s.y + s.vy * k * 1.4 - k * 14, s.r * (1 + k * 2.2), 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(b.x, b.y + 12, K.len, K.wid - 2, b.ang, 0, 7); c.fill();
  c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  if (b.lt) {   // headlight beams
    for (const [r, a] of [[330, 0.45], [210, 0.32]]) {
      const g = c.createLinearGradient(160, 0, r, 0); g.addColorStop(0, 'rgba(255,246,170,' + a + ')'); g.addColorStop(1, 'rgba(255,246,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(160, -34); c.lineTo(r, -r * 0.34); c.lineTo(r, r * 0.34); c.lineTo(160, 34); c.closePath(); c.fill();
    }
  }
  const im = busImg(b.cn || 'white');
  c.save(); c.rotate(-Math.PI / 2); if (im.complete && im.naturalWidth) c.drawImage(im, -72, -168, 144, 336); c.restore();
  // folding doors on the right: a dark doorway, and two leaves that swing out
  for (let i = 0; i < 2; i++) {
    const a = b.da[i]; if (a < 0.02) continue;
    const x0 = K.doors[i] - 24;
    c.fillStyle = '#1b1e24'; rr(c, x0, 37, 48, 13, 3); c.fill();
    c.fillStyle = '#8fb4d8'; c.strokeStyle = dark; c.lineWidth = 1.6;
    c.save(); c.translate(x0, 48); c.rotate(a * 1.5); rr(c, 0, -2, 23, 4, 2); c.fill(); c.stroke(); c.restore();
    c.save(); c.translate(x0 + 48, 48); c.rotate(-a * 1.5); rr(c, -23, -2, 23, 4, 2); c.fill(); c.stroke(); c.restore();
  }
  if (b.lt) { c.fillStyle = 'rgba(255,248,190,.92)'; for (const sy of [-30, 30]) { c.beginPath(); c.arc(163, sy, 6, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.95)'; for (const sy of [-30, 30]) { c.beginPath(); c.arc(163, sy, 2.8, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,40,40,.9)'; for (const sy of [-33, 33]) { c.beginPath(); c.arc(-163, sy, 4, 0, 7); c.fill(); } }
  if (b.brk) { c.fillStyle = 'rgba(255,40,40,1)'; rr(c, -167, -38, 5, 76, 2); c.fill(); c.fillStyle = 'rgba(255,60,60,.35)'; c.beginPath(); c.arc(-170, -30, 12, 0, 7); c.arc(-170, 30, 12, 0, 7); c.fill(); }
  if (b.hz && Math.floor(now / 380) % 2) { for (const [hx, hy] of [[162, -39], [162, 39], [-162, -39], [-162, 39], [10, 49], [10, -49]]) { c.fillStyle = 'rgba(255,162,26,.35)'; c.beginPath(); c.arc(hx, hy, 10, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 4, 0, 7); c.fill(); } }
  // the exhaust pipe sticks out of the back left
  c.fillStyle = '#2a2d33'; rr(c, -172, -34, 8, 8, 3); c.fill();
}
// ---- the Zephyr Rapide sportbike (nose along +x). Body picture: furniture/sportbike/<colour>.svg (tools/gen_sportbike.py); lights, hazards, flames, skid marks and tyre smoke are live.
const bikeImgs = new Map();
function bikeImg(name) {
  let im = bikeImgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/sportbike/' + encodeURIComponent(name) + '.svg'; bikeImgs.set(name, im); }
  return im;
}
function drawBike(c, b, col) {
  const now = performance.now();
  c.lineCap = 'round'; c.lineWidth = 4;
  b.sk = b.sk.filter(s => now - s.t < 7000);
  for (const s of b.sk) { c.strokeStyle = 'rgba(15,15,18,' + (0.5 * (1 - (now - s.t) / 7000)).toFixed(2) + ')'; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke(); }
  b.smk = b.smk.filter(s => now - s.t < 900);
  for (const s of b.smk) { const k = (now - s.t) / 900; c.fillStyle = 'rgba(225,225,230,' + (0.45 * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k * 0.9, s.y + s.vy * k * 0.9, s.r * (1 + k * 1.6), 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(b.x, b.y + 6, BIKE.len, BIKE.wid - 4, b.ang, 0, 7); c.fill();
  c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round';
  if (b.lt) {
    for (const [r, a] of [[320, 0.55], [200, 0.4]]) {
      const g = c.createLinearGradient(50, 0, r, 0); g.addColorStop(0, 'rgba(235,245,255,' + a + ')'); g.addColorStop(1, 'rgba(235,245,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(52, -7); c.lineTo(r, -r * 0.2); c.lineTo(r, r * 0.2); c.lineTo(52, 7); c.closePath(); c.fill();
    }
  }
  const im = bikeImg(b.cn || 'red');
  c.save(); c.rotate(-Math.PI / 2); if (im.complete && im.naturalWidth) c.drawImage(im, -24, -72, 48, 144); c.restore();
  if (b.lt) { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(46, 0, 7, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(46, 0, 3, 0, 7); c.fill(); c.fillStyle = 'rgba(255,40,40,.9)'; rr(c, -59, -4, 4, 8, 2); c.fill(); }
  if (b.brk) { c.fillStyle = 'rgba(255,60,60,.4)'; c.beginPath(); c.arc(-60, 0, 10, 0, 7); c.fill(); c.fillStyle = '#ff2a2a'; rr(c, -59, -4, 4, 8, 2); c.fill(); }
  if (b.hz && Math.floor(now / 380) % 2) { for (const [hx, hy] of [[44, -17], [44, 17], [-58, -6], [-58, 6]]) { c.fillStyle = 'rgba(255,162,26,.35)'; c.beginPath(); c.arc(hx, hy, 8, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 3.5, 0, 7); c.fill(); } }
  if (b.bst) { const f = 22 + Math.random() * 20; c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-62, -4); c.lineTo(-62 - f, 0); c.lineTo(-62, 4); c.closePath(); c.fill(); c.fillStyle = '#7fd0ff'; c.beginPath(); c.moveTo(-62, -2); c.lineTo(-62 - f * 0.5, 0); c.lineTo(-62, 2); c.closePath(); c.fill(); }
}
// ---- the Aeron Vantor supercar (nose along +x). Body picture: furniture/vantor/<colour>.svg (tools/gen_vantor.py); lifting doors, lights, engine cover, flames, skid marks and tyre smoke are live.
const supImgs = new Map();
function supImg(name) {
  let im = supImgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/vantor/' + encodeURIComponent(name) + '.svg'; supImgs.set(name, im); }
  return im;
}
function drawSuper(c, b, col) {
  const K = SUPER, dark = '#0c0d10', low = shade(col, -0.3), lit = shade(col, 0.25);
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.da = b.da || [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 2; i++) b.da[i] += (((b.dr >> i) & 1) - b.da[i]) * Math.min(1, dt * 6);
  b.tra = (b.tra || 0) + ((b.tr ? 1 : 0) - (b.tra || 0)) * Math.min(1, dt * 5);
  // tyre marks and smoke stay on the ground
  c.lineCap = 'round'; c.lineWidth = 5;
  b.sk = b.sk.filter(s => now - s.t < 7000);
  for (const s of b.sk) { c.strokeStyle = 'rgba(15,15,18,' + (0.5 * (1 - (now - s.t) / 7000)).toFixed(2) + ')'; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke(); }
  b.smk = b.smk.filter(s => now - s.t < 900);
  for (const s of b.smk) { const k = (now - s.t) / 900; c.fillStyle = 'rgba(225,225,230,' + (0.45 * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k * 0.9, s.y + s.vy * k * 0.9, s.r * (1 + k * 1.6), 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(b.x, b.y + 10, K.len, K.wid - 2, b.ang, 0, 7); c.fill();
  c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  if (b.lt) {   // long, sharp headlight beams
    for (const [r, a] of [[340, 0.55], [220, 0.4]]) {
      const g = c.createLinearGradient(80, 0, r, 0); g.addColorStop(0, 'rgba(235,245,255,' + a + ')'); g.addColorStop(1, 'rgba(235,245,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(86, -22); c.lineTo(r, -r * 0.36); c.lineTo(r, r * 0.36); c.lineTo(86, 22); c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(80,190,255,.16)'; c.beginPath(); c.ellipse(0, 0, 100, 52, 0, 0, 7); c.fill();   // underglow
  }
  const im = supImg(b.cn || 'white');
  c.save(); c.rotate(-Math.PI / 2); if (im.complete && im.naturalWidth) c.drawImage(im, -48, -96, 96, 192); c.restore();
  if (b.lt) {
    for (const sg of [-1, 1]) {   // headlight glow on the fender corners, tail lights under the wing
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(76, sg * 26, 8, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(76, sg * 26, 3.2, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,40,40,.9)'; rr(c, -97, sg * 17 - 7, 6, 14, 2); c.fill(); c.fillStyle = 'rgba(255,60,60,.3)'; rr(c, -106, sg * 17 - 10, 14, 20, 6); c.fill();
    }
  }
  if (b.brk) { c.fillStyle = 'rgba(255,60,60,.4)'; c.beginPath(); c.arc(-100, -17, 13, 0, 7); c.arc(-100, 17, 13, 0, 7); c.fill(); c.fillStyle = '#ff2a2a'; for (const sg of [-1, 1]) { rr(c, -97, sg * 17 - 7, 6, 14, 2); c.fill(); } }
  if (b.hz && Math.floor(now / 380) % 2) { for (const [hx, hy] of [[78, -28], [78, 28], [-96, -17], [-96, 17]]) { c.fillStyle = 'rgba(255,162,26,.35)'; c.beginPath(); c.arc(hx, hy, 11, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 4.5, 0, 7); c.fill(); } }
  // lifted engine cover: the vents glow and the hatch swings up behind the wing
  if (b.tra > 0.02) {
    c.fillStyle = 'rgba(255,110,40,' + (0.35 * b.tra) + ')'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-66, sg * 17.4); c.lineTo(-72, sg * 10.6); c.lineTo(-67, sg * 3.9); c.lineTo(-44, sg * 3.9); c.lineTo(-39, sg * 11.8); c.lineTo(-48, sg * 17.4); c.closePath(); c.fill(); }
    c.fillStyle = low; c.strokeStyle = dark; c.lineWidth = 1.8; rr(c, -99 - 30 * b.tra, -22, 30 * b.tra + 6, 44, 6); c.fill(); c.stroke();
    c.fillStyle = '#08090b'; rr(c, -95 - 24 * b.tra, -16, 20 * b.tra, 32, 4); c.fill();
  }
  // lifting doors: the door swings up and out, so from above it narrows and the cut-out shows the cabin
  for (let i = 0; i < 2; i++) {
    const a = b.da[i]; if (a < 0.02) continue;
    const s = i === 0 ? -1 : 1;
    c.fillStyle = '#0a0b0e'; c.beginPath(); c.moveTo(22, s * 31); c.lineTo(2, s * 38); c.lineTo(-18, s * 38.5); c.lineTo(-18, s * 31); c.lineTo(2, s * 30); c.closePath(); c.globalAlpha = a; c.fill(); c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(2, s * (46 + 10 * a), 20, 4 + 2 * a, 0, 0, 7); c.fill();
    c.save(); c.translate(0, s * 9 * a); c.translate(0, s * 34); c.scale(1, 1 - 0.5 * a); c.translate(0, -s * 34);
    c.fillStyle = lit; c.strokeStyle = dark; c.lineWidth = 1.8; c.beginPath(); c.moveTo(22, s * 31); c.lineTo(2, s * 38); c.lineTo(-18, s * 39.5); c.lineTo(-18, s * 31); c.lineTo(2, s * 30); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#1b2a3a'; c.beginPath(); c.moveTo(16, s * 32); c.lineTo(3, s * 36); c.lineTo(-8, s * 36.5); c.lineTo(-8, s * 33); c.lineTo(3, s * 32); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = '#9aa3ae'; c.lineWidth = 2; c.beginPath(); c.moveTo(22, s * 31); c.lineTo(23, s * (31 + 14 * a)); c.stroke();
  }
  if (b.bst) {   // boost: twin flames, blue core
    const f = 26 + Math.random() * 22;
    for (const sy of [-7, 7]) { c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-98, sy - 4); c.lineTo(-98 - f, sy); c.lineTo(-98, sy + 4); c.closePath(); c.fill(); c.fillStyle = '#9fd8ff'; c.beginPath(); c.moveTo(-98, sy - 2); c.lineTo(-98 - f * 0.55, sy); c.lineTo(-98, sy + 2); c.closePath(); c.fill(); }
  } else if (b.brk && b.v > 200 && Math.random() < 0.25) { c.fillStyle = '#ffb347'; c.beginPath(); c.arc(-102 - Math.random() * 6, (Math.random() < .5 ? -7 : 7), 3 + Math.random() * 2, 0, 7); c.fill(); }   // backfire pops on the handbrake
}
function shade(hex, f) {
  const n = parseInt(String(hex).slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return 'rgb(' + m(r) + ',' + m(g) + ',' + m(bl) + ')';
}
