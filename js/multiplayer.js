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
// Blockhaven - multiplayer. Two kinds, one set of entry points:
//  - LAN: peer to peer over WebRTC; devices swap connection codes (QR / text) or find each other on the same Wi-Fi.
//  - Online: a world on a Cloudflare server (js/cloud.js for the connection, js/online.js for the screens).
// Everything else in the game asks this module (active, canEdit, requestNight...) and never needs to know which kind it is.
import { S } from './state.js';
import * as W from './world.js';
import { h, button, choice, openModal, closeModal, toast } from './ui.js';
import { sound } from './audio.js';
import * as Weather from './weather.js';
import { VERSION } from './config.js';
import { npcSnapshot, npcApply } from './npc.js';
import * as Cloud from './cloud.js';

export const MP = { role: null, started: false, myRole: 'editor', myId: null, peers: new Map(), defaultRole: 'viewer', lobby: null };
let hooks = null, seq = 1, applying = false, lastSent = '', worldTimer = 0, posTimer = 0;
export const active = () => !!MP.role || Cloud.active();
export const isOnline = () => Cloud.active();
export const isGuest = () => MP.role === 'guest' || Cloud.active();   // an online world is somebody else's world too: no host controls, no cover photo
export const isHost = () => MP.role === 'host';
export const canEdit = () => (Cloud.active() ? Cloud.canEdit() : MP.role !== 'guest' || MP.myRole === 'editor');
// Day / night: only editors (and the host) may change it. Requests within 300 ms of each other are settled by picking one at random.
let nightReqs = [], nightTimer = 0;
export function requestNight(v) {
  if (Cloud.active()) { Cloud.requestNight(v); return; }
  if (isGuest()) { send(MP.dc, { t: 'nightReq', v }); return; }
  queueNight({ v });
}
function queueNight(r) {
  nightReqs.push(r);
  if (nightTimer) return;
  nightTimer = setTimeout(() => {
    const pick = nightReqs[Math.floor(Math.random() * nightReqs.length)]; nightReqs = []; nightTimer = 0;
    S.night = !!pick.v; toAll({ t: 'night', v: S.night }); hooks.syncBar();
  }, 300);
}
// Weather: same rules as day / night (editors and the host); the host decides and tells everyone.
export function requestWeather(v) {
  if (Cloud.active()) { Cloud.requestWeather(v); return; }
  if (isGuest()) { send(MP.dc, { t: 'weatherReq', v }); return; }
  Weather.set(v); toAll({ t: 'weather', v: S.weather }); hooks.syncBar();
}
export function init(h_) {
  hooks = h_;
  Weather.hooks.auth = () => (Cloud.active() ? Cloud.windAuth() : !isGuest());
  Weather.hooks.send = w => { if (Cloud.active()) Cloud.sendWind(w); else toAll({ t: 'wind', w }); };
  Cloud.setHooks({
    syncBar: () => hooks.syncBar(), exitToMenu: () => hooks.exitToMenu(), startGuest: snap => hooks.startGuest(snap),
    beforeEnter: () => { if (MP.role) stop(true); closeModal(); },   // an online world replaces any LAN session
    duo: m => { if (duoHandler) duoHandler(m); },
    afterLeave: () => hooks.syncBar(),
  });
}

// ---- codes ------------------------------------------------------------------
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function pipe(u8, S_) { const r = new Response(new Blob([u8]).stream().pipeThrough(S_)); return new Uint8Array(await r.arrayBuffer()); }
async function pack(desc) {
  const raw = new TextEncoder().encode(JSON.stringify({ t: desc.type, s: desc.sdp }));
  try { return 'Z' + b64(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { return 'R' + b64(raw); }
}
async function unpack(code) {
  code = String(code || '').trim(); const k = code[0], u = unb64(code.slice(1));
  const raw = k === 'Z' ? await pipe(u, new DecompressionStream('deflate-raw')) : u;
  const o = JSON.parse(new TextDecoder().decode(raw)); return { type: o.t, sdp: o.s };
}
const gathered = pc => new Promise(res => {
  if (pc.iceGatheringState === 'complete') return res();
  const t = setTimeout(res, 3500);
  pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
});
let camAsked = null;
function wantCamera() {   // lets the browser show real LAN addresses; best effort. Asked once, never blocks for long (a first-time permission prompt used to stall the LAN handshake until it timed out)
  if (!camAsked) camAsked = (async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach(t => t.stop()); } catch (e) { /* fine */ } })();
  return Promise.race([camAsked, new Promise(r => setTimeout(r, 2500))]);
}
const newPc = () => new RTCPeerConnection({ iceServers: [] });

// ---- messaging (chunked so big worlds fit) ------------------------------------
function sendStr(dc, s) {
  if (!dc || dc.readyState !== 'open') return;
  if (dc.bufferedAmount > 262144 && s.length < 4000) return;   // congested link: drop stale small updates (positions) instead of queueing lag
  const id = seq++, n = Math.ceil(s.length / 12000) || 1;
  for (let i = 0; i < n; i++) dc.send(`${id}:${i}:${n}:${s.slice(i * 12000, (i + 1) * 12000)}`);
}
function send(dc, obj) { if (!dc || dc.readyState !== 'open') return; sendStr(dc, JSON.stringify(obj)); }
function receiver(cb) {
  const parts = new Map();
  return ev => {
    const m = String(ev.data), a = m.indexOf(':'), b = m.indexOf(':', a + 1), c = m.indexOf(':', b + 1);
    const id = m.slice(0, a), i = +m.slice(a + 1, b), n = +m.slice(b + 1, c), data = m.slice(c + 1);
    let p = parts.get(id); if (!p) { p = []; parts.set(id, p); }
    p[i] = data; if (p.filter(x => x !== undefined).length === n) { parts.delete(id); try { cb(JSON.parse(p.join(''))); } catch (e) { console.error(e); } }
  };
}
const toAll = (obj, except = null) => { const s = JSON.stringify(obj); for (const p of MP.peers.values()) if (p.id !== except) sendStr(p.dc, s); };   // serialise ONCE for all peers
let beatTimer = 0;
function startBeat() {
  clearInterval(beatTimer);
  beatTimer = setInterval(() => {
    const now = Date.now();
    if (isHost()) {
      toAll({ t: 'ping' });
      for (const p of MP.peers.values()) if (MP.started && p.hello && !p.ready) send(p.dc, { t: 'start', night: S.night, weather: S.weather, wind: Weather.windSnap(), world: W.getSnapshot() });
      for (const p of [...MP.peers.values()]) if (now - (p.seen || now) > 15000) dropPeer(p, 'lost connection');
    } else if (isGuest()) {
      send(MP.dc, { t: 'ping' });
      if (now - (MP.seen || now) > 15000) { toast('Lost connection to the host', 3500); leave(true); }
    }
  }, 1000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; const n = Date.now(); MP.seen = n; for (const p of MP.peers.values()) p.seen = n; });
window.addEventListener('offline', () => { if (isGuest()) { toast('You went offline', 3000); leave(true); } });
window.addEventListener('pagehide', () => { if (isGuest() && MP.dc) send(MP.dc, { t: 'bye' }); else if (isHost()) toAll({ t: 'end' }); });
const me = () => ({ name: S.player.name, look: S.player.look });

// ---- QR ---------------------------------------------------------------------
function qrImg(text) {
  const q = window.qrcode(0, 'L'); q.addData(text); q.make();
  return h('img', { class: 'mp-qr', src: q.createDataURL(3, 2), alt: 'Connection code' });
}
function scanner(onCode) {
  const video = h('video', { class: 'mp-video', playsinline: true, muted: true });
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let stream = null, alive = true, done = false;
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => {
    stream = s; video.srcObject = s; video.play();
    const tick = () => {
      if (!alive) return;
      if (video.videoWidth) {
        cv.width = video.videoWidth; cv.height = video.videoHeight; cx.drawImage(video, 0, 0);
        const r = window.jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
        if (r && r.data && !done) { done = true; onCode(r.data); }
      }
      requestAnimationFrame(tick);
    };
    tick();
  }).catch(() => toast('Camera not available - paste the code instead', 3200));
  return { el: video, stop: () => { alive = false; if (stream) stream.getTracks().forEach(t => t.stop()); } };
}
function codeBox(code) {
  const ta = h('textarea', { class: 'bh-input mp-code', readonly: true }); ta.value = code;
  ta.addEventListener('keydown', e => e.stopPropagation());
  return h('div', { class: 'bh-stack' }, ta, button('Copy code', { kind: 'dark', small: true, onClick: () => { ta.select(); try { navigator.clipboard.writeText(code); } catch (e) { document.execCommand('copy'); } toast('Code copied'); } }));
}
function pasteBox(label, onSubmit) {
  const ta = h('textarea', { class: 'bh-input mp-code', placeholder: 'Paste the code here' });
  ta.addEventListener('keydown', e => e.stopPropagation());
  return h('div', { class: 'bh-stack' }, ta, button(label, { kind: 'blue', small: true, onClick: () => ta.value.trim() && onSubmit(ta.value) }));
}


// One step of the connection: either "show a code" or "scan a code". A "Can't scan?" link at the bottom swaps
// the QR / camera for the plain text code / paste box.
const instr = (a, b) => h('div', { style: 'text-align:center;margin-bottom:6px' }, h('div', { style: 'font:800 20px Fredoka,sans-serif;color:#fde047;text-shadow:0 2px 0 rgba(0,0,0,.5)' }, a), b ? h('div', { class: 'bh-text' }, b) : null);
function showStep(code) {
  const area = h('div', {}); let alt = false;
  const link = h('button', { class: 'bh-text', type: 'button', style: 'background:none;border:0;text-decoration:underline;cursor:pointer;color:inherit;margin:8px auto 0;display:block' });
  const draw = () => { area.replaceChildren(alt ? codeBox(code) : qrImg(code)); link.textContent = alt ? 'Show the QR code' : "Can't scan?"; };
  link.addEventListener('click', () => { alt = !alt; draw(); }); draw();
  return { el: h('div', { class: 'bh-stack' }, instr('Ask the other person to scan', alt ? '' : 'Hold this code in front of their camera'), area, link), stop() {} };
}
function scanStep(onCode, what) {
  const area = h('div', {}); let alt = false, sc = null;
  const link = h('button', { class: 'bh-text', type: 'button', style: 'background:none;border:0;text-decoration:underline;cursor:pointer;color:inherit;margin:8px auto 0;display:block' });
  const draw = () => {
    if (sc) { sc.stop(); sc = null; }
    if (alt) area.replaceChildren(pasteBox('Connect', onCode)); else { sc = scanner(onCode); area.replaceChildren(sc.el); }
    link.textContent = alt ? 'Use the camera' : "Can't scan?";
  };
  link.addEventListener('click', () => { alt = !alt; draw(); }); draw();
  return { el: h('div', { class: 'bh-stack' }, instr("It's your turn to scan", what), area, link), stop() { if (sc) sc.stop(); } };
}

// ---- home screen: host or join --------------------------------------------------
export function openMultiplayer(worlds) {
  openModal({
    title: 'Multiplayer', subtitle: 'What do you want to do?',
    body: h('div', { class: 'bh-stack' },
      choice('Join a game', 'Use an invite link, code or QR from a friend', () => import('./online.js').then(o => o.openJoin(worlds))),
      choice('Host a game', 'Let friends play in your world', () => openHost(worlds))),
  });
}
export function openHost(worlds) {
  openModal({
    title: 'Host a game', subtitle: 'How should your friends connect?',
    body: h('div', { class: 'bh-stack' },
      choice('Play now', 'Friends nearby scan a QR code. No setup. Same Wi-Fi or hotspot.', () => { if (!window.RTCPeerConnection) return toast('This browser does not support multiplayer'); pickWorld(worlds); }),
      choice('Always online', 'Friends join any time, from anywhere. Needs a free server (one-time setup).', () => import('./online.js').then(o => o.openCreate(worlds))),
      h('p', { class: 'bh-text' }, 'Tip: on the same Wi-Fi? Open any world, go to Settings and tap Open to LAN. Friends will see it in their world list.')),
    buttons: [{ label: 'Back', kind: 'dark', onClick: () => openMultiplayer(worlds) }],
  });
}
function pickWorld(worlds) {
  openModal({
    title: 'Host a world', subtitle: 'Which world do you want to host?',
    body: h('div', { class: 'bh-stack' }, ...worlds.map(w => choice(w.name, 'Played ' + new Date(w.played).toLocaleDateString(), () => beginHost(w.id))),
      button('Back', { kind: 'dark', small: true, onClick: () => openHost(worlds) })),
  });
}
function beginHost(worldId) {
  stop(true);
  startBeat(); MP.role = 'host'; MP.worldId = worldId; MP.started = false; MP.peers = new Map(); MP.defaultRole = 'viewer'; MP.myId = 'host'; S.myId = 'host';
  openInvite();
}

// ---- host: invite players ---------------------------------------------------------
export async function openInvite() {
  await wantCamera();
  const pc = newPc(), dc = pc.createDataChannel('bh');
  const peer = { id: 'p' + (seq++), pc, dc, name: 'Player', look: null, role: MP.defaultRole, x: 0, y: 0, dir: 'down', mv: false, joined: false };
  dc.onmessage = receiver(m => hostGot(peer, m));
  dc.onopen = () => { peer.joined = true; peer.seen = Date.now(); MP.peers.set(peer.id, peer); sound('chat'); };
  dc.onclose = () => dropPeer(peer, 'left');
  pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) setTimeout(() => { if (pc.connectionState !== 'connected') dropPeer(peer, 'left'); }, 4000); };
  await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
  const code = await pack(pc.localDescription);
  const box = h('div', {}); let step = null, card = null;
  const set = (st, buttons) => { if (step) step.stop(); step = st; box.replaceChildren(st.el); };
  const finish = async txt => {
    try { await pc.setRemoteDescription(await unpack(txt)); if (step) step.stop(); box.replaceChildren(instr('Connecting...', 'Hang on a moment')); }
    catch (e) { toast('That code did not work'); }
  };
  const toScan = () => { set(scanStep(finish, 'Scan the reply code on their screen')); next.classList.add('hidden'); };
  const next = button('They scanned it', { kind: 'green', onClick: toScan });
  set(showStep(code));
  openModal({ title: 'Invite a player', subtitle: 'Works over the same Wi-Fi or hotspot', body: h('div', { class: 'bh-stack' }, box, next), locked: !MP.started,
    buttons: [{ label: 'Back', kind: MP.started ? 'dark' : 'red', onClick: () => { if (MP.peers.size) openLobby(); else { closeModal(); if (!MP.started) stop(true); } } }],
    onClose: () => { if (step) step.stop(); if (!peer.joined) { try { pc.close(); } catch (e) { /* ignore */ } } } });
}
function openLobby() {
  const names = () => [...MP.peers.values()].map(p => p.name).join(', ') || 'nobody yet';
  const body = h('div', { class: 'bh-stack' }, h('p', { class: 'bh-text' }, 'Connected: ' + names()),
    button('Invite another player', { kind: 'blue', onClick: openInvite }));
  const buttons = MP.started ? [{ label: 'Done', kind: 'green', onClick: closeModal }] : [{ label: 'Start game', kind: 'green', onClick: () => { closeModal(); hooks.startHost(MP.worldId); } }, { label: 'Cancel', kind: 'red', onClick: () => { closeModal(); stop(true); } }];
  openModal({ title: 'Player connected', subtitle: MP.started ? 'They are in your world' : 'Invite more, or start the game', body, buttons, locked: !MP.started });
}
export function onHostStart() { MP.started = true; startLoops(); W.listeners.push(onWorldChange); toAll({ t: 'start', night: S.night, weather: S.weather, wind: Weather.windSnap(), world: W.getSnapshot() }); }

function hostGot(p, m) {
  p.seen = Date.now();
  if (m.t === 'ping') return;
  if (m.t === 'bye') { dropPeer(p, 'left'); return; }
  if (m.t === 'ready') { p.ready = true; return; }
  if (m.t === 'hello') {
    p.name = String(m.name || 'Player').slice(0, 16); p.look = m.look; p.hello = true;
    if (!p.custom) p.role = MP.defaultRole;   // follow the world's "role for new players" setting as it is now
    if (m.v !== VERSION) toast('Version mismatch: host ' + VERSION + ', player ' + m.v + '. Refresh both devices.', 5000);
    send(p.dc, { t: 'welcome', night: S.night, weather: S.weather, wind: Weather.windSnap(), v: VERSION, id: p.id, role: p.role, started: MP.started, world: W.getSnapshot() });
    if (MP.started) send(p.dc, { t: 'start', night: S.night, weather: S.weather, wind: Weather.windSnap(), world: W.getSnapshot() });
    toast(p.name + ' joined'); rebuildRemote(); openLobby();
  } else if (m.t === 'pos') { p.x = m.x; p.y = m.y; p.dir = m.dir; p.mv = m.mv; p.look = m.look || p.look; if (m.name) p.name = String(m.name).slice(0, 16); p.seat = m.seat; p.lock = m.lock; p.emote = validEmote(m.emote); }
  else if (m.t === 'chat') { const text = String(m.text || '').slice(0, 140); chatIn(p.id, p.name, text); toAll({ t: 'chat', from: p.id, name: p.name, text }, p.id); }
  else if (m.t === 'duo') { if (typeof m.to === 'string') routeDuo({ ...m, from: p.id }); }
  else if (m.t === 'nightReq') { if (p.role === 'editor') queueNight({ v: m.v }); }
  else if (m.t === 'weatherReq') { if (p.role === 'editor') { Weather.set(m.v); toAll({ t: 'weather', v: S.weather }); hooks.syncBar(); } }
  else if (m.t === 'states') { applyStates(m.s); toAll({ t: 'states', s: m.s }, p.id); }
  else if (m.t === 'world' && p.role === 'editor') { applyRemote(m.snap); toAll({ t: 'world', snap: m.snap }, p.id); }
}
const validEmote = e => {
  if (!e || typeof e.id !== 'string' || !Number.isFinite(e.n)) return null;
  const o = { id: e.id.slice(0, 40), n: e.n };
  if (typeof e.with === 'string') { o.with = e.with.slice(0, 16); o.role = e.role === 1 ? 1 : 0; o.side = e.side === 1 ? 1 : -1; }   // two-player emote
  return o;
};
const emoteOut = e => (e ? { id: e.id, n: e.n, ...(e.with ? { with: e.with, role: e.role, side: e.side } : {}) } : null);

// ---- two-player emote requests (requester -> host -> target, and back) ----------------------------------------------
let duoHandler = null;
export const onDuo = fn => { duoHandler = fn; };
/** msg: { k: 'req' | 'yes' | 'no' | 'cancel', id, n, ... }. The host relays between guests. */
export function sendDuo(to, msg) {
  if (Cloud.active()) { Cloud.sendDuo(to, msg); return; }
  const m = { t: 'duo', from: MP.myId, to, ...msg };
  if (isHost()) routeDuo(m); else if (isGuest()) send(MP.dc, m);
}
function routeDuo(m) {
  if (m.to === 'host') { if (duoHandler) duoHandler(m); return; }
  const p = MP.peers.get(m.to); if (p) send(p.dc, m);
}
function dropPeer(p, why) {
  if (!MP.peers.has(p.id)) return;
  MP.peers.delete(p.id); try { p.pc.close(); } catch (e) { /* ignore */ }
  if (p.hello) toast(p.name + ' ' + why); rebuildRemote();
}
export function setRole(id, role) { const p = MP.peers.get(id); if (!p) return; p.custom = true; p.role = role; send(p.dc, { t: 'role', role }); }
export function kick(id) { const p = MP.peers.get(id); if (!p) return; send(p.dc, { t: 'kick' }); setTimeout(() => dropPeer(p, 'was kicked'), 150); }

// ---- guest: join --------------------------------------------------------------------
export function openJoin() {
  if (!window.RTCPeerConnection) { toast('This browser does not support multiplayer'); return; }
  let step = null, busy = false;
  const box = h('div', {});
  const go = async txt => {
    if (busy) return; busy = true;
    try {
      const offer = await unpack(txt); if (step) step.stop(); await wantCamera();
      const pc = newPc(); await pc.setRemoteDescription(offer);
      pc.ondatachannel = e => guestChannel(e.channel);
      pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) setTimeout(() => { if (isGuest() && pc.connectionState !== 'connected') { toast('Lost connection to the host', 3500); leave(true); } }, 4000); };
      await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      MP.pc = pc; const code = await pack(pc.localDescription);
      step = showStep(code); box.replaceChildren(step.el, h('p', { class: 'bh-text', style: 'text-align:center' }, 'Waiting for the host to scan...'));
    } catch (e) { busy = false; toast('That code did not work'); }
  };
  step = scanStep(go, "Scan the host's code"); box.replaceChildren(step.el);
  openModal({ title: 'Join a game', subtitle: 'Both devices on the same Wi-Fi or hotspot', body: box,
    onClose: () => { if (step) step.stop(); if (!MP.role && MP.pc) { try { MP.pc.close(); } catch (e) { /* ignore */ } MP.pc = null; } } });
}
function guestChannel(dc) {
  MP.role = 'guest'; MP.dc = dc; MP.started = false; MP.peers = new Map(); MP.seen = Date.now(); MP.starting = false; startBeat();
  dc.onmessage = receiver(guestGot);
  let said = false; const hi = () => { if (said) return; said = true; send(dc, { t: 'hello', v: VERSION, ...me() }); };
  dc.onopen = hi; if (dc.readyState === 'open') hi();
  dc.onclose = () => { if (MP.role === 'guest') { toast('Disconnected from the host', 3000); leave(true); } };
}
function guestGot(m) {
  MP.seen = Date.now();
  if (m.t === 'ping') return;
  if (m.t === 'welcome') {
    if (S.started) return;
    if (m.night !== undefined) S.night = !!m.night;
    if (m.weather !== undefined) Weather.set(m.weather); if (m.wind) Weather.restoreWind(m.wind);
    MP.myId = m.id; S.myId = m.id; MP.myRole = m.role; MP.snap = m.world; W.useKey(null);
    if (m.v !== VERSION) toast('Version mismatch: host ' + m.v + ', you ' + VERSION + '. Refresh both devices.', 5000);
    if (m.started) enterGuest(m.world); else lobbyGuest();
  }
  else if (m.t === 'start') { if (m.night !== undefined) S.night = !!m.night; if (m.weather !== undefined) Weather.set(m.weather); if (m.wind) Weather.restoreWind(m.wind); enterGuest(m.world || MP.snap); send(MP.dc, { t: 'ready' }); }
  else if (m.t === 'players') { const om = new Map(S.remote.map(o => [o.id, o])); S.remote = m.list.filter(r => r.id !== MP.myId).map(r => { const old = om.get(r.id); return { ...r, look: r.look || (old && old._realLook) || undefined, _realLook: r.look || (old && old._realLook), walk: old ? old.walk : 0, bubble: old && old.bubble, _set: old && old._set, _lk: old && old._lk, _cr: old && old._cr }; }); }
  else if (m.t === 'duo') { if (duoHandler) duoHandler(m); }
  else if (m.t === 'npc') npcApply(m.d);
  else if (m.t === 'night') { S.night = !!m.v; hooks.syncBar(); }
  else if (m.t === 'weather') { Weather.set(m.v); hooks.syncBar(); }
  else if (m.t === 'wind') Weather.applyWind(m.w);
  else if (m.t === 'states') applyStates(m.s);
  else if (m.t === 'chat') chatIn(m.from, m.name, m.text);
  else if (m.t === 'world') { if (S.started) applyRemote(m.snap); else MP.snap = m.snap; }
  else if (m.t === 'role') { MP.myRole = m.role; toast('Your role is now ' + m.role, 3000); hooks.syncBar(); }
  else if (m.t === 'kick') { toast('You were removed by the host', 3500); leave(true); }
  else if (m.t === 'end') { toast('The host ended the session', 3500); leave(true); }
}
let joining = false;
function enterGuest(snap) {
  if (S.started || joining) return;   // the host re-sends 'start' until we are ready: ignore it while the world is still loading
  joining = true;
  const fail = e => { joining = false; console.error(e); MP.starting = false; toast('Could not enter the world: ' + e.message, 6000); };
  try {
    MP.starting = true; closeModal();
    Promise.resolve(hooks.startGuest(snap || MP.snap)).then(() => { joining = false; S.npcGuest = true; startLoops(); W.listeners.push(onWorldChange); send(MP.dc, { t: 'ready' }); }).catch(fail);   // joins once the world has fully loaded
  } catch (e) { fail(e); }
}
function lobbyGuest() {
  if (S.started) return;
  openModal({ title: 'Connected', subtitle: 'Waiting for the host to start...', body: h('p', { class: 'bh-text' }, 'You joined as ' + (MP.myRole === 'editor' ? 'an editor' : 'a viewer') + '.'),
    locked: true, buttons: [{ label: 'Leave', kind: 'red', onClick: () => { MP.starting = true; closeModal(); leave(); } }],
    onClose: () => { if (isGuest() && !MP.starting && !S.started) leave(); } });
}

// ---- shared loops ---------------------------------------------------------------------------
function rebuildRemote() {
  if (!isHost()) return;
  const om = new Map(S.remote.map(o => [o.id, o])); S.remote = [...MP.peers.values()].filter(p => p.hello).map(p => { const o = om.get(p.id) || {}; return { id: p.id, name: p.name, look: p.look, x: p.x, y: p.y, dir: p.dir, mv: p.mv, seat: p.seat, lock: p.lock, emote: p.emote, walk: o.walk || 0, bubble: o.bubble, _set: o._set, _lk: o._lk, _cr: o._cr }; });
}
function seatOf(P) { if (!P.seat) return null; try { return JSON.parse(JSON.stringify(P.seat)); } catch (e) { return null; } }
let npcTick = 0;
function startLoops() {
  clearInterval(posTimer);
  let lastPos = '', beat = 0, peerSig = '';
  posTimer = setInterval(() => {
    const P = S.player, mine = { x: Math.round(P.x * 10) / 10, y: Math.round(P.y * 10) / 10, dir: P.dir, mv: !!P.moving, seat: seatOf(P), lock: P.lock ? { anim: P.lock.anim } : null, emote: emoteOut(P.emote) };
    const ps = isHost() ? [...MP.peers.values()].filter(p => p.hello).map(p => p.id).join() : '';
    const withLook = (++beat % 40) === 0 || ps !== peerSig; peerSig = ps;   // also whenever someone joins/leaves   // looks are big and rarely change: send them every 2 s, not every tick
    if (isHost()) {
      rebuildRemote();
      const list = [{ id: 'host', name: P.name, ...(withLook ? { look: P.look } : {}), ...mine }, ...[...MP.peers.values()].filter(p => p.hello).map(p => ({ id: p.id, name: p.name, ...(withLook ? { look: p.look } : {}), x: p.x, y: p.y, dir: p.dir, mv: p.mv, seat: p.seat, lock: p.lock, emote: p.emote }))];
      const sig = JSON.stringify(list);
      if (withLook || sig !== lastPos) { lastPos = sig; toAll({ t: 'players', list }); }   // nothing moved: send nothing
      if (++npcTick % 4 === 0) { const d = npcSnapshot(); if (Object.keys(d).length) toAll({ t: 'npc', d }); }
    } else if (isGuest()) {
      const sig = JSON.stringify(mine);
      if (withLook || sig !== lastPos) { lastPos = sig; send(MP.dc, { t: 'pos', ...mine, name: P.name, ...(withLook ? { look: P.look } : {}) }); }
    }
  }, 50);
  S.onSay = text => {
    if (isHost()) toAll({ t: 'chat', from: 'host', name: S.player.name, text });
    else if (isGuest()) send(MP.dc, { t: 'chat', text });
  };
}
function chatIn(id, name, text) {
  const r = id === 'host' && isGuest() ? S.remote.find(o => o.id === 'host') : S.remote.find(o => o.id === id);
  if (r) r.bubble = { text, ttl: 6 };
  toast(name + ': ' + text, 3500); sound('chat');
}
export function tickRemote(dt) { if (S.onCloudTick) S.onCloudTick(dt); for (const r of S.remote) { if (r.bubble) r.bubble.ttl -= dt; if (r.mv) r.walk = (r.walk || 0) + dt * 11; } }
function onWorldChange() {
  if (applying || !S.started) return;
  clearTimeout(worldTimer);
  if (isGuest() && MP.myRole !== 'editor') { worldTimer = setTimeout(() => { const st = statesOf(); if (JSON.stringify(st) !== lastStates) { lastStates = JSON.stringify(st); send(MP.dc, { t: 'states', s: st }); } }, 100); return; }
  worldTimer = setTimeout(() => {
    const snap = W.getSnapshot(); if (snap === lastSent) return; lastSent = snap;
    if (isHost()) toAll({ t: 'world', snap }); else send(MP.dc, { t: 'world', snap });
  }, 250);
}
let lastStates = '';
function statesOf() {
  const o = {}; for (const it of W.world.items) if (it.state) o['i' + it.id] = it.state;
  for (const e of W.world.edges) if (e.state) o[`e${e.o},${e.x},${e.y}`] = e.state;
  return o;
}
function applyStates(st) {
  applying = true;
  for (const it of W.world.items) { const v = st['i' + it.id]; if (v) it.state = v; }
  for (const e of W.world.edges) { const v = st[`e${e.o},${e.x},${e.y}`]; if (v) e.state = v; }
  W.touch(); applying = false;
}
function applyRemote(snap) {
  applying = true; lastSent = snap;
  try { W.applySnapshot(snap); S.selected = null; } catch (e) { console.error(e); }
  applying = false;
}

// ---- ending ---------------------------------------------------------------------------------
export function stop(silent) {   // host stops the session
  if (isHost()) toAll({ t: 'end' });
  setTimeout(() => { for (const p of [...MP.peers.values()]) { try { p.pc.close(); } catch (e) { /* ignore */ } } }, 200);
  cleanup(); if (!silent) toast('Multiplayer session stopped');
}
export function leave(fromHost) {
  if (Cloud.active()) { Cloud.leave(); return; }
  if (!MP.role) return;
  if (isGuest() && MP.dc) { if (!fromHost) send(MP.dc, { t: 'bye' }); const d = MP.dc; setTimeout(() => { try { d.close(); } catch (e) { /* ignore */ } }, 150); }
  try { MP.pc && MP.pc.close(); } catch (e) { /* ignore */ }
  cleanup(); hooks.exitToMenu();
}
function cleanup() {
  lanStop();
  clearInterval(beatTimer); clearInterval(posTimer); clearTimeout(worldTimer);
  const i = W.listeners.indexOf(onWorldChange); if (i >= 0) W.listeners.splice(i, 1);
  MP.role = null; MP.started = false; MP.peers = new Map(); MP.dc = null; MP.pc = null; MP.myRole = 'editor';
  S.remote = []; S.onSay = null; S.npcGuest = false; S.myId = null; lastSent = '';
  if (hooks) hooks.syncBar();
}

// ---- host: permissions ------------------------------------------------------------------------------
export function openPermissions() {
  const body = h('div', { class: 'bh-stack' });
  const draw = () => {
    body.replaceChildren();
    const chips = (cur, set) => h('div', { class: 'bh-chips' }, ...['viewer', 'editor'].map(r => {
      const b = h('button', { class: 'bh-tab' + (cur === r ? ' on' : ''), type: 'button' }, r === 'viewer' ? 'Viewer' : 'Editor');
      b.addEventListener('click', () => { sound('click'); set(r); draw(); }); return b;
    }));
    body.append(h('div', { class: 'bh-label' }, 'Role for new players'), chips(MP.defaultRole, r => { MP.defaultRole = r; for (const p of MP.peers.values()) if (!p.custom && p.role !== r) { p.role = r; if (p.hello) send(p.dc, { t: 'role', role: r }); } }),
      h('div', { class: 'bh-label' }, 'Players'));
    const ps = [...MP.peers.values()].filter(p => p.hello);
    if (!ps.length) body.append(h('p', { class: 'bh-text' }, 'Nobody has joined yet.'));
    for (const p of ps) body.append(h('div', { class: 'mp-row' }, h('b', {}, p.name), chips(p.role, r => setRole(p.id, r)),
      button('Kick', { kind: 'red', small: true, onClick: () => { kick(p.id); setTimeout(draw, 250); } })));
    body.append(button('Invite a player', { kind: 'blue', small: true, onClick: openInvite }));
  };
  draw();
  openModal({ title: 'Permissions', subtitle: 'Viewers can only walk around. Editors can build.', body,
    buttons: [{ label: 'Stop session', kind: 'red', onClick: () => { closeModal(); stop(); } }] });
}


// ---- LAN discovery (no setup): devices on the same Wi-Fi share one public IP, which picks a free ntfy.sh topic used
// only to find each other and swap the WebRTC codes. The game itself then flows directly over the local network.
const NTFY = 'https://ntfy.sh/';
let lanTopic = null;
async function lanRoom() {
  if (lanTopic) return lanTopic;
  let ip = '';
  for (const u of ['https://api4.ipify.org', 'https://ipv4.icanhazip.com'])   /* IPv4 only: a device on IPv6 would otherwise land in a different room than the others */ { try { ip = (await (await fetch(u)).text()).trim(); if (ip) break; } catch (e) { /* next */ } }
  if (!ip) throw new Error('offline');
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('blockhaven-lan|' + ip));
  return (lanTopic = 'bhlan-' + [...new Uint8Array(d)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''));
}
const lanPost = (topic, o) => fetch(NTFY + topic, { method: 'POST', body: JSON.stringify(o) }).catch(() => {});
function lanSub(topic, since, cb) {
  let es = null, dead = false, lastId = '';
  const open = () => { if (dead) return; es = new EventSource(NTFY + topic + '/sse?since=' + (lastId || since)); es.onmessage = e => { try { const m = JSON.parse(e.data); lastId = m.id; const o = JSON.parse(m.message); cb(o, m.id, m.time); } catch (x) { /* not ours */ } };   /* reconnects resume after the last message instead of replaying history */ es.onerror = () => { es.close(); setTimeout(open, 4000); }; };
  open(); return () => { dead = true; if (es) es.close(); };
}
const lan = { hid: null, timer: 0, name: '', unsub: null };
let seen = new Map(), watching = false;
const gone = new Set();   // worlds that said bye (or that we closed): replayed history must never bring them back
function lanWatch() {
  if (watching) return; watching = true;
  lanRoom().then(t => {
    let off = null, pend = [];   // off = this device's clock minus ntfy's clock, learnt from our own ping
    const nonce = Math.random().toString(36).slice(2);
    const take = (o, st) => { const age = (Date.now() - off) / 1000 - st; if (age < 20 && !gone.has(o.hid)) seen.set(o.hid, { ...o, t: Date.now() - Math.max(0, age) * 1000 }); };   // age from the server's own timestamp, so replayed old announcements expire on time
    lanSub(t, '40s', (o, id, st) => {
      if (o.k === 'sync') { if (o.n === nonce && off === null) { off = Date.now() - st * 1000; pend.forEach(a => take(a[0], a[1])); pend = []; } }
      else if (o.k === 'ann') { if (off === null) pend.push([o, st]); else take(o, st); }
      else if (o.k === 'bye') { gone.add(o.hid); seen.delete(o.hid); }
    });
    lanPost(t, { k: 'sync', n: nonce });
  }).catch(() => { watching = false; });
}
export async function lanList() {
  lanWatch(); const n = Date.now(), out = [];
  for (const [k, v] of seen) { if (n - v.t > 22000) seen.delete(k); else if (k !== lan.hid) out.push({ hid: v.hid, world: v.world, host: v.host, players: v.players, ver: v.ver }); }
  return out.sort((a, b) => a.world.localeCompare(b.world));
}
/** Host: after the world has started, announce it and answer join requests automatically. */
export async function lanHost(worldId, worldName) {
  lanStop();
  if (!window.RTCPeerConnection) return;
  wantCamera();
  let room; try { room = await lanRoom(); } catch (e) { toast('Could not open to LAN (no internet to find players)', 3500); return; }
  lan.hid = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); lan.name = worldName;
  const sig = room + '-' + lan.hid, done = new Set(), hid = lan.hid;
  lan.unsub = lanSub(sig, 'all', async (o, id) => {
    if (done.has(id) || lan.hid !== hid) return; done.add(id);
    if (o.k === 'req') lanOffer(sig, o.gid);
    else if (o.k === 'ans') { const pc = lanPcs.get(o.gid); if (pc) { lanPcs.delete(o.gid); try { await pc.setRemoteDescription(await unpack(o.code)); } catch (e) { /* bad answer */ } } }
  });
  const tick = () => {
    if (!isHost() || lan.hid !== hid) { lanStop(); return; }
    lanPost(room, { k: 'ann', hid, world: lan.name, host: S.player.name, players: 1 + [...MP.peers.values()].filter(p => p.hello).length, ver: VERSION });
  };
  tick(); lan.timer = setInterval(tick, 8000);
}
const lanPcs = new Map();
const lanOffered = new Set();
async function lanOffer(sig, gid) {
  if (lanOffered.has(gid)) return; lanOffered.add(gid);
  await wantCamera();
  const pc = newPc(), dc = pc.createDataChannel('bh');
  const peer = { id: 'p' + (seq++), pc, dc, name: 'Player', look: null, role: MP.defaultRole, x: 0, y: 0, dir: 'down', mv: false, joined: false };
  dc.onmessage = receiver(m => hostGot(peer, m));
  dc.onopen = () => { peer.joined = true; peer.seen = Date.now(); MP.peers.set(peer.id, peer); sound('chat'); };
  dc.onclose = () => dropPeer(peer, 'left');
  pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) setTimeout(() => { if (pc.connectionState !== 'connected') dropPeer(peer, 'left'); }, 4000); };
  await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
  lanPcs.set(gid, pc); setTimeout(() => { if (lanPcs.get(gid) === pc) { lanPcs.delete(gid); if (!peer.joined) try { pc.close(); } catch (e) { /* ignore */ } } }, 30000);
  lanPost(sig, { k: 'offer', gid, code: await pack(pc.localDescription) });
}
export function lanStop() {
  clearInterval(lan.timer); lan.timer = 0; if (lan.unsub) { lan.unsub(); lan.unsub = null; }
  if (lan.hid) { const h = lan.hid; lan.hid = null; gone.add(h); seen.delete(h); if (lanTopic) lanPost(lanTopic, { k: 'bye', hid: h }); }
}
/** Guest: click a LAN world to join it. */
export async function lanJoin(entry) {
  if (!window.RTCPeerConnection) { toast('This browser does not support multiplayer'); return; }
  if (entry.ver && entry.ver !== VERSION) toast('Version mismatch: host ' + entry.ver + ', you ' + VERSION, 4000);
  const gid = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let stopped = false, unsub = null;
  openModal({ title: 'Joining ' + entry.world, subtitle: 'Hosted by ' + entry.host, body: h('p', { class: 'bh-text', style: 'text-align:center' }, 'Connecting over LAN...'), locked: true,
    buttons: [{ label: 'Cancel', kind: 'red', onClick: () => { stopped = true; if (unsub) unsub(); closeModal(); } }] });
  try {
    await wantCamera();
    const sig = (await lanRoom()) + '-' + entry.hid;
    const code = await new Promise((res, rej) => {
      let rt = 0;
      const t = setTimeout(() => { clearInterval(rt); rej(new Error('timeout')); }, 45000);
      unsub = lanSub(sig, '1m', o => { if (o.k === 'offer' && o.gid === gid) { clearTimeout(t); clearInterval(rt); res(o.code); } });
      setTimeout(() => lanPost(sig, { k: 'req', gid }), 800);
      rt = setInterval(() => { if (stopped) { clearInterval(rt); return; } lanPost(sig, { k: 'req', gid }); }, 5000);   // resend until the host answers
    });
    if (unsub) unsub(); if (stopped) return;
    const pc = newPc(); await pc.setRemoteDescription(await unpack(code));
    pc.ondatachannel = e => guestChannel(e.channel);
    pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) setTimeout(() => { if (isGuest() && pc.connectionState !== 'connected') { toast('Lost connection to the host', 3500); leave(true); } }, 4000); };
    await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    MP.pc = pc; lanPost(sig, { k: 'ans', gid, code: await pack(pc.localDescription) });
  } catch (e) { if (unsub) unsub(); if (!stopped) { closeModal(); toast('Could not join that LAN world', 3500); } }
}
export const lanOn = () => !!lan.hid || !!lan.starting;
export function lanOpen(worldId, name) {
  if (isGuest()) return;
  if (!MP.role) { startBeat(); MP.role = 'host'; MP.worldId = worldId; MP.peers = new Map(); MP.defaultRole = 'editor'; MP.myId = 'host'; S.myId = 'host'; onHostStart(); }
  lan.starting = true; lanHost(worldId, name).finally(() => { lan.starting = false; });
}
export function lanOff() { lanStop(); lan.starting = false; if (isHost() && !MP.peers.size) { stop(true); } }
export async function beginLan(worldId) { stop(true); startBeat(); MP.role = 'host'; MP.worldId = worldId; MP.started = false; MP.peers = new Map(); MP.defaultRole = 'editor'; MP.myId = 'host'; S.myId = 'host'; }
