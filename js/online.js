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
// Blockhaven - online play screens: server browser, join (link / ID / QR), create a world, the free-server guide, invite sharing and the admin panel.
// The connection itself lives in js/cloud.js; this file is only what the player sees.
import { S } from './state.js';
import { h, button, choice, openModal, closeModal, toast } from './ui.js';
import { sound } from './audio.js';
import * as C from './cloud.js';
import * as Wm from './worlds.js';
import { readWorldFile } from './worldfile.js';

const RUN = 'cd server\nnpm install\nnpx wrangler deploy\nnpx wrangler secret put CREATE_KEY';
const copy = (t, msg = 'Copied') => { try { navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { /* ignore */ } ta.remove(); } toast(msg); };
const stopKeys = el => { el.addEventListener('keydown', e => e.stopPropagation()); return el; };
const input = (ph, val = '', max = 80) => stopKeys(h('input', { class: 'bh-input', type: 'text', placeholder: ph, value: val, maxlength: max, autocapitalize: 'off', spellcheck: 'false' }));
const label = t => h('div', { class: 'bh-label' }, t);
const back = fn => button('Back', { kind: 'dark', small: true, onClick: fn });
const toggle = (on, set) => { const b = button(on ? 'On' : 'Off', { kind: on ? 'green' : 'dark', small: true, onClick: () => { on = !on; set(on); b.querySelector('span').textContent = on ? 'On' : 'Off'; b.className = `bh-btn bh-${on ? 'green' : 'dark'} bh-small`; } }); return b; };
const roleChips = (cur, roles, set) => { const wrap = h('div', { class: 'bh-chips' }); const draw = () => { wrap.replaceChildren(...roles.map(([id, name]) => { const b = h('button', { class: 'bh-tab' + (cur === id ? ' on' : ''), type: 'button' }, name); b.addEventListener('click', () => { sound('click'); cur = id; set(id); draw(); }); return b; })); }; draw(); return wrap; };
const hostOf = () => C.cleanHost(C.lastHost()) || '';
const setup = () => (window.__bhSetup = window.__bhSetup || {});

function row(title, sub, onClick, tag) {
  const cov = h('div', { class: 'world-cov lan-cov' }, h('img', { src: 'img/icons/multiplayer.svg', alt: '' }));
  const el = h('div', { class: 'world lan-world', tabindex: '0' }, cov, h('div', { class: 'world-main' }, h('div', { class: 'world-n' }, title, tag ? h('span', { class: 'lan-stamp' }, tag) : null), h('div', { class: 'world-s' }, sub)));
  el.addEventListener('click', onClick); el.addEventListener('keydown', e => { if (e.key === 'Enter') onClick(); });
  return el;
}

// ---- hub ---------------------------------------------------------------------------------------------------------------------
const hub = w => import('./multiplayer.js').then(m => m.openMultiplayer(w || Wm.list()));
const hostScreen = w => import('./multiplayer.js').then(m => m.openHost(w || Wm.list()));
function openRecover(worlds) {
  const host = hostOf(), hostIn = input('Example: my-server.workers.dev', host), code = input('XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX', '', 40), err = h('p', { class: 'bh-text', style: 'color:#fda4af' });
  const go = async () => {
    const hs = C.cleanHost(hostIn.value); if (!hs) return toast('Add your server address first', 3000);
    if (code.value.replace(/[^a-z0-9]/gi, '').length < 32) return toast('Paste the whole recovery key', 3000);
    err.textContent = ''; toast('Checking the key...', 1500);
    try {
      const r = await C.recover(hs, code.value.trim());
      C.rememberHost(hs); C.saveServer({ host: hs, room: r.id, name: r.name, owner: r.role === 'owner' });
      openModal({ title: 'World recovered', subtitle: r.name, body: h('p', { class: 'bh-text', style: 'text-align:center' }, 'You are now the ' + (C.ROLE_NAMES[r.role] || r.role) + ' of this world. The key has been used up. To recover another world you need its own recovery key.'),
        buttons: [{ label: 'Enter now', kind: 'green', onClick: () => joinTo({ host: hs, room: r.id }, worlds) }, { label: 'Later', kind: 'dark', onClick: closeModal }] });
    } catch (e) { err.textContent = e.message; }
  };
  code.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  openModal({ title: 'Recovery key', subtitle: 'Lost your device? Get your world back', body: h('div', { class: 'bh-stack' },
    h('p', { class: 'bh-text' }, 'The person who runs the server can make a recovery key for one world. It works once and stops working after 24 hours. Each world needs its own key.'),
    label('Server'), hostIn, label('Recovery key'), code, err),
    buttons: [{ label: 'Use key', kind: 'green', onClick: go }, { label: 'Back', kind: 'dark', onClick: () => openJoin(worlds) }] });
}
export async function joinTo(t, worlds) {
  const room = t.room;
  if (!room) return openServer(t.host, worlds);
  const dlg = openModal({ title: 'Joining...', subtitle: room + '@' + t.host, body: h('p', { class: 'bh-text', style: 'text-align:center' }, 'Connecting...'), locked: true,
    buttons: [{ label: 'Cancel', kind: 'red', onClick: () => { C.leave(true); openJoin(worlds); } }] });
  S.player.name = (document.getElementById('nameInput') && document.getElementById('nameInput').value.trim()) || S.player.name || 'Guest';
  try { await C.join({ host: t.host, room, invite: t.invite }); }
  catch (e) {
    if (e.code === 'private') return askInvite(t, worlds, e.message);
    toast(e.message || 'Could not join', 4500); openJoin(worlds);
  }
}
function askInvite(t, worlds, msg) {
  const inp = input('Invite code (from the link)', '', 16);
  openModal({ title: 'Private world', subtitle: msg, body: h('div', { class: 'bh-stack' }, h('p', { class: 'bh-text' }, 'Ask the owner for their invite link, or type the code from it.'), label('Invite code'), inp),
    buttons: [{ label: 'Join', kind: 'green', onClick: () => inp.value.trim() && joinTo({ ...t, invite: inp.value.trim() }, worlds) }, { label: 'Back', kind: 'dark', onClick: () => openJoin(worlds) }] });
}
/** From a ?join= link on the page address. */
export function joinFromUrl() {
  let t = null; try { t = C.parseJoin(location.href); } catch (e) { /* none */ }
  const q = new URLSearchParams(location.search); if (!q.get('join')) return false;
  if (!t || !t.room) return false;
  history.replaceState(null, '', location.pathname + '?web');
  openModal({ title: 'Join this world?', subtitle: t.room + '@' + t.host, body: h('p', { class: 'bh-text' }, 'Someone invited you to an online Blockhaven world.'),
    buttons: [{ label: 'Join', kind: 'green', onClick: () => joinTo(t) }, { label: 'Not now', kind: 'dark', onClick: closeModal }] });
  return true;
}

// ---- browse / saved / server page ---------------------------------------------------------------------------------------------
function roomRow(r, worlds) {
  const tags = [r.locked ? 'LOCKED' : null, r.wl ? 'LIST' : null].filter(Boolean).join(' ');
  const el = row(r.name, `${r.players}/${r.max} online \u00b7 by ${r.owner}${r.desc ? ' \u00b7 ' + r.desc : ''}`, () => joinTo({ host: r.host, room: r.id }, worlds), tags || (r.public === false ? 'PRIVATE' : ''));
  el.append(button('', { kind: 'blue', small: true, icon: 'server', title: 'Open this server', onClick: e => { e.stopPropagation(); openServerFrame(r.host, () => openJoin(worlds)); } }));
  return el;
}
/** The server's own page (its Cloudflare URL) shown inside the app. */
export function openServerFrame(host, back) {
  const url = C.httpBase(host);
  const frame = h('iframe', { src: url, title: host, referrerpolicy: 'no-referrer', allow: 'clipboard-write', style: 'width:100%;height:60vh;min-height:320px;border:3px solid #020617;border-radius:10px;background:#fff' });
  openModal({ title: 'World & Server Info', wide: true, body: h('div', { class: 'bh-stack' }, frame),
    buttons: [{ label: 'Back', kind: 'dark', onClick: back }] });
}
async function openServer(host, worlds) {
  const list = h('div', { class: 'bh-stack' }, h('p', { class: 'bh-text' }, 'Contacting ' + host + '...'));
  openModal({ title: host, subtitle: 'Worlds on this server', wide: true, body: list, buttons: [{ label: 'Host a world here', kind: 'green', onClick: () => openCreate(worlds, host) }, { label: 'Back', kind: 'dark', onClick: () => openJoin(worlds) }] });
  try {
    const info = await C.serverInfo(host); C.rememberHost(host);
    const rooms = await C.listRooms(host);
    let mine = []; try { mine = await C.myRooms(host); } catch (e) { /* older server: public list only */ }
    mine.forEach(r => C.saveServer({ host, room: r.id, name: r.name, owner: true }));   // so it shows under "Your worlds" from now on
    const mineIds = new Set(mine.map(r => r.id)), others = rooms.filter(r => !mineIds.has(r.id));
    list.replaceChildren(h('p', { class: 'bh-text' }, `${info.name} \u00b7 ${info.worlds} worlds \u00b7 ${info.players} online`),
      ...(mine.length ? [label('Your worlds'), ...mine.map(r => roomRow({ ...r, host, public: r.public }, worlds))] : []),
      ...(others.length ? [label('Public worlds'), ...others.map(r => roomRow({ ...r, host }, worlds))] : [h('p', { class: 'bh-text' }, mine.length ? 'No other public worlds.' : 'No public worlds yet. Join a private one with its invite link.')]));
  } catch (e) { list.replaceChildren(h('p', { class: 'bh-text' }, e.message)); }
}

// ---- join: one screen with everything ---------------------------------------------------------------------------------------------
export function openJoin(worlds) {
  worlds = worlds || Wm.list();
  const inp = input('Paste invite link or code', '', 400);
  const area = h('div', {}); let stop = null;
  const go = txt => { const t = C.parseJoin(txt); if (!t) return toast('That does not look like an invite. Paste the link or code your friend sent.', 3500); if (stop) stop(); joinTo(t, worlds); };
  const scan = () => {
    if (!navigator.mediaDevices || !window.jsQR) return toast('Camera not available - paste the link instead', 3000);
    const video = h('video', { class: 'mp-video', playsinline: true, muted: true }), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let alive = true, st = null, done = false;
    stop = () => { alive = false; if (st) st.getTracks().forEach(t => t.stop()); };
    area.replaceChildren(video);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s2 => { st = s2; video.srcObject = s2; video.play();
      const tick = () => { if (!alive) return; if (video.videoWidth) { cv.width = video.videoWidth; cv.height = video.videoHeight; cx.drawImage(video, 0, 0); const r = window.jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); if (r && r.data && !done) { done = true; go(r.data); return; } } requestAnimationFrame(tick); }; tick();
    }).catch(() => { area.replaceChildren(); toast('Camera not available - paste the link instead', 3000); });
  };
  const mine = h('div', { class: 'bh-stack' }), pub = h('div', { class: 'bh-stack' }, h('p', { class: 'bh-text' }, 'Looking for public worlds...'));
  const sv = C.saved();
  if (sv.length) mine.append(label('Your worlds'), ...sv.map(x => { const el = row(x.name || x.room, x.owner ? 'You made this one' : 'You played here before', () => joinTo({ host: x.host, room: x.room }, worlds), x.owner ? 'YOURS' : '');
    el.append(button('', { kind: 'red', small: true, icon: 'close', title: 'Remove from list', onClick: e => { e.stopPropagation(); C.forgetServer(x.host, x.room); openJoin(worlds); } })); return el; }));
  const help = h('details', { style: 'margin-top:4px' }, h('summary', { class: 'bh-set-s', style: 'cursor:pointer' }, 'Need help?'),
    h('div', { class: 'bh-stack' },
      h('p', { class: 'bh-text' }, 'Can\'t find a world you made? Paste just the server address in the box above and tap Join. All your worlds on that server will be listed.'),
      h('div', { class: 'bh-chips' }, button('Recovery key', { kind: 'dark', small: true, onClick: () => openRecover(worlds) }), button('Join a nearby player', { kind: 'dark', small: true, onClick: () => import('./multiplayer.js').then(m => m.openJoin()) })),
      h('p', { class: 'bh-text' }, 'Recovery key: get a world back after losing your device (the server owner makes it). Join a nearby player: works with no internet, over the same Wi-Fi.')));
  openModal({ title: 'Join a game', subtitle: 'Paste the invite your friend sent you', wide: true, onClose: () => { if (stop) stop(); }, body: h('div', { class: 'bh-stack' },
    inp, h('div', { class: 'bh-chips' }, button('Join', { kind: 'green', small: true, onClick: () => go(inp.value) }), button('Scan QR code', { kind: 'blue', small: true, onClick: scan })), area,
    mine, pub, help), buttons: [{ label: 'Back', kind: 'dark', onClick: () => hub(worlds) }] });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(inp.value); });
  C.discover().then(rooms => { pub.replaceChildren(...(rooms.length ? [label('Public worlds'), ...rooms.map(r => roomRow(r, worlds))] : [])); });
}

// ---- create ------------------------------------------------------------------------------------------------------------------------
export function openCreate(worlds, host0) {
  const o = { public: false, defaultRole: 'builder' };
  const host = C.cleanHost(host0 || hostOf()) || ''; let editing = !host;
  const hostIn = input('Example: my-server.workers.dev', host), name = input('Example: Our Hangout', '', 40), desc = input('Optional', '', 140), key = input('Ask the person who runs the server', '', 60);
  const sel = h('select', { class: 'bh-input' }, ...[['', 'A new empty world'], ...worlds.map(w => [w.id, 'My world: ' + w.name])].map(([id, n]) => h('option', { value: id }, n)));
  const max = h('select', { class: 'bh-input' }, ...[2, 4, 6, 10, 20, 30, 50].map(n => h('option', { value: n, selected: n === 10 ? '' : null }, n + ' players')));
  const err = h('p', { class: 'bh-text', style: 'color:#fda4af' });
  const serverBox = h('div', { class: 'bh-stack' });
  const drawServer = () => {
    if (!editing) serverBox.replaceChildren(h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, host), h('div', { class: 'bh-set-s' }, 'Your server')), button('Change', { kind: 'dark', small: true, onClick: () => { editing = true; drawServer(); } })));
    else serverBox.replaceChildren(hostIn, h('div', { class: 'bh-setrow', style: 'flex-wrap:wrap' }, h('div', { style: 'flex:1;min-width:180px' }, h('div', { class: 'bh-set-t' }, 'No server yet?'), h('div', { class: 'bh-set-s' }, 'You need a free one. Setup takes about 5 minutes, once.')), button('Set one up', { kind: 'blue', small: true, onClick: () => openGuide(worlds) })));
  };
  drawServer();
  const make = async () => {
    const hs = editing ? C.cleanHost(hostIn.value) : host; if (!hs) return toast('Add your server address first', 3500);
    if (name.value.trim().length < 2) return toast('Give your world a name', 2500);
    let world = null; if (sel.value) { try { world = localStorage.getItem(Wm.keyOf(sel.value)); } catch (e) { /* none */ } }
    err.textContent = ''; toast('Creating your world...', 1500);
    try {
      const r = await C.createWorld(hs, { name: name.value.trim(), desc: desc.value.trim(), public: o.public, max: +max.value, defaultRole: o.defaultRole, world, createKey: key.value.trim() });
      C.rememberHost(hs); C.saveServer({ host: hs, room: r.id, name: r.name, owner: true });
      openCreated(hs, r, worlds);
    } catch (e) { err.textContent = e.message; }
  };
  const more = h('details', { style: 'margin-top:6px' }, h('summary', { class: 'bh-set-s', style: 'cursor:pointer' }, 'More options'),
    h('div', { class: 'bh-stack' }, label('Description'), desc, label('Most players at once'), max, label('New players are allowed to'), roleChips('builder', [['builder', 'Build and move things'], ['visitor', 'Only look around']], v => { o.defaultRole = v; })));
  openModal({ title: 'Always-online world', subtitle: 'Your world stays online, so friends can join any time', wide: true, body: h('div', { class: 'bh-stack' },
    label('Server'), serverBox,
    label('World name'), name,
    label('World creation key (ask the server owner)'), key,
    label('Start with'), sel,
    label('Who can join?'), roleChips('private', [['private', 'Only people I invite'], ['public', 'Anyone (listed publicly)']], v => { o.public = v === 'public'; }),
    more, err),
    buttons: [{ label: 'Create world', kind: 'green', onClick: make }, { label: 'Back', kind: 'dark', onClick: () => hostScreen(worlds) }] });
}
function openCreated(host, r, worlds) {
  openModal({ title: 'World created', subtitle: r.name, body: shareBody(host, r.id, r.invite, r.public), buttons: [{ label: 'Enter now', kind: 'green', onClick: () => joinTo({ host, room: r.id }, worlds) }, { label: 'Later', kind: 'dark', onClick: closeModal }] });
}

// ---- invite sharing ----------------------------------------------------------------------------------------------------------------------
function shareBody(host, room, invite, pub) {
  const link = C.inviteLink(host, room, pub ? '' : invite), code = room + '@' + host + (!pub && invite ? '?' + invite : '');
  let qr = null; try { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); qr = h('img', { class: 'mp-qr', src: q.createDataURL(4, 2), alt: 'QR code' }); } catch (e) { /* no qr library */ }
  return h('div', { class: 'bh-stack' }, qr,
    h('p', { class: 'bh-text', style: 'text-align:center' }, pub ? 'Anyone can find this world in Join a game. You can also send friends this link.' : 'Send friends this link. Only people who have it can join.'),
    button('Copy invite link', { kind: 'green', onClick: () => copy(link, 'Link copied') }),
    h('details', {}, h('summary', { class: 'bh-set-s', style: 'cursor:pointer' }, 'Other ways to share'),
      h('div', { class: 'bh-stack' }, label('Invite code (friends paste it in Join a game)'), stopKeys(h('input', { class: 'bh-input', readonly: true, value: code })), button('Copy code', { kind: 'dark', small: true, onClick: () => copy(code, 'Code copied') }))));
}
export function openInvite() {
  const c = C.C, info = c.info; if (!info) return;
  const pub = !!info.public, inv = info.invite || '';
  if (!pub && !inv) return toast('Only world admins can share a private world\'s link', 3000);
  openModal({ title: 'Invite players', subtitle: info.name, body: shareBody(c.host, c.room, inv, pub) });
}

// ---- the free-server guide ---------------------------------------------------------------------------------------------------------------
function openGuide(worlds) {
  const step = (n, t, sub, extra) => h('div', { class: 'bh-setrow', style: 'align-items:flex-start' }, h('div', { style: 'font:800 22px Fredoka,sans-serif;color:#fde047;min-width:24px' }, n), h('div', { style: 'flex:1' }, h('div', { class: 'bh-set-t' }, t), h('div', { class: 'bh-set-s' }, sub), extra || null));
  const code = h('pre', { class: 'bh-input', style: 'user-select:text;white-space:pre-wrap;font:12px monospace;margin:6px 0 0' }, RUN);
  openModal({ title: 'Host your own server', subtitle: 'Free on Cloudflare. No card, no hosting bill.', wide: true, body: h('div', { class: 'bh-stack' },
    step('1', 'Make a free Cloudflare account', 'cloudflare.com, then sign up. Nothing to pay.', button('Open Cloudflare', { kind: 'blue', small: true, onClick: () => window.open('https://dash.cloudflare.com/sign-up', '_blank', 'noopener') })),
    step('2', 'Get the server code', 'It is the "server" folder of the Blockhaven repo on GitHub. Install Node.js (nodejs.org) if you do not have it.', button('Open the repo', { kind: 'blue', small: true, onClick: () => window.open('https://github.com/Mahi902/Blockhaven/tree/main/server', '_blank', 'noopener') })),
    step('3', 'Deploy it', 'In a terminal inside the downloaded repo, run these. A browser window asks you to log in to Cloudflare once. The last command asks you to type a creation key: only people with it can make worlds on your server.', h('div', {}, code, button('Copy commands', { kind: 'dark', small: true, onClick: () => copy(RUN, 'Commands copied') }))),
    step('3b', 'On a phone? No terminal needed (not fully tested)', 'In the Cloudflare dashboard open Workers & Pages, then Create, then connect GitHub. Pick the Blockhaven repo (fork it first) and set the Root directory to "server". Deploy. If it complains, use a computer for this step once.', button('Open dashboard', { kind: 'dark', small: true, onClick: () => window.open('https://dash.cloudflare.com/?to=/:account/workers-and-pages/create', '_blank', 'noopener') })),
    step('4', 'Copy your address', 'The last command prints a link ending in workers.dev. Open it: the page shows your server address. Then tap Back and paste it into Always-online world.'),
    step('5', 'Play', 'Create a world here, share its link or QR code, and friends join from the browser or LAN-free anywhere.')),
    buttons: [{ label: 'Back', kind: 'dark', onClick: () => openCreate(worlds) }] });
}

// ---- in-game: players list for everyone, admin tabs for staff ------------------------------------------------------------------------------
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
export function openServerPanel() {
  if (!C.active() || !C.C.entered) return;
  let tab = 'players', staff = C.myRank() >= 2, pw = null;
  const body = h('div', { class: 'bh-stack' }), tabs = h('div', { class: 'bh-tabs' });
  const tabList = () => [['players', 'Players'], ...(staff ? [['members', 'Members'], ['bans', 'Banned']] : []), ...(C.myRank() >= 3 ? [['settings', 'Settings'], ['world', 'World']] : []), ...(staff ? [['log', 'Log']] : []), ['invite', 'Invite']];
  const act = async (a, p, after) => { const r = await C.adm(a, p); toast(r.msg || (r.ok ? 'Done' : 'Not allowed'), 2600); if (after) after(r); draw(); return r; };
  const confirmBtn = (txt, kind, fn) => { let armed = false, t = 0; const b = button(txt, { kind, small: true, onClick: () => { if (!armed) { armed = true; b.querySelector('span').textContent = 'Sure?'; t = setTimeout(() => { armed = false; b.querySelector('span').textContent = txt; }, 3500); return; } clearTimeout(t); fn(); } }); return b; };
  const prow = (name, role, extra, ...btns) => h('div', { class: 'mp-row' }, h('b', {}, name + (role ? ' \u00b7 ' + (C.ROLE_NAMES[role] || role) : '') + (extra || '')), ...btns);
  const me = C.C.role, rank = C.myRank();
  let imp = null, busy = false;   // the file picked for import, kept here because the panel redraws itself
  const pickImport = () => {
    const f = h('input', { type: 'file', accept: '.zip,.json,application/zip,application/json' });
    f.addEventListener('change', async () => { if (!f.files[0]) return; try { imp = { name: f.files[0].name, ...await readWorldFile(f.files[0], C.C.room) }; } catch (e) { imp = null; toast(e.message, 4000); } draw(); });
    f.click();
  };
  const runImport = async () => {
    const data = imp.json, size = 200000, n = Math.ceil(data.length / size); busy = true; draw();
    let r; for (let i = 0; i < n; i++) { r = await C.adm('importworld', { i, n, data: data.slice(i * size, (i + 1) * size), confirm: true }); if (!r.ok) break; }
    busy = false; if (r.ok) imp = null;
    toast(r.msg || 'Not allowed', 3500); draw();
  };
  const draw = () => {
    staff = C.myRank() >= 2; tabs.replaceChildren(...tabList().map(([id, n]) => { const b = h('button', { class: 'bh-tab' + (tab === id ? ' on' : ''), type: 'button' }, n); b.addEventListener('click', () => { sound('click'); tab = id; if (id !== 'players' && id !== 'invite') C.adm('staff'); draw(); }); return b; }));
    body.replaceChildren(); const st = C.C.staff, info = C.C.info || {};
    if (tab === 'players') for (const p of C.players()) {
      const btns = []; const r = C.rankOf(p.role);
      if (!p.me && rank >= 2 && r < rank) btns.push(button(p.muted ? 'Unmute' : 'Mute', { kind: 'dark', small: true, onClick: () => act('mute', { id: p.id, on: !p.muted }) }), button('Kick', { kind: 'red', small: true, onClick: () => act('kick', { id: p.id }) }), confirmBtn('Ban', 'red', () => act('ban', { id: p.id, why: '' })));
      body.append(prow(p.name + (p.me ? ' (you)' : ''), p.role, p.muted ? ' \u00b7 muted' : '', ...btns));
    }
    if (tab === 'members' && st) for (const m of st.members) {
      const r = C.rankOf(m.role), btns = [];
      if (m.role !== 'owner' && r < rank && m.id !== C.C.id) {
        const opts = ['visitor', 'builder', 'mod', 'admin'].filter(x => C.rankOf(x) < rank);
        const sel = h('select', { class: 'bh-input', style: 'width:auto' }, ...opts.map(x => h('option', { value: x, selected: x === m.role ? '' : null }, C.ROLE_NAMES[x])));
        sel.addEventListener('change', () => act('role', { k: m.k, role: sel.value })); btns.push(sel);
        if (rank >= 3) btns.push(button(m.wl ? 'Unlist' : 'Allow', { kind: 'dark', small: true, onClick: () => act(m.wl ? 'wlrem' : 'wladd', { k: m.k }) }));
        if (rank >= 4) btns.push(confirmBtn('Make owner', 'gold', () => act('transfer', { k: m.k })));
      }
      body.append(prow(m.name, m.role, (m.id ? ' \u00b7 online' : ' \u00b7 ' + ago(m.seen)) + (m.pend ? ' \u00b7 asked to join' : '') + (m.wl ? ' \u00b7 on list' : ''), ...btns));
    }
    if (tab === 'bans') { if (!st || !st.bans.length) body.append(h('p', { class: 'bh-text' }, 'Nobody is banned.')); else for (const b of st.bans) body.append(prow(b.name, '', (b.why ? ' \u00b7 ' + b.why : '') + ' \u00b7 by ' + b.by, rank >= 3 ? button('Unban', { kind: 'green', small: true, onClick: () => act('unban', { k: b.k }) }) : null)); }
    if (tab === 'log') { if (!st || !st.log.length) body.append(h('p', { class: 'bh-text' }, 'Nothing yet.')); else for (const l of st.log) body.append(h('p', { class: 'bh-text' }, `${ago(l.t)} \u00b7 ${l.by}: ${l.a}${l.to ? ' ' + l.to : ''}${l.why ? ' (' + l.why + ')' : ''}`)); }
    if (tab === 'invite') body.append(shareBody(C.C.host, C.C.room, info.invite || '', !!info.public));
    if (tab === 'settings' && rank >= 3) {
      const nm = input('Name', info.name, 40), ds = input('Description', info.desc, 140), mx = stopKeys(h('input', { class: 'bh-input', type: 'number', min: 2, max: 50, value: info.max }));
      let pub = !!info.public, dr = info.defaultRole;
      body.append(label('Name'), nm, label('Description'), ds, label('Max players'), mx,
        h('div', { class: 'bh-setrow' }, h('div', { class: 'bh-set-t' }, 'Public (listed)'), toggle(pub, v => { pub = v; })),
        label('New players can'), roleChips(dr, [['builder', 'Build'], ['visitor', 'Only look']], v => { dr = v; }),
        button('Save settings', { kind: 'green', onClick: () => act('settings', { name: nm.value, desc: ds.value, max: +mx.value, public: pub, defaultRole: dr }) }),
        h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Lock server'), h('div', { class: 'bh-set-s' }, 'Nobody new can join.')), toggle(!!info.locked, v => act('lock', { on: v }))),
        h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Freeze building'), h('div', { class: 'bh-set-s' }, 'Only world admins and above can build.')), toggle(!!info.frozen, v => act('freeze', { on: v }))),
        h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Allow list only'), h('div', { class: 'bh-set-s' }, 'Only players you allow can join.')), toggle(!!info.wl, v => act('wl', { on: v }))),
        button('New invite link', { kind: 'dark', small: true, onClick: () => act('invite') }));
    }
    if (tab === 'world' && rank >= 3) {
      body.append(button('Save now', { kind: 'blue', small: true, onClick: () => act('save') }),
        button('Download a backup', { kind: 'dark', small: true, onClick: async () => { const r = await C.adm('export'); if (!r.ok) return toast(r.msg || 'Not allowed'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.world], { type: 'application/json' })); a.download = (r.name || 'world') + '.blockhaven.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } }),
        h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Reset the world'), h('div', { class: 'bh-set-s' }, 'Empties it for everyone. Download a backup first.')), confirmBtn('Reset', 'red', () => act('reset', { confirm: true }))));
      if (rank >= 4) body.append(h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Import a world'), h('div', { class: 'bh-set-s' }, imp ? `${imp.name}: ${imp.items} furniture piece${imp.items === 1 ? '' : 's'}${imp.from ? ', from "' + imp.from + '"' : ''}. This replaces the build in this world.` : 'Replace the build with a world zip or a backup file. Players, roles and settings stay.')),
        busy ? h('b', {}, 'Importing...') : imp ? confirmBtn('Replace', 'red', runImport) : button('Choose file', { kind: 'dark', small: true, onClick: pickImport })));
      if (rank >= 4) body.append(h('div', { class: 'bh-setrow' }, h('div', {}, h('div', { class: 'bh-set-t' }, 'Delete the world'), h('div', { class: 'bh-set-s' }, 'Gone for good.')), confirmBtn('Delete', 'red', async () => { const r = await C.adm('delete', { confirm: true }); if (r.ok) { C.forgetServer(C.C.host, C.C.room); toast('World deleted', 3000); } })));
    }
  };
  const redraw = () => { if (document.getElementById('modalRoot') && pw && document.getElementById('modalRoot').contains(pw)) draw(); else document.removeEventListener('bh-cloud', redraw); };
  pw = openModal({ title: (C.C.info && C.C.info.name) || 'Online world', subtitle: 'You are ' + (C.ROLE_NAMES[me] || me), body: h('div', { class: 'bh-stack' }, tabs, body), wide: true, buttons: [{ label: 'Server', icon: 'server', kind: 'blue', onClick: () => openServerFrame(C.C.host, openServerPanel) }], onClose: () => document.removeEventListener('bh-cloud', redraw) });
  document.addEventListener('bh-cloud', redraw);
  if (staff) C.adm('staff'); draw();
}
