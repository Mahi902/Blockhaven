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
// World API keys: each key belongs to ONE world and carries read and/or write rights per area. Docs: docs/API.md
import { json, fail, cleanText, sha256hex, randomId } from './util.js';
import { exportFiles, replaceFiles } from './apifile.js';
import { PLUGIN_MAX, PLUGIN_BYTES, cleanKind, importWorld, SCRIPT_KINDS } from './scripts.js';

export const AREAS = {
  info: 'Name, description, size, player limit, spawn, welcome messages',
  access: 'Invite code, lock, allow list, banned usernames',
  players: 'Members, roles, kicks, bans, mutes, teleports',
  chat: 'Chat history, messages, banned words and emotes',
  logs: 'Moderation log and activity (read only)',
  build: 'Furniture, walls, floors, rooms, limits, bans on pieces',
  environment: 'Day or night, weather, footstep sounds',
  customize: 'Custom furniture and textures',
  music: 'Background music',
  images: 'World icon and screenshots',
  plugins: 'Scripts and plugins',
  scriptlog: 'Script call history',
  danger: 'Wipe, reset, import, resize, transfer ownership',
  file: 'The full world file: download or replace everything, including player key hashes, contact messages and the owner',
};
const READ_ONLY = ['logs'], WRITE_ONLY = ['danger'];
// action -> [area, parameters]
export const ACTIONS = {
  settings: ['info', 'name?, desc?, public?, max?, defaultRole? (builder|visitor)'], welcomemsg: ['info', 'nwelcome?, welcome?'], spawn: ['info', 'x, y'], spawnauto: ['info', ''], spawnclear: ['info', ''],
  lock: ['access', 'on'], wl: ['access', 'on'], invite: ['access', '(makes a new invite code)'], wladd: ['access', 'k'], wlrem: ['access', 'k'], bannames: ['access', 'list (text, comma separated)'],
  kick: ['players', 'k, why?'], ban: ['players', 'k, why?'], unban: ['players', 'k'], unbanall: ['players', ''], kickall: ['players', 'why?'], mute: ['players', 'k, on'], pfreeze: ['players', 'k, on'], pbound: ['players', 'k, x1, y1, x2, y2 (or clear: true)'], tell: ['players', 'k, text'], rename: ['players', 'k, name'], forget: ['players', 'k'], role: ['players', 'k, role (visitor|builder|mod|admin)'], tp: ['players', 'k, x, y (or to: "spawn")'],
  say: ['chat', 'text'], clearchat: ['chat', ''], addword: ['chat', 'word'], delword: ['chat', 'word'], banemote: ['chat', 'id'], allowemote: ['chat', 'id'],
  build: ['build', 'items?, walls?, rooms?, floors? (see docs/API.md)'], freeze: ['build', 'on'], limits: ['build', 'items?, edges?, rooms?'], delitem: ['build', 'id, kind? ("e" for a wall, door or window)'], deltype: ['build', 'type'], bantype: ['build', 'type, remove?'], unbantype: ['build', 'type'], banfloor: ['build', 'type, remove?'], allowfloor: ['build', 'type'], save: ['build', ''],
  night: ['environment', 'on'], weather: ['environment', 'v'], envlock: ['environment', 'on'], floorsound: ['environment', 'type, sound'],
  cfsave: ['customize', 'type?, def, items, active?'], cfdel: ['customize', 'type'], texmode: ['customize', 'type, on'], texset: ['customize', 'type, items [{color, svg}]'], texdel: ['customize', 'type, color'], texclear: ['customize', 'type'],
  music: ['music', 'data (base64 mp3), name?'], musicdel: ['music', ''], musicvol: ['music', 'v (0.1 to 0.4)'],
  icon_set: ['images', 'img (data: URL, webp or png)'], icon_delete: ['images', ''], shot_add: ['images', 'img (data: URL)'], shot_delete: ['images', 'u'],
  plugin_add: ['plugins', 'name, code, version?, desc?, kind? (script|call|active|plugin), opts? {manual, auto, every, cooldown}'], plugin_edit: ['plugins', 'id, and any of name, code, version, desc, kind, opts, on'], scriptlog_clear: ['scriptlog', ''], plugin_toggle: ['plugins', 'id, on'], plugin_delete: ['plugins', 'id'],
  wipe: ['danger', ''], reset: ['danger', 'confirm: true'], import: ['danger', 'world, confirm: true'], resize: ['danger', 'w, h'], transfer: ['danger', 'k'],
};
export const MAX_KEYS = 50, KEY_PREFIX = 'bhk_';
const SHOT_MAX = 10, SHOT_BYTES = 450000, ICON_BYTES = 90000;
const ICON_RE = /^data:image\/(webp|png);base64,[A-Za-z0-9+\/=]+$/, SHOT_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/;

/** Only known areas and sensible modes survive: { area: 'r' | 'w' | 'rw' }. */
export function cleanPerms(p) {
  const out = {};
  for (const a of Object.keys(AREAS)) {
    const v = p && typeof p[a] === 'string' ? p[a] : '';
    const m = (v.includes('r') && !WRITE_ONLY.includes(a) ? 'r' : '') + (v.includes('w') && !READ_ONLY.includes(a) ? 'w' : '');
    if (m) out[a] = m;
  }
  return out;
}
export const newApiKey = () => KEY_PREFIX + [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

/** The admin panel's side: list, create and revoke. The caller has already checked the server owner key. */
export async function keyAdmin(b, R, note) {
  const room = String(b.id || '').toUpperCase(), world = await R.get(room);
  if (!world) return fail('gone', 'That world does not exist', 404);
  const done = async (extra = {}) => json({ ok: true, keys: await R.apiKeyList(room), areas: AREAS, readOnly: READ_ONLY, writeOnly: WRITE_ONLY, max: MAX_KEYS, ...extra });
  if (b.action === 'akeys') return done();
  if (b.action === 'akdel') {
    const k = await R.apiKeyDel(room, String(b.kid || '')); if (!k) return fail('gone', 'That API key is already gone', 404);
    await note('key', 'API key revoked: ' + k.name, room, world.name); return done({ msg: k.name + ' was revoked' });
  }
  const name = cleanText(b.name, 40); if (name.length < 2) return fail('name', 'Give the key a name (at least 2 letters)');
  const perms = cleanPerms(b.perms); if (!Object.keys(perms).length) return fail('perms', 'Tick at least one Read or Write box');
  const now = Date.now(), expires = b.expires === null ? null : Number(b.expires);
  if (expires !== null && !(Number.isFinite(expires) && expires > now && expires < now + 3660 * 86400000)) return fail('expires', 'Pick an expiry in the future (10 years at most), or never');
  const rpm = Number(b.rpm); if (!Number.isInteger(rpm) || rpm < 1 || rpm > 600) return fail('rpm', 'Requests per minute must be from 1 to 600');
  const key = newApiKey();
  if (!(await R.apiKeyAdd({ kid: randomId(), h: await sha256hex(key), room, name, perms, expires, rpm, hint: key.slice(-4) }, MAX_KEYS))) return fail('full', 'This world already has ' + MAX_KEYS + ' API keys. Revoke one first.');
  await note('key', 'API key created: ' + name, room, world.name);
  return done({ key });
}

const answer = (o, status, extra) => json(o, status, extra);
const can = (k, area, mode) => (k.perms[area] || '').includes(mode);
function guide(host) {
  return { api: 'Blockhaven world API', version: 1, base: 'https://' + host + '/api/v1', auth: 'Header "Authorization: Bearer bhk_..." (or "X-API-Key"). A key works for one world only.',
    endpoints: { 'GET /api/v1': 'this guide (no key needed)', 'GET /api/v1/me': 'what your key may do', 'GET /api/v1/world': 'every area your key may read', 'GET /api/v1/world/{area}': 'one area', 'POST /api/v1/world': 'change something: JSON {"action": "...", ...parameters}', 'GET /api/v1/world/file': 'the full world as files (needs file read)', 'POST /api/v1/world/file': 'replace files: {"confirm": true, "files": {name: content}} (needs file write)' },
    areas: AREAS, actions: Object.fromEntries(Object.entries(ACTIONS).map(([a, [area, params]]) => [a, { needs: area + ' write', params }])), docs: 'https://github.com/Mahi902/Blockhaven/blob/main/docs/API.md' };
}

async function readArea(area, id, R, stub, withCode) {
  if (area === 'plugins') {
    const list = await R.pluginList(id);
    if (withCode) for (const p of list) p.code = await R.pluginCode(id, p.id);
    return list;
  }
  if (area === 'scriptlog') return stub.scriptHistory();
  if (area === 'images') {
    const shots = []; let l = []; try { l = JSON.parse((await R.getKv('shots:' + id)) || '[]'); } catch (e) { l = []; }
    for (const u of l) shots.push({ u, url: '/api/shot?s=' + id + '&u=' + u });
    return { icon: (await R.getKv('icon:' + id)) || null, screenshots: shots };
  }
  return stub.apiRead(area);
}

async function write(a, body, id, R, stub, by, scriptsOk) {
  const ok = msg => ({ ok: true, msg }), no = msg => ({ ok: false, msg });
  if (a === 'icon_set') { const img = String(body.img || ''); if (!ICON_RE.test(img) || img.length > ICON_BYTES) return no('Send a webp or png data: URL under 90 KB'); await R.setKv('icon:' + id, img); await R.setKv('iconv:' + id, Date.now()); return ok('World icon set'); }
  if (a === 'icon_delete') { await R.setKv('icon:' + id, ''); await R.setKv('iconv:' + id, ''); return ok('World icon removed'); }
  if (a === 'shot_add' || a === 'shot_delete') {
    let l = []; try { l = JSON.parse((await R.getKv('shots:' + id)) || '[]'); } catch (e) { l = []; }
    if (a === 'shot_add') {
      const img = String(body.img || ''); if (!SHOT_RE.test(img) || img.length > SHOT_BYTES) return no('Send an image data: URL under 450 KB');
      if (l.length >= SHOT_MAX) return no('Up to ' + SHOT_MAX + ' screenshots are allowed');
      const u = crypto.randomUUID().replace(/-/g, '').slice(0, 12); await R.setKv('shot:' + id + ':' + u, img); l.push(u); await R.setKv('shots:' + id, JSON.stringify(l)); return { ok: true, msg: 'Screenshot added', u };
    }
    const u = String(body.u || ''); if (!l.includes(u)) return no('No such screenshot');
    await R.setKv('shots:' + id, JSON.stringify(l.filter(v => v !== u))); await R.setKv('shot:' + id + ':' + u, ''); return ok('Screenshot deleted');
  }
  if (a === 'plugin_add' || a === 'plugin_edit') {
    let old = null;
    if (a === 'plugin_edit') { old = (await R.pluginList(id)).find(x => x.id === body.id); if (!old) return no('No such plugin'); old.code = await R.pluginCode(id, old.id); }
    const has = k => body[k] !== undefined, pick = k => (has(k) || !old ? body[k] : old[k]);
    const name = cleanText(pick('name'), 40), code = typeof pick('code') === 'string' ? pick('code') : '';
    if (name.length < 2 || !code.trim() || new TextEncoder().encode(code).length > PLUGIN_BYTES) return no('A plugin needs a name and code (200 KB at most)');
    const kind = old && !has('kind') ? old.kind : cleanKind(body.kind);
    if (has('kind') && !SCRIPT_KINDS.includes(body.kind)) return no('kind must be ' + SCRIPT_KINDS.join(', '));
    const opts = has('opts') ? { ...(old ? old.opts : {}), ...(body.opts || {}) } : old ? old.opts : null;
    const p = { name, code, kind, opts, version: cleanText(pick('version'), 20, '1.0'), desc: cleanText(pick('desc'), 140) };
    if (old) {
      if ((await R.pluginList(id)).some(x => x.name === name && x.id !== old.id)) return no('Another plugin already has that name');
      const on = has('on') ? body.on === true : old.on, before = await R.pluginStamp(id);
      await R.pluginEdit(id, { ...p, id: old.id, on });
      if ((await R.pluginStamp(id)) !== before) await stub.scriptsChanged();   // players are only sent out when what runs changed
      return { ok: true, msg: name + ' saved', id: old.id };
    }
    const r = await R.pluginPut(id, { ...p, id: randomId() }, PLUGIN_MAX);
    if (!r.ok) return no('This world already has ' + PLUGIN_MAX + ' plugins');
    await stub.scriptsChanged();
    return { ok: true, msg: name + ' saved', id: (await R.pluginList(id)).find(x => x.name === name).id };
  }
  if (a === 'scriptlog_clear') { await stub.clearScriptHistory(); return ok('Script call history cleared'); }
  if (a === 'plugin_toggle' || a === 'plugin_delete') {
    const p = (await R.pluginList(id)).find(x => x.id === body.id); if (!p) return no('No such plugin');
    if (a === 'plugin_toggle') await R.pluginOn(id, p.id, body.on === true); else await R.pluginDel(id, p.id);
    await stub.scriptsChanged();
    return ok(p.name + (a === 'plugin_delete' ? ' deleted' : body.on === true ? ' is on' : ' is off'));
  }
  if (a === 'build') return stub.apiBuild(body, by);
  const p = { ...body, a, _by: by }; delete p.action; delete p.ownerOk;
  if (ACTIONS[a][0] === 'danger') p.ownerOk = true;   // the owner granted this key the danger area
  if (a === 'import' && typeof p.world === 'string') return importWorld(p, id, R, stub, scriptsOk);
  return stub.adminAct(p);
}

/** /api/v1... Every request made with a known key goes into that world's API log, refused and failed ones too. */
export async function publicApi(request, env, url, path, R, serverOn, note, zipStep) {
  const seen = {};
  let status = 500;
  try {
    const res = await handle(request, env, url, path, R, serverOn, note, zipStep, seen);
    status = res.status; return res;
  } finally {
    if (seen.room) try { await R.apiLogAdd({ room: seen.room, name: seen.name, method: request.method.slice(0, 8), path: path.slice(0, 60), action: seen.action || '', status }); } catch (e) { /* logging must never break a request */ }
  }
}

async function handle(request, env, url, path, R, serverOn, note, zipStep, seen) {
  if (path === '/api/v1' && request.method === 'GET') return answer(guide(url.host));
  const auth = request.headers.get('Authorization') || '', key = (/^Bearer\s+(\S+)$/i.exec(auth) || [])[1] || request.headers.get('X-API-Key') || '';
  const k = key.startsWith(KEY_PREFIX) && key.length < 100 ? await R.apiKeyUse(await sha256hex(key)) : null;
  if (!k) return fail('unauthorized', 'Missing, wrong, revoked or expired API key', 401);
  seen.room = k.room; seen.name = k.name;
  if (k.limited) return answer({ error: 'rate', msg: 'Too many requests for this key. Wait a minute.' }, 429, { 'retry-after': '60' });
  if (!serverOn) return fail('off', 'This server is switched off', 503);
  const id = k.room, world = await R.get(id); if (!world) return fail('gone', 'That world no longer exists', 404);
  const stub = env.ROOM.get(env.ROOM.idFromName(id));
  if (path === '/api/v1/me' && request.method === 'GET') return answer({ name: k.name, world: { id, name: world.name }, permissions: k.perms, expires: k.expires, requestsPerMinute: k.rpm });
  const m = /^\/api\/v1\/world(?:\/([a-z]+))?$/.exec(path);
  if (!m) return fail('gone', 'No such endpoint. GET /api/v1 lists them.', 404);
  if (m[1] === 'file') {   // the whole world at once
    const mode = request.method === 'GET' ? 'r' : request.method === 'POST' ? 'w' : '';
    if (!mode) return fail('method', 'Use GET to download or POST to replace', 405);
    if (!can(k, 'file', mode)) return fail('forbidden', 'This key cannot ' + (mode === 'r' ? 'read' : 'write') + ' file', 403);
    const zip = b => zipStep(b);
    let body; if (mode === 'w') { try { body = await request.json(); } catch (e) { return fail('bad', 'Send a JSON body'); } if (!body || body.confirm !== true || !body.files || typeof body.files !== 'object' || Array.isArray(body.files)) return fail('bad', 'Send {"confirm": true, "files": {...}}'); }
    try {
      if (mode === 'r') { const files = await exportFiles(zip, id); await note('key', 'API key ' + k.name + ' downloaded the full world file', id, world.name); return answer({ blockhaven: 'world-files', format: 1, world: id, files }); }
      const res = await replaceFiles(zip, id, body.files);
      if (res.ok) await note('danger', 'API key ' + k.name + ' replaced world files', id, world.name);
      return answer(res, res.ok ? 200 : 400);
    } catch (e) { return fail('file', String(e && e.message || 'That did not work').slice(0, 200)); }
  }
  if (request.method === 'GET') {
    if (m[1]) {
      if (!Object.prototype.hasOwnProperty.call(AREAS, m[1]) || WRITE_ONLY.includes(m[1])) return fail('gone', 'No such area', 404);
      if (!can(k, m[1], 'r')) return fail('forbidden', 'This key cannot read ' + m[1], 403);
      return answer({ world: id, [m[1]]: await readArea(m[1], id, R, stub, true) });
    }
    const out = { world: id };
    for (const area of Object.keys(AREAS)) if (area !== 'file' && can(k, area, 'r')) out[area] = await readArea(area, id, R, stub);
    return answer(out);
  }
  if (request.method !== 'POST' || m[1]) return fail('method', 'Use GET to read, or POST /api/v1/world to change', 405);
  let body; try { body = await request.json(); } catch (e) { return fail('bad', 'Send a JSON body'); }
  const a = body && typeof body.action === 'string' ? body.action : '';
  seen.action = a.slice(0, 30);
  if (!Object.prototype.hasOwnProperty.call(ACTIONS, a)) return fail('action', 'Unknown action. GET /api/v1 lists them.');
  if (!can(k, ACTIONS[a][0], 'w')) return fail('forbidden', 'This key cannot write ' + ACTIONS[a][0], 403);
  const res = await write(a, body, id, R, stub, 'API: ' + k.name, can(k, 'plugins', 'w'));
  if (res.ok) await note('key', 'API key ' + k.name + ' did: ' + a, id, world.name);
  return answer(res, res.ok ? 200 : 400);
}
