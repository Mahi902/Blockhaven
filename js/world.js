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
// Blockhaven - the world model: items, wall/door/window edges, floors, rooms, undo/redo, saving
import { TILE, WALL_T, WORLD_W, WORLD_H } from './config.js';
import { catalog } from './catalog.js';

export let world = fresh();
export let version = 0;
export const listeners = [];
export const hooks = { nid: null };   // online play (js/cloud.js): new ids come from the server, so two players never pick the same one
let undoStack = [], redoStack = [], saveTimer = 0, saveKey = null;
const MAX_UNDO = 60;

// ---- ULTRA spatial index: every lookup below is O(1) / O(nearby) instead of O(all items)
const BK = 4 * TILE, KEY = (x, y) => y * 4096 + x;
let floorAll = true; const floorDirty = new Set();   // which floor chunks changed since the renderer last looked (null = everything)
let dirty = true, floorVer = 0, idxWorld = null, idxCat = -1;
let X = null;   // { occ, emap, byId:{item,edge,room}, bItems, bEdges, npcs, fns, types }
export const invalidate = () => { dirty = true; };
export const floorVersion = () => floorVer;
export function takeFloorDirty() { const r = floorAll ? null : [...floorDirty]; floorAll = false; floorDirty.clear(); return r; }
function ensure() {
  const cs = catalog.size || 0;
  if (X && !dirty && idxWorld === world && idxCat === cs) return X;
  dirty = false; idxWorld = world; idxCat = cs;
  const occ = new Map(), emap = new Map(), bItems = new Map(), bEdges = new Map(), types = new Map(), npcs = [], fns = [];
  const ids = { item: new Map(), edge: new Map(), room: new Map() };
  const put = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  for (const it of world.items) {
    ids.item.set(it.id, it);
    const d = catalog.get(it.type); if (!d) continue;
    const f = footprint(it);
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) put(occ, KEY(x, y), it);
    const bx0 = Math.floor(f.x * TILE / BK), bx1 = Math.floor((f.x + f.w) * TILE / BK), by0 = Math.floor(f.y * TILE / BK), by1 = Math.floor((f.y + f.h) * TILE / BK);
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) put(bItems, KEY(bx, by), it);
    put(types, it.type, it);
    if (d.npc) npcs.push(it);
    if (d.hasFunction && it.type !== 'cat') fns.push(it);
  }
  for (const e of world.edges) {
    ids.edge.set(e.id, e); emap.set(`${e.o}${e.x},${e.y}`, e);
    const r = edgeRect(e);
    const bx0 = Math.floor(r.x / BK), bx1 = Math.floor((r.x + r.w) / BK), by0 = Math.floor(r.y / BK), by1 = Math.floor((r.y + r.h) / BK);
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) put(bEdges, KEY(bx, by), e);
  }
  for (const r of world.rooms) ids.room.set(r.id, r);
  return (X = { occ, emap, byId: ids, bItems, bEdges, types, npcs, fns });
}
let stamp = 0;
const stamps = new WeakMap();
const fresh1 = o => { if (stamps.get(o) === stamp) return false; stamps.set(o, stamp); return true; };
/** Items / edges whose bucket touches the pixel rect (deduped, unordered). */
export function queryRect(x0, y0, x1, y1, outItems, outEdges) {
  const ix = ensure(); stamp++;
  const bx0 = Math.max(0, Math.floor(x0 / BK)), bx1 = Math.floor(x1 / BK), by0 = Math.max(0, Math.floor(y0 / BK)), by1 = Math.floor(y1 / BK);
  for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const k = KEY(bx, by), a = ix.bItems.get(k), b = ix.bEdges.get(k);
    if (a && outItems) for (const o of a) if (fresh1(o)) outItems.push(o);
    if (b && outEdges) for (const o of b) if (fresh1(o)) outEdges.push(o);
  }
}
export const npcItems = () => ensure().npcs;
export const funcItems = () => ensure().fns;
export const itemsOfType = t => ensure().types.get(t) || [];


function fresh() { return { w: WORLD_W, h: WORLD_H, next: 1, items: [], edges: [], floors: {}, rooms: [] }; }
const snap = () => JSON.stringify(world, (k, v) => (k[0] === '_' ? undefined : v));   // "_" keys = transient, not saved
export const ckey = (x, y) => `${x},${y}`;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < world.w && y < world.h;
const nid = () => (hooks.nid ? hooks.nid() : world.next++);

// ---- history / saving
export function touch() {
  version++; dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 1200);
  listeners.forEach(f => f());
}
export function begin() { undoStack.push(snap()); if (undoStack.length > MAX_UNDO) undoStack.shift(); redoStack = []; }
export const canUndo = () => undoStack.length > 0;
export const canRedo = () => redoStack.length > 0;
export function undo() { if (!undoStack.length) return false; redoStack.push(snap()); world = JSON.parse(undoStack.pop()); floorAll = true; floorVer++; touch(); return true; }
export function redo() { if (!redoStack.length) return false; undoStack.push(snap()); world = JSON.parse(redoStack.pop()); floorAll = true; floorVer++; touch(); return true; }
export function clearHistory() { undoStack = []; redoStack = []; }
export function clearAll() { world = fresh(); floorAll = true; floorVer++; dirty = true; clearHistory(); }
export function save() { if (!saveKey) return; try { localStorage.setItem(saveKey, snap()); } catch (e) { /* storage full or blocked */ } }
/** Switch to another world's save slot (flushes the current one first). */
export function useKey(k) { clearTimeout(saveTimer); save(); saveKey = k; }
export function load() {
  try {
    const raw = saveKey && localStorage.getItem(saveKey); if (!raw) return false;
    const w = JSON.parse(raw); if (!w || !Array.isArray(w.items)) return false;
    world = Object.assign(fresh(), w); clearHistory(); version++; floorAll = true; floorVer++; dirty = true; return true;
  } catch (e) { return false; }
}

export function byId(kind, id) {
  return ensure().byId[kind].get(id) || null;
}

// ---- items
export function footprintFor(type, x, y, rot) {
  const d = catalog.get(type), odd = rot % 2 === 1;
  return { x, y, w: odd ? d.h : d.w, h: odd ? d.w : d.h };
}
export const footprint = it => footprintFor(it.type, it.x, it.y, it.rot);
export function itemRect(it) { const f = footprint(it); return { x: f.x * TILE, y: f.y * TILE, w: f.w * TILE, h: f.h * TILE }; }
export function itemCenter(it) { const r = itemRect(it); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
export function itemAtCell(cx, cy) { const a = ensure().occ.get(KEY(cx, cy)); return a ? a[0] : null; }
export const itemAtPx = (px, py) => itemAtCell(Math.floor(px / TILE), Math.floor(py / TILE));

export function canPlace(type, x, y, rot, ignoreId = null) {
  if (!catalog.get(type)) return false;
  const f = footprintFor(type, x, y, rot);
  if (x < 0 || y < 0 || x + f.w > world.w || y + f.h > world.h) return false;
  for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (world.floors[ckey(x, y)] === 'water') return false;   // nothing can be placed on water
  const ix = ensure();
  for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { const a = ix.occ.get(KEY(x, y)); if (a) for (const it of a) if (it.id !== ignoreId) return false; }
  for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x + 1; x < f.x + f.w; x++) if (ix.emap.has(`v${x},${y}`)) return false;   // a wall may not run through the middle of a piece
  for (let x = f.x; x < f.x + f.w; x++) for (let y = f.y + 1; y < f.y + f.h; y++) if (ix.emap.has(`h${x},${y}`)) return false;
  return true;
}
export function placeItem(type, x, y, rot, color) {
  const it = { id: nid(), type, x, y, rot, color, state: {} };
  world.items.push(it); dirty = true; return it;
}
export function removeItem(it) { world.items.splice(world.items.indexOf(it), 1); dirty = true; }

// ---- edges (walls, doors, windows live on tile borders)
export const edgeInBounds = (o, x, y) => o === 'h' ? x >= 0 && x < world.w && y >= 0 && y <= world.h : x >= 0 && x <= world.w && y >= 0 && y < world.h;
export const edgeAtKey = (o, x, y) => ensure().emap.get(`${o}${x},${y}`) || null;
export function edgeCenter(e) { return e.o === 'h' ? { x: (e.x + .5) * TILE, y: e.y * TILE } : { x: e.x * TILE, y: (e.y + .5) * TILE }; }
export function edgeRect(e) {
  const c = edgeCenter(e), t = WALL_T;
  return e.o === 'h' ? { x: c.x - TILE / 2, y: c.y - t / 2, w: TILE, h: t } : { x: c.x - t / 2, y: c.y - TILE / 2, w: t, h: TILE };
}
export function placeEdge(type, o, x, y, color) {
  const old = edgeAtKey(o, x, y); if (old) { world.edges.splice(world.edges.indexOf(old), 1); dirty = true; }
  const e = { id: nid(), type, o, x, y, color, state: {} };
  world.edges.push(e); dirty = true; return e;
}
export function removeEdge(e) { world.edges.splice(world.edges.indexOf(e), 1); dirty = true; }
export function nearestEdge(px, py) {
  const cx = Math.floor(px / TILE), cy = Math.floor(py / TILE), fx = px / TILE - cx, fy = py / TILE - cy;
  const m = Math.min(fx, 1 - fx, fy, 1 - fy);
  if (m === fx) return { o: 'v', x: cx, y: cy };
  if (m === 1 - fx) return { o: 'v', x: cx + 1, y: cy };
  if (m === fy) return { o: 'h', x: cx, y: cy };
  return { o: 'h', x: cx, y: cy + 1 };
}
export function edgeAtPx(px, py, tol = 8) {
  let best = null, bd = Infinity; const near = [];
  queryRect(px - tol, py - tol, px + tol, py + tol, null, near);
  for (const e of near) {
    const r = edgeRect(e);
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h)), d = Math.hypot(dx, dy);
    if (d <= tol && d < bd) { bd = d; best = e; }
  }
  return best;
}
export const isClosedEdge = e => !(e.state && e.state.open === true);

/** Does a circle at (px,py) touch furniture or a closed wall piece? */
export function circleHits(px, py, r) {
  const hit = rc => Math.hypot(Math.max(rc.x - px, 0, px - (rc.x + rc.w)), Math.max(rc.y - py, 0, py - (rc.y + rc.h))) < r;
  const its = [], eds = []; queryRect(px - r, py - r, px + r, py + r, its, eds);
  for (const it of its) if (it.type !== 'cat' && hit(itemRect(it))) return true;
  for (const e of eds) if (isClosedEdge(e) && hit(edgeRect(e))) return true;
  return false;
}
/** Items / edges within r px of a point (for AI, interaction, effects). */
export function near(px, py, r) { const its = [], eds = []; queryRect(px - r, py - r, px + r, py + r, its, eds); return { items: its, edges: eds }; }

// ---- floors + rooms
/** How many of these cells have furniture on top (they cannot become water). */
export function waterBlocked(cells) {
  const ix = ensure(); let n = 0;
  for (const [x, y] of cells) { const a = ix.occ.get(KEY(x, y)); if (a && a.some(it => it.type !== 'cat')) n++; }
  return n;
}
/** Paints cells; water is refused on any cell that has furniture on it. Returns how many cells were refused. */
export function paintFloor(cells, name) {
  let refused = 0;
  if (name === 'water') { const ix = ensure(), ok = []; for (const c of cells) { const a = ix.occ.get(KEY(c[0], c[1])); if (a && a.some(it => it.type !== 'cat')) refused++; else ok.push(c); } cells = ok; }
  floorVer++;
  for (const [x, y] of cells) floorDirty.add(((y >> 3) * 1024) + (x >> 3));   // chunk = 8x8 tiles
  for (const [x, y] of cells) { if (!inBounds(x, y)) continue; if (name) world.floors[ckey(x, y)] = name; else delete world.floors[ckey(x, y)]; }
  return refused;
}
export function addRoom(x, y, w, h) {
  dirty = true;
  const r = { id: nid(), name: `Room ${world.rooms.length + 1}`, x, y, w, h, floor: null, wall: null, ceiling: null };
  world.rooms.push(r); return r;
}
export const roomAt = (cx, cy) => [...world.rooms].reverse().find(r => cx >= r.x && cy >= r.y && cx < r.x + r.w && cy < r.y + r.h) || null;
export function setRoomFloor(room, name) {
  const cells = []; for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) cells.push([x, y]);
  if (name === 'water') { const b = waterBlocked(cells); if (b) return b; }   // furniture in the room: do nothing at all
  room.floor = name || null;
  paintFloor(cells, name); return 0;
}
export function setRoomWalls(room, color) {
  room.wall = color || null; if (!color) return;
  for (const e of world.edges) {
    if (e.type !== 'wall') continue;
    const onH = e.o === 'h' && e.x >= room.x && e.x < room.x + room.w && (e.y === room.y || e.y === room.y + room.h);
    const onV = e.o === 'v' && e.y >= room.y && e.y < room.y + room.h && (e.x === room.x || e.x === room.x + room.w);
    if (onH || onV) e.color = color;
  }
}

/** Online play: change the world by a small diff { i, e, r, f }. For items (i), edges (e) and rooms (r) an id maps to null (removed), a full object (new) or just the changed fields. f = floor cells. */
export function applyDiff(d) {
  if (!d) return;
  const lists = { i: world.items, e: world.edges, r: world.rooms };
  for (const k of ['i', 'e', 'r']) {
    if (!d[k]) continue;
    const arr = lists[k];
    for (const [sid, v] of Object.entries(d[k])) {
      const id = +sid, at = arr.findIndex(o => o.id === id);
      if (v === null) { if (at >= 0) arr.splice(at, 1); }
      else if (at >= 0) Object.assign(arr[at], v);
      else arr.push({ ...v, id });
      if (id >= world.next) world.next = id + 1;
    }
  }
  if (d.f) {
    for (const [key, v] of Object.entries(d.f)) {
      const m = /^(\d+),(\d+)$/.exec(key); if (!m) continue;
      if (v) world.floors[key] = v; else delete world.floors[key];
      floorDirty.add(((+m[2] >> 3) * 1024) + (+m[1] >> 3));
    }
    floorVer++;
  }
  dirty = true; touch();
}

/** Multiplayer: the whole world as text, and swapping in a world received from someone else. */
export const getSnapshot = () => snap();
export function applySnapshot(str) {
  const w = JSON.parse(str); if (!w || !Array.isArray(w.items)) return false;
  world = Object.assign(fresh(), w); clearHistory(); version++; floorAll = true; floorVer++; dirty = true; return true;
}
