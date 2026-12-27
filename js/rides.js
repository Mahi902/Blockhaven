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
// Personal cars for world scripts (bh.car / bh.ride): a Blockhaven vehicle that belongs to one player, not to the world,
// so any number of players can drive at once, host or not. Nothing here is saved.
import { S } from './state.js';
import { engineStop } from './audio.js';
import { xOf, driveStart, driveUpdate, drawX, seatPos, kartSpec, forget } from './npcx.js';

const TYPES = ['gokart', 'familycar', 'vantor', 'sportbike', 'monstertruck'], TOP = 440;   // one top speed for every car, so races are fair
const others = new Map();   // player id -> ride
let mine = null;

function make(id, type, color, ang) {
  if (!TYPES.includes(type)) return null;
  const it = { id: 'ride:' + id, type, color: String(color || 'red'), rot: 0, x: 0, y: 0, state: {} };
  forget(it.id);
  const b = xOf(it); b.ang = Number(ang) || 0; b.spec = { ...kartSpec(it), base: TOP, acc: 520, boost: 1.15 };
  return it;
}
export const riding = () => mine;
export function setCar(type, color, ang) {
  if (mine) { engineStop(); forget(mine.id); mine = null; }
  if (!type) return;
  mine = make('me', type, color, ang); if (!mine) return;
  S.player.seat = null; S.path = null; const b = driveStart(mine); b.x = S.player.x; b.y = S.player.y; moveCar(S.player.x, S.player.y);
}
export function moveCar(x, y) { if (!mine) return; const b = xOf(mine); b.x = x; b.y = y; b.v = 0; const q = seatPos(mine, 0); S.player.x = q.x; S.player.y = q.y; }
export function rideStep(dt, dx, dy, ctl) {
  const P = S.player, b = driveUpdate(mine, dt, S.inputLock ? 0 : dx, S.inputLock ? 0 : dy, ctl), q = seatPos(mine, 0);
  if (S.inputLock) b.v = 0;
  P.seat = null; P.moving = false; P.x = q.x; P.y = q.y;
  P.dir = Math.abs(Math.cos(b.ang)) > Math.abs(Math.sin(b.ang)) ? (Math.cos(b.ang) > 0 ? 'right' : 'left') : (Math.sin(b.ang) > 0 ? 'down' : 'up');
}
export function setRide(id, type, color) {
  const old = others.get(id);
  if (!type) { if (old) forget(old.it.id); others.delete(id); return; }
  if (old && old.it.type === type && old.it.color === color) return;
  const it = make(id, type, color, 0); if (it) others.set(id, { it, x: null, y: null });
}
export function clearRides() { setCar(); [...others.keys()].forEach(id => setRide(id)); }

/** Draws the car under a player and seats them for this one frame. Call the returned function after drawing the player. */
export function underCar(c, p, id) {
  const o = id == null ? null : others.get(id), it = id == null ? mine : o && o.it;
  if (!it) return () => {};
  const b = xOf(it);
  if (o) {   // another player's car follows their position and faces the way they move
    if (o.x != null) { const dx = p.x - o.x, dy = p.y - o.y; if (dx * dx + dy * dy > 4) { b.ang = Math.atan2(dy, dx); o.x = p.x; o.y = p.y; } } else { o.x = p.x; o.y = p.y; }
    const s = b.spec.seats[0], co = Math.cos(b.ang), si = Math.sin(b.ang);
    b.x = p.x - (co * s[0] - si * s[1]); b.y = p.y - (si * s[0] + co * s[1]);
  }
  drawX(c, it);
  const seat = p.seat, mv = p.moving; p.seat = { drive: true }; p.moving = false;
  return () => { p.seat = seat; p.moving = mv; };
}
