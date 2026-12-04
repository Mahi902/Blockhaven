// The registry is a small index of every world on this server (id, name, players...). The worlds themselves live in their own Room objects;
// this only answers "which worlds exist and which are public", so the server browser is one cheap lookup.
import { DurableObject } from 'cloudflare:workers';

export class Registry extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, name TEXT, descr TEXT, pub INTEGER, max INTEGER, players INTEGER DEFAULT 0, owner TEXT, okh TEXT, created INTEGER, active INTEGER, locked INTEGER DEFAULT 0, wl INTEGER DEFAULT 0, defrole TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)');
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
  touch(id, p) {
    if (!this.one('SELECT id FROM rooms WHERE id=?', id)) return;
    this.sql.exec('UPDATE rooms SET name=?, descr=?, pub=?, max=?, players=?, owner=?, locked=?, wl=?, defrole=?, active=? WHERE id=?', p.name, p.descr, p.pub, p.max, p.players, p.owner, p.locked, p.wl, p.defrole, Date.now(), id);
  }
  remove(id) { this.sql.exec('DELETE FROM rooms WHERE id=?', id); }
  get(id) { return this.shape(this.one('SELECT * FROM rooms WHERE id=?', id)); }
  list() { return [...this.sql.exec('SELECT * FROM rooms WHERE pub=1 ORDER BY players DESC, active DESC LIMIT 100')].map(r => this.shape(r)); }
  stats() { const r = this.one('SELECT COUNT(*) AS n, SUM(pub) AS p, SUM(players) AS pl FROM rooms'); return { worlds: r.n, public: r.p || 0, players: r.pl || 0 }; }
  // announcing: the address this server is reachable at, remembered from the requests it receives
  seenHost(host) { const r = this.one('SELECT v FROM kv WHERE k=?', 'host'); if (!r || r.v !== host) this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'host', host); }
  announceInfo() { const h = this.one('SELECT v FROM kv WHERE k=?', 'host'), a = this.one('SELECT v FROM kv WHERE k=?', 'ann'); return { host: h ? h.v : null, last: a ? +a.v : 0, public: this.one('SELECT COUNT(*) AS n FROM rooms WHERE pub=1').n }; }
  markAnnounced() { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'ann', String(Date.now())); }
}
