// Blockhaven - canvas renderer
import { TILE, COLOR_HEX, VERSION } from './config.js';
import { S, worldToScreen } from './state.js';
import { drawItemFx, drawFlies, drawScrub, wobbleOf, drawShowerWater, drawTopDownPerson } from './fx.js';
import { catalog, getImage } from './catalog.js';
import * as W from './world.js';
import { sprites, buildSprites, emoteSprites, customReady, customLoading } from './player.js';
import { poseFor, drawArms, drawFace, fx as emoteFx } from './emotes.js';
import { FLOOR_BASE } from './ui.js';
import * as Water from './water.js';
import { glInit, glDispose, glFrame, edgeOpen, glNight, glNightOff } from './glworld.js';
import { drawBot, drawBotTags, botDepth, botRect } from './npc.js';

let canvas, ctx, night;
const floorImgs = new Map();
let groundPattern = null, groundImg = null;
const ceilAlpha = new Map();
let visItems = [];

export function initRender(c) {
  canvas = c; ctx = c.getContext('2d');
  night = document.createElement('canvas');
  groundImg = new Image();
  groundImg.src = new URL('../img/ground.svg', import.meta.url).href + '?v=' + VERSION;
  resize();
  if (!/[?&](gl=0|canvas)\b/.test(location.search)) glInit(c).then(() => { S.gl = true; console.info('[gl] WebGL world renderer on'); }).catch(e => { console.warn('[gl] unavailable, using canvas renderer:', e.message); glDispose(); });
}

export function resize() {
  const app = canvas.parentElement;
  const cssW = app.clientWidth, cssH = app.clientHeight;
  // never ask the GPU to fill more than ~1.6 megapixels per frame (fill rate is what makes weak tablets/phones crawl at 2-4 fps); the adaptive resolution may go lower still
  const dpr = Math.max(0.3, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.6e6 / Math.max(1, cssW * cssH))) * (S.q || 1));
  S.view.w = cssW; S.view.h = cssH; S.view.dpr = dpr;
  canvas.width = Math.round(S.view.w * dpr); canvas.height = Math.round(S.view.h * dpr);
  night.width = canvas.width; night.height = canvas.height;
}

function floorImg(name) {
  let rec = floorImgs.get(name);
  if (!rec) {
    const img = new Image(); rec = { img, ok: false };
    img.onload = () => { rec.ok = true; };
    img.src = `${FLOOR_BASE}${encodeURIComponent(name)}.svg?v=${VERSION}`;
    floorImgs.set(name, rec);
  }
  return rec.ok ? rec.img : null;
}


// ---------------------------------------------------------------- ULTRA caches
// Sprites: SVGs are rasterised once to a bitmap (2x) so drawing 1000s of them is a plain blit.
const rast = new WeakMap();
let rastBudget = 4, floorBudget = 3, loadingPhase = false, rastBytes = 0;
const RAST_MAX = 320e6;   // never hold more than ~320 MB of sprite bitmaps: a phone browser would kill the tab
function spr(img, w, h) {
  if (S.camera.zoom * S.view.dpr > 2) return img;                   // zoomed far in: keep the crisp vector
  const W2 = Math.ceil(w * 1.5), H2 = Math.ceil(h * 1.5);
  let r = rast.get(img);
  if (r && r.w === W2 && r.h === H2) return r.cv;
  if (W2 * H2 > 1.2e6) return img;
  if (rastBudget <= 0 || rastBytes > RAST_MAX) return img;   // too many new sprites this frame (or too much memory): spread the work / fall back
  rastBudget--; rastBytes += W2 * H2 * 4;
  const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
  try { cv.getContext('2d').drawImage(img, 0, 0, W2, H2); } catch (e) { return img; }
  rast.set(img, { cv, w: W2, h: H2 }); return cv;
}
// Floors: painted once per 8x8-tile chunk into an offscreen canvas, then one blit per chunk.
const CH = 8, chunks = new Map(); let CS = 1.5, chunkFloorVer = -1;
// Everything stays resident: no eviction. The chunk resolution shrinks for huge worlds so the WHOLE floor always fits in ~160 MB.
function syncFloors() {
  const fv = W.floorVersion(); if (chunkFloorVer === fv) return; chunkFloorVer = fv;
  const d = W.takeFloorDirty();
  if (d === null) { chunks.clear(); const px = W.world.w * TILE * W.world.h * TILE; CS = Math.max(0.5, Math.min(1.5, Math.sqrt(160e6 / 4 / px))); }
  else { for (const k of d) chunks.delete(k); floorBudget = Math.max(floorBudget, d.length + 1); }   // only the chunks you painted are redone, immediately
}
function floorChunk(cx, cy) {
  const k = cy * 1024 + cx; let rec = chunks.get(k);
  if (rec && rec.ok) { rec.used = S.tick; return rec; }
  if (rec && S.tick - rec.tried < 8) { rec.used = S.tick; return rec; }
  if (floorBudget <= 0) return rec || null;   // build a few chunks per frame, not all of a new area at once
  floorBudget--;
  if (!rec) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    rec = { cv, ok: false, tried: 0, used: 0, any: false }; chunks.set(k, rec);
  }
  rec.tried = S.tick; rec.used = S.tick;
  if (rec.empty === undefined) { rec.empty = true; for (let y = 0; y < CH && rec.empty; y++) for (let x = 0; x < CH; x++) if (W.world.floors[`${cx * CH + x},${cy * CH + y}`]) { rec.empty = false; break; } if (rec.empty) { rec.cv.width = rec.cv.height = 1; rec.ok = true; rec.any = false; return rec; } }
  if (rec.cv.width < 4) rec.cv.width = rec.cv.height = Math.ceil(CH * TILE * CS);
  const g = rec.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, rec.cv.width, rec.cv.height);
  g.setTransform(CS, 0, 0, CS, 0, 0);
  let ready = true; rec.any = false;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
    const name = W.world.floors[`${cx * CH + x},${cy * CH + y}`]; if (!name) continue;
    rec.any = true; const img = floorImg(name);
    if (img) g.drawImage(img, x * TILE, y * TILE, TILE + 0.6, TILE + 0.6);
    else { ready = false; g.fillStyle = COLOR_HEX[name] || '#777'; g.fillRect(x * TILE, y * TILE, TILE, TILE); }
  }
  rec.ok = ready; return rec;
}
const bufI = [], bufE = [];

// ---------------------------------------------------------------- ULTRA-2 caches
// Static draw list: the depth-sorted, culled item/edge list is built ONCE per (world version, bucket-snapped view)
// instead of every frame; per frame only the few moving things (players, bots) are merged into it.
const sc = { w: null, v: -1, n: -1, ents: [], edges: [], showers: [], maxR: 0, lists: new Map(), sigs: new Map(), stale: new Set() };
let sLo = 0, sHi = 0;
// The WHOLE world's draw list is built once (sorted by depth) and stays resident; a frame only reads the visible slice of it.
function staticSet() {
  if (sc.w === W.world && sc.v === W.version && sc.n === catalog.size) return sc;
  sc.w = W.world; sc.v = W.version; sc.n = catalog.size;
  const a = -TILE, b = -TILE, c2 = W.world.w * TILE + TILE, d2 = W.world.h * TILE + TILE;
  const its = [], eds = []; W.queryRect(a, b, c2, d2, its, eds);
  const ents = [], showers = [];
  for (const it of its) {
    const d = catalog.get(it.type); if (!d) continue;
    const f = W.footprint(it);
    const e = { it, d, y: (f.y + f.h) * TILE, cx: (f.x + f.w / 2) * TILE, cy: (f.y + f.h / 2) * TILE, r: Math.max(d.w, d.h) * TILE * 0.75 + 34, w: d.w * TILE, h: d.h * TILE, rot: (it.rot || 0), shower: it.type === 'shower' };
    ents.push(e); if (e.shower) showers.push(e);
  }
  ents.sort((p1, p2) => p1.y - p2.y);
  let maxR = 0; for (const e of ents) if (e.r > maxR) maxR = e.r; sc.maxR = maxR;
  const lists = new Map(), sigs = new Map();
  for (const E of ents) {
    E.dyn = E.it.type === 'hammock' || live(E.it); E.baked = !E.dyn && E.it.type !== 'cat';
    if (!E.baked) continue;
    const x0 = Math.max(0, Math.floor((E.cx - E.r) / BCW)), x1 = Math.floor((E.cx + E.r) / BCW), y0 = Math.max(0, Math.floor((E.cy - E.r) / BCW)), y1 = Math.floor((E.cy + E.r) / BCW);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const k = cy * 1024 + cx; let l = lists.get(k); if (!l) { l = []; lists.set(k, l); sigs.set(k, ''); } l.push(E); sigs.set(k, sigs.get(k) + E.it.id + ':' + E.it.x + ',' + E.it.y + ',' + E.it.rot + ',' + E.it.color + ',' + E.it.type + '|'); }
  }
  sc.lists = lists; sc.sigs = sigs;
  const bs = bakeScale(); if (bake.w !== W.world || bake.scale !== bs) bakeReset(bs);
  sc.stale = new Set(); for (const [k, sg] of sigs) if (bake.sig.get(k) !== sg) sc.stale.add(k);   // only chunks whose furniture really changed get repainted
  for (const k of [...bake.cv.keys()]) if (!lists.has(k)) { bake.cv.delete(k); bake.sig.delete(k); }
  const edges = [];
  for (const e of eds) { const d = catalog.get(e.type); if (!d) continue; const ctr = W.edgeCenter(e); edges.push({ e, x: ctr.x, y: ctr.y, r: Math.max(d.spriteW, d.spriteH) * 0.75 + 8 }); }
  sc.ents = ents; sc.edges = edges; sc.showers = showers; warmAt = 0; return sc;
}
const rastR = new WeakMap();   // img -> [_, rot90, rot180, rot270] pre-rotated bitmaps: rotated items become a plain blit (no save/rotate/restore)
function sprRot(img, w, h, rot) {
  if (S.camera.zoom * S.view.dpr > 2) return null;
  let m = rastR.get(img); if (!m) { m = [null, null, null, null]; rastR.set(img, m); }
  let cv = m[rot]; if (cv) return cv;
  const W2 = Math.ceil(w * 1.5), H2 = Math.ceil(h * 1.5);
  if (W2 * H2 > 1.2e6 || rastBudget <= 0 || rastBytes > RAST_MAX) return null;
  rastBudget--; rastBytes += W2 * H2 * 4;
  const odd = rot & 1; cv = document.createElement('canvas'); cv.width = odd ? H2 : W2; cv.height = odd ? W2 : H2;
  try { const g = cv.getContext('2d'); g.translate(cv.width / 2, cv.height / 2); g.rotate(rot * Math.PI / 2); g.drawImage(img, -W2 / 2, -H2 / 2, W2, H2); } catch (e) { return null; }
  m[rot] = cv; return cv;
}
// An item whose state is just {} (every freshly placed piece) is NOT stateful: only a non-empty state needs the slow animated path.
function live(it) { const st = it.state; if (!st) return false; for (const k in st) return true; return false; }
let warmAt = 0;
function warmSprites() {   // idle work: request + rasterise sprites of everything around the view (incl. the ring ahead), a few per frame
  rastBudget = 3; const ents = sc.ents; let n = 0;
  while (warmAt < ents.length && rastBudget > 0 && n++ < 40) {
    const E = ents[warmAt++], it = E.it; if (it.type === 'hammock' || live(it)) continue;
    const img = getImage(E.d, it.color); if (!img) continue;
    if (E.rot & 3) sprRot(img, E.w, E.h, E.rot & 3); else spr(img, E.w, E.h);
  }
}
function drawEnt(c, E) {
  const it = E.it;
  if (it.type === 'hammock' || live(it)) { drawItem(c, it); return true; }   // animated / stateful pieces keep the full path
  if (it.type === 'cat') return true;
  let img = E.img; if (!img) { img = getImage(E.d, it.color); if (!img) return false; E.img = img; }   // resolved once per entry, not per frame
  const r = E.rot & 3;
  if (r === 0) { c.drawImage(spr(img, E.w, E.h), E.cx - E.w / 2, E.cy - E.h / 2, E.w, E.h); return true; }
  const rc = sprRot(img, E.w, E.h, r);
  if (rc) { if (r === 2) c.drawImage(rc, E.cx - E.w / 2, E.cy - E.h / 2, E.w, E.h); else c.drawImage(rc, E.cx - E.h / 2, E.cy - E.w / 2, E.h, E.w); return true; }
  c.save(); c.translate(E.cx, E.cy); c.rotate(E.rot * Math.PI / 2); c.drawImage(spr(img, E.w, E.h), -E.w / 2, -E.h / 2, E.w, E.h); c.restore(); return true;
}
// ---- BAKED WORLD LAYER: all still furniture is painted once into 16x16-tile chunk bitmaps; a frame blits the few visible chunks
// and only draws the moving / animated things live (re-drawing any furniture standing in front of them so depth stays right).
const BCT = 16, BCW = BCT * TILE, bake = { w: null, scale: 0, cv: new Map(), sig: new Map(), tries: new Map(), at: new Map() };
function bakeScale() { const px = W.world.w * TILE * W.world.h * TILE; return Math.max(0.4, Math.min(Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)), Math.sqrt(220e6 / 4 / px))); }
function bakeReset(sc2) { bake.cv.clear(); bake.sig.clear(); bake.tries.clear(); bake.at.clear(); bake.scale = sc2; bake.w = W.world; }
function bakeChunk(k, force) {
  if (!force) { const a = bake.at.get(k); if (a !== undefined && S.tick - a < 45) return false; }   // a chunk waiting for a slow image is retried twice a second, not every frame
  bake.at.set(k, S.tick);
  const l = sc.lists.get(k); if (!l) { bake.cv.delete(k); bake.sig.delete(k); sc.stale.delete(k); return true; }
  const cx = k & 1023, cy = k >> 10, px = Math.ceil(BCW * bake.scale);
  let cv = bake.cv.get(k); if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = px; bake.cv.set(k, cv); }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
  g.setTransform(bake.scale, 0, 0, bake.scale, -cx * BCW * bake.scale, -cy * BCW * bake.scale);
  const rb = rastBudget; rastBudget = 1e9; let ok = true;
  for (const E of l) if (!drawEnt(g, E)) ok = false;
  rastBudget = rb;
  if (!ok) { const n = (bake.tries.get(k) || 0) + 1; bake.tries.set(k, n); if (n >= 6) ok = true; }   // an image that never loads is simply skipped (the live path skipped it too)
  if (ok) { bake.sig.set(k, sc.sigs.get(k)); sc.stale.delete(k); bake.tries.delete(k); }
  return ok;
}
function drawFloorsLite(c, gx0, gy0, gx1, gy1) {   // LITE: the old per-tile floors, touching only the pixels that really have floor
  const f = W.world.floors, x0 = Math.max(0, Math.floor(gx0 / TILE)), x1 = Math.min(W.world.w - 1, Math.floor(gx1 / TILE)), y0 = Math.max(0, Math.floor(gy0 / TILE)), y1 = Math.min(W.world.h - 1, Math.floor(gy1 / TILE));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const n = f[x + ',' + y]; if (!n) continue;
    const img = floorImg(n);
    if (img) c.drawImage(img, x * TILE, y * TILE, TILE + 0.6, TILE + 0.6); else { c.fillStyle = COLOR_HEX[n] || '#777'; c.fillRect(x * TILE, y * TILE, TILE, TILE); }
  }
}
function prepareBake(x0, y0, x1, y1, z) {
  if (S.lite || S.mode === 'build') return false;     // lite / build: items are drawn directly                                       // while building, items change constantly: draw them live
  if (z * (S.view.dpr || 1) > bake.scale * 1.3) return false;                  // zoomed past the baked resolution: draw sharp vectors (few items on screen then)
  const t0 = performance.now(), lim = loadingPhase ? 1e9 : 9; let ok = true;
  const cx0 = Math.max(0, Math.floor(x0 / BCW)), cx1 = Math.floor(x1 / BCW), cy0 = Math.max(0, Math.floor(y0 / BCW)), cy1 = Math.floor(y1 / BCW);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const k = cy * 1024 + cx; if (!sc.lists.has(k)) continue;
    if (sc.stale.has(k)) { if (performance.now() - t0 < lim) bakeChunk(k, loadingPhase); if (sc.stale.has(k)) ok = false; }
  }
  if (ok) for (const k of sc.stale) { if (performance.now() - t0 > 12) break; bakeChunk(k); }   // idle time: keep the rest of the world baked too
  return ok;
}
function redrawFront(c, d, ents, lb, maxR) {                                 // furniture that stands IN FRONT of a moving thing must cover it
  let dx, dy, R = 55, y0 = d.y;
  switch (d.k) {
    case 1: { const r = botRect(d.o); dx = r.x + 20; dy = r.y + 20; R = 60; break; }
    case 2: { const m = W.itemCenter(d.o); dx = m.x; dy = m.y; R = 70; break; }
    case 3: dx = S.player.x; dy = S.player.y - 30; break;
    case 4: dx = d.o.x; dy = d.o.y - 30; break;
    case 6: dx = d.o.cx; dy = d.o.cy; R = d.o.r; break;
    default: return;
  }
  for (let i = lb(y0 + 0.001); i < ents.length; i++) {
    const E = ents[i]; if (E.y > y0 + 2 * maxR + R) break;
    if (!E.baked || Math.abs(E.cx - dx) > E.r + R || Math.abs(E.cy - dy) > E.r + R) continue;
    drawEnt(c, E);
  }
}
// Lamp glows / night holes are pre-rendered gradient sprites, so a light is one drawImage, not a new gradient per frame.
const glowSp = new Map();
function glowSprite(color, nightOn) {
  const key = color + (nightOn ? 'n' : 'd'); let cv = glowSp.get(key); if (cv) return cv;
  if (glowSp.size > 96) glowSp.clear();
  cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d');
  const grd = g.createRadialGradient(48, 48, 2, 48, 48, 48);
  grd.addColorStop(0, hexA(color, nightOn ? 0.42 : 0.2)); grd.addColorStop(1, hexA(color, 0));
  g.fillStyle = grd; g.fillRect(0, 0, 96, 96); glowSp.set(key, cv); return cv;
}
let holeSp = null;
function holeSprite() {
  if (holeSp) return holeSp;
  holeSp = document.createElement('canvas'); holeSp.width = holeSp.height = 128; const g = holeSp.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 6.4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return holeSp;
}
const twCache = new Map();
function tagW(c, label) { let w = twCache.get(label); if (w === undefined) { if (twCache.size > 400) twCache.clear(); w = c.measureText(label).width; twCache.set(label, w); } return w; }
const hexCache = new Map();


function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

// ---------------------------------------------------------------- drawing pieces
function drawItem(c, it) {
  if (it.type === 'cat') return;   // the live cat is drawn by npc.js
  const d = catalog.get(it.type); if (!d) return;
  const img = getImage(d, it.color); if (!img) return;
  const f = W.footprint(it);
  if (it.type === 'hammock') { drawHammock(c, it, d, img, f); return; }
  const wb = wobbleOf(it) || { dx: 0, dy: 0, rot: 0 };
  c.save();
  c.translate((f.x + f.w / 2) * TILE + wb.dx, (f.y + f.h / 2) * TILE + wb.dy);
  c.rotate(it.rot * Math.PI / 2 + wb.rot);
  c.drawImage(spr(img, d.w * TILE, d.h * TILE), -d.w * TILE / 2, -d.h * TILE / 2, d.w * TILE, d.h * TILE);
  if (it.state) drawItemFx(c, it);
  c.restore();
  const badge = badgeOf(it);
  if (badge) {
    c.save(); c.font = '22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(badge, (f.x + f.w / 2) * TILE, f.y * TILE - 6 + Math.sin(performance.now() / 350) * 2);
    c.restore();
  }
}

/** Sideways swing of a hammock in px (local x axis): 0 unless someone is swaying in it. */
const hammockLat = it => { const q = S.player.seat; return q && q.id === it.id && q.sway ? q.sway.rot * 32 : 0; };

/** Hammock: the two posts stay put, the ropes stretch from them, and only the cloth swings sideways. */
function drawHammock(c, it, d, img, f) {
  const W0 = d.w * TILE, H0 = d.h * TILE, lat = hammockLat(it), cap = 11;
  c.save();
  c.translate((f.x + f.w / 2) * TILE, (f.y + f.h / 2) * TILE);
  c.rotate(it.rot * Math.PI / 2);
  c.save(); c.beginPath(); c.rect(-W0 / 2, -H0 / 2, W0, cap); c.rect(-W0 / 2, H0 / 2 - cap, W0, cap); c.clip();   // fixed posts
  c.drawImage(img, -W0 / 2, -H0 / 2, W0, H0); c.restore();
  c.strokeStyle = '#b89968'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath();                              // ropes: post -> cloth corners
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) { c.moveTo(0, sy * (H0 / 2 - 8)); c.lineTo(sx * 3 + lat, sy * (H0 / 2 - cap - 1)); }
  c.stroke();
  c.save(); c.translate(lat, 0); c.beginPath(); c.rect(-W0 / 2 - 20, -H0 / 2 + cap, W0 + 40, H0 - cap * 2); c.clip();   // swinging cloth
  c.drawImage(img, -W0 / 2, -H0 / 2, W0, H0); c.restore();
  c.restore();
}

/** Floating emoji above a piece: state.badge (saved) or state._badge (temporary), {t, until?, then?, seat?} */
function badgeOf(it) {
  const st = it.state; const b = st && (st.badge || st._badge); if (!b) return null;
  if (b.seat && !(S.player.seat && S.player.seat.id === it.id)) return null;
  if (b.until && Date.now() > b.until) return b.then || null;
  return b.t;
}

function drawEdge(c, e) {
  const d = catalog.get(e.type); if (!d) return;
  const img = getImage(d, e.color); if (!img) return;
  const ctr = W.edgeCenter(e);
  const w = d.spriteW, h = d.spriteH;
  c.save();
  c.translate(ctr.x, ctr.y);
  if (e.o === 'v') c.rotate(Math.PI / 2);
  if (d.hasFunction && e.state && e.state.open === true) {
    const ends = 6;
    c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, ends, h); c.rect(w / 2 - ends, -h / 2, ends, h); c.clip();
    c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
    // swung-open leaf
    c.save(); c.translate(-w / 2 + ends, 0); c.rotate(-Math.PI / 2); c.translate(w / 2 - ends, 0);
    c.beginPath(); c.rect(-w + 2 * ends, -h / 2, w - 2 * ends, h); c.clip();
    c.drawImage(img, -w + ends, -h / 2, w, h);
    c.restore();
  } else {
    c.drawImage(spr(img, w, h), -w / 2, -h / 2, w, h);
  }
  c.restore();
}

/** Swimming in a tub: head and shoulders above a wavy waterline, arms paddling, ripples, bubbles and splashes. */
function drawSwimmer(c, P = S.player, spr = sprites) {
  const sw = P.seat.swim, img = spr[P.dir] || spr.down;
  if (!img || !img.complete) return;
  const sc = 0.82, dw = 48 * sc, dh = 64 * sc, look = P.look;
  for (const r of sw.rip) { c.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.4, 0, 0, Math.PI * 2); c.stroke(); }
  const bob = Math.sin(sw.t * 2.6) * 1.5 + (P.moving ? Math.sin(sw.stroke * 2) * 1.3 : 0);
  c.save();
  c.translate(P.x, P.y + 4 + bob);
  const WL = -14;                                         // waterline, relative to the swimmer
  c.save(); c.beginPath(); c.rect(-30, -70, 60, 70 + WL); c.clip();
  c.drawImage(img, -dw / 2, -dh * 0.89, dw, dh);
  c.restore();
  // arms: resting on the surface, or alternating front-crawl strokes while moving
  for (const side of [-1, 1]) {
    const ph = sw.stroke + (side > 0 ? Math.PI : 0);
    const reach = P.moving ? Math.max(0, Math.sin(ph)) : 0;
    const hx = side * (17 + (P.moving ? Math.cos(ph) * 3 : 0)), hy = WL - 1 - reach * 13 + (P.moving ? 0 : Math.sin(sw.t * 2 + side) * 1.2);
    c.strokeStyle = look.shirt || '#4a6fd8'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(side * 12, -21); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = look.skin || '#f1c27d'; c.beginPath(); c.arc(hx, hy, 3.4, 0, Math.PI * 2); c.fill();
  }
  // water over the body, with a little foam line
  c.beginPath(); c.moveTo(-22, WL + 11);
  for (let x = -22; x <= 22; x += 4) c.lineTo(x, WL + Math.sin(x * 0.28 + sw.t * 4) * 1.3);
  c.lineTo(22, WL + 11); c.closePath();
  c.fillStyle = 'rgba(160,220,255,0.88)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.2; c.beginPath();
  for (let x = -22; x <= 22; x += 4) { const y = WL + Math.sin(x * 0.28 + sw.t * 4) * 1.3; if (x === -22) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
  c.restore();
  for (const b of sw.bub) { c.strokeStyle = `rgba(255,255,255,${Math.min(1, b.life)})`; c.fillStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill(); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const d of sw.drops) { c.beginPath(); c.arc(d.x, d.y, 1.8, 0, Math.PI * 2); c.fill(); }
}

// soft-body secondary motion for the female character: chest and hips lag behind the walking bounce and settle with a small wobble
const jig = { c: 0, cv: 0, h: 0, hv: 0, last: 0, prev: 0 };
function stepJig(bob) {
  const now = performance.now(), dt = Math.min(0.04, Math.max(0.001, (now - (jig.last || now - 16)) / 1000)); jig.last = now;
  const acc = (bob - jig.prev) / dt; jig.prev = bob;                     // body motion drives the springs
  const drive = Math.max(-260, Math.min(260, acc));
  jig.cv += (-170 * jig.c - 9 * jig.cv - drive * 0.055) * dt; jig.c += jig.cv * dt;
  jig.hv += (-150 * jig.h - 8 * jig.hv + drive * 0.04) * dt; jig.h += jig.hv * dt;
  jig.c = Math.max(-2.24, Math.min(2.24, jig.c)); jig.h = Math.max(-1.82, Math.min(1.82, jig.h));
}
function drawSliced(c, img, dw, dh, bob) {
  stepJig(bob);
  const k = img.width / 48, u = dw / 48, x0 = -dw / 2, y0 = -dh * 0.89 + bob;
  const band = (a, b, off, sq) => c.drawImage(img, 0, a * k, img.width, (b - a) * k, x0 - dw * 0.5 * sq, y0 + a * u + off, dw * (1 + sq), (b - a) * u + 0.4);
  band(41, 64, jig.h * u * 1.26, jig.h * 0.0168);          // hips
  band(26.5, 42, jig.c * u * 1.54, -jig.c * 0.0196);       // chest
  band(0, 27.2, 0, 0);                                   // head and shoulders
}

const remoteSprites = new Map();
function drawRemote(c, r) {
  const cr = customReady(r.name);
  let set = r._set;
  if (!set || r._lk !== r.look || r._cr !== cr) {   // only re-key when the look object or skin state changed, not every frame
    const key = JSON.stringify(r.look || {}) + '|' + (cr ? r.name : '');   // a custom character gets its own sprites once its pictures have loaded
    set = remoteSprites.get(key); if (!set) { set = buildSprites(r.look || S.player.look, { name: r.name }); remoteSprites.set(key, set); }
    r._set = set; r._lk = r.look; r._cr = cr;
  }
  r.moving = !!r.mv; if (!r.look) r.look = S.player.look;
  Water.tick(r, r.moving, false);
  if (r.emote) emoteSprites(r.look);         // warm the emote sprites so a remote emote does not flicker on its first frames
  drawPlayer(c, r, set);
}
/** Small spinning ring beside a name tag while a custom character's pictures are still loading. */
function drawSkinLoading(c, x, y) {
  const a = performance.now() / 260;
  c.save(); c.lineWidth = 2.5; c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, 6, a, a + Math.PI * 1.2); c.stroke();
  c.restore();
}
function drawRemoteTags(c) {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const r of S.remote) {
    const s = worldToScreen(r.x, r.y - 50);
    if (s.x < -150 || s.x > S.view.w + 150 || s.y < -150 || s.y > S.view.h + 150) continue;
    const ty = s.y - 8 * S.camera.zoom - (customReady(r.name) ? 18 * S.camera.zoom : 0);
    c.font = '700 12px "Plus Jakarta Sans", sans-serif';
    const label = r.name || 'Guest', tw = tagW(c, label) + 14;
    c.fillStyle = 'rgba(2,6,23,.72)'; rr(c, s.x - tw / 2, ty - 10, tw, 20, 8); c.fill();
    c.fillStyle = '#fff'; c.fillText(label, s.x, ty + 0.5);
    if (customLoading(r.name)) drawSkinLoading(c, s.x + tw / 2 + 12, ty);
    const b = r.bubble; if (!b || b.ttl <= 0) continue;
    c.globalAlpha = Math.min(1, b.ttl / 0.6); c.font = '700 14px Fredoka, "Plus Jakarta Sans", sans-serif';
    const words = b.text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > 24) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) lines.push(cur);
    const lh = 18, bw = Math.max(...lines.map(l => c.measureText(l).width)) + 24, bh = lines.length * lh + 12, bx = s.x - bw / 2, by = ty - 18 - bh;
    c.fillStyle = '#fff'; c.strokeStyle = '#0f172a'; c.lineWidth = 3; rr(c, bx, by, bw, bh, 12); c.fill(); c.stroke();
    c.fillStyle = '#0f172a'; lines.forEach((l, i) => c.fillText(l, s.x, by + 6 + lh / 2 + i * lh)); c.globalAlpha = 1;
  }
}

function drawPlayer(c, P = S.player, spr = sprites) {
  if (P._sw && !P.swimming) Water.drawTrail(c, P);      // ripples fading after climbing out
  if (P.seat && P.seat.swim) { drawSwimmer(c, P, spr); return; }
  if (P.seat && P.seat.stand && (!P.seat.glide || P.seat.glide.t > 0.55)) { drawTopDownPerson(c, P.look, P.x, P.y, !!P.seat.scrub); return; }   // in the shower: seen from above, fully inside the stall
  const cust = customReady(P.name);          // custom character: a fixed picture, so no arm / face posing and no body reshaping
  const emo = !P.seat && !P.lock ? poseFor(P) : null, ex = emo && emo.pose;
  let useArms = false;
  if (ex && !cust) {                                  // an emote draws its own arms and face on a stripped sprite; until that has loaded, fall back to the stock one
    const a = emoteSprites(P.look), dk = ex.dir || P.dir;
    if (a.down && a.down.complete && a[dk] && a[dk].complete) { spr = a; useArms = true; }
  }
  const dirKey = (ex && ex.dir) || P.dir;
  const img = spr[dirKey] || spr.down;
  if (!img || !img.complete) return;
  const sc = 0.82 * (cust ? 1.56 : (P.look.gender === 'female' ? 1.07 : 1)), dw = 48 * sc, dh = 64 * sc;
  if (!P.seat && P.swimming && P._sw) { Water.drawSwimmer(c, P, img, sc, P.look); return; }   // in water: the swimming animation
  c.save();
  if (P.seat && P.seat.lying) {
    const it = W.byId('item', P.seat.id);
    c.save();
    if (P.seat.sway && it) { const th = it.rot * Math.PI / 2, l = P.seat.sway.rot * 32; c.translate(l * Math.cos(th), l * Math.sin(th)); }   // swings sideways with the cloth
    c.translate(P.x, P.y); c.rotate(P.seat.rot * Math.PI / 2);
    c.drawImage(spr.down || img, -dw / 2, -dh * 0.34, dw, dh);
    c.restore();
    if (it) {                      // blanket on top of the sleeper
      const d = catalog.get(it.type), bimg = d && getImage(d, it.color), f = W.footprint(it);
      if (bimg) {
        c.save(); c.translate((f.x + f.w / 2) * TILE, (f.y + f.h / 2) * TILE); c.rotate(it.rot * Math.PI / 2); if (P.seat.sway) c.translate(P.seat.sway.rot * 32, 0);
        c.beginPath(); c.rect(-d.w * TILE / 2 - 20, -d.h * TILE / 2 + 52, d.w * TILE + 40, d.h * TILE - 52 - (it.type === 'hammock' ? 11 : 0)); c.clip();
        c.drawImage(bimg, -d.w * TILE / 2, -d.h * TILE / 2, d.w * TILE, d.h * TILE);
        c.restore();
      }
    }
    c.restore();
    return;
  }
  const stand = P.seat && (P.seat.run || P.seat.stand);
  const scrub = (P.lock && P.lock.anim === 'scrub') || (P.seat && P.seat.scrub);
  if (!P.seat || stand) {
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(P.x, P.y + 9, 12, 5, 0, 0, Math.PI * 2); c.fill();
  }
  let bob = P.moving ? -Math.abs(Math.sin(P.walk)) * 3 : 0;
  let ox = 0, extraRot = 0;
  if (scrub) { ox = Math.sin(performance.now() / 55) * 1.6; bob = -Math.abs(Math.sin(performance.now() / 110)) * 1.5; }
  if (P.lock && P.lock.anim === 'suck') { const k = (performance.now() - P.lock.t0) / P.lock.ms, tw = P.lock.toward; if (tw) { ox = Math.sign(tw.x - P.x) * Math.min(1, k * 3) * 6 + Math.sin(performance.now() / 40) * 1.5; } extraRot = Math.sin(performance.now() / 70) * 0.09; }
  if (P.seat && P.seat.spin) { extraRot = Math.sin(performance.now() / 420) * 0.07; }
  const tilt = P.moving ? Math.sin(P.walk) * 0.07 : 0;
  c.translate(P.x, P.y + 9 + (P.seat && !stand ? 5 : 0));
  c.translate(ox, 0);
  if (ex) { bob = 0; c.translate(ex.x || 0, ex.y || 0); c.rotate(ex.rot || 0); c.scale(ex.sx == null ? 1 : ex.sx, ex.sy == null ? 1 : ex.sy); }   // emote pose, around the feet
  c.rotate(tilt + extraRot);
  if (P.seat && !stand) { c.beginPath(); c.rect(-30, -70, 60, 70 - 5 + 0); c.clip(); }
  if (!cust && P.look.gender === 'female' && !(P.seat && P.seat.lying) && !ex) drawSliced(c, img, dw, dh, bob);
  else c.drawImage(img, -dw / 2, -dh * 0.89 + bob, dw, dh);
  if (useArms) { drawFace(c, P.look, dirKey, ex.face, sc, emo.t); drawArms(c, P.look, dirKey, ex.arms || {}, sc); }
  c.restore();
  if (emo && emo.def.mod.draw) { try { emo.def.mod.draw(c, P, emo.t, emoteFx, emo.ctx); } catch (e) { /* a broken emote should never break the game */ } }
  if (scrub) drawScrub(c, P);
  if (P.seat && P.seat.spin && Math.abs(P.seat.spin.v) > 5) {   // motion swirl
    c.save(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;
    const a0 = performance.now() / 90 * Math.sign(P.seat.spin.v);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(P.x, P.y + 4, 20, 8, 0, a0 + i * 2.1, a0 + i * 2.1 + 1.1); c.stroke(); }
    c.restore();
  }
}

// ---------------------------------------------------------------- main render
export function render() {
  const c = ctx, V = S.view, z = S.camera.zoom, dpr = V.dpr;
  const PH = S.ph || (S.ph = {}); let _pt = performance.now(); const mark = n => { const t = performance.now(); PH[n] = t - _pt; _pt = t; };
  const build = S.mode === 'build';
  if (!loadingPhase) { rastBudget = 4; floorBudget = 3; }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const GL = !!S.gl;
  if (GL) c.clearRect(0, 0, canvas.width, canvas.height); else { c.fillStyle = '#0b1220'; c.fillRect(0, 0, canvas.width, canvas.height); }
  c.setTransform(dpr * z, 0, 0, dpr * z, dpr * (V.w / 2 - S.camera.x * z), dpr * (V.h / 2 - S.camera.y * z));
  const worldW = W.world.w * TILE, worldH = W.world.h * TILE;

  // visible world rectangle (everything below is culled to it)
  const M = 160, vx0 = S.camera.x - V.w / 2 / z - M, vy0 = S.camera.y - V.h / 2 / z - M, vx1 = S.camera.x + V.w / 2 / z + M, vy1 = S.camera.y + V.h / 2 / z + M;
  const gx0 = Math.max(0, vx0), gy0 = Math.max(0, vy0), gx1 = Math.min(worldW, vx1), gy1 = Math.min(worldH, vy1);

  // ground
  if (!groundPattern && groundImg.complete && groundImg.naturalWidth) {
    groundPattern = c.createPattern(groundImg, 'repeat');
    if (groundPattern.setTransform) groundPattern.setTransform(new DOMMatrix().scale(0.5));
  }
  if (!GL) {
  c.fillStyle = groundPattern || '#2f6b45';
  if (gx1 > gx0 && gy1 > gy0) c.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4 / z; c.strokeRect(0, 0, worldW, worldH);
  }

  mark('ground');
  const CW = CH * TILE;
  if (GL) { Water.drawSurface(c, vx0, vy0, vx1, vy1, z); }
  else if (S.lite) { drawFloorsLite(c, gx0, gy0, gx1, gy1); Water.drawSurface(c, vx0, vy0, vx1, vy1, z); }
  else {
  // floors: one blit per cached 8x8 chunk
  syncFloors();
  for (let cy = Math.max(0, Math.floor(gy0 / CW)); cy <= Math.floor(gy1 / CW); cy++) {
    for (let cx = Math.max(0, Math.floor(gx0 / CW)); cx <= Math.floor(gx1 / CW); cx++) {
      const rec = floorChunk(cx, cy);
      if (rec && rec.any) c.drawImage(rec.cv, cx * CW, cy * CW, CW, CW);
    }
  }
  Water.drawSurface(c, vx0, vy0, vx1, vy1, z);   // animated glints on water tiles
  // prefetch: paint the ring of chunks just outside the view with whatever budget is left, so running into them is free
  { const x0 = Math.max(0, Math.floor(gx0 / CW) - 1), x1 = Math.floor(gx1 / CW) + 1, y0 = Math.max(0, Math.floor(gy0 / CW) - 1), y1 = Math.floor(gy1 / CW) + 1;
    for (let cy = y0; cy <= y1 && floorBudget > 0; cy++) for (let cx = x0; cx <= x1 && floorBudget > 0; cx++) if (cx * CW < worldW && cy * CW < worldH) floorChunk(cx, cy); }
  }
  mark('floors');

  // grid (build mode), only the visible lines
  if (build) {
    c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1 / z; c.beginPath();
    for (let x = Math.max(0, Math.floor(gx0 / TILE)); x <= Math.min(W.world.w, Math.ceil(gx1 / TILE)); x++) { c.moveTo(x * TILE, gy0); c.lineTo(x * TILE, gy1); }
    for (let y = Math.max(0, Math.floor(gy0 / TILE)); y <= Math.min(W.world.h, Math.ceil(gy1 / TILE)); y++) { c.moveTo(gx0, y * TILE); c.lineTo(gx1, y * TILE); }
    c.stroke();
    drawRooms(c, z);
  }

  // only what is on screen: cached static list + the handful of moving things merged in depth order
  mark('grid');
  const SS = staticSet();
  const ex0 = S.camera.x - V.w / 2 / z - 24, ey0 = S.camera.y - V.h / 2 / z - 24, ex1 = S.camera.x + V.w / 2 / z + 24, ey1 = S.camera.y + V.h / 2 / z + 24;
  const tiny = z < 0.12;
  if (GL) { try { glFrame(SS, groundImg, floorImg, spr, vx0, vy0, vx1, vy1, ex0, ey0, ex1, ey1); } catch (err) { console.warn('[gl] failed, back to canvas renderer:', err); S.gl = false; glDispose(); } }
  for (const E of SS.edges) { if (GL && !edgeOpen(E.e)) continue; if (E.x + E.r < ex0 || E.x - E.r > ex1 || E.y + E.r < ey0 || E.y - E.r > ey1) continue; drawEdge(c, E.e); }
  mark('edges');
  const dyn = [];
  const ents = SS.ents, yMin = ey0 - SS.maxR, yMax = ey1 + 2 * SS.maxR;
  const lb = y => { let a = 0, b = ents.length; while (a < b) { const m = (a + b) >> 1; if (ents[m].y < y) a = m + 1; else b = m; } return a; };
  const lo = lb(yMin), hiI = lb(yMax + 0.001); sLo = lo; sHi = hiI;
  const useBake = GL ? true : prepareBake(ex0, ey0, ex1, ey1, z);
  for (const it of W.npcItems()) if (catalog.get(it.type)) dyn.push({ y: botDepth(it), k: 1, o: it });   // NPCs roam, so they are always considered
  for (const E of SS.showers) if (E.it.state && E.it.state._shower) dyn.push({ y: E.y + 0.9, k: 2, o: E.it });   // water falls over whoever is inside
  const P = S.player;
  let py = P.y + 10;
  if (P.seat) { const it = W.byId('item', P.seat.id); if (it) py = (W.footprint(it).y + W.footprint(it).h) * TILE + 0.5; }
  dyn.push({ y: py, k: 3, o: P });
  for (const r of S.remote) {
    if (r.x < vx0 || r.x > vx1 || r.y < vy0 - 40 || r.y > vy1 + 40) continue;   // other players off screen cost nothing
    let ry = r.y + 10;
    if (r.seat) { const it = W.byId('item', r.seat.id); if (it) ry = (W.footprint(it).y + W.footprint(it).h) * TILE + 0.5; }
    dyn.push({ y: ry, k: 4, o: r });
  }
  dyn.push({ y: 1e9, k: 5, o: null });
  if (useBake) {
    // animated / stateful pieces are the only items drawn live; a piece that just changed kind forces a re-bake next frame
    for (let i = lo; i < hiI; i++) {
      const E = ents[i], isDyn = E.it.type === 'hammock' || live(E.it);
      if (isDyn !== E.dyn) sc.v = -1;
      if (!E.baked && E.it.type !== 'cat') { if (E.cx + E.r < ex0 || E.cx - E.r > ex1 || E.cy + E.r < ey0 || E.cy - E.r > ey1) continue; dyn.push({ y: E.y, k: 6, o: E }); }
    }
  }
  dyn.sort((p1, p2) => p1.y - p2.y);
  const drawDyn = o => {
    switch (o.k) {
      case 1: drawBot(c, o.o); break;
      case 2: drawShowerWater(c, o.o, W.itemCenter(o.o)); break;
      case 3: drawPlayer(c); break;
      case 4: drawRemote(c, o.o); break;
      case 6: drawEnt(c, o.o); break;
      default: drawFlies(c);
    }
  };
  S.dbg = { baked: useBake, stale: sc.stale.size, vis: hiI - lo, ents: ents.length, chunks: bake.cv.size };
  let di = 0;
  if (useBake) {
    const cx0 = Math.max(0, Math.floor(ex0 / BCW)), cx1 = Math.floor(ex1 / BCW), cy0 = Math.max(0, Math.floor(ey0 / BCW)), cy1 = Math.floor(ey1 / BCW);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const cv = bake.cv.get(cy * 1024 + cx); if (cv) c.drawImage(cv, cx * BCW, cy * BCW, BCW, BCW); }   // the whole still world: a few blits
    for (const d of dyn) { drawDyn(d); redrawFront(c, d, ents, lb, SS.maxR); }
    di = dyn.length;
  } else {
    let i = lo;
    for (; i < hiI; i++) {
      const E = ents[i];
      while (di < dyn.length && dyn[di].y < E.y) drawDyn(dyn[di++]);
      if (E.cx + E.r < ex0 || E.cx - E.r > ex1 || E.cy + E.r < ey0 || E.cy - E.r > ey1) continue;
      if (tiny && !live(E.it)) continue;
      drawEnt(c, E);
    }
    while (di < dyn.length) drawDyn(dyn[di++]);
  }
  warmSprites();
  mark('items');

  // soft light from lamps / screens (cached gradient sprites)
  const gl = glows(ex0, ey0, ex1, ey1);
  if (gl.length) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const g of gl) c.drawImage(glowSprite(g.color, S.night), g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
    c.restore();
  }

  mark('lights');
  drawCeilings(c, build);

  // selection / build helpers
  if (build) drawBuildOverlay(c, z);
  else if (S.actions.length) {
    const many = S.actions.filter(a => a.target).length > 1;
    S.actions.forEach((a, i) => {
      if (!a.target) return;
      const o = a.target.obj, r = a.target.bot ? botRect(o) : a.target.kind === 'item' ? W.itemRect(o) : W.edgeRect(o);
      const focus = !many || S.actionFocus === i || S.actionFocus < 0;   // with several, the hovered / armed one stands out
      c.strokeStyle = focus ? 'rgba(253,224,71,.9)' : 'rgba(253,224,71,.38)'; c.lineWidth = (focus ? 2.5 : 1.6) / z; c.setLineDash([6 / z, 5 / z]); c.lineDashOffset = -S.tick * 0.4 / z;
      rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 6); c.stroke(); c.setLineDash([]);
    });
  }

  // night
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (S.night) drawNight(c, z, gl); else if (GL) glNightOff();

  // screen-space overlays: name tag + speech bubble
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTags(c);
  drawBotTags(c);
}

function glows(x0, y0, x1, y1) {
  visItems = sc.ents;
  const out = [], now = performance.now(), dn = Date.now();
  for (let i = sLo; i < sHi; i++) {
    const E = visItems[i], it = E.it, st = it.state; if (!st || !live(it)) continue;
    const g = st.glow || st._glow; if (!g) continue;
    if (g.until && dn > g.until) continue;
    const R = g.r * TILE;
    if (E.cx + R < x0 || E.cx - R > x1 || E.cy + R < y0 || E.cy - R > y1) continue;
    const col = Array.isArray(g.color) ? g.color[Math.floor(now / 650) % g.color.length] : g.color;
    out.push({ x: E.cx, y: E.cy, r: R, color: col });
  }
  return out;
}

function hexA(hex, a) {
  const ck = hex + a, hit = hexCache.get(ck); if (hit) return hit;
  if (hexCache.size > 500) hexCache.clear();
  const v = hexA0(hex, a); hexCache.set(ck, v); return v;
}
function hexA0(hex, a) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  return `rgba(${parseInt(n.slice(0, 2), 16)},${parseInt(n.slice(2, 4), 16)},${parseInt(n.slice(4, 6), 16)},${a})`;
}

function drawCeilings(c, build) {
  const P = S.player, pcx = Math.floor(P.x / TILE), pcy = Math.floor(P.y / TILE);
  for (const r of W.world.rooms) {
    if (!r.ceiling) continue;
    const inside = pcx >= r.x && pcy >= r.y && pcx < r.x + r.w && pcy < r.y + r.h;
    const target = (build && !S.showCeilings) || inside ? 0 : 1;
    let a = ceilAlpha.has(r.id) ? ceilAlpha.get(r.id) : target;
    a += (target - a) * 0.12; if (Math.abs(target - a) < 0.01) a = target;
    ceilAlpha.set(r.id, a);
    if (a <= 0.01) continue;
    const col = COLOR_HEX[r.ceiling] || '#888';
    c.save(); c.globalAlpha = a;
    c.fillStyle = col; c.fillRect(r.x * TILE, r.y * TILE, r.w * TILE, r.h * TILE);
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 2;
    c.beginPath();
    for (let x = 1; x < r.w; x++) { c.moveTo((r.x + x) * TILE, r.y * TILE); c.lineTo((r.x + x) * TILE, (r.y + r.h) * TILE); }
    for (let y = 1; y < r.h; y++) { c.moveTo(r.x * TILE, (r.y + y) * TILE); c.lineTo((r.x + r.w) * TILE, (r.y + y) * TILE); }
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.strokeRect(r.x * TILE + 2.5, r.y * TILE + 2.5, r.w * TILE - 5, r.h * TILE - 5);
    c.restore();
  }
}

function drawNight(c, z, gl) {
  if (S.gl) {
    const hs = holeSprite(), hl = [];
    const add = (wx, wy, r, a) => { const sp = worldToScreen(wx, wy); hl.push({ x: sp.x, y: sp.y, r: r * z, a }); };
    for (const g of gl) add(g.x, g.y, g.r * 1.15, 0.92);
    add(S.player.x, S.player.y, 120, 0.42);
    glNight(hl, hs); return;
  }
  const V = S.view, dpr = V.dpr, n = night.getContext('2d');
  n.setTransform(1, 0, 0, 1, 0, 0);
  n.globalCompositeOperation = 'source-over';
  n.clearRect(0, 0, night.width, night.height);
  n.fillStyle = 'rgba(6,10,38,0.66)'; n.fillRect(0, 0, night.width, night.height);
  n.globalCompositeOperation = 'destination-out';
  const hs = holeSprite();
  const hole = (wx, wy, r, a) => {
    const sp = worldToScreen(wx, wy), R = r * z * dpr;
    n.globalAlpha = a; n.drawImage(hs, sp.x * dpr - R, sp.y * dpr - R, R * 2, R * 2);
  };
  for (const g of gl) hole(g.x, g.y, g.r * 1.15, 0.92);
  hole(S.player.x, S.player.y, 120, 0.42);          // you can always see a little around yourself
  n.globalAlpha = 1;
  c.drawImage(night, 0, 0);
}

function drawRooms(c, z) {
  c.save();
  for (const r of W.world.rooms) {
    const sel = S.selected && S.selected.kind === 'room' && S.selected.id === r.id;
    c.strokeStyle = sel ? '#fde047' : 'rgba(94,234,212,.75)';
    c.lineWidth = (sel ? 3.5 : 2) / z; c.setLineDash([10 / z, 6 / z]);
    c.strokeRect(r.x * TILE + 2, r.y * TILE + 2, r.w * TILE - 4, r.h * TILE - 4);
    c.setLineDash([]);
    if (sel) { c.fillStyle = 'rgba(253,224,71,.08)'; c.fillRect(r.x * TILE, r.y * TILE, r.w * TILE, r.h * TILE); }
    c.font = `700 ${13 / z}px Fredoka, sans-serif`;
    const tw = c.measureText(r.name).width;
    c.fillStyle = 'rgba(2,6,23,.75)'; rr(c, r.x * TILE + 6, r.y * TILE + 6, tw + 14 / z, 20 / z, 6 / z); c.fill();
    c.fillStyle = sel ? '#fde047' : '#99f6e4'; c.textBaseline = 'middle'; c.fillText(r.name, r.x * TILE + 6 + 7 / z, r.y * TILE + 6 + 10.5 / z);
  }
  c.restore();
}

function drawBuildOverlay(c, z) {
  // hover cell
  if (S.hoverWorld && ['select', 'floor', 'erase'].includes(S.tool) && !S.rectPreview) {
    const cx = Math.floor(S.hoverWorld.x / TILE), cy = Math.floor(S.hoverWorld.y / TILE);
    if (W.inBounds(cx, cy)) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(cx * TILE, cy * TILE, TILE, TILE); }
  }
  // selection
  const sel = S.selected;
  if (sel && sel.kind !== 'room') {
    const o = W.byId(sel.kind, sel.id);
    if (o && catalog.get(o.type)) {
      const r = sel.kind === 'item' ? W.itemRect(o) : W.edgeRect(o);
      c.strokeStyle = '#fde047'; c.lineWidth = 3 / z; c.setLineDash([8 / z, 5 / z]); c.lineDashOffset = -S.tick * 0.5 / z;
      rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 6); c.stroke(); c.setLineDash([]);
    }
  }
  // placement ghost
  const g = S.ghost;
  if (g) {
    const d = catalog.get(g.type), img = d && getImage(d, S.place.color);
    if (d && img) {
      const f = W.footprintFor(g.type, g.x, g.y, g.rot);
      c.save(); c.globalAlpha = 0.78;
      c.translate((f.x + f.w / 2) * TILE, (f.y + f.h / 2) * TILE); c.rotate(g.rot * Math.PI / 2);
      c.drawImage(img, -d.w * TILE / 2, -d.h * TILE / 2, d.w * TILE, d.h * TILE);
      c.restore();
      c.fillStyle = g.ok ? 'rgba(74,222,128,.22)' : 'rgba(244,63,94,.38)';
      c.fillRect(f.x * TILE, f.y * TILE, f.w * TILE, f.h * TILE);
    }
  }
  // wall line preview
  if (S.linePreview) {
    const d = catalog.get(S.place.type), img = d && getImage(d, S.place.color);
    for (const e of S.linePreview) {
      if (!img) break;
      const ctr = W.edgeCenter(e);
      c.save(); c.globalAlpha = 0.75; c.translate(ctr.x, ctr.y); if (e.o === 'v') c.rotate(Math.PI / 2);
      c.drawImage(img, -d.spriteW / 2, -d.spriteH / 2, d.spriteW, d.spriteH); c.restore();
    }
  }
  // rectangle drag (floor / room)
  const rp = S.rectPreview;
  if (rp) {
    c.fillStyle = rp.kind === 'room' ? 'rgba(94,234,212,.22)' : 'rgba(253,224,71,.25)';
    c.fillRect(rp.x * TILE, rp.y * TILE, rp.w * TILE, rp.h * TILE);
    c.strokeStyle = rp.kind === 'room' ? '#5eead4' : '#fde047'; c.lineWidth = 3 / z;
    c.strokeRect(rp.x * TILE, rp.y * TILE, rp.w * TILE, rp.h * TILE);
  }
}

function drawTags(c) {
  drawRemoteTags(c);
  const P = S.player;
  const s = worldToScreen(P.x, P.y - (P.seat && P.seat.lying ? 30 : 50));
  const z = S.camera.zoom;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // name tag
  c.font = '700 12px "Plus Jakarta Sans", sans-serif';
  const label = P.name || 'Guest';
  const tw = tagW(c, label) + 14;
  const ty = s.y - 8 * z - (customReady(P.name) && !(P.seat && P.seat.lying) ? 18 * z : 0);
  c.fillStyle = 'rgba(2,6,23,.72)'; rr(c, s.x - tw / 2, ty - 10, tw, 20, 8); c.fill();
  c.fillStyle = '#fff'; c.fillText(label, s.x, ty + 0.5);
  if (customLoading(P.name)) drawSkinLoading(c, s.x + tw / 2 + 12, ty);
  // speech bubble
  const b = S.bubbles[0];
  if (b) {
    const alpha = Math.min(1, b.ttl / 0.6);
    c.globalAlpha = alpha;
    c.font = '700 14px Fredoka, "Plus Jakarta Sans", sans-serif';
    const words = b.text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > 24) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) lines.push(cur);
    const lh = 18, bw = Math.max(...lines.map(l => c.measureText(l).width)) + 24, bh = lines.length * lh + 16;
    const bx = Math.max(8, Math.min(S.view.w - bw - 8, s.x - bw / 2)), by = Math.max(8, ty - 18 - bh);
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, bx + 1, by + 4, bw, bh, 12); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = '#0f172a'; c.lineWidth = 3; rr(c, bx, by, bw, bh, 12); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(s.x - 7, by + bh - 1); c.lineTo(s.x + 7, by + bh - 1); c.lineTo(s.x, by + bh + 9); c.closePath(); c.fill();
    c.fillStyle = '#0f172a';
    lines.forEach((l, i) => c.fillText(l, bx + bw / 2, by + 8 + lh / 2 + i * lh));
    c.globalAlpha = 1;
  }
}

/** Loads a whole world before the player joins: every sprite and floor picture is fetched, then rasterised / painted ONE BY ONE
 *  (time-sliced so the loading screen keeps animating). Afterwards nothing is built on the fly, so entering causes no lag. */
export async function preloadWorld(cb = () => {}) {
  const w = W.world, wanted = new Map(), floors = new Set(Object.values(w.floors || {}));
  const add = (type, color, wf, hf, rot) => { const d = catalog.get(type); if (!d) return; const k = type + '|' + color; let v = wanted.get(k); if (!v) { v = { d, color, w: wf(d), h: hf(d), rots: new Set() }; wanted.set(k, v); } v.rots.add(rot); };
  for (const it of w.items) add(it.type, it.color, d => d.w * TILE, d => d.h * TILE, (it.rot || 0) & 3);
  for (const e of w.edges) add(e.type, e.color, d => d.spriteW, d => d.spriteH, 0);
  const CW = CH * TILE, cxN = Math.ceil(w.w * TILE / CW), cyN = Math.ceil(w.h * TILE / CW);
  const chunkList = []; for (let cy = 0; cy < cyN; cy++) for (let cx = 0; cx < cxN; cx++) chunkList.push([cx, cy]);
  const zz = S.camera.zoom, vw = S.view.w / zz, vh = S.view.h / zz, worldW = w.w * TILE, worldH = w.h * TILE;
  let cols = Math.max(1, Math.ceil(worldW / vw)), rows = Math.max(1, Math.ceil(worldH / vh));
  while (cols * rows > 400) { cols = Math.ceil(cols * 0.8); rows = Math.ceil(rows * 0.8); }   // very large worlds: bigger steps
  if (S.lite) { chunkList.length = 0; cols = 0; rows = 0; }   // lite mode draws floors/items directly: nothing to pre-build
  let total = wanted.size + floors.size + chunkList.length + cols * rows || 1; let done = 0;
  const deadline = performance.now() + 90000;   // safety net: never hang the loading screen longer than 90 s
  let sliceAt = performance.now();
  const yieldNow = async (force) => { if (force || performance.now() - sliceAt > 8) { await new Promise(r => setTimeout(r, 0)); sliceAt = performance.now(); } };
  const step = async (label) => { done++; cb(done / total, label); await yieldNow(); };
  const until = async (get, ms = 8000) => { const t0 = performance.now(); if (typeof deadline !== 'undefined' && t0 > deadline) ms = 0; let v; while (!(v = get()) && performance.now() - t0 < ms) await new Promise(r => setTimeout(r, 25)); return v; };
  cb(0, 'Starting...');
  for (const v of wanted.values()) getImage(v.d, v.color);        // start every download at once; processing below is one by one
  for (const n of floors) floorImg(n);
  const prevZ = S.camera.zoom; let k = 0;
  for (const v of wanted.values()) {
    const img = await until(() => getImage(v.d, v.color));
    if (img) { rastBudget = 1e9; try { for (const r of v.rots) { if (r) sprRot(img, v.w, v.h, r); else spr(img, v.w, v.h); } } catch (e) { /* ignore */ } }
    await step('Furniture ' + (++k) + ' / ' + wanted.size);
  }
  k = 0;
  for (const n of floors) { await until(() => floorImg(n)); await step('Floors ' + (++k) + ' / ' + floors.size); }
  syncFloors();
  k = 0;
  for (const [cx, cy] of chunkList) { floorBudget = 1; try { floorChunk(cx, cy); } catch (e) { /* ignore */ } await step('Building ground ' + (++k) + ' / ' + chunkList.length); await yieldNow(true); }
  if (!S.lite) {   // bake every still piece of furniture into the world layer, chunk by chunk
    const SSp = staticSet(); const bk = [...SSp.lists.keys()]; total += bk.length; k = 0;
    for (const key of bk) { try { bakeChunk(key, true); } catch (e) { /* ignore */ } await step('Painting the world ' + (++k) + ' / ' + bk.length); await yieldNow(true); }
  }
  // Draw the entire world, region by region, exactly as the game will: this decodes everything, fills every cache and
  // warms the GPU textures, so playing afterwards never has to build anything.
  const cam0 = { x: S.camera.x, y: S.camera.y }; loadingPhase = true; k = 0;
  try {
    for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
      k++;
      if (performance.now() < deadline) {
        S.camera.x = Math.min(worldW, (c2 + 0.5) * worldW / cols); S.camera.y = Math.min(worldH, (r + 0.5) * worldH / rows);
        rastBudget = 1e9; floorBudget = 1e9;
        try { render(); } catch (e) { /* ignore */ }
      }
      await step('Drawing the world ' + k + ' / ' + cols * rows); await yieldNow(true);
    }
  } finally { loadingPhase = false; S.camera.x = cam0.x; S.camera.y = cam0.y; }
  rastBudget = 4; floorBudget = 3; cb(1, 'Ready'); await yieldNow(true);
}
