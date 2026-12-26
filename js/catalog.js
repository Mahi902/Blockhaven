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
// Blockhaven - furniture catalog. Every folder in /furniture/ is a piece; its colour SVGs are its variations.
// Folder listing comes from furniture/index.json (rebuilt by tools/build_index.py / the GitHub Action),
// with the GitHub contents API as a fallback so a newly pushed folder is still found.
import { TILE, REPO, COLOR_NAMES, VERSION } from './config.js';
import { runScript } from './customfn.js';
const Q = `?v=${VERSION}`;   // every asset URL carries the game version, so an update never serves stale textures

export const catalog = new Map();
export const order = { furniture: [], structure: [], npc: [] };
const BASE = new URL('../furniture/', import.meta.url).href;
const images = new Map(), fnCache = new Map();
// Per-server custom textures: type -> { base, c: { colour: version } }. Anything not listed keeps the default art.
const ovr = new Map(); let ovrSig = '';
export let texRev = 0;   // bumps whenever the overrides change, so cached draw lists rebuild
export function setOverrides(base, room, manifest) {
  const sig = JSON.stringify([base, room, manifest || {}]); if (sig === ovrSig) return; ovrSig = sig; ovr.clear();
  for (const [t, cols] of Object.entries(manifest || {})) if (cols && typeof cols === 'object') ovr.set(t, { base: `${base}/tex/${encodeURIComponent(room)}/${encodeURIComponent(t)}/`, c: cols });
  texRev++;
}

// a world's custom floor art (stored under the pseudo type ~floor); null means use the game's own floor
export function floorOverride(name) { const o = ovr.get('~floor'); return o && o.c && o.c[name] ? `${o.base}${encodeURIComponent(name)}.svg?v=${o.c[name]}` : null; }

const parseInfo = txt => Object.fromEntries(txt.split(/\r?\n/).map(l => l.match(/^\s*(\w+)\s*=\s*(.*)$/)).filter(Boolean).map(m => [m[1].toLowerCase(), m[2].trim()]));

async function listFolders() {
  try {
    const r = await fetch(`${BASE}index.json${Q}`, { cache: 'no-cache' });
    if (r.ok) return await r.json();
  } catch (e) { /* fall through to the API */ }
  const api = p => fetch(`https://api.github.com/repos/${REPO}/contents/${p}`).then(r => r.json());
  const out = {};
  const dirs = (await api('furniture')).filter(f => f.type === 'dir');
  await Promise.all(dirs.map(async d => { out[d.name] = (await api(`furniture/${d.name}`)).map(f => f.name); }));
  return out;
}

async function loadOne(id, files) {
  const info = parseInfo(await (await fetch(`${BASE}${encodeURIComponent(id)}/info.txt${Q}`)).text());
  const colors = files.filter(f => f.toLowerCase().endsWith('.svg') && !f.includes('~')).map(f => f.slice(0, -4).toLowerCase())
    .sort((a, b) => (COLOR_NAMES.indexOf(a) + 99) % 99 - (COLOR_NAMES.indexOf(b) + 99) % 99);
  if (!colors.length) return;
  const block = Number(info.block) || 0;
  let stages = 0; for (const f of files) { const m = f.match(/~(\d+)\.svg$/i); if (m) stages = Math.max(stages, Number(m[1])); }   // 'red~2.svg' = the red art once state.stage is 2 (cake slices, popped balloon...)
  const svg = await (await fetch(`${BASE}${encodeURIComponent(id)}/${encodeURIComponent(colors[0])}.svg${Q}`)).text();
  const vb = (svg.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/) || []).slice(1).map(Number);
  const spriteW = vb[0] || TILE * Math.max(1, block), spriteH = vb[1] || TILE;
  const edge = block === 0;
  const def = {
    id, name: info.name || id, description: info.description || '', block, tip: info.function || '',
    stages, edge, npc: !edge && info.npc === '1', kind: info.kind || '', live: !edge && info.npc === '1' && !!info.kind, colors, spriteW, spriteH,
    w: Math.max(1, Math.round(spriteW / TILE)), h: Math.max(1, Math.round(spriteH / TILE)),
    hasFunction: files.includes('function.js') && !!info.function,
  };
  catalog.set(id, def);
}

export async function loadCatalog() {
  const folders = await listFolders();
  await Promise.all(Object.entries(folders).map(([id, files]) => loadOne(id, files).catch(e => console.warn('[catalog] skipped', id, e))));
  const sorted = [...catalog.values()].sort((a, b) => a.name.localeCompare(b.name));
  order.furniture = sorted.filter(d => !d.edge && !d.npc).map(d => d.id);
  order.npc = sorted.filter(d => d.npc).map(d => d.id);
  order.structure = sorted.filter(d => d.edge).map(d => d.id);
  return catalog;
}

// Furniture made in an online world's admin panel: present only while you are in that world
let customSig = '{}';
export function setCustom(map) {
  const sig = JSON.stringify(map || {}); if (sig === customSig) return; customSig = sig;
  for (const [id, d] of [...catalog]) if (d.custom) { catalog.delete(id); order.furniture.splice(order.furniture.indexOf(id), 1); }
  for (const [id, c] of Object.entries(map || {})) {
    if (!/^c_[a-z0-9]{1,20}$/.test(id)) continue;
    catalog.set(id, { id, name: String(c.name), description: String(c.desc || ''), block: c.w * c.h, tip: String(c.tip || 'Use'), custom: true, script: String(c.script || ''), stages: c.active ? 1 : 0, edge: false, npc: false, kind: '', live: false, colors: COLOR_NAMES, spriteW: c.w * TILE, spriteH: c.h * TILE, w: c.w, h: c.h, hasFunction: !!c.script });
    order.furniture.push(id);
  }
  fnCache.forEach((v, k) => { if (k.startsWith('c_')) fnCache.delete(k); });
  texRev++;
}

const colorOf = (d, c) => (d.colors.includes(c) ? c : d.colors[0]);
export const previewUrl = (d, color, stage = 0) => {
  const col = colorOf(d, color), o = ovr.get(d.id);
  if (d.custom) { const k = stage > 0 && o && o.c[col + '~1'] ? col + '~1' : col; return o && o.c[k] ? `${o.base}${encodeURIComponent(k)}.svg?v=${o.c[k]}` : ''; }
  if (stage > 0 && d.stages >= stage) return `${BASE}${encodeURIComponent(d.id)}/${encodeURIComponent(col + '~' + stage)}.svg${Q}`;
  if (o && o.c[col]) return `${o.base}${encodeURIComponent(col)}.svg?v=${o.c[col]}`;
  return `${BASE}${encodeURIComponent(d.id)}/${encodeURIComponent(col)}.svg${Q}`;
};

const stagePre = new Set();
function loadUrl(url) { const img = new Image(); const rec = { img, ok: false }; img.onload = () => { rec.ok = true; }; img.src = url; images.set(url, rec); }

/** The loaded sprite, or null while it is still loading (the render loop just tries again next frame). */
export function getImage(d, color, stage = 0) {
  if (d.stages) {   // pieces with stage art: load every stage as soon as the piece is first drawn, so changing stage never waits on a download
    const col = colorOf(d, color), key = d.id + '|' + col;
    if (!stagePre.has(key)) { stagePre.add(key); for (let s = 1; s <= d.stages; s++) { const u = previewUrl(d, col, s); if (!images.has(u)) loadUrl(u); } }
    if (stage > 0 && d.stages >= stage) {
      for (let s = stage; s > 0; s--) { const r = images.get(previewUrl(d, col, s)); if (r && r.ok) return r.img; }   // not loaded yet: the closest earlier stage, never a flash of the full cake
      return getImage(d, color, 0);
    }
  }
  const url = previewUrl(d, color);
  let rec = images.get(url);
  if (!rec) { const img = new Image(); if (!url.startsWith(BASE)) img.crossOrigin = 'anonymous'; rec = { img, ok: false }; img.onload = () => { rec.ok = true; }; img.src = url; images.set(url, rec); }
  return rec.ok ? rec.img : null;
}

export function getFunction(def) {
  if (def.custom) return Promise.resolve({ default: api => runScript(api, def) });
  if (!fnCache.has(def.id)) fnCache.set(def.id, import(`${BASE}${encodeURIComponent(def.id)}/function.js${Q}`).catch(e => { console.error('[function.js]', def.id, e); return null; }));
  return fnCache.get(def.id);
}

/** Pieces whose live body is drawn and moved by code (the cat and the other NPC creatures and vehicles), not baked into the room. */
export const isLive = it => it.type === 'cat' || !!(catalog.get(it.type) && catalog.get(it.type).live);
