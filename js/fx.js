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
// Blockhaven - visual effects for furniture: washer drum, sink foam, flying clothes, wobbles
import { S } from './state.js';
import { COLOR_HEX } from './config.js';
import { PARTY, partyWobble } from './partyfx.js';

const flies = [];
export function flyCloth(from, to, type, color, ms = 900, delay = 0, done) {
  flies.push({ from, to, type, color, ms, t0: performance.now() + delay, done });
}
const ease = t => t * t * (3 - 2 * t);

export function drawFlies(c) {
  const now = performance.now();
  for (let i = flies.length - 1; i >= 0; i--) {
    const f = flies[i], t = (now - f.t0) / f.ms;
    if (t < 0) continue;
    if (t >= 1) { flies.splice(i, 1); if (f.done) f.done(); continue; }
    const e = ease(t), arc = Math.sin(e * Math.PI) * 34;
    const x = f.from.x + (f.to.x - f.from.x) * e + Math.sin(e * 9) * 6 * (1 - e);
    const y = f.from.y + (f.to.y - f.from.y) * e - arc;
    const s = 1 - e * 0.55;
    c.save(); c.translate(x, y); c.rotate(e * 9); c.scale(s, s);
    c.fillStyle = f.color; c.strokeStyle = '#1b2336'; c.lineWidth = 1.5;
    if (f.type === 'shirt') {
      c.beginPath(); c.rect(-8, -7, 16, 14); c.rect(-13, -7, 6, 6); c.rect(7, -7, 6, 6); c.fill(); c.stroke();
    } else {
      c.beginPath(); c.rect(-7, -8, 6, 16); c.rect(1, -8, 6, 16); c.fill(); c.stroke();
    }
    c.restore();
  }
}

/** Offsets for shaking / rocking furniture: { dx, dy, rot } */
export function wobbleOf(it) {
  if (PARTY.has(it.type)) return partyWobble(it);
  const st = it.state, now = Date.now();
  if (it.type === 'washer' && st && st.laundry && !st.laundry.collected) {
    const L = st.laundry, p = (now - L.start) / L.dur;
    if (p >= 0 && p < 1) {
      const spin = p > 0.8, k = spin ? 1.8 : 0.9;
      return { dx: Math.sin(now / 38) * k, dy: Math.cos(now / 47) * k * 0.7, rot: 0 };
    }
  }
  if (it.type === 'beanbag' && st) {
    const seated = (S.player.seat && S.player.seat.id === it.id) || S.remote.some(r => r.seat && r.seat.id === it.id);
    if (st._fluff && now - st._fluff < 800) {                          // fluffing: shaken left and right, settling
      const p = (now - st._fluff) / 800, k = (1 - p) * 2.6;
      return { dx: Math.sin(now / 45) * k, dy: Math.cos(now / 60) * k * 0.6, rot: Math.sin(now / 55) * 0.05 * (1 - p) };
    }
    if (st._plop && now - st._plop < 600) {                            // plop: squashes down, then settles
      const p = (now - st._plop) / 600;
      return { dx: 0, dy: Math.sin(p * Math.PI * 3) * (1 - p) * 2.2, rot: 0 };
    }
    if (seated) return { dx: 0, dy: Math.sin(now / 900) * 0.5, rot: 0 };   // slow breathing while you sit in it
  }
  if (it.type === 'rocker' && S.player.seat && S.player.seat.id === it.id) {
    const sp = S.player.seat.spin;
    return { dx: 0, dy: 0, rot: Math.sin(now / 420) * 0.07 + (sp ? Math.max(-0.12, Math.min(0.12, sp.v * 0.012)) : 0) };
  }
  return null;
}

export function washerPhase(L, now = Date.now()) {
  const p = (now - L.start) / L.dur;
  if (L.collected) return 'empty';
  if (p >= 1) return 'done';
  if (p < 0.6) return 'wash';
  if (p < 0.82) return 'rinse';
  return 'spin';
}

/** Drawn inside the item's rotated frame; local units: 48 = one tile, origin = centre. */
export function drawItemFx(c, it) {
  const st = it.state; if (!st) return;
  const now = Date.now();
  if (it.type === 'sprinkler') { drawSprinkler(c, it, st, now); return; }
  if (it.type === 'fan') { drawFan(c, it, st, now); return; }
  if (it.type === 'heater') { drawHeater(c, st, now); return; }
  if (it.type === 'toaster') { drawToaster(c, st, now); return; }
  if (it.type === 'vending') { drawVending(c, st, now); return; }
  if (it.type === 'printer') { drawPrinter(c, st, now); return; }
  if (it.type === 'weightbench') { drawBench(c, st, now); return; }
  if (it.type === 'dishwasher') { drawDishwasher(c, st, now); return; }
  if (it.type === 'popcorn') { drawPopcorn(c, st, now); return; }
  if (it.type === 'blender') { drawBlender(c, st, now); return; }
  if (it.type === 'lavalamp') { drawLava(c, st, now); return; }
  if (it.type === 'exbike') { drawBike(c, st, now); return; }
  if (it.type === 'gclock') { drawClockHands(c, now); return; }
  if (it.type === 'sink' && st._sink) {
    const s = st._sink, t = (now - s.start) / 1000;
    if (t > 9) return;
    c.save(); c.beginPath(); c.roundRect(-12, -6, 24, 18, 6); c.clip();
    let level = 0, water = null, foam = 0;
    if (t < 1.6) { level = t / 1.6; foam = 1; }
    else if (t < 5) { level = 1; foam = 1; }
    else if (t < 6.6) { level = 1; foam = 1 - (t - 5) / 1.6; water = (t - 5) / 1.6; }
    else { level = 1 - (t - 6.6) / 2.4; water = 1; }
    const top = 12 - 18 * Math.max(0, level);
    c.fillStyle = water != null ? `rgba(${Math.round(191 - 110 * water)},${Math.round(232 - 60 * water)},255,0.95)` : 'rgba(210,240,255,0.9)';
    c.fillRect(-12, top, 24, 20);
    if (foam > 0) {
      for (let i = 0; i < 26; i++) {
        const bx = -11 + ((i * 7.3) % 22), by = top + 2 + ((i * 5.1) % 9) + Math.sin(now / 300 + i) * 0.8;
        const r = 1.8 + (i % 4) * 0.7 * foam;
        c.fillStyle = `rgba(255,255,255,${0.95 * foam})`; c.strokeStyle = `rgba(150,190,230,${0.7 * foam})`; c.lineWidth = 0.4;
        c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.stroke();
      }
    }
    if (t > 6.6) {   // whirlpool
      const a = now / 120;
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.9;
      for (let k = 0; k < 2; k++) { c.beginPath(); for (let j = 0; j < 22; j++) { const r = 8 - j * 0.34, an = a + j * 0.5 + k * 3.14; c.lineTo(Math.cos(an) * r, 3 + Math.sin(an) * r * 0.7); } c.stroke(); }
    }
    c.restore();
    if (t < 6.6) {   // tap stream
      c.fillStyle = water != null ? 'rgba(80,150,255,0.9)' : 'rgba(150,215,255,0.9)';
      c.fillRect(-1, -17, 2, 15 + Math.sin(now / 60) * 1);
    }
    return;
  }
  if (it.type === 'washer' && st.laundry) {
    const L = st.laundry, ph = washerPhase(L), p = (now - L.start) / L.dur;
    if (ph === 'empty') return;
    c.save(); c.beginPath(); c.arc(0, 5, 9.5, 0, 7); c.clip();
    c.fillStyle = ph === 'done' ? '#cfe9f7' : '#7fb9dc'; c.fillRect(-10, -5, 20, 20);
    if (ph === 'wash' || ph === 'rinse') {
      const lvl = ph === 'wash' ? Math.max(0, Math.min(1, p / 0.12)) : 1 - (p - 0.6) / 0.22 * 0.3;
      c.fillStyle = ph === 'wash' ? 'rgba(240,250,255,.9)' : 'rgba(90,170,255,.85)';
      c.fillRect(-10, 14 - 17 * lvl, 20, 20);
    }
    const rate = ph === 'spin' ? 14 : ph === 'done' ? 0 : 4;
    const ang = ph === 'done' ? 0.4 : now / 1000 * rate;
    const cols = [L.shirt, L.pants, L.shirt, '#ffffff'];
    cols.forEach((col, i) => {
      const a = ang + i * 1.57, r = ph === 'spin' ? 6.4 : 4.5;
      c.save(); c.translate(Math.cos(a) * r, 5 + Math.sin(a) * r); c.rotate(a * 2);
      c.fillStyle = col; c.strokeStyle = '#1b2336'; c.lineWidth = 0.6; c.fillRect(-3, -2.4, 6, 4.8); c.strokeRect(-3, -2.4, 6, 4.8); c.restore();
    });
    if (ph === 'wash') for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(Math.sin(now / 400 + i * 2) * 7, 5 + Math.cos(now / 330 + i * 3) * 7, 1.1 + (i % 3) * .5, 0, 7); c.fill(); }
    if (ph === 'spin') { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 5, 3 + i * 3, ang * 2 + i, ang * 2 + i + 2); c.stroke(); } }
    c.restore();
    c.fillStyle = ph === 'done' ? '#3ddc84' : '#ffb347'; c.beginPath(); c.arc(-12, -9.5, 1.7, 0, 7); c.fill();
    if (ph === 'done') {   // ready marker, drawn upright
      c.save(); c.rotate(-it.rot * Math.PI / 2); c.font = '18px sans-serif'; c.textAlign = 'center';
      c.fillText('\u{1F455}', 0, -26 + Math.sin(now / 300) * 3); c.restore();
    }
  }
}

/** Soap bubbles around the player's hands while scrubbing. */
export function drawScrub(c, P) {
  const now = performance.now();
  for (let i = 0; i < 7; i++) {
    const a = now / 260 + i * 1.9, r = 6 + (i % 3) * 3;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(140,190,235,.8)'; c.lineWidth = 0.8;
    c.beginPath(); c.arc(P.x + Math.cos(a) * r, P.y - 14 - ((now / 40 + i * 9) % 18), 1.6 + (i % 3), 0, 7); c.fill(); c.stroke();
  }
}

// ---- sprinkler: a rotating jet or a full ring of water, drawn from the tile centre; reach matches player.js SPRAY_REACH ----
const SPR_REACH = [0, 60, 84, 108];       // water reach in px from the centre (off / low / medium / high)
const SPR_RPS = [0, 0.3, 0.55, 0.9];      // jet turns per second
function drawSprinkler(c, it, st, now) {
  const sp = Math.max(0, Math.min(3, (st.speed | 0))); if (!sp) return;
  const ring = st.mode === 'ring', R = SPR_REACH[sp], t = now / 1000, col = COLOR_HEX[it.color] || '#8a919a';
  const phi = t * SPR_RPS[sp] * Math.PI * 2;
  // wet ground under the spray
  if (ring) { c.fillStyle = 'rgba(70,130,200,0.13)'; c.beginPath(); c.arc(0, 0, R * 0.95, 0, 7); c.fill(); }
  else {
    c.fillStyle = 'rgba(70,130,200,0.12)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.92, phi - 0.9, phi); c.closePath(); c.fill();
  }
  const angles = [];
  if (ring) for (let i = 0; i < 14; i++) angles.push(i * Math.PI * 2 / 14 + t * 0.15);
  else angles.push(phi, phi - 0.12, phi - 0.24);
  const n = 9, spd = 0.7 + sp * 0.25;
  angles.forEach((a, j) => {
    const ca = Math.cos(a), sa = Math.sin(a), w = ring ? 1 : (j === 0 ? 1 : 0.55 - j * 0.12);
    for (let k = 0; k < n; k++) {
      const ph = (t * spd + k / n + j * 0.07) % 1, r = 13 + ph * (R - 13), lift = Math.sin(ph * Math.PI) * 5;
      const x = ca * r, y = sa * r - lift, rad = (2.3 - ph * 1.1) * (0.7 + w * 0.3), al = (0.95 - ph * 0.35) * w;
      c.fillStyle = `rgba(70,130,200,${al * 0.7})`; c.beginPath(); c.arc(x, y, rad + 0.8, 0, 7); c.fill();
      c.fillStyle = `rgba(255,255,255,${al})`; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
      if (ph > 0.88) { c.strokeStyle = `rgba(255,255,255,${(1 - ph) * 6 * w * 0.8})`; c.lineWidth = 0.8; c.beginPath(); c.ellipse(ca * r, sa * r, 3, 1.6, 0, 0, 7); c.stroke(); }
    }
  });
  // moving head: a spinning cross (ring) or a single arm (jet)
  c.lineCap = 'round';
  const arms = ring ? 4 : 1, hp = ring ? t * 3 * sp : phi;
  for (let i = 0; i < arms; i++) {
    const a = hp + i * Math.PI * 2 / arms, x = Math.cos(a) * 7, y = Math.sin(a) * 7;
    c.strokeStyle = 'rgba(20,24,34,0.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke();
    c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke();
  }
  c.fillStyle = '#e8f3ff'; c.strokeStyle = '#5a5e66'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill(); c.stroke();
}

// ---- fan: blades seen edge-on from above, spinning with the speed setting, plus moving wind streaks in front ----
const FAN_RPS = [0, 5, 9, 15];             // blade turns per second (off / low / medium / high)
const FAN_REACH_PX = [0, 96, 144, 192];    // wind length from the fan centre (matches player.js windPush)
function drawFan(c, it, st, now) {
  const sp = Math.max(0, Math.min(3, (st.speed | 0)));
  const col = COLOR_HEX[it.color] || '#8a919a';
  // local frame: origin = tile centre, the fan faces +y. The guard is the strip y 8..18.
  const phi = sp ? now / 1000 * FAN_RPS[sp] * Math.PI * 2 : 0.5;
  if (sp) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-17, 9, 34, 8); }
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const x = Math.cos(phi + i * Math.PI * 2 / 3) * 16;
    c.strokeStyle = 'rgba(20,24,34,0.55)'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(0, 13); c.lineTo(x, 13); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 13); c.lineTo(x, 13); c.stroke();
  }
  c.fillStyle = '#4a515b'; c.beginPath(); c.arc(0, 13, 2.2, 0, 7); c.fill();
  if (!sp) return;
  const reach = FAN_REACH_PX[sp] - 24, n = 8 + sp * 3, speed = 0.55 + sp * 0.3;
  for (let i = 0; i < n; i++) {
    const ph = (now / 1000 * speed + i * 0.6180339) % 1;
    const x = (((i * 37) % 100) / 100 - 0.5) * 42 + Math.sin(now / 400 + i) * 1.5;
    const y = 22 + ph * reach, a = Math.sin(ph * Math.PI) * 0.8, len = 7 + sp * 2;
    c.strokeStyle = `rgba(70,130,200,${a * 0.7})`; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${Math.min(1, a * 1.2)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke();
  }
}

// ---- grandfather clock: the hands show your real local time ----
function drawClockHands(c, now) {
  const d = new Date(now), ms = d.getMilliseconds() / 1000, s = d.getSeconds() + ms, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  const hand = (turn, len, w, col) => {
    const a = turn * Math.PI * 2; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -2); c.lineTo(Math.sin(a) * len, -2 - Math.cos(a) * len); c.stroke();
  };
  hand(h / 12, 6, 2.2, '#2a2a2a'); hand(m / 60, 9, 1.5, '#2a2a2a'); hand(s / 60, 9.6, 0.8, '#d13b3b');
  c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(0, -2, 1.3, 0, 7); c.fill();
}

// ---- shower: water falls over whoever is inside (drawn above the player), with steam, foam and splashes ----
export function drawShowerWater(c, it, ctr) {
  const sh = it.state && it.state._shower; if (!sh) return;
  const now = performance.now(), t = (Date.now() - sh.start) / 1000;
  if (t < 0) return;
  const hot = sh.temp === 'hot', cold = sh.temp === 'cold';
  const on = Math.min(1, t / 0.5);
  c.save();
  // fogged glass
  c.fillStyle = `rgba(235,246,255,${Math.min(cold ? 0.06 : 0.2, t * 0.03) * on})`;
  c.fillRect(ctr.x - 22, ctr.y - 24, 44, 48);
  // rain from the overhead head, seen from above: droplets land on the head and shoulders and ring out
  for (let i = 0; i < 14; i++) {
    const ph = (now / 1000 * 1.5 + i * 0.618) % 1, an = i * 2.399, rad = Math.sqrt(((i * 37) % 100) / 100) * 18;
    const x = ctr.x + Math.cos(an) * rad, y = ctr.y + 2 + Math.sin(an) * rad * 0.95;
    c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - ph)})`; c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(x, y, 0.8 + ph * 3.4, 0.8 + ph * 3, 0, 0, 7); c.stroke();
    if (ph < 0.25) { c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
  }
  // steam rising (warm and hot water only)
  if (!cold) {
    const n = hot ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const ph = (now / 1000 * 0.35 + i / n) % 1;
      const x = ctr.x + Math.sin(i * 2.3 + now / 900) * 14, y = ctr.y - 10 - ph * 22;
      c.fillStyle = `rgba(255,255,255,${(hot ? 0.3 : 0.18) * Math.sin(ph * Math.PI) * on})`;
      c.beginPath(); c.arc(x, y, 5 + ph * 6, 0, 7); c.fill();
    }
  }
  // lather foam on the hair and shoulders
  if (sh.phase === 'lather') {
    for (let i = 0; i < 9; i++) {
      const an = i * 2.1, rad = 1 + ((i * 17) % 7), x = ctr.x + Math.cos(an) * rad * 1.15, y = ctr.y + 1 + Math.sin(an) * rad * 0.9 + Math.sin(now / 250 + i) * 0.8;
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.strokeStyle = 'rgba(150,190,230,0.8)'; c.lineWidth = 0.6;
      c.beginPath(); c.arc(x, y, 1.2 + (i % 3) * 0.6, 0, 7); c.fill(); c.stroke();
    }
  }
  c.restore();
}

/** The character seen from directly above (used while standing in the shower so nothing sticks out of the stall).
 *  Faces down the screen. look = the player's look; scrub = arms rub the head. */
export function drawTopDownPerson(c, look, x, y, scrub) {
  const now = performance.now(), OL = '#1b2336';
  const skin = look.skin || '#f1c27d', shirt = look.shirt || '#4a6fd8', hair = look.hair || '#4a3426', style = look.style || 'short';
  const ell = (cx, cy, rx, ry, fill, stroke, lw) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.4; c.stroke(); } };
  c.save(); c.translate(x + (scrub ? Math.sin(now / 55) * 1.1 : 0), y);
  ell(0, 4, 16, 12, 'rgba(0,0,0,0.16)');
  // hair that hangs behind the head
  if (style === 'long') ell(0, 1, 11.5, 12, hair, OL);
  if (style === 'ponytail') { ell(0, -11, 3.6, 5, hair, OL); }
  if (style === 'bun') ell(0, -9.5, 4.8, 4.8, hair, OL);
  // arms and hands (rubbing the head while lathering)
  const hand = side => {
    const sx = side * 13, sy = -1, hx = scrub ? side * (6 + Math.sin(now / 90 + side) * 2.5) : side * 11.5, hy = scrub ? 0 + Math.cos(now / 80 + side) * 2.5 : 8;
    c.strokeStyle = OL; c.lineWidth = 6.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = shirt; c.lineWidth = 4.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy); c.stroke();
    ell(hx, hy, 2.8, 2.8, skin, OL, 1);
  };
  if (!scrub) { hand(-1); hand(1); }
  // shoulders
  ell(0, -1, 15.5, 7.4, shirt, OL, 1.6);
  // head: skin, then hair slightly towards the back so a sliver of face shows at the front
  ell(0, 1, 8.6, 8.6, skin, OL, 1.4);
  if (style === 'buzz') { c.globalAlpha = 0.5; ell(0, 0.4, 8.6, 8.4, hair); c.globalAlpha = 1; }
  else if (style === 'mohawk') ell(0, 0.4, 2.8, 8.6, hair, OL, 1);
  else {
    if (style === 'spiky') for (let a = 0; a < 7; a++) { const an = a / 7 * Math.PI * 2; ell(Math.cos(an) * 8.4, 0.4 + Math.sin(an) * 8.4, 2.1, 2.1, hair); }
    ell(0, -0.6, 8.7, 8.2, hair, OL, 1.2);
  }
  ell(0, 9.4, 1.7, 1.5, skin);                         // nose, so you can tell which way you face
  if (scrub) { hand(-1); hand(1); }
  c.restore();
}

/** Exercise bike: spinning flywheel, alternating pedals and a lit console while somebody rides it. */
function drawBike(c, st, now) {
  const R = st._ride; if (!R) return;
  const t = (now - R.start) / 1000;
  let spd = R.mode === 'hill' ? 5 : R.mode === 'interval' ? (Math.floor(t / 4) % 2 ? 6 : 15) : 9;
  const a = R.a = (R.a || 0) + spd * 0.016;
  const col = R.mode === 'hill' ? '#ff9a3c' : R.mode === 'interval' ? (spd > 10 ? '#ff5a5a' : '#8ff0a4') : '#8ff0a4';
  c.fillStyle = '#3b3e47'; c.beginPath(); c.arc(-1, -2, 8, 0, 7); c.fill();
  c.strokeStyle = '#9aa0ad'; c.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const an = a + i * Math.PI / 2;
    c.beginPath(); c.moveTo(-1, -2); c.lineTo(-1 + Math.cos(an) * 7.4, -2 + Math.sin(an) * 7.4); c.stroke();
  }
  c.fillStyle = '#565a66'; c.beginPath(); c.arc(-1, -2, 2.2, 0, 7); c.fill();
  c.fillStyle = '#14151a';
  c.fillRect(-12, 3 + Math.sin(a * 0.6) * 3.5, 5, 7);
  c.fillRect(5, 3 - Math.sin(a * 0.6) * 3.5, 5, 7);
  c.fillStyle = col; c.fillRect(-4.5, -13, 7 * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3))), 1.6);
}

// ---- lava lamp: wax blobs drift inside the glass (origin = tile centre, glass radius ~11) ----
function drawLava(c, st, now) {
  const on = !!st.on, col = st.wax || '#ff8a3d', t = now / 1000 * (on ? 1 : 0.05);
  c.save(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.clip();
  if (on) { c.fillStyle = col; c.globalAlpha = 0.22; c.fillRect(-12, -12, 24, 24); c.globalAlpha = 1; }
  for (let i = 0; i < 5; i++) {
    const a = t * (0.6 + i * 0.17) + i * 1.9, r = 2.4 + (i % 3) * 1.3 + Math.sin(t * 1.3 + i) * 0.8;
    const x = Math.cos(a) * (5 - (i % 2) * 1.5), y = Math.sin(a * 0.8 + i) * 5;
    c.fillStyle = col; c.globalAlpha = on ? 0.95 : 0.35;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.globalAlpha = on ? 0.35 : 0.1;
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); c.fill();
  }
  c.restore(); c.globalAlpha = 1;
}

// ---- toaster: glowing coils while toasting, then the food pops up out of the slots (local origin = tile centre) ----
function drawToaster(c, st, now) {
  const H = st.heat; if (!H) return;
  const p = (now - H.start) / H.dur, done = p >= 1;
  for (const y of [-6, 3]) {
    if (!done) {
      const pulse = 0.55 + Math.sin(now / 160) * 0.2 + p * 0.25;
      c.fillStyle = `rgba(255,${Math.round(150 - 70 * p)},40,${pulse})`;
      c.beginPath(); c.roundRect(-14, y, 28, 6, 2.5); c.fill();
      c.strokeStyle = `rgba(255,220,120,${pulse})`; c.lineWidth = 0.8;
      for (let i = -12; i <= 12; i += 4) { c.beginPath(); c.moveTo(i, y + 1); c.lineTo(i + 2, y + 5); c.stroke(); }
    } else {
      const pop = Math.min(1, (now - H.start - H.dur) / 250), lift = 4 * (1 - Math.pow(1 - pop, 2));
      c.fillStyle = H.col; c.strokeStyle = 'rgba(70,40,10,.8)'; c.lineWidth = 0.8;
      c.beginPath(); c.roundRect(-13, y - lift, 26, 6, 2.5); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-11, y - lift + 1, 14, 1.4);
    }
  }
}

// ---- vending machine: the can drops from the shelf into the tray, display flashes (local origin = tile centre; window x -14..6, tray y 11..18) ----
function drawVending(c, st, now) {
  const V = st.vend; if (!V) return;
  const p = Math.min(1, (now - V.start) / 1800), run = p < 1;
  const y = run ? -14 + 25 * p * p : 11;      // accelerating fall, then rests in the tray
  c.fillStyle = V.col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.6;
  c.beginPath(); c.rect(-6, y, 4.4, 7); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-5.2, y + 0.8, 1, 5);
  if (run) { c.fillStyle = `rgba(143,240,164,${0.5 + Math.sin(now / 80) * 0.5})`; c.beginPath(); c.arc(11, -14, 1.2, 0, 7); c.fill(); }
}

// ---- printer: the page feeds out of the front slot while the head lights blink (local origin = tile centre; slot is y 5..9) ----
function drawPrinter(c, st, now) {
  const J = st.job; if (!J) return;
  const p = Math.min(1, (now - J.start) / J.dur), run = p < 1, len = 2 + 11 * p;
  c.fillStyle = '#fbfbf8'; c.strokeStyle = 'rgba(90,95,105,.8)'; c.lineWidth = 0.6;
  c.beginPath(); c.rect(-10, 7, 20, len); c.fill(); c.stroke();
  if (J.kind === 'text') {
    c.fillStyle = '#4a4f5a'; for (let y = 9; y < 7 + len - 1; y += 2.4) c.fillRect(-8, y, 10 + ((y * 7) % 6), 0.9);
  } else if (J.kind === 'photo') {
    const g = c.createLinearGradient(0, 7, 0, 7 + len); g.addColorStop(0, '#7fc6f6'); g.addColorStop(0.6, '#f6d43c'); g.addColorStop(1, '#2fa953');
    c.fillStyle = g; c.fillRect(-8, 8, 16, Math.max(0, len - 2));
  } else {
    c.fillStyle = '#e03c3c'; c.fillRect(-8, 8, 16, Math.max(0, len - 2));
    c.fillStyle = '#ffffff'; c.fillRect(-5, 10, 10, 1.6); if (len > 7) c.fillRect(-3, 13, 6, 1.2);
  }
  if (run) { c.fillStyle = `rgba(143,240,164,${0.5 + Math.sin(now / 100) * 0.5})`; c.beginPath(); c.arc(9, 0, 1.6, 0, 7); c.fill();
    c.fillStyle = `rgba(255,255,255,${0.35 + Math.sin(now / 60) * 0.2})`; c.fillRect(-10, 6, 20, 1); }
}

// ---- weight bench: while someone lifts, the barbell swells (towards the camera) and shrinks again each rep (local origin = tile centre; bar sits at y = +6.5) ----
function drawBench(c, st, now) {
  const L = st._lift; if (!L) return;
  const k = 0.5 - 0.5 * Math.cos(((now - L.start) / L.per) * Math.PI * 2), s = 1 + 0.16 * k;
  c.save(); c.translate(0, 6.5); c.scale(s, s);
  c.fillStyle = `rgba(0,0,0,${0.12 + 0.1 * k})`; c.fillRect(-24, 2, 48, 3);
  c.fillStyle = '#c7ccd3'; c.strokeStyle = '#8b919a'; c.lineWidth = 0.5; c.fillRect(-24, -1.5, 48, 3); c.strokeRect(-24, -1.5, 48, 3);
  for (const sx of [-1, 1]) {
    c.fillStyle = '#2a2d34'; c.fillRect(sx < 0 ? -21 : 17, -9.5, 4, 19);
    c.fillStyle = '#3a3e48'; c.fillRect(sx < 0 ? -16 : 12, -7.5, 3, 15);
  }
  c.restore();
}

// ---- dishwasher: spray arm whirls and water falls behind the glass (local origin = tile centre; glass x -13.5..13.5, y -4.5..11.5), then steam, then sparkles ----
function drawDishwasher(c, st, now) {
  const J = st.dw; if (!J) return;
  const p = (now - J.start) / J.dur, run = p < 1, wash = p < 0.75;
  c.save(); c.beginPath(); c.roundRect(-13.5, -4.5, 27, 16, 2); c.clip();
  if (run && wash) {
    c.fillStyle = 'rgba(150,210,255,.3)'; c.fillRect(-14, -5, 28, 17);
    const len = 11 * Math.cos(now / 170);
    c.strokeStyle = '#6b7684'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-len, 0); c.lineTo(len, 0); c.stroke();
    c.fillStyle = '#e8f6ff';
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1, x = side * len * (0.35 + (i % 5) * 0.16) + Math.sin(now / 200 + i) * 1.2;
      const y = ((now / 28) * (0.5 + (i % 3) * 0.25) + i * 7) % 14;
      c.beginPath(); c.arc(x, y - 1, 0.6 + (i % 3) * 0.2, 0, 7); c.fill();
    }
  } else if (run) {
    for (let i = 0; i < 7; i++) {
      const t = ((now / 900) + i / 7) % 1, x = -10 + i * 3.4 + Math.sin(now / 400 + i) * 1.5;
      c.fillStyle = `rgba(255,255,255,${0.5 * (1 - t)})`; c.beginPath(); c.arc(x, 11 - t * 15, 1.6 + t * 1.8, 0, 7); c.fill();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const tw = (Math.sin(now / 260 + i * 1.9) + 1) / 2, x = -11 + i * 4.4, y = 6 + ((i * 5) % 5);
      c.strokeStyle = `rgba(255,255,255,${0.35 + tw * 0.65})`; c.lineWidth = 0.7;
      const s = 0.8 + tw * 1.2; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
    }
  }
  c.restore();
  // progress bar in the display + status light (amber blinking while running, green when done)
  c.fillStyle = run ? '#6f8cff' : '#8ff0a4'; c.fillRect(-13, -13.8, 12 * Math.min(1, p), 1.6);
  c.fillStyle = run ? `rgba(255,190,70,${0.45 + Math.sin(now / 220) * 0.45})` : '#8ff0a4'; c.beginPath(); c.arc(14, -13, 1.6, 0, 7); c.fill();
}

// ---- popcorn machine: kernels pop and bounce in the glass, then a heap stays until scooped (local origin = tile centre; glass x -14..14, y -14..12) ----
function drawPopcorn(c, st, now) {
  const P = st.pop; if (!P) return;
  const p = (now - P.start) / P.dur, run = p < 1;
  c.save(); c.beginPath(); c.rect(-14, -14, 28, 26); c.clip();
  const heap = Math.min(1, p) * 9;
  c.fillStyle = P.col; c.strokeStyle = 'rgba(120,80,20,.5)'; c.lineWidth = 0.4;
  for (let i = 0; i < 26; i++) {
    const hx = -12 + (i * 7) % 24, hy = 12 - heap * (0.35 + ((i * 3) % 7) / 10);
    if (heap * (0.35 + ((i * 3) % 7) / 10) < 1) continue;
    c.beginPath(); c.arc(hx, hy, 2.2, 0, 7); c.fill(); c.stroke();
  }
  if (run) {
    for (let i = 0; i < 9; i++) {
      const ph = (now / 520 + i * 0.37) % 1, x = -10 + ((i * 11) % 20) + Math.sin(now / 200 + i) * 2, y = 8 - Math.sin(ph * Math.PI) * 18;
      c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); c.stroke();
    }
  }
  c.restore();
  if (run) { c.fillStyle = `rgba(255,210,122,${0.6 + Math.sin(now / 110) * 0.4})`; c.beginPath(); c.arc(0, -22, 1.8, 0, 7); c.fill(); }
}

// ---- blender: the jar shakes and the drink swirls while it runs, then stays full until poured (local origin = tile centre; jar is x -10..10, y -16..6) ----
function drawBlender(c, st, now) {
  const M = st.mix; if (!M) return;
  const p = (now - M.start) / M.dur, run = p < 1;
  const sx = run ? Math.sin(now / 38) * 0.6 : 0;
  c.save(); c.translate(sx, 0);
  c.beginPath(); c.moveTo(-8, -15); c.lineTo(8, -15); c.lineTo(5.5, 5); c.lineTo(-5.5, 5); c.closePath(); c.clip();
  const top = run ? 4 - 17 * Math.min(1, p * 4) : -11;
  c.fillStyle = M.col; c.fillRect(-10, top, 20, 24);
  if (run) {
    for (let i = 0; i < 8; i++) {
      const a = now / 90 + i * 0.8, r = 2 + (i % 3) * 1.6;
      c.fillStyle = `rgba(255,255,255,${0.35 - (i % 3) * 0.08})`;
      c.beginPath(); c.arc(Math.cos(a) * r, top + 3 + ((i * 5) % 12) + Math.sin(a) * 1.4, 1.3, 0, 7); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(0, top + 1.5, 6, 1.6, 0, 0, 7); c.stroke();
  } else {
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-7, top, 14, 1.6);
  }
  c.restore();
  if (run) {   // motor light flicker
    c.fillStyle = `rgba(143,240,164,${0.6 + Math.sin(now / 90) * 0.4})`; c.beginPath(); c.arc(7, 12.5, 1.6, 0, 7); c.fill();
  }
}

// ---- space heater: glowing bars and rising heat shimmer (local origin = tile centre; grill is y -11..4) ----
function drawHeater(c, st, now) {
  const lvl = st.lvl | 0; if (!lvl) return;
  const pulse = 0.7 + Math.sin(now / 240) * 0.15;
  for (let i = 0; i < 4; i++) {
    const y = -9 + i * 3.6;
    c.fillStyle = lvl === 2 ? `rgba(255,${90 + i * 18},30,${pulse})` : `rgba(255,${150 + i * 14},70,${pulse * 0.7})`;
    c.beginPath(); c.roundRect(-11, y, 22, 1.8, 0.9); c.fill();
  }
  c.lineCap = 'round'; c.lineWidth = 1.2;
  for (let i = 0; i < 4 * lvl; i++) {
    const ph = (now / 1000 * (0.5 + lvl * 0.25) + i * 0.37) % 1, x = -10 + ((i * 13) % 20) + Math.sin(now / 300 + i) * 1.5;
    c.strokeStyle = `rgba(255,190,120,${Math.sin(ph * Math.PI) * 0.5})`;
    c.beginPath(); c.moveTo(x, 6 + ph * 14); c.quadraticCurveTo(x + 2, 9 + ph * 14, x, 12 + ph * 14); c.stroke();
  }
}
