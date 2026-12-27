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
import { setCar, setRide, moveCar, clearRides } from './rides.js';

// runs inside the frame; the script gets `bh`
const HOST = `const on = {}, up = m => parent.postMessage(m, '*'), act = op => (...a) => up({ op, a });
addEventListener('error', e => up({ op: 'error', a: [String(e.message)] }));
addEventListener('unhandledrejection', e => up({ op: 'error', a: [String(e.reason)] }));
window.bh = { on(e, f) { (on[e] = on[e] || []).push(f); } };
for (const n of ['key', 'lock', 'walk', 'teleport', 'zoom', 'say', 'toast', 'css', 'frame', 'state', 'call', 'stop', 'send', 'car', 'ride']) bh[n] = act(n);
addEventListener('message', e => { if (e.source !== parent) return; const m = e.data;
  if (m.op === 'load') { const s = document.createElement('script'); s.textContent = '(async () => {' + m.code + '\\n})().catch(e => window.dispatchEvent(new ErrorEvent("error", { message: String(e) })));'; document.body.appendChild(s); }
  else (on[m.event] || []).forEach(f => { try { f(m.data); } catch (x) { console.error(x); } }); });
up({ op: 'ready' });`;

const running = new Map();   // script id -> { script, frame, css, keys }
let net = () => {}, bar = null, list = [], report = () => {}, timers = [];
const last = new Map();   // script id -> when it was last called
const errorsLeft = new Map();
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
const tell = (r, event, data) => r.frame.contentWindow && r.frame.contentWindow.postMessage({ event, data }, '*');

function handle(r, m) {
  const a = Array.isArray(m.a) ? m.a : [], P = S.player;
  if (m.op === 'ready') { r.frame.contentWindow.postMessage({ op: 'load', code: r.script.code }, '*'); r.ready = true; r.queue.forEach(q => tell(r, 'call', q)); r.queue = []; }
  else if (m.op === 'call') { const n = String(a[0]).toLowerCase(), s = list.find(x => x !== r.script && x.name.toLowerCase() === n); if (s) call(s, 'script', String(a[1] || '').slice(0, 200)); }
  else if (m.op === 'stop') { report(r.script.id, 'stop'); stop(r.script.id); }
  else if (m.op === 'error') { const left = errorsLeft.get(r.script.id) ?? 3; if (left) { errorsLeft.set(r.script.id, left - 1); report(r.script.id, 'error', String(a[0])); } }
  else if (m.op === 'send') net(a[0], a[1]);
  else if (m.op === 'key') { const k = String(a[0]).toLowerCase().slice(0, 20); S.keys[k] = !!a[1]; r.keys.add(k); }
  else if (m.op === 'lock') { r.lock = !!a[0]; S.inputLock = [...running.values()].some(x => x.lock); }
  else if (m.op === 'walk') walkTo(Number(a[0]) || 0, Number(a[1]) || 0);
  else if (m.op === 'teleport') { P.x = Number(a[0]) || 0; P.y = Number(a[1]) || 0; S.path = null; moveCar(P.x, P.y); }
  else if (m.op === 'car') setCar(a[0], a[1], a[2]);
  else if (m.op === 'ride') setRide(String(a[0]), a[1], a[2]);
  else if (m.op === 'zoom') S.camera.zoom = num(a[0], 0.35, 2.2);
  else if (m.op === 'say') say(a[0]);
  else if (m.op === 'toast') toast('[' + r.script.name + '] ' + String(a[0]).slice(0, 200), 3500);
  else if (m.op === 'css') { if (!r.css) r.css = document.head.appendChild(document.createElement('style')); r.css.textContent = String(a[0] || '').replace(/\\|@import|url\s*\(|image-set\s*\(/gi, ''); }
  else if (m.op === 'frame') {   // bh.frame({ x, y, w, h }) in percent of the screen; bh.frame() hides it
    const b = a[0]; Object.assign(r.frame.style, b ? { display: 'block', left: num(b.x, 0, 100) + '%', top: num(b.y, 0, 100) + '%', width: num(b.w, 0, 100) + '%', height: num(b.h, 0, 100) + '%' } : { display: 'none' });
  } else if (m.op === 'state') tell(r, 'state', { x: P.x, y: P.y, id: S.myId, name: P.name, zoom: S.camera.zoom, players: S.remote.map(o => ({ id: o.id, name: o.name, x: o.x, y: o.y })) });
}
function onMessage(e) { for (const r of running.values()) if (r.frame.contentWindow === e.source && e.data) return handle(r, e.data); }
function start(script) {
  if (running.has(script.id)) return;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-pointer-lock');   // never add allow-same-origin: that would hand scripts the player's keys
  frame.setAttribute('allow', 'autoplay');
  frame.style.cssText = 'display:none;position:fixed;border:0;z-index:2147483000;background:transparent;color-scheme:normal';
  frame.srcdoc = '<!doctype html><body style="margin:0"><script>' + HOST + '<\/script>';
  running.set(script.id, { script, frame, keys: new Set(), ready: false, queue: [] });
  document.body.appendChild(frame);
}
function stop(id) {
  const r = running.get(id); if (!r) return;
  r.frame.remove(); if (r.css) r.css.remove(); r.keys.forEach(k => { S.keys[k] = false; });
  running.delete(id); if (!running.size) clearRides(); S.inputLock = [...running.values()].some(x => x.lock);
}
const forward = e => running.forEach(r => tell(r, e.type, { key: e.key, x: e.clientX, y: e.clientY }));
const EVENTS = ['keydown', 'keyup', 'pointerdown', 'pointerup'];

/** Runs an on call script (or sends it another call), keeping to its cooldown, and notes it in the history. */
function call(s, how, args = '') {
  const now = Date.now();
  if (now - (last.get(s.id) || 0) < Math.max(1, s.opts?.cooldown || 0) * 1000) return;
  last.set(s.id, now);
  if (!running.has(s.id)) start(s);
  const r = running.get(s.id);
  if (r.ready) tell(r, 'call', args); else r.queue.push(args);
  report(s.id, how, args);
}
const toggle = s => { if (running.has(s.id)) { stop(s.id); report(s.id, 'stop'); } else if (s.kind === 'call') call(s, 'button'); else { start(s); report(s.id, 'start', 'by player'); } };
/** Game events: active scripts hear them, and on call scripts set to one are called. */
export function powerEvent(event, data) {
  running.forEach(r => tell(r, event, data));
  list.filter(s => s.kind === 'call' && s.opts?.auto === event).forEach(s => call(s, event));
}
/** scripts = the call and active scripts the player allowed; leaveWorld removes them all. */
export function startPowers(scripts, leaveWorld, onReport, onSend) {
  stopPowers(); list = scripts; if (!list.length) return;
  report = (id, how, note = '') => onReport(id, how, note); net = onSend;
  addEventListener('message', onMessage); EVENTS.forEach(n => addEventListener(n, forward, true));
  // always on top of every script frame, so the player can get out
  bar = h('div', { style: { position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 4px)', left: '50%', transform: 'translateX(-50%)', zIndex: 2147483647, display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'center' } },
    list.filter(s => s.opts?.manual).map(s => h('button', { class: 'bh-btn bh-small', type: 'button', onClick: () => toggle(s) }, h('span', {}, s.name))),
    h('button', { class: 'bh-btn bh-small', type: 'button', onClick: leaveWorld }, h('span', {}, 'Leave scripts')));
  document.body.appendChild(bar);
  list.filter(s => s.kind === 'active').forEach(s => { start(s); report(s.id, 'start'); });
  list.filter(s => s.kind === 'call').forEach(s => {
    if (s.opts?.auto === 'join') call(s, 'join');
    if (s.opts?.auto === 'timer') timers.push(setInterval(() => call(s, 'timer'), s.opts.every * 1000));
  });
}
export function stopPowers() {
  timers.forEach(clearInterval); timers = []; last.clear(); errorsLeft.clear(); report = () => {};
  [...running.keys()].forEach(stop); removeEventListener('message', onMessage); EVENTS.forEach(n => removeEventListener(n, forward, true));
  if (bar) bar.remove(); bar = null; list = []; S.inputLock = false;
}
/** /name in chat calls the on call script with that name (spaces left out), if players may call it. */
export function powerCommand(text) {
  const m = /^\/(\S+)\s*([\s\S]*)$/.exec(text), s = m && list.find(x => x.kind === 'call' && x.opts?.manual && x.name.replace(/\s+/g, '').toLowerCase() === m[1].toLowerCase());
  if (!s) return false;
  call(s, 'command', m[2].slice(0, 200));
  return true;
}
