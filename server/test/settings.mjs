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
// Test of the Owner Area settings and their GitHub sync: starts `wrangler dev` twice (a fresh server, then an older one that still has the old vars) and a mock GitHub API.
// Run:  cd server && npm install && npm run test:settings
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
const WP = 8821, GP = 8822, BASE = 'http://localhost:' + WP, FILE = 'server/bss-settings.jsonc', ADM = { adminKey: 'test-admin-key', ownerKey: 'test-owner-key' };
// ---- mock GitHub: one repo that is private, files with a sha that changes on every write
const files = {}, log = []; let n = 0;
const mock = createServer((req, res) => {
  let body = ''; req.on('data', d => { body += d; }); req.on('end', () => {
    const u = new URL(req.url, 'http://x'), send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    log.push(req.method + ' ' + u.pathname); if (req.headers.authorization !== 'Bearer tok') return send(401, { message: 'Bad credentials' });
    const m = /^\/repos\/([^/]+\/[^/]+)(?:\/contents\/(.+))?$/.exec(u.pathname); if (!m) return send(404, {});
    if (!m[2]) return send(200, { private: true });
    const p = decodeURIComponent(m[2]), f = files[p];
    if (req.method === 'GET') return f ? send(200, { sha: f.sha, encoding: 'base64', content: Buffer.from(f.text).toString('base64') }) : send(404, { message: 'Not Found' });
    const j = JSON.parse(body); if (f && j.sha !== f.sha) return send(409, { message: 'sha mismatch' }); if (!f && j.sha) return send(422, {});
    files[p] = { text: Buffer.from(j.content, 'base64').toString('utf8'), sha: 'sha' + (++n) }; send(200, { content: { sha: files[p].sha } });
  });
});
const strip = t => JSON.parse(t.replace(/^\s*\/\/.*$/gm, ''));
let proc = null;
async function start(vars, persist) {
  const bin = [path.join(root, 'node_modules/.bin/wrangler'), process.env.WRANGLER].find(p => p && existsSync(p)) || 'wrangler';
  const a = ['dev', '--var', 'CREATE_KEY:ck', '--var', 'ADMIN_KEY:test-admin-key', '--var', 'OWNER_KEY:test-owner-key', '--var', 'GITHUB_API:http://localhost:' + GP];
  for (const [k, v] of Object.entries(vars)) a.push('--var', k + ':' + v);
  proc = spawn(bin, [...a, '--port', String(WP), '--persist-to', persist], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let log2 = ''; proc.stdout.on('data', d => { log2 += d; }); proc.stderr.on('data', d => { log2 += d; });
  for (let i = 0; i < 120; i++) { await sleep(500); try { if ((await fetch(BASE + '/api/info')).ok) return; } catch (e) { /* not yet */ } }
  throw new Error('wrangler dev did not start:\n' + log2.slice(-2000));
}
async function stop() { if (proc) { proc.kill('SIGINT'); await sleep(800); proc.kill('SIGKILL'); proc = null; } }
const post = async (p, b) => { const r = await fetch(BASE + p, { method: 'POST', body: JSON.stringify(b) }); return { s: r.status, j: await r.json() }; };
const adm = b => post('/api/admin', { ...ADM, ...b });
const status = async () => (await fetch(BASE + '/api/status')).json();
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; console.log('ok   ' + m); };

await new Promise(r => mock.listen(GP, r));
try {
  // ===== 1. a brand-new server with no vars at all
  await start({}, mkdtempSync(path.join(tmpdir(), 'bh-set1-')));
  let s = await status();
  ok(s.name === 'My Blockhaven Server' && s.desc === '' && s.maxWorlds === 25 && s.creator === '' && s.admins.length === 0, 'fresh server uses the built-in defaults');
  let c = (await adm({ action: 'srvcfg' })).j;
  ok(c.maxPerPlayer === 5 && c.announce === true && c.creator === '' && c.admins.length === 0 && c.def.maxWorlds === 25, 'Owner Area shows the defaults (5 per player, announcements on, no creator, no admins)');
  ok((await post('/api/admin', { adminKey: 'test-admin-key', action: 'srvset', name: 'x' })).s === 403, 'Owner Area still needs the owner key');
  // ===== 2. validation
  for (const [b, code] of [[{ name: 'a' }, 'name'], [{ maxWorlds: 0 }, 'maxworlds'], [{ maxWorlds: 1001 }, 'maxworlds'], [{ maxWorlds: 1.5 }, 'maxworlds'], [{ maxPerPlayer: 0 }, 'maxper'], [{ maxPerPlayer: 101 }, 'maxper'], [{ admins: 'a,b,c,d,e,f,g,h,i' }, 'admins']]) {
    const r = await adm({ action: 'srvset', ...b }); ok(r.s === 400 && r.j.error === code, 'rejects ' + JSON.stringify(b));
  }
  // a world, so the lower bound of most worlds is 1 world
  const mk = await post('/api/rooms', { createKey: 'ck', key: randomBytes(32).toString('hex'), name: 'World One', ownerName: 'Sam', public: false });
  ok(mk.s === 200, 'made a world');
  const mk2 = await post('/api/rooms', { createKey: 'ck', key: randomBytes(32).toString('hex'), name: 'World Two', ownerName: 'Pat', public: false });
  ok(mk2.s === 200 && (await status()).worlds === 2, 'made a second world');
  ok((await adm({ action: 'srvset', maxWorlds: 1 })).s === 400, 'most worlds below the 2 worlds that exist is refused');
  ok((await adm({ action: 'srvset', maxWorlds: 2 })).s === 200, 'most worlds can equal the number of worlds');
  // ===== 3. save everything, status and landing page follow
  let r = await adm({ action: 'srvset', name: 'Sam Hangout', desc: 'Friends only', creator: 'Sam', admins: 'Sam, Alex', announce: false, maxWorlds: 40, maxPerPlayer: 3 });
  ok(r.s === 200 && r.j.creator === 'Sam' && r.j.admins.join() === 'Sam,Alex' && r.j.maxWorlds === 40 && r.j.announce === false, 'saved name, description, creator, admins, announcements and limits');
  s = await status(); ok(s.name === 'Sam Hangout' && s.creator === 'Sam' && s.admins.join() === 'Sam,Alex' && s.maxWorlds === 40, '/api/status shows creator and admins');
  ok((await adm({ action: 'srvset', enabled: false })).j.on === false && (await adm({ action: 'srvset', enabled: true })).j.on === true, 'mega switch works');
  const html = await (await fetch(BASE + '/')).text(); ok(html.includes('Sam Hangout'), 'landing page shows the saved name');
  // ===== 4. GitHub sync with the mock
  r = await adm({ action: 'ghsave', repo: 'me/srv', branch: 'main', path: 'server/wrangler.jsonc', token: 'tok' }); ok(r.s === 400, 'wrangler.jsonc is refused as the settings file');
  r = await adm({ action: 'ghsave', repo: 'me/srv', branch: 'main', token: 'tok' }); ok(r.s === 200 && r.j.gh.path === FILE && files[FILE], 'connecting makes server/bss-settings.jsonc');
  ok(files[FILE].text.startsWith('// BLOCKHAVEN:') && !files['server/wrangler.jsonc'], 'the new file has the license header and wrangler.jsonc is not touched');
  let f = strip(files[FILE].text); ok(f.name === 'Sam Hangout' && f.creator === 'Sam' && f.admins.join() === 'Sam,Alex' && f.maxWorlds === 40 && f.maxPerPlayer === 3 && f.announce === false && f.enabled === undefined, 'file holds the settings but not the mega switch');
  r = await adm({ action: 'srvset', desc: 'Open now' }); ok(r.j.sync && r.j.sync.ok && strip(files[FILE].text).desc === 'Open now', 'saving in the Owner Area commits the file');
  r = await adm({ action: 'ghpull' }); ok(r.j.msg.includes('No new changes') && !r.j.applied, 'Sync now with no repo change does nothing (same sha)');
  const edit = o => { const x = strip(files[FILE].text); files[FILE] = { text: files[FILE].text.split('\n').filter(l => l.startsWith('//')).join('\n') + '\n' + JSON.stringify({ ...x, ...o }, null, 2), sha: 'e' + (++n) }; };
  edit({ name: 'Renamed In Repo', admins: ['Pat'], maxPerPlayer: 9, creator: 'Pat' });
  r = await adm({ action: 'ghpull' }); s = await status(); ok(r.j.applied && s.name === 'Renamed In Repo' && s.admins.join() === 'Pat' && s.creator === 'Pat', 'a repo change is picked up by Sync now');
  c = (await adm({ action: 'srvcfg' })).j; ok(c.maxPerPlayer === 9 && c.maxWorlds === 40, 'only the changed values were applied');
  edit({ maxWorlds: 0, maxPerPlayer: 500, name: 'B' });
  r = await adm({ action: 'ghpull' }); c = (await adm({ action: 'srvcfg' })).j; ok(!r.j.applied && c.maxWorlds === 40 && c.maxPerPlayer === 9 && c.name === 'Renamed In Repo' && /kept the old/.test(r.j.msg), 'invalid values in the repo are refused and the old ones kept');
  const before = log.length; await adm({ action: 'ghpull' }); ok(log.length > before, 'pull reads the repo');
  files[FILE] = { text: '// x\n{ broken', sha: 'e' + (++n) }; r = await adm({ action: 'ghpull' }); ok(r.s === 400, 'an unreadable file is reported');
  delete files[FILE]; r = await adm({ action: 'ghpull' }); ok(r.s === 200 && /not in the repo yet/.test(r.j.msg), 'a missing file is not an error');
  r = await adm({ action: 'srvset', desc: 'Back again' }); ok(r.j.sync.ok && files[FILE], 'the next save makes the file again');
  r = await adm({ action: 'srvset', reset: true }); c = r.j; ok(c.name === 'My Blockhaven Server' && c.maxWorlds === 25 && c.creator === '' && c.admins.length === 0 && c.on === true, 'Use defaults returns to the built-in values');
  await stop();
  // ===== 5. an older server that still has the old vars: used once as the starting values
  await start({ SERVER_NAME: 'Old Name', SERVER_DESC: 'Old desc', MAX_WORLDS: '7', MAX_PER_PLAYER: '2', ANNOUNCE: 'false', SERVER_CREATOR: 'Ola', SERVER_ADMINS: 'Ola, Kim' }, mkdtempSync(path.join(tmpdir(), 'bh-set2-')));
  s = await status(); ok(s.name === 'Old Name' && s.desc === 'Old desc' && s.maxWorlds === 7 && s.creator === 'Ola' && s.admins.join() === 'Ola,Kim', 'old vars become the starting values');
  c = (await adm({ action: 'srvcfg' })).j; ok(c.maxPerPlayer === 2 && c.announce === false, 'old limits and announcements carried over');
  await adm({ action: 'srvset', name: 'Saved Name' }); await adm({ action: 'srvset', reset: true }); s = await status();
  ok(s.name === 'My Blockhaven Server' && s.maxWorlds === 25, 'after the Owner Area has saved settings the old vars are ignored (also after Use defaults)');
  await stop();
  await start({ SERVER_NAME: 'Old Name', MAX_WORLDS: '7' }, mkdtempSync(path.join(tmpdir(), 'bh-set3-')));
  await adm({ action: 'srvset', name: 'Chosen' }); s = await status(); ok(s.name === 'Chosen' && s.maxWorlds === 7, 'a setting the owner saved wins, one not saved yet still comes from the old var once');
  console.log('\n' + pass + ' checks passed'); await stop(); mock.close(); process.exit(0);
} catch (e) { console.error('FAILED:', e && e.stack || e); await stop(); mock.close(); process.exit(1); }
