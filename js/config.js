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
// Blockhaven - shared constants
export const TILE = 48;          // world pixels per grid cell
export const WALL_T = 12;        // wall thickness in world pixels
export const WORLD_W = 40;       // plot size in cells
export const WORLD_H = 30;
export const VERSION = '3.29';
export const REPO = 'mahi902/Blockhaven';   // used by the GitHub-API catalog fallback

export const SAVE_KEY = 'blockhaven.world.v1';
export const PLAYER_KEY = 'blockhaven.player.v1';
export const SETTINGS_KEY = 'blockhaven.settings.v1';

// The 16 colour variations every furniture has. The file names are the lowercase names + ".svg".
export const COLOR_NAMES = [
  'white', 'light gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow',
  'lime', 'green', 'cyan', 'light blue', 'blue', 'purple', 'magenta', 'pink',
];
export const FLOOR_NAMES = ['water', ...COLOR_NAMES];   // the floor palette; loadFloors() replaces it with everything found in img/floor (new floor svgs show up without a code change)
export const FLOOR_COLORS = {};                          // floor name -> a representative colour (minimap, loading placeholder)
export const FLOOR_REV = 'f4';                           // bump when floor art is redrawn, so cached floors refresh
const FLOOR_DIR = new URL('../img/floor/', import.meta.url).href;
export async function loadFloors() {
  let names = null, cols = {};
  try { const r = await fetch(FLOOR_DIR + 'index.json?v=' + FLOOR_REV, { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); if (j && Array.isArray(j.floors)) { names = j.floors.slice(); cols = j.colors || {}; } } } catch (e) { /* offline: keep the built-in list */ }
  if (names && names.length) { FLOOR_NAMES.length = 0; FLOOR_NAMES.push(...names); Object.assign(FLOOR_COLORS, cols); }
  // any floor svg added to the folder but missing from index.json still appears (best effort, one request)
  try {
    const c = JSON.parse(localStorage.getItem('bh_floorapi2') || 'null'); let extra = c && Date.now() - c.t < 600000 ? c.n : null;
    if (!extra) { const r = await fetch('https://api.github.com/repos/Mahi902/Blockhaven/contents/img/floor'); if (r.ok) { const j = await r.json(); extra = Array.isArray(j) ? j.filter(f => /\.svg$/i.test(f.name)).map(f => f.name.slice(0, -4)) : []; localStorage.setItem('bh_floorapi2', JSON.stringify({ t: Date.now(), n: extra })); } }
    for (const n of extra || []) if (/^[a-z0-9 ]{1,30}$/.test(n) && !FLOOR_NAMES.includes(n)) FLOOR_NAMES.push(n);
  } catch (e) { /* rate limited or offline */ }
}
export const COLOR_HEX = {
  'water': '#2f8fdc',
  'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c',
  'brown': '#8a5a3b', 'red': '#e03c3c', 'orange': '#f28a2e', 'yellow': '#f6d43c',
  'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
  'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9',
};

export const SKIN_TONES = ['#ffdfc4', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a21'];
export const HAIR_COLORS = ['#1e1b4b', '#3b2314', '#6b3e1f', '#c59a4b', '#e8d28a', '#c0392b', '#7c3aed', '#111827', '#9ca3af'];
export const SHIRT_COLORS = ['#0284c7', '#e11d48', '#16a34a', '#f59e0b', '#7c3aed', '#0f172a', '#f1f5f9', '#ec4899'];
export const PANTS_COLORS = ['#1e293b', '#334155', '#78350f', '#14532d', '#4c1d95', '#7f1d1d', '#d6d3d1'];

export const DEFAULT_LOOK = { gender: 'male', build: 'average', style: 'short', skin: '#f1c27d', hair: '#1e1b4b', shirt: '#0284c7', pants: '#1e293b' };
export const GENDERS = [{ id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }];
export const BUILDS = [{ id: 'slim', name: 'Slim', sx: 0.88 }, { id: 'average', name: 'Average', sx: 1 }, { id: 'broad', name: 'Broad', sx: 1.16 }];
