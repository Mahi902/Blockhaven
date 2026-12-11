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
// Blockhaven - minimap: the whole plot with every player's position, zoom with +/- / wheel / pinch-free buttons, drag to pan
import { COLOR_HEX, TILE, FLOOR_COLORS } from './config.js';
import { S } from './state.js';
import * as W from './world.js';
import { catalog } from './catalog.js';
import { button, h } from './ui.js';

const CW = 320, PPT = 16;               // canvas css width; pixels per tile in the cached map layer
let panel, cv, g, base, baseVer = -1, baseAt = 0, raf = 0, open = false, zoom = 1, pan = { x: 0, y: 0 }, drag = null, btn = null;

const hue = s => { let n = 0; for (const ch of String(s)) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n % 360; };
const floorCol = n => FLOOR_COLORS[n] || COLOR_HEX[n] || `hsl(${hue(n)},35%,48%)`;

function buildBase() {
  const w = W.world.w, hh = W.world.h;
  if (!base) base = document.createElement('canvas');
  base.width = w * PPT; base.height = hh * PPT;
  const b = base.getContext('2d');
  b.fillStyle = '#2f6b45'; b.fillRect(0, 0, base.width, base.height);
  for (const k in W.world.floors) { const [x, y] = k.split(',').map(Number); b.fillStyle = floorCol(W.world.floors[k]); b.fillRect(x * PPT, y * PPT, PPT, PPT); }
  for (const it of W.world.items) {
    const d = catalog.get(it.type); if (!d || d.npc) continue;
    const f = W.footprint(it); b.fillStyle = COLOR_HEX[it.color] || '#b8a98a';
    b.fillRect(f.x * PPT + 1, f.y * PPT + 1, f.w * PPT - 2, f.h * PPT - 2);
    b.strokeStyle = 'rgba(0,0,0,.45)'; b.lineWidth = 1; b.strokeRect(f.x * PPT + 1.5, f.y * PPT + 1.5, f.w * PPT - 3, f.h * PPT - 3);
  }
  b.lineCap = 'round';
  for (const e of W.world.edges) {
    b.strokeStyle = e.type === 'door' ? '#c98a4b' : e.type === 'window' ? '#9bdcff' : '#1e293b'; b.lineWidth = e.type === 'wall' ? 3 : 2.4;
    b.beginPath();
    if (e.o === 'h') { b.moveTo(e.x * PPT, e.y * PPT); b.lineTo((e.x + 1) * PPT, e.y * PPT); } else { b.moveTo(e.x * PPT, e.y * PPT); b.lineTo(e.x * PPT, (e.y + 1) * PPT); }
    b.stroke();
  }
}

function frame() {
  raf = 0; if (!open) return;
  if (!S.started) { setOpen(false); return; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = W.world.w, hh = W.world.h, T = TILE;
  const cw = CW, ch = Math.round(CW * hh / w);
  if (cv.width !== cw * dpr || cv.height !== ch * dpr) { cv.width = cw * dpr; cv.height = ch * dpr; cv.style.height = ch + 'px'; }
  const now = performance.now();
  if (!base || (baseVer !== W.version && now - baseAt > 1500)) { baseVer = W.version; baseAt = now; buildBase(); }
  const wpx = w * T, hpx = hh * T, sc = cw / wpx * zoom, P = S.player;
  let cx = wpx / 2, cy = hpx / 2;
  if (zoom > 1) { cx = P.x + pan.x; cy = P.y + pan.y; const vw = cw / sc / 2, vh = ch / sc / 2; cx = Math.max(vw, Math.min(wpx - vw, cx)); cy = Math.max(vh, Math.min(hpx - vh, cy)); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0b1220'; g.fillRect(0, 0, cw, ch);
  g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (cw / 2 - cx * sc), dpr * (ch / 2 - cy * sc));
  g.imageSmoothingEnabled = true; g.drawImage(base, 0, 0, wpx, hpx);
  if (S.night) { g.fillStyle = 'rgba(6,10,38,.35)'; g.fillRect(0, 0, wpx, hpx); }
  // what the main camera currently sees
  const z = S.camera.zoom, vw = S.view.w / z, vh = S.view.h / z;
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5 / sc; g.setLineDash([5 / sc, 4 / sc]); g.strokeRect(S.camera.x - vw / 2, S.camera.y - vh / 2, vw, vh); g.setLineDash([]);
  // players, in screen space
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 10px "Plus Jakarta Sans", sans-serif';
  const sx = x => (x - cx) * sc + cw / 2, sy = y => (y - cy) * sc + ch / 2;
  const dot = (x, y, col, label, me) => {
    const px = Math.max(6, Math.min(cw - 6, sx(x))), py = Math.max(6, Math.min(ch - 6, sy(y)));
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = me ? 2.5 : 2; g.beginPath(); g.arc(px, py, me ? 6 : 5, 0, Math.PI * 2); g.fill(); g.stroke();
    const tw = g.measureText(label).width + 8, ly = py - 13 < 8 ? py + 14 : py - 13, lx = Math.max(tw / 2 + 2, Math.min(cw - tw / 2 - 2, px));
    g.fillStyle = 'rgba(2,6,23,.78)'; g.beginPath(); g.roundRect(lx - tw / 2, ly - 7, tw, 14, 5); g.fill();
    g.fillStyle = '#fff'; g.fillText(label, lx, ly + 0.5);
  };
  for (const r of S.remote) dot(r.x, r.y, `hsl(${hue(r.id || r.name)},80%,58%)`, r.name || 'Guest', false);
  dot(P.x, P.y, '#fde047', (P.name || 'Guest') + ' (you)', true);
  panel.classList.toggle('below-chat', !document.getElementById('chatbar').classList.contains('hidden'));
  info.textContent = `${Math.round(zoom * 100)}% - ${S.remote.length + 1} player${S.remote.length ? 's' : ''}`;
  raf = requestAnimationFrame(frame);
}

let info;
function setZoom(z) { zoom = Math.max(1, Math.min(8, z)); if (zoom === 1) pan = { x: 0, y: 0 }; }
function setOpen(v) {
  open = v; panel.classList.toggle('hidden', !v); if (btn) btn.classList.toggle('on', v);
  if (v && !raf) raf = requestAnimationFrame(frame);
}
export const toggleMinimap = () => setOpen(!open);

export function mountMinimap() {
  cv = h('canvas', { class: 'mm-cv', width: CW, height: Math.round(CW * 0.75) }); g = cv.getContext('2d');
  info = h('span', { class: 'mm-info' });
  panel = h('div', { id: 'minimap', class: 'hidden' }, cv,
    h('div', { class: 'mm-ctl' },
      button('', { kind: 'dark', small: true, icon: 'zoom-out', title: 'Zoom out', onClick: () => setZoom(zoom / 1.5) }),
      info,
      button('', { kind: 'dark', small: true, icon: 'zoom-in', title: 'Zoom in', onClick: () => setZoom(zoom * 1.5) }),
      button('Fit', { kind: 'dark', small: true, title: 'Show the whole map', onClick: () => setZoom(1) })));
  document.getElementById('chatbar').parentElement.append(panel);
  cv.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); }, { passive: false });
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag || zoom <= 1) return;
    const sc = cv.clientWidth / (W.world.w * TILE) * zoom;
    pan.x -= (e.clientX - drag.x) / sc; pan.y -= (e.clientY - drag.y) / sc; drag = { x: e.clientX, y: e.clientY };
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('dblclick', () => { pan = { x: 0, y: 0 }; });
  window.addEventListener('keydown', e => {
    if (e.key !== 'm' && e.key !== 'M') return;
    const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) return;
    if (S.started && !S.modalOpen) toggleMinimap();
  });
  return v => { btn = v; };
}
