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
// One Blockhaven world = one Durable Object. It owns the world: it keeps it in memory, saves it to its own SQLite storage,
// checks every change a player sends, and relays what is allowed to everybody else in the room.
import { DurableObject } from 'cloudflare:workers';
import catalog from './catalog.json';
import { CV } from './version.js';
import { World, TILE, COLORS, FLOORS, LIMITS, cleanState } from './world.js';
import { ensureFloors } from './floors.js';
import { filterChat, cleanWord, MAX_WORDS } from './chatfilter.js';
import { PROTO, RANKS, rankOf, WEATHER, sha256hex, kidOf, KEY_RE, cleanText, cleanLook, num, Bucket, randomInvite } from './util.js';

const BLOCK = 2000;                       // ids handed to a player at a time
const MAX_CAP = 50;
const BASE_W = 40, BASE_H = 30, SIZE_MAX = 4000, SIZE_MIN = 10;   // the original plot, and how big or small a world may be
const MUSIC_MAX = 8 * 1024 * 1024, MUSIC_CHUNK = 1024 * 1024;
const CAP = { items: 3000000, edges: 5000000, rooms: 120000 };   // the most the server admin can raise each limit to
const shiftFor = (n, base) => Math.trunc((n - base) / 2);   // distance from the original plot: growing then shrinking back always lands on the original                       // no world may allow more players than this
const DIRS = ['up', 'down', 'left', 'right'];
const clone = o => JSON.parse(JSON.stringify(o));
const DUMP = { ent: 'ent', flr: 'flr', members: 'members', bans: 'bans', tex: 'tex' }, PAGE = 400000;   // export pages, in characters

/** The world settings out of an imported zip: only known fields, each checked. fresh = a copy, so it gets its own invite code. */
function cleanMeta(s, id, fresh) {
  const int = (v, lo, hi, d) => (Number.isInteger(v) ? Math.min(hi, Math.max(lo, v)) : d), names = (v, n, len) => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, n).map(x => x.slice(0, len)), obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  const m = {
    id, name: cleanText(s.name, 40, 'World'), desc: cleanText(s.desc, 140), public: !!s.public, max: int(s.max, 2, MAX_CAP, 10), defaultRole: s.defaultRole === 'visitor' ? 'visitor' : 'builder',
    locked: !!s.locked, frozen: !!s.frozen, wl: !!s.wl, owner: s.owner, ownerName: cleanText(s.ownerName, 16, 'Owner'),
    invite: !fresh && /^[A-Za-z0-9]{10}$/.test(s.invite || '') ? s.invite : randomInvite(), created: int(s.created, 0, Number.MAX_SAFE_INTEGER, Date.now()), nextId: 1000,
    night: !!s.night, weather: WEATHER.includes(s.weather) ? s.weather : 'sunny', w: int(s.w, SIZE_MIN, SIZE_MAX, BASE_W), h: int(s.h, SIZE_MIN, SIZE_MAX, BASE_H),
    nwelcome: cleanText(s.nwelcome, 200), welcome: cleanText(s.welcome, 200), bnames: names(s.bnames, 300, 16), words: names(s.words, MAX_WORDS, 60), banned: names(s.banned, 2000, 40), bemotes: names(s.bemotes, 500, 40), bfloors: names(s.bfloors, 500, 40),
    musicVol: typeof s.musicVol === 'number' ? Math.min(0.4, Math.max(0.1, s.musicVol)) : 0.25,
  };
  if (obj(s.limits)) m.limits = { items: int(s.limits.items, 1, CAP.items, LIMITS.items), edges: int(s.limits.edges, 1, CAP.edges, LIMITS.edges), rooms: int(s.limits.rooms, 1, CAP.rooms, LIMITS.rooms) };
  if (obj(s.spawn) && Number.isInteger(s.spawn.x) && Number.isInteger(s.spawn.y)) m.spawn = { x: s.spawn.x, y: s.spawn.y };
  if (obj(s.fsnd)) m.fsnd = Object.fromEntries(Object.entries(s.fsnd).filter(([k, v]) => typeof v === 'string' && v.length < 20 && k.length < 40).slice(0, 500));
  if (obj(s.envLock) && WEATHER.includes(s.envLock.weather)) m.envLock = { night: !!s.envLock.night, weather: s.envLock.weather };
  if (obj(s.restr)) m.restr = Object.fromEntries(Object.entries(s.restr).filter(([k, v]) => KEY_RE.test(k) && obj(v)).slice(0, 1000));
  return m;
}


// Custom furniture textures: one SVG per colour. Sanitised hard, because every player's browser loads them.
function cleanSvg(s, d) {
  if (typeof s !== 'string') return { err: 'That file is not text' };
  s = s.replace(/^\uFEFF/, '').trim();
  if (s.length > 120000) return { err: 'Too big (max 120 KB per SVG)' };
  if (!/^(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE\s+svg[^>\[]*>\s*)?<svg[\s>]/i.test(s)) return { err: 'That is not an SVG file' };
  if (/<script|<foreignObject|<iframe|<object|<embed|<!ENTITY|<!DOCTYPE[^>]*\[|\son[a-z]+\s*=|javascript:|@import/i.test(s)) return { err: 'Scripts, embeds and imports are not allowed in a texture' };
  if (/(?:xlink:)?href\s*=\s*["'](?!#|data:image\/)/i.test(s) || /url\(\s*["']?(?!#|data:image\/)/i.test(s)) return { err: 'External links are not allowed (use embedded data: images or #ids only)' };
  const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i.exec(s);
  if (!vb) return { err: 'The SVG needs a viewBox' };
  const w = Math.max(1, Math.round(Number(vb[1]) / TILE)), h = Math.max(1, Math.round(Number(vb[2]) / TILE));
  if (d && (w !== d.w || h !== d.h)) return { err: 'Wrong size: this piece is ' + d.w + 'x' + d.h + ' tiles (viewBox ' + d.w * TILE + ' x ' + d.h * TILE + '), the file is ' + w + 'x' + h };
  if (!/<svg[^>]*\swidth\s*=/i.test(s.slice(0, s.indexOf('>') + 1))) s = s.replace(/<svg/i, '<svg width="' + Math.round(Number(vb[1])) + '" height="' + Math.round(Number(vb[2])) + '"');   // no size: some browsers draw it as 0x0 (black)
  return { svg: s };
}

// Custom furniture made in the admin panel, per world. Its art lives in the tex table like any custom texture.
const CUSTOM_MAX = 100;
function cleanCustom(src) {
  const out = {};
  for (const [id, d] of Object.entries(src && typeof src === 'object' ? src : {}).slice(0, CUSTOM_MAX)) {
    if (!/^c_[a-z0-9]{1,20}$/.test(id) || !d || typeof d !== 'object') continue;
    const size = v => ([1, 2, 3].includes(Number(v)) ? Number(v) : 1), name = cleanText(d.name, 24); if (!name) continue;
    out[id] = { name, desc: cleanText(d.desc, 80), tip: cleanText(d.tip, 24) || 'Use', w: size(d.w), h: size(d.h), active: !!d.active, edge: false, script: typeof d.script === 'string' ? d.script.slice(0, 4000) : '' };
  }
  return out;
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; ctx.blockConcurrencyWhile(() => ensureFloors().catch(() => {}));
    this.sess = new Map();                // WebSocket -> session
    this.cat = { ...catalog }; this.world = new World(this.cat); 
    this.meta = null; this.log = []; this.chat = []; this.chatDirty = false; this.act = []; this.emo = [];
    this.dirty = { i: new Set(), e: new Set(), r: new Set(), f: new Set() }; this.metaDirty = false; this.logDirty = false;
    this.posDirty = new Set(); this.seq = 1; this.leaderId = null; this.wind = null; this.npc = null;
    this.boot = Date.now(); this.msgN = 0; this.msgSince = Date.now(); this.msgRate = 0; this.pfAsk = 0; this.pfCur = new Map(); this.pfLast = new Map(); this.pfHist = [];
    this.tick = 0; this.lastTouch = 0; this.touchT = 0; this.lastPlayers = -1;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.open(); this.adoptAll(); });
  }

  // ---- storage -------------------------------------------------------------------------------------------------------------
  tables() {
    const q = s => this.sql.exec(s);
    q('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS ent (k TEXT NOT NULL, id INTEGER NOT NULL, v TEXT NOT NULL, PRIMARY KEY (k, id))');
    q('CREATE TABLE IF NOT EXISTS scalls (n INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, script TEXT, who TEXT, how TEXT, note TEXT)');
    q('CREATE TABLE IF NOT EXISTS flr (c TEXT PRIMARY KEY, v TEXT NOT NULL)');
    q('CREATE TABLE IF NOT EXISTS members (kh TEXT PRIMARY KEY, name TEXT, role TEXT, seen INTEGER, first INTEGER, muted INTEGER DEFAULT 0, wl INTEGER DEFAULT 0, pend INTEGER DEFAULT 0)');
    q('CREATE TABLE IF NOT EXISTS music (n INTEGER PRIMARY KEY, b BLOB NOT NULL)');
    q('CREATE TABLE IF NOT EXISTS tex (t TEXT NOT NULL, c TEXT NOT NULL, s TEXT NOT NULL, PRIMARY KEY (t, c))');
    q('CREATE TABLE IF NOT EXISTS bans (kh TEXT PRIMARY KEY, name TEXT, why TEXT, at INTEGER, by TEXT)');
    q('CREATE TABLE IF NOT EXISTS stage (n INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT NOT NULL, v TEXT NOT NULL)');   // an import waits here until it is complete
  }
  open() {
    this.tables();
    const kv = k => { const r = [...this.sql.exec('SELECT v FROM kv WHERE k=?', k)][0]; return r ? JSON.parse(r.v) : null; };
    this.meta = kv('meta'); this.log = kv('log') || []; this.chat = kv('chat') || []; this.act = kv('act') || [];
    this.loadCat();
    if (!this.meta) return;
    this.world = this.mk(this.meta.w || 40, this.meta.h || 30);
    for (const r of this.sql.exec('SELECT k, id, v FROM ent')) { const o = JSON.parse(r.v); if (r.k === 'i') this.world.putItem(o); else if (r.k === 'e') this.world.putEdge(o); else this.world.rooms.set(r.id, o); }
    for (const r of this.sql.exec('SELECT c, v FROM flr')) this.world.floors.set(r.c, r.v);
    this.world.limits = this.limits(); this.wind = kv('wind');
  }
  persist() {
    if (!this.meta) return;
    const any = this.metaDirty || this.logDirty || this.chatDirty || this.actDirty || Object.values(this.dirty).some(s => s.size);
    if (!any) return;
    this.ctx.storage.transactionSync(() => {
      const put = (k, id, o) => this.sql.exec('INSERT OR REPLACE INTO ent (k, id, v) VALUES (?, ?, ?)', k, id, JSON.stringify(o));
      for (const k of ['i', 'e', 'r']) { for (const id of this.dirty[k]) { const o = this.world.get(k, id); if (o) put(k, id, o); else this.sql.exec('DELETE FROM ent WHERE k=? AND id=?', k, id); } this.dirty[k].clear(); }
      for (const c of this.dirty.f) { const v = this.world.floors.get(c); if (v) this.sql.exec('INSERT OR REPLACE INTO flr (c, v) VALUES (?, ?)', c, v); else this.sql.exec('DELETE FROM flr WHERE c=?', c); }
      this.dirty.f.clear();
      if (this.metaDirty) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'meta', JSON.stringify(this.meta)); this.metaDirty = false; }
      if (this.actDirty) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'act', JSON.stringify(this.act)); this.actDirty = false; }
      if (this.chatDirty) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'chat', JSON.stringify(this.chat)); this.chatDirty = false; }
      if (this.logDirty) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'log', JSON.stringify(this.log)); this.logDirty = false; }
    });
  }
  saveMeta() { this.metaDirty = true; this.persist(); }
  writeAll() {   // the whole world replaces what is stored (create, reset)
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM ent'); this.sql.exec('DELETE FROM flr');
      for (const k of ['i', 'e', 'r']) for (const [id, o] of this.world.maps(k)) this.sql.exec('INSERT INTO ent (k, id, v) VALUES (?, ?, ?)', k, id, JSON.stringify(o));
      for (const [c, v] of this.world.floors) this.sql.exec('INSERT INTO flr (c, v) VALUES (?, ?)', c, v);
      for (const k of Object.keys(this.dirty)) this.dirty[k].clear();
      this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'meta', JSON.stringify(this.meta)); this.metaDirty = false;
    });
  }
  limits() { const l = this.meta && this.meta.limits || {}, o = {}; for (const k of ['items', 'edges', 'rooms']) o[k] = Number.isInteger(l[k]) ? l[k] : LIMITS[k]; return o; }
  loadCat() {   // the built-in pieces plus this world's own; the object is shared with World, so change it in place
    for (const k of Object.keys(this.cat)) if (!Object.prototype.hasOwnProperty.call(catalog, k)) delete this.cat[k];
    Object.assign(this.cat, (this.meta && this.meta.custom) || {});
  }
  mk(w, h) { const x = new World(this.cat, w, h); x.limits = this.limits(); return x; }
  /** The default spawn tile, or null when none is set or it is no longer free (furniture was built on it, the world shrank...). */
  spawnOf() { const sp = this.meta && this.meta.spawn; return sp && this.world.free(sp.x, sp.y) ? { x: sp.x, y: sp.y } : null; }
  member(kh) { return [...this.sql.exec('SELECT * FROM members WHERE kh=?', kh)][0] || null; }
  memberByKid(k) { return typeof k === 'string' && /^[0-9a-f]{12}$/.test(k) ? [...this.sql.exec('SELECT * FROM members WHERE substr(kh,1,12)=?', k)][0] || null : null; }

  // ---- RPC from the worker (index.js) ----------------------------------------------------------------------------------------
  async create(o) {
    if (this.meta) return { ok: false, error: 'exists' };
    this.meta = { id: o.id, name: o.name, desc: o.desc, public: !!o.public, max: o.max, defaultRole: o.defaultRole, locked: false, frozen: false, wl: false, owner: o.ownerKh, ownerName: o.ownerName, invite: randomInvite(), created: Date.now(), nextId: 1000, night: false, weather: 'sunny', w: 40, h: 30 };
    this.loadCat(); this.world = this.mk(40, 30);
    let stats = { kept: 0, dropped: 0 };
    if (o.world) stats = this.world.load(o.world);
    this.meta.nextId = Math.max(1000, this.world.maxId() + 1);
    const now = Date.now();
    this.sql.exec('INSERT OR REPLACE INTO members (kh, name, role, seen, first) VALUES (?, ?, ?, ?, ?)', o.ownerKh, o.ownerName, 'owner', now, now);
    this.writeAll();
    return { ok: true, invite: this.meta.invite, ...stats };
  }
  async info() { return this.meta ? this.infoOf(false) : null; }
  async adminInvite() { return this.meta ? this.meta.invite : null; }   // for the server operator's admin list
  /** Recovery key redeemed: give the player behind kh the owner or admin role in this world. */
  async adminGrant({ kh, name, role }) {
    const meta = this.meta; if (!meta) return { ok: false };
    const now = Date.now(), old = meta.owner;
    this.sql.exec('DELETE FROM bans WHERE kh=?', kh);   // recovering access also lifts a ban on this player
    if (role !== 'owner' && kh === old) return { ok: true };   // already the owner: nothing to do
    if (role === 'owner') {
      if (old && old !== kh) this.sql.exec('UPDATE members SET role=? WHERE kh=?', 'admin', old);
      meta.owner = kh; meta.ownerName = name; this.saveMeta();
    }
    const r = role === 'owner' ? 'owner' : 'admin';
    if (this.member(kh)) this.sql.exec('UPDATE members SET name=?, role=?, pend=0, seen=? WHERE kh=?', name, r, now, kh);
    else this.sql.exec('INSERT INTO members (kh, name, role, seen, first) VALUES (?, ?, ?, ?, ?)', kh, name, r, now, now);
    for (const o of this.online()) {
      const nr = o.kh === kh ? r : (role === 'owner' && o.kh === old ? 'admin' : null);
      if (nr) { o.role = nr; this.keep(o); this.bcast({ t: 'role', id: o.id, role: nr }); }
    }
    this.addLog('Recovery key', 'grant ' + r, name); this.pushSettings(); this.syncStaff(); this.touchRegistry(true);
    return { ok: true };
  }

  // ---- server admin panel (RPC from index.js; the Worker has already checked the admin key) ----------------------------------
  /** Everything about this world for the admin panel: players, chat, logs, furniture. */
  async adminDetail() {
    if (!this.meta) return null;
    const m = this.meta, W = this.world, on = new Map(this.online().map(o => [o.kh, o]));
    const members = [...this.sql.exec('SELECT kh, name, role, seen, first, muted, wl, pend FROM members ORDER BY seen DESC LIMIT 500')].map(r => {
      const o = on.get(r.kh);
      return { k: kidOf(r.kh), name: r.name, role: r.kh === m.owner ? 'owner' : r.role, seen: r.seen, first: r.first, muted: !!r.muted, wl: !!r.wl, pend: !!r.pend, frozen: !!(((m.restr || {})[r.kh] || {}).fz), bound: ((m.restr || {})[r.kh] || {}).bd || null, online: !!o, x: o ? Math.floor(o.x / TILE) : null, y: o ? Math.floor(o.y / TILE) : null, joined: o ? o.joined : null, emote: o && o.emote ? o.emote.id : null, emoteWith: o && o.emote && o.emote.with ? (this.byId(o.emote.with) || {}).name || '?' : null };
    });
    const bans = [...this.sql.exec('SELECT kh, name, why, at, by FROM bans ORDER BY at DESC LIMIT 200')].map(r => ({ k: kidOf(r.kh), name: r.name, why: r.why, at: r.at, by: r.by }));
    const types = {}; for (const it of W.items.values()) types[it.type] = (types[it.type] || 0) + 1;
    const edgeTypes = {}; for (const e of W.edges.values()) edgeTypes[e.type] = (edgeTypes[e.type] || 0) + 1;
    return {
      info: { ...this.infoOf(true), musicSize: m.music ? m.music.size : 0, frozen: !!m.frozen, wl: !!m.wl, night: !!m.night, weather: m.weather, w: W.w, h: W.h, banned: Array.isArray(m.banned) ? m.banned.slice() : [], words: Array.isArray(m.words) ? m.words.slice() : [], defaultRole: m.defaultRole },
      perf: this.perfReport(), members, bans, log: this.log.slice().reverse(), chat: this.chat.slice(-150), activity: this.act.slice(-100).reverse(), emotes: this.emo.slice().reverse(),
      build: { catalog: Object.entries(this.cat).map(([type, d]) => ({ type, w: d.w, h: d.h, edge: !!d.edge })), items: W.items.size, edges: W.edges.size, rooms: W.rooms.size, floors: W.floors.size, limits: this.limits(), types, edgeTypes,
        roomList: [...W.rooms.values()].map(r => ({ id: r.id, name: r.name, x: r.x, y: r.y, w: r.w, h: r.h, floor: r.floor, wall: r.wall })),
        itemList: [...W.items.values()].slice(0, 3000).map(i => ({ id: i.id, type: i.type, x: i.x, y: i.y, rot: i.rot, color: i.color })) },
    };
  }
  /** Global admin search: everything in this world that matches q (already lowercase). */
  async adminSearch(q) {
    if (!this.meta) return [];
    const hits = [], seenK = new Set(), SKIP = /^(kh|okh|owner|invite|ip|iph|key|token|secret|hash|pw|pass|password|b|nextId)$/i;
    const add = (kind, tab, text, sub) => { text = String(text == null ? '' : text); if (hits.length >= 400) return; const k = kind + '|' + tab + '|' + text + '|' + sub; if (seenK.has(k)) return; seenK.add(k); hits.push({ kind, tab, text: text.slice(0, 160), sub: sub ? String(sub).slice(0, 160) : '' }); };
    const has = t => String(t == null ? '' : t).toLowerCase().indexOf(q) >= 0;
    // walks any value (so new fields and new features are found automatically) and reports every text that contains q
    const walk = (v, kind, tab, path, depth) => {
      if (hits.length >= 400 || depth > 6 || v == null) return;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') { const t = String(v); if (t.length < 4000 && has(t)) add(kind, tab, t, path); return; }
      if (Array.isArray(v)) { for (let i = 0; i < v.length && i < 5000; i++) walk(v[i], kind, tab, path, depth + 1); return; }
      if (typeof v === 'object') for (const k of Object.keys(v)) { if (SKIP.test(k)) continue; if (has(k)) add(kind, tab, k, path); walk(v[k], kind, tab, (path ? path + ' / ' : '') + k, depth + 1); }
    };
    const tabOf = t => /^(members|bans)$/.test(t) ? 'players' : t === 'tex' || t === 'flr' || t === 'ent' ? 'world' : 'settings';
    try {
      for (const t of this.sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name<>'music'")) {
        const tn = String(t.name); if (!/^[a-z_]+$/i.test(tn)) continue;
        for (const row of this.sql.exec('SELECT * FROM "' + tn + '" LIMIT 5000')) {
          const o = {}; for (const k of Object.keys(row)) { const v = row[k]; if (v instanceof ArrayBuffer || (v && v.byteLength != null)) continue; o[k] = v; }
          if (tn === 'members') { if (has(o.name) || has(o.role)) add('Player', 'players', o.name, row.kh === this.meta.owner ? 'owner' : o.role); continue; }
          if (tn === 'bans') { if (has(o.name) || has(o.why) || has(o.by)) add('Ban', 'players', o.name, o.why); continue; }
          if (tn === 'kv' && /^(meta|log|chat|act)$/.test(String(o.k))) continue;
          if (tn === 'ent') { let j = null; try { j = JSON.parse(o.v); } catch (e) { j = o.v; } walk(j, 'Data', 'world', o.k, 0); continue; }
          if (tn === 'kv') { let j = null; try { j = JSON.parse(o.v); } catch (e) { j = o.v; } walk(j, 'Setting', 'settings', o.k, 0); continue; }
          walk(o, 'Data', tabOf(tn), tn, 0);
        }
      }
    } catch (e) { /* keep going with the rest */ }
    walk(this.meta, 'Setting', 'settings', 'world', 0);
    for (const c of this.chat) if (has(c.name) || has(c.text)) add('Chat', 'chat', c.name + ': ' + c.text);
    for (const l of this.log) if (has(l.by) || has(l.a) || has(l.to) || has(l.why) || has(l.text)) add('Log', 'logs', l.by + ' ' + l.a + (l.to ? ' ' + l.to : ''), l.why);
    for (const l of (this.act || [])) walk(l, 'Activity', 'logs', '', 0);
    for (const rm of this.world.rooms.values()) { if (has(rm.name)) add('Room', 'world', rm.name); }
    const seen = {}; for (const it of this.world.items.values()) { if (has(it.type)) seen[it.type] = (seen[it.type] || 0) + 1; for (const k of ['text', 'name', 'label', 'msg']) if (typeof it[k] === 'string' && has(it[k])) add('Furniture text', 'furniture', it[k], it.type); }
    for (const t in seen) add('Furniture', 'furniture', t, seen[t] + ' placed');
    return hits;
  }
  /** One action from the server admin: say, lock, freeze, kick, ban, unban, mute, role. */
  /** What an API key with read rights on `area` sees. */
  async apiRead(area) {
    const d = await this.adminDetail(); if (!d) return null;
    const i = d.info, pick = (...ks) => Object.fromEntries(ks.map(k => [k, i[k]]));
    switch (area) {
      case 'info': return pick('id', 'name', 'desc', 'public', 'max', 'defaultRole', 'owner', 'created', 'players', 'w', 'h', 'spawn', 'welcome', 'nwelcome');
      case 'access': return pick('invite', 'locked', 'wl', 'bnames');
      case 'players': return { members: d.members, bans: d.bans };
      case 'chat': return { messages: d.chat, emotes: d.emotes, words: i.words, bannedEmotes: i.bemotes };
      case 'logs': return { moderation: d.log, activity: d.activity };
      case 'build': return { ...JSON.parse(this.world.snapshot(this.meta.nextId)), frozen: i.frozen, limits: this.limits(), bannedTypes: i.banned, bannedFloors: i.bfloors, catalog: d.build.catalog, floorNames: FLOORS };
      case 'environment': return pick('night', 'weather', 'envLock', 'fsnd');
      case 'customize': return { custom: i.custom, textures: i.texAll };
      case 'music': return { music: i.music, volume: i.mvol };
    }
    return null;
  }
  /** Adds, changes and removes furniture, walls, rooms and floors, with the same rules as building in the game. */
  async apiBuild(m, by) {
    if (!this.meta) return { ok: false, msg: 'That world does not exist' };
    const W = this.world, acc = { i: {}, e: {}, r: {}, f: {} }, ids = [], refused = [];
    const lists = [['e', m.walls], ['r', m.rooms], ['i', m.items]];
    const floors = m.floors && typeof m.floors === 'object' && !Array.isArray(m.floors) ? Object.entries(m.floors) : [];
    const total = floors.length + lists.reduce((n, [, l]) => n + (Array.isArray(l) ? l.length : 0), 0);
    if (!total || total > 1000) return { ok: false, msg: 'Send from 1 to 1000 changes in items, walls, rooms and floors' };
    for (const [key, v] of floors) {
      const p = /^(\d+),(\d+)$/.exec(key);
      if (!p || !W.inBounds(+p[1], +p[2]) || (v !== null && (!FLOORS.includes(v) || this.floorBanned(v))) || (v === 'water' && W.waterBlocked([[+p[1], +p[2]]]))) { refused.push('floor ' + key); continue; }
      if (v === null) W.floors.delete(key); else W.floors.set(key, v);
      this.dirty.f.add(key); acc.f[key] = v;
    }
    for (const [k, list] of lists) {
      for (const [n, v] of (Array.isArray(list) ? list : []).entries()) {
        const label = (k === 'i' ? 'item ' : k === 'e' ? 'wall ' : 'room ') + n;
        if (!v || typeof v !== 'object') { refused.push(label); continue; }
        const cur = v.id === undefined ? null : W.get(k, v.id);
        if (v.id !== undefined && !cur) { refused.push(label + ' (no such id)'); continue; }
        if (v.remove === true) { if (!cur) { refused.push(label); continue; } this.removeEntity(k, cur.id); acc[k][cur.id] = null; continue; }
        const id = cur ? cur.id : this.meta.nextId, c = W.cleanEntity(k, id, v, cur);
        if (!c || !this.allowed(k, c, cur, { e: {} }, acc)) { refused.push(label); continue; }
        if (!cur) this.meta.nextId++;
        this.putEntity(k, c); acc[k][id] = c; ids.push(id);
      }
    }
    const done = total - refused.length;
    if (done) { this.saveMeta(); this.bcast({ t: 'ops', d: this.trim(acc) }); this.persistLater(); this.addLog(by, 'build', done + ' changes'); }
    return { ok: done > 0, msg: done + ' of ' + total + ' changes made', ids, refused };
  }
  async adminAct(m) {
    const r = (ok, msg) => ({ ok, msg });
    if (!this.meta) return r(false, 'That world does not exist');
    const a = String((m && m.a) || ''), meta = this.meta, by = typeof m._by === 'string' ? m._by : 'Server admin', why = cleanText(m.why, 80);
    if (a === 'say') {
      const text = cleanText(m.text, 200); if (!text) return r(false, 'Write a message first');
      this.addChat('server', 'Server', 'owner', text); this.addLog(by, 'message', '', text); this.schedule();
      this.bcast({ t: 'sys', text: 'Server: ' + text }); return r(true, 'Sent to ' + this.online().length + ' online');
    }
    if (a === 'lock') { meta.locked = !!m.on; this.saveMeta(); this.addLog(by, meta.locked ? 'lock' : 'unlock'); this.pushSettings(); this.touchRegistry(true); return r(true, meta.locked ? 'World locked' : 'World unlocked'); }
    if (a === 'freeze') { meta.frozen = !!m.on; this.saveMeta(); this.addLog(by, meta.frozen ? 'freeze' : 'unfreeze'); this.pushSettings(); return r(true, meta.frozen ? 'Building frozen' : 'Building open'); }
    if (a === 'unban') {
      const b = typeof m.k === 'string' && /^[0-9a-f]{12}$/.test(m.k) ? [...this.sql.exec('SELECT * FROM bans WHERE substr(kh,1,12)=?', m.k)][0] : null;
      if (!b) return r(false, 'That ban was not found');
      this.sql.exec('DELETE FROM bans WHERE kh=?', b.kh); this.addLog(by, 'unban', b.name); this.syncStaff(); return r(true, b.name + ' can join again');
    }
    if (a === 'settings') {
      if (typeof m.name === 'string') meta.name = cleanText(m.name, 40, meta.name);
      if (typeof m.desc === 'string') meta.desc = cleanText(m.desc, 140);
      if (typeof m.public === 'boolean') meta.public = m.public;
      if (Number.isInteger(m.max)) meta.max = Math.min(MAX_CAP, Math.max(2, m.max));
      if (m.defaultRole === 'visitor' || m.defaultRole === 'builder') meta.defaultRole = m.defaultRole;
      this.saveMeta(); this.addLog(by, 'settings'); this.pushSettings(); this.touchRegistry(true); return r(true, 'Settings saved');
    }
    if (a === 'wl') { meta.wl = !!m.on; this.saveMeta(); this.addLog(by, meta.wl ? 'list on' : 'list off'); this.pushSettings(); this.touchRegistry(true); return r(true, meta.wl ? 'Only listed players can join now' : 'Anyone with access can join'); }
    if (a === 'invite') { meta.invite = randomInvite(); this.saveMeta(); this.addLog(by, 'new invite'); this.pushSettings(); return r(true, 'New invite made. Old links no longer work for new players.'); }
    if (a === 'resize') {
      const nw = Math.floor(Number(m.w)), nh = Math.floor(Number(m.h)), W0 = this.world;
      if (!Number.isFinite(nw) || !Number.isFinite(nh) || nw < SIZE_MIN || nh < SIZE_MIN || nw > SIZE_MAX || nh > SIZE_MAX) return r(false, 'Size must be between ' + SIZE_MIN + ' and ' + SIZE_MAX + ' in each direction');
      if (nw === W0.w && nh === W0.h) return r(false, 'The world is already ' + nw + 'x' + nh);
      if (!m.ownerOk) return r(false, 'Changing the world size needs the server owner key.');
      const dx = shiftFor(nw, BASE_W) - shiftFor(W0.w, BASE_W), dy = shiftFor(nh, BASE_H) - shiftFor(W0.h, BASE_H), w = this.mk(nw, nh); let dropped = 0;
      for (const e of W0.edges.values()) { const c = { ...e, x: e.x + dx, y: e.y + dy }; if (w.edgeInBounds(c.o, c.x, c.y) && !w.emap.has(c.o + c.x + ',' + c.y)) w.putEdge(c); else dropped++; }
      for (const rm of W0.rooms.values()) { const x0 = Math.max(0, rm.x + dx), y0 = Math.max(0, rm.y + dy), x1 = Math.min(nw, rm.x + dx + rm.w), y1 = Math.min(nh, rm.y + dy + rm.h); if (x1 > x0 && y1 > y0) w.rooms.set(rm.id, { ...rm, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); else dropped++; }
      for (const [k, v] of W0.floors) { const p = k.split(','), x = +p[0] + dx, y = +p[1] + dy; if (w.inBounds(x, y)) w.floors.set(x + ',' + y, v); else dropped++; }
      for (const it of W0.items.values()) { const c = { ...it, x: it.x + dx, y: it.y + dy }, f = w.foot(c); if (f.x >= 0 && f.y >= 0 && f.x + f.w <= nw && f.y + f.h <= nh) w.putItem(c); else dropped++; }
      if (meta.spawn) { const sx = meta.spawn.x + dx, sy = meta.spawn.y + dy; meta.spawn = w.free(sx, sy) ? { x: sx, y: sy } : null; }
      this.world = w; meta.w = nw; meta.h = nh; this.writeAll(); this.saveMeta();
      for (const o of this.online()) { o.x = Math.min(nw * TILE, Math.max(0, o.x + dx * TILE)); o.y = Math.min(nh * TILE, Math.max(0, o.y + dy * TILE)); }
      const snap = w.snapshot(meta.nextId); for (const o of this.online()) this.send(o.ws, { t: 'reset', world: snap, by: 'Server admin', ids: this.grant(), shift: { dx, dy } });
      this.addLog(by, 'resize ' + nw + 'x' + nh); this.pushSettings(); return r(true, 'World is now ' + nw + 'x' + nh + (dropped ? ', ' + dropped + ' pieces outside it were removed' : ''));
    }
    if (a === 'limits') {
      const cur = this.limits(), nl = {};
      for (const k of ['items', 'edges', 'rooms']) { const v = m[k] === undefined ? cur[k] : Math.floor(Number(m[k])); if (!Number.isFinite(v) || v < 1 || v > CAP[k]) return r(false, 'Max ' + (k === 'items' ? 'furniture' : k === 'edges' ? 'walls' : 'rooms') + ' must be between 1 and ' + CAP[k].toLocaleString('en-US')); nl[k] = v; }
      meta.limits = nl; this.world.limits = nl; this.saveMeta(); this.addLog(by, 'limits ' + nl.items + '/' + nl.edges + '/' + nl.rooms); return r(true, 'Limits saved. Pieces already built stay if you lowered a limit below what is built.');
    }
    if (a === 'spawn') {
      const x = Math.floor(Number(m.x)), y = Math.floor(Number(m.y)), W0 = this.world;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !W0.inBounds(x, y)) return r(false, 'That spot is not on the map (0 to ' + (W0.w - 1) + ' across, 0 to ' + (W0.h - 1) + ' down)');
      if (W0.floors.get(x + ',' + y) === 'water') return r(false, 'That tile is water. Pick dry ground.');
      if (!W0.free(x, y)) return r(false, 'There is furniture on that tile. Pick an empty one.');
      meta.spawn = { x, y }; this.saveMeta(); this.addLog(by, 'spawn ' + x + ',' + y); this.pushSettings(); return r(true, 'Default spawn set to ' + x + ', ' + y);
    }
    if (a === 'spawnauto') { const p = this.world.nearestFree(this.world.w >> 1, this.world.h >> 1); if (!p) return r(false, 'No free tile found'); meta.spawn = p; this.saveMeta(); this.addLog(by, 'spawn ' + p.x + ',' + p.y); this.pushSettings(); return r(true, 'Default spawn set to ' + p.x + ', ' + p.y + ' (nearest free tile to the centre)'); }
    if (a === 'spawnclear') { meta.spawn = null; this.saveMeta(); this.addLog(by, 'clear spawn'); this.pushSettings(); return r(true, 'Spawn cleared. Players start where the game puts them.'); }
    if ((a === 'texmode' || a === 'texdel' || a === 'texclear') && String(m.type || '').startsWith('c_')) return r(false, 'This is custom furniture: replace its art, or delete it under Custom furniture');
    if (a === 'cfsave') {
      const have = meta.custom || {}, id = have[m.type] ? m.type : 'c_' + Date.now().toString(36), old = have[id];
      if (!old && Object.keys(have).length >= CUSTOM_MAX) return r(false, 'This world already has ' + CUSTOM_MAX + ' custom pieces');
      const d = cleanCustom({ [id]: m.def })[id]; if (!d) return r(false, 'Give it a name');
      const items = Array.isArray(m.items) ? m.items.slice(0, 16) : [], active = Array.isArray(m.active) ? m.active.slice(0, 16) : [], files = [];
      if ((!old || old.w !== d.w || old.h !== d.h) && items.length !== 16) return r(false, 'New art is needed for all 16 colours');
      for (const [list, suffix] of [[items, ''], [active, '~1']]) for (const it of list) {
        if (!it || !COLORS.includes(it.color)) return r(false, 'Unknown colour');
        const v = cleanSvg(it.svg, d); if (v.err) return r(false, it.color + ': ' + v.err);
        files.push([it.color + suffix, v.svg]);
      }
      const resized = old && (old.w !== d.w || old.h !== d.h), n = resized ? this.dropType(id) : 0;
      d.active = active.length ? true : !!(old && old.active && !resized && !m.noActive);
      meta.tex = meta.tex || {}; const cur = meta.tex[id] || { on: true, c: {} };
      if (resized || (old && old.active && !d.active)) for (const k of Object.keys(cur.c)) if (resized || k.endsWith('~1')) { this.sql.exec('DELETE FROM tex WHERE t=? AND c=?', id, k); delete cur.c[k]; }
      for (const [c, svg] of files) { this.sql.exec('INSERT OR REPLACE INTO tex (t, c, s) VALUES (?, ?, ?)', id, c, svg); meta.texv = (meta.texv || 0) + 1; cur.c[c] = meta.texv; }
      meta.tex[id] = cur; meta.custom = { ...have, [id]: d }; this.loadCat(); this.saveMeta(); this.addLog(by, 'custom furniture', d.name); this.pushSettings();
      return r(true, d.name + ' saved' + (n ? ', ' + n + ' placed copies removed (size changed)' : ''));
    }
    if (a === 'cfdel') {
      const id = String(m.type || ''), d = meta.custom && meta.custom[id]; if (!d) return r(false, 'That is already gone');
      const n = this.dropType(id); this.sql.exec('DELETE FROM tex WHERE t=?', id); delete meta.custom[id]; if (meta.tex) delete meta.tex[id];
      meta.banned = (meta.banned || []).filter(x => x !== id); this.loadCat(); this.saveMeta(); this.addLog(by, 'delete custom furniture', d.name); this.pushSettings();
      return r(true, d.name + ' deleted, ' + n + ' placed copies removed');
    }
    if (a === 'texmode' || a === 'texset' || a === 'texdel' || a === 'texclear') {   // per-server custom furniture art
      const ty = String(m.type || ''), isF = ty === '~floor', d = isF ? null : this.cat[ty]; if (!isF && !d) return r(false, 'Unknown furniture type');
      meta.tex = meta.tex || {}; const cur = meta.tex[ty] || { on: false, c: {} };
      let msg;
      if (a === 'texmode') { cur.on = !!m.on; msg = ty + (cur.on ? ' uses your custom textures' : ' uses the default textures'); }
      else if (a === 'texset') {
        const items = (Array.isArray(m.items) ? m.items : []).slice(0, isF ? 64 : 16); if (!items.length) return r(false, 'Choose an SVG file first');
        let ok = 0; const bad = [];
        for (const it of items) {
          const co = String((it && it.color) || ''); if (!(isF ? FLOORS.concat('none') : COLORS).includes(co)) { bad.push((co || '?') + ': unknown colour'); continue; }
          const v = cleanSvg(it.svg, d); if (v.err) { bad.push(co + ': ' + v.err); continue; }
          this.sql.exec('INSERT OR REPLACE INTO tex (t, c, s) VALUES (?, ?, ?)', ty, co, v.svg); meta.texv = (meta.texv || 0) + 1; cur.c[co] = meta.texv; ok++;
        }
        if (!ok) return r(false, bad.join(' | ') || 'Nothing was saved');
        cur.on = true; msg = ok + ' texture' + (ok === 1 ? '' : 's') + ' saved for ' + ty + (bad.length ? '. Skipped: ' + bad.join(' | ') : '');
      }
      else if (a === 'texdel') { const co = String(m.color || ''); this.sql.exec('DELETE FROM tex WHERE t=? AND c=?', ty, co); delete cur.c[co]; msg = co + ' goes back to the default for ' + ty; }
      else { this.sql.exec('DELETE FROM tex WHERE t=?', ty); cur.c = {}; cur.on = false; msg = 'Custom textures removed from ' + ty; }
      if (!Object.keys(cur.c).length && !cur.on) delete meta.tex[ty]; else meta.tex[ty] = cur;
      this.saveMeta(); this.addLog(by, 'texture', ty, a); this.pushSettings(); return r(true, msg);
    }
    if (a === 'bannames') {   // exact, case-insensitive usernames that cannot join
      const list = [...new Set(String(m.list || '').split(/[\n,]+/).map(x => cleanText(x, 16).trim().toLowerCase()).filter(Boolean))].slice(0, 300);
      meta.bnames = list; this.saveMeta(); this.addLog(by, 'banned usernames', '', list.length + ' names');
      for (const o of this.online()) if (this.badName(o.name, o.kh)) { this.send(o.ws, { t: 'closed', why: 'You were kicked: inappropriate username' }); this.drop(o.ws); try { o.ws.close(4002, 'badname'); } catch (e) { /* gone */ } }
      return r(true, list.length ? list.length + ' banned username' + (list.length === 1 ? '' : 's') + ' saved' : 'Banned usernames cleared');
    }
    if (a === 'welcomemsg') {   // join messages: the new-player one beats the returning-player one when both would fire
      if (typeof m.nwelcome === 'string') meta.nwelcome = cleanText(m.nwelcome, 200, '');
      if (typeof m.welcome === 'string') meta.welcome = cleanText(m.welcome, 200, '');
      this.saveMeta(); this.addLog(by, 'welcome messages'); return r(true, 'Welcome messages saved');
    }
    if (a === 'musicvol') { const v = Math.min(0.4, Math.max(0.1, Number(m.v))); if (!Number.isFinite(v)) return r(false, 'Pick a volume between 10% and 40%'); meta.musicVol = Math.round(v * 100) / 100; this.saveMeta(); this.addLog(by, 'music volume ' + Math.round(v * 100) + '%'); this.pushSettings(); return r(true, 'Default music volume is ' + Math.round(v * 100) + '%'); }
    if (a === 'musicdel') { this.sql.exec('DELETE FROM music'); meta.music = null; this.saveMeta(); this.addLog(by, 'remove music'); this.pushSettings(); return r(true, 'Background music removed'); }
    if (a === 'music') {
      if (typeof m.data !== 'string' || !m.data) return r(false, 'Choose an mp3 file first');
      let bin; try { bin = atob(m.data); } catch (e) { return r(false, 'That file could not be read'); }
      if (bin.length > MUSIC_MAX) return r(false, 'That mp3 is too big (8 MB at most)');
      if (bin.length < 1000 || !(bin.startsWith('ID3') || (bin.charCodeAt(0) === 0xFF && (bin.charCodeAt(1) & 0xE0) === 0xE0))) return r(false, 'That does not look like an mp3 file');
      const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM music'); for (let n = 0, o = 0; o < u.length; n++, o += MUSIC_CHUNK) this.sql.exec('INSERT INTO music (n, b) VALUES (?, ?)', n, u.slice(o, o + MUSIC_CHUNK).buffer); });
      meta.music = { v: Date.now(), name: cleanText(m.name, 60, 'music.mp3'), size: u.length }; if (typeof meta.musicVol !== 'number') meta.musicVol = 0.25;
      this.saveMeta(); this.addLog(by, 'new music', meta.music.name); this.pushSettings(); return r(true, 'Background music set: ' + meta.music.name);
    }
    if (a === 'save') { this.persist(); return r(true, 'World saved'); }
    if (a === 'export') return { ok: true, msg: '', world: this.world.snapshot(meta.nextId), name: meta.name };
    if (a === 'envlock') {   // lock the current time and weather: nobody in the game can change them, and any change snaps back
      if (m.on) { meta.envLock = { night: !!meta.night, weather: meta.weather }; } else meta.envLock = null;
      this.saveMeta(); this.addLog(by, m.on ? 'lock time and weather' : 'unlock time and weather', m.on ? (meta.night ? 'night' : 'day') + ', ' + meta.weather : ''); this.enforceEnv(); this.pushSettings();
      return r(true, m.on ? 'Time and weather locked: ' + (meta.night ? 'night' : 'day') + ', ' + meta.weather : 'Time and weather unlocked');
    }
    if ((a === 'night' || a === 'weather') && meta.envLock) return r(false, 'Time and weather are locked. Unlock them first.');
    if (a === 'night') { meta.night = !!m.on; this.saveMeta(); this.bcast({ t: 'night', v: meta.night }); this.addLog(by, meta.night ? 'night' : 'day'); return r(true, meta.night ? 'It is night' : 'It is day'); }
    if (a === 'weather') { if (!WEATHER.includes(m.v)) return r(false, 'Unknown weather'); meta.weather = m.v; this.saveMeta(); this.bcast({ t: 'weather', v: m.v }); this.addLog(by, 'weather ' + m.v); return r(true, 'Weather: ' + m.v); }
    if (a === 'kickall') {
      const list = this.online(); for (const s2 of list) { this.send(s2.ws, { t: 'kick', why: 'The server admin cleared this world' + (why ? ': ' + why : '') }); const w2 = s2.ws; this.drop(w2); setTimeout(() => { try { w2.close(4001, 'kick'); } catch (e) { /* gone */ } }, 100); }
      this.addLog(by, 'kick everyone', '', why); return r(true, list.length + (list.length === 1 ? ' player was kicked' : ' players were kicked'));
    }
    if (a === 'clearchat') { this.chat = []; this.emo = []; this.chatDirty = true; this.persist(); this.addLog(by, 'clear chat'); return r(true, 'Chat history cleared'); }
    if (a === 'unbanall') { const n = [...this.sql.exec('SELECT COUNT(*) AS n FROM bans')][0].n; this.sql.exec('DELETE FROM bans'); this.addLog(by, 'unban everyone'); this.syncStaff(); return r(true, n + ' ban' + (n === 1 ? '' : 's') + ' lifted'); }
    if (a === 'addword' || a === 'delword') {
      const w = cleanWord(m.word); if (!w) return r(false, 'Type a word or phrase first');
      const list = Array.isArray(meta.words) ? meta.words.filter(x => x !== w) : [];
      if (a === 'delword') { meta.words = list; this.saveMeta(); this.addLog(by, 'allow word', w); return r(true, '"' + w + '" is allowed again'); }
      if (list.length >= MAX_WORDS) return r(false, 'That is the most banned words a world can have (' + MAX_WORDS + ')');
      list.push(w); meta.words = list; this.saveMeta(); this.addLog(by, 'ban word', w); return r(true, '"' + w + '" is banned in chat');
    }
    if (a === 'banemote' || a === 'allowemote') {
      const id = String(m.id || ''); if (!/^[\w-]{1,40}$/.test(id)) return r(false, 'Unknown emote');
      const list = Array.isArray(meta.bemotes) ? meta.bemotes.filter(x => x !== id) : [];
      if (a === 'allowemote') { meta.bemotes = list; this.saveMeta(); this.addLog(by, 'allow emote', id); this.pushSettings(); return r(true, id + ' can be used again'); }
      list.push(id); meta.bemotes = list; this.saveMeta(); this.addLog(by, 'ban emote', id);
      for (const o of this.online()) if (o.emote && o.emote.id === id) { o.emote = null; this.posDirty.add(o); }
      this.pushSettings(); return r(true, id + ' is banned. Nobody can use it here.');
    }
    if (a === 'floorsound') {   // pick the footstep sound for one floor ('auto' clears it)
      const f = String(m.type || ''), k = String(m.sound || ''); if (f !== 'none' && !FLOORS.includes(f)) return r(false, 'Unknown floor');
      if (!['auto', 'soft', 'grass', 'wood', 'stone', 'tile', 'carpet', 'gravel', 'sand', 'snow', 'mud', 'metal', 'splash', 'silent'].includes(k)) return r(false, 'Unknown sound');
      meta.fsnd = meta.fsnd && typeof meta.fsnd === 'object' ? meta.fsnd : {}; if (k === 'auto') delete meta.fsnd[f]; else meta.fsnd[f] = k;
      this.saveMeta(); this.addLog(by, 'floor sound', f + ': ' + k); this.pushSettings(); return r(true, (f === 'none' ? 'Bare ground' : f) + ' footsteps: ' + k);
    }
    if (a === 'banfloor' || a === 'allowfloor') {   // floor textures can be banned like furniture
      const f = String(m.type || ''); if (!FLOORS.includes(f)) return r(false, 'Unknown floor');
      const list = (Array.isArray(meta.bfloors) ? meta.bfloors : []).filter(x => x !== f);
      if (a === 'allowfloor') { meta.bfloors = list; this.saveMeta(); this.addLog(by, 'allow floor', f); this.pushSettings(); return r(true, f + ' floor can be used again'); }
      list.push(f); meta.bfloors = list; let n = 0;
      if (m.remove) { for (const [k, v] of [...this.world.floors]) if (v === f) { this.world.floors.delete(k); this.dirty.f.add(k); n++; } this.persistLater(); }
      this.saveMeta(); this.addLog(by, 'ban floor', f); this.pushSettings(); return r(true, f + ' floor is banned' + (m.remove ? ', ' + n + ' tiles removed (reload the world to see it)' : ''));
    }
    if (a === 'bantype' || a === 'unbantype') {
      const type = String(m.type || ''); if (!Object.prototype.hasOwnProperty.call(this.cat, type)) return r(false, 'Unknown furniture');
      const list = Array.isArray(meta.banned) ? meta.banned.filter(x => x !== type) : [];
      if (a === 'unbantype') { meta.banned = list; this.saveMeta(); this.addLog(by, 'allow furniture', type); return r(true, type + ' can be built again'); }
      list.push(type); meta.banned = list; this.saveMeta(); this.addLog(by, 'ban furniture', type);
      const n = m.remove ? this.dropType(type) : 0; return r(true, type + ' is banned' + (m.remove ? ', ' + n + ' removed' : ''));
    }
    if (a === 'deltype') { const type = String(m.type || ''); if (!Object.prototype.hasOwnProperty.call(this.cat, type)) return r(false, 'Unknown furniture'); const n = this.dropType(type); this.addLog(by, 'remove all', type); return r(true, n + ' removed'); }
    if (a === 'delitem') {
      const id = Number(m.id), k = m.kind === 'e' ? 'e' : 'i'; if (!Number.isSafeInteger(id) || !this.world.get(k, id)) return r(false, 'That is already gone');
      const t = this.world.get(k, id).type; this.removeEntity(k, id); this.bcast({ t: 'ops', d: { [k]: { [id]: null } } }); this.persistLater(); this.addLog(by, 'remove', t); return r(true, t + ' removed');
    }
    if (a === 'wipe') {
      const ids = [...this.world.items.keys()]; for (const id of ids) this.removeEntity('i', id);
      this.bcast({ t: 'ops', d: { i: Object.fromEntries(ids.map(id => [id, null])) } }); this.persistLater(); this.addLog(by, 'wipe furniture'); return r(true, ids.length + ' pieces of furniture removed');
    }
    if (a === 'reset' || a === 'import') {
      if (m.confirm !== true) return r(false, 'Not confirmed');
      const w = this.mk(meta.w, meta.h); let st = { kept: 0, dropped: 0 };
      if (a === 'import') { if (typeof m.world !== 'string' || !m.world) return r(false, 'Choose a world file first'); if (m.world.length > 3000000) return r(false, 'That world is too big'); st = w.load(m.world); }
      for (const [id, it] of [...w.items]) if (this.isBanned(it.type)) { w.dropItem(id); st.dropped++; st.kept--; }
      for (const [id, e] of [...w.edges]) if (this.isBanned(e.type)) { w.dropEdge(id); st.dropped++; st.kept--; }
      this.world = w; meta.nextId = Math.max(meta.nextId, w.maxId() + 1); this.writeAll();
      const snap = this.world.snapshot(meta.nextId); for (const o of this.online()) this.send(o.ws, { t: 'reset', world: snap, by: 'Server admin', ids: this.grant() });
      this.addLog(by, a); return r(true, a === 'import' ? 'Imported: ' + st.kept + ' kept, ' + st.dropped + ' left out' : 'The world was reset', st);
    }
    if (a === 'transfer') {
      const t = this.memberByKid(m.k); if (!t) return r(false, 'That player was not found'); if (t.kh === meta.owner) return r(false, 'They already own this world');
      const old = meta.owner; this.sql.exec('DELETE FROM bans WHERE kh=?', t.kh);
      meta.owner = t.kh; meta.ownerName = t.name; this.saveMeta(); this.sql.exec('UPDATE members SET role=?, pend=0 WHERE kh=?', 'owner', t.kh); if (old) this.sql.exec('UPDATE members SET role=? WHERE kh=?', 'admin', old);
      for (const o of this.online()) { const nr = o.kh === t.kh ? 'owner' : (o.kh === old ? 'admin' : null); if (nr) { o.role = nr; this.keep(o); this.bcast({ t: 'role', id: o.id, role: nr }); } }
      this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).setOwner(meta.id, t.kh, t.name).catch(() => {});
      this.addLog(by, 'transfer', t.name); this.pushSettings(); this.syncStaff(); this.touchRegistry(true); return r(true, t.name + ' now owns this world');
    }
    if (a === 'tp') {
      const t = this.memberByKid(m.k), s2 = t && this.byKh(t.kh); if (!t) return r(false, 'That player was not found'); if (!s2) return r(false, t.name + ' is not online');
      const W0 = this.world; let x = Math.floor(Number(m.x)), y = Math.floor(Number(m.y));
      if (m.to === 'spawn') { const p = this.spawnOf() || W0.nearestFree(W0.w >> 1, W0.h >> 1); if (!p) return r(false, 'No free tile found'); x = p.x; y = p.y; }
      if (!Number.isFinite(x) || !Number.isFinite(y) || !W0.inBounds(x, y)) return r(false, 'That spot is not on the map (0 to ' + (W0.w - 1) + ' across, 0 to ' + (W0.h - 1) + ' down)');
      if (W0.floors.get(x + ',' + y) === 'water') return r(false, 'That tile is water. Pick dry ground.');
      if (!W0.free(x, y)) return r(false, 'There is furniture on that tile. Pick an empty one.');
      s2.x = (x + 0.5) * TILE; s2.y = (y + 0.5) * TILE; s2.seat = null; s2.lock = null; s2.emote = null; s2.mv = false; s2.np = false;
      this.send(s2.ws, { t: 'snap', x: s2.x, y: s2.y }); this.posDirty.add(s2); this.flushPositions();
      this.addLog(by, 'teleport', t.name, x + ',' + y); return r(true, t.name + ' was teleported to ' + x + ', ' + y);
    }
    const mem = this.memberByKid(m.k); if (!mem) return r(false, 'That player was not found');
    if (mem.kh === meta.owner) return r(false, 'The world owner cannot be changed here. Use a recovery key.');
    const s = this.byKh(mem.kh), name = mem.name;
    const out = (code, ev, text) => { if (!s) return; this.send(s.ws, { t: ev, why: text }); const w = s.ws; this.drop(w); setTimeout(() => { try { w.close(code, ev); } catch (e) { /* gone */ } }, 100); };
    switch (a) {
      case 'kick': if (!s) return r(false, name + ' is not online'); this.addLog(by, 'kick', name, why); out(4001, 'kick', 'You were removed from this world' + (why ? ': ' + why : '')); return r(true, name + ' was kicked');
      case 'ban': this.sql.exec('INSERT OR REPLACE INTO bans (kh, name, why, at, by) VALUES (?, ?, ?, ?, ?)', mem.kh, name, why, Date.now(), by); this.addLog(by, 'ban', name, why); out(4003, 'ban', why); this.syncStaff(); return r(true, name + ' was banned');
      case 'mute': {
        const on = !!m.on; this.sql.exec('UPDATE members SET muted=? WHERE kh=?', on ? 1 : 0, mem.kh);
        if (s) { s.muted = on; this.keep(s); this.bcast({ t: 'mute', id: s.id, on }); this.send(s.ws, { t: 'sys', text: on ? 'You were muted' : 'You can chat again' }); }
        this.addLog(by, on ? 'mute' : 'unmute', name); this.syncStaff(); return r(true, name + (on ? ' was muted' : ' can chat again'));
      }
      case 'pfreeze': {   // freeze a player on the exact spot they stand on now
        const on = !!m.on; this.meta.restr = this.meta.restr || {}; const cur = this.meta.restr[mem.kh] || {};
        if (on) { if (!s) return r(false, name + ' is not online'); cur.fz = { x: s.x, y: s.y }; s.mv = false; this.posDirty.add(s); this.flushPositions(); this.send(s.ws, { t: 'snap', x: s.x, y: s.y }); this.send(s.ws, { t: 'sys', text: 'You were frozen by the server' }); }
        else { delete cur.fz; if (s) this.send(s.ws, { t: 'sys', text: 'You can move again' }); }
        if (cur.fz || cur.bd) this.meta.restr[mem.kh] = cur; else delete this.meta.restr[mem.kh];
        this.saveMeta(); this.addLog(by, on ? 'freeze' : 'unfreeze', name); this.syncStaff(); return r(true, name + (on ? ' was frozen where they stand' : ' can move again'));
      }
      case 'pbound': {   // keep a player inside a box of tiles: left, top, right, bottom
        this.meta.restr = this.meta.restr || {}; const cur = this.meta.restr[mem.kh] || {};
        if (m.clear) { delete cur.bd; if (s) this.send(s.ws, { t: 'sys', text: 'Your movement area was removed' }); }
        else {
          const W0 = this.world, v = [m.x1, m.y1, m.x2, m.y2].map(n => Math.floor(Number(n)));
          if (v.some(n => !Number.isFinite(n))) return r(false, 'Give four numbers: left, top, right, bottom');
          const x1 = Math.min(v[0], v[2]), x2 = Math.max(v[0], v[2]), y1 = Math.min(v[1], v[3]), y2 = Math.max(v[1], v[3]);
          if (!W0.inBounds(x1, y1) || !W0.inBounds(x2, y2)) return r(false, 'The box must be on the map (0 to ' + (W0.w - 1) + ' across, 0 to ' + (W0.h - 1) + ' down)');
          cur.bd = { x1, y1, x2, y2 };
          if (s) { s.x = Math.min(Math.max(s.x, x1 * TILE), (x2 + 1) * TILE - 1); s.y = Math.min(Math.max(s.y, y1 * TILE), (y2 + 1) * TILE - 1); this.send(s.ws, { t: 'snap', x: s.x, y: s.y }); this.posDirty.add(s); this.flushPositions(); this.send(s.ws, { t: 'sys', text: 'You can only move inside a limited area' }); }
        }
        if (cur.fz || cur.bd) this.meta.restr[mem.kh] = cur; else delete this.meta.restr[mem.kh];
        this.saveMeta(); this.addLog(by, m.clear ? 'remove boundary' : 'boundary', name, m.clear ? '' : [cur.bd.x1, cur.bd.y1, cur.bd.x2, cur.bd.y2].join(',')); this.syncStaff();
        return r(true, m.clear ? name + ' is free to roam again' : name + ' is kept inside ' + cur.bd.x1 + ', ' + cur.bd.y1 + ' to ' + cur.bd.x2 + ', ' + cur.bd.y2);
      }
      case 'tell': { const text = cleanText(m.text, 200); if (!text) return r(false, 'Write a message first'); if (!s) return r(false, name + ' is not online'); this.send(s.ws, { t: 'sys', text: 'Server: ' + text }); this.addLog(by, 'message', name, text); return r(true, 'Sent to ' + name); }
      case 'rename': {
        const nn = cleanText(m.name, 16); if (!nn) return r(false, 'Type a name first');
        this.sql.exec('UPDATE members SET name=? WHERE kh=?', nn, mem.kh);
        if (s) { s.name = nn; this.keep(s); this.bcast({ t: 'prof', id: s.id, name: nn, look: s.look }); }
        this.addLog(by, 'rename', name, nn); this.syncStaff(); return r(true, name + ' is now called ' + nn);
      }
      case 'forget': { if (s) out(4001, 'kick', 'You were removed from this world'); this.sql.exec('DELETE FROM members WHERE kh=?', mem.kh); this.addLog(by, 'forget', name); this.syncStaff(); return r(true, name + ' was removed from the player list'); }
      case 'wladd': case 'wlrem': { const add = a === 'wladd'; this.sql.exec('UPDATE members SET wl=?, pend=? WHERE kh=?', add ? 1 : 0, add ? 0 : mem.pend, mem.kh); this.addLog(by, add ? 'allow' : 'unallow', name); this.syncStaff(); return r(true, name + (add ? ' may join' : ' was taken off the list')); }
      case 'role': {
        const role = String(m.role || ''); if (!['visitor', 'builder', 'mod', 'admin'].includes(role)) return r(false, 'Unknown role');
        this.sql.exec('UPDATE members SET role=?, pend=0 WHERE kh=?', role, mem.kh);
        if (s) { s.role = role; this.keep(s); this.bcast({ t: 'role', id: s.id, role }); }
        this.addLog(by, 'role ' + role, name); this.syncStaff(); return r(true, name + ' is now ' + role);
      }
    }
    return r(false, 'Unknown action');
  }
  dropType(type) {
    const acc = { i: {}, e: {} }; let n = 0;
    for (const [id, it] of [...this.world.items]) if (it.type === type) { this.removeEntity('i', id); acc.i[id] = null; n++; }
    for (const [id, e] of [...this.world.edges]) if (e.type === type) { this.removeEntity('e', id); acc.e[id] = null; n++; }
    if (n) { this.bcast({ t: 'ops', d: this.trim(acc) }); this.persistLater(); }
    return n;
  }
  async musicGet() {
    if (!this.meta || !this.meta.music) return null;
    const parts = [...this.sql.exec('SELECT b FROM music ORDER BY n')].map(r => new Uint8Array(r.b)), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return { v: this.meta.music.v, data: out };
  }
  async adminMap() {
    if (!this.meta) return null;
    const W = this.world, cat = {}; for (const [k, d] of Object.entries(this.cat)) cat[k] = [d.w, d.h, d.edge ? 1 : 0];
    const floors = {}; for (const [k, v] of W.floors) floors[k] = v;
    return { w: W.w, h: W.h, cat, floors, rooms: [...W.rooms.values()].map(r => ({ id: r.id, name: r.name, x: r.x, y: r.y, w: r.w, h: r.h, floor: r.floor })),
      items: [...W.items.values()].slice(0, 60000).map(i => [i.id, i.type, i.x, i.y, i.rot, i.color]), edges: [...W.edges.values()].slice(0, 120000).map(e => [e.id, e.type, e.o, e.x, e.y, e.color]), cut: W.items.size > 60000 || W.edges.size > 120000, night: !!this.meta.night, weather: this.meta.weather, spawn: this.spawnOf(), dspawn: this.spawnOf() ? null : W.nearestFree(W.w >> 1, W.h >> 1) };
  }
  async adminLive() {
    if (!this.meta) return null;
    return { t: Date.now(), players: this.online().map(o => ({ k: o.kid, name: o.name, role: o.role, x: o.x / TILE, y: o.y / TILE, dir: o.dir, mv: !!o.mv, np: !!o.np, muted: !!o.muted, emote: o.emote ? o.emote.id : null, emoteWith: o.emote && o.emote.with ? (this.byId(o.emote.with) || {}).name || '?' : null })) };
  }
  // messages between players' on call and active scripts. Everyone (the sender too) gets them in one order, so scripts can agree on who was first.
  onScriptMsg(s, m) {
    if (!s.bk.smsg.take() || !m.d || typeof m.d !== 'object' || JSON.stringify(m.d).length > 2000) return;
    const to = Array.isArray(m.to) ? new Set(m.to.slice(0, 50)) : null;
    for (const o of this.online()) if (!to || to.has(o.id) || o.id === s.id) this.send(o.ws, { t: 'smsg', from: s.id, d: m.d });
  }
  // the history is what players' devices report; the script name is checked against the world's own list
  async onScriptCall(s, m) {
    if (!s.bk.script.take()) return;
    const p = (await this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).pluginList(this.meta.id)).find(x => x.id === m.id && x.on);
    if (!p) return;
    const how = ['button', 'command', 'join', 'playerjoin', 'chat', 'timer', 'script', 'start', 'stop', 'error'].includes(m.how) ? m.how : 'script';
    this.sql.exec('INSERT INTO scalls (t, script, who, how, note) VALUES (?, ?, ?, ?, ?)', Date.now(), p.name, s.name, how, cleanText(m.note, 120, ''));
    this.sql.exec('DELETE FROM scalls WHERE n <= (SELECT MAX(n) FROM scalls) - 1000');
  }
  scriptHistory() { return [...this.sql.exec('SELECT t, script, who, how, note FROM scalls ORDER BY n DESC LIMIT 300')]; }
  clearScriptHistory() { this.sql.exec('DELETE FROM scalls'); }
  async scriptsChanged() {   // what players allowed is no longer what the world runs: send them out so they are asked again
    for (const o of this.online()) { this.send(o.ws, { t: 'closed', why: 'The scripts of this world changed. Join again to review them.' }); const w = o.ws; this.drop(w); setTimeout(() => { try { w.close(4010, 'scripts'); } catch (e) { /* gone */ } }, 80); }
  }
  async shutdown() {   // the server owner switched the whole server off: tell everyone and close their connections
    for (const o of this.online()) { this.send(o.ws, { t: 'closed', why: 'This server was switched off by its owner. Try again later.' }); const w = o.ws; this.drop(w); setTimeout(() => { try { w.close(4011, 'off'); } catch (e) { /* gone */ } }, 100); }
  }
  async destroy() {
    if (!this.meta) return;
    for (const [ws] of this.sess) { this.send(ws, { t: 'closed', why: 'This world was deleted by its owner' }); try { ws.close(4010, 'deleted'); } catch (e) { /* gone */ } }
    this.sess.clear(); this.meta = null; clearInterval(this.iv); this.iv = 0;
    await this.ctx.storage.deleteAll();
  }

  // ---- whole-world export and import (server owner only; index.js checks the key) ---------------------------------------------
  /** One page of everything stored for this world. after = 0 to start; next = null when that kind is finished. */
  async dump(kind, after) {
    if (!this.meta) return null;
    this.persist();
    if (kind === 'head') return { meta: this.meta, log: this.log, chat: this.chat, act: this.act, wind: this.wind || null };
    after = Number(after) || 0;
    if (kind === 'music') {
      const r = [...this.sql.exec('SELECT n, b FROM music WHERE n>=? ORDER BY n LIMIT 1', after)][0];
      if (!r) return { rows: [], next: null };
      const u = new Uint8Array(r.b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return { rows: [btoa(s)], next: r.n + 1 };
    }
    const table = DUMP[kind]; if (!table) return null;
    const rows = []; let size = 0, last = after, more = false;
    for (const r of this.sql.exec('SELECT rowid AS _n, * FROM ' + table + ' WHERE rowid>? ORDER BY rowid LIMIT 4000', after)) {
      const { _n, ...row } = r; rows.push(row); last = _n; size += JSON.stringify(row).length;
      if (size > PAGE) { more = true; break; }
    }
    return { rows, next: more || rows.length === 4000 ? last : null };
  }
  async restoreBegin() { this.tables(); this.sql.exec('DELETE FROM stage'); return { ok: true }; }
  async restorePart(kind, rows) {
    if (!(kind in DUMP) && kind !== 'music') return { ok: false, msg: 'Unknown part' };
    this.tables();
    this.ctx.storage.transactionSync(() => { for (const r of Array.isArray(rows) ? rows : []) this.sql.exec('INSERT INTO stage (k, v) VALUES (?, ?)', kind, JSON.stringify(r)); });
    return { ok: true };
  }
  /** Checks everything staged, then swaps it in for whatever this world held, in one transaction. */
  async restoreCommit({ head, id, fresh }) {
    await ensureFloors().catch(() => {});
    const src = head && head.meta; if (!src || typeof src !== 'object') return { ok: false, msg: 'This zip has no world settings' };
    if (!KEY_RE.test(String(src.owner || ''))) return { ok: false, msg: 'This zip has no valid world owner' };
    this.tables();
    const meta = cleanMeta(src, id, fresh), custom = cleanCustom(src && src.custom), cat = { ...catalog, ...custom }, world = new World(cat, meta.w, meta.h); meta.custom = custom; world.limits = { items: CAP.items, edges: CAP.edges, rooms: CAP.rooms };
    let dropped = 0;
    const staged = function* (sql, k) { for (const r of sql.exec('SELECT v FROM stage WHERE k=? ORDER BY n', k)) yield JSON.parse(r.v); };
    for (const r of staged(this.sql, 'ent')) {
      let o = null; try { o = JSON.parse(r.v); } catch (e) { /* bad row */ }
      const n = o && o.id, c = Number.isSafeInteger(n) && n > 0 && n < 2147483647 && ['i', 'e', 'r'].includes(r.k) ? world.cleanEntity(r.k, n, o, null) : null;
      if (!c) { dropped++; continue; }
      if (r.k === 'i') world.putItem(c); else if (r.k === 'e') world.putEdge(c); else world.rooms.set(n, c);
    }
    for (const r of staged(this.sql, 'flr')) { const m = /^(\d+),(\d+)$/.exec(String(r.c)); if (m && world.inBounds(+m[1], +m[2]) && FLOORS.includes(r.v)) world.floors.set(r.c, r.v); else dropped++; }
    const textures = [];
    for (const r of staged(this.sql, 'tex')) {
      const isF = r.t === '~floor', known = isF || Object.prototype.hasOwnProperty.call(cat, r.t), colors = isF ? FLOORS.concat('none') : COLORS;
      const v = known && colors.includes(String(r.c).replace(/~1$/, '')) ? cleanSvg(r.s, isF ? null : cat[r.t]) : { err: 'unknown' };
      if (v.err) dropped++; else textures.push([r.t, r.c, v.svg]);
    }
    // the texture list is rebuilt from the files that passed; which pieces had custom art switched on comes from the zip
    const tex = {}, was = src.tex && typeof src.tex === 'object' ? src.tex : {};
    for (const [t, c] of textures) { tex[t] = tex[t] || { on: !!(was[t] && was[t].on), c: {} }; meta.texv = (meta.texv || 0) + 1; tex[t].c[c] = meta.texv; }
    meta.tex = tex;
    const parts = []; let musicLen = 0;
    for (const b64 of staged(this.sql, 'music')) { let bin; try { bin = atob(String(b64)); } catch (e) { return { ok: false, msg: 'The music file is damaged' }; } musicLen += bin.length; if (musicLen > MUSIC_MAX) return { ok: false, msg: 'The music file is over 8 MB' }; const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); parts.push(u); }
    if (musicLen) meta.music = { v: Date.now(), name: cleanText(src.music && src.music.name, 60, 'music.mp3'), size: musicLen };
    if (meta.spawn && !world.free(meta.spawn.x, meta.spawn.y)) meta.spawn = null;
    meta.nextId = Math.max(1000, num(src.nextId, 0, 2147000000, 0), world.maxId() + 1);
    const role = r => (Object.prototype.hasOwnProperty.call(RANKS, r) ? r : 'visitor'), int = v => (Number.isFinite(v) ? v : 0);
    const list = v => (Array.isArray(v) ? v : []);
    this.ctx.storage.transactionSync(() => {
      for (const t of ['kv', 'ent', 'flr', 'members', 'bans', 'tex', 'music']) this.sql.exec('DELETE FROM ' + t);
      for (const k of ['i', 'e', 'r']) for (const [n, o] of world.maps(k)) this.sql.exec('INSERT INTO ent (k, id, v) VALUES (?, ?, ?)', k, n, JSON.stringify(o));
      for (const [c, v] of world.floors) this.sql.exec('INSERT INTO flr (c, v) VALUES (?, ?)', c, v);
      for (const r of staged(this.sql, 'members')) if (KEY_RE.test(String(r.kh))) this.sql.exec('INSERT OR REPLACE INTO members (kh, name, role, seen, first, muted, wl, pend) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', r.kh, cleanText(r.name, 16, 'Guest'), role(r.role), int(r.seen), int(r.first), r.muted ? 1 : 0, r.wl ? 1 : 0, r.pend ? 1 : 0);
      this.sql.exec('INSERT OR IGNORE INTO members (kh, name, role, seen, first) VALUES (?, ?, ?, ?, ?)', meta.owner, meta.ownerName, 'owner', Date.now(), Date.now());
      for (const r of staged(this.sql, 'bans')) if (KEY_RE.test(String(r.kh))) this.sql.exec('INSERT OR REPLACE INTO bans (kh, name, why, at, by) VALUES (?, ?, ?, ?, ?)', r.kh, cleanText(r.name, 16, 'Guest'), cleanText(r.why, 80), int(r.at), cleanText(r.by, 40));
      for (const [t, c, s] of textures) this.sql.exec('INSERT OR REPLACE INTO tex (t, c, s) VALUES (?, ?, ?)', t, c, s);
      parts.forEach((u, n) => this.sql.exec('INSERT INTO music (n, b) VALUES (?, ?)', n, u.buffer));
      const put = (k, v) => this.sql.exec('INSERT INTO kv (k, v) VALUES (?, ?)', k, JSON.stringify(v));
      put('meta', meta); put('log', list(head.log).slice(-40)); put('chat', list(head.chat).slice(-150)); put('act', list(head.act).slice(-100));
      if (head.wind && typeof head.wind === 'object') put('wind', head.wind);
      this.sql.exec('DELETE FROM stage');
    });
    // everyone inside is looking at the old world: send them out, then load what was just stored
    for (const [ws] of this.sess) { this.send(ws, { t: 'closed', why: 'The server owner restored this world. Join again.' }); try { ws.close(4010, 'restored'); } catch (e) { /* gone */ } }
    this.sess.clear(); clearInterval(this.iv); this.iv = 0; this.posDirty.clear(); for (const s of Object.values(this.dirty)) s.clear();
    this.metaDirty = this.logDirty = this.chatDirty = this.actDirty = false; this.wind = null; this.npc = null; this.emo = [];
    this.open();
    return { ok: true, items: world.items.size, edges: world.edges.size, rooms: world.rooms.size, floors: world.floors.size, textures: textures.length, dropped,
      row: { name: meta.name, descr: meta.desc, pub: meta.public ? 1 : 0, max: meta.max, players: 0, owner: meta.ownerName, locked: meta.locked ? 1 : 0, wl: meta.wl ? 1 : 0, defrole: meta.defaultRole }, okh: meta.owner, created: meta.created };
  }

  // ---- connections ---------------------------------------------------------------------------------------------------------
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    if (!this.meta) { server.accept(); server.send(JSON.stringify({ t: 'err', code: 'gone', msg: 'This world no longer exists' })); server.close(4010, 'gone'); return new Response(null, { status: 101, webSocket: client }); }
    this.ctx.acceptWebSocket(server);
    const s = this.fresh(server); this.sess.set(server, s); server.serializeAttachment({ s: 'new' });
    this.schedule();
    return new Response(null, { status: 101, webSocket: client });
  }
  fresh(ws) { return { ws, state: 'new', t: Date.now(), last: Date.now(), bk: { pos: new Bucket(30, 40), ops: new Bucket(150, 1500), chat: new Bucket(0.6, 5), adm: new Bucket(5, 40), prof: new Bucket(0.5, 3), ids: new Bucket(0.5, 3), misc: new Bucket(10, 30), duo: new Bucket(8, 16), script: new Bucket(1, 20), smsg: new Bucket(20, 60) } }; }
  adoptAll() {      // after the object slept: rebuild the sessions from what each socket remembered
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(), s = this.fresh(ws);
      if (a && a.id) Object.assign(s, { state: 'in', id: a.id, kh: a.kh, kid: kidOf(a.kh), name: a.name, look: a.look, role: a.role, muted: !!a.muted, joined: a.joined, np: true, x: 0, y: 0, dir: 'down', mv: false, seat: null, lock: null, emote: null });
      this.sess.set(ws, s);
      const seq = parseInt(String(s.id || '').slice(1), 36); if (seq >= this.seq) this.seq = seq + 1;
    }
    this.elect(true);
  }
  keep(s) { try { s.ws.serializeAttachment({ s: 'in', id: s.id, kh: s.kh, name: s.name, look: s.look, role: s.role, muted: s.muted, joined: s.joined }); } catch (e) { /* closed */ } }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { /* closed */ } }
  bcast(o, except) { const t = JSON.stringify(o); for (const [ws, s] of this.sess) if (s.state === 'in' && ws !== except) this.send(ws, t); }
  online() { return [...this.sess.values()].filter(s => s.state === 'in'); }
  byId(id) { for (const s of this.sess.values()) if (s.state === 'in' && s.id === id) return s; return null; }
  byKh(kh) { for (const s of this.sess.values()) if (s.state === 'in' && s.kh === kh) return s; return null; }
  pub(s) { return { id: s.id, name: s.name, look: s.look, role: s.role, muted: !!s.muted, x: s.x, y: s.y, dir: s.dir, mv: s.mv, seat: s.seat, lock: s.lock, emote: s.emote, np: s.np ? 1 : 0 }; }
  infoOf(admin) {
    const m = this.meta, o = { id: m.id, name: m.name, desc: m.desc, public: m.public, max: m.max, defaultRole: m.defaultRole, locked: !!m.locked, frozen: !!m.frozen, wl: !!m.wl, owner: m.ownerName, created: m.created, cv: CV, players: this.online().length };
    o.envLock = m.envLock ? { night: !!m.envLock.night, weather: m.envLock.weather } : null; o.fsnd = m.fsnd && typeof m.fsnd === 'object' ? { ...m.fsnd } : {}; o.bemotes = Array.isArray(m.bemotes) ? m.bemotes.slice() : []; o.bfloors = Array.isArray(m.bfloors) ? m.bfloors.slice() : [];
    o.spawn = this.spawnOf(); o.music = m.music ? { v: m.music.v, name: m.music.name } : null; o.mvol = typeof m.musicVol === 'number' ? m.musicVol : 0.25;
    o.custom = m.custom || {};
    o.tex = {}; for (const [t, x] of Object.entries(m.tex || {})) if (x && x.on && x.c && Object.keys(x.c).length) o.tex[t] = x.c;
    if (admin) { o.invite = m.invite; o.nwelcome = m.nwelcome || ''; o.welcome = m.welcome || ''; o.bnames = Array.isArray(m.bnames) ? m.bnames.slice() : []; o.texAll = m.tex || {}; o.floors = FLOORS.slice(); }
    return o;
  }
  grant() { const a = this.meta.nextId; this.meta.nextId += BLOCK; this.saveMeta(); return [a, a + BLOCK]; }
  addChat(id, name, role, text) { this.chat.push({ t: Date.now(), id, name, role, text }); if (this.chat.length > 150) this.chat.shift(); this.chatDirty = true; }
  addAct(e, name) { this.act.push({ t: Date.now(), e, name }); if (this.act.length > 100) this.act.shift(); this.actDirty = true; this.schedule(); }
  addLog(by, a, to, why) {
    this.log.push({ t: Date.now(), by, a, to: to || '', why: why || '' }); if (this.log.length > 40) this.log.shift(); this.logDirty = true;
    try {   // tell the server's notification feed
      const m = this.meta || {}, txt = String(by) + ': ' + String(a) + (to ? ' \u2192 ' + to : '') + (why ? ' (' + why + ')' : '');
      this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).addNote({ kind: 'world', room: m.id || '', wname: m.name || '', who: String(by), text: txt }).catch(() => {});
    } catch (e) { /* the feed is optional */ }
  }

  badName(name, kh) { const l = this.meta && this.meta.bnames; return !!(Array.isArray(l) && l.length && kh !== this.meta.owner && l.includes(String(name || '').trim().toLowerCase())); }
  deny(ws, code, msg) { this.send(ws, { t: 'err', code, msg }); setTimeout(() => { try { ws.close(4002, code); } catch (e) { /* gone */ } }, 80); }

  async webSocketMessage(ws, data) {
    if (!this.meta || typeof data !== 'string' || data.length > 700000) return;
    let s = this.sess.get(ws); if (!s) { s = this.fresh(ws); this.sess.set(ws, s); }
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    s.last = Date.now(); this.msgN++;
    try {
      if (s.state === 'new') { if (m.t === 'hello') await this.hello(ws, s, m); return; }
      if (s.state !== 'in') return;
      this.onMsg(ws, s, m);
    } catch (e) { console.error('room', m.t, e && e.stack || e); }
  }
  webSocketClose(ws) { this.drop(ws); }
  webSocketError(ws) { this.drop(ws); }

  async hello(ws, s, m) {
    s.state = 'auth';
    const meta = this.meta;
    if (m.proto !== PROTO) return this.deny(ws, 'proto', 'This server speaks a different version of Blockhaven online play. Refresh the game and try again.');
    if (typeof m.key !== 'string' || !KEY_RE.test(m.key)) return this.deny(ws, 'key', 'Your player key is not valid');
    const kh = await sha256hex(m.key);
    if (!this.meta || !this.sess.has(ws)) return;
    const stamp = await this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).pluginStamp(meta.id);
    if (!this.meta || !this.sess.has(ws)) return;
    if (stamp && m.scripts !== stamp) return this.deny(ws, 'scripts', 'This world runs scripts. You must allow them to join. Refresh the game if you were not asked.');
    const name = cleanText(m.name, 16, 'Guest'), look = cleanLook(m.look), now = Date.now();
    if (this.badName(name, kh)) return this.deny(ws, 'badname', 'You were kicked: inappropriate username. Pick a different name and try again.');
    const ban = [...this.sql.exec('SELECT * FROM bans WHERE kh=?', kh)][0];
    if (ban) { this.send(ws, { t: 'ban', why: ban.why || '' }); setTimeout(() => { try { ws.close(4003, 'banned'); } catch (e) { /* gone */ } }, 80); return; }
    let mem = this.member(kh); const isOwner = kh === meta.owner;
    const firstJoin = !mem || !!mem.pend;   // never actually been inside before
    const role = isOwner ? 'owner' : (mem && !mem.pend ? mem.role : null), rank = rankOf(role || 'visitor');
    if (rank < 2) {
      const noteAttempt = () => { if (mem) this.sql.exec('UPDATE members SET name=?, seen=? WHERE kh=?', name, now, kh); else this.sql.exec('INSERT INTO members (kh, name, role, seen, first, pend) VALUES (?, ?, ?, ?, ?, 1)', kh, name, 'visitor', now, now); this.syncStaff(); };
      if (meta.locked) return this.deny(ws, 'locked', 'This server is locked right now. Try again later.');
      if (meta.wl && !(mem && mem.wl)) { noteAttempt(); return this.deny(ws, 'wl', 'Only players on the owner\'s list can join this world.'); }
      if (!meta.public && !(mem && !mem.pend) && m.invite !== meta.invite) return this.deny(ws, 'private', 'This world is private. Ask its owner for an invite link.');
      if (this.online().length >= meta.max) return this.deny(ws, 'full', 'This world is full (' + meta.max + ' players).');
    }
    const other = this.byKh(kh);
    if (other) { this.send(other.ws, { t: 'closed', why: 'You joined this world from somewhere else' }); this.drop(other.ws); try { other.ws.close(4004, 'replaced'); } catch (e) { /* gone */ } }
    let finalRole = role;
    if (!finalRole) finalRole = meta.defaultRole;
    if (mem) this.sql.exec('UPDATE members SET name=?, seen=?, pend=0, role=? WHERE kh=?', name, now, finalRole, kh);
    else { this.sql.exec('INSERT INTO members (kh, name, role, seen, first) VALUES (?, ?, ?, ?, ?)', kh, name, finalRole, now, now); mem = { muted: 0 }; }
    Object.assign(s, { state: 'in', id: 'p' + (this.seq++).toString(36), kh, kid: kidOf(kh), name, look, role: finalRole, muted: !!(mem && mem.muted), joined: now, np: true, x: 0, y: 0, dir: 'down', mv: false, seat: null, lock: null, emote: null });
    this.keep(s); this.elect();
    this.send(ws, { t: 'welcome', id: s.id, role: s.role, room: this.infoOf(rankOf(s.role) >= 3), leader: this.leaderId, players: this.online().filter(o => o !== s).map(o => this.pub(o)), world: this.world.snapshot(this.meta.nextId), night: !!meta.night, weather: meta.weather, wind: this.wind, npc: this.npc, ids: this.grant(), cv: CV }); if (this.meta.envLock) this.enforceEnv(ws);
    { const wm = (firstJoin && meta.nwelcome) ? meta.nwelcome : meta.welcome; if (wm) this.send(ws, { t: 'sys', text: 'Server: ' + wm }); }   // New Player Welcome Message > Welcome Message: only one is ever sent
    this.addAct('join', name);
    this.bcast({ t: 'join', p: this.pub(s) }, ws);
    this.syncStaff(); this.touchRegistry(); this.schedule(); this.timers();
  }

  drop(ws) {
    const s = this.sess.get(ws); if (!s) return; this.sess.delete(ws);
    const was = s.state === 'in'; s.state = 'gone';
    if (was) {
      this.posDirty.delete(s);
      try { if (this.meta) this.sql.exec('UPDATE members SET seen=? WHERE kh=?', Date.now(), s.kh); } catch (e) { /* storage gone */ }
      this.addAct('leave', s.name);
      this.bcast({ t: 'leave', id: s.id }); this.elect(); this.syncStaff(); this.touchRegistry(); this.timers();
      if (!this.online().length) this.persist();
    }
  }
  elect(quiet) {
    const on = this.online().sort((a, b) => a.joined - b.joined), id = on.length ? on[0].id : null;
    if (id !== this.leaderId) { this.leaderId = id; if (!quiet && id) this.bcast({ t: 'leader', id }); }
  }

  // ---- messages from a player ------------------------------------------------------------------------------------------------
  onMsg(ws, s, m) {
    const rank = rankOf(s.role);
    switch (m.t) {
      case 'smsg': return this.onScriptMsg(s, m);
      case 'scall': return this.onScriptCall(s, m);
      case 'pos': return this.onPos(s, m);
      case 'chat': return this.onChat(ws, s, m);
      case 'ops': return this.onOps(ws, s, m);
      case 'prof': return this.onProf(s, m);
      case 'ids': if (s.bk.ids.take()) this.send(ws, { t: 'ids', ...(() => { const [a, b] = this.grant(); return { a, b }; })() }); return;
      case 'night': if (this.meta.envLock) { this.enforceEnv(s.ws); this.send(s.ws, { t: 'sys', text: 'Time and weather are locked on this world' }); return; } if (rank >= 1 && s.bk.misc.take()) { this.meta.night = !!m.v; this.saveMeta(); this.bcast({ t: 'night', v: this.meta.night }); } return;
      case 'weather': if (this.meta.envLock) { this.enforceEnv(s.ws); this.send(s.ws, { t: 'sys', text: 'Time and weather are locked on this world' }); return; } if (rank >= 1 && WEATHER.includes(m.v) && s.bk.misc.take()) { this.meta.weather = m.v; this.saveMeta(); this.bcast({ t: 'weather', v: m.v }); } return;
      case 'wind': {
        if (s.id !== this.leaderId || !m.w || typeof m.w !== 'object' || !s.bk.misc.take()) return;
        const w = {}; for (const k of ['dx', 'dy', 's', 'ox', 'oy']) w[k] = num(m.w[k], -1e6, 1e6);
        this.wind = w; this.bcast({ t: 'wind', w }, ws); return;
      }
      case 'npc': {
        if (s.id !== this.leaderId || !m.d || typeof m.d !== 'object') return;
        const txt = JSON.stringify(m.d); if (txt.length > 90000) return;
        this.npc = m.d; this.bcast({ t: 'npc', d: m.d }, ws); return;
      }
      case 'duo': {
        if (typeof m.to !== 'string' || !s.bk.duo.take()) return;
        const to = this.byId(m.to); if (!to) return;
        if (m.k === 'req' && typeof m.id === 'string' && this.emoteBanned(m.id)) return this.send(ws, { t: 'sys', text: 'That emote is banned in this world' });
        const o = { ...m, from: s.id, to: m.to }; if (JSON.stringify(o).length > 2000) return;
        this.send(to.ws, o); return;
      }
      case 'adm': return this.onAdm(ws, s, m);
      case 'perf': return this.onPerf(s, m);
      case 'bye': this.drop(ws); try { ws.close(1000, 'bye'); } catch (e) { /* gone */ } return;
    }
  }

  // ---- performance reports: every minute the server quietly asks each player for their recent fps (one number per second) ----
  onPerf(s, m) {
    if (!Array.isArray(m.f) || !s.bk.misc.take()) return;
    const f = m.f.slice(-150).map(v => num(v, 0, 240, -1)).filter(v => v >= 0); if (!f.length) return;
    const sorted = f.slice().sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length, low = sorted[Math.floor(sorted.length * 0.05)];
    this.pfCur.set(s.kid, { name: s.name, avg: Math.round(avg), low: Math.round(low), min: sorted[0], n: f.length, dev: m.d === 'phone' ? 'phone' : 'desktop', t: Date.now() });
  }
  flushPerf(now) {   // merge what came back into one balanced point: every player counts the same, however long they played
    const list = [...this.pfCur.values()];
    this.msgRate = this.msgN / Math.max(1, (now - this.msgSince) / 1000); this.msgN = 0; this.msgSince = now;
    if (list.length) {
      const mean = k => list.reduce((a, b) => a + b[k], 0) / list.length;
      this.pfHist.push({ t: now, n: list.length, avg: Math.round(mean('avg')), low: Math.round(mean('low')), min: Math.min(...list.map(x => x.min)), msgs: Math.round(this.msgRate * 10) / 10, online: this.online().length });
      if (this.pfHist.length > 60) this.pfHist.shift();
      this.pfLast = new Map(this.pfCur);
    }
    this.pfCur = new Map();
  }
  askPerf(now) { if (!this.pfAsk) { this.pfAsk = now; return; } if (now - this.pfAsk < 60000) return; this.flushPerf(now); this.pfAsk = now; if (this.online().length) this.bcast({ t: 'perfask' }); }
  perfReport() {
    const now = Date.now(), cur = new Map([...this.pfLast, ...this.pfCur]), pl = [...cur.values()].filter(x => now - x.t < 300000), on = new Set(this.online().map(o => o.kid));
    let db = 0; try { db = this.sql.databaseSize || 0; } catch (e) { /* not available */ }
    return { boot: this.boot, now, sockets: this.sess.size, online: this.online().length, msgRate: Math.round(this.msgRate * 10) / 10, db, hist: this.pfHist.slice(), chatKept: this.chat.length,
      players: [...cur.entries()].filter(([k, x]) => on.has(k) && now - x.t < 300000).map(([k, x]) => ({ k, name: x.name, avg: x.avg, low: x.low, min: x.min, dev: x.dev, ago: now - x.t })), reporting: pl.length };
  }

  onPos(s, m) {
    if (!s.bk.pos.take()) return;
    const W = this.world.w * TILE, H = this.world.h * TILE;
    s.x = num(m.x, 0, W, s.x); s.y = num(m.y, 0, H, s.y);
    s.dir = DIRS.includes(m.dir) ? m.dir : 'down'; s.mv = !!m.mv; s.np = false;
    const rs = this.meta && this.meta.restr && this.meta.restr[s.kh];   // admin freeze / boundary box
    if (rs && (rs.fz || rs.bd)) {
      const ox = s.x, oy = s.y;
      if (rs.fz) { s.x = rs.fz.x; s.y = rs.fz.y; }
      else { s.x = Math.min(Math.max(s.x, rs.bd.x1 * TILE), (rs.bd.x2 + 1) * TILE - 1); s.y = Math.min(Math.max(s.y, rs.bd.y1 * TILE), (rs.bd.y2 + 1) * TILE - 1); }
      if (s.x !== ox || s.y !== oy) { if (rs.fz) s.mv = false; const nw = Date.now(); if (!s.snapAt || nw - s.snapAt > 100) { s.snapAt = nw; this.send(s.ws, { t: 'snap', x: s.x, y: s.y }); } }
    }
    s.seat = this.small(m.seat, 400); s.lock = m.lock && typeof m.lock === 'object' && typeof m.lock.anim === 'string' ? { anim: cleanText(m.lock.anim, 30) } : null;
    const e = m.emote, prevE = s.emote; s.emote = null;
    if (e && typeof e.id === 'string' && this.emoteBanned(e.id)) { if (!s.emoNote || Date.now() - s.emoNote > 3000) { s.emoNote = Date.now(); this.send(s.ws, { t: 'sys', text: 'That emote is banned in this world' }); } }
    else if (e && typeof e.id === 'string' && Number.isFinite(e.n)) { s.emote = { id: e.id.slice(0, 40), n: e.n }; if (typeof e.with === 'string') { s.emote.with = e.with.slice(0, 16); s.emote.role = e.role === 1 ? 1 : 0; s.emote.side = e.side === 1 ? 1 : -1; } }
    if (s.emote && (!prevE || prevE.id !== s.emote.id || prevE.with !== s.emote.with)) this.addEmote(s);
    this.posDirty.add(s);
  }
  emoteBanned(id) { const l = this.meta && this.meta.bemotes; return Array.isArray(l) && l.includes(String(id).slice(0, 40)); }
  addEmote(s) {
    const p = s.emote.with ? this.byId(s.emote.with) : null;
    this.emo.push({ t: Date.now(), name: s.name, id: s.emote.id, with: s.emote.with ? (p ? p.name : '?') : null }); if (this.emo.length > 100) this.emo.shift();
  }
  small(v, max) { if (!v || typeof v !== 'object') return null; const c = cleanState(v); return c && JSON.stringify(c).length <= max ? c : null; }
  flushPositions() {
    if (!this.posDirty.size) return;
    const l = [...this.posDirty].filter(s => s.state === 'in').map(s => ({ id: s.id, x: s.x, y: s.y, dir: s.dir, mv: s.mv, seat: s.seat, lock: s.lock, emote: s.emote, muted: !!s.muted }));
    this.posDirty.clear(); if (l.length) this.bcast({ t: 'p', l });
  }
  onChat(ws, s, m) {
    const text = cleanText(m.text, 140); if (!text) return;
    if (s.muted) return this.send(ws, { t: 'sys', text: 'You are muted in this world' });
    if (!s.bk.chat.take()) return this.send(ws, { t: 'sys', text: 'Slow down a little' });
    const f = filterChat(text, this.meta && this.meta.words);
    if (f.hidden) this.send(ws, { t: 'sys', text: f.all ? 'Your message was hidden: it is mostly banned words' : 'Banned words in your message were hidden' });
    this.addChat(s.id, s.name, s.role, f.text); this.schedule();
    this.bcast({ t: 'chat', from: s.id, name: s.name, role: s.role, text: f.text }, ws);
  }
  onProf(s, m) {
    if (!s.bk.prof.take()) return;
    const name = cleanText(m.name, 16, s.name), look = cleanLook(m.look) || s.look;
    if (name === s.name && JSON.stringify(look) === JSON.stringify(s.look)) return;
    if (this.badName(name, s.kh)) { this.send(s.ws, { t: 'closed', why: 'You were kicked: inappropriate username' }); this.addAct('kick', name); this.drop(s.ws); try { s.ws.close(4002, 'badname'); } catch (e) { /* gone */ } return; }
    s.name = name; s.look = look; this.keep(s);
    this.sql.exec('UPDATE members SET name=? WHERE kh=?', name, s.kh);
    this.bcast({ t: 'prof', id: s.id, name, look }, s.ws); this.syncStaff();
  }

  // ---- building: the rules ---------------------------------------------------------------------------------------------------
  onOps(ws, s, m) {
    const seq = m.seq, d = m.d, W = this.world, rank = rankOf(s.role);
    const ack = fix => this.send(ws, fix ? { t: 'ack', seq, fix } : { t: 'ack', seq });
    if (!d || typeof d !== 'object') return ack(null);
    let n = 0; for (const k of ['i', 'e', 'r', 'f']) if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) n += Object.keys(d[k]).length;
    if (!n) return ack(null);
    const fix = { i: {}, e: {}, r: {}, f: {} }, acc = { i: {}, e: {}, r: {}, f: {} }; let nfix = 0, nacc = 0;
    const authoritative = (k, id) => { const o = k === 'f' ? W.floors.get(id) : W.get(k, +id); return o ? (k === 'f' ? o : clone(o)) : null; };
    const refuse = (k, id) => { fix[k][id] = authoritative(k, id); nfix++; };
    if (n > 1300 || !s.bk.ops.take(n)) { for (const k of ['i', 'e', 'r', 'f']) for (const id of Object.keys(d[k] || {}).slice(0, 1300)) refuse(k, id); return ack(fix); }
    const canBuild = rank >= 1 && (!this.meta.frozen || rank >= 3);
    for (const k of ['i', 'e', 'r']) {
      const src = d[k]; if (!src || typeof src !== 'object') continue;
      const ents = Object.entries(src).sort((a, b) => (a[1] === null ? 0 : 1) - (b[1] === null ? 0 : 1));
      for (const [sid, v] of ents) {
        const id = Number(sid); if (!Number.isSafeInteger(id) || id < 1 || id >= 2147483647) continue;
        const cur = W.get(k, id);
        if (v === null) {
          if (!canBuild) { if (cur) refuse(k, id); continue; }
          if (cur) { this.removeEntity(k, id); acc[k][id] = null; nacc++; }
          continue;
        }
        if (!v || typeof v !== 'object' || Array.isArray(v)) { refuse(k, id); continue; }
        if (!canBuild) {                                           // visitors may only use things: change the state of something that exists
          const keys = Object.keys(v).filter(f => f !== 'id');
          const st = keys.length === 1 && keys[0] === 'state' ? cleanState(v.state) : null;
          if (!cur || !st || k === 'r') { if (keys.length) refuse(k, id); continue; }
          if (JSON.stringify(cur.state) !== JSON.stringify(st)) { cur.state = st; this.dirty[k].add(id); acc[k][id] = { state: st }; nacc++; }
          continue;
        }
        let c;
        if (cur) {
          c = W.cleanEntity(k, id, v, cur);
          if (!c || !this.allowed(k, c, cur, fix, acc)) { refuse(k, id); continue; }
          const patch = {}; for (const f of Object.keys(c)) if (f !== 'id' && JSON.stringify(c[f]) !== JSON.stringify(cur[f])) patch[f] = c[f];
          if (!Object.keys(patch).length) continue;
          this.putEntity(k, c); acc[k][id] = patch; nacc++;
        } else {
          if (id >= this.meta.nextId) { refuse(k, id); continue; }
          c = W.cleanEntity(k, id, v, null);
          if (!c || !this.allowed(k, c, null, fix, acc)) { refuse(k, id); continue; }
          this.putEntity(k, c); acc[k][id] = c; nacc++;
        }
      }
    }
    if (d.f && typeof d.f === 'object') {
      for (const [key, v] of Object.entries(d.f)) {
        const mm = /^(\d+),(\d+)$/.exec(key);
        if (!canBuild || !mm || !W.inBounds(+mm[1], +mm[2]) || (v !== null && !FLOORS.includes(v)) || (v !== null && this.floorBanned(v) && W.floors.get(key) !== v)) { refuse('f', key); continue; }
        if (v === 'water' && W.waterBlocked([[+mm[1], +mm[2]]])) { refuse('f', key); continue; }
        if (v === null) { if (W.floors.delete(key)) { this.dirty.f.add(key); acc.f[key] = null; nacc++; } }
        else if (W.floors.get(key) !== v) { W.floors.set(key, v); this.dirty.f.add(key); acc.f[key] = v; nacc++; }
      }
    }
    if (nacc) this.bcast({ t: 'ops', d: this.trim(acc) }, ws);
    ack(nfix ? this.trim(fix) : null);
    this.persistLater();
  }
  trim(o) { const r = {}; for (const k of Object.keys(o)) if (Object.keys(o[k]).length) r[k] = o[k]; return r; }
  floorBanned(f) { return !!(this.meta && Array.isArray(this.meta.bfloors) && this.meta.bfloors.includes(f)); }
  isBanned(t) { return !!(this.meta && Array.isArray(this.meta.banned) && this.meta.banned.includes(t)); }
  allowed(k, c, cur, fix, acc) {
    const W = this.world;
    if ((k === 'i' || k === 'e') && this.isBanned(c.type) && (!cur || cur.type !== c.type)) return false;
    if (k === 'r' && c.floor && this.floorBanned(c.floor) && (!cur || cur.floor !== c.floor)) return false;
    if (k === 'i') { if (!cur && W.items.size >= this.limits().items) return false; return W.canPlace(c, c.id); }
    if (k === 'e') {
      if (!cur && W.edges.size >= this.limits().edges) return false;
      const at = W.emap.get(c.o + c.x + ',' + c.y);
      if (at !== undefined && at !== c.id) { this.removeEntity('e', at); acc.e[at] = null; fix.e[at] = null; }   // an edge already there is replaced, as in the game
      return true;
    }
    if (!cur && W.rooms.size >= this.limits().rooms) return false;
    return true;
  }
  putEntity(k, c) { if (k === 'i') this.world.putItem(c); else if (k === 'e') this.world.putEdge(c); else this.world.rooms.set(c.id, c); this.dirty[k].add(c.id); }
  removeEntity(k, id) { if (k === 'i') this.world.dropItem(id); else if (k === 'e') this.world.dropEdge(id); else this.world.rooms.delete(id); this.dirty[k].add(id); }
  persistLater() { this.schedule(); }

  // ---- moderation ------------------------------------------------------------------------------------------------------------
  target(m) {
    if (typeof m.id === 'string') { const s = this.byId(m.id); if (s) return { kh: s.kh, kid: s.kid, name: s.name, role: s.role, sess: s }; }
    const r = this.memberByKid(m.k); if (!r) return null;
    const s = this.byKh(r.kh); return { kh: r.kh, kid: kidOf(r.kh), name: r.name, role: r.kh === this.meta.owner ? 'owner' : r.role, sess: s };
  }
  onAdm(ws, s, m) {
    const a = String(m.a || ''), rank = rankOf(s.role);
    const reply = (ok, msg, extra) => this.send(ws, { t: 'admr', a, ok, msg: msg || '', ...(extra || {}) });
    if (rank < 2) return reply(false, 'You are not allowed to do that');
    if (!s.bk.adm.take()) return reply(false, 'Slow down a little');
    const meta = this.meta, tg = ['kick', 'ban', 'mute', 'role', 'wladd', 'transfer'].includes(a) ? this.target(m) : null;
    const needTarget = () => { if (!tg) { reply(false, 'That player was not found'); return false; } if (tg.kh === s.kh) { reply(false, 'That is you'); return false; } if (rankOf(tg.role) >= rank) { reply(false, 'You can only do that to players below your own role'); return false; } return true; };
    const why = cleanText(m.why, 80);
    switch (a) {
      case 'staff': this.syncStaff(s); return reply(true);
      case 'kick': {
        if (!needTarget()) return;
        if (!tg.sess) return reply(false, tg.name + ' is not online');
        this.addLog(s.name, 'kick', tg.name, why); this.send(tg.sess.ws, { t: 'kick', why: 'You were removed from this world' + (why ? ': ' + why : '') });
        const ws2 = tg.sess.ws; this.drop(ws2); setTimeout(() => { try { ws2.close(4001, 'kicked'); } catch (e) { /* gone */ } }, 100);
        return reply(true, tg.name + ' was kicked');
      }
      case 'ban': {
        if (!needTarget()) return;
        this.sql.exec('INSERT OR REPLACE INTO bans (kh, name, why, at, by) VALUES (?, ?, ?, ?, ?)', tg.kh, tg.name, why, Date.now(), s.name);
        this.addLog(s.name, 'ban', tg.name, why);
        if (tg.sess) { this.send(tg.sess.ws, { t: 'ban', why }); const ws2 = tg.sess.ws; this.drop(ws2); setTimeout(() => { try { ws2.close(4003, 'banned'); } catch (e) { /* gone */ } }, 100); }
        this.syncStaff(); return reply(true, tg.name + ' was banned');
      }
      case 'unban': {
        if (rank < 3) return reply(false, 'Only world admins can lift a ban');
        const r = typeof m.k === 'string' && /^[0-9a-f]{12}$/.test(m.k) ? [...this.sql.exec('SELECT * FROM bans WHERE substr(kh,1,12)=?', m.k)][0] : null;
        if (!r) return reply(false, 'That ban was not found');
        this.sql.exec('DELETE FROM bans WHERE kh=?', r.kh); this.addLog(s.name, 'unban', r.name); this.syncStaff(); return reply(true, r.name + ' can join again');
      }
      case 'mute': {
        if (!needTarget()) return;
        const on = !!m.on; this.sql.exec('UPDATE members SET muted=? WHERE kh=?', on ? 1 : 0, tg.kh);
        if (tg.sess) { tg.sess.muted = on; this.keep(tg.sess); this.bcast({ t: 'mute', id: tg.sess.id, on }); this.send(tg.sess.ws, { t: 'sys', text: on ? 'You were muted' : 'You can chat again' }); }
        this.addLog(s.name, on ? 'mute' : 'unmute', tg.name); this.syncStaff(); return reply(true, tg.name + (on ? ' was muted' : ' can chat again'));
      }
      case 'role': {
        const role = String(m.role || '');
        if (!['visitor', 'builder', 'mod', 'admin'].includes(role)) return reply(false, 'Unknown role');
        if (!needTarget()) return;
        if (rankOf(role) >= rank) return reply(false, 'You can only give roles below your own');
        this.sql.exec('UPDATE members SET role=? WHERE kh=?', role, tg.kh);
        if (tg.sess) { tg.sess.role = role; this.keep(tg.sess); this.bcast({ t: 'role', id: tg.sess.id, role }); }
        this.addLog(s.name, 'role ' + role, tg.name); this.syncStaff(); return reply(true, tg.name + ' is now ' + role);
      }
      case 'wladd': case 'wlrem': {
        if (rank < 3) return reply(false, 'Only world admins can change the list');
        const r = this.memberByKid(m.k) || (typeof m.id === 'string' && this.byId(m.id) ? this.member(this.byId(m.id).kh) : null);
        if (!r) return reply(false, 'That player was not found');
        const add = a === 'wladd'; this.sql.exec('UPDATE members SET wl=?, pend=? WHERE kh=?', add ? 1 : 0, add ? 0 : r.pend, r.kh);
        this.addLog(s.name, add ? 'allow' : 'unallow', r.name); this.syncStaff(); return reply(true, r.name + (add ? ' may join' : ' was taken off the list'));
      }
      case 'wl': { if (rank < 3) return reply(false, 'Only world admins can do that'); meta.wl = !!m.on; this.saveMeta(); this.addLog(s.name, meta.wl ? 'list on' : 'list off'); this.pushSettings(); return reply(true, meta.wl ? 'Only listed players can join now' : 'Anyone with access can join'); }
      case 'lock': { if (rank < 3) return reply(false, 'Only world admins can do that'); meta.locked = !!m.on; this.saveMeta(); this.addLog(s.name, meta.locked ? 'lock' : 'unlock'); this.pushSettings(); return reply(true, meta.locked ? 'Locked: nobody new can join' : 'Unlocked'); }
      case 'freeze': { if (rank < 3) return reply(false, 'Only world admins can do that'); meta.frozen = !!m.on; this.saveMeta(); this.addLog(s.name, meta.frozen ? 'freeze' : 'unfreeze'); this.pushSettings(); return reply(true, meta.frozen ? 'Building is frozen for everyone below world admin' : 'Building is open again'); }
      case 'settings': {
        if (rank < 3) return reply(false, 'Only world admins can change settings');
        if (typeof m.name === 'string') meta.name = cleanText(m.name, 40, meta.name);
        if (typeof m.desc === 'string') meta.desc = cleanText(m.desc, 140);
        if (typeof m.public === 'boolean') meta.public = m.public;
        if (Number.isInteger(m.max)) meta.max = Math.min(MAX_CAP, Math.max(2, m.max));
        if (m.defaultRole === 'visitor' || m.defaultRole === 'builder') meta.defaultRole = m.defaultRole;
        this.saveMeta(); this.addLog(s.name, 'settings'); this.pushSettings(); this.touchRegistry(true); return reply(true, 'Settings saved');
      }
      case 'invite': { if (rank < 3) return reply(false, 'Only world admins can do that'); meta.invite = randomInvite(); this.saveMeta(); this.addLog(s.name, 'new invite'); this.pushSettings(); return reply(true, 'New invite link made. Old links no longer work for new players.'); }
      case 'transfer': {
        if (rank < 4) return reply(false, 'Only the world owner can give the world away');
        if (!tg) return reply(false, 'That player was not found'); if (tg.kh === s.kh) return reply(false, 'That is you');
        meta.owner = tg.kh; meta.ownerName = tg.name; this.saveMeta();
        this.sql.exec('UPDATE members SET role=? WHERE kh=?', 'owner', tg.kh); this.sql.exec('UPDATE members SET role=? WHERE kh=?', 'admin', s.kh);
        for (const [x, r] of [[tg.sess, 'owner'], [s, 'admin']]) if (x) { x.role = r; this.keep(x); this.bcast({ t: 'role', id: x.id, role: r }); }
        this.addLog(s.name, 'transfer', tg.name); this.pushSettings(); this.syncStaff(); this.touchRegistry(true); return reply(true, tg.name + ' now owns this world');
      }
      case 'save': { if (rank < 3) return reply(false, 'Only world admins can do that'); this.persist(); return reply(true, 'World saved'); }
      case 'export': { if (rank < 3) return reply(false, 'Only world admins can do that'); return reply(true, '', { world: this.world.snapshot(meta.nextId), name: meta.name }); }
      case 'reset': {
        if (rank < 3) return reply(false, 'Only world admins can reset the world');
        if (m.confirm !== true) return reply(false, 'Not confirmed');
        const w = this.mk(meta.w, meta.h); let st = { kept: 0, dropped: 0 };
        if (typeof m.world === 'string' && m.world) { if (m.world.length > 3000000) return reply(false, 'That world is too big'); st = w.load(m.world); }
        this.world = w; meta.nextId = Math.max(meta.nextId, w.maxId() + 1); this.writeAll();
        const snap = this.world.snapshot(meta.nextId);
        for (const o of this.online()) this.send(o.ws, { t: 'reset', world: snap, by: s.name, ids: this.grant() });
        this.addLog(s.name, 'reset'); return reply(true, 'The world was reset', st);
      }
      case 'delete': {
        if (rank < 4) return reply(false, 'Only the world owner can delete the world');
        if (m.confirm !== true) return reply(false, 'Not confirmed');
        const id = meta.id; this.send(ws, { t: 'admr', a, ok: true, msg: 'World deleted' });
        this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).remove(id).catch(() => {});
        this.destroy(); return;
      }
      default: return reply(false, 'Unknown action');
    }
  }
  texGet(type, color) {
    const x = this.meta && this.meta.tex && this.meta.tex[type]; if (!x || !x.on || !x.c || !x.c[color]) return null;
    const row = [...this.sql.exec('SELECT s FROM tex WHERE t=? AND c=?', type, color)][0]; return row ? { svg: row.s, v: x.c[color] } : null;
  }
  // put time and weather back to the locked preset (for one player, or everyone); also repairs meta if anything drifted
  enforceEnv(ws) {
    const L = this.meta && this.meta.envLock; if (!L) return;
    if (!!this.meta.night !== !!L.night || this.meta.weather !== L.weather) { this.meta.night = !!L.night; if (WEATHER.includes(L.weather)) this.meta.weather = L.weather; this.saveMeta(); ws = null; }
    const out = [{ t: 'night', v: !!this.meta.night }, { t: 'weather', v: this.meta.weather }];
    for (const msg of out) { if (ws) this.send(ws, msg); else this.bcast(msg); }
  }
  pushSettings() { for (const o of this.online()) this.send(o.ws, { t: 'settings', room: this.infoOf(rankOf(o.role) >= 3) }); }
  syncStaff(only) {
    const targets = only ? [only] : this.online().filter(o => rankOf(o.role) >= 2); if (!targets.length) return;
    const on = new Map(this.online().map(o => [o.kh, o.id]));
    const members = [...this.sql.exec('SELECT kh, name, role, seen, muted, wl, pend FROM members ORDER BY seen DESC LIMIT 300')].map(r => ({ k: kidOf(r.kh), name: r.name, role: r.kh === this.meta.owner ? 'owner' : r.role, seen: r.seen, muted: !!r.muted, wl: !!r.wl, pend: !!r.pend, id: on.get(r.kh) || null }));
    const bans = [...this.sql.exec('SELECT kh, name, why, at, by FROM bans ORDER BY at DESC LIMIT 200')].map(r => ({ k: kidOf(r.kh), name: r.name, why: r.why, at: r.at, by: r.by }));
    const msg = JSON.stringify({ t: 'staff', members, bans, log: this.log.slice(-30).reverse() });
    for (const o of targets) this.send(o.ws, msg);
  }

  // ---- housekeeping ----------------------------------------------------------------------------------------------------------
  touchRegistry(force) {
    if (!this.meta) return;
    const n = this.online().length, now = Date.now();
    if (!force && n === this.lastPlayers && now - this.lastTouch < 300000) return;
    const go = () => {
      this.touchT = 0; if (!this.meta) return;
      this.lastTouch = Date.now(); this.lastPlayers = this.online().length; const m = this.meta;
      this.env.REGISTRY.get(this.env.REGISTRY.idFromName('main')).touch(m.id, { name: m.name, descr: m.desc, pub: m.public ? 1 : 0, max: m.max, players: this.lastPlayers, owner: m.ownerName, locked: m.locked ? 1 : 0, wl: m.wl ? 1 : 0, defrole: m.defaultRole }).catch(() => {});
    };
    if (force || now - this.lastTouch > 8000) go(); else if (!this.touchT) this.touchT = setTimeout(go, 8000 - (now - this.lastTouch));
  }
  timers() {   // positions go out in batches ten times a second, only while somebody else is there to see them
    const need = this.online().length >= 2;
    if (need && !this.iv) this.iv = setInterval(() => { try { this.flushPositions(); if (++this.tick % 30 === 0) { this.persist(); ensureFloors(); } } catch (e) { console.error(e); } }, 100);
    else if (!need && this.iv) { clearInterval(this.iv); this.iv = 0; }
  }
  schedule() { this.ctx.storage.getAlarm().then(a => { if (!a) this.ctx.storage.setAlarm(Date.now() + 3000); }).catch(() => {}); }
  async alarm() {
    if (!this.meta) return;
    const now = Date.now();
    this.persist(); this.timers(); this.askPerf(now);
    for (const [ws, s] of [...this.sess]) {
      if (s.state !== 'in') { if (now - s.t > 15000) { this.drop(ws); try { ws.close(4008, 'timeout'); } catch (e) { /* gone */ } } continue; }
      let ts = 0; try { const a = this.ctx.getWebSocketAutoResponseTimestamp(ws); ts = a ? a.getTime() : 0; } catch (e) { /* none */ }
      if (now - Math.max(s.last, ts) > 50000) { this.drop(ws); try { ws.close(4009, 'idle'); } catch (e) { /* gone */ } }
    }
    this.touchRegistry();
    if (this.online().length || [...this.sess.values()].length || Object.values(this.dirty).some(x => x.size) || this.metaDirty) await this.ctx.storage.setAlarm(Date.now() + 3000);
  }
}
