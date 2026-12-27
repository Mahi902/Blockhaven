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
// "On call" and "Active" world scripts. Each runs in its own frame: full JavaScript, its own UI and the internet, and it drives the game
// through the messages in handle(). The frame has no origin, so it never sees player keys and nothing it keeps survives leaving.
import { S } from './state.js';
import { h, toast } from './ui.js';
import { walkTo, say } from './player.js';

// runs inside the frame; the script gets `bh`
const HOST = `const on = {}, up = m => parent.postMessage(m, '*'), act = op => (...a) => up({ op, a });
window.bh = { on(e, f) { (on[e] = on[e] || []).push(f); } };
for (const n of ['key', 'lock', 'walk', 'teleport', 'zoom', 'say', 'toast', 'css', 'frame', 'state']) bh[n] = act(n);
addEventListener('message', e => { if (e.source !== parent) return; const m = e.data;
  if (m.op === 'load') { const s = document.createElement('script'); s.textContent = '(async () => {' + m.code + '\\n})().catch(e => console.error(e));'; document.body.appendChild(s); }
  else (on[m.event] || []).forEach(f => { try { f(m.data); } catch (x) { console.error(x); } }); });
up({ op: 'ready' });`;

const running = new Map();   // script id -> { script, frame, css, keys }
let bar = null, list = [];
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
const tell = (r, event, data) => r.frame.contentWindow && r.frame.contentWindow.postMessage({ event, data }, '*');

function handle(r, m) {
  const a = Array.isArray(m.a) ? m.a : [], P = S.player;
  if (m.op === 'ready') { r.frame.contentWindow.postMessage({ op: 'load', code: r.script.code }, '*'); }
  else if (m.op === 'key') { const k = String(a[0]).toLowerCase().slice(0, 20); S.keys[k] = !!a[1]; r.keys.add(k); }
  else if (m.op === 'lock') { r.lock = !!a[0]; S.inputLock = [...running.values()].some(x => x.lock); }
  else if (m.op === 'walk') walkTo(Number(a[0]) || 0, Number(a[1]) || 0);
  else if (m.op === 'teleport') { P.x = Number(a[0]) || 0; P.y = Number(a[1]) || 0; S.path = null; }
  else if (m.op === 'zoom') S.camera.zoom = num(a[0], 0.35, 2.2);
  else if (m.op === 'say') say(a[0]);
  else if (m.op === 'toast') toast('[' + r.script.name + '] ' + String(a[0]).slice(0, 200), 3500);
  else if (m.op === 'css') { if (!r.css) r.css = document.head.appendChild(document.createElement('style')); r.css.textContent = String(a[0] || '').replace(/\\|@import|url\s*\(|image-set\s*\(/gi, ''); }
  else if (m.op === 'frame') {   // bh.frame({ x, y, w, h }) in percent of the screen; bh.frame() hides it
    const b = a[0]; Object.assign(r.frame.style, b ? { display: 'block', left: num(b.x, 0, 100) + '%', top: num(b.y, 0, 100) + '%', width: num(b.w, 0, 100) + '%', height: num(b.h, 0, 100) + '%' } : { display: 'none' });
  } else if (m.op === 'state') tell(r, 'state', { x: P.x, y: P.y, name: P.name, zoom: S.camera.zoom, players: S.remote.map(o => ({ name: o.name, x: o.x, y: o.y })) });
}
function onMessage(e) { for (const r of running.values()) if (r.frame.contentWindow === e.source && e.data) return handle(r, e.data); }
function start(script) {
  if (running.has(script.id)) return;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-pointer-lock');   // never add allow-same-origin: that would hand scripts the player's keys
  frame.style.cssText = 'display:none;position:fixed;border:0;z-index:2147483000;background:transparent;color-scheme:normal';
  frame.srcdoc = '<!doctype html><body style="margin:0"><script>' + HOST + '<\/script>';
  running.set(script.id, { script, frame, keys: new Set() });
  document.body.appendChild(frame);
}
function stop(id) {
  const r = running.get(id); if (!r) return;
  r.frame.remove(); if (r.css) r.css.remove(); r.keys.forEach(k => { S.keys[k] = false; });
  running.delete(id); S.inputLock = [...running.values()].some(x => x.lock);
}
const forward = e => running.forEach(r => tell(r, e.type, { key: e.key, x: e.clientX, y: e.clientY }));
const EVENTS = ['keydown', 'keyup', 'pointerdown', 'pointerup'];

/** scripts = the call and active scripts the player allowed; leaveWorld removes them all. */
export function startPowers(scripts, leaveWorld) {
  stopPowers(); list = scripts; if (!list.length) return;
  addEventListener('message', onMessage); EVENTS.forEach(n => addEventListener(n, forward, true));
  // always on top of every script frame, so the player can get out
  bar = h('div', { style: { position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 4px)', left: '50%', transform: 'translateX(-50%)', zIndex: 2147483647, display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'center' } },
    list.filter(s => s.kind === 'call').map(s => h('button', { class: 'bh-btn bh-small', type: 'button', onClick: () => { running.has(s.id) ? stop(s.id) : start(s); } }, h('span', {}, s.name))),
    h('button', { class: 'bh-btn bh-small', type: 'button', onClick: leaveWorld }, h('span', {}, 'Leave scripts')));
  document.body.appendChild(bar);
  list.filter(s => s.kind === 'active').forEach(start);
}
export function stopPowers() {
  [...running.keys()].forEach(stop); removeEventListener('message', onMessage); EVENTS.forEach(n => removeEventListener(n, forward, true));
  if (bar) bar.remove(); bar = null; list = []; S.inputLock = false;
}
/** /name in chat calls the on call script with that name (spaces left out). */
export function powerCommand(text) {
  const m = /^\/(\S+)\s*([\s\S]*)$/.exec(text), s = m && list.find(x => x.kind === 'call' && x.name.replace(/\s+/g, '').toLowerCase() === m[1].toLowerCase());
  if (!s) return false;
  const r = running.get(s.id); if (r) tell(r, 'call', m[2]); else start(s);
  return true;
}
