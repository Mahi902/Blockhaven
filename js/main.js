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
// Blockhaven - boot, game loop and top bar
import { HAIR_STYLES } from './hair.js';
import { loadFloors } from './config.js';
import { TILE, PLAYER_KEY, SETTINGS_KEY, SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS, VERSION, GENDERS, BUILDS } from './config.js';
import * as Wm from './worlds.js';
import { S } from './state.js';
import * as W from './world.js';
import { loadCatalog, catalog, getImage, getFunction, previewUrl } from './catalog.js';
import { stopMusic } from './music.js';
import { loadEmotes, mountTray } from './emotes.js';
import { initTogether, tickTogether, nearestPartner } from './together.js';
import { loadPlayerTemplates, updatePlayer, nearestInteractive, setLook, sprites, customFor, loadCustomCharacters, applyCustomName, customLoading } from './player.js';
import { initRender, render, resize, preloadWorld } from './render.js';
import { perfInit, perfToggle, perfTick } from './perf.js';
import { initInput, setZoom, clampCamera } from './input.js';
import { updateActions } from './actions.js';
import * as B from './build.js';
import { buildStarter, SPAWN } from './starter.js';
import { setSound, soundOn, sound } from './audio.js';
import { button, toast, h, openModal, closeModal, swatches, choice } from './ui.js';
import './api.js';
import { updateNpcs } from './npc.js';
import * as MPm from './multiplayer.js';
import * as Weather from './weather.js';
import { report } from './errlog.js';
import * as Surv from './survival.js';
import { mountMinimap, toggleMinimap } from './minimap.js';
await (window.__bhGate || null);   // offline installer: wait here while the app is (down)loading, so the game can't be played meanwhile

const $ = id => document.getElementById(id);
let bar = {};

function placeAtSpawn() {
  const P = S.player;
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = (Math.floor(SPAWN.x) + dx + .5) * TILE, y = (Math.floor(SPAWN.y) + dy + .5) * TILE;
    if (W.inBounds(Math.floor(x / TILE), Math.floor(y / TILE)) && !W.circleHits(x, y, 14)) { P.x = x; P.y = y; return; }
  }
  P.x = SPAWN.x * TILE; P.y = SPAWN.y * TILE;
}

function toggleBuild() {
  if (!MPm.canEdit()) return;
  if (S.gameMode === 'survival') { toast('Building is locked in Survival'); return; }
  B.setMode(S.mode === 'build' ? 'play' : 'build');
  if (S.mode === 'build' && S.player.seat) S.player.seat = null;
  syncBar();
}

function syncBar() {
  const build = S.mode === 'build';
  bar.mode.querySelector('img').src = `img/icons/${build ? 'play' : 'build'}.svg?v=${VERSION}`;
  bar.mode.querySelector('span').textContent = build ? 'Play' : 'Build';
  bar.ceil.classList.toggle('hidden', !build);
  bar.mode.classList.toggle('hidden', !MPm.canEdit() || S.gameMode === 'survival');
  bar.night.classList.toggle('hidden', !MPm.canEdit());
  bar.night.querySelector('img').src = `img/icons/${S.night ? 'sun' : 'moon'}.svg?v=${VERSION}`;
  bar.snd.querySelector('img').src = `img/icons/sound-${soundOn ? 'on' : 'off'}.svg`;
  applyChat(); applySky();
  $('dpad').classList.toggle('off', build);
}

function buildBar() {
  bar.mode = button('Build', { kind: 'blue', icon: 'build', onClick: toggleBuild, title: 'Build mode (B)' });
  bar.ceil = button('', { kind: 'dark', small: true, icon: 'ceiling', title: 'Show ceilings', onClick: () => { S.showCeilings = !S.showCeilings; bar.ceil.classList.toggle('on', S.showCeilings); } });
  bar.night = button('', { kind: 'dark', small: true, icon: 'moon', title: 'Day / night and weather', onClick: toggleSky });
  bar.snd = button('', { kind: 'dark', small: true, icon: 'sound-on', title: 'Sound', onClick: () => { setSound(!soundOn); syncBar(); } });
  bar.chat = button('', { kind: 'dark', small: true, icon: 'chat', title: 'Chat (Enter)', onClick: toggleChat });
  bar.chat.id = 'chatBtn';
  bar.map = button('', { kind: 'dark', small: true, icon: 'map', title: 'Minimap (M)', onClick: toggleMinimap });
  mountMinimap()(bar.map);
  const zi = button('', { kind: 'dark', small: true, icon: 'zoom-in', title: 'Zoom in', onClick: () => setZoom(S.camera.zoom * 1.2) });
  const zo = button('', { kind: 'dark', small: true, icon: 'zoom-out', title: 'Zoom out', onClick: () => setZoom(S.camera.zoom / 1.2) });
  $('topLeft').append(bar.mode, bar.ceil);
  bar.set = button('', { kind: 'dark', small: true, icon: 'gear', title: 'Settings', onClick: openSettings });
  zo.classList.add('zoom-btn'); zi.classList.add('zoom-btn');
  const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  bar.fs = button('', { kind: 'dark', small: true, icon: 'fullscreen', title: 'Full screen', onClick: toggleFullscreen });
  $('topRight').append(bar.chat, bar.map, bar.night, zo, zi, ...(canFs ? [bar.fs] : []), bar.set);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, syncFs));
  document.addEventListener('bh-night', syncBar);
  document.addEventListener('bh-weather', syncBar);
  $('topbar').classList.remove('hidden');
}

const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
function toggleFullscreen() {
  const d = document, el = d.documentElement;
  try {
    if (fsElement()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  } catch (e) { toast('Full screen is not available here'); }
}
document.addEventListener('focusout', e => { if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) setTimeout(() => { window.scrollTo(0, 0); fitViewport(); }, 120); });   // iOS: undo any leftover keyboard shift
function fitViewport() {
  // The SMALLEST honest measure of the visible height: never taller than what is really on screen (a too-tall value pushes the
  // bottom of the page under the system bar). Ignored while pinch-zoomed, when visualViewport shrinks for the wrong reason.
  const vv = window.visualViewport, vals = [window.innerHeight];
  if (vv && vv.height && (!vv.scale || vv.scale < 1.02)) vals.push(vv.height);
  const hh = Math.min(...vals.filter(v => v > 0));
  document.documentElement.style.setProperty('--ah', Math.round(hh) + 'px');
  try { resize(); clampCamera(); } catch (e) { /* renderer not started yet: it sizes itself on init */ }
}
['resize', 'orientationchange'].forEach(ev => window.addEventListener(ev, () => { fitViewport(); setTimeout(fitViewport, 250); }));
if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);
// First load: the window / system bars settle a moment AFTER the page starts and no resize event is guaranteed, so measure at startup and again as it settles.
['load', 'pageshow', 'focus'].forEach(ev => window.addEventListener(ev, () => fitViewport()));
document.addEventListener('visibilitychange', () => { if (!document.hidden) fitViewport(); });
[0, 150, 500, 1200, 2500, 5000].forEach(ms => setTimeout(fitViewport, ms));
function syncFs() {
  const on = !!fsElement();
  document.body.classList.toggle('fs', on);
  [0, 120, 400, 900].forEach(ms => setTimeout(fitViewport, ms));
  bar.fs.querySelector('img').src = `img/icons/${on ? 'fullscreen-exit' : 'fullscreen'}.svg?v=${VERSION}`;
  bar.fs.title = on ? 'Exit full screen' : 'Full screen';
  bar.fs.classList.toggle('on', on);
  if (homeFs) { homeFs.querySelector('img').src = `img/icons/${on ? 'fullscreen-exit' : 'fullscreen'}.svg?v=${VERSION}`; homeFs.title = bar.fs.title; homeFs.classList.toggle('on', on); }
}

function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...S.settings, sound: soundOn })); } catch (e) { /* ignore */ } }

function openSettings() {
  const row = (label, sub, get, set) => {
    const b = button(get() ? 'On' : 'Off', { kind: get() ? 'green' : 'dark', small: true, onClick: () => {
      set(!get()); saveSettings(); syncBar();
      const t = b.querySelector('span'); t.textContent = get() ? 'On' : 'Off';
      b.className = `bh-btn bh-${get() ? 'green' : 'dark'} bh-small`;
    } });
    return h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, label), h('div', { class: 'bh-set-s' }, sub)), b);
  };
  const nameIn = h('input', { class: 'bh-input', type: 'text', maxlength: 16, value: S.player.name, placeholder: 'Guest' });
  const applyName = () => { S.player.name = nameIn.value.trim() || 'Guest'; nameIn.value = S.player.name; savePlayer(); applyCustomName(); };
  nameIn.addEventListener('change', applyName);
  nameIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { applyName(); nameIn.blur(); } });
  const body = h('div', { class: 'bh-stack' },
    h('div', { class: 'bh-setrow' }, h('div', { style: { flex: '1' } }, h('div', { class: 'bh-set-t' }, 'Your name'), nameIn),
      button('Save', { kind: 'blue', small: true, onClick: applyName })),
    row('Click to move', 'Tap or click the ground to walk there. Off = keyboard / d-pad only.', () => S.settings.clickMove, v => { S.settings.clickMove = v; if (!v) { S.path = null; S.pendingInteract = null; } }),
    row('Sound', 'Sound effects.', () => soundOn, v => setSound(v)),
    ...(MPm.isGuest() ? [] : [(() => {
      const b = button(MPm.lanOn() ? 'On' : 'Off', { kind: MPm.lanOn() ? 'green' : 'dark', small: true, onClick: () => {
        if (MPm.lanOn()) MPm.lanOff(); else MPm.lanOpen(curId, Wm.get(curId).name);
        const on = MPm.lanOn(); b.querySelector('span').textContent = on ? 'On' : 'Off'; b.className = `bh-btn bh-${on ? 'green' : 'dark'} bh-small`; syncBar();
        toast(on ? 'Open to LAN: players on your Wi-Fi can now join from their world list' : 'Closed to LAN');
      } });
      return h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Open to LAN'), h('div', { class: 'bh-set-s' }, 'Players on your Wi-Fi see this world in their list and can join.')), b);
    })()]),
    ...(MPm.isOnline() ? [h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Online world'), h('div', { class: 'bh-set-s' }, 'Players, invite link and server controls.')),
      button('Open', { kind: 'blue', small: true, onClick: () => import('./online.js').then(o => o.openServerPanel()) }))] : []),
    ...(MPm.isHost() ? [h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Multiplayer'), h('div', { class: 'bh-set-s' }, 'Permissions, invites and stopping the session.')),
      button('Permissions', { kind: 'blue', small: true, onClick: MPm.openPermissions }))] : []),
    h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, MPm.isGuest() ? 'Session' : 'Worlds'), h('div', { class: 'bh-set-s' }, MPm.isGuest() ? 'Leave this multiplayer game.' : 'Save and go back to the home screen.')),
      button(MPm.isGuest() ? 'Leave' : 'Exit', { kind: 'blue', small: true, onClick: () => MPm.isGuest() ? MPm.leave() : exitToMenu() })),
    ...(MPm.active() && !MPm.isHost() ? [] : [h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Reset home'), h('div', { class: 'bh-set-s' }, 'Go back to the starter apartment. Removes your changes.')),
      button('Reset', { kind: 'red', small: true, onClick: () => {
        if (!confirm('Reset your home to the starter apartment? This removes your changes.')) return;
        buildStarter(); placeAtSpawn(); B.select(null); toast('Home reset'); import('./ui.js').then(u => u.closeModal());
      } }))]));
  openModal({ title: 'Settings', body, onClose: applyName });
}

let chatOpen = false;   // user's own open/closed choice; only the chat button / Escape change it
function applyChat() {
  const show = chatOpen && S.mode !== 'build';
  $('chatbar').classList.toggle('hidden', !show);
  bar.chat.classList.toggle('on', show);
}
function toggleChat() {
  if (S.mode === 'build') return;
  if (!chatOpen) closeSky();
  chatOpen = !chatOpen;
  applyChat();
  if (chatOpen) $('chatInput').focus(); else $('chatInput').blur();
}
// ---- day / night + weather chooser (one button opens both, like the chat button shows chat and emotes)
const ICON = {
  day: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  night: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  sunny: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  rain: '<path d="M7 14.5a4.2 4.2 0 0 1-.4-8.4 5.4 5.4 0 0 1 10.3 1.2 3.6 3.6 0 0 1-.3 7.2z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
  autumn: '<path d="M12 3c4.5 2.5 7 6 6 10.5-1 3.3-3.6 5-6 7.5-2.4-2.5-5-4.2-6-7.5C5 9 7.5 5.5 12 3z"/><path d="M12 21V9"/>',
  lateautumn: '<path d="M4 18c0-6 4-11 15-12-1 8-5 13-11 13-1.5 0-2.8-.3-4-1z"/><path d="M4 20c3-4 6-7 10-9"/>',
  spring: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10.5 6 10.8 3.5 12 3c1.2.5 1.5 3 0 6.8zM14.2 12c3.8-1.5 6.3-1.2 6.8 0-.5 1.2-3 1.5-6.8 0zM12 14.2c1.5 3.8 1.2 6.3 0 6.8-1.2-.5-1.5-3 0-6.8zM9.8 12C6 13.5 3.5 13.2 3 12c.5-1.2 3-1.5 6.8 0z"/>',
  winter: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8"/><path d="M9.5 4.5L12 6.5l2.5-2M9.5 19.5L12 17.5l2.5 2"/>',
};
const svgIcon = k => { const d = document.createElement('div'); d.className = 'emote-ico'; d.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`; return d; };
let skyOpen = false, skyBtns = null;
function buildSky() {
  const root = h('div', { id: 'skybar', class: 'hidden' });
  const panel = h('div', { class: 'bh-panel sky-panel' });
  const mk = (key, label, on) => { const b = h('button', { class: 'emote-btn', type: 'button', 'data-k': key }); b.append(svgIcon(key), h('span', { class: 'emote-name' }, label)); b.addEventListener('click', () => { sound('click'); on(); }); return b; };
  const time = [mk('day', 'Day', () => setNight(false)), mk('night', 'Night', () => setNight(true))];
  const wea = Weather.TYPES.map(t => mk(t, Weather.LABEL[t], () => setWeather(t)));
  panel.append(h('div', { class: 'bh-label' }, 'Time'), h('div', { class: 'sky-grid sky-time' }, ...time), h('div', { class: 'bh-label' }, 'Weather'), h('div', { class: 'sky-grid' }, ...wea));
  root.append(panel); $('chatbar').parentElement.append(root);
  skyBtns = { time, wea };
}
function setNight(v) { if (!MPm.canEdit() || !!v === S.night) return; if (MPm.active()) MPm.requestNight(!!v); else { S.night = !!v; document.dispatchEvent(new CustomEvent('bh-night')); } }
function setWeather(v) { if (!MPm.canEdit()) return; if (MPm.active()) MPm.requestWeather(v); else Weather.set(v); }
function applySky() {
  if (!skyBtns) buildSky();
  const show = skyOpen && MPm.canEdit();
  $('skybar').classList.toggle('hidden', !show);
  bar.night.classList.toggle('on', show);
  skyBtns.time[0].classList.toggle('sel', !S.night); skyBtns.time[1].classList.toggle('sel', S.night);
  skyBtns.wea.forEach((b, i) => b.classList.toggle('sel', Weather.TYPES[i] === Weather.get()));
}
function toggleSky() { if (!MPm.canEdit()) return; if (!skyOpen) closeChat(); skyOpen = !skyOpen; applySky(); }
function closeSky() { if (skyOpen) { skyOpen = false; if (skyBtns) applySky(); } }

function closeChat() { chatOpen = false; applyChat(); $('chatInput').blur(); }


let last = 0, ema = 0.016;
function frame(t) {
  requestAnimationFrame(frame);   // scheduled first, so one error can never stop the game loop
  const raw = (t - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = t;
  // adaptive resolution: if frames stay slow, quietly lower the render resolution (never raised again)
  if (S.started) ema += (Math.min(raw, 0.5) - ema) * 0.15;   // frame-time average only; the render resolution is never lowered
  S.tick++;
  const tf0 = performance.now();
  try { if (S.started) {
    if (S.mode === 'play') {
      updatePlayer(dt);
      S.partner = S.modalOpen ? null : nearestPartner();     // no highlight for players, just the button
      const c = S.camera, k = 1 - Math.pow(0.001, dt);
      c.x += (S.player.x - c.x) * k; c.y += (S.player.y - c.y) * k;
      clampCamera();
    } else S.partner = null;
    updateActions();
    tickTogether();
    if (!MPm.canEdit() && S.mode === 'build') { B.setMode('play'); syncBar(); }
    MPm.tickRemote(dt);
    updateNpcs(dt);
    try { Surv.tick(dt, () => { S.player.seat = null; placeAtSpawn(); }); } catch (e) { report('survival', e); }
    S.bubbles.forEach(b => { b.ttl -= dt; });
    S.bubbles = S.bubbles.filter(b => b.ttl > 0);
  } } catch (e) { report('update', e); }
  const tf1 = performance.now();
  try { render(); } catch (e) { report('draw', e); }
  const rms = performance.now() - tf1;
  perfTick(raw, tf1 - tf0, rms);
}

window.__bhVersion = VERSION;
const bootT0 = performance.now();
async function boot() {
  const canvas = $('game');
  initRender(canvas);
  window.addEventListener('resize', () => { resize(); clampCamera(); });
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYER_KEY) || 'null');
    if (saved) { S.player.name = saved.name || 'Guest'; Object.assign(S.player.look, saved.look || {}); $('nameInput').value = saved.name || ''; }
  } catch (e) { /* ignore */ }
  $('nameInput').addEventListener('input', () => { S.player.name = $('nameInput').value.trim() || 'Guest'; applyCustomName(); syncHomeName(); });   // typing a custom character's name switches to it live
  try {
    const st = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (st) { S.settings.clickMove = st.clickMove !== false; if (st.sound === false) setSound(false); }
  } catch (e) { /* ignore */ }
  if (Math.min(window.innerWidth, window.innerHeight) < 600) S.camera.zoom = 0.6;
  await loadFloors();
  await loadCatalog();
  await loadPlayerTemplates();
  loadCustomCharacters();                    // custom character Easter eggs; resolves in the background
  loadEmotes().then(() => mountTray($('emoteTray'))).catch(e => console.warn('[emotes]', e));
  initTogether();
  W.listeners.push(B.refreshHistory);
  document.addEventListener('bh-look', savePlayer);
  B.initBuild(); buildBar();
  initInput(canvas, { toggleBuild });
  $('chatInput').addEventListener('keydown', e => { if (e.key === 'Escape') closeChat(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && skyOpen) closeSky(); });
  const noSelect = e => { if (!e.target.closest('input')) e.preventDefault(); };
  document.addEventListener('contextmenu', noSelect);
  document.addEventListener('selectstart', noSelect);
  document.addEventListener('dragstart', noSelect);
  placeAtSpawn();
  S.camera.x = S.player.x; S.camera.y = S.player.y;
  syncBar();
  Wm.init(); curId = Wm.last(); buildLook(); buildHome();
  $('startBtn').addEventListener('click', () => { $('paneWorlds').classList.remove('hidden'); refreshLan(); });
  setInterval(refreshLan, 3000);
  $('wsBack').addEventListener('click', () => $('paneWorlds').classList.add('hidden'));
  MPm.init({ syncBar, exitToMenu, startHost: id => { curId = id; start().then(() => MPm.onHostStart()); }, hostLan: id => { curId = id; MPm.beginLan(id).then(() => start()).then(() => { MPm.onHostStart(); MPm.lanHost(id, Wm.get(id).name); }); }, startGuest });
  const mpBtn = button('Multiplayer', { kind: 'dgreen', icon: 'multiplayer', onClick: () => { S.player.name = $('nameInput').value.trim() || 'Guest'; savePlayer(); MPm.openMultiplayer(Wm.list()); } });
  mpBtn.classList.add('mp-btn'); $('startBtn').after(mpBtn);
  initPreviewSpin();
  $('whoBtn').addEventListener('click', () => { pvIdx = 0; setPreview2(); $('paneLook').classList.remove('hidden'); });
  $('goPlay').addEventListener('click', () => $('paneLook').classList.add('hidden'));
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('goPlay').click(); });
  $('verTag').textContent = 'v' + VERSION;
  if (/[?&]join=/.test(location.search)) import('./online.js').then(o => o.joinFromUrl());   // an invite link opens the join screen
  document.querySelectorAll('img[src^="img/"]').forEach(im => { const s = im.getAttribute('src'); if (!s.includes('?')) im.setAttribute('src', s + '?v=' + VERSION); });   // static images too
  try { localStorage.setItem('bh_app_version', VERSION); } catch (e) {}   // lets the website tell whether this installed app is outdated
  const vt = $('verTag'); vt.style.cursor = 'pointer'; vt.style.pointerEvents = 'auto'; vt.title = 'Click to check for updates';
  perfInit(() => {}); let taps = 0, tapT = 0;
  vt.addEventListener('click', () => { const n = performance.now(); taps = n - tapT < 1500 ? taps + 1 : 1; tapT = n; if (taps >= 5) { taps = 0; perfToggle(); } });   // 5 taps: performance overlay
  let checking = false;
  vt.addEventListener('click', async () => {      // check for a newer version; if there is one, refresh every cached file and reload
    if (checking) return; checking = true;
    const say = t => { vt.textContent = t; };
    try {
      say('Checking...');
      const r = window.BHOffline ? await BHOffline.update() : { changed: false, error: true };   // downloads only the changed files, then reloads
      if (r.error) throw new Error('offline');
      say('Up to date'); setTimeout(() => say('v' + VERSION), 1800); checking = false; return;
    } catch (e) { say('Check failed'); setTimeout(() => say('v' + VERSION), 2000); checking = false; }
  });
  requestAnimationFrame(frame);
  await warmUp();
  const left = Math.max(0, 2600 - (performance.now() - bootT0));
  setTimeout(() => { window.__bhReady = true; $('splash').classList.add('out'); }, left);
}

// Everything the game needs for normal play, loaded while the splash screen is up.
async function warmUp() {
  const waits = [];
  try { if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready); } catch (e) { /* ignore */ }
  const bar = $('spBar'); let doneN = 0, total = 0;
  const track = pr => { total++; return pr.then(() => { doneN++; if (bar) bar.style.width = Math.round(doneN / total * 100) + '%'; }); };
  for (const d of catalog.values()) {
    waits.push(track(new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = previewUrl(d, d.colors && d.colors[0]); })));
    if (d.hasFunction) waits.push(track(getFunction(d).catch(() => null)));
    getImage(d, d.colors && d.colors[0]);
  }
  await Promise.race([Promise.allSettled(waits).then(() => { if (bar) bar.style.width = '100%'; }), new Promise(r => setTimeout(r, 6000))]);
}

function refreshPreview() {
  const src = sprites.down && sprites.down.src;
  if (src) $('preview').src = src;
  setPreview2(); syncHomeName();
}
// customize preview: drag sideways to turn the character (front -> right -> back -> left)
const PV_ORDER = ['down', 'right', 'up', 'left']; let pvIdx = 0;
function setPreview2() {
  const el = $('preview2'), d = PV_ORDER[pvIdx], flip = { right: 'left', left: 'right' }[d];
  let sp = sprites[d], mirror = false;
  if (!(sp && sp.src) && flip && sprites[flip] && sprites[flip].src) { sp = sprites[flip]; mirror = true; }   // custom pictures may lack a side: mirror the other
  if (!(sp && sp.src)) sp = sprites.down;
  if (sp && sp.src) { el.src = sp.src; el.style.scale = mirror ? '-1 1' : ''; }
}
function initPreviewSpin() {
  const box = document.querySelector('.preview.small'); let x0 = null, i0 = 0;
  box.addEventListener('pointerdown', e => { x0 = e.clientX; i0 = pvIdx; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (x0 == null) return; pvIdx = (((i0 + Math.round((e.clientX - x0) / 40)) % 4) + 4) % 4; setPreview2(); });
  const end = () => { x0 = null; };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
}
function syncHomeName() { const e = $('homeName'); if (e) e.textContent = S.player.name || 'Guest'; }
function buildLook() {
  const L = S.player.look, box = $('lookSwatches');
  const row = (label, key, colors) => [h('div', { class: 'bh-label' }, label), swatches({ colors, value: L[key], onPick: c => setLook({ [key]: c }) })];
  const styleBtns = HAIR_STYLES.map(st => {
    const b = h('button', { class: `bh-tab${(L.style || 'short') === st.id ? ' on' : ''}`, type: 'button' }, st.name);
    b.addEventListener('click', () => { sound('click'); setLook({ style: st.id }); });
    b.dataset.style = st.id;
    return b;
  });
  const styleRow = h('div', { class: 'bh-chips' }, ...styleBtns);
  document.addEventListener('bh-look', () => styleBtns.forEach(b => b.classList.toggle('on', b.dataset.style === (S.player.look.style || 'short'))));
  const chips = (key, list, def) => {
    const bs = list.map(o => { const b = h('button', { class: `bh-tab${(L[key] || def) === o.id ? ' on' : ''}`, type: 'button' }, o.name); b.addEventListener('click', () => {
      sound('click');
      const part = { [key]: o.id };
      if (key === 'gender') {
        const st = S.player.look.style || 'short';
        if (o.id === 'female' && ['short', 'buzz', 'spiky', 'mohawk', 'bald'].includes(st)) part.style = 'long';
        if (o.id === 'male' && ['long', 'ponytail', 'bun'].includes(st)) part.style = 'short';
      }
      setLook(part);
    }); b.dataset.v = o.id; return b; });
    document.addEventListener('bh-look', () => bs.forEach(b => b.classList.toggle('on', b.dataset.v === (S.player.look[key] || def))));
    return h('div', { class: 'bh-chips' }, ...bs);
  };
  box.append(h('div', { class: 'bh-label' }, 'Gender'), chips('gender', GENDERS, 'male'), h('div', { class: 'bh-label' }, 'Build'), chips('build', BUILDS, 'average'),
    ...row('Skin', 'skin', SKIN_TONES), h('div', { class: 'bh-label' }, 'Hairstyle'), styleRow, ...row('Hair colour', 'hair', HAIR_COLORS), ...row('Shirt', 'shirt', SHIRT_COLORS), ...row('Pants', 'pants', PANTS_COLORS));
  document.addEventListener('bh-look', refreshPreview);
  // custom characters (matched by name) have a locked look: the editor is greyed out and says why
  const note = h('div', { class: 'bh-label' }, 'Custom character - the look is locked.'); note.style.display = 'none'; box.prepend(note);
  const refreshLock = () => { const on = !!customFor(S.player.name); box.style.pointerEvents = on ? 'none' : ''; box.style.opacity = on ? '0.45' : ''; note.style.display = on ? '' : 'none'; note.textContent = customLoading(S.player.name) ? 'Custom character - loading skin...' : 'Custom character - the look is locked.'; };
  document.addEventListener('bh-look', refreshLock);
  refreshLock(); refreshPreview();
}

function savePlayer() { try { localStorage.setItem(PLAYER_KEY, JSON.stringify({ name: S.player.name, look: S.player.look })); } catch (e) { /* ignore */ } }

let loadEl = null, entering = false;
async function loadingScreen() {
  if (!loadEl) {
    loadEl = document.createElement('div'); loadEl.id = 'loadScreen';
    loadEl.innerHTML = '<div class="ls-box"><div class="ls-title">Loading world...</div><div class="ls-bar"><i></i></div><div class="ls-sub"></div></div>';
    document.body.appendChild(loadEl);
  }
  const bar = loadEl.querySelector('i'), sub = loadEl.querySelector('.ls-sub');
  bar.style.width = '0%'; loadEl.classList.remove('out');
  try { await preloadWorld((f, t) => { bar.style.width = Math.round(f * 100) + '%'; sub.textContent = t; }); } catch (e) { console.warn('[load]', e); }
}
function finishLoading() { if (loadEl) loadEl.classList.add('out'); }
async function start() {
  if (entering) return; entering = true;
  try { await start0(); } finally { entering = false; }
}
async function start0() {
  stopMusic();
  S.player.name = $('nameInput').value.trim() || 'Guest';
  savePlayer(); applyCustomName();
  if (!Wm.get(curId)) curId = Wm.list()[0].id;
  Wm.setLast(curId);
  S.gameMode = Wm.modeOf(curId); Surv.begin(curId);
  W.useKey(Wm.keyOf(curId));
  if (!W.load()) buildStarter();
  S.player.seat = null; S.player.emote = null; S.path = null; S.pendingInteract = null; S.selected = null;
  B.setMode('play'); placeAtSpawn();
  S.camera.x = S.player.x; S.camera.y = S.player.y;
  syncBar();
  await loadingScreen();
  S.started = true;
  $('intro').classList.add('hidden');
  finishLoading();
}

async function startGuest(snap) {
  stopMusic(); closeModal();
  W.useKey(null); W.applySnapshot(snap);
  S.player.seat = null; S.player.emote = null; S.path = null; S.pendingInteract = null; S.selected = null;
  B.setMode('play'); placeAtSpawn();
  S.camera.x = S.player.x; S.camera.y = S.player.y;
  await loadingScreen();
  S.started = true; syncBar();
  $('intro').classList.add('hidden');
  finishLoading();
}

// cover = a screenshot of the world (all canvas layers, centre-cropped to 16:9), taken as you leave it
function captureCover() {
  try {
    const g = $('game'); render();
    const out = document.createElement('canvas'); out.width = 480; out.height = 270;
    const c = out.getContext('2d'); c.fillStyle = '#7dd3fc'; c.fillRect(0, 0, 480, 270);
    for (const cv of g.parentElement.querySelectorAll('canvas')) {
      if (cv.offsetWidth !== g.offsetWidth || cv.offsetHeight !== g.offsetHeight || cv.width < 32) continue;
      const k = Math.max(480 / cv.width, 270 / cv.height);
      try { c.drawImage(cv, (480 - cv.width * k) / 2, (270 - cv.height * k) / 2, cv.width * k, cv.height * k); } catch (e) { /* layer not readable */ }
    }
    return out.toDataURL('image/jpeg', 0.72);
  } catch (e) { return null; }
}
function exitToMenu() {
  if (MPm.isHost()) MPm.stop(true);
  const cover = MPm.isGuest && MPm.isGuest() ? null : captureCover();
  stopMusic(); closeModal(); W.save(); Wm.setLast(curId); if (cover) Wm.setCover(curId, cover);
  Surv.hide(); S.started = false; S.player.seat = null; S.player.emote = null; B.setMode('play'); syncBar();
  renderWorlds();
  $('intro').classList.remove('hidden');
}

// ---- home screen: worlds, import / export, credits
let curId = null;
const fmt = t => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
}

let lanWorlds = [];
async function refreshLan() {
  if ($('paneWorlds').classList.contains('hidden') || MPm.active()) return;
  const l = await MPm.lanList(); if (JSON.stringify(l) !== JSON.stringify(lanWorlds)) { lanWorlds = l; renderWorlds(); }
}
const open = w => start();
function renderWorlds() {
  const box = $('worldList'); box.innerHTML = '';
  for (const e of lanWorlds) {
    const cov = h('div', { class: 'world-cov lan-cov' }, h('img', { src: 'img/icons/multiplayer.svg?v=' + VERSION, alt: '' }));
    const main = h('div', { class: 'world-main' }, h('div', { class: 'world-n' }, e.world, h('span', { class: 'lan-stamp' }, 'LAN')),
      h('div', { class: 'world-s' }, 'Host: ' + e.host + ' \u00b7 ' + e.players + (e.players === 1 ? ' player' : ' players') + ' online'));
    const row = h('div', { class: 'world lan-world', tabindex: '0' }, cov, main);
    const go = () => { S.player.name = $('nameInput').value.trim() || 'Guest'; savePlayer(); MPm.lanJoin(e); };
    row.addEventListener('click', go); row.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
    box.append(row);
  }
  for (const w of Wm.list()) {
    const main = h('div', { class: 'world-main' }, h('div', { class: 'world-n' }, w.name, h('span', { class: 'lan-stamp mode-stamp' }, Wm.modeOf(w.id) === 'survival' ? 'Survival' : 'Creative')), h('div', { class: 'world-s' }, 'Played ' + ago(w.played)));
    const cov = h('div', { class: 'world-cov' }); if (w.cover) cov.style.backgroundImage = `url(${w.cover})`;
    const row = h('div', { class: 'world', tabindex: '0' }, cov, main,
      button('', { kind: 'dark', small: true, icon: 'info', title: 'Info and options', onClick: () => openInfo(w.id) }));
    row.addEventListener('click', e => { if (e.target.closest('button')) return; curId = w.id; open(w); });
    row.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('button')) { curId = w.id; open(w); } });
    box.append(row);
  }
}

function openInfo(id) {
  const w = Wm.get(id), inf = Wm.info(id);
  const nameIn = h('input', { class: 'bh-input', type: 'text', maxlength: 24, value: w.name });
  nameIn.addEventListener('keydown', e => e.stopPropagation());
  const rows = [['Mode', inf.mode], ['Created', fmt(inf.created)], ['Last played', fmt(inf.played)],
    ['Furniture', inf.items], ['Walls, doors and windows', inf.edges], ['Rooms', inf.rooms], ['Floor tiles', inf.floors],
    ['Save size', inf.fresh ? 'Not built yet' : inf.kb + ' KB']];
  openModal({
    title: 'World info', subtitle: 'Rename, export or delete this world',
    body: h('div', { class: 'bh-stack' }, h('div', {}, h('div', { class: 'bh-label' }, 'Name'), nameIn),
      h('div', { class: 'bh-info' }, rows.map(([k, v]) => h('div', { class: 'bh-inforow' }, h('span', {}, k), h('b', {}, String(v)))))),
    buttons: [
      { label: 'Save name', kind: 'blue', onClick: () => {
        const want = nameIn.value.trim(); Wm.rename(id, want); renderWorlds(); closeModal();
        const got = Wm.get(id).name; if (want && got.toLowerCase() !== want.slice(0, 24).toLowerCase()) toast(`That name is taken, so it is now "${got}"`, 3200);
      } },
      { label: inf.mode === 'Survival' ? 'Switch to Creative' : 'Switch to Survival', kind: 'dark', onClick: () => { Wm.setMode(id, inf.mode === 'Survival' ? 'creative' : 'survival'); renderWorlds(); closeModal(); toast('Mode changed to ' + (inf.mode === 'Survival' ? 'Creative' : 'Survival')); } },
      { label: 'Export', kind: 'gold', icon: 'download', onClick: () => { if (inf.fresh) { toast('Play this world once before exporting it'); return; } Wm.exportWorld(id); } },
      { label: 'Delete', kind: 'red', icon: 'trash', onClick: () => {
        if (!confirm(`Delete "${w.name}" forever? Export it first if you want a copy.`)) return;
        Wm.remove(id); if (!Wm.get(curId)) curId = Wm.list()[0].id; renderWorlds(); closeModal();
      } },
    ],
  });
}

// Step 1: choose what to do. Step 2 (create): name it and pick a starting point.
function openNewWorld() {
  openModal({
    title: 'New world', subtitle: 'What would you like to do?',
    body: h('div', { class: 'bh-stack' },
      choice('Create a new world', 'Start fresh with a starter apartment or an empty plot', openCreateWorld),
      choice('Import a world', 'Load a world you exported earlier (.json file)', () => { closeModal(); $('importFile').click(); })),
  });
}

function openCreateWorld() {
  const nameIn = h('input', { class: 'bh-input', type: 'text', maxlength: 24, value: Wm.uniqueName(`World ${Wm.list().length + 1}`) });
  nameIn.addEventListener('keydown', e => e.stopPropagation());
  let gm = 'creative';
  const gmRow = h('div', { class: 'bh-row' });
  const gmBtns = [['creative', 'Creative'], ['survival', 'Survival']].map(([id, label]) => button(label, { kind: id === gm ? 'blue' : 'dark', small: true, onClick: () => { gm = id; gmBtns.forEach((b, i) => { b.className = 'bh-btn bh-' + (['creative', 'survival'][i] === gm ? 'blue' : 'dark') + ' bh-small'; }); gmNote.textContent = gm === 'survival' ? 'Keep your health, hunger and energy up. Building is locked.' : 'Build freely with no limits.'; } }));
  const gmNote = h('div', { class: 'bh-text' }, 'Build freely with no limits.');
  gmRow.append(...gmBtns);
  const make = data => {
    const want = nameIn.value.trim(); curId = Wm.create(nameIn.value, data, gm); renderWorlds(); closeModal();
    const got = Wm.get(curId).name; if (want && got.toLowerCase() !== want.slice(0, 24).toLowerCase()) toast(`That name is taken, so it is now "${got}"`, 3200);
  };
  openModal({
    title: 'Create a new world', subtitle: 'Name it, then pick a starting point',
    body: h('div', { class: 'bh-stack' }, h('div', {}, h('div', { class: 'bh-label' }, 'Name'), nameIn),
      h('div', {}, h('div', { class: 'bh-label' }, 'Game mode'), gmRow, gmNote),
      choice('Starter apartment', 'Four furnished rooms to explore', () => make(null)),
      choice('Empty plot', 'A blank plot to build from scratch', () => make(Wm.emptyWorld())),
      button('Back', { kind: 'dark', small: true, onClick: openNewWorld })),
  });
}

function openCredits() {
  openModal({
    title: 'Credits', body: h('div', { class: 'credits' },
      h('img', { src: 'img/logo.svg?v=' + VERSION, alt: '' }), h('h3', {}, 'Blockhaven'),
      h('p', {}, 'Version ' + VERSION),
      h('p', {}, 'Created, designed and developed by'),
      h('p', {}, h('a', { href: 'https://github.com/mahi902', target: '_blank', rel: 'noopener' }, 'mahi902')),
      h('p', {}, 'All art, code and sounds in this game are by mahi902.'),
      reactionBox()),
  });
}

// like / dislike counter (reactioncount.com): votes post in the background so the game never navigates away
function reactionBox() {
  const box = h('div', {}, h('p', { class: 'rate-title' }, 'Leave a rating (⁠◍⁠•⁠ᴗ⁠•⁠◍⁠)♥️'));
  const wrap = h('div', {}); box.append(wrap);
  wrap.innerHTML = '<div class="reaction-counter"><form id="rcdc-745179" action="https://api.reactioncount.com/api/reaction?url=https%3A%2F%2Fmahi902.github.io%2FBlockhaven%2Fplay.html%23rcdc-745179" method="post"><button type="submit" name="reaction" value="rcdc-745179-a" aria-label="Like" title="Like"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 21h4V9H2v12zM23 10c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.03-7.05c.09-.23.14-.47.14-.73v-2z"/></svg><span class="rcdc-count" id="rcdc-745179-a-count"></span></button><button type="submit" name="reaction" value="rcdc-745179-b" aria-label="Dislike" title="Dislike"><svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(180 12 12)" fill="currentColor" d="M2 21h4V9H2v12zM23 10c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.03-7.05c.09-.23.14-.47.14-.73v-2z"/></svg><span class="rcdc-count" id="rcdc-745179-b-count"></span></button></form></div>';
  const f = wrap.querySelector('form');
  (function () {
var KEY='bh_rating2',busy=false,btns=f.querySelectorAll('button');
 function get(){try{return localStorage.getItem(KEY)}catch(e){return null}}
 function put(v){try{localStorage.setItem(KEY,v)}catch(e){}}
 function clr(){try{localStorage.removeItem(KEY)}catch(e){}}
 var root=f;while(root.parentNode&&!root.querySelector('.rate-title'))root=root.parentNode;var ttl=root.querySelector('.rate-title'),ttl0=ttl?ttl.textContent:'';
 function mark(){var v=get();if(ttl)ttl.textContent=v==='a'?'Thanks for liking!':ttl0;btns.forEach(function(b){var a=b.value.slice(-1)===v;b.classList.toggle('on',a);b.disabled=v==='a'||a;});}
 function num(side){var s=document.getElementById('rcdc-745179-'+side+'-count');if(!s)return null;var t='';try{t=getComputedStyle(s,'::after').content+' '+getComputedStyle(s,'::before').content+' '+s.textContent}catch(e){}var m=t.match(/\d+/);return m?+m[0]:0;}
 function reload(){return new Promise(function(res){var o=document.getElementById('rcCss');if(!o)return res();var n=document.createElement('link'),d=false;n.rel='stylesheet';n.href=o.href.replace(/&t=\d+$/,'')+'&t='+Date.now();
  function fin(){if(d)return;d=true;o.remove();n.id='rcCss';res();}
  n.onload=fin;n.onerror=function(){if(d)return;d=true;n.remove();res();};setTimeout(fin,4000);document.head.appendChild(n);});}
 function settle(side,before,i){return reload().then(function(){var after=num(side);if(after!==before||i>=2)return after;return new Promise(function(r){setTimeout(r,800)}).then(function(){return settle(side,before,i+1)});});}
 var seen=false;function vis(){if(root.isConnected)seen=true;else if(seen){removeEventListener('online',vis);removeEventListener('offline',vis);return;}root.style.display=navigator.onLine===false?'none':'';}
 vis();addEventListener('online',vis);addEventListener('offline',vis);
 mark();
 f.addEventListener('submit',function(e){e.preventDefault();var b=e.submitter;if(!b||busy)return;var side=b.value.slice(-1),cur=get();if(cur==='a'||cur===side)return;busy=true;var before=num(side);
  fetch(f.action,{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({reaction:b.value}).toString()})
  .then(function(){return settle(side,before,0);})
  .then(function(after){if(before!==null&&after!==null&&(after<before||(after===before&&before>0))){clr();}else{put(side);}})
  .catch(function(){}).then(function(){busy=false;mark();});});
  })();
  return box;
}

let homeFs = null;
function buildHome() {
  $('menuRow').append(button('Create New World', { kind: 'green', icon: 'plus', onClick: openNewWorld }));
  homeFs = button('', { kind: 'dark', small: true, icon: 'fullscreen', title: 'Full screen', onClick: toggleFullscreen });
  const homeSnd = button('', { kind: 'dark', small: true, icon: 'sound-on', title: 'Sound', onClick: () => { setSound(!soundOn); saveSettings(); syncHomeSnd(); } });
  const syncHomeSnd = () => { homeSnd.querySelector('img').src = `img/icons/sound-${soundOn ? 'on' : 'off'}.svg?v=${VERSION}`; };
  syncHomeSnd();
  $('introCorner').prepend(homeSnd, homeFs, button('Credits', { kind: 'dark', small: true, onClick: openCredits }));
  $('importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { curId = Wm.importText(await f.text()); renderWorlds(); toast('Imported "' + Wm.get(curId).name + '"'); }
    catch (err) { toast(err.message || 'Could not import that file'); }
  });
  renderWorlds();
}

boot().catch(e => { console.error(e); if (window.__bhFail) window.__bhFail(e && e.message ? e.message : e); });
