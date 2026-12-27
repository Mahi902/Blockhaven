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
// End-to-end test of the cloud server: starts `wrangler dev` (or uses SERVER_URL), then plays through joining, building, validation, moderation and persistence.
// Run:  cd server && npm install && npm test
import { spawn } from 'node:child_process';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const PORT = 8799, HOST = 'localhost:' + PORT, BASE = 'http://' + HOST;
const persist = mkdtempSync(path.join(tmpdir(), 'bh-test-'));
let proc = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function start() {
  if (process.env.SERVER_URL) return;
  const bin = [path.join(root, 'node_modules/.bin/wrangler'), process.env.WRANGLER].find(p => p && existsSync(p)) || 'wrangler';
  proc = spawn(bin, ['dev', '--var', 'CREATE_KEY:test-create-key', '--var', 'ADMIN_KEY:test-admin-key', '--var', 'OWNER_KEY:test-owner-key', '--var', 'RECOVERY_TTL_MS:3000', '--port', String(PORT), '--persist-to', persist, '--ip', '127.0.0.1'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; proc.stdout.on('data', d => { log += d; }); proc.stderr.on('data', d => { log += d; });
  for (let i = 0; i < 120; i++) { await sleep(500); try { const r = await fetch(BASE + '/api/info'); if (r.ok) return; } catch (e) { /* not yet */ } }
  throw new Error('wrangler dev did not start:\n' + log.slice(-2000));
}
async function stop() { if (proc) { proc.kill('SIGINT'); await sleep(800); proc.kill('SIGKILL'); proc = null; } }

const rawPost = async (p, b) => { const r = await fetch(BASE + p, { method: 'POST', body: JSON.stringify(b) }); return { s: r.status, j: await r.json() }; };
const post = (p, b) => rawPost(p, p === '/api/rooms' && b && !('createKey' in b) ? { ...b, createKey: 'test-create-key' } : b);
const get = async p => { const r = await fetch(BASE + p); return { s: r.status, j: await r.json() }; };
const master = () => randomBytes(32).toString('hex');
const keyFor = (m, host) => createHash('sha256').update(m + '|' + host).digest('hex');   // any 64 hex chars are fine for the server

class Client {
  constructor(name, key) { this.name = name; this.key = key || master(); this.msgs = []; this.waiters = []; this.closed = null; }
  async connect(room, invite, extra = {}) {
    this.ws = new WebSocket('ws://' + HOST + '/ws/' + room);
    this.ws.on('message', d => { const s = d.toString(); if (s === 'pong') { this.pong = true; return; } const m = JSON.parse(s); let used = false; this.waiters = this.waiters.filter(w => { if (used) return true; used = w(m); return !used; }); if (!used) this.msgs.push(m); });
    this.ws.on('close', (c) => { this.closed = c; });
    await new Promise((res, rej) => { this.ws.on('open', res); this.ws.on('error', rej); });
    this.send({ t: 'hello', proto: 1, key: this.key, name: this.name, look: { shirt: '#fff' }, invite: invite || '', v: '2.97', ...extra });
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  wait(pred, ms = 4000) { const hit = this.msgs.find(pred); if (hit) { this.msgs.splice(this.msgs.indexOf(hit), 1); return Promise.resolve(hit); } return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout waiting for message; got ' + JSON.stringify(this.msgs.map(m => m.t)))), ms); this.waiters.push(m => { if (pred(m)) { clearTimeout(t); res(m); return true; } return false; }); }); }
  type(t, ms) { return this.wait(m => m.t === t, ms); }
  async adm(a, p = {}) { this.send({ t: 'adm', a, ...p }); return this.wait(m => m.t === 'admr' && m.a === a); }
  close() { try { this.ws.close(); } catch (e) { /* ignore */ } }
}
let passed = 0; const ok = (name) => { passed++; console.log('  ok  ' + name); };

try {
  await start();
  console.log('server up');
  const info = (await get('/api/info')).j; assert.equal(info.blockhaven, 1); ok('info');

  // ---- create + browse
  { const k = keyFor(master(), HOST); let x = await rawPost('/api/rooms', { key: k, name: 'Sneaky' }); assert.equal(x.s, 403); assert.equal(x.j.error, 'needkey'); x = await rawPost('/api/rooms', { key: k, name: 'Sneaky', createKey: 'nope' }); assert.equal(x.s, 403); ok('create refused without or with a wrong creation key'); }
  const ownerM = master(), ownerKey = keyFor(ownerM, HOST);
  let r = await post('/api/rooms', { key: ownerKey, name: 'Test World', desc: 'hi', public: true, max: 3, defaultRole: 'builder', ownerName: 'Owner' });
  assert.equal(r.s, 200, JSON.stringify(r.j)); const ROOM = r.j.id, INVITE = r.j.invite; assert.match(ROOM, /^[A-HJ-NP-Z2-9]{8}$/); ok('create world');
  r = await post('/api/rooms', { key: ownerKey, name: 'x', ownerName: 'Owner' }); assert.equal(r.s, 400); ok('create refuses a short name');
  assert.equal((await get('/api/rooms')).j.rooms.some(x => x.id === ROOM), true); ok('public world is listed');
  const priv = (await post('/api/rooms', { key: ownerKey, name: 'Private One', public: false, max: 4, defaultRole: 'visitor', ownerName: 'Owner' })).j;
  assert.equal((await get('/api/rooms')).j.rooms.some(x => x.id === priv.id), false); ok('private world is not listed');
  assert.equal((await get('/api/room/' + ROOM)).j.name, 'Test World'); assert.equal((await get('/api/room/ZZZZZZZZ')).s, 404); ok('room info / missing room');

  // ---- joining
  const owner = await new Client('Owner', ownerKey).connect(ROOM);
  const w1 = await owner.type('welcome'); assert.equal(w1.role, 'owner'); assert.equal(w1.room.invite.length > 5, true); assert.ok(w1.ids[1] > w1.ids[0]); assert.equal(JSON.parse(w1.world).w, 40); ok('owner joins as owner and gets ids');
  const bob = await new Client('Bob').connect(ROOM); const wb = await bob.type('welcome'); assert.equal(wb.role, 'builder'); assert.equal(wb.room.invite, undefined); assert.equal(wb.players.length, 1);
  const j = await owner.type('join'); assert.equal(j.p.name, 'Bob'); assert.equal(j.p.role, 'builder'); ok('guest joins; owner is told; invite hidden from guests');
  assert.equal(wb.leader, w1.leader); ok('one leader');

  // ---- positions
  bob.send({ t: 'pos', x: 100, y: 120, dir: 'left', mv: true }); const p = await owner.wait(m => m.t === 'p' && m.l.some(u => u.id === wb.id));
  assert.equal(p.l.find(u => u.id === wb.id).x, 100); bob.send({ t: 'pos', x: 99999, y: -5, dir: 'sideways' }); const p2 = await owner.wait(m => m.t === 'p' && m.l.some(u => u.id === wb.id && u.x === 1920)); assert.equal(p2.l[0].y, 0); assert.equal(p2.l[0].dir, 'down'); ok('movement is relayed and clamped');

  // ---- building + validation
  let seq = 0; const myId = () => wb.ids[0]++ ;
  const i1 = myId(); bob.send({ t: 'ops', seq: ++seq, d: { i: { [i1]: { id: i1, type: 'bed', x: 5, y: 5, rot: 0, color: 'red', state: {} } } } });
  const a1 = await bob.type('ack'); assert.equal(a1.fix, undefined); const o1 = await owner.type('ops'); assert.equal(o1.d.i[i1].type, 'bed'); ok('a valid item is accepted and relayed');
  const i2 = myId(); bob.send({ t: 'ops', seq: ++seq, d: { i: { [i2]: { id: i2, type: 'bed', x: 5, y: 5, rot: 0, color: 'red', state: {} } } } });
  const a2 = await bob.type('ack'); assert.equal(a2.fix.i[i2], null); ok('overlapping item is refused and reverted');
  const i3 = myId(); bob.send({ t: 'ops', seq: ++seq, d: { i: { [i3]: { id: i3, type: 'nonsense', x: 1, y: 1, rot: 0, color: 'red' } } } });
  assert.equal((await bob.type('ack')).fix.i[i3], null); ok('unknown furniture is refused');
  bob.send({ t: 'ops', seq: ++seq, d: { i: { 99999999: { id: 99999999, type: 'chair', x: 1, y: 1, rot: 0, color: 'red' } } } });
  assert.equal((await bob.type('ack')).fix.i[99999999], null); ok('an id that was never granted is refused');
  const i4 = myId(); bob.send({ t: 'ops', seq: ++seq, d: { i: { [i4]: { id: i4, type: 'chair', x: 500, y: 1, rot: 0, color: 'red' } } } });
  assert.equal((await bob.type('ack')).fix.i[i4], null); ok('out of bounds is refused');
  bob.send({ t: 'ops', seq: ++seq, d: { i: { [i1]: { x: 9, y: 9 } } } }); assert.equal((await bob.type('ack')).fix, undefined); const mv = await owner.type('ops'); assert.deepEqual(mv.d.i[i1], { x: 9, y: 9 }); ok('moving an item sends only the change');
  const e1 = myId(); bob.send({ t: 'ops', seq: ++seq, d: { e: { [e1]: { id: e1, type: 'wall', o: 'h', x: 2, y: 2, color: 'white', state: {} } }, f: { '3,3': 'brown', '99,99': 'brown' } } });
  const a5 = await bob.type('ack'); assert.equal(a5.fix.f['99,99'], null); assert.equal(a5.fix.f['3,3'], undefined); const o5 = await owner.type('ops'); assert.equal(o5.d.e[e1].type, 'wall'); assert.equal(o5.d.f['3,3'], 'brown'); ok('walls and floors; bad floor cell refused');
  const bigger = {}; for (let k = 0; k < 40; k++) { const id = myId(); bigger[id] = { id, type: 'chair', x: k % 40, y: 20 + Math.floor(k / 40), rot: 0, color: 'blue' }; }
  bob.send({ t: 'ops', seq: ++seq, d: { i: bigger } }); assert.equal((await bob.type('ack')).fix, undefined); ok('a row of 40 items in one go');
  const evil = myId(); bob.send({ t: 'ops', seq: ++seq, d: { i: { [evil]: { id: evil, type: 'chair', x: 20, y: 2, rot: 0, color: 'red', state: { a: 'x'.repeat(5000) } } } } });
  assert.equal((await bob.type('ack')).fix.i[evil], null); ok('oversized state is refused');
  owner.send({ t: 'ops', seq: 1, d: { i: { [i1]: null } } }); await owner.type('ack'); const del = await bob.type('ops'); assert.equal(del.d.i[i1], null); ok('deleting relays');

  // ---- night / weather / chat
  owner.send({ t: 'night', v: true }); assert.equal((await bob.type('night')).v, true); owner.send({ t: 'weather', v: 'rain' }); assert.equal((await bob.type('weather')).v, 'rain'); owner.send({ t: 'weather', v: 'lava' });
  bob.send({ t: 'chat', text: '  hello   there \u0007 ' }); const c = await owner.type('chat'); assert.equal(c.text, 'hello there'); assert.equal(c.name, 'Bob'); ok('night, weather, chat (cleaned)');

  // ---- visitor + private + full
  const pOwner = await new Client('Owner', ownerKey).connect(priv.id); await pOwner.type('welcome');
  const nope = await new Client('Nobody').connect(priv.id); const er = await nope.type('err'); assert.equal(er.code, 'private'); ok('private world refuses without invite');
  const vis = await new Client('Vera').connect(priv.id, priv.invite); const wv = await vis.type('welcome'); assert.equal(wv.role, 'visitor'); ok('private world accepts the invite');
  const v1 = wv.ids[0]; vis.send({ t: 'ops', seq: 1, d: { i: { [v1]: { id: v1, type: 'chair', x: 1, y: 1, rot: 0, color: 'red' } } } }); assert.equal((await vis.type('ack')).fix.i[v1], null); ok('visitor cannot build');
  vis.send({ t: 'night', v: true }); await sleep(150); assert.equal(vis.msgs.some(m => m.t === 'night'), false); ok('visitor cannot change the sky');
  pOwner.close(); vis.close();
  const c3 = await new Client('Cy').connect(ROOM); await c3.type('welcome'); const c4 = await new Client('Di').connect(ROOM); assert.equal((await c4.type('err')).code, 'full'); ok('player limit'); c3.close();
  await sleep(300);

  // ---- moderation
  const bobAfter = bob; // bob is builder
  bob.send({ t: 'adm', a: 'kick', id: 'p1' }); assert.equal((await bob.type('admr')).ok, false); ok('builder cannot moderate');
  const okick = await owner.adm('role', { id: wb.id, role: 'mod' }); assert.equal(okick.ok, true); assert.equal((await bob.type('role')).role, 'mod'); ok('owner makes a moderator');
  const st = await bob.type('staff'); assert.ok(st.members.length >= 2); ok('moderator receives the staff list');
  const carl = await new Client('Carl').connect(ROOM); const wc = await carl.type('welcome');
  const mu = await bob.adm('mute', { id: wc.id, on: true }); assert.equal(mu.ok, true); carl.send({ t: 'chat', text: 'can you hear me' }); assert.equal((await carl.type('sys')).text.includes('muted'), true); ok('mute stops chat');
  assert.equal((await bob.adm('role', { id: wc.id, role: 'admin' })).ok, false); ok('moderator cannot promote above themselves');
  const kk = await bob.adm('kick', { id: wc.id, why: 'testing' }); assert.equal(kk.ok, true); assert.equal((await carl.type('kick')).why.includes('testing'), true); ok('kick');
  await sleep(300);
  const carl2 = await new Client('Carl', carl.key).connect(ROOM); const wc2 = await carl2.type('welcome'); ok('a kicked player may come back');
  assert.equal((await bob.adm('ban', { id: wc2.id, why: 'rude' })).ok, true); await carl2.type('ban'); await sleep(300);
  const carl3 = await new Client('Carl', carl.key).connect(ROOM); assert.equal((await carl3.type('ban')).why, 'rude'); ok('banned player is refused');
  const sl = await owner.wait(m => m.t === 'staff' && m.bans.some(b => b.name === 'Carl')); const bn = sl.bans.find(b => b.name === 'Carl'); assert.ok(bn);
  assert.equal((await bob.adm('unban', { k: bn.k })).ok, false); assert.equal((await owner.adm('unban', { k: bn.k })).ok, true); ok('only admins lift bans');
  await sleep(200); const carl4 = await new Client('Carl', carl.key).connect(ROOM); await carl4.type('welcome'); carl4.close(); await sleep(300);
  assert.equal((await owner.adm('lock', { on: true })).ok, true); const late = await new Client('Late').connect(ROOM); assert.equal((await late.type('err')).code, 'locked'); await owner.adm('lock', { on: false }); ok('lock server');
  assert.equal((await owner.adm('freeze', { on: true })).ok, true);
  const f1 = myId(); bob.send({ t: 'ops', seq: 51, d: { i: { [f1]: { id: f1, type: 'chair', x: 30, y: 2, rot: 0, color: 'red' } } } }); assert.equal((await bob.type('ack')).fix.i[f1], null);
  const f2 = w1.ids[0]++; owner.send({ t: 'ops', seq: 52, d: { i: { [f2]: { id: f2, type: 'chair', x: 30, y: 2, rot: 0, color: 'red' } } } }); assert.equal((await owner.type('ack')).fix, undefined);
  await owner.adm('freeze', { on: false }); ok('freeze building (admins still build)');
  assert.equal((await owner.adm('wl', { on: true })).ok, true); const st2 = new Client('Walt'); await st2.connect(ROOM); assert.equal((await st2.type('err')).code, 'wl');
  await sleep(200); const s3 = await owner.wait(m => m.t === 'staff' && m.members.some(x => x.name === 'Walt' && x.pend)); const walt = s3.members.find(x => x.name === 'Walt');
  assert.equal((await owner.adm('wladd', { k: walt.k })).ok, true); const walt2 = await new Client('Walt', st2.key).connect(ROOM); await walt2.type('welcome'); await owner.adm('wl', { on: false }); ok('whitelist: request, approve, join'); walt2.close();
  const set = await owner.adm('settings', { name: 'Renamed', desc: 'd', max: 6, public: false, defaultRole: 'visitor' }); assert.equal(set.ok, true); assert.ok(await bob.wait(m => m.t === 'settings' && m.room.name === 'Renamed')); assert.equal((await get('/api/rooms')).j.rooms.some(x => x.id === ROOM), false); ok('settings change, world becomes private');
  await owner.adm('settings', { public: true, max: 8, defaultRole: 'builder' });
  const tr = await owner.adm('transfer', { id: wb.id }); assert.equal(tr.ok, true); const rl = await owner.type('role'); ok('transfer ownership (new owner: Bob)');
  const back = await bob.adm('transfer', { k: (await bob.wait(m => m.t === 'staff' && m.members.some(x => x.name === 'Owner')).catch(() => ({ members: [] }))).members.find(x => x.name === 'Owner')?.k }); assert.equal(back.ok, true); ok('and back');
  await sleep(200);

  // ---- export, reset, persistence
  const ex = await owner.adm('export'); const snap = JSON.parse(ex.world); assert.ok(snap.items.length >= 40); assert.ok(snap.floors['3,3'] === 'brown'); ok('export');
  const rs = await owner.adm('reset', { confirm: true }); assert.equal(rs.ok, true, JSON.stringify(rs)); const rm = await bob.type('reset'); assert.equal(JSON.parse(rm.world).items.length, 0); assert.ok(rm.ids[1] > rm.ids[0]); ok('reset the world');
  const rs2 = await owner.adm('reset', { confirm: true, world: ex.world }); assert.equal(rs2.ok, true); assert.ok(rs2.kept >= 40); await bob.type('reset'); ok('reset to an uploaded world');
  owner.close(); bob.close(); await sleep(1200);
  if (!process.env.SERVER_URL) { await stop(); await start(); }
  const again = await new Client('Owner', ownerKey).connect(ROOM); const wa = await again.type('welcome'); const sa = JSON.parse(wa.world);
  assert.ok(sa.items.length >= 40); assert.equal(sa.floors['3,3'], 'brown'); assert.equal(wa.role, 'owner'); ok('the world and roles survive a restart');
  const ban2 = await new Client('Carl', carl.key).connect(ROOM); await ban2.type('welcome'); ok('unbanned stays unbanned after restart');

  // ---- recovery keys: one-time, one world, expire
  {
    const adm = b => rawPost('/api/admin', { adminKey: 'test-admin-key', ownerKey: 'test-owner-key', ...b });
    const wOwner = keyFor(master(), HOST);
    const gw = (await post('/api/rooms', { key: wOwner, name: 'Grant Test', public: true, max: 4, ownerName: 'First' })).j.id;
    const gw2 = (await post('/api/rooms', { key: wOwner, name: 'Other World', public: true, max: 4, ownerName: 'First' })).j.id;
    assert.equal((await rawPost('/api/admin', { adminKey: 'wrong', ownerKey: 'test-owner-key', action: 'recovery', id: gw })).s, 403);
    { let x = await adm({ action: 'create', name: 'From admin', createKey: 'nope' }); assert.equal(x.s, 403); x = await adm({ action: 'create', name: 'From admin', createKey: 'test-create-key', max: 5 }); assert.equal(x.s, 200); assert.ok(x.j.id); const d = await adm({ action: 'world', id: x.j.id }); assert.equal(d.j.info.name, 'From admin'); await adm({ action: 'delete', id: x.j.id }); }
    { const okc = await adm({ action: 'ownercheck' }); assert.equal(okc.s, 200); assert.equal(okc.j.ok, true); }
    for (const bad of [undefined, 'test-admin-key', 'nope']) { const x = await rawPost('/api/admin', { adminKey: 'test-admin-key', ownerKey: bad, action: 'ownercheck' }); assert.equal(x.s, 403); }
    for (const bad of [undefined, 'test-admin-key', 'nope']) { const x = await rawPost('/api/admin', { adminKey: 'test-admin-key', ownerKey: bad, action: 'recovery', id: gw, role: 'owner' }); assert.equal(x.s, 403); assert.equal(x.j.error, 'denied'); }
    ok('recovery key refused without the owner key');
    const redeem = (code, key) => rawPost('/api/recover', { key, recoveryKey: code, name: 'Rescued' });
    let g = await adm({ action: 'recovery', id: gw, role: 'admin' }); assert.equal(g.s, 200); assert.match(g.j.recoveryKey, /^[A-Z2-9]{8}(-[A-Z2-9]{8}){3}$/);
    const helper = keyFor(master(), HOST);
    assert.equal((await redeem('AAAAAAAA-AAAAAAAA-AAAAAAAA-AAAAAAAA', helper)).s, 403);
    let r = await redeem(g.j.recoveryKey.toLowerCase().replaceAll('-', ' '), helper); assert.equal(r.s, 200); assert.equal(r.j.role, 'admin'); assert.equal(r.j.id, gw);
    const hc = await new Client('Rescued', helper).connect(gw); assert.equal((await hc.type('welcome')).role, 'admin'); ok('recovery key: grants admin of that world');
    r = await redeem(g.j.recoveryKey, keyFor(master(), HOST)); assert.equal(r.s, 403); assert.equal(r.j.error, 'badrecovery'); ok('recovery key works only once');
    const hc2 = await new Client('Rescued', helper).connect(gw2); assert.notEqual((await hc2.type('welcome')).role, 'admin'); ok('recovery key gives nothing in other worlds');
    g = await adm({ action: 'recovery', id: gw, role: 'owner' }); const boss = keyFor(master(), HOST);
    r = await redeem(g.j.recoveryKey, boss); assert.equal(r.s, 200); assert.equal(r.j.role, 'owner');
    const bc = await new Client('Rescued', boss).connect(gw); assert.equal((await bc.type('welcome')).role, 'owner');
    const old = await new Client('First', wOwner).connect(gw); assert.equal((await old.type('welcome')).role, 'admin');
    assert.ok((await post('/api/mine', { key: boss })).j.rooms.some(x => x.id === gw)); ok('recovery key: new owner, old owner demoted to admin, world listed for new owner');
    g = await adm({ action: 'recovery', id: gw, role: 'owner' }); await sleep(3600);
    r = await redeem(g.j.recoveryKey, keyFor(master(), HOST)); assert.equal(r.s, 403); ok('recovery key expires');
    assert.equal((await adm({ action: 'recovery', id: 'ZZZZZZZZ', role: 'admin' })).s, 404);
    hc.close(); hc2.close(); bc.close(); old.close(); assert.equal((await adm({ action: 'delete', id: gw })).s, 200); assert.equal((await adm({ action: 'delete', id: gw2 })).s, 200);
  }

  // ---- delete
  const bye = await again.adm('delete', { confirm: true }); assert.equal(bye.ok, true); await sleep(400); assert.equal((await get('/api/room/' + ROOM)).s, 404); ok('delete world');
  // ---- plugins and world zips: server owner only
  {
    const A = (b, owner = true) => rawPost('/api/admin', { adminKey: 'test-admin-key', ...(owner ? { ownerKey: 'test-owner-key' } : {}), ...b });
    for (const action of ['plist', 'padd', 'pon', 'pdel', 'wzx', 'wzi']) assert.equal((await A({ action, id: 'AAAAAAAA' }, false)).s, 403, action); ok('plugins and world zips need the owner key');
    const k = keyFor(master(), HOST); const made = (await post('/api/rooms', { key: k, name: 'Zip me', desc: 'd', public: true, ownerName: 'Zed' })).j, id = made.id; assert.ok(id, JSON.stringify(made));
    const act = p => A({ action: 'act', id, p });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48"/></svg>';
    assert.equal((await act({ a: 'texset', type: '~floor', items: [{ color: 'red', svg }] })).j.ok, true);
    const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(2_000_000, 7)]);
    assert.equal((await act({ a: 'music', name: 'song.mp3', data: mp3.toString('base64') })).j.ok, true);
    await act({ a: 'addword', word: 'zork' });
    await act({ a: 'import', confirm: true, world: JSON.stringify({ items: [{ id: 5000, type: 'chair', x: 3, y: 3, rot: 0 }], edges: [], rooms: [{ id: 5001, name: 'Den', x: 1, y: 1, w: 4, h: 4 }], floors: { '2,2': 'red' } }) });
    const dumpAll = async wid => {
      const out = { head: (await A({ action: 'wzx', id: wid, part: 'head' })).j };
      for (const part of ['ent', 'flr', 'members', 'bans', 'tex', 'music']) { const rows = []; let after = 0; do { const j = (await A({ action: 'wzx', id: wid, part, after })).j; rows.push(...j.rows); after = j.next; } while (after !== null); out[part] = rows; }
      return out;
    };
    const d = await dumpAll(id); assert.equal(d.ent.length, 2); assert.equal(d.flr.length, 1); assert.equal(d.tex.length, 1); assert.equal(d.members.length, 1);
    assert.ok(Buffer.concat(d.music.map(s => Buffer.from(s, 'base64'))).equals(mp3)); ok('export holds build, floors, players, textures and music');
    const two = (await post('/api/rooms', { key: keyFor(master(), HOST), name: 'Second', ownerName: 'Sue' })).j.id;
    const active = async w => (await get('/api/plugins?room=' + w)).j.plugins;
    let x = await A({ action: 'padd', room: id, name: 'Hello', version: '1.0', code: "bh.on('join', () => bh.toast('hi'));" }); assert.equal(x.s, 200, JSON.stringify(x.j)); const pid = x.j.plugins[0].id;
    assert.equal((await active(id))[0].name, 'Hello'); assert.equal((await active(two)).length, 0); assert.equal((await get('/api/plugins')).j.plugins.length, 0);
    assert.equal((await A({ action: 'padd', name: 'Nowhere', code: '1;' })).s, 404); ok('a plugin belongs to one world only');
    x = await A({ action: 'padd', room: id, name: 'Hello', version: '1.1', code: '1;' }); assert.equal(x.j.plugins.length, 1); assert.equal(x.j.plugins[0].version, '1.1');
    x = await A({ action: 'padd', room: id, name: 'Caller', kind: 'call', code: '1;' }); const cp = x.j.plugins.find(p => p.name === 'Caller'); assert.equal(cp.opts.manual, true);
    x = await A({ action: 'popt', room: id, id: cp.id, opts: { manual: false, auto: 'timer', every: 1, cooldown: 9 } }); assert.deepEqual(x.j.plugins.find(p => p.id === cp.id).opts, { manual: false, auto: 'timer', every: 5, cooldown: 9 });
    x = await A({ action: 'phist', room: id }); assert.equal(x.s, 200, JSON.stringify(x.j)); assert.deepEqual(x.j.history, []);
    await A({ action: 'pdel', room: id, id: cp.id }); ok('call settings save and the history can be read');
    assert.equal((await A({ action: 'pdel', room: two, id: pid })).s, 404);
    await A({ action: 'pon', room: id, id: pid, on: false }); assert.equal((await active(id)).length, 0);
    assert.equal((await A({ action: 'padd', room: id, name: 'Big', code: 'x'.repeat(200001) })).s, 400);
    const extras = (await A({ action: 'wzx', id, part: 'extras' })).j; assert.equal(extras.plugins.length, 1); assert.equal(extras.plugins[0].on, false);
    assert.equal((await A({ action: 'wzi', step: 'extras', id: two, extras })).s, 200);
    assert.equal((await A({ action: 'plist', room: two })).j.plugins[0].on, false); ok('export and import carry the scripts of that world');
    assert.equal((await A({ action: 'pdel', room: id, id: pid })).j.plugins.length, 0); assert.equal((await A({ action: 'plist', room: two })).j.plugins.length, 1); ok('plugin add, update, switch off, delete');
    for (let i = 0; i < 100; i++) { const r = await A({ action: 'act', id: two, p: { a: 'cfsave', def: { name: 'P' + i, w: 1, h: 1, script: '' }, items: 'white,light gray,gray,black,brown,red,orange,yellow,lime,green,cyan,light blue,blue,purple,magenta,pink'.split(',').map(color => ({ color, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48"/></svg>' })), active: [] } }); assert.equal(r.j.ok, true, i + ' ' + JSON.stringify(r.j)); await sleep(2); }
    const full = await A({ action: 'act', id: two, p: { a: 'cfsave', def: { name: 'Extra', w: 1, h: 1 }, items: [{ color: 'red', svg: '<svg viewBox="0 0 48 48"/>' }] } }); assert.equal(full.j.ok, false); assert.match(full.j.msg, /100 custom/); ok('a world holds 100 custom pieces, not 101');
    await A({ action: 'delete', id: two });
    const restore = async (to, data = d, fresh = false) => {
      const b = (await A({ action: 'wzi', step: 'begin', id: to })).j; assert.equal(b.id, to, JSON.stringify(b));
      for (const part of ['ent', 'flr', 'members', 'bans', 'tex', 'music']) for (const row of data[part]) assert.equal((await A({ action: 'wzi', step: 'part', id: to, part, rows: [row] })).s, 200);
      const c = await A({ action: 'wzi', step: 'commit', id: to, copy: fresh, head: data.head }); return { s: c.s, res: c.j };
    };
    assert.equal((await A({ action: 'wzi', step: 'begin', id: 'AAAAAAAA' })).s, 404); ok('import needs a world that is here');
    await act({ a: 'wipe' }); await act({ a: 'settings', name: 'Changed' });
    assert.equal((await restore(id)).s, 200); assert.equal((await dumpAll(id)).ent.length, 2); assert.equal((await get('/api/room/' + id)).j.name, 'Zip me'); ok('import replaces this world');
    const bad = await restore(id, { ...d, head: { meta: { ...d.head.meta, owner: 'x' } } }); assert.equal(bad.s, 400); assert.equal((await dumpAll(id)).ent.length, 2); ok('a bad zip leaves the world alone');
    const k2 = keyFor(master(), HOST), other = (await post('/api/rooms', { key: k2, name: 'Other', ownerName: 'Oz' })).j.id;
    assert.equal((await restore(other, d, true)).s, 200); const d2 = await dumpAll(other);
    assert.equal(d2.ent.length, 2); assert.equal(d2.tex.length, 1); assert.notEqual(d2.head.meta.invite, d.head.meta.invite); assert.equal((await dumpAll(id)).head.meta.invite, d.head.meta.invite); ok('another world\'s zip goes into this world only, with its own invite');
    const c2 = new Client('Zed', k); await c2.connect(id, ''); const w = await c2.type('welcome'); assert.equal(w.role, 'owner'); c2.close(); ok('the owner is still the owner after import');
    await A({ action: 'delete', id }); await A({ action: 'delete', id: other });
  }
  console.log(`\n${passed} checks passed`);
} catch (e) { console.error('\nFAILED:', e && e.stack || e); process.exitCode = 1; }
finally { await stop(); process.exit(process.exitCode || 0); }
