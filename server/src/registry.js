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
// The registry is a small index of every world on this server (id, name, players...). The worlds themselves live in their own Room objects;
// this only answers "which worlds exist and which are public", so the server browser is one cheap lookup.
import { sha256hex, cleanOpts } from './util.js';
import { DurableObject } from 'cloudflare:workers';
const BUCKET = 5 * 60 * 1000;

export class Registry extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, name TEXT, descr TEXT, pub INTEGER, max INTEGER, players INTEGER DEFAULT 0, owner TEXT, okh TEXT, created INTEGER, active INTEGER, locked INTEGER DEFAULT 0, wl INTEGER DEFAULT 0, defrole TEXT)');
    // one-time recovery keys: only the hash is kept. A key is deleted when used or after it expires.
    this.sql.exec('CREATE TABLE IF NOT EXISTS recovery (h TEXT PRIMARY KEY, room TEXT, role TEXT, expires INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)');
    // world API keys: only the hash of each key is kept
    this.sql.exec('CREATE TABLE IF NOT EXISTS apikeys (kid TEXT PRIMARY KEY, h TEXT UNIQUE, room TEXT, name TEXT, perms TEXT, created INTEGER, expires INTEGER, used INTEGER, rpm INTEGER, hint TEXT, win INTEGER, n INTEGER)');
    // contact messages from the landing page (to the server or to one world). Only a hash of the sender's private token is kept, never the token itself.
    this.sql.exec('CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, dest TEXT, name TEXT, email TEXT, phone TEXT, ver TEXT, msg TEXT, th TEXT, reply TEXT, rt INTEGER, rby TEXT)');
    // server reviews: one per sender (a hash of the IP is kept, never the IP), plus a one-hour wait after a sender deletes theirs
    this.sql.exec('CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, stars INTEGER, msg TEXT, iph TEXT UNIQUE, reply TEXT, rt INTEGER, rby TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS rvcool (iph TEXT PRIMARY KEY, until INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS climit (iph TEXT, day INTEGER, n INTEGER, PRIMARY KEY (iph, day))');
    // status page history: one row per 5 minutes - the most players at once, the players at the end, and how many joins/leaves happened
    this.sql.exec('CREATE TABLE IF NOT EXISTS hist (t INTEGER PRIMARY KEY, peak INTEGER, fin INTEGER, ev INTEGER)');
    // the notification feed: every change on the server, by anybody, plus the periodic full reports
    this.sql.exec('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, kind TEXT, room TEXT, wname TEXT, who TEXT, text TEXT, data TEXT)');
    // scripts and plugins the server owner uploaded (players' browsers run them in a sandbox)
    this.sql.exec('CREATE TABLE IF NOT EXISTS plugins (id TEXT PRIMARY KEY, name TEXT, ver TEXT, descr TEXT, kind TEXT, on1 INTEGER, t INTEGER, code TEXT)');
    // each world now has its own list. Server-wide ones from before are copied into every world that exists, once.
    this.sql.exec('CREATE TABLE IF NOT EXISTS wplugins (room TEXT, id TEXT, name TEXT, ver TEXT, descr TEXT, kind TEXT, on1 INTEGER, t INTEGER, code TEXT, PRIMARY KEY (room, id))');
    try { this.sql.exec('ALTER TABLE wplugins ADD COLUMN opts TEXT'); } catch (e) { /* already there */ }
    this.sql.exec('INSERT OR IGNORE INTO wplugins (room, id, name, ver, descr, kind, on1, t, code) SELECT r.id, p.id, p.name, p.ver, p.descr, p.kind, p.on1, p.t, p.code FROM rooms r, plugins p');
    this.sql.exec('DELETE FROM plugins');
    this.sql.exec('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)', 'since', String(Date.now()));
  }
  one(q, ...a) { return [...this.sql.exec(q, ...a)][0] || null; }
  shape(r) { return r && { id: r.id, name: r.name, desc: r.descr, public: !!r.pub, max: r.max, players: r.players, owner: r.owner, created: r.created, active: r.active, locked: !!r.locked, wl: !!r.wl, defaultRole: r.defrole }; }
  /** Claims a place for a new world, or says why not. */
  reserve(row, maxWorlds, maxPerPlayer) {
    if (this.one('SELECT COUNT(*) AS n FROM rooms').n >= maxWorlds) return { ok: false, error: 'full', msg: 'This server already has the most worlds it allows (' + maxWorlds + ').' };
    if (this.one('SELECT COUNT(*) AS n FROM rooms WHERE okh=?', row.okh).n >= maxPerPlayer) return { ok: false, error: 'limit', msg: 'You already have ' + maxPerPlayer + ' worlds on this server. Delete one first.' };
    const now = Date.now();
    this.sql.exec('INSERT INTO rooms (id, name, descr, pub, max, players, owner, okh, created, active, defrole) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)', row.id, row.name, row.desc, row.pub ? 1 : 0, row.max, row.owner, row.okh, now, now, row.defaultRole);
    return { ok: true };
  }
  setOwner(id, okh, owner) { this.sql.exec('UPDATE rooms SET okh=?, owner=? WHERE id=?', okh, owner, id); }
  touch(id, p) {
    if (!this.one('SELECT id FROM rooms WHERE id=?', id)) return;
    this.sql.exec('UPDATE rooms SET name=?, descr=?, pub=?, max=?, players=?, owner=?, locked=?, wl=?, defrole=?, active=? WHERE id=?', p.name, p.descr, p.pub, p.max, p.players, p.owner, p.locked, p.wl, p.defrole, Date.now(), id);
    this.record();
  }
  /** Adds the current player count to the history (called whenever a world reports in). */
  record() {
    const now = Date.now(), b = now - now % BUCKET, pl = this.stats().players;
    const l = this.one('SELECT v FROM kv WHERE k=?', 'last'), prev = l ? +l.v : 0, changed = pl !== prev ? 1 : 0, row = this.one('SELECT peak, ev FROM hist WHERE t=?', b);
    if (row) this.sql.exec('UPDATE hist SET peak=?, fin=?, ev=? WHERE t=?', Math.max(row.peak, pl), pl, row.ev + changed, b);
    else this.sql.exec('INSERT INTO hist (t, peak, fin, ev) VALUES (?, ?, ?, ?)', b, Math.max(prev, pl), pl, changed);
    if (changed) this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'last', String(pl));
    this.sql.exec('DELETE FROM hist WHERE t < ?', now - 8 * 86400000);
  }
  /** Everything the status page shows, in one call. hours = 24 (5-minute points) or 168 (hourly points). */
  overview(hours) {
    const now = Date.now(), step = hours <= 24 ? BUCKET : 3600000, n = Math.round(hours * 3600000 / step);
    const endB = now - now % step, startB = endB - (n - 1) * step, st = this.stats();
    const first = this.one('SELECT MIN(created) AS c FROM rooms').c, k = this.one('SELECT v FROM kv WHERE k=?', 'since');
    const since = Math.min(k ? +k.v : now, first || now);
    const agg = new Map();
    for (const r of this.sql.exec('SELECT t, peak, fin, ev FROM hist WHERE t >= ? ORDER BY t', startB)) {
      const b = r.t - r.t % step, a = agg.get(b);
      if (a) { a.peak = Math.max(a.peak, r.peak); a.fin = r.fin; a.ev += r.ev; } else agg.set(b, { peak: r.peak, fin: r.fin, ev: r.ev });
    }
    const before = this.one('SELECT fin FROM hist WHERE t < ? ORDER BY t DESC LIMIT 1', startB);
    let carry = before ? before.fin : 0; const peak = [], ev = [];
    for (let i = 0; i < n; i++) {
      const b = startB + i * step, a = agg.get(b);
      if (b + step <= since) { peak.push(null); ev.push(null); continue; }   // before this server existed
      if (a) { peak.push(a.peak); ev.push(a.ev); carry = a.fin; } else { peak.push(carry); ev.push(0); }
    }
    peak[n - 1] = Math.max(peak[n - 1] == null ? 0 : peak[n - 1], st.players);
    const owner = this.one('SELECT owner FROM rooms ORDER BY created ASC LIMIT 1');
    return { now, since, step, start: startB, worlds: st.worlds, public: st.public, players: st.players, peak, ev, creator: owner ? owner.owner : '', rooms: this.list() };
  }
  mine(okh) { return [...this.sql.exec('SELECT * FROM rooms WHERE okh=? ORDER BY created ASC', okh)].map(r => this.shape(r)); }
  all() { return [...this.sql.exec('SELECT * FROM rooms ORDER BY created ASC')].map(r => this.shape(r)); }
  remove(id) { this.sql.exec('DELETE FROM kv WHERE k=? OR k LIKE ?', 'shots:' + id, 'shot:' + id + ':%'); this.sql.exec('DELETE FROM kv WHERE k=? OR k=?', 'icon:' + id, 'iconv:' + id); this.sql.exec('DELETE FROM contacts WHERE dest=?', id); this.sql.exec('DELETE FROM wplugins WHERE room=?', id); this.sql.exec('DELETE FROM rooms WHERE id=?', id); this.sql.exec('DELETE FROM recovery WHERE room=?', id); this.sql.exec('DELETE FROM apikeys WHERE room=?', id); this.apiLogList(id); this.sql.exec('DELETE FROM apilog WHERE room=?', id); }
  apiLogAdd(l) {
    this.sql.exec('CREATE TABLE IF NOT EXISTS apilog (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, room TEXT, name TEXT, method TEXT, path TEXT, action TEXT, status INTEGER)');
    this.sql.exec('INSERT INTO apilog (t, room, name, method, path, action, status) VALUES (?, ?, ?, ?, ?, ?, ?)', Date.now(), l.room, l.name, l.method, l.path, l.action, l.status);
    this.sql.exec('DELETE FROM apilog WHERE room=? AND id <= (SELECT id FROM apilog WHERE room=? ORDER BY id DESC LIMIT 1 OFFSET 1000)', l.room, l.room);
  }
  apiLogList(room) {
    this.sql.exec('CREATE TABLE IF NOT EXISTS apilog (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, room TEXT, name TEXT, method TEXT, path TEXT, action TEXT, status INTEGER)');
    return [...this.sql.exec('SELECT t, name, method, path, action, status FROM apilog WHERE room=? ORDER BY id DESC LIMIT 200', room)];
  }
  apiKeyList(room) { return [...this.sql.exec('SELECT kid, name, perms, created, expires, used, rpm, hint FROM apikeys WHERE room=? ORDER BY created DESC', room)].map(r => ({ ...r, perms: JSON.parse(r.perms) })); }
  apiKeyAdd(k, max) {
    if (this.one('SELECT COUNT(*) AS n FROM apikeys WHERE room=?', k.room).n >= max) return false;
    this.sql.exec('INSERT INTO apikeys (kid, h, room, name, perms, created, expires, used, rpm, hint, win, n) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 0, 0)', k.kid, k.h, k.room, k.name, JSON.stringify(k.perms), Date.now(), k.expires, k.rpm, k.hint);
    return true;
  }
  apiKeyDel(room, kid) { const r = this.one('SELECT name FROM apikeys WHERE room=? AND kid=?', room, kid); if (r) this.sql.exec('DELETE FROM apikeys WHERE kid=?', kid); return r; }
  /** Looks a key up by its hash and counts the request against its per-minute limit. Null when unknown or expired. */
  apiKeyUse(h) {
    const r = this.one('SELECT * FROM apikeys WHERE h=?', h), now = Date.now();
    if (!r || (r.expires !== null && r.expires <= now)) return null;
    const win = Math.floor(now / 60000), n = r.win === win ? r.n + 1 : 1;
    if (n > r.rpm) return { limited: true, room: r.room, name: r.name };
    this.sql.exec('UPDATE apikeys SET used=?, win=?, n=? WHERE kid=?', now, win, n, r.kid);
    return { room: r.room, name: r.name, perms: JSON.parse(r.perms), expires: r.expires, rpm: r.rpm };
  }
  addRecovery(h, room, role, expires) { this.sql.exec('DELETE FROM recovery WHERE expires<?', Date.now()); this.sql.exec('INSERT OR REPLACE INTO recovery (h, room, role, expires) VALUES (?, ?, ?, ?)', h, room, role, expires); }
  /** Uses up a recovery key: returns its world, role and expiry once, then it is gone. Expired or unknown keys give null. */
  useRecovery(h) {
    const r = this.one('SELECT * FROM recovery WHERE h=?', h);
    this.sql.exec('DELETE FROM recovery WHERE expires<?', Date.now());
    if (!r) return null;
    this.sql.exec('DELETE FROM recovery WHERE h=?', h);
    return r.expires > Date.now() ? r : null;
  }
  get(id) { return this.shape(this.one('SELECT * FROM rooms WHERE id=?', id)); }
  list() { return [...this.sql.exec('SELECT * FROM rooms WHERE pub=1 ORDER BY players DESC, active DESC LIMIT 100')].map(r => this.shape(r)); }
  stats() { const r = this.one('SELECT COUNT(*) AS n, SUM(pub) AS p, SUM(players) AS pl FROM rooms'); return { worlds: r.n, public: r.p || 0, players: r.pl || 0 }; }
  // announcing: the address this server is reachable at, remembered from the requests it receives
  seenHost(host) { const r = this.one('SELECT v FROM kv WHERE k=?', 'host'); if (!r || r.v !== host) this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'host', host); }
  announceInfo() { const h = this.one('SELECT v FROM kv WHERE k=?', 'host'), a = this.one('SELECT v FROM kv WHERE k=?', 'ann'); return { host: h ? h.v : null, last: a ? +a.v : 0, public: this.one('SELECT COUNT(*) AS n FROM rooms WHERE pub=1').n }; }
  // the server settings (name, description, creator, admins, limits, announcements, mega switch). The Owner Area is their only home; a brand-new server uses the built-in defaults.
  getCfg() { const r = this.one('SELECT v FROM kv WHERE k=?', 'cfg'); try { const o = r ? JSON.parse(r.v) : {}; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  setCfg(o) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'cfg', JSON.stringify(o)); }
  // GitHub sync: repo, branch, token and what was last synced (the token never leaves the server)
  getGh() { const r = this.one('SELECT v FROM kv WHERE k=?', 'gh'); try { return r ? JSON.parse(r.v) : null; } catch (e) { return null; } }
  setGh(o) { if (!o) this.sql.exec('DELETE FROM kv WHERE k=?', 'gh'); else this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'gh', JSON.stringify(o)); }
  markAnnounced() { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'ann', String(Date.now())); }
  // ---------- notifications ----------
  addNote(n) {
    this.sql.exec('INSERT INTO notes (t, kind, room, wname, who, text, data) VALUES (?, ?, ?, ?, ?, ?, ?)', Date.now(), String(n.kind || 'info').slice(0, 20), String(n.room || '').slice(0, 12), String(n.wname || '').slice(0, 60), String(n.who || '').slice(0, 60), String(n.text || '').slice(0, 400), n.data ? JSON.stringify(n.data) : null);
    this.sql.exec('DELETE FROM notes WHERE id <= (SELECT MAX(id) FROM notes) - 1500');
  }
  notes(since, limit) {
    const rows = [...this.sql.exec('SELECT * FROM notes WHERE id > ? ORDER BY id DESC LIMIT ?', since | 0, Math.min(500, limit | 0 || 200))];
    return rows.map(r => { let d = null; try { d = r.data ? JSON.parse(r.data) : null; } catch (e) { /* bad row */ } return { id: r.id, t: r.t, kind: r.kind, room: r.room, world: r.wname, who: r.who, text: r.text, data: d }; });
  }
  notesSince(t) { return [...this.sql.exec("SELECT * FROM notes WHERE t >= ? AND kind != 'report' ORDER BY id DESC LIMIT 1500", t)].map(r => ({ id: r.id, t: r.t, kind: r.kind, room: r.room, world: r.wname, who: r.who, text: r.text })); }
  lastNote() { return this.one('SELECT MAX(id) AS m FROM notes').m || 0; }
  addContact(c) { this.sql.exec('INSERT INTO contacts (t, dest, name, email, phone, ver, msg, th) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', Date.now(), c.dest, c.name, c.email, c.phone, c.ver, c.msg, c.th); return this.one('SELECT last_insert_rowid() AS id').id; }
  contacts(dest) { const q = dest && dest !== 'all' ? [...this.sql.exec('SELECT id, t, dest, name, email, phone, ver, msg, reply, rt, rby FROM contacts WHERE dest=? ORDER BY id DESC LIMIT 300', dest)] : [...this.sql.exec('SELECT id, t, dest, name, email, phone, ver, msg, reply, rt, rby FROM contacts ORDER BY id DESC LIMIT 300')]; return q; }
  contact(id) { return this.one('SELECT id, t, dest, name, email FROM contacts WHERE id=?', id) || null; }
  delContact(id) { this.sql.exec('DELETE FROM contacts WHERE id=?', id); }
  replyContact(id, text, by) { this.sql.exec('UPDATE contacts SET reply=?, rt=?, rby=? WHERE id=?', text, Date.now(), by, id); }
  contactByHash(th) { return this.one('SELECT id, t, dest, msg, reply, rt, rby FROM contacts WHERE th=?', th) || null; }
  addReview(stars, msg, iph) { this.sql.exec('INSERT INTO reviews (t, stars, msg, iph) VALUES (?, ?, ?, ?)', Date.now(), stars, msg, iph); return this.one('SELECT last_insert_rowid() AS id').id; }
  reviewMine(iph) { return this.one('SELECT id, t, stars, msg, reply, rt, rby FROM reviews WHERE iph=?', iph) || null; }
  reviewDelMine(iph) { this.sql.exec('DELETE FROM reviews WHERE iph=?', iph); this.sql.exec('INSERT OR REPLACE INTO rvcool (iph, until) VALUES (?, ?)', iph, Date.now() + 3600000); }
  reviewWait(iph) { this.sql.exec('DELETE FROM rvcool WHERE until < ?', Date.now()); const r = this.one('SELECT until FROM rvcool WHERE iph=?', iph); return r ? Math.max(0, r.until - Date.now()) : 0; }
  reviewStats() { const d = [0, 0, 0, 0, 0]; let n = 0, sum = 0; for (const r of this.sql.exec('SELECT stars, COUNT(*) AS c FROM reviews GROUP BY stars')) { d[r.stars - 1] = r.c; n += r.c; sum += r.c * r.stars; } return { count: n, avg: n ? Math.round(sum / n * 10) / 10 : 0, dist: d.reverse() }; }   // dist is 5 stars first
  /** Server-level search: messages, reviews and notifications that contain q (already lowercase). */
  adminSearch(q) {
    const out = [], skip = /^(iph|ip|key|token|secret|hash|th)$/i, has = t => String(t == null ? '' : t).toLowerCase().indexOf(q) >= 0;
    for (const [tbl, kind, go] of [['contacts', 'Message', 'mailbtn'], ['reviews', 'Review', 'rvbtn'], ['notes', 'Notification', 'bell']]) {
      try { for (const row of this.sql.exec('SELECT * FROM ' + tbl + ' ORDER BY id DESC LIMIT 2000')) {
        const ks = Object.keys(row).filter(k => !skip.test(k) && typeof row[k] === 'string' && has(row[k]));
        if (ks.length && out.length < 100) out.push({ kind, go, text: String(row[ks[0]]).slice(0, 160), sub: String(ks.length > 1 ? row[ks[1]] : (row.name || row.who || '')).slice(0, 160) });
      } } catch (e) { /* skip */ }
    }
    return out;
  }
  reviewPage(before, limit) { return [...this.sql.exec('SELECT id, t, stars, msg, reply, rt, rby FROM reviews WHERE id < ? ORDER BY id DESC LIMIT ?', before || 2147483647, limit)]; }
  reviewById(id) { return this.one('SELECT id FROM reviews WHERE id=?', id) || null; }
  reviewDelId(id) { this.sql.exec('DELETE FROM reviews WHERE id=?', id); }
  reviewReply(id, text, by) { this.sql.exec('UPDATE reviews SET reply=?, rt=?, rby=? WHERE id=?', text, Date.now(), by, id); }
  hit(iph, day, max) {   // one more message for this sender today? false once they are at the limit
    this.sql.exec('DELETE FROM climit WHERE day < ?', day - 2);
    const r = this.one('SELECT n FROM climit WHERE iph=? AND day=?', iph, day); if (r && r.n >= max) return false;
    this.sql.exec('INSERT INTO climit (iph, day, n) VALUES (?, ?, 1) ON CONFLICT (iph, day) DO UPDATE SET n = n + 1', iph, day); return true;
  }
  // ---------- scripts and plugins, per world ----------
  pluginList(room) { return [...this.sql.exec('SELECT id, name, ver, descr, kind, on1, t, opts, length(code) AS size FROM wplugins WHERE room=? ORDER BY t, id', room)].map(r => ({ id: r.id, name: r.name, version: r.ver, desc: r.descr, kind: r.kind, on: !!r.on1, t: r.t, size: r.size, opts: cleanOpts(r.opts, r.kind) })); }
  pluginActive(room) { return [...this.sql.exec('SELECT id, name, ver, kind, opts, code FROM wplugins WHERE room=? AND on1=1 ORDER BY t, id', room)].map(r => ({ id: r.id, name: r.name, version: r.ver, kind: r.kind, opts: cleanOpts(r.opts, r.kind), code: r.code })); }
  async pluginStamp(room) { const l = this.pluginActive(room); return l.length ? await sha256hex(JSON.stringify(l.map(p => [p.id, p.kind, p.name, p.code, p.opts]))) : ''; }
  /** Adds a plugin to a world, or replaces the one there with the same name (an update keeps its on/off state). */
  pluginPut(room, p, max) {
    const old = this.one('SELECT id, on1, t, opts FROM wplugins WHERE room=? AND name=?', room, p.name);
    if (!old && this.one('SELECT COUNT(*) AS n FROM wplugins WHERE room=?', room).n >= max) return { ok: false };
    this.sql.exec('INSERT OR REPLACE INTO wplugins (room, id, name, ver, descr, kind, on1, t, code, opts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', room, old ? old.id : p.id, p.name, p.version, p.desc, p.kind, old ? old.on1 : p.on === false ? 0 : 1, old ? old.t : Date.now(), p.code, p.opts ? JSON.stringify(cleanOpts(p.opts, p.kind)) : old ? old.opts : null);
    return { ok: true, updated: !!old };
  }
  pluginEdit(room, p) { this.sql.exec('UPDATE wplugins SET name=?, ver=?, descr=?, kind=?, code=?, opts=?, on1=? WHERE room=? AND id=?', p.name, p.version, p.desc, p.kind, p.code, JSON.stringify(cleanOpts(p.opts, p.kind)), p.on ? 1 : 0, room, p.id); }
  pluginCode(room, id) { const r = this.one('SELECT code FROM wplugins WHERE room=? AND id=?', room, id); return r ? r.code : ''; }
  pluginOn(room, id, on) { this.sql.exec('UPDATE wplugins SET on1=? WHERE room=? AND id=?', on ? 1 : 0, room, id); }
  pluginOpts(room, id, o) { const r = this.one('SELECT kind FROM wplugins WHERE room=? AND id=?', room, id); if (r) this.sql.exec('UPDATE wplugins SET opts=? WHERE room=? AND id=?', JSON.stringify(cleanOpts(o, r.kind)), room, id); }
  pluginDel(room, id) { this.sql.exec('DELETE FROM wplugins WHERE room=? AND id=?', room, id); }
  // ---------- world export / import: what the registry knows about one world ----------
  scriptsExport(room) { return [...this.sql.exec('SELECT name, ver AS version, descr AS desc, kind, on1 AS "on", opts, code FROM wplugins WHERE room=? ORDER BY t, id', room)].map(p => ({ ...p, on: !!p.on, opts: cleanOpts(p.opts, p.kind) })); }
  scriptsReplace(room, list) { this.sql.exec('DELETE FROM wplugins WHERE room=?', room); for (const p of list) this.pluginPut(room, p, list.length); }
  worldExtras(id) {
    const icon = this.getKv('icon:' + id) || '', shots = [];
    let uids = []; try { uids = JSON.parse(this.getKv('shots:' + id) || '[]'); } catch (e) { uids = []; }
    for (const u of uids) { const d = this.getKv('shot:' + id + ':' + u); if (d) shots.push(d); }
    return { icon, shots, plugins: this.scriptsExport(id), contacts: [...this.sql.exec('SELECT t, name, email, phone, ver, msg, th, reply, rt, rby FROM contacts WHERE dest=? ORDER BY id', id)] };
  }
  setWorldExtras(id, x) {
    if (x.plugins) this.scriptsReplace(id, x.plugins);   // a zip from before worlds had their own scripts leaves them alone
    this.sql.exec('DELETE FROM kv WHERE k=? OR k LIKE ?', 'shots:' + id, 'shot:' + id + ':%'); this.sql.exec('DELETE FROM kv WHERE k=? OR k=?', 'icon:' + id, 'iconv:' + id);
    if (x.icon) { this.setKv('icon:' + id, x.icon); this.setKv('iconv:' + id, Date.now()); }
    const uids = []; for (const d of x.shots) { const u = crypto.randomUUID().replace(/-/g, '').slice(0, 12); this.setKv('shot:' + id + ':' + u, d); uids.push(u); }
    if (uids.length) this.setKv('shots:' + id, JSON.stringify(uids));
    this.sql.exec('DELETE FROM contacts WHERE dest=?', id);
    for (const c of x.contacts) this.sql.exec('INSERT INTO contacts (t, dest, name, email, phone, ver, msg, th, reply, rt, rby) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', c.t, id, c.name, c.email, c.phone, c.ver, c.msg, c.th, c.reply, c.rt, c.rby);
  }
  getKv(k) { const r = this.one('SELECT v FROM kv WHERE k=?', k); return r ? r.v : null; }
  setKv(k, v) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', k, String(v)); }
  histRows(t) { return [...this.sql.exec('SELECT t, peak, fin, ev FROM hist WHERE t >= ? ORDER BY t', t)]; }
}
