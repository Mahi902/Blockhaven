// End-to-end test of world API keys.  Run:  cd server && npm run test:apikeys
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 8798, B = 'http://localhost:' + PORT;
const proc = spawn(path.join(root, 'node_modules/.bin/wrangler'), ['dev', '--port', String(PORT), '--persist-to', mkdtempSync(path.join(tmpdir(), 'bh-api-')), '--var', 'ADMIN_KEY:a', '--var', 'OWNER_KEY:o', '--var', 'CREATE_KEY:c'], { cwd: root, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const call = async (p, body, headers = {}) => { const r = await fetch(B + p, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers }); return { s: r.status, j: await r.json() }; };
const admin = b => call('/api/admin', { adminKey: 'a', ownerKey: 'o', ...b });
let n = 0; const ok = (v, what) => { assert.ok(v, what); n++; console.log('  ok  ' + what); };
try {
  for (let i = 0; ; i++) { await sleep(500); try { await call('/api/ping'); break; } catch (e) { if (i > 100) throw e; } }
  const w = (await admin({ action: 'create', createKey: 'c', name: 'Test' })).j;
  const make = async (perms, extra = {}) => (await admin({ action: 'akadd', id: w.id, name: 'key', perms, expires: null, rpm: 100, ...extra })).j.key;
  ok((await call('/api/admin', { adminKey: 'a', action: 'akeys', id: w.id })).s === 403, 'key management needs the server owner key');
  const full = { authorization: 'Bearer ' + await make({ info: 'rw', build: 'rw', danger: 'w' }) };
  ok((await call('/api/v1/world', null, full)).j.info.name === 'Test', 'a key reads its areas');
  ok((await call('/api/v1/world', { action: 'settings', name: 'Renamed' }, full)).s === 200, 'a key changes the world');
  const built = (await call('/api/v1/world', { action: 'build', items: [{ type: 'chair', x: 3, y: 3, rot: 0 }] }, full)).j;
  ok(built.ok && built.ids.length === 1, 'a key builds');
  ok((await call('/api/v1/world', { action: 'build', items: [{ id: built.ids[0], remove: true }] }, full)).j.ok, 'a key removes what it built');
  ok((await call('/api/v1/world', { action: 'resize', w: 50, h: 40 }, full)).j.ok, 'danger write can resize');
  ok((await call('/api/v1/world', { action: 'say', text: 'hi' }, full)).s === 403, 'no right, no write');
  ok((await call('/api/v1/world/chat', null, full)).s === 403, 'no right, no read');
  ok((await call('/api/v1/world/file', null, full)).s === 403, 'the full file needs its own right');
  const fk = { authorization: 'Bearer ' + await make({ file: 'rw' }) }, file = '/api/v1/world/file';
  await call('/api/v1/world', { action: 'build', items: [{ type: 'chair', x: 3, y: 3, rot: 0 }], walls: [{ type: 'wall', o: 'h', x: 1, y: 1 }], rooms: [{ name: 'Den', x: 0, y: 0, w: 4, h: 4 }], floors: { '6,6': 'red' } }, full);
  const one = (await call(file, null, fk)).j.files;
  ok(one['world.json'].items.length === 1 && one['settings.json'].name === 'Renamed', 'the full world downloads');
  ok((await call(file, { confirm: true, files: one }, fk)).j.dropped === 0, 'the download uploads back');
  const two = (await call(file, null, fk)).j.files;
  assert.deepEqual(two['world.json'], one['world.json']); assert.deepEqual(two['members.json'], one['members.json']); ok(true, 'nothing is lost on the way round');
  const edited = { ...one['world.json'], items: [{ ...one['world.json'].items[0], x: 10 }] };
  ok((await call(file, { confirm: true, files: { 'world.json': edited, 'settings.json': { ...one['settings.json'], name: 'From file' } } }, fk)).j.ok, 'single files can be replaced');
  const three = (await call(file, null, fk)).j.files;
  ok(three['world.json'].items[0].x === 10 && three['settings.json'].name === 'From file', 'the replacement is in the world');
  ok((await call(file, { confirm: true, files: { 'world.json': {} } }, fk)).s === 400 && (await call(file, { confirm: true, files: { 'nope.txt': 'x' } }, fk)).s === 400, 'bad files are refused');
  ok((await call(file, { files: one }, fk)).s === 400, 'a replace must be confirmed');
  ok((await call(file, null, fk)).j.files['world.json'].items.length === 1, 'refused uploads change nothing');
  const slow = { 'x-api-key': await make({ info: 'r' }, { rpm: 1 }) };
  ok((await call('/api/v1/me', null, slow)).s === 200 && (await call('/api/v1/me', null, slow)).s === 429, 'requests per minute are limited');
  const short = { authorization: 'Bearer ' + await make({ info: 'r' }, { expires: Date.now() + 1500 }) };
  await sleep(1700); ok((await call('/api/v1/me', null, short)).s === 401, 'an expired key stops working');
  const logs = (await admin({ action: 'apilog', id: w.id })).j.list;
  ok(logs.some(l => l.status === 200) && logs.some(l => l.status === 429) && logs.some(l => l.action), 'API calls are logged, refused ones too');
  for (const k of (await admin({ action: 'akeys', id: w.id })).j.keys) await admin({ action: 'akdel', id: w.id, kid: k.kid });
  ok((await call('/api/v1/me', null, full)).s === 401, 'a revoked key stops working');
  console.log('\n' + n + ' checks passed');
} finally { proc.kill('SIGINT'); await sleep(800); proc.kill('SIGKILL'); }
