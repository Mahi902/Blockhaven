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
// Blockhaven cloud server - the front door. Deployed to Cloudflare Workers; every world is a Durable Object (room.js).
//   GET  /               the server's status page (name, players, graphs, how to join)
//   GET  /api/status     the numbers behind that page
//   GET  /api/ping       a tiny reply, so the page can time the connection
//   GET  /api/info       what this server is
//        /api/v1...       the world API, used with a world API key (apikeys.js, docs/API.md)
//   GET  /api/plugins?room=ID   the scripts and plugins switched on in that world (the game runs them sandboxed)
//   GET  /api/widget     a flat summary for home-screen widgets (the same public numbers as /api/status)
//   GET  /api/widget/join   sends a tap to the game, to the busiest open public world
//   GET  /api/rooms      the public worlds
//   POST /api/rooms      make a world
//   GET  /api/room/:id   one world
//   GET  /ws/:id         the live connection (WebSocket)
import { Room } from './room.js';
import { Registry } from './registry.js';
import { CV } from './version.js';
import STATUS_HTML from './status.html';
import { FAVICON_SVG, LOGO_SVG, APPLE_PNG_B64, OG_PNG_B64 } from './icons.js';
import ADMIN_HTML from './admin.html';
import { reviewIsClean } from './reviewfilter.js';
import { emoteCatalog } from './emotecat.js';
import { publicApi, keyAdmin } from './apikeys.js';
import { GhError, REPO_RE, BRANCH_RE, PATH_RE, SETTINGS_PATH, pushSettings, pullSettings, backupWorlds, getFile } from './sync.js';
import { PROTO, ROOM_RE, KEY_RE, json, fail, cors, randomId, sha256hex, cleanText, cleanNames, DEFAULTS, MAX_ADMINS, newRecoveryKey, normRecovery } from './util.js';
import { PLUGIN_MAX, PLUGIN_BYTES, cleanScripts, cleanKind, importWorld, splitScripts } from './scripts.js';

export { Room, Registry };
const TOPIC = 'https://ntfy.sh/blockhaven-servers-v1';
const RECOVERY_MS = 24 * 60 * 60 * 1000;
const OWNER_ACTS = ['reset', 'import', 'transfer', 'wipe', 'resize'];
const reg = env => env.REGISTRY.get(env.REGISTRY.idFromName('main'));
const PERIODS = [0, 2, 4, 6, 12, 24, 48];   // hours between full reports (0 = off). The cron runs every 2 hours, so these are its steps.
const SNOTE_MAX = 600000;
const ICON_RE = /^data:image\/(webp|png);base64,[A-Za-z0-9+\/=]+$/, ICON_BYTES = 90000;
const SHOT_MAX = 10, SHOT_BYTES = 450000, SHOT_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/;
const shotScope = s => s === 'srv' ? 'srv' : (ROOM_RE.test(String(s || '').toUpperCase()) ? String(s).toUpperCase() : null);
async function shotUids(R, scope) { try { const a = JSON.parse((await R.getKv('shots:' + scope)) || '[]'); return Array.isArray(a) ? a.filter(u => /^[a-z0-9]{6,24}$/.test(u)) : []; } catch (e) { return []; } }
const shotUrls = (scope, l) => l.map(u => '/api/shot?s=' + scope + '&u=' + u);
const CSET_DEF = { req: { name: true, email: true, phone: false, ver: true }, maxLen: 1000, perDay: 5 };
async function getCset(R) {
  let c = {}; try { c = JSON.parse((await R.getKv('cset')) || '{}') || {}; } catch (e) { c = {}; }
  const q = c.req || {}, n = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  return { req: { name: q.name !== false, email: q.email !== false, phone: q.phone === true, ver: q.ver !== false }, maxLen: n(c.maxLen, 100, 2000, CSET_DEF.maxLen), perDay: n(c.perDay, 1, 100, CSET_DEF.perDay) };
}
// The public contact form: a visitor writes to the server or to one public world. Rate limited per sender per day, with a honeypot and a minimum fill time.
async function contactSubmit(request, env) {
  const R = reg(env), cs = await getCset(R); let raw; try { raw = await request.text(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (raw.length > 12000) return fail('big', 'That message is too long'); let b; try { b = JSON.parse(raw); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object') return fail('bad', 'That request was not understood');
  if (b.hp) return json({ ok: true, id: 0, token: '' });   // a bot filled the hidden field: pretend it worked
  if (!(Number(b.el) >= 2500)) return fail('fast', 'Please take a moment to fill the form in, then send it again.');
  const t = (v, m) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, m);
  const name = t(b.name, 60), email = t(b.email, 120), phone = t(b.phone, 30), ver = t(b.ver, 40).replace(/[^0-9.]/g, '');
  const msg = String(b.msg == null ? '' : b.msg).replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
  if (cs.req.name && !name) return fail('name', 'Please type your name');
  if (cs.req.email && !email) return fail('email', 'Please type your email');
  if (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) return fail('email', 'That email does not look right');
  if (cs.req.phone && !phone) return fail('phone', 'Please type your phone number');
  if (phone && !/^\+?[0-9][0-9 ()\-.]{4,24}$/.test(phone)) return fail('phone', 'That phone number does not look right');
  if (cs.req.ver && !ver) return fail('ver', 'Please type your Blockhaven version');
  if (msg.length < 5) return fail('msg', 'Please write your message'); if (msg.length > cs.maxLen) return fail('msg', 'Your message is over the ' + cs.maxLen + ' character limit');
  let dest = 'srv', wname = ''; if (b.dest && b.dest !== 'srv') { const id = String(b.dest).toUpperCase(), w = ROOM_RE.test(id) ? await R.get(id) : null; if (!w || !w.public) return fail('dest', 'Pick the server or one of the public worlds'); dest = id; wname = w.name; }
  const now = Date.now(), ip = request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'x', iph = (await sha256hex('ip:' + ip)).slice(0, 32);
  if (!(await R.hit(iph, Math.floor(now / 86400000), cs.perDay))) return fail('limit', 'You have sent the most messages allowed for today. Please try again tomorrow.', 429);
  const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 16), id = await R.addContact({ dest, name, email, phone, ver, msg, th: await sha256hex('ct:' + token) });
  await note(env, 'message', name || 'A visitor', 'New contact message for ' + (dest === 'srv' ? 'the server' : 'the world ' + wname), dest === 'srv' ? undefined : dest, dest === 'srv' ? undefined : wname);
  return json({ ok: true, id, token });
}
// Server reviews: stars plus an optional short text. One per sender (by IP hash), deletable, then a one-hour wait. Banned words are refused.
const ipHash = async request => (await sha256hex('rv:' + (request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'x'))).slice(0, 32);
const RV_MAX = 500;
async function reviewsGet(request, env, url) {
  const R = reg(env), iph = await ipHash(request), before = Number(url.searchParams.get('before')) || 0, st = await R.reviewStats();
  const out = { ...st, wait: await R.reviewWait(iph), mine: await R.reviewMine(iph), maxLen: RV_MAX };
  if (url.searchParams.get('list') === '1') { const l = await R.reviewPage(before, 21); out.more = l.length > 20; out.items = l.slice(0, 20); }
  return json(out);
}
async function reviewsPost(request, env) {
  const R = reg(env); let b; try { const raw = await request.text(); if (raw.length > 4000) return fail('big', 'That review is too long'); b = JSON.parse(raw); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object') return fail('bad', 'That request was not understood'); if (b.hp) return json({ ok: true });
  const stars = Number(b.stars); if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail('stars', 'Please pick 1 to 5 stars');
  const msg = String(b.msg == null ? '' : b.msg).replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (msg.length > RV_MAX) return fail('msg', 'Your review is over the ' + RV_MAX + ' character limit');
  const iph = await ipHash(request), wait = await R.reviewWait(iph);
  if (wait > 0) return fail('wait', 'You can write another review in ' + Math.ceil(wait / 60000) + ' min.', 429);
  if (await R.reviewMine(iph)) return fail('dup', 'You already wrote a review. Delete it first to write a new one.', 409);
  if (!reviewIsClean(msg)) return fail('words', 'Your review has words that are not allowed. Please change them and send it again.');
  const id = await R.addReview(stars, msg, iph);
  await note(env, 'message', 'A visitor', 'New review: ' + stars + (stars === 1 ? ' star' : ' stars') + (msg ? ' - ' + msg.slice(0, 80) : ''));
  return json({ ok: true, id });
}
async function reviewsDelete(request, env) { const R = reg(env), iph = await ipHash(request); if (!(await R.reviewMine(iph))) return fail('gone', 'You have no review to delete', 404); await R.reviewDelMine(iph); return json({ ok: true, wait: 3600000 }); }
// A sender checks for replies with the private token their browser kept. Nobody else can read a message or its reply.
async function contactCheck(request, env) {
  const R = reg(env); let b; try { b = JSON.parse(await request.text()); } catch (e) { return fail('bad', 'That request was not understood'); }
  const toks = (b && Array.isArray(b.tokens) ? b.tokens : []).filter(s => typeof s === 'string' && /^[a-f0-9]{32,64}$/.test(s)).slice(0, 8), out = [];
  for (const tk of toks) { const m = await R.contactByHash(await sha256hex('ct:' + tk)); if (m) out.push({ tok: tk, t: m.t, dest: m.dest, msg: m.msg.slice(0, 160), reply: m.reply || '', rt: m.rt || 0, rby: m.rby || '' }); else out.push({ tok: tk, gone: true }); }
  return json({ items: out });
}
async function getContact(R) {
  let c = {}; try { c = JSON.parse((await R.getKv('contact')) || '{}') || {}; } catch (e) { c = {}; }
  const l = k => (Array.isArray(c[k]) ? c[k] : []).filter(v => typeof v === 'string' && v).slice(0, 3);
  return { phones: l('phones'), emails: l('emails'), links: l('links') };
}
async function getSnote(env) {   // the one pinned server note; gone once it expires
  const R = reg(env), raw = await R.getKv('snote'); if (!raw) return null;
  let n = null; try { n = JSON.parse(raw); } catch (e) { /* bad */ }
  if (!n || (n.until && n.until < Date.now())) { await R.setKv('snote', ''); if (n) await note(env, 'server', 'Server', 'The server note expired and was removed'); return null; }
  return n;
}
async function note(env, kind, who, text, room, wname) { try { await reg(env).addNote({ kind, who, text, room, wname }); } catch (e) { /* the feed is optional */ } }
const cnt = (arr, f) => { const m = new Map(); for (const x of arr) { const k = f(x) || '-'; m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12); };
// The full report: server summary, world summaries, log sheet with averages, stats, info and every change since the last one.
async function buildDigest(env, hours, manual) {
  const R = reg(env), c = await effCfg(env), now = Date.now();
  const lastT = +(await R.getKv('ndig')) || 0, from = lastT || now - Math.max(1, hours || 2) * 3600000, span = Math.max(0.1, (now - from) / 3600000);
  const rooms = await R.all(), ov = await R.overview(24), ch = await R.notesSince(from), rows = await R.histRows(from);
  const pk = (ov.peak || []).filter(x => x != null), avgPl = pk.length ? Math.round(pk.reduce((a, b) => a + b, 0) / pk.length * 10) / 10 : 0;
  let latest = ''; try { const r = await fetch('https://mahi902.github.io/Blockhaven/assets.json'); latest = String((await r.json()).v || ''); } catch (e) { /* offline */ }
  const sum = (a, f) => a.reduce((x, y) => x + f(y), 0), pl = sum(rooms, r => r.players);
  const d = {
    span: Math.round(span * 10) / 10, from, to: now, manual: !!manual,
    server: [['Name', c.name], ['Description', c.desc || '-'], ['Creator', c.creator || '-'], ['Admins', (c.admins || []).join(', ') || '-'], ['Version', CV], ['Server on', c.on ? 'yes' : 'NO (mega switch off)'], ['Announcing', c.announce ? 'on' : 'off'], ['Up since', new Date(ov.since).toISOString()], ['Worlds', rooms.length + ' of ' + c.maxWorlds], ['Public worlds', sum(rooms, r => r.public ? 1 : 0)], ['Players online now', pl], ['Most worlds per player', c.maxPerPlayer]],
    stats: [['Average players (24h)', avgPl], ['Peak players (24h)', pk.length ? Math.max(...pk) : 0], ['Join/leave events in this period', sum(rows, r => r.ev)], ['Changes in this period', ch.length], ['Changes per hour', Math.round(ch.length / span * 10) / 10], ['Locked worlds', sum(rooms, r => r.locked ? 1 : 0)], ['Empty worlds', sum(rooms, r => r.players === 0 ? 1 : 0)]],
    worlds: rooms.map(r => ({ id: r.id, name: r.name, owner: r.owner, players: r.players, max: r.max, access: (r.public ? 'public' : 'private') + (r.locked ? ', locked' : '') + (r.wl ? ', list only' : ''), role: r.defaultRole, created: r.created, active: r.active, changes: ch.filter(n => n.room === r.id).length })),
    log: { total: ch.length, perHour: Math.round(ch.length / span * 10) / 10, byKind: cnt(ch, n => n.kind), byWorld: cnt(ch, n => n.world || 'Server'), byActor: cnt(ch, n => n.who) },
    changes: ch.slice(0, 40).map(n => ({ t: n.t, world: n.world, who: n.who, text: n.text })),
    update: { running: CV, latest: latest || 'unknown', outdated: !!latest && latest !== CV },
  };
  // a fresh deep look at every world, taken right now
  const roomFn = id => env.ROOM.get(env.ROOM.idFromName(id));
  d.deep = (await Promise.all(rooms.map(async r => {
    try {
      const x = await roomFn(r.id).adminDetail(); if (!x) return null;
      const mem = x.members || [], on = mem.filter(m => m.online), role = k => mem.filter(m => m.role === k).length, i = x.info || {}, bd = x.build || {};
      const top = Object.entries(bd.types || {}).sort((p, q) => q[1] - p[1]).slice(0, 5).map(e => e[0] + ' x' + e[1]).join(', ');
      return { id: r.id, name: r.name, rows: [
        ['Online now', on.length ? on.map(m => m.name).join(', ') : 'nobody'], ['Known players', mem.length + ' (' + role('owner') + ' owner, ' + role('admin') + ' admin, ' + role('mod') + ' mod, ' + role('builder') + ' builder, ' + role('visitor') + ' visitor)'],
        ['Muted / banned', mem.filter(m => m.muted).length + ' / ' + (x.bans || []).length], ['Size', (i.w || '?') + ' x ' + (i.h || '?') + ' tiles'],
        ['Built', (bd.items || 0) + ' furniture, ' + (bd.edges || 0) + ' walls/edges, ' + (bd.rooms || 0) + ' rooms, ' + (bd.floors || 0) + ' floor tiles'], ['Most used furniture', top || '-'],
        ['State', [i.locked ? 'locked' : 'unlocked', i.frozen ? 'building frozen' : 'building open', i.wl ? 'list only' : 'anyone with access', i.night ? 'night' : 'day', i.weather ? 'weather: ' + i.weather : ''].filter(Boolean).join(', ')],
        ['Banned words', (i.words || []).length], ['Recent chat messages kept', (x.chat || []).length], ['Recent staff actions kept', (x.log || []).length], ['Last staff action', (x.log || [])[0] ? x.log[0].by + ' ' + x.log[0].a : '-'],
      ] };
    } catch (e) { return { id: r.id, name: r.name, rows: [['Summary', 'Could not read this world right now']] }; }
  }))).filter(Boolean);
  await R.setKv('ndig', now);
  await R.addNote({ kind: 'report', who: 'Server', text: (manual ? 'Report on request' : 'Full report') + ': ' + rooms.length + ' worlds, ' + pl + ' online, ' + ch.length + ' changes in ' + d.span + ' h', data: d });
}
async function maybeDigest(env) {
  const h = +(await reg(env).getKv('nper')); const hours = PERIODS.includes(h) ? h : 6; if (!hours) return;
  const last = +(await reg(env).getKv('ndig')) || 0; if (Date.now() - last >= hours * 3600000 - 300000) await buildDigest(env, hours, false);
}
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };
// The settings in force. The Owner Area is the only place that sets them: they live in the registry (and are synced to the owner's repo), and a brand-new server starts from the built-in DEFAULTS.
// Servers made before this change may still have the old vars (SERVER_NAME, SERVER_DESC, SERVER_CREATOR, SERVER_ADMINS, MAX_WORLDS, MAX_PER_PLAYER, ANNOUNCE) in their Worker:
// they are read ONCE, for every setting the owner has not saved yet, and copied into the registry. After that they are ignored.
const legacyVars = env => {
  const o = {}, has = k => env[k] != null && String(env[k]).trim() !== '', int = (k, lo, hi) => { const n = Number(String(env[k]).trim()); return has(k) && Number.isInteger(n) && n >= lo && n <= hi ? n : undefined; };
  if (has('SERVER_NAME') && cleanText(env.SERVER_NAME, 40).length >= 2) o.name = cleanText(env.SERVER_NAME, 40);
  if (env.SERVER_DESC != null) o.desc = cleanText(env.SERVER_DESC, 140);
  if (env.SERVER_CREATOR != null) o.creator = cleanText(env.SERVER_CREATOR, 40);
  if (env.SERVER_ADMINS != null) o.admins = cleanNames(env.SERVER_ADMINS).slice(0, MAX_ADMINS);
  if (env.ANNOUNCE != null && String(env.ANNOUNCE).trim() !== '') o.announce = String(env.ANNOUNCE).trim().toLowerCase() !== 'false';
  const mw = int('MAX_WORLDS', 1, 1000), mp = int('MAX_PER_PLAYER', 1, 100);
  if (mw !== undefined) o.maxWorlds = mw; if (mp !== undefined) o.maxPerPlayer = mp;
  return o;
};
const effCfg = async env => {
  let o = {};
  try {
    const R = reg(env); o = await R.getCfg();
    if (!o.seeded) { o = { ...legacyVars(env), ...o, seeded: true }; await R.setCfg(o); }   // first load: the old vars (if any) become the starting values, once
  } catch (e) { o = { ...legacyVars(env), ...o }; }
  const D = DEFAULTS;
  return {
    name: cleanText(o.name != null ? o.name : D.name, 40, D.name), desc: cleanText(o.desc != null ? o.desc : D.desc, 140, ''),
    creator: cleanText(o.creator != null ? o.creator : D.creator, 40, ''), admins: cleanNames(o.admins != null ? o.admins : D.admins).slice(0, MAX_ADMINS),
    announce: o.announce != null ? !!o.announce : D.announce, maxWorlds: o.maxWorlds != null ? o.maxWorlds : D.maxWorlds,
    maxPerPlayer: o.maxPerPlayer != null ? o.maxPerPlayer : D.maxPerPlayer, on: o.enabled !== false, set: o,
  };
};
const nameDesc = async env => { const c = await effCfg(env); return [c.name, c.desc]; };
// GitHub sync (see sync.js): the saved link to the owner's repo, or null when none is set up.
const ghOf = async (env, R) => {
  const g = await R.getGh(); if (!g || !g.repo || !g.token) return null; if (env.GITHUB_API) g.api = env.GITHUB_API;
  if (/(^|\/)wrangler\.jsonc$/.test(g.path || '')) { g.path = SETTINGS_PATH; g.snap = null; }   // servers linked before the settings moved: wrangler.jsonc holds no settings any more, use the settings file (made on the next save)
  return g;
};
const ghSave = (R, g) => { const o = { ...g }; delete o.api; return R.setGh(o); };
const ghView = g => g ? { repo: g.repo, branch: g.branch, path: g.path, backupRepo: g.backupRepo || '', auto: !!g.auto, hasToken: !!g.token, last: g.last || null, bkAt: g.bk ? g.bk.at || 0 : 0, bkMsg: g.bkMsg || '' } : { repo: '', branch: 'main', path: SETTINGS_PATH, backupRepo: '', auto: false, hasToken: false, last: null, bkAt: 0, bkMsg: '' };
const ghMsg = e => e instanceof GhError ? e.msg : 'The sync hit a problem. Try again in a moment.';
// the 2-hourly job: pick up changes made to the settings file in the repo, and (if asked) back up some worlds
async function cronSync(env) {
  const R = reg(env), g = await ghOf(env, R); if (!g) return;
  try {
    const c = await effCfg(env), rooms = await R.all(), pr = await pullSettings(g, rooms.length);
    if (pr.changed) await R.setCfg({ ...c.set, ...pr.changed });
    g.last = { t: Date.now(), ok: true, msg: pr.msg };
    if (g.auto) { const bk = await backupWorlds(g, rooms.map(r => r.id), id => env.ROOM.get(env.ROOM.idFromName(id)).adminAct({ a: 'export' }), 10); g.bkMsg = bk.msg; }
  } catch (e) { g.last = { t: Date.now(), ok: false, msg: ghMsg(e) }; }
  await ghSave(R, g);
}
const OFF_MSG = 'This server is switched off right now. Try again later.';

async function announce(env, host, force) {
  const c = await effCfg(env);
  if (!c.announce || !c.on || !host || /^(localhost|127\.)/.test(host)) return false;
  const r = reg(env), a = await r.announceInfo();
  if (!a.public) return false;
  if (!force && Date.now() - a.last < 90 * 60 * 1000) return false;
  try {
    const res = await fetch(TOPIC, { method: 'POST', body: JSON.stringify({ k: 'bhs', h: host, n: cleanText(c.name, 40, host) }) });
    if (res.ok) { await r.markAnnounced(); return true; }
  } catch (e) { /* the browser still works with saved servers */ }
  return false;
}

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = (host, name, desc, iv) => STATUS_HTML.replaceAll('{{ICONS}}', iv ? '<link rel="icon" href="/favicon.png?v=' + iv + '" type="image/png"><link rel="shortcut icon" href="/favicon.ico?v=' + iv + '"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=' + iv + '">' : '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="shortcut icon" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">').replaceAll('{{OGIMG}}', iv ? 'https://' + esc(host) + '/icon.png?v=' + iv : '/logo.png').replaceAll('{{HOST}}', esc(host)).replaceAll('{{NAME}}', esc(name)).replaceAll('{{DESC}}', esc(desc)).replaceAll('{{LOGO_JS}}', LOGO_SVG).replaceAll('{{CV}}', esc(CV));

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname.replace(/\/+$/, '') || '/', host = url.host;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    try {
      if (path === '/ws' || path.startsWith('/ws/')) {
        const id = (path.split('/')[2] || '').toUpperCase();
        if (request.headers.get('Upgrade') !== 'websocket') return fail('ws', 'Expected a WebSocket connection', 426);
        if (!(await effCfg(env)).on) {   // the owner switched the server off: answer inside the socket so the game can show why
          const pair = new WebSocketPair(), [c, s] = Object.values(pair); s.accept();
          s.send(JSON.stringify({ t: 'err', code: 'off', msg: OFF_MSG })); s.close(4011, 'off');
          return new Response(null, { status: 101, webSocket: c });
        }
        if (!ROOM_RE.test(id) || !(await reg(env).get(id))) {            // a pretend world: answer inside the socket so the game can show why
          const pair = new WebSocketPair(), [c, s] = Object.values(pair); s.accept();
          s.send(JSON.stringify({ t: 'err', code: 'gone', msg: 'That world does not exist on this server' })); s.close(4010, 'gone');
          return new Response(null, { status: 101, webSocket: c });
        }
        return env.ROOM.get(env.ROOM.idFromName(id)).fetch(request);
      }
      if (path === '/favicon.png' || path === '/favicon.ico' || path === '/icon.png' || path === '/apple-touch-icon.png') {   // the server's own favicon, if the admins set one
        const d = await reg(env).getKv('icon:srv'), m = d && /^data:(image\/(?:webp|png));base64,(.+)$/.exec(d);
        if (m) { const bin = atob(m[2]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new Response(bytes, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=86400', ...cors() } }); }
      }
      if (path === '/favicon.svg' || path === '/favicon.ico') return new Response(FAVICON_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400', ...cors() } });
      if (path === '/apple-touch-icon.png' || path === '/logo.png') { const b = atob(path === '/logo.png' ? OG_PNG_B64 : APPLE_PNG_B64); return new Response(Uint8Array.from(b, c => c.charCodeAt(0)), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400', ...cors() } }); }
      if (path === '/') return new Response(page(host, ...(await nameDesc(env)), +(await reg(env).getKv('iconv:srv')) || 0), { headers: { 'content-type': 'text/html; charset=utf-8', ...cors() } });
      if (path === '/api/mine' && request.method === 'POST') {   // the worlds this player made here, private ones too (their key proves it)
        let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
        if (!b || typeof b.key !== 'string' || !KEY_RE.test(b.key)) return fail('key', 'Your player key is not valid');
        return json({ rooms: await reg(env).mine(await sha256hex(b.key)) });
      }
      const tx = /^\/tex\/([A-Za-z0-9]+)\/([^/]+)\/([^/]+)\.svg$/.exec(path);   // a world's custom furniture art, same for every player
      if (tx && request.method === 'GET') {
        const id = tx[1].toUpperCase(); let ty = '', co = ''; try { ty = decodeURIComponent(tx[2]); co = decodeURIComponent(tx[3]); } catch (e) { return fail('gone', 'No such texture', 404); }
        if (!ROOM_RE.test(id)) return fail('gone', 'No such texture', 404);
        const f = await env.ROOM.get(env.ROOM.idFromName(id)).texGet(ty, co); if (!f) return fail('gone', 'No such texture', 404);
        return new Response(f.svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox", ...cors() } });
      }
      const mm = /^\/api\/music\/([A-Za-z0-9]+)$/.exec(path);
      if (mm && request.method === 'GET') {
        const id = mm[1].toUpperCase(); if (!ROOM_RE.test(id) || !(await reg(env).get(id))) return fail('gone', 'That world does not exist on this server', 404);
        const f = await env.ROOM.get(env.ROOM.idFromName(id)).musicGet(); if (!f) return fail('nomusic', 'This world has no music', 404);
        const d = f.data, n = d.length, h = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400', etag: '"' + f.v + '"', ...cors() }, rg = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
        if (rg && (rg[1] || rg[2])) { const a = rg[1] ? +rg[1] : n - +rg[2], z = rg[1] && rg[2] ? Math.min(+rg[2], n - 1) : n - 1; if (a > z || a >= n || a < 0) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + n } }); return new Response(d.slice(a, z + 1), { status: 206, headers: { ...h, 'content-range': 'bytes ' + a + '-' + z + '/' + n, 'content-length': String(z - a + 1) } }); }
        return new Response(d, { headers: { ...h, 'content-length': String(n) } });
      }
      if (path === '/api/v1' || path.startsWith('/api/v1/')) return await publicApi(request, env, url, path, reg(env), (await effCfg(env)).on, (kind, text, id, wname) => note(env, kind, 'API', text, id, wname), b => worldZip(env, b, reg(env), i => env.ROOM.get(env.ROOM.idFromName(i))));
      if (path === '/api/admin' && request.method === 'POST') return await adminApi(request, env, host);
      if (path === '/api/recover' && request.method === 'POST') return await recover(request, env, host);
      if (path === '/api/ping') return json({ t: Date.now() });
      if (path === '/api/plugins' && request.method === 'GET') {   // the world's scripts and the stamp a player sends back after allowing them
        const id = String(url.searchParams.get('room') || '').toUpperCase(), on = (await effCfg(env)).on;
        return json({ plugins: on ? await reg(env).pluginActive(id) : [], stamp: on ? await reg(env).pluginStamp(id) : '' });
      }
      if (path === '/api/contact' && request.method === 'POST') return await contactSubmit(request, env);
      if (path === '/api/reviews' && request.method === 'GET') return await reviewsGet(request, env, url);
      if (path === '/api/reviews' && request.method === 'POST') return await reviewsPost(request, env);
      if (path === '/api/reviews/delete' && request.method === 'POST') return await reviewsDelete(request, env);
      if (path === '/api/contact/check' && request.method === 'POST') return await contactCheck(request, env);
      if (path === '/api/icon') {   // a public world's favicon
        const R = reg(env), id = String(url.searchParams.get('w') || '').toUpperCase(); if (!ROOM_RE.test(id)) return new Response('Not found', { status: 404 });
        const w = await R.get(id); if (!w || !w.public) return new Response('Not found', { status: 404 });
        const d = await R.getKv('icon:' + id), m = d && /^data:(image\/(?:webp|png));base64,(.+)$/.exec(d); if (!m) return new Response('Not found', { status: 404 });
        const bin = atob(m[2]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (path === '/api/shot') {   // a server or public-world screenshot (private worlds never show theirs here)
        const R = reg(env), sc = shotScope(url.searchParams.get('s')), u = String(url.searchParams.get('u') || '');
        if (!sc || !/^[a-z0-9]{6,24}$/.test(u)) return new Response('Not found', { status: 404 });
        if (sc !== 'srv') { const w = await R.get(sc); if (!w || !w.public) return new Response('Not found', { status: 404 }); }
        const d = await R.getKv('shot:' + sc + ':' + u), m = d && /^data:(image\/(?:webp|jpeg|png));base64,(.+)$/.exec(d); if (!m) return new Response('Not found', { status: 404 });
        const bin = atob(m[2]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (path === '/api/status') {
        ctx.waitUntil(reg(env).seenHost(host));
        const c = await effCfg(env), t0 = Date.now(), o = await reg(env).overview(url.searchParams.get('range') === '7d' ? 168 : 24), db = Date.now() - t0;
        const creator = c.creator || cleanText(o.creator, 40, ''), admins = c.admins;   // no creator saved: the owner of the oldest world is shown
        return json({ name: c.name, desc: c.desc, off: !c.on, cv: CV, creator, admins: admins.length ? admins : (creator ? [creator] : []),
          now: o.now, since: o.since, step: o.step, start: o.start, worlds: o.worlds, public: o.public, players: o.players, maxWorlds: c.maxWorlds, peak: o.peak, ev: o.ev, db,
          cform: await (async () => { const cs = await getCset(reg(env)); return { req: cs.req, maxLen: cs.maxLen }; })(),
          rooms: await Promise.all(o.rooms.map(async r => ({ id: r.id, name: r.name, desc: r.desc, owner: r.owner, players: r.players, max: r.max, locked: r.locked, shots: shotUrls(r.id, await shotUids(reg(env), r.id)), icon: ((await reg(env).getKv('iconv:' + r.id)) ? '/api/icon?w=' + r.id + '&v=' + (await reg(env).getKv('iconv:' + r.id)) : '') }))), note: await getSnote(env),
          shots: shotUrls('srv', await shotUids(reg(env), 'srv')), contact: await getContact(reg(env)) });
      }
      if (path === '/api/info') {
        ctx.waitUntil(reg(env).seenHost(host));
        const st = await reg(env).stats(), c = await effCfg(env);
        return json({ blockhaven: 1, proto: PROTO, cv: CV, name: c.name, off: !c.on, worlds: st.worlds, players: st.players, maxWorlds: c.maxWorlds, needsKey: !!env.CREATE_KEY });
      }
      if (path === '/api/widget') {   // one flat JSON of plain values for home-screen widgets: they cannot read lists, so the history is squeezed into 20 comma separated numbers
        const c = await effCfg(env), t0 = Date.now(), o = await reg(env).overview(24), db = Date.now() - t0;
        const squeeze = (a, f) => { const k = a.length / 20, out = []; for (let i = 0; i < 20; i++) { const part = a.slice(Math.round(i * k), Math.round((i + 1) * k)).filter(v => v != null); out.push(part.length ? f(part) : 0); } return out.join(','); };
        const w = { name: c.name, off: !c.on, cv: CV, players: o.players, worlds: o.worlds, public: o.public, maxWorlds: c.maxWorlds, db,
          peak: Math.max(0, ...o.peak.filter(v => v != null)), ps: squeeze(o.peak, p => Math.max(...p)), as: squeeze(o.ev, p => p.reduce((x, y) => x + y, 0)) };
        for (let i = 0; i < 4; i++) { const r = o.rooms[i]; w['r' + (i + 1)] = r ? cleanText(r.name, 22, 'World') + '\t' + r.players + '\t' + r.max + '\t' + (r.locked ? 1 : 0) : ''; }
        return json(w);
      }
      if (path === '/api/widget/join') {   // the widget's tap: the busiest public world that still has room, else just the game
        const c = await effCfg(env), rs = c.on ? await reg(env).list() : [], r = rs.find(x => !x.locked && x.players < x.max) || rs.find(x => !x.locked);
        return new Response(null, { status: 302, headers: { location: 'https://mahi902.github.io/Blockhaven/' + (r ? 'invite.html?join=' + r.id + '@' + host : 'play.html'), 'cache-control': 'no-store', ...cors() } });
      }
      if (path === '/api/rooms' && request.method === 'GET') { ctx.waitUntil(reg(env).seenHost(host)); const c = await effCfg(env); return json({ rooms: c.on ? await reg(env).list() : [], off: !c.on }); }
      if (path === '/api/rooms' && request.method === 'POST') return await createRoom(request, env, ctx, host);
      const m = /^\/api\/room\/([A-Za-z0-9]+)$/.exec(path);
      if (m && request.method === 'GET') {
        const id = m[1].toUpperCase(), row = ROOM_RE.test(id) ? await reg(env).get(id) : null;
        if (!row) return fail('gone', 'That world does not exist on this server', 404);
        return json({ ...row, needsInvite: !row.public, cv: CV });
      }
      return fail('nf', 'Not found', 404);
    } catch (e) { console.error(e && e.stack || e); return fail('server', 'The server hit a problem. Try again in a moment.', 500); }
  },
  async scheduled(event, env, ctx) {
    const a = await reg(env).announceInfo();
    ctx.waitUntil(announce(env, a.host, true));
    ctx.waitUntil(cronSync(env));
    ctx.waitUntil(maybeDigest(env));
  },
};

// Server operator tools (the status page's admin box). Only works if ADMIN_KEY is set as a secret on the Worker.
async function adminApi(request, env, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!env.ADMIN_KEY) return fail('denied', 'Wrong admin key', 403)   // same answer as a wrong key, so visitors learn nothing about the setup;
  if (!b || typeof b.adminKey !== 'string' || (await sha256hex(b.adminKey)) !== (await sha256hex(String(env.ADMIN_KEY)))) return fail('denied', 'Wrong admin key', 403);
  const R = reg(env), c = await effCfg(env);
  const room = id => env.ROOM.get(env.ROOM.idFromName(id));
  if (b.action === 'srvcfg' || b.action === 'srvset' || /^gh(cfg|save|pull|backup|off)$/.test(String(b.action))) return await ownerArea(env, b, R, room, c);   // the Owner Area: server name, description, announcements, limits and the mega switch
  if (/^(plist|padd|pon|pdel|popt|phist|phclear|wzx|wzi)$/.test(String(b.action))) {   // scripts, plugins and whole-world zips: the server owner only
    const e = await ownerCheck(env, b); if (e) return e;
    return b.action[0] === 'p' ? await pluginArea(env, b, R) : await worldZip(env, b, R, room);
  }
  if (/^(akeys|akadd|akdel)$/.test(String(b.action))) {   // a world's API keys: the server owner only
    return (await ownerCheck(env, b)) || await keyAdmin(b, R, (kind, text, id, wname) => note(env, kind, 'Server owner', text, id, wname));
  }
  if (b.action === 'create') {
    if (!c.on) return fail('off', OFF_MSG, 503);   // make a world from the admin panel: needs the world creation key too. The world has no owner device yet: claim it with a recovery key.
    if (!env.CREATE_KEY) return fail('closed', 'World creation is turned off on this server. The server owner needs to set the secret CREATE_KEY.', 403);
    if (typeof b.createKey !== 'string' || (await sha256hex(b.createKey)) !== (await sha256hex(String(env.CREATE_KEY)))) return fail('needkey', 'Wrong world creation key', 403);
    const name = cleanText(b.name, 40), desc = cleanText(b.desc, 140); if (name.length < 2) return fail('name', 'Give the world a name (at least 2 letters)');
    const max = Math.min(50, Math.max(2, Number.isInteger(b.max) ? b.max : 10)), defaultRole = b.defaultRole === 'visitor' ? 'visitor' : 'builder', ownerName = cleanText(b.ownerName, 16, 'Server');
    const { world: build, scripts } = splitScripts(b.world);   // scripts in the file need the server owner key, like every other script change
    if (scripts && scripts.length && b.ownerKey) { const e = await ownerCheck(env, b); if (e) return e; }
    b.world = build;
    if (typeof b.world === 'string' && b.world.length > 3000000) return fail('big', 'That world is too big to upload');
    let id = ''; for (let i = 0; i < 6; i++) { id = randomId(); if (!(await R.get(id))) break; id = ''; }
    if (!id) return fail('server', 'Could not pick a world id. Try again.', 500);
    const okh = await sha256hex('server-made:' + id + ':' + crypto.randomUUID());   // nobody holds this key, so the world is unclaimed until a recovery key is used
    const rs = await R.reserve({ id, name, desc, pub: !!b.public, max, owner: ownerName, okh, defaultRole }, c.maxWorlds, c.maxPerPlayer);
    if (!rs.ok) return fail(rs.error, rs.msg, 409);
    let res; try { res = await room(id).create({ id, name, desc, public: !!b.public, max, defaultRole, ownerKh: okh, ownerName, world: typeof b.world === 'string' ? b.world : null }); } catch (e) { await R.remove(id); throw e; }
    if (!res.ok) { await R.remove(id); return fail('server', 'Could not make the world', 500); }
    if (scripts && b.ownerKey) await R.scriptsReplace(id, cleanScripts(scripts));
    await note(env, 'world', 'Server admin', 'World created: ' + name + (b.public ? ' (public)' : ' (private)'), id, name);
    return json({ ok: true, id, name, invite: res.invite, kept: res.kept, dropped: res.dropped });
  }
  if (b.action === 'shots' || b.action === 'shotadd' || b.action === 'shotdel') {   // screenshots: up to 10 for the server and up to 10 per world
    const sc = shotScope(b.scope); if (!sc) return fail('bad', 'That request was not understood');
    if (sc !== 'srv' && !(await R.get(sc))) return fail('gone', 'That world does not exist', 404);
    let l = await shotUids(R, sc);
    if (b.action === 'shotadd') {
      if (l.length >= SHOT_MAX) return fail('full', 'Up to ' + SHOT_MAX + ' screenshots are allowed here. Delete one first.');
      const img = String(b.img || ''); if (!SHOT_RE.test(img)) return fail('bad', 'That is not a usable image');
      if (img.length > SHOT_BYTES) return fail('big', 'That image is too big. Try a smaller one.');
      const u = crypto.randomUUID().replace(/-/g, '').slice(0, 12); await R.setKv('shot:' + sc + ':' + u, img); l.push(u); await R.setKv('shots:' + sc, JSON.stringify(l));
      await note(env, 'server', 'Server admin', 'Screenshot added to ' + (sc === 'srv' ? 'the server' : 'a world'), sc === 'srv' ? undefined : sc);
    } else if (b.action === 'shotdel') {
      const u = String(b.u || ''); if (l.includes(u)) { l = l.filter(v => v !== u); await R.setKv('shots:' + sc, JSON.stringify(l)); await R.setKv('shot:' + sc + ':' + u, ''); }
    }
    const shots = []; for (const u of l) shots.push({ u, d: (await R.getKv('shot:' + sc + ':' + u)) || '' });
    return json({ ok: true, shots, max: SHOT_MAX });
  }
  if (b.action === 'iconset' || b.action === 'icondel' || b.action === 'wicons') {   // a world favicon: square image, kept small
    if (b.action === 'wicons') { const m = {}; for (const r of await R.all()) { const d = await R.getKv('icon:' + r.id); if (d) m[r.id] = d; } const sd = await R.getKv('icon:srv'); if (sd) m.srv = sd; return json({ icons: m }); }
    const srv = b.id === 'srv', id = srv ? 'srv' : String(b.id || '').toUpperCase(); if (!srv && (!ROOM_RE.test(id) || !(await R.get(id)))) return fail('gone', 'That world does not exist', 404);   // 'srv' is the server's own favicon
    const what = srv ? 'Server favicon' : 'World favicon', wid = srv ? undefined : id;
    if (b.action === 'icondel') { await R.setKv('icon:' + id, ''); await R.setKv('iconv:' + id, ''); await note(env, 'server', 'Server admin', what + ' removed', wid); return json({ ok: true }); }
    const img = String(b.img || ''); if (!ICON_RE.test(img)) return fail('bad', 'That is not a usable image'); if (img.length > (srv ? 300000 : ICON_BYTES)) return fail('big', 'That image is too big');
    const v = Date.now(); await R.setKv('icon:' + id, img); await R.setKv('iconv:' + id, v); await note(env, 'server', 'Server admin', what + ' set', wid);
    return json({ ok: true, v });
  }
  if (b.action === 'cget') return json(await getCset(R));
  if (b.action === 'cset') {   // what the contact form asks for, and how much a sender may send per day
    const q = b.req && typeof b.req === 'object' ? b.req : {}, maxLen = Number(b.maxLen), perDay = Number(b.perDay);
    if (!Number.isInteger(maxLen) || maxLen < 100 || maxLen > 2000) return fail('bad', 'The message limit must be from 100 to 2000 characters'); if (!Number.isInteger(perDay) || perDay < 1 || perDay > 100) return fail('bad', 'Messages per sender per day must be from 1 to 100');
    const v = { req: { name: q.name === true, email: q.email === true, phone: q.phone === true, ver: q.ver === true }, maxLen, perDay }; await R.setKv('cset', JSON.stringify(v)); await note(env, 'server', 'Server admin', 'Contact form settings changed'); return json({ ok: true, ...(await getCset(R)) });
  }
  if (b.action === 'cmsgs') { const d = b.dest === 'srv' || b.dest === 'all' ? b.dest : String(b.dest || '').toUpperCase(); if (d !== 'srv' && d !== 'all' && !ROOM_RE.test(d)) return fail('bad', 'That request was not understood'); return json({ msgs: await R.contacts(d) }); }
  if (b.action === 'rvlist') { const st = await R.reviewStats(); return json({ ...st, items: await R.reviewPage(0, 500) }); }
  if (b.action === 'rvdel') { const id = Number(b.id); if (!Number.isInteger(id)) return fail('bad', 'That request was not understood'); await R.reviewDelId(id); return json({ ok: true }); }
  if (b.action === 'rvreply') {
    const id = Number(b.id), text = String(b.text == null ? '' : b.text).replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, 500);
    if (!Number.isInteger(id) || !(await R.reviewById(id))) return fail('gone', 'That review no longer exists', 404); if (!text) return fail('empty', 'Write a reply first');
    await R.reviewReply(id, text, cleanText(b.by, 40, 'Server admin')); return json({ ok: true });
  }
  if (b.action === 'cdel') { const id = Number(b.id); if (!Number.isInteger(id)) return fail('bad', 'That request was not understood'); await R.delContact(id); return json({ ok: true }); }
  if (b.action === 'creply') {
    const id = Number(b.id), text = String(b.text == null ? '' : b.text).replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, 1000);
    if (!Number.isInteger(id) || !(await R.contact(id))) return fail('gone', 'That message no longer exists', 404); if (text.length < 1) return fail('empty', 'Write a reply first');
    await R.replyContact(id, text, cleanText(b.by, 40, 'Server admin')); return json({ ok: true });
  }
  if (b.action === 'contactget') return json(await getContact(R));
  if (b.action === 'contactset') {   // up to 3 phone numbers, 3 emails and 3 links
    const pick = (v, re, name) => { const a = (Array.isArray(v) ? v : []).map(s => String(s || '').trim()).filter(Boolean); if (a.length > 3) return { e: 'Give at most 3 ' + name + '.' }; for (const s of a) if (s.length > 120 || !re.test(s)) return { e: 'This ' + name.replace(/s$/, '') + ' does not look right: ' + s.slice(0, 40) }; return { a }; };
    const p = pick(b.phones, /^\+?[0-9][0-9 ()\-.]{4,24}$/, 'phone numbers'), m = pick(b.emails, /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/, 'emails'), w = pick(b.links, /^https?:\/\/[^\s<>"']+$/i, 'links');
    if (p.e || m.e || w.e) return fail('bad', p.e || m.e || w.e);
    await R.setKv('contact', JSON.stringify({ phones: p.a, emails: m.a, links: w.a })); await note(env, 'server', 'Server admin', 'Contact information updated');
    return json({ ok: true, phones: p.a, emails: m.a, links: w.a });
  }
  if (b.action === 'snote') return json({ note: await getSnote(env), now: Date.now() });
  if (b.action === 'snoteset') {   // only one note at a time: posting over a live one needs replace:true (the panel asks first)
    const md = String(b.md == null ? '' : b.md).replace(/\r/g, '').slice(0, SNOTE_MAX); if (md.trim().length < 1) return fail('empty', 'Write something first');
    const hrs = Number(b.hours); if (!(hrs === 0 || (hrs > 0 && hrs <= 8760))) return fail('bad', 'Pick how long the note stays up, or choose until deleted');
    const old = await getSnote(env); if (old && b.replace !== true) return fail('exists', 'A server note is already posted. Delete it first or confirm replacing it.', 409);
    const t = Date.now(), n = { md, by: cleanText(b.by, 40, 'Server admin'), t, until: hrs ? t + Math.round(hrs * 3600000) : null };
    await R.setKv('snote', JSON.stringify(n)); await note(env, 'server', n.by, (old ? 'Server note replaced' : 'Server note posted') + (n.until ? ' for ' + hrs + ' h' : ' until deleted'));
    return json({ ok: true, note: n });
  }
  if (b.action === 'snotedel') { const old = await getSnote(env); await R.setKv('snote', ''); if (old) await note(env, 'server', 'Server admin', 'Server note deleted'); return json({ ok: true }); }
  if (b.action === 'notes') {   // the notification feed (every admin and owner can read it)
    const since = Number.isInteger(b.since) ? b.since : 0, per = +(await R.getKv('nper')), last = +(await R.getKv('ndig')) || 0, hours = PERIODS.includes(per) ? per : 6;
    return json({ notes: await R.notes(since, since ? 200 : 300), latest: await R.lastNote(), period: hours, periods: PERIODS, nextReport: hours && last ? last + hours * 3600000 : null, now: Date.now() });
  }
  if (b.action === 'noteper') { const h = Number(b.hours); if (!PERIODS.includes(h)) return fail('bad', 'Pick one of: ' + PERIODS.join(', ')); await R.setKv('nper', h); await note(env, 'server', 'Admin', 'Report period set to ' + (h ? 'every ' + h + ' hours' : 'off')); return json({ ok: true, period: h }); }
  if (b.action === 'notereport') { await buildDigest(env, 2, true); return json({ ok: true }); }
  if (b.action === 'ownercheck') { const e = await ownerCheck(env, b); return e || json({ ok: true }); }   // just checks the server owner key (the admin panel's gate)
  if (b.action === 'ui') return json({ html: ADMIN_HTML.replaceAll('{{HOST}}', esc(host)).replaceAll('{{NAME}}', esc(c.name)).replaceAll('{{LOGO}}', LOGO_SVG).replaceAll('{{CV}}', esc(CV)) });
  if (b.action === 'search') {   // global admin search across every world
    const q = String(b.q == null ? '' : b.q).trim().toLowerCase().slice(0, 60); if (q.length < 2) return json({ results: [] });
    const rooms = await R.all(), has = t => String(t == null ? '' : t).toLowerCase().indexOf(q) >= 0;
    const results = (await Promise.all(rooms.map(async r => {
      const hits = []; if (has(r.name)) hits.push({ kind: 'World', tab: 'players', text: r.name, sub: r.id }); if (has(r.desc)) hits.push({ kind: 'Description', tab: 'settings', text: r.desc }); if (has(r.owner)) hits.push({ kind: 'Owner', tab: 'players', text: r.owner }); if (has(r.id) && !has(r.name)) hits.push({ kind: 'World id', tab: 'players', text: r.id });
      try { for (const h of await room(r.id).adminSearch(q)) hits.push(h); } catch (e) { /* skip */ }
      return hits.length ? { id: r.id, name: r.name, players: r.players, max: r.max, hits } : null;
    }))).filter(Boolean);
    const sh = []; try { for (const h of await R.adminSearch(q)) sh.push(h); } catch (e) { /* skip */ }
    try { const sn = await getSnote(env); if (sn && has(JSON.stringify(sn))) sh.push({ kind: 'Server note', go: 'home', text: String(sn.text || sn.msg || '').slice(0, 160), sub: '' }); } catch (e) { /* skip */ }
    { const c0 = await effCfg(env); if (has(c0.name) || has(c0.desc)) sh.push({ kind: 'Server', go: 'home', text: String(c0.name || ''), sub: String(c0.desc || '').slice(0, 160) }); }
    return json({ results, server: sh });
  }
  if (b.action === 'world' || b.action === 'act' || b.action === 'map' || b.action === 'live' || b.action === 'apilog' || b.action === 'scriptlog') {
    const id = String(b.id || '').toUpperCase(); if (!ROOM_RE.test(id) || !(await R.get(id))) return fail('gone', 'That world does not exist', 404);
    if (b.action === 'world') { const d = await room(id).adminDetail(); if (d) d.emoteCatalog = await emoteCatalog(env); return d ? json(d) : fail('gone', 'That world does not exist', 404); }
    if (b.action === 'apilog') return json({ list: await R.apiLogList(id) });
    if (b.action === 'scriptlog') return json({ list: await room(id).scriptHistory() });
    if (b.action === 'map' || b.action === 'live') { const d = b.action === 'map' ? await room(id).adminMap() : await room(id).adminLive(); return d ? json(d) : fail('gone', 'That world does not exist', 404); }
    const p = b.p && typeof b.p === 'object' ? b.p : {};
    delete p.ownerOk; delete p._by; if (env.OWNER_KEY && typeof b.ownerKey === 'string' && b.ownerKey && (await sha256hex(b.ownerKey)) === (await sha256hex(String(env.OWNER_KEY)))) p.ownerOk = true;   // lets a world shrink
    if (OWNER_ACTS.includes(String(p.a))) { const e = await ownerCheck(env, b); if (e) return e; }
    if (p.a === 'import' && typeof p.world === 'string') return json(await importWorld(p, id, R, room(id), true));   // the owner key was checked above
    const res = await room(id).adminAct(p);
    if (p.a === 'export' && res.ok && p.ownerOk) res.world = JSON.stringify({ ...JSON.parse(res.world), scripts: await R.scriptsExport(id) });   // scripts go with the server owner key only
    return json(res);
  }
  if (b.action === 'say') {   // a message to one world, or to every world with id "*"
    const text = cleanText(b.text, 200); if (!text) return fail('text', 'Write a message first');
    const ids = b.id === '*' ? (await R.all()).map(r => r.id) : [String(b.id || '').toUpperCase()].filter(i => ROOM_RE.test(i));
    await note(env, 'message', 'Server admin', 'Message to ' + (b.id === '*' ? 'every world' : 'one world') + ': ' + text);
    let worlds = 0; for (const id of ids) { try { const r = await room(id).adminAct({ a: 'say', text }); if (r && r.ok) worlds++; } catch (e) { /* skip */ } }
    return json({ ok: true, worlds });
  }
  if (b.action === 'delete') {
    const oe = await ownerCheck(env, b); if (oe) return oe;
    const id = String(b.id || '').toUpperCase(); if (!ROOM_RE.test(id) || !(await R.get(id))) return fail('gone', 'That world does not exist', 404);
    const gone = await R.get(id); await note(env, 'danger', 'Server owner', 'World deleted: ' + (gone ? gone.name : id), id, gone ? gone.name : '');
    try { await env.ROOM.get(env.ROOM.idFromName(id)).destroy(); } catch (e) { /* the index entry still goes */ }
    await R.remove(id); return json({ ok: true });
  }
  if (b.action === 'recovery') {
    // Makes a one-time recovery key for ONE world. Whoever uses it (in the game) gets the chosen role in that world. Needs the OWNER_KEY secret too,
    // so a server admin alone can never take over a world. Only the key's hash is stored; it works once and expires after 24 hours.
    if (!env.OWNER_KEY) return fail('noowner', 'Recovery keys are off. The server owner needs to add the secret OWNER_KEY to this Worker to turn them on.', 403);
    if (typeof b.ownerKey !== 'string' || (await sha256hex(b.ownerKey)) !== (await sha256hex(String(env.OWNER_KEY)))) return fail('denied', 'Wrong server owner key', 403);
    const id = String(b.id || '').toUpperCase(), role = b.role === 'owner' ? 'owner' : 'admin';
    if (!ROOM_RE.test(id) || !(await R.get(id))) return fail('gone', 'That world does not exist', 404);
    const key = newRecoveryKey(), expires = Date.now() + Math.min(RECOVERY_MS, num(env.RECOVERY_TTL_MS, RECOVERY_MS));   // RECOVERY_TTL_MS can only shorten the 24 hours (used by tests)
    await R.addRecovery(await sha256hex(normRecovery(key)), id, role, expires);
    await note(env, 'key', 'Server owner', 'Recovery key made for a ' + role, id);
    return json({ ok: true, recoveryKey: key, role, world: id, host, expires });
  }
  const rooms = await R.all(), out = [];
  for (const r of rooms) { let invite = null; try { invite = await env.ROOM.get(env.ROOM.idFromName(r.id)).adminInvite(); } catch (e) { /* skip */ } out.push({ ...r, invite, iv: +(await R.getKv('iconv:' + r.id)) || 0 }); }
  const an = await R.announceInfo(), T2 = 2 * 60 * 60 * 1000, nowT = Date.now();   // the cron runs on every even hour (UTC)
  return json({ rooms: out, announce: { next: (Math.floor(nowT / T2) + 1) * T2, last: an.last || 0, on: c.announce && c.on, now: nowT } });
}

// The Owner Area (needs the server owner key on top of the admin key). Reads or changes the settings the server owner may change while it runs.
async function ownerArea(env, b, R, room, c) {
  const bad = await ownerCheck(env, b), isOwner = !bad;   // server settings are for every admin; the mega switch, resetting and GitHub sync need the owner key
  if (bad && (String(b.action).startsWith('gh') || b.reset === true || b.enabled !== undefined || b.creator !== undefined || b.admins !== undefined)) return bad;
  const rooms = await R.all(), cnt = rooms.length;
  const view = cf => ({ name: cf.name, desc: cf.desc, creator: cf.creator, admins: cf.admins, announce: cf.announce, maxWorlds: cf.maxWorlds, maxPerPlayer: cf.maxPerPlayer, on: cf.on, worlds: cnt, def: DEFAULTS });
  if (b.action === 'srvcfg') return json({ ...view(c), owner: isOwner, gh: isOwner ? ghView(await ghOf(env, R)) : null });
  if (String(b.action).startsWith('gh')) return await ghArea(env, b, R, room, c, cnt);
  let o = { ...c.set };
  if (b.reset === true) { const en = o.enabled; o = { seeded: true }; if (en !== undefined) o.enabled = en; }   // back to the built-in defaults (the mega switch is left alone)
  else {
    if (b.name !== undefined) { const v = cleanText(b.name, 40); if (v.length < 2) return fail('name', 'Give the server a name (at least 2 letters)'); o.name = v; }
    if (b.desc !== undefined) o.desc = cleanText(b.desc, 140);
    if (b.creator !== undefined) o.creator = cleanText(b.creator, 40);
    if (b.admins !== undefined) { if (!Array.isArray(b.admins) && typeof b.admins !== 'string') return fail('bad', 'That request was not understood'); const l = cleanNames(b.admins); if (l.length > MAX_ADMINS) return fail('admins', 'List ' + MAX_ADMINS + ' server admins at most (separated by commas).'); o.admins = l; }
    if (b.announce !== undefined) { if (typeof b.announce !== 'boolean') return fail('bad', 'That request was not understood'); o.announce = b.announce; }
    if (b.maxWorlds !== undefined) {
      const lo = Math.max(1, cnt);
      if (!Number.isInteger(b.maxWorlds) || b.maxWorlds < lo || b.maxWorlds > 1000) return fail('maxworlds', 'Most worlds must be a number from ' + lo + ' to 1000. This server has ' + cnt + ' world' + (cnt === 1 ? '' : 's') + ' right now.');
      o.maxWorlds = b.maxWorlds;
    }
    if (b.maxPerPlayer !== undefined) { if (!Number.isInteger(b.maxPerPlayer) || b.maxPerPlayer < 1 || b.maxPerPlayer > 100) return fail('maxper', 'Most worlds per player must be a number from 1 to 100'); o.maxPerPlayer = b.maxPerPlayer; }
    if (b.enabled !== undefined) { if (typeof b.enabled !== 'boolean') return fail('bad', 'That request was not understood'); o.enabled = b.enabled; }
  }
  await R.setCfg(o);
  { const ks = ['name', 'desc', 'creator', 'admins', 'announce', 'maxWorlds', 'maxPerPlayer', 'enabled'].filter(k => b[k] !== undefined); if (b.reset === true || ks.length) await note(env, 'server', 'Server owner', b.reset === true ? 'Server settings reset to the defaults' : 'Server settings changed: ' + ks.join(', ')); }
  const c2 = await effCfg(env), out = view(c2); let g = await ghOf(env, R);
  if (g && (b.reset === true || ['name', 'desc', 'creator', 'admins', 'announce', 'maxWorlds', 'maxPerPlayer'].some(k => b[k] !== undefined))) {   // server -> repo
    try { const m = await pushSettings(g, c2); g.last = { t: Date.now(), ok: true, msg: m }; out.sync = { ok: true, msg: m }; }
    catch (e) { g.last = { t: Date.now(), ok: false, msg: ghMsg(e) }; out.sync = { ok: false, msg: ghMsg(e) }; }
    await ghSave(R, g);
  }
  out.owner = isOwner; if (isOwner) out.gh = ghView(g);
  if (c.on && o.enabled === false) for (const r of rooms) { try { await room(r.id).shutdown(); } catch (e) { /* that world is already quiet */ } }   // the mega switch: everybody out
  return json(out);
}

async function ghArea(env, b, R, room, c, cnt) {
  let g = await ghOf(env, R); const cur = await R.getGh();
  const done = (extra = {}) => json({ gh: ghView(g), ...extra });
  if (b.action === 'ghcfg') return done();
  if (b.action === 'ghoff') { await note(env, 'github', 'Server owner', 'GitHub sync turned off'); await R.setGh(null); g = null; return done({ msg: 'GitHub sync is off and the token is forgotten.' }); }
  if (b.action === 'ghsave') {
    const repo = String(b.repo || '').trim(), branch = String(b.branch || 'main').trim(), path = String(b.path || SETTINGS_PATH).trim().replace(/^\/+/, ''), bkRepo = String(b.backupRepo || '').trim();
    const token = typeof b.token === 'string' && b.token.trim() ? b.token.trim() : (cur && cur.token) || '';
    if (!REPO_RE.test(repo)) return fail('repo', 'The repo must look like OWNER/NAME, for example Mahi902/Blockhaven');
    if (bkRepo && !REPO_RE.test(bkRepo)) return fail('repo', 'The backup repo must look like OWNER/NAME');
    if (!BRANCH_RE.test(branch) || !PATH_RE.test(path) || path.includes('..')) return fail('repo', 'That branch or file path is not valid');
    if (/(^|\/)wrangler\.jsonc$/.test(path)) return fail('repo', 'wrangler.jsonc does not hold the server settings any more. Use ' + SETTINGS_PATH + ' (it is made on the first save).');
    if (!token) return fail('token', 'Paste a fine-grained GitHub token');
    const n = { ...(cur || {}), repo, branch, path, backupRepo: bkRepo, auto: b.auto === true, token, api: env.GITHUB_API };
    if (!cur || cur.repo !== repo || cur.branch !== branch || cur.path !== path) n.snap = null;
    try { const m = await pushSettings(n, c); n.last = { t: Date.now(), ok: true, msg: m }; }   // connecting checks the token and makes the repo match this server
    catch (e) { return fail('github', ghMsg(e), 400); }
    g = n; await ghSave(R, g); await note(env, 'github', 'Server owner', 'GitHub sync connected to ' + repo);
    return done({ msg: n.last.msg });
  }
  if (!g) return fail('github', 'GitHub sync is not set up yet');
  try {
    if (b.action === 'ghpull') {
      const pr = await pullSettings(g, cnt); if (pr.changed) await R.setCfg({ ...c.set, ...pr.changed });
      g.last = { t: Date.now(), ok: true, msg: pr.msg }; await ghSave(R, g); await note(env, 'github', 'Server owner', 'GitHub settings pulled: ' + pr.msg); return done({ msg: pr.msg, applied: !!pr.changed });
    }
    const bk = await backupWorlds(g, (await R.all()).map(r => r.id), id => room(id).adminAct({ a: 'export' }), 10); g.bkMsg = bk.msg; await ghSave(R, g); await note(env, 'github', 'Server owner', 'World backup to GitHub: ' + bk.msg);   // ghbackup
    return done({ msg: bk.msg });
  } catch (e) { g.last = { t: Date.now(), ok: false, msg: ghMsg(e) }; await ghSave(R, g); return fail('github', ghMsg(e), 400); }
}

const room_ = (env, id) => env.ROOM.get(env.ROOM.idFromName(id));
async function pluginArea(env, b, R) {
  const room = String(b.room || '').toUpperCase(), world = ROOM_RE.test(room) && await R.get(room);
  if (!world) return fail('gone', 'That world does not exist', 404);
  const done = async (msg) => json({ ok: true, msg, plugins: await R.pluginList(room), max: PLUGIN_MAX });
  if (b.action === 'plist') return done('');
  if (b.action === 'phist') return json({ ok: true, history: await room_(env, room).scriptHistory() });
  if (b.action === 'phclear') { await room_(env, room).clearScriptHistory(); return json({ ok: true, history: [] }); }
  if (b.action === 'padd') {
    const name = cleanText(b.name, 40), code = typeof b.code === 'string' ? b.code : '';
    if (name.length < 2) return fail('name', 'The plugin needs a name (at least 2 letters)');
    if (!code.trim()) return fail('empty', 'That file has no code in it');
    if (new TextEncoder().encode(code).length > PLUGIN_BYTES) return fail('big', 'A script or plugin can be 200 KB at most');
    const r = await R.pluginPut(room, { id: randomId(), name, code, version: cleanText(b.version, 20, '1.0'), desc: cleanText(b.desc, 140), kind: cleanKind(b.kind) }, PLUGIN_MAX);
    if (!r.ok) return fail('full', 'This world already has ' + PLUGIN_MAX + ' scripts and plugins. Delete one first.');
    await note(env, 'server', 'Server owner', (r.updated ? 'Plugin updated: ' : 'Plugin added: ') + name, room, world.name);
    await room_(env, room).scriptsChanged();
    return done(name + (r.updated ? ' was updated' : ' was added') + '. Players in the world were sent out and must allow it to rejoin.');
  }
  const p = (await R.pluginList(room)).find(x => x.id === b.id); if (!p) return fail('gone', 'That plugin is already gone', 404);
  if (b.action === 'popt') { await R.pluginOpts(room, p.id, b.opts); await room_(env, room).scriptsChanged(); return done(p.name + ' was saved'); }
  if (b.action === 'pon') await R.pluginOn(room, p.id, b.on === true); else await R.pluginDel(room, p.id);
  await room_(env, room).scriptsChanged();
  const what = b.action === 'pdel' ? ' was deleted' : b.on === true ? ' is on' : ' is off';
  await note(env, 'server', 'Server owner', 'Plugin ' + p.name + what, room, world.name); return done(p.name + what);
}

// Whole worlds as zip files. The browser builds and reads the zip; the server hands out and takes in pieces small enough for one request.
async function worldZip(env, b, R, room) {
  const id = String(b.id || '').toUpperCase(); if (!ROOM_RE.test(id)) return fail('bad', 'That request was not understood');
  const exists = !!(await R.get(id));
  if (!exists) return fail('gone', 'That world does not exist', 404);   // export and import both work on one world that is here
  if (b.action === 'wzx') {
    if (b.part === 'extras') return json(await R.worldExtras(id));
    const d = await room(id).dump(String(b.part), b.after); if (!d) return fail('bad', 'That part of the world could not be read');
    if (b.part === 'head') await note(env, 'server', 'Server owner', 'World exported to a zip', id);
    return json(d);
  }
  // import: always into this world, replacing what it holds
  if (b.step === 'begin') { await room(id).restoreBegin(); return json({ ok: true, id }); }
  if (b.step === 'part') { const r = await room(id).restorePart(String(b.part), b.rows); return r.ok ? json(r) : fail('bad', r.msg); }
  if (b.step === 'commit') {
    const res = await room(id).restoreCommit({ head: b.head, id, fresh: b.copy === true });
    if (!res.ok) return fail('bad', res.msg);
    await R.setOwner(id, res.okh, res.row.owner); await R.touch(id, res.row);
    await note(env, 'danger', 'Server owner', 'World replaced from a zip: ' + res.row.name, id, res.row.name);
    return json({ ...res, row: undefined, okh: undefined, id, name: res.row.name });
  }
  if (b.step === 'extras') {
    const x = b.extras && typeof b.extras === 'object' ? b.extras : {}, t = (v, n) => String(v == null ? '' : v).slice(0, n), num0 = v => (Number.isFinite(v) ? v : null);
    await R.setWorldExtras(id, {
      plugins: Array.isArray(x.plugins) ? cleanScripts(x.plugins) : null,
      icon: typeof x.icon === 'string' && x.icon.length <= ICON_BYTES && ICON_RE.test(x.icon) ? x.icon : '',
      shots: (Array.isArray(x.shots) ? x.shots : []).filter(s => typeof s === 'string' && s.length <= SHOT_BYTES && SHOT_RE.test(s)).slice(0, SHOT_MAX),
      contacts: (Array.isArray(x.contacts) ? x.contacts : []).slice(0, 2000).filter(m => m && typeof m === 'object').map(m => ({ t: num0(m.t), name: t(m.name, 60), email: t(m.email, 120), phone: t(m.phone, 30), ver: t(m.ver, 40), msg: t(m.msg, 2000), th: t(m.th, 64), reply: m.reply == null ? null : t(m.reply, 1000), rt: num0(m.rt), rby: m.rby == null ? null : t(m.rby, 40) })),
    });
    return json({ ok: true });
  }
  return fail('bad', 'That request was not understood');
}

async function ownerCheck(env, b) {
  if (!env.OWNER_KEY) return fail('noowner', 'This needs the server owner key, and none is set. The server owner must add the secret OWNER_KEY to this Worker.', 403);
  if (typeof b.ownerKey !== 'string' || !b.ownerKey) return fail('needowner', 'This needs the server owner key. Type it in the Server owner key box.', 403);
  if ((await sha256hex(b.ownerKey)) !== (await sha256hex(String(env.OWNER_KEY)))) return fail('denied', 'Wrong server owner key', 403);
  return null;
}

// A player redeems a recovery key: it is used up and their device gets the chosen role in the chosen world.
async function recover(request, env, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object' || typeof b.key !== 'string' || !KEY_RE.test(b.key)) return fail('key', 'Your player key is not valid');
  const code = normRecovery(b.recoveryKey), R = reg(env), bad = () => fail('badrecovery', 'That recovery key is wrong, already used, or older than 24 hours', 403);
  if (code.length !== 32) return bad();
  const row = await R.useRecovery(await sha256hex(code)); if (!row) return bad();
  const w = await R.get(row.room); if (!w) return fail('gone', 'That world no longer exists', 404);
  const kh = await sha256hex(b.key), name = cleanText(b.name, 16, row.role === 'owner' ? 'Owner' : 'Admin');
  let res; try { res = await env.ROOM.get(env.ROOM.idFromName(row.room)).adminGrant({ kh, name, role: row.role }); } catch (e) { res = null; }
  if (!res || !res.ok) { await R.addRecovery(await sha256hex(code), row.room, row.role, row.expires); return fail('server', 'Could not recover that world. Your key was not used up, try again.', 500); }
  if (row.role === 'owner') await R.setOwner(row.room, kh, name);
  return json({ ok: true, id: row.room, name: w.name, role: row.role, host });
}

async function createRoom(request, env, ctx, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object') return fail('bad', 'That request was not understood');
  const c = await effCfg(env);
  if (!c.on) return fail('off', OFF_MSG, 503);
  // Always gated: a world can only be made with the creation key. No CREATE_KEY set on the server means nobody can make one.
  if (!env.CREATE_KEY) return fail('closed', 'World creation is turned off on this server. The server owner needs to set the world creation key (secret named CREATE_KEY).', 403);
  if (typeof b.createKey !== 'string' || (await sha256hex(b.createKey)) !== (await sha256hex(String(env.CREATE_KEY)))) return fail('needkey', 'This server needs the world creation key to make a world. Ask the server owner or a server admin.', 403);
  if (typeof b.key !== 'string' || !KEY_RE.test(b.key)) return fail('key', 'Your player key is not valid');
  const name = cleanText(b.name, 40), desc = cleanText(b.desc, 140);
  if (name.length < 2) return fail('name', 'Give the world a name (at least 2 letters)');
  const max = Math.min(50, Math.max(2, Number.isInteger(b.max) ? b.max : 10)), defaultRole = b.defaultRole === 'visitor' ? 'visitor' : 'builder';
  if (typeof b.world === 'string' && b.world.length > 3000000) return fail('big', 'That world is too big to upload');
  const okh = await sha256hex(b.key), ownerName = cleanText(b.ownerName, 16, 'Owner');
  let id = ''; for (let i = 0; i < 6; i++) { id = randomId(); if (!(await reg(env).get(id))) break; id = ''; }
  if (!id) return fail('server', 'Could not pick a world id. Try again.', 500);
  const r = await reg(env).reserve({ id, name, desc, pub: !!b.public, max, owner: ownerName, okh, defaultRole }, c.maxWorlds, c.maxPerPlayer);
  if (!r.ok) return fail(r.error, r.msg, 409);
  let res;
  try { res = await env.ROOM.get(env.ROOM.idFromName(id)).create({ id, name, desc, public: !!b.public, max, defaultRole, ownerKh: okh, ownerName, world: typeof b.world === 'string' ? b.world : null }); }
  catch (e) { await reg(env).remove(id); throw e; }
  if (!res.ok) { await reg(env).remove(id); return fail('server', 'Could not make the world', 500); }
  if (b.public) ctx.waitUntil(announce(env, host, false));
  await note(env, 'world', 'A player', 'World created: ' + name + (b.public ? ' (public)' : ' (private)'), id, name);
  return json({ id, name, invite: res.invite, public: !!b.public, max, kept: res.kept, dropped: res.dropped, host });
}
