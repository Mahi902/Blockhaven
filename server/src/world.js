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
// The server's copy of a world, and the rules every change has to pass before anybody else sees it.
// The rules mirror the game's own (js/world.js canPlace and friends) but are never stricter than the game, so an honest player is never refused.
import { isInt } from './util.js';

export const TILE = 48;
export const COLORS = ['white', 'light gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light blue', 'blue', 'purple', 'magenta', 'pink'];
export const FLOORS = ['water', ...COLORS];   // grows by itself: floors.js adds every floor found in the game's img/floor folder
export function setFloors(names) { const base = ['water', ...COLORS]; FLOORS.length = 0; for (const n of base.concat(names)) if (!FLOORS.includes(n)) FLOORS.push(n); }
export const LIMITS = { items: 3000, edges: 5000, rooms: 120, stateBytes: 4096 };
const cellKey = (x, y) => y * 4096 + x;

/** Item / edge state: small, plain JSON only. Returns a clean copy or null when it is not acceptable. */
export function cleanState(s, depth = 0) {
  if (s === null || s === undefined) return {};
  if (typeof s !== 'object' || Array.isArray(s) || depth > 3) return null;
  const o = {}; let n = 0;
  for (const [k, v] of Object.entries(s)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype' || k.length > 40) continue;
    if (k[0] === '_') continue;                                         // transient keys are never shared
    if (++n > 40) return null;
    if (v === null || typeof v === 'boolean') o[k] = v;
    else if (typeof v === 'number') { if (!Number.isFinite(v)) return null; o[k] = v; }
    else if (typeof v === 'string') { if (v.length > 400) return null; o[k] = v; }
    else if (Array.isArray(v)) { if (v.length > 64) return null; const a = []; for (const x of v) { if (x !== null && typeof x === 'object') { const c = cleanState(x, depth + 1); if (c === null || Array.isArray(x)) return null; a.push(c); } else if (typeof x === 'number' ? Number.isFinite(x) : (typeof x === 'string' ? x.length <= 400 : (typeof x === 'boolean' || x === null))) a.push(x); else return null; } o[k] = a; }
    else if (typeof v === 'object') { const c = cleanState(v, depth + 1); if (c === null) return null; o[k] = c; }
    else return null;
  }
  return JSON.stringify(o).length <= LIMITS.stateBytes ? o : null;
}

export class World {
  constructor(catalog, w = 40, h = 30) {
    this.cat = catalog; this.w = w; this.h = h; this.limits = { ...LIMITS };
    this.items = new Map(); this.edges = new Map(); this.rooms = new Map(); this.floors = new Map();
    this.occ = new Map(); this.emap = new Map();
  }
  clear() { this.items.clear(); this.edges.clear(); this.rooms.clear(); this.floors.clear(); this.occ.clear(); this.emap.clear(); }
  maps(kind) { return kind === 'i' ? this.items : kind === 'e' ? this.edges : this.rooms; }
  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  edgeInBounds(o, x, y) { return o === 'h' ? x >= 0 && x < this.w && y >= 0 && y <= this.h : x >= 0 && x <= this.w && y >= 0 && y < this.h; }
  foot(it) { const d = this.cat[it.type], odd = it.rot % 2 === 1; return { x: it.x, y: it.y, w: odd ? d.h : d.w, h: odd ? d.w : d.h }; }

  // ---- clean copies of what a player sent ------------------------------------------------------------------------------------
  /** Merges a patch (or a full object) over `base` and returns the cleaned whole, or null when something is wrong. Unknown fields are dropped. */
  cleanEntity(kind, id, src, base) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return null;
    const m = { ...(base || {}) }; m.id = id;
    const has = k => Object.prototype.hasOwnProperty.call(src, k);
    const str = (k, max) => { if (has(k)) { if (typeof src[k] !== 'string' || src[k].length > max) return false; m[k] = src[k]; } return true; };
    const nul = (k, set) => { if (has(k)) { const v = src[k]; if (v === null) m[k] = null; else if (typeof v === 'string' && set.includes(v)) m[k] = v; else return false; } return true; };
    const int = k => { if (has(k)) { if (!isInt(src[k]) || Math.abs(src[k]) > 4096) return false; m[k] = src[k]; } return true; };
    if (kind === 'i') {
      if (!str('type', 40) || !int('x') || !int('y') || !int('rot')) return null;
      const d = this.cat[m.type]; if (!d || d.edge) return null;
      if (!isInt(m.x) || !isInt(m.y) || !isInt(m.rot) || m.rot < 0 || m.rot > 3) return null;
      if (has('color')) { if (typeof src.color !== 'string' || !(COLORS.includes(src.color) || d.colors.includes(src.color))) return null; m.color = src.color; }
      if (typeof m.color !== 'string') m.color = d.colors[0];
      if (has('state')) { const s = cleanState(src.state); if (!s) return null; m.state = s; } else if (!m.state) m.state = {};
      return { id, type: m.type, x: m.x, y: m.y, rot: m.rot, color: m.color, state: m.state };
    }
    if (kind === 'e') {
      if (!str('type', 40) || !int('x') || !int('y')) return null;
      const d = this.cat[m.type]; if (!d || !d.edge) return null;
      if (has('o')) { if (src.o !== 'h' && src.o !== 'v') return null; m.o = src.o; }
      if (m.o !== 'h' && m.o !== 'v') return null;
      if (!isInt(m.x) || !isInt(m.y) || !this.edgeInBounds(m.o, m.x, m.y)) return null;
      if (has('color')) { if (typeof src.color !== 'string' || !(COLORS.includes(src.color) || d.colors.includes(src.color))) return null; m.color = src.color; }
      if (typeof m.color !== 'string') m.color = d.colors[0];
      if (has('state')) { const s = cleanState(src.state); if (!s) return null; m.state = s; } else if (!m.state) m.state = {};
      return { id, type: m.type, o: m.o, x: m.x, y: m.y, color: m.color, state: m.state };
    }
    if (kind === 'r') {
      if (has('name')) { if (typeof src.name !== 'string') return null; m.name = [...src.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()].slice(0, 24).join('') || 'Room'; }
      if (typeof m.name !== 'string') m.name = 'Room';
      if (!int('x') || !int('y') || !int('w') || !int('h')) return null;
      if (!isInt(m.x) || !isInt(m.y) || !isInt(m.w) || !isInt(m.h) || m.w < 1 || m.h < 1 || m.x < 0 || m.y < 0 || m.x + m.w > this.w || m.y + m.h > this.h) return null;
      if (!nul('floor', FLOORS) || !nul('wall', COLORS) || !nul('ceiling', COLORS)) return null;
      return { id, name: m.name, x: m.x, y: m.y, w: m.w, h: m.h, floor: m.floor == null ? null : m.floor, wall: m.wall == null ? null : m.wall, ceiling: m.ceiling == null ? null : m.ceiling };
    }
    return null;
  }

  // ---- rules ---------------------------------------------------------------------------------------------------------------
  canPlace(it, ignoreId) {
    const f = this.foot(it);
    if (f.x < 0 || f.y < 0 || f.x + f.w > this.w || f.y + f.h > this.h) return false;
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) {
      if (this.floors.get(x + ',' + y) === 'water') return false;
      const o = this.occ.get(cellKey(x, y)); if (o !== undefined && o !== ignoreId) return false;
    }
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x + 1; x < f.x + f.w; x++) if (this.emap.has('v' + x + ',' + y)) return false;
    for (let x = f.x; x < f.x + f.w; x++) for (let y = f.y + 1; y < f.y + f.h; y++) if (this.emap.has('h' + x + ',' + y)) return false;
    return true;
  }
  /** A tile a player may spawn on: on the map, no furniture on it, not water. */
  free(x, y) { return Number.isInteger(x) && Number.isInteger(y) && this.inBounds(x, y) && this.floors.get(x + ',' + y) !== 'water' && this.occ.get(cellKey(x, y)) === undefined; }
  /** The free tile nearest to (x, y), searching outwards, or null. */
  nearestFree(x, y) {
    x = Math.min(this.w - 1, Math.max(0, x | 0)); y = Math.min(this.h - 1, Math.max(0, y | 0));
    const maxR = Math.min(60, Math.max(this.w, this.h));
    for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (this.free(x + dx, y + dy)) return { x: x + dx, y: y + dy }; }
    return null;
  }
  waterBlocked(cells) { let n = 0; for (const [x, y] of cells) { const o = this.occ.get(cellKey(x, y)); const it = o === undefined ? null : this.items.get(o); if (it && it.type !== 'cat') n++; } return n; }

  // ---- index upkeep --------------------------------------------------------------------------------------------------------
  index(it) { const f = this.foot(it); for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) this.occ.set(cellKey(x, y), it.id); }
  unindex(it) { const f = this.foot(it); for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (this.occ.get(cellKey(x, y)) === it.id) this.occ.delete(cellKey(x, y)); }
  putItem(it) { const old = this.items.get(it.id); if (old) this.unindex(old); this.items.set(it.id, it); this.index(it); }
  dropItem(id) { const old = this.items.get(id); if (!old) return false; this.unindex(old); this.items.delete(id); return true; }
  putEdge(e) { const old = this.edges.get(e.id); if (old) this.emap.delete(old.o + old.x + ',' + old.y); this.edges.set(e.id, e); this.emap.set(e.o + e.x + ',' + e.y, e.id); }
  dropEdge(id) { const old = this.edges.get(id); if (!old) return false; if (this.emap.get(old.o + old.x + ',' + old.y) === id) this.emap.delete(old.o + old.x + ',' + old.y); this.edges.delete(id); return true; }

  get(kind, id) { return this.maps(kind).get(id) || null; }
  count() { return this.items.size + this.edges.size + this.rooms.size; }
  maxId() { let m = 0; for (const k of ['i', 'e', 'r']) for (const id of this.maps(k).keys()) if (id > m) m = id; return m; }

  /** The whole world as the text the game loads (js/world.js applySnapshot). */
  snapshot(next) {
    const floors = {}; for (const [k, v] of this.floors) floors[k] = v;
    return JSON.stringify({ w: this.w, h: this.h, next, items: [...this.items.values()], edges: [...this.edges.values()], floors, rooms: [...this.rooms.values()] });
  }

  /** Fills this world from a snapshot the game made. Everything is checked; what does not pass is left out. Returns { kept, dropped }. */
  load(text) {
    this.clear(); let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { kept: 0, dropped: 0 }; }
    if (!o || typeof o !== 'object') return { kept: 0, dropped: 0 };
    let kept = 0, dropped = 0; const seen = new Set();
    const ok = (kind, raw) => {
      const id = raw && raw.id; if (!isInt(id) || id < 1 || seen.has(kind + id)) { dropped++; return; }
      const c = this.cleanEntity(kind, id, raw, null); if (!c) { dropped++; return; }
      if (kind === 'i') { if (this.items.size >= this.limits.items || !this.canPlace(c, null)) { dropped++; return; } this.putItem(c); }
      else if (kind === 'e') { if (this.edges.size >= this.limits.edges) { dropped++; return; } const k = c.o + c.x + ',' + c.y; if (this.emap.has(k)) { dropped++; return; } this.putEdge(c); }
      else { if (this.rooms.size >= this.limits.rooms) { dropped++; return; } this.rooms.set(id, c); }
      seen.add(kind + id); kept++;
    };
    for (const e of Array.isArray(o.edges) ? o.edges : []) ok('e', e);
    for (const r of Array.isArray(o.rooms) ? o.rooms : []) ok('r', r);
    if (o.floors && typeof o.floors === 'object') for (const [k, v] of Object.entries(o.floors)) { const m = /^(\d+),(\d+)$/.exec(k); if (m && this.inBounds(+m[1], +m[2]) && FLOORS.includes(v)) this.floors.set(k, v); else dropped++; }
    for (const it of Array.isArray(o.items) ? o.items : []) ok('i', it);
    return { kept, dropped };
  }
}
