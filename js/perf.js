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
// Blockhaven - on-device performance overlay. Turn on: tap the version tag 5 times (or open the game with ?perf). Tap 5 times again to hide.
import { S } from './state.js';
let el = null, on = false, last = performance.now(); const acc = { n: 0, worst: 0, u: 0, r: 0 };
export function perfToggle(v) {
  on = v === undefined ? !on : v;
  document.documentElement.classList.toggle('perf-on', on);   // lets the Credits dislike count show only while this overlay is on
  try { localStorage.setItem('bh_perf', on ? '1' : '0'); } catch (e) { /* ignore */ }
  if (!el) { el = document.createElement('pre'); el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99999;margin:0;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.72);color:#9ef7b0;font:11px/1.35 monospace;pointer-events:none;white-space:pre'; document.body.appendChild(el); }
  el.style.display = on ? 'block' : 'none'; el.style.pointerEvents = 'auto'; el.onclick = () => tapCb && tapCb();
}
let tapCb = null;
// Always-on, invisible fps record: one number per second, kept for the server to ask for (see cloud.js 'perfask'). Nothing is shown.
const ring = []; let sLast = 0, sN = 0;
export function perfTake() { return ring.splice(0, ring.length); }
export function perfInit(cb) { tapCb = cb || null; let s = false; try { s = localStorage.getItem('bh_perf') === '1'; } catch (e) { /* ignore */ } if (s || /[?&]perf\b/.test(location.search)) perfToggle(true); }
export function perfTick(raw, u, r) {
  const t0 = performance.now(); sN++;
  if (t0 - sLast >= 1000) { const d = t0 - sLast; if (sLast && d < 2500) { ring.push(Math.min(240, Math.round(sN * 1000 / d))); if (ring.length > 150) ring.shift(); } sLast = t0; sN = 0; }
  if (!on) return;
  acc.n++; acc.worst = Math.max(acc.worst, raw * 1000); acc.u += u; acc.r += r;
  const now = performance.now(); if (now - last < 1000) return;
  const V = S.view, d = S.dbg || {}, m = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a';
  el.textContent = `${Math.round(acc.n * 1000 / (now - last))} fps  worst ${acc.worst.toFixed(0)} ms\nupdate ${(acc.u / acc.n).toFixed(1)} ms  render ${(acc.r / acc.n).toFixed(1)} ms\ncanvas ${Math.round(V.w * V.dpr)}x${Math.round(V.h * V.dpr)}  dpr ${V.dpr.toFixed(2)}\nWebGL  visible ${d.vis}/${d.ents}\nheap ${m}\n${Object.entries(S.ph || {}).map(([k, v]) => k + ' ' + v.toFixed(0)).join('  ')}`;
  last = now; acc.n = 0; acc.worst = 0; acc.u = 0; acc.r = 0;
}
