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
// Blockhaven - online (cloud) multiplayer: the client for the Cloudflare server in /server.
// One WebSocket per world. The server owns the world: every change goes up as a small diff, is validated there (role, rate,
// collisions, bounds, size) and is then sent to everybody else. A change the server refuses is undone on the sender's screen.
// Players are told apart by a key that never leaves the device in the clear (see keyFor), so bans and roles stick.
import { setStepMap } from './audio.js';
import { S } from './state.js';
import * as W from './world.js';
import * as Weather from './weather.js';
import { VERSION } from './config.js';
import { startPlugins, stopPlugins, emitPlugin, pluginCommand } from './plugins.js';
import { startPowers, stopPowers, powerCommand, powerEvent } from './powers.js';
import { openModal, closeModal } from './ui.js';
import { setOverrides, setCustom } from './catalog.js';
import { toast, h } from './ui.js';
import { sound } from './audio.js';
import { npcSnapshot, npcApply } from './npc.js';
import { perfTake } from './perf.js';

export const PROTO = 1;
const RANKS = { visitor: 0, builder: 1, mod: 2, admin: 3, owner: 4 };
export const rankOf = r => (r in RANKS ? RANKS[r] : 0);
export const ROLE_NAMES = { visitor: 'Visitor', builder: 'Builder', mod: 'Moderator', admin: 'World Admin', owner: 'World Owner' };

export const C = { host: '', room: '', invite: '', id: null, role: 'visitor', info: null, status: 'idle', entered: false, leader: false, leaderId: null, staff: null, fatal: null };
let H = null;                                   // hooks from js/multiplayer.js: { syncBar, exitToMenu, startGuest, beforeEnter, duo }
export const setHooks = hk => { H = hk; };
export const active = () => C.status !== 'idle';
export const canEdit = () => C.entered && rankOf(C.role) >= 1;

const enc = new TextEncoder();
const hex = u8 => [...u8].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));

// ---- identity -----------------------------------------------------------------------------------------------------------------
// One random master key lives on this device. For every server a different key is derived from it (HMAC with the server's address),
// and only that derived key is sent. A server therefore can never pretend to be you on another server.
const ID_KEY = 'blockhaven.id.v1';
let memKey = null;
function masterKey() {
  let k = null; try { k = localStorage.getItem(ID_KEY); } catch (e) { /* blocked */ }
  if (!k || !/^[0-9a-f]{64}$/.test(k)) k = memKey;
  if (!k || !/^[0-9a-f]{64}$/.test(k)) { k = hex(crypto.getRandomValues(new Uint8Array(32))); memKey = k; try { localStorage.setItem(ID_KEY, k); } catch (e) { /* keep in memory */ } }
  return k;
}
export async function keyFor(host) {
  const ck = await crypto.subtle.importKey('raw', unhex(masterKey()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', ck, enc.encode('blockhaven|' + String(host).toLowerCase()))));
}

// ---- addresses, links and the saved server list ----------------------------------------------------------------------------------
const HOST_RE = /^(localhost|127\.0\.0\.1|[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)(:\d{2,5})?$/;
const isLocal = host => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
export const httpBase = host => (isLocal(host) ? 'http://' : 'https://') + host;
const wsUrl = (host, room) => (isLocal(host) ? 'ws://' : 'wss://') + host + '/ws/' + room;
export const cleanHost = t => {
  let s = String(t || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '');
  return HOST_RE.test(s) ? s : null;
};
/** Accepts an invite link, "ROOM@host", or a bare Cloudflare worker address. Returns { room, host, invite } (room may be null for a bare address) or null. */
export function parseJoin(text) {
  let t = String(text || '').trim(); if (!t) return null;
  let invite = '';
  try { if (/^https?:\/\//i.test(t)) { const u = new URL(t); invite = u.searchParams.get('k') || ''; t = u.searchParams.get('join') || (u.hash && u.hash.slice(1)) || u.host; } } catch (e) { return null; }
  const m = t.match(/^([A-Za-z2-9]{8})@(.+?)(?:[?#~]([A-Za-z0-9]{6,16}))?$/);
  if (m) { const host = cleanHost(m[2]); if (!host) return null; return { room: m[1].toUpperCase(), host, invite: invite || m[3] || '' }; }
  const host = cleanHost(t); return host ? { room: null, host, invite: '' } : null;
}
export function inviteLink(host, room, invite) {
  const base = location.origin + location.pathname.replace(/[^/]*$/, '') + 'play.html?web&join=' + room + '@' + host;
  return invite ? base + '&k=' + invite : base;
}
const SAVED_KEY = 'blockhaven.servers.v1';
export function saved() { try { const a = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
export function saveServer(e) {
  const a = saved().filter(x => !(x.host === e.host && x.room === e.room));
  const old = saved().find(x => x.host === e.host && x.room === e.room);
  a.unshift({ ...old, ...e, t: Date.now() });
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(a.slice(0, 30))); } catch (er) { /* ignore */ }
}
export function forgetServer(host, room) { try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved().filter(x => !(x.host === host && x.room === room)))); } catch (e) { /* ignore */ } }
const LAST_HOST = 'blockhaven.host.v1';
export const lastHost = () => { try { return localStorage.getItem(LAST_HOST) || ''; } catch (e) { return ''; } };
export const rememberHost = host => { try { localStorage.setItem(LAST_HOST, host); } catch (e) { /* ignore */ } };

// ---- HTTP API --------------------------------------------------------------------------------------------------------------------
async function call(host, path, body) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(httpBase(host) + path, body ? { method: 'POST', body: JSON.stringify(body), signal: ac.signal } : { signal: ac.signal, cache: 'no-store' });
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('That address is not a Blockhaven server');
    if (j.error) { const e = new Error(j.msg || j.error); e.code = j.error; throw e; }
    return j;
  } catch (e) { if (e.name === 'AbortError') throw new Error('The server did not answer in time'); if (e instanceof TypeError) throw new Error('Could not reach that server (is the address right?)'); throw e; }
  finally { clearTimeout(t); }
}
export async function serverInfo(host) { const j = await call(host, '/api/info'); if (j.blockhaven !== 1) throw new Error('That address is not a Blockhaven server'); return j; }
export const listRooms = async host => (await call(host, '/api/rooms')).rooms || [];
/** Use a one-time recovery key: this device gets the owner or admin role of the world the key was made for. */
export async function recover(host, recoveryKey) { return call(host, '/api/recover', { key: await keyFor(host), recoveryKey, name: S.player.name }); }
export async function myRooms(host) { return (await call(host, '/api/mine', { key: await keyFor(host) })).rooms || []; }   // worlds this device made on that server, private ones included
export const roomInfo = (host, room) => call(host, '/api/room/' + room);
export async function createWorld(host, o) {
  return call(host, '/api/rooms', { key: await keyFor(host), name: o.name, desc: o.desc || '', public: !!o.public, max: o.max, defaultRole: o.defaultRole, ownerName: S.player.name, world: o.world || null, createKey: o.createKey || undefined });
}

// ---- public server discovery: servers announce themselves on a shared ntfy topic (see server/src/index.js); the browser then asks
// each announced server for its real, live list. Announcements are only a list of addresses, so a fake one can't show fake worlds.
const TOPIC = 'https://ntfy.sh/blockhaven-servers-v1';
export async function discover() {
  const hosts = new Map();
  try {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 7000);
    const txt = await (await fetch(TOPIC + '/json?poll=1&since=24h', { signal: ac.signal })).text(); clearTimeout(t);
    for (const line of txt.split('\n')) { try { const m = JSON.parse(line), o = JSON.parse(m.message); if (o && o.k === 'bhs') { const host = cleanHost(o.h); if (host && !isLocal(host) && /\.workers\.dev$|\./.test(host)) hosts.set(host, { n: o.n || host, t: m.time * 1000 }); } } catch (e) { /* not ours */ } }
  } catch (e) { /* offline: the saved list still works */ }
  const out = [];
  await Promise.all([...hosts.keys()].slice(0, 40).map(async host => {
    try { const [info, rooms] = await Promise.all([serverInfo(host), listRooms(host)]); for (const r of rooms) out.push({ ...r, host, server: info.name, cv: info.cv }); } catch (e) { /* dead server */ }
  }));
  return out.sort((a, b) => b.players - a.players || a.name.localeCompare(b.name));
}

// ---- the connection --------------------------------------------------------------------------------------------------------------
let ws = null, joinCb = null, hbT = 0, rcT = 0, connT = 0, tries = 0, lastRx = 0, applying = false, flushT = 0, lastFlush = 0, posT = 0, seqN = 0, banner = null;
let inflight = [], blocks = [], askedIds = false;
const rmap = new Map();            // player id -> remote entry (also those without a position yet)
const waiters = [];                // pending admin calls
const send = o => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; };
export const sendRaw = send;

// Asks before joining a world that has scripts. Resolves to what was allowed, or null when the player says no.
async function consent(host, room) {
  let j; try { j = await (await fetch(httpBase(host) + '/api/plugins?room=' + encodeURIComponent(room), { cache: 'no-store' })).json(); } catch (e) { return { list: [], stamp: '' }; }
  const list = Array.isArray(j.plugins) ? j.plugins : [], allowed = { list, stamp: j.stamp || '' };
  if (!list.length) return allowed;
  const TYPE = { call: 'On call: internet, own UI, can control your game', active: 'Active: always running, internet, own UI, can control your game' };
  return new Promise(done => {
    let said = false; const answer = v => { if (said) return; said = true; closeModal(); done(v); };
    openModal({ title: 'Allow world scripts?', subtitle: 'Made by the server owner, not by Blockhaven. Allow only if you trust them.',
      body: h('div', {}, list.map(p => h('p', { class: 'bh-text' }, p.name + ' - ' + (TYPE[p.kind] || 'Game script: messages and chat commands')))),
      buttons: [{ label: 'Do not join', onClick: () => answer(null) }, { label: 'Allow and join', onClick: () => answer(allowed) }], onClose: () => answer(null) });
  });
}

export async function join({ host, room, invite }) {
  if (C.status !== 'idle') throw new Error('Already in a world');
  const ok = await consent(host, room);
  if (!ok) throw new Error('You did not allow the scripts, so you were not let in');
  C.scripts = ok;
  return new Promise((res, rej) => {
    if (C.status !== 'idle') { rej(new Error('Already in a world')); return; }
    if (!window.WebSocket || !crypto.subtle) { rej(new Error('This browser does not support online play')); return; }
    Object.assign(C, { host, room, invite: invite || '', id: null, role: 'visitor', info: null, status: 'connecting', entered: false, leader: false, leaderId: null, staff: null, fatal: null });
    joinCb = { res, rej }; tries = 0; inflight = []; blocks = []; rmap.clear();
    connect();
  });
}

async function connect() {
  C.status = C.entered ? 'reconnecting' : 'connecting'; showBanner();
  let key; try { key = await keyFor(C.host); } catch (e) { return failJoin('Could not set up your player key'); }
  if (C.status === 'idle') return;
  let sock; try { sock = new WebSocket(wsUrl(C.host, C.room)); } catch (e) { return closed({ code: 1006 }); }
  ws = sock; lastRx = Date.now();
  clearTimeout(connT); connT = setTimeout(() => { if (ws === sock && !C.id) { try { sock.close(); } catch (e) { /* ignore */ } } }, 14000);
  sock.onopen = () => send({ t: 'hello', proto: PROTO, key, name: S.player.name, look: S.player.look, invite: C.invite, v: VERSION, scripts: C.scripts.stamp });
  sock.onmessage = ev => { if (ws !== sock) return; lastRx = Date.now(); if (typeof ev.data !== 'string' || ev.data === 'pong') return; let m; try { m = JSON.parse(ev.data); } catch (e) { return; } try { onMsg(m); } catch (e) { console.error('[cloud]', m.t, e); } };
  sock.onclose = ev => { if (ws === sock) closed(ev); };
  sock.onerror = () => { /* onclose follows */ };
  clearInterval(hbT);
  hbT = setInterval(() => { if (!ws) return; if (Date.now() - lastRx > 25000) { try { ws.close(); } catch (e) { /* ignore */ } return; } if (ws.readyState === 1) ws.send('ping'); }, 8000);
}

function closed(ev) {
  clearTimeout(connT); ws = null; C.id = null;
  if (C.status === 'idle') return;
  if (C.fatal) return endSession(C.fatal);
  if (!C.entered) return failJoin(ev && ev.code === 1006 ? 'Could not connect to the server' : 'The server closed the connection');
  // lost connection while playing: keep the world on screen and try again with growing pauses; nothing the player built is lost (see resync)
  C.status = 'reconnecting'; showBanner();
  const wait = [700, 1500, 3000, 6000, 10000, 15000][Math.min(tries, 5)]; tries++;
  if (tries > 14) return endSession('Could not get back into the world');
  clearTimeout(rcT); rcT = setTimeout(() => { if (C.status === 'reconnecting') connect(); }, wait);
}
function failJoin(msg) {
  const j = joinCb; joinCb = null; cleanup();
  if (j) j.rej(new Error(msg));
}
function endSession(msg) {
  const was = C.entered; cleanup();
  if (msg) toast(msg, 4500);
  if (was && H) H.exitToMenu();
}

export function leave(silent) {
  if (C.status === 'idle') return;
  C.fatal = null; try { send({ t: 'bye' }); } catch (e) { /* ignore */ }
  const was = C.entered, sock = ws; ws = null;
  setTimeout(() => { try { sock && sock.close(1000); } catch (e) { /* ignore */ } }, 120);
  cleanup();
  if (was && H && !silent) H.exitToMenu();
}
function cleanup() {
  setCustom({}); setOverrides('', '', {});   // back to the default furniture art outside this server
  stopBgm();
  stopPlugins(); stopPowers();
  clearInterval(hbT); clearInterval(posT); clearTimeout(rcT); clearTimeout(connT); clearTimeout(flushT);
  const i = W.listeners.indexOf(onWorldChange); if (i >= 0) W.listeners.splice(i, 1);
  W.hooks.nid = null; ws = null;
  C.status = 'idle'; C.entered = false; C.id = null; C.leader = false; inflight = []; blocks = []; rmap.clear(); waiters.length = 0;
  S.remote = []; S.onSay = null; S.npcGuest = false; S.myId = null; S.onCloudTick = null;
  hideBanner(); if (H && H.afterLeave) H.afterLeave();
}
addEventListener('pagehide', () => { if (C.status !== 'idle') { try { send({ t: 'bye' }); } catch (e) { /* ignore */ } } });
addEventListener('online', () => { if (C.status === 'reconnecting') { clearTimeout(rcT); tries = Math.min(tries, 2); connect(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && C.status === 'entered' && ws && ws.readyState !== 1) { clearTimeout(rcT); connect(); } });

// "Reconnecting..." strip with a way out
function showBanner() {
  if (!C.entered) return;
  if (!banner) {
    banner = h('div', { id: 'cloudBanner', class: 'cloud-banner' }, h('span', { class: 'cb-dot' }), h('span', { class: 'cb-t' }, 'Reconnecting...'),
      h('button', { class: 'bh-btn bh-red bh-small', type: 'button', onClick: () => leave() }, h('span', {}, 'Leave')));
    document.body.appendChild(banner);
  }
  banner.querySelector('.cb-t').textContent = tries > 1 ? `Reconnecting... (try ${tries})` : 'Reconnecting...';
}
function hideBanner() { if (banner) { banner.remove(); banner = null; } }

// ---- messages from the server ----------------------------------------------------------------------------------------------------
const roleTag = r => (rankOf(r) >= 2 ? `[${ROLE_NAMES[r]}] ` : '');
let lastDeny = 0;
function onMsg(m) {
  switch (m.t) {
    case 'welcome': return onWelcome(m);
    case 'err': C.fatal = m.msg || 'Could not join'; if (!C.entered) { const j = joinCb; joinCb = null; const msg = C.fatal; const code = m.code; cleanup(); if (j) { const e = new Error(msg); e.code = code; j.rej(e); } } return;
    case 'kick': C.fatal = m.why || 'You were removed from this world'; if (m.noretry) C.fatal = m.why; return;
    case 'ban': C.fatal = 'You were banned' + (m.why ? ': ' + m.why : '.'); return;
    case 'closed': C.fatal = m.why || 'This world is closed'; return;
    case 'smsg': return powerEvent('msg', { from: m.from, data: m.d });
    case 'join': { const r = addRemote(m.p); if (r) { toast(r.name + ' joined', 2200); sound('chat'); emitPlugin('playerjoin', { name: r.name }); powerEvent('playerjoin', { name: r.name }); } return refreshUi(); }
    case 'leave': { const r = rmap.get(m.id); if (r) { rmap.delete(m.id); S.remote = S.remote.filter(o => o.id !== m.id); toast(r.name + ' left', 2000); emitPlugin('playerleave', { name: r.name }); powerEvent('playerleave', { name: r.name }); } return refreshUi(); }
    case 'p': for (const u of m.l) updRemote(u); return;
    case 'prof': { const r = rmap.get(m.id); if (r) { r.name = m.name; if (m.look) r.look = m.look; } return refreshUi(); }
    case 'role': {
      if (m.id === C.id) { C.role = m.role; toast('Your role is now ' + (ROLE_NAMES[m.role] || m.role), 3500); if (H) H.syncBar(); } else { const r = rmap.get(m.id); if (r) r.role = m.role; }
      return refreshUi();
    }
    case 'mute': { if (m.id === C.id) return; const r = rmap.get(m.id); if (r) r.muted = !!m.on; return refreshUi(); }
    case 'settings': C.info = m.room; applyTex(); blockEmotes(); syncMusic(); return refreshUi();
    case 'chat': { const r = rmap.get(m.from); if (r) r.bubble = { text: m.text, ttl: 6 }; toast(roleTag(m.role) + m.name + ': ' + m.text, 3500); sound('chat'); powerEvent('chat', { name: m.name, text: m.text }); emitPlugin('chat', { name: m.name, text: m.text, role: m.role }); return; }
    case 'perfask': send({ t: 'perf', f: perfTake(), d: window.matchMedia && matchMedia('(pointer:coarse)').matches ? 'phone' : 'desktop' }); return;
    case 'sys': toast(m.text, m.big ? 5200 : 3200); return;
    case 'ops': return applyRemote(m.d);
    case 'ack': return onAck(m);
    case 'ids': return addBlock([m.a, m.b]);
    case 'night': S.night = !!m.v; document.dispatchEvent(new CustomEvent('bh-night')); if (H) H.syncBar(); return;
    case 'weather': Weather.set(m.v); if (H) H.syncBar(); return;
    case 'wind': if (!C.leader) Weather.applyWind(m.w); return;
    case 'npc': if (!C.leader) npcApply(m.d); return;
    case 'leader': C.leaderId = m.id; C.leader = m.id === C.id; S.npcGuest = !C.leader; return;
    case 'snap': S.player.x = m.x; S.player.y = m.y; S.path = null; S.player.seat = null; if (S.camera) { S.camera.x = m.x; S.camera.y = m.y; } return;
    case 'duo': if (H && H.duo) H.duo(m); return;
    case 'reset': return onReset(m);
    case 'staff': C.staff = m; return refreshUi();
    case 'admr': { const i = waiters.findIndex(w => w.a === m.a); if (i >= 0) waiters.splice(i, 1)[0].res(m); else if (!m.ok) toast(m.msg, 3000); return; }
  }
}
const refreshUi = () => document.dispatchEvent(new CustomEvent('bh-cloud'));

// ---- server background music (set by the server admin) ----
let bgm = null, bgmKey = '';
function stopBgm() { if (bgm) { try { bgm.pause(); bgm.removeAttribute('src'); bgm.load(); } catch (e) { /* ignore */ } } bgm = null; bgmKey = ''; }
function syncMusic() {
  const i = C.info; if (!i || !i.music || C.status === 'idle') { stopBgm(); return; }
  const key = C.host + '|' + C.room + '|' + i.music.v, vol = Math.min(0.4, Math.max(0.1, +i.mvol || 0.25));
  if (bgm && bgmKey === key) { bgm.volume = vol; return; }
  stopBgm(); bgmKey = key;
  try {
    bgm = new Audio(httpBase(C.host) + '/api/music/' + C.room + '?v=' + i.music.v); bgm.loop = true; bgm.volume = vol;
    bgm.play().catch(() => { const go = () => { document.removeEventListener('pointerdown', go); if (bgm) bgm.play().catch(() => {}); }; document.addEventListener('pointerdown', go); });
  } catch (e) { bgm = null; }
}
const applyTex = () => { setStepMap(C.info && C.info.fsnd); S.bfloors = new Set((C.info && C.info.bfloors) || []); setOverrides(httpBase(C.host), C.room, C.info && C.info.tex); setCustom(C.info && C.info.custom); };   // this server's custom furniture art
function onWelcome(m) {
  clearTimeout(connT); tries = 0;
  C.id = m.id; C.role = m.role; C.info = m.room; applyTex(); blockEmotes(); C.leaderId = m.leader; C.leader = m.leader === m.id; S.myId = m.id; syncMusic();
  if (m.ids) addBlock(m.ids);
  rmap.clear(); S.remote = []; for (const p of m.players) addRemote(p);
  S.night = !!m.night; if (m.weather) Weather.set(m.weather); if (m.wind) Weather.restoreWind(m.wind); if (m.npc && !C.leader) npcApply(m.npc);
  if (m.cv && cmpVer(m.cv, VERSION) < 0) toast('This server was built for an older Blockhaven (v' + m.cv + '). Newer furniture can not be placed until its owner updates it.', 6500);
  saveServer({ host: C.host, room: C.room, name: m.room.name, owner: m.role === 'owner' || undefined });
  if (!C.entered) return enter(m);
  // came back after a drop: take the server's world, then send again everything the server never confirmed
  const pending = inflight.map(x => x.d), local = computeDiff(); if (local) pending.push(local);
  inflight = [];
  applying = true; try { W.applySnapshot(m.world); } finally { applying = false; }
  W.clearHistory(); mirrorReset(); S.npcGuest = !C.leader;
  C.status = 'entered'; hideBanner(); toast('Back online', 1800);
  for (const d of pending) for (const part of splitDiff(d)) sendOps(part);
  if (H) H.syncBar(); refreshUi();
}
async function enter(m) {
  C.entered = true; C.status = 'entering';
  try {
    W.hooks.nid = nextId;
    if (H.beforeEnter) H.beforeEnter();
    await H.startGuest(m.world);
  } catch (e) { const j = joinCb; joinCb = null; cleanup(); if (j) j.rej(e); return; }
  if (C.status === 'idle') return;
  C.status = 'entered'; S.npcGuest = !C.leader;
  mirrorReset(); W.listeners.push(onWorldChange);
  S.onSay = text => { if (powerCommand(text) || pluginCommand(text)) return false; send({ t: 'chat', text }); };
  startPlugins(C.scripts.list.filter(p => p.kind === 'script' || p.kind === 'plugin'), { player: S.player.name, world: (C.info && C.info.name) || '', role: C.role });
  S.onCloudTick = tickRemote;
  startLoops(); rememberHost(C.host);
  if (C.info && C.info.spawn) { const T = 48, sp = C.info.spawn, P = S.player; P.x = (sp.x + 0.5) * T; P.y = (sp.y + 0.5) * T; S.path = null; if (S.camera) { S.camera.x = P.x; S.camera.y = P.y; } }
  startPowers(C.scripts.list.filter(p => p.kind === 'call' || p.kind === 'active'), () => leave(), (id, how, note) => send({ t: 'scall', id, how, note }), (d, to) => send({ t: 'smsg', d, to }));
  if (H.syncBar) H.syncBar();
  const j = joinCb; joinCb = null; if (j) j.res(C.info);
  refreshUi();
}
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

// ---- ids the server granted us: no two players ever pick the same id ----------------------------------------------------------------
function addBlock(r) { blocks.push({ cur: r[0], end: r[1] }); askedIds = false; }
function nextId() {
  while (blocks.length) {
    const b = blocks[0];
    if (b.cur < b.end) { const id = b.cur++; if (b.end - b.cur < 800 && blocks.length < 2 && !askedIds) { askedIds = true; send({ t: 'ids' }); } return id; }
    if (blocks.length > 1) blocks.shift(); else break;
  }
  if (!askedIds) { askedIds = true; send({ t: 'ids' }); }
  return 1e12 + Math.floor(Math.random() * 1e9);     // out of ids (only while offline for very long): the server will refuse these and put things right
}

// ---- other players -----------------------------------------------------------------------------------------------------------------
function addRemote(p) {
  if (!p || p.id === C.id) return null;
  const old = rmap.get(p.id); if (old) { Object.assign(old, { name: p.name, role: p.role }); if (p.look) old.look = p.look; return null; }
  const r = { id: p.id, name: p.name, look: p.look || undefined, role: p.role, muted: !!p.muted, x: p.x || 0, y: p.y || 0, tx: p.x || 0, ty: p.y || 0, dir: p.dir || 'down', mv: !!p.mv, seat: p.seat || null, lock: p.lock || null, emote: p.emote || null, walk: 0, bubble: null, placed: !p.np };
  rmap.set(r.id, r); if (r.placed) S.remote.push(r); return r;
}
function updRemote(u) {
  if (u.id === C.id) return;
  const r = rmap.get(u.id); if (!r) return;
  r.tx = u.x; r.ty = u.y; r.dir = u.dir; r.mv = u.mv; r.seat = u.seat; r.lock = u.lock; r.emote = u.emote; r.muted = u.muted;
  if (!r.placed) { r.placed = true; r.x = u.x; r.y = u.y; S.remote.push(r); }
}
function tickRemote(dt) {
  const k = 1 - Math.exp(-dt * 15);
  for (const r of S.remote) {
    const dx = r.tx - r.x, dy = r.ty - r.y;
    if (Math.abs(dx) + Math.abs(dy) > 260) { r.x = r.tx; r.y = r.ty; } else { r.x += dx * k; r.y += dy * k; }
  }
}
export const players = () => [{ id: C.id, name: S.player.name, role: C.role, me: true, muted: false }, ...rmap.values()];
export const remoteById = id => rmap.get(id) || null;

// ---- sending our own state -----------------------------------------------------------------------------------------------------------
const seatOf = P => { if (!P.seat) return null; try { return JSON.parse(JSON.stringify(P.seat)); } catch (e) { return null; } };
const emoteOut = e => (e ? { id: e.id, n: e.n, ...(e.with ? { with: e.with, role: e.role, side: e.side } : {}) } : null);
function startLoops() {
  clearInterval(posT);
  let lastSig = '', idle = 0, tick = 0, prof = '';
  posT = setInterval(() => {
    if (!ws || ws.readyState !== 1 || !C.id) return;
    const P = S.player, mine = { x: Math.round(P.x * 10) / 10, y: Math.round(P.y * 10) / 10, dir: P.dir, mv: !!P.moving, seat: seatOf(P), lock: P.lock ? { anim: P.lock.anim } : null, emote: emoteOut(P.emote) };
    const sig = JSON.stringify(mine);
    if (sig !== lastSig || ++idle >= 30) { lastSig = sig; idle = 0; send({ t: 'pos', ...mine }); }
    const ps = P.name + '|' + JSON.stringify(P.look); if (ps !== prof && tick % 5 === 0) { prof = ps; send({ t: 'prof', name: P.name, look: P.look }); }
    if (C.leader && ++tick % 3 === 0) { const d = npcSnapshot(); if (Object.keys(d).length) send({ t: 'npc', d }); } else tick++;
  }, 100);
}
export const sendWind = w => { if (C.leader) send({ t: 'wind', w }); };
export const windAuth = () => C.leader;
export const sendDuo = (to, msg) => send({ t: 'duo', to, ...msg });
export const envLocked = () => !!(C.info && C.info.envLock);
export const requestNight = v => send({ t: 'night', v: !!v });   // if the world locks time and weather, the server refuses and snaps it back
export const requestWeather = v => send({ t: 'weather', v });

// ---- world sync -------------------------------------------------------------------------------------------------------------------
// mir = what the server is known to have, as strings. A change is found by comparing the live world with it, so every edit path (build
// tools, undo, furniture functions) is synced without each of them having to know about the network.
const mir = { i: new Map(), e: new Map(), r: new Map(), f: {} };
const str = o => JSON.stringify(o, (k, v) => (k[0] === '_' ? undefined : v));
const KIND = { i: 'item', e: 'edge', r: 'room' };
function mirrorReset() {
  const w = W.world;
  mir.i = new Map(w.items.map(o => [o.id, str(o)])); mir.e = new Map(w.edges.map(o => [o.id, str(o)])); mir.r = new Map(w.rooms.map(o => [o.id, str(o)]));
  mir.f = { ...w.floors };
}
function computeDiff() {
  const w = W.world, d = { i: {}, e: {}, r: {}, f: {} }; let n = 0;
  const build = rankOf(C.role) >= 1, arrs = { i: w.items, e: w.edges, r: w.rooms };
  for (const k of ['i', 'e', 'r']) {
    const m = mir[k], seen = new Set();
    for (const o of arrs[k]) {
      const s = str(o); seen.add(o.id); const old = m.get(o.id);
      if (old === s) continue;
      if (old === undefined) { if (build) { d[k][o.id] = JSON.parse(s); m.set(o.id, s); n++; } continue; }
      const oo = JSON.parse(old), no = JSON.parse(s), patch = {};
      for (const f of Object.keys(no)) if (f !== 'id' && JSON.stringify(no[f]) !== JSON.stringify(oo[f])) patch[f] = no[f];
      if (!build) { for (const f of Object.keys(patch)) if (f !== 'state') delete patch[f]; }
      if (Object.keys(patch).length) { d[k][o.id] = patch; n++; if (build || (patch.state && Object.keys(patch).length === 1)) { if (build) m.set(o.id, s); else { oo.state = patch.state; m.set(o.id, JSON.stringify(oo)); } } }
      else if (build) m.set(o.id, s);
    }
    if (build) for (const id of [...m.keys()]) if (!seen.has(id)) { d[k][id] = null; m.delete(id); n++; }
  }
  if (build) {
    for (const [key, v] of Object.entries(w.floors)) if (mir.f[key] !== v) { d.f[key] = v; mir.f[key] = v; n++; }
    for (const key of Object.keys(mir.f)) if (!(key in w.floors)) { d.f[key] = null; delete mir.f[key]; n++; }
  }
  return n ? d : null;
}
function splitDiff(d) {
  const ents = [];
  for (const k of ['i', 'e', 'r', 'f']) for (const [id, v] of Object.entries(d[k] || {})) ents.push([k, id, v]);
  ents.sort((a, b) => (a[2] === null ? 0 : 1) - (b[2] === null ? 0 : 1));
  const out = []; let cur = { i: {}, e: {}, r: {}, f: {} }, n = 0;
  for (const [k, id, v] of ents) { cur[k][id] = v; if (++n >= 1200) { out.push(cur); cur = { i: {}, e: {}, r: {}, f: {} }; n = 0; } }
  if (n) out.push(cur);
  return out;
}
function sendOps(d) {
  const seq = ++seqN; inflight.push({ seq, d }); if (inflight.length > 400) inflight.shift();
  send({ t: 'ops', seq, d });
}
function onWorldChange() {
  if (applying || !C.entered) return;
  if (flushT) return;
  const wait = Math.max(120, 220 - (Date.now() - lastFlush));   // at most ~5 messages a second, however busy the world is
  flushT = setTimeout(() => { flushT = 0; lastFlush = Date.now(); const d = computeDiff(); if (d) for (const p of splitDiff(d)) sendOps(p); }, wait);
}
function onAck(m) {
  const i = inflight.findIndex(x => x.seq === m.seq); if (i >= 0) inflight.splice(i, 1);
  if (m.fix) { applyRemote(m.fix); if (Date.now() - lastDeny > 4000) { lastDeny = Date.now(); toast(rankOf(C.role) < 1 ? 'You can only look around here' : 'That change was not allowed', 2600); } }
}
function applyRemote(d) {
  if (!d) return;
  applying = true; try { W.applyDiff(d); } finally { applying = false; }
  for (const k of ['i', 'e', 'r']) if (d[k]) for (const sid of Object.keys(d[k])) { const id = +sid, o = W.byId(KIND[k], id); if (o) mir[k].set(id, str(o)); else mir[k].delete(id); }
  if (d.f) for (const [key, v] of Object.entries(d.f)) { if (v) mir.f[key] = v; else delete mir.f[key]; }
  W.clearHistory();
  const sel = S.selected; if (sel) { const k = sel.kind === 'item' ? 'i' : sel.kind === 'edge' ? 'e' : 'r'; if (!W.byId(sel.kind, sel.id) && d[k] && sel.id in d[k]) S.selected = null; }
}
function onReset(m) {
  applying = true; try { W.applySnapshot(m.world); } finally { applying = false; }
  W.clearHistory(); mirrorReset(); inflight = []; blocks = []; if (m.ids) addBlock(m.ids); S.selected = null;
  if (m.shift) { const T = 48, w = W.world, P = S.player; P.x = Math.min(w.w * T, Math.max(0, P.x + m.shift.dx * T)); P.y = Math.min(w.h * T, Math.max(0, P.y + m.shift.dy * T)); S.path = null; if (S.camera) { S.camera.x = P.x; S.camera.y = P.y; } }
  toast('The world was reset' + (m.by ? ' by ' + m.by : ''), 4000); refreshUi();
}

// ---- moderation calls (the server checks every one of them again) -----------------------------------------------------------------------
export function adm(a, params = {}) {
  return new Promise(res => {
    if (!send({ t: 'adm', a, ...params })) { res({ ok: false, msg: 'Not connected' }); return; }
    const w = { a, res }; waiters.push(w);
    setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); res({ ok: false, msg: 'The server did not answer' }); } }, 8000);
  });
}
export const worldSnapshot = () => W.getSnapshot();
export const myRank = () => rankOf(C.role);

/** Emotes the world's admins turned off. The server refuses them too; this just stops them on screen straight away. */
function blockEmotes() {
  S.blockedEmotes = new Set(C.info && Array.isArray(C.info.bemotes) ? C.info.bemotes : []);
  const e = S.player && S.player.emote; if (e && S.blockedEmotes.has(e.id)) S.player.emote = null;
}
