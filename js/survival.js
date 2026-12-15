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
// Blockhaven - shared runtime state (everything that is not saved in the world file)
// Blockhaven - survival mode: health, hunger and energy (only runs in worlds set to Survival)
import { S } from './state.js';
import * as W from './world.js';
import { toast } from './ui.js';

const KEY = 'blockhaven.surv.';
const HUNGER_PER_S = 0.35, ENERGY_PER_S = 0.22, STARVE_PER_S = 1.2, REGEN_PER_S = 0.8, SLEEP_PER_S = 7;
export const stats = { health: 100, hunger: 100, energy: 100, time: 0, best: 0 };   // time = seconds survived since the last collapse
const DAY_S = 600;   // one survival day = 10 minutes of play
let id = null, el = null, saveT = 0, warn = 0;

const clamp = v => Math.max(0, Math.min(100, v));
/** Walking speed multiplier: tired or starving players move slower. */
export const speedMul = () => (S.gameMode === 'survival' ? (stats.energy < 15 || stats.hunger < 10 ? 0.6 : stats.energy < 35 || stats.hunger < 25 ? 0.82 : 1) : 1);
export const active = () => S.gameMode === 'survival';

function mount() {
  if (el) return;
  el = document.createElement('div'); el.id = 'survHud';
  el.innerHTML = '<div class="sv-day"></div>' + [['health', 'Health', '#ef4444'], ['hunger', 'Hunger', '#f59e0b'], ['energy', 'Energy', '#38bdf8']]
    .map(([k, n, c]) => `<div class="sv-row"><span>${n}</span><div class="sv-bar"><i data-k="${k}" style="background:${c}"></i></div></div>`).join('');
  document.body.appendChild(el);
}

function paint() {
  if (!el) return;
  const dn = el.querySelector('.sv-day'); if (dn) dn.textContent = 'Day ' + (Math.floor(stats.time / DAY_S) + 1) + '  (best ' + (Math.floor(stats.best / DAY_S) + 1) + ')';
  el.classList.toggle('low-health', stats.health < 30);
  for (const k of ['hunger', 'energy']) { const b = el.querySelector(`i[data-k="${k}"]`); if (b) b.classList.toggle('low', stats[k] < 20); }
  document.body.classList.toggle('sv-hurt', active() && S.started && stats.health < 30);
  el.classList.toggle('hidden', !(active() && S.started));
  for (const i of el.querySelectorAll('i')) i.style.width = Math.round(stats[i.dataset.k]) + '%';
}

export function save() { if (id) try { localStorage.setItem(KEY + id, JSON.stringify(stats)); } catch (e) { /* storage blocked */ } }

/** Called when leaving a world: hides the bars and the red glow. */
export function hide() { save(); document.body.classList.remove('sv-hurt'); if (el) el.classList.add('hidden'); }

/** Called when a world is opened. */
export function begin(worldId) {
  id = worldId; mount();
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY + id) || 'null'); } catch (e) { /* fresh */ }
  Object.assign(stats, { health: 100, hunger: 100, energy: 100, time: 0, best: 0 }, s || {});
  paint();
}

export const eat = n => { if (active()) { stats.hunger = clamp(stats.hunger + n); save(); } };
export const rest = n => { if (active()) { stats.energy = clamp(stats.energy + n); save(); } };
export const heal = n => { if (active()) { stats.health = clamp(stats.health + n); save(); } };

function die(respawn) {
  const days = Math.floor(stats.time / DAY_S) + 1;
    Object.assign(stats, { health: 60, hunger: 60, energy: 60, time: 0 });
  toast('You collapsed after ' + days + (days === 1 ? ' day' : ' days') + ' and woke up back home', 3200);
  respawn && respawn(); save();
}

/** Every frame while playing. */
export function tick(dt, respawn) {
  if (!active() || !S.started) { paint(); return; }
  const P = S.player, seat = P.seat;
  const item = seat && W.byId('item', seat.id);
  const asleep = !!(seat && seat.lying && item && item.type === 'bed');
  stats.time += dt; if (stats.time > stats.best) stats.best = stats.time;
  stats.hunger = clamp(stats.hunger - HUNGER_PER_S * dt * (asleep ? 0.3 : 1));
  if (asleep) { stats.energy = clamp(stats.energy + SLEEP_PER_S * dt); stats.health = clamp(stats.health + 2 * dt); }
  else stats.energy = clamp(stats.energy - ENERGY_PER_S * dt * (P.moving ? 1.6 : 1));
  if (stats.hunger <= 0 || stats.energy <= 0) stats.health = clamp(stats.health - STARVE_PER_S * dt);
  else if (stats.hunger > 50 && stats.energy > 30) stats.health = clamp(stats.health + REGEN_PER_S * dt);
  warn -= dt;
  if (warn <= 0 && (stats.hunger < 20 || stats.energy < 15)) { warn = 20; toast(stats.hunger < 20 ? 'You are starving. Find some food' : 'You are exhausted. Find a bed'); }
  if (stats.health <= 0) die(respawn);
  saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  paint();
}
