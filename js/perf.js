// Blockhaven - on-device performance overlay. Turn on: tap the version tag 5 times (or open the game with ?perf). Tap 5 times again to hide.
import { S } from './state.js';
let el = null, on = false, last = performance.now(); const acc = { n: 0, worst: 0, u: 0, r: 0 };
export function perfToggle(v) {
  on = v === undefined ? !on : v;
  try { localStorage.setItem('bh_perf', on ? '1' : '0'); } catch (e) { /* ignore */ }
  if (!el) { el = document.createElement('pre'); el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99999;margin:0;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.72);color:#9ef7b0;font:11px/1.35 monospace;pointer-events:none;white-space:pre'; document.body.appendChild(el); }
  el.style.display = on ? 'block' : 'none'; el.style.pointerEvents = 'auto'; el.onclick = () => tapCb && tapCb();   // tap the box to switch FULL / LITE
}
let tapCb = null;
export function perfInit(cb) { tapCb = cb || null; let s = false; try { s = localStorage.getItem('bh_perf') === '1'; } catch (e) { /* ignore */ } if (s || /[?&]perf\b/.test(location.search)) perfToggle(true); }
export function perfTick(raw, u, r) {
  if (!on) return;
  acc.n++; acc.worst = Math.max(acc.worst, raw * 1000); acc.u += u; acc.r += r;
  const now = performance.now(); if (now - last < 1000) return;
  const V = S.view, d = S.dbg || {}, m = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a';
  el.textContent = `${Math.round(acc.n * 1000 / (now - last))} fps  worst ${acc.worst.toFixed(0)} ms\nupdate ${(acc.u / acc.n).toFixed(1)} ms  render ${(acc.r / acc.n).toFixed(1)} ms\ncanvas ${Math.round(V.w * V.dpr)}x${Math.round(V.h * V.dpr)}  dpr ${V.dpr.toFixed(2)}  q ${(S.q || 1).toFixed(2)}\n${d.baked ? 'BAKED' : 'LIVE'}  stale ${d.stale}  visible ${d.vis}/${d.ents}  chunks ${d.chunks}\nheap ${m}\nMODE ${S.lite ? 'LITE' : 'FULL'} (tap this box to switch)\n${Object.entries(S.ph || {}).map(([k, v]) => k + ' ' + v.toFixed(0)).join('  ')}`;
  last = now; acc.n = 0; acc.worst = 0; acc.u = 0; acc.r = 0;
}
