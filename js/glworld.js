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
// WebGL (PixiJS) layer for the STATIC world: ground, floors, walls and still furniture.
// Enabled with ?gl. A transparent 2D canvas stays on top for characters, effects and overlays,
// and render.js redraws furniture that stands in front of movers, so depth order stays correct.
import { S } from './state.js';
import { TILE, COLOR_HEX, FLOOR_COLORS } from './config.js';
import * as W from './world.js';
import { catalog, getImage, isLive } from './catalog.js';

let nApp = null, nHoles = [], nDark = null;
let P = null, app = null, glCanvas = null, world, ground, border, floorLayer, fxLayer, edgeLayer, itemLayer, floorFx = null;
let sizeKey = '', worldKey = null, fv = -1, curEnts = null, curEdges = null, itemRecs = [], edgeRecs = [];
const chunks = new Map(), CH = 8, CW = CH * TILE;
const texCache = new WeakMap();
const tex = src => { let t = texCache.get(src); if (!t) { t = P.Texture.from(src); texCache.set(src, t); } return t; };
const ready = src => src && (src.complete === undefined || (src.complete && (src.naturalWidth > 0 || /svg/i.test(src.src || ''))));

export function glActive() { return !!app; }
export function glFloorFx(fn) { floorFx = fn; }

export async function glInit(gameCanvas) {
  if (!window.PIXI) await new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = new URL('./vendor/pixi.min.js', import.meta.url).href;
    s.onload = ok; s.onerror = () => no(new Error('pixi failed to load')); document.head.appendChild(s);
  });
  P = window.PIXI;
  glCanvas = document.createElement('canvas');
  glCanvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0';
  const host = gameCanvas.parentElement;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  gameCanvas.style.position = 'relative'; gameCanvas.style.zIndex = '1';
  host.insertBefore(glCanvas, gameCanvas);
  app = new P.Application({ view: glCanvas, backgroundAlpha: 0, antialias: false, autoStart: false, powerPreference: 'high-performance', width: 16, height: 16 });
  if (app.renderer.type !== P.RENDERER_TYPE.WEBGL) throw new Error('no WebGL');
  world = new P.Container();
  ground = new P.TilingSprite(P.Texture.EMPTY, 1, 1); ground.visible = false;
  border = new P.Graphics();
  floorLayer = new P.Container(); edgeLayer = new P.Container(); itemLayer = new P.Container(); itemLayer.sortableChildren = true;
  fxLayer = new P.Graphics();   // snow / ice / footprints: above the floors, below walls and furniture
  world.addChild(ground, floorLayer, fxLayer, border, edgeLayer, itemLayer);
  app.stage.addChild(world);
  // night: its own transparent WebGL canvas ABOVE the 2D layer (so characters get darkened too); light holes are ERASE-blended sprites
  const nc = document.createElement('canvas');
  nc.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;display:none';
  host.appendChild(nc);
  nApp = new P.Application({ view: nc, backgroundAlpha: 0, antialias: false, autoStart: false, width: 16, height: 16 });
  nDark = new P.Sprite(P.Texture.WHITE); nDark.tint = 0x060a26; nDark.alpha = 0.66; nApp.stage.addChild(nDark);
}

let nKey = '';
export function glNightOff() { if (nApp) nApp.view.style.display = 'none'; }
/** holes: [{x,y,r,a}] in CSS px (screen space). */
export function glNight(holes, holeImg) {
  if (!nApp) return; const V = S.view, k = V.w + 'x' + V.h + '@' + V.dpr;
  if (k !== nKey) { nKey = k; nApp.renderer.resolution = V.dpr; nApp.renderer.resize(V.w, V.h); nDark.width = V.w; nDark.height = V.h; }
  nApp.view.style.display = 'block';
  const t = tex(holeImg);
  while (nHoles.length < holes.length) { const h = new P.Sprite(t); h.anchor.set(0.5); h.blendMode = P.BLEND_MODES.ERASE; nApp.stage.addChild(h); nHoles.push(h); }
  nHoles.forEach((h, i) => { const d = holes[i]; if (!d) { h.visible = false; return; } h.texture = t; h.visible = true; h.position.set(d.x, d.y); h.width = h.height = d.r * 2; h.alpha = d.a; });
  nApp.renderer.render(nApp.stage);
}

export function glDispose() {
  if (glCanvas) glCanvas.remove(); if (nApp) { nApp.view.remove(); nApp.destroy(false); nApp = null; }
  if (app) app.destroy(false); app = null;
}

function fit() {
  const V = S.view, k = V.w + 'x' + V.h + '@' + V.dpr;
  if (k === sizeKey) return; sizeKey = k;
  app.renderer.resolution = V.dpr; app.renderer.resize(V.w, V.h);
}

let curGround = null;
function syncWorld(groundImg) {
  const ww = W.world.w * TILE, wh = W.world.h * TILE;
  if (worldKey !== W.world) {
    worldKey = W.world; fv = -1;
    for (const r of chunks.values()) r.c.destroy({ children: true }); chunks.clear();
    border.clear().lineStyle(4, 0x000000, 0.35).drawRect(0, 0, ww, wh);
  }
  if ((!ground.visible || curGround !== groundImg) && ready(groundImg)) {   // the default ground, or this world's custom no-floor texture
    // bake the ground into a 128x128 canvas first: custom no-floor SVGs can have any (or no) intrinsic size, and a
    // repeating WebGL texture that isn't a power of two, or has no size, renders pure black on many devices
    let src = groundImg;
    try { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(groundImg, 0, 0, 128, 128); src = c; } catch (e) { /* keep the image */ }
    const t = P.Texture.from(src); t.baseTexture.wrapMode = P.WRAP_MODES.REPEAT; curGround = groundImg;
    ground.texture = t; ground.tileScale.set(TILE / (src.width || groundImg.naturalWidth || 96)); ground.visible = true;
  }
  ground.width = ww; ground.height = wh;
  const v = W.floorVersion();
  if (v !== fv) { fv = v; W.takeFloorDirty(); for (const r of chunks.values()) r.dirty = true; }
}

function buildChunk(cx, cy, floorImg) {
  const k = cy * 1024 + cx; let r = chunks.get(k);
  if (!r) { r = { c: new P.Container(), dirty: true }; r.c.x = cx * CW; r.c.y = cy * CW; floorLayer.addChild(r.c); chunks.set(k, r); }
  if (!r.dirty) return r;
  r.dirty = false;
  for (const s of r.c.removeChildren()) s.destroy();
  for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
    const name = W.world.floors[`${cx * CH + x},${cy * CH + y}`]; if (!name) continue;
    const img = floorImg(name); let s;
    if (img) s = new P.Sprite(tex(img));
    else { s = new P.Sprite(P.Texture.WHITE); s.tint = parseInt((FLOOR_COLORS[name] || COLOR_HEX[name] || '#777777').slice(1), 16); r.dirty = true; }   // image still loading: flat colour, retry next frames
    s.x = x * TILE; s.y = y * TILE; s.width = s.height = TILE + 0.6; r.c.addChild(s);
  }
  return r;
}

const edgeOpen = e => { const d = catalog.get(e.type); return !!(d && d.hasFunction && e.state && e.state.open === true); };
export { edgeOpen };

export function glFrame(SS, groundImg, floorImg, spr, vx0, vy0, vx1, vy1, ex0, ey0, ex1, ey1) {
  fit(); syncWorld(groundImg);
  const z = S.camera.zoom, V = S.view;
  world.scale.set(z); world.position.set(V.w / 2 - S.camera.x * z, V.h / 2 - S.camera.y * z);

  // floors: only visible chunks, a few (re)built per frame
  let budget = 6;
  const gx0 = Math.max(0, vx0), gy0 = Math.max(0, vy0), gx1 = Math.min(W.world.w * TILE, vx1), gy1 = Math.min(W.world.h * TILE, vy1);
  const cx0 = Math.floor(gx0 / CW), cx1 = Math.floor(gx1 / CW), cy0 = Math.floor(gy0 / CW), cy1 = Math.floor(gy1 / CW);
  for (const [k, r] of chunks) { const cx = k % 1024, cy = (k - cx) / 1024; r.c.visible = cx >= cx0 && cx <= cx1 && cy >= cy0 && cy <= cy1; }
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const r = chunks.get(cy * 1024 + cx);
    if (!r || r.dirty) { if (budget <= 0) continue; if (r && !r.dirty) continue; budget--; const nr = buildChunk(cx, cy, floorImg); nr.c.visible = true; }
  }

  if (fxLayer && floorFx) floorFx(fxLayer, gx0, gy0, gx1, gy1);   // the callback clears and redraws only when something changed

  // furniture
  if (SS.ents !== curEnts) {
    curEnts = SS.ents; for (const r of itemRecs) if (r.s) r.s.destroy(); itemRecs = [];
    for (const E of SS.ents) if (!isLive(E.it)) itemRecs.push({ E, s: null });
  }
  let sb = 40;
  for (const r of itemRecs) {
    const E = r.E, inView = E.baked && E.cx + E.r >= ex0 && E.cx - E.r <= ex1 && E.cy + E.r >= ey0 && E.cy - E.r <= ey1;
    if (!inView) { if (r.s) r.s.visible = false; continue; }
    if (!r.s) {
      if (sb <= 0) continue;
      const img = getImage(E.d, E.it.color); if (!ready(img)) continue; sb--;
      const s = new P.Sprite(tex(spr(img, E.w, E.h) || img)); s.anchor.set(0.5);
      s.scale.set(E.w / s.texture.width, E.h / s.texture.height);
      s.position.set(E.cx, E.cy); s.rotation = E.rot * Math.PI / 2; s.zIndex = E.y; itemLayer.addChild(s); r.s = s;
    }
    r.s.visible = true;
  }

  // walls / doors (an open door is drawn live by the 2D layer)
  if (SS.edges !== curEdges) {
    curEdges = SS.edges; for (const r of edgeRecs) if (r.s) r.s.destroy(); edgeRecs = SS.edges.map(E => ({ E, s: null }));
  }
  let eb = 40;
  for (const r of edgeRecs) {
    const E = r.E, inView = E.x + E.r >= ex0 && E.x - E.r <= ex1 && E.y + E.r >= ey0 && E.y - E.r <= ey1 && !edgeOpen(E.e);
    if (!inView) { if (r.s) r.s.visible = false; continue; }
    if (!r.s) {
      if (eb <= 0) continue;
      const d = catalog.get(E.e.type), img = d && getImage(d, E.e.color); if (!ready(img)) continue; eb--;
      const s = new P.Sprite(tex(spr(img, d.spriteW, d.spriteH) || img)); s.anchor.set(0.5);
      s.scale.set(d.spriteW / s.texture.width, d.spriteH / s.texture.height);
      s.position.set(E.x, E.y); if (E.e.o === 'v') s.rotation = Math.PI / 2; edgeLayer.addChild(s); r.s = s;
    }
    r.s.visible = true;
  }
  app.renderer.render(app.stage);
}

/** Debug: how many item sprites exist vs. how many the world has (they must match when everything is in view). */
export const glStats = () => ({ sprites: itemLayer ? itemLayer.children.length : 0, recs: itemRecs.length, made: itemRecs.filter(r => r.s).length });
