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
// World scripts and plugins. The server owner uploads them to a world in the admin panel; they run here, on each player's device.
// They are someone else's code, so they never run in the game's own page: each one is a background worker inside a hidden
// sandboxed frame with no origin and no network. It cannot read this device's storage (where the player keys live), touch the
// page or call out. All it can do is send the few small messages handled in onMessage below.
import { h, toast } from './ui.js';

const PRELUDE = `'use strict';
const __on = {}, __cmd = {};
const __up = m => postMessage(m);
const bh = Object.freeze({
  on(event, fn) { (__on[event] = __on[event] || []).push(fn); },
  command(name, fn) { name = String(name).replace(/^\\//, '').toLowerCase(); __cmd[name] = fn; __up({ op: 'command', name }); },
  toast(text) { __up({ op: 'toast', text: String(text) }); },
  panel(title, text) { __up({ op: 'panel', title: String(title), text: String(text) }); },
});
onmessage = e => {
  const m = e.data;
  const run = (fn, arg) => { try { fn(arg); } catch (err) { console.error(err); } };
  if (m.op === 'run') { if (__cmd[m.name]) run(__cmd[m.name], m.args); }
  else (__on[m.event] || []).forEach(fn => run(fn, m.data));
};
`;
// runs inside the sandboxed frame: starts one worker per plugin and passes messages both ways
const HOST = `const W = new Map();
addEventListener('message', e => {
  if (e.source !== parent) return;
  const m = e.data;
  if (m.op === 'load') for (const p of m.plugins) {
    try {
      const w = new Worker(URL.createObjectURL(new Blob([p.source], { type: 'text/javascript' })));
      w.onmessage = x => parent.postMessage({ pid: p.id, m: x.data }, '*');
      w.onerror = x => parent.postMessage({ pid: p.id, m: { op: 'error', text: x.message } }, '*');
      W.set(p.id, w);
    } catch (err) { parent.postMessage({ pid: p.id, m: { op: 'error', text: String(err) } }, '*'); }
  } else if (m.op === 'run') { const w = W.get(m.pid); if (w) w.postMessage(m); }
  else W.forEach(w => w.postMessage(m));
});
parent.postMessage({ ready: true }, '*');`;

let frame = null, ready = false, queue = [], gen = 0, panel = null;
const names = new Map(), commands = new Map(), used = new Map();
const clip = (t, n) => String(t == null ? '' : t).slice(0, n);
const post = m => { if (!frame) return; if (!ready) { if (queue.length < 100) queue.push(m); return; } frame.contentWindow.postMessage(m, '*'); };

function closePanel() { if (panel) { panel.remove(); panel = null; } }
function allowed(pid) {   // at most 6 messages on screen per plugin every 10 seconds
  const now = Date.now(), l = (used.get(pid) || []).filter(t => now - t < 10000); if (l.length >= 6) return false; l.push(now); used.set(pid, l); return true;
}
function onMessage(e) {
  if (!frame || e.source !== frame.contentWindow || !e.data) return;
  if (e.data.ready) { ready = true; const q = queue; queue = []; q.forEach(post); return; }
  const { pid, m } = e.data, name = names.get(pid); if (!name || !m) return;
  if (m.op === 'command') { const c = clip(m.name, 20); if (/^[a-z0-9_-]+$/.test(c) && !commands.has(c) && commands.size < 100) commands.set(c, pid); return; }
  if (m.op === 'error') { console.warn('[plugin ' + name + ']', m.text); return; }
  if (!allowed(pid)) return;
  if (m.op === 'toast') toast('[' + name + '] ' + clip(m.text, 200), 3500);   // always labelled, so it cannot pose as the game or a player
  if (m.op === 'panel') {
    closePanel();
    panel = h('div', { class: 'plug-panel', role: 'dialog' }, h('b', {}, clip(m.title, 60)), h('small', {}, 'From the world plugin ' + name), h('p', {}, clip(m.text, 1500)),
      h('button', { class: 'bh-btn bh-small', type: 'button', onClick: closePanel }, h('span', {}, 'Close')));
    document.body.appendChild(panel);
  }
}

/** Fetches this world's plugins and starts them. info = { player, world, role }. */
export async function startPlugins(base, room, info) {
  stopPlugins(); const mine = gen;
  let list; try { list = (await (await fetch(base + '/api/plugins?room=' + encodeURIComponent(room), { cache: 'no-store' })).json()).plugins; } catch (e) { return; }   // older servers have none
  if (mine !== gen || !Array.isArray(list) || !list.length) return;
  for (const p of list) names.set(p.id, clip(p.name, 40));
  addEventListener('message', onMessage);
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');   // never add allow-same-origin: that would hand plugins the player's keys
  frame.style.display = 'none';
  frame.srcdoc = '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; worker-src blob:"><script>' + HOST + '<\/script>';
  document.body.appendChild(frame);
  post({ op: 'load', plugins: list.map(p => ({ id: p.id, source: PRELUDE + '\n' + p.code })) });
  emitPlugin('join', info);
  toast('World plugins on: ' + [...names.values()].join(', '), 4000);
}
export function stopPlugins() {
  gen++; removeEventListener('message', onMessage); closePanel();
  if (frame) frame.remove();
  frame = null; ready = false; queue = []; names.clear(); commands.clear(); used.clear();
}
export const emitPlugin = (event, data) => post({ op: 'event', event, data });
/** A chat line starting with / that a plugin registered is handled here and not sent to the chat. */
export function pluginCommand(text) {
  const m = /^\/([A-Za-z0-9_-]+)\s*([\s\S]*)$/.exec(text), pid = m && commands.get(m[1].toLowerCase());
  if (!pid) return false;
  post({ op: 'run', pid, name: m[1].toLowerCase(), args: m[2] }); return true;
}
