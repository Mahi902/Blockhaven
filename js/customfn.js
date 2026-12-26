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
// Scripts of custom furniture. They come from a server, so like plugins they never run in the game's page: each use starts a
// worker inside a sandboxed frame with no origin and no network. It can only ask for the few things listed in ALLOWED.
import { toast } from './ui.js';

const PRELUDE = `'use strict';
let __fns = [];
const __up = m => postMessage(m), __call = fn => (...a) => __up({ op: 'call', fn, a });
const api = { state: {}, save() { __up({ op: 'state', s: api.state }); }, after(ms, fn) { setTimeout(() => { fn(); api.save(); }, Math.max(100, ms | 0)); },
  menu(title, choices) { __fns = choices.map(c => c[1]); __up({ op: 'menu', title: String(title), labels: choices.map(c => String(c[0])) }); } };
for (const n of ['sit', 'lie', 'run', 'spin', 'sway', 'swim', 'stand', 'glow', 'badge', 'note', 'sound', 'toast']) api[n] = __call(n);
const __fail = e => __up({ op: 'error', text: String(e && e.message || e) });
onmessage = e => { const m = e.data;
  if (m.op === 'run') { api.state = m.s; Object.assign(api, m.info); __main().then(() => api.save(), __fail); }
  else if (__fns[m.i]) Promise.resolve().then(() => __fns[m.i]()).then(() => api.save(), __fail); };
`;
const HOST = `const W = new Map();
addEventListener('message', e => {
  if (e.source !== parent) return;
  const m = e.data;
  if (m.op === 'start') {
    if (W.has(m.key)) W.get(m.key).terminate();
    const w = new Worker(URL.createObjectURL(new Blob([m.source], { type: 'text/javascript' })));
    W.set(m.key, w);
    w.onmessage = x => parent.postMessage({ key: m.key, m: x.data }, '*');
    w.onerror = x => parent.postMessage({ key: m.key, m: { op: 'error', text: x.message } }, '*');
    w.postMessage({ op: 'run', s: m.s, info: m.info });
  } else if (m.op === 'pick') { const w = W.get(m.key); if (w) w.postMessage(m); }
  else if (m.op === 'stop') { const w = W.get(m.key); if (w) w.terminate(); W.delete(m.key); }
});
parent.postMessage({ ready: true }, '*');`;
const ALLOWED = ['sit', 'lie', 'run', 'spin', 'sway', 'swim', 'stand', 'glow', 'badge', 'note', 'sound', 'toast'];
let frame = null, ready = null;
const live = new Map();

function start() {
  if (ready) return ready;
  ready = new Promise(done => addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.ready) { done(); return; }
    const rec = live.get(e.data.key), m = e.data.m; if (rec && m) handle(e.data.key, rec, m);
  }));
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');   // never add allow-same-origin: that would hand scripts the player's keys
  frame.style.display = 'none';
  frame.srcdoc = '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; worker-src blob:"><script>' + HOST + '<\/script>';
  document.body.appendChild(frame);
  return ready;
}

function handle(key, rec, m) {
  const { api, name } = rec, now = Date.now();
  if (now - rec.t > 1000) { rec.t = now; rec.n = 0; }
  if (++rec.n > 30 || !api.exists()) { frame.contentWindow.postMessage({ op: 'stop', key }, '*'); live.delete(key); return; }
  if (m.op === 'call' && ALLOWED.includes(m.fn)) {
    const a = Array.isArray(m.a) ? m.a : [];
    if (m.fn === 'toast') api.toast('[' + name + '] ' + String(a[0]).slice(0, 160));
    else if (m.fn === 'glow') api.glow(a[0] ? String(a[0]).slice(0, 20) : null, Math.min(8, Number(a[1]) || 3), Number(a[2]) || 0);
    else if (m.fn === 'badge') api.badge(a[0] ? String(a[0]).slice(0, 4) : null, { ms: Number(a[1]) || 0 });
    else if (m.fn === 'note') api.note(Math.max(24, Math.min(100, Number(a[0]) || 60)), Math.min(3, Number(a[1]) || 0.5));
    else if (m.fn === 'sound') api.sound(String(a[0]));
    else api[m.fn]();
  } else if (m.op === 'state' && m.s && typeof m.s === 'object') {
    for (const [k, v] of Object.entries(m.s).slice(0, 20)) {
      if (/^(_?glow|_?badge|__proto__|constructor|prototype)$/.test(k) || k.length > 40) continue;
      if (typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && v.length <= 200)) api.state[k] = v;
    }
    api.save();
  } else if (m.op === 'menu' && Array.isArray(m.labels)) {
    api.modal({ title: m.title.slice(0, 40), subtitle: name, body: api.ui.h('div', {}, m.labels.slice(0, 8).map((l, i) => api.ui.choice(String(l).slice(0, 40), '', () => { api.closeModal(); frame.contentWindow.postMessage({ op: 'pick', key, i }, '*'); }))) });
  } else if (m.op === 'error') { console.warn('[custom ' + name + ']', m.text); toast(name + ': script error'); }
}

export async function runScript(api, def) {
  await start();
  const key = String(api.item.id);
  live.set(key, { api, name: def.name, t: 0, n: 0 });
  const s = {}; for (const [k, v] of Object.entries(api.state)) if (typeof v !== 'object') s[k] = v;
  frame.contentWindow.postMessage({ op: 'start', key, s, info: { playerName: api.player.name, isNight: api.isNight }, source: PRELUDE + 'const __main = async () => {\n' + def.script + '\n};' }, '*');
}
