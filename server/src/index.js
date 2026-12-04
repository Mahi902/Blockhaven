// Blockhaven cloud server - the front door. Deployed to Cloudflare Workers; every world is a Durable Object (room.js).
//   GET  /               the server's status page (name, players, graphs, how to join)
//   GET  /api/status     the numbers behind that page
//   GET  /api/ping       a tiny reply, so the page can time the connection
//   GET  /api/info       what this server is
//   GET  /api/rooms      the public worlds
//   POST /api/rooms      make a world
//   GET  /api/room/:id   one world
//   GET  /ws/:id         the live connection (WebSocket)
import { Room } from './room.js';
import { Registry } from './registry.js';
import { CV } from './version.js';
import STATUS_HTML from './status.html';
import { PROTO, ROOM_RE, KEY_RE, json, fail, cors, randomId, sha256hex, cleanText, deriveKey, newMasterKey } from './util.js';

export { Room, Registry };
const TOPIC = 'https://ntfy.sh/blockhaven-servers-v1';
const reg = env => env.REGISTRY.get(env.REGISTRY.idFromName('main'));
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };

async function announce(env, host, force) {
  if (String(env.ANNOUNCE) === 'false' || !host || /^(localhost|127\.)/.test(host)) return false;
  const r = reg(env), a = await r.announceInfo();
  if (!a.public) return false;
  if (!force && Date.now() - a.last < 90 * 60 * 1000) return false;
  try {
    const res = await fetch(TOPIC, { method: 'POST', body: JSON.stringify({ k: 'bhs', h: host, n: cleanText(env.SERVER_NAME, 40, host) }) });
    if (res.ok) { await r.markAnnounced(); return true; }
  } catch (e) { /* the browser still works with saved servers */ }
  return false;
}

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = (host, name, desc) => STATUS_HTML.replaceAll('{{HOST}}', esc(host)).replaceAll('{{NAME}}', esc(name)).replaceAll('{{DESC}}', esc(desc)).replaceAll('{{CV}}', esc(CV));

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname.replace(/\/+$/, '') || '/', host = url.host;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    try {
      if (path === '/ws' || path.startsWith('/ws/')) {
        const id = (path.split('/')[2] || '').toUpperCase();
        if (request.headers.get('Upgrade') !== 'websocket') return fail('ws', 'Expected a WebSocket connection', 426);
        if (!ROOM_RE.test(id) || !(await reg(env).get(id))) {            // a pretend world: answer inside the socket so the game can show why
          const pair = new WebSocketPair(), [c, s] = Object.values(pair); s.accept();
          s.send(JSON.stringify({ t: 'err', code: 'gone', msg: 'That world does not exist on this server' })); s.close(4010, 'gone');
          return new Response(null, { status: 101, webSocket: c });
        }
        return env.ROOM.get(env.ROOM.idFromName(id)).fetch(request);
      }
      if (path === '/') return new Response(page(host, cleanText(env.SERVER_NAME, 40, 'Blockhaven'), cleanText(env.SERVER_DESC, 140, '')), { headers: { 'content-type': 'text/html; charset=utf-8', ...cors() } });
      if (path === '/api/mine' && request.method === 'POST') {   // the worlds this player made here, private ones too (their key proves it)
        let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
        if (!b || typeof b.key !== 'string' || !KEY_RE.test(b.key)) return fail('key', 'Your player key is not valid');
        return json({ rooms: await reg(env).mine(await sha256hex(b.key)) });
      }
      if (path === '/api/admin' && request.method === 'POST') return await adminApi(request, env, host);
      if (path === '/api/ping') return json({ t: Date.now() });
      if (path === '/api/status') {
        ctx.waitUntil(reg(env).seenHost(host));
        const t0 = Date.now(), o = await reg(env).overview(url.searchParams.get('range') === '7d' ? 168 : 24), db = Date.now() - t0;
        const creator = cleanText(env.SERVER_CREATOR, 40, o.creator || ''), admins = String(env.SERVER_ADMINS || '').split(',').map(x => cleanText(x, 40)).filter(Boolean).slice(0, 8);
        return json({ name: cleanText(env.SERVER_NAME, 40, 'Blockhaven server'), desc: cleanText(env.SERVER_DESC, 140, ''), cv: CV, creator, admins: admins.length ? admins : (creator ? [creator] : []),
          now: o.now, since: o.since, step: o.step, start: o.start, worlds: o.worlds, public: o.public, players: o.players, maxWorlds: num(env.MAX_WORLDS, 25), peak: o.peak, ev: o.ev, db,
          rooms: o.rooms.map(r => ({ name: r.name, desc: r.desc, owner: r.owner, players: r.players, max: r.max, locked: r.locked })) });
      }
      if (path === '/api/info') {
        ctx.waitUntil(reg(env).seenHost(host));
        const st = await reg(env).stats();
        return json({ blockhaven: 1, proto: PROTO, cv: CV, name: cleanText(env.SERVER_NAME, 40, 'Blockhaven server'), worlds: st.worlds, players: st.players, maxWorlds: num(env.MAX_WORLDS, 25), needsKey: !!env.CREATE_KEY });
      }
      if (path === '/api/rooms' && request.method === 'GET') { ctx.waitUntil(reg(env).seenHost(host)); return json({ rooms: await reg(env).list() }); }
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
  },
};

// Server operator tools (the status page's admin box). Only works if ADMIN_KEY is set as a secret on the Worker.
async function adminApi(request, env, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!env.ADMIN_KEY) return fail('noadmin', 'Admin is off. Add a secret named ADMIN_KEY to this Worker to turn it on.', 403);
  if (!b || typeof b.adminKey !== 'string' || (await sha256hex(b.adminKey)) !== (await sha256hex(String(env.ADMIN_KEY)))) return fail('denied', 'Wrong admin key', 403);
  const R = reg(env);
  if (b.action === 'delete') {
    const id = String(b.id || '').toUpperCase(); if (!ROOM_RE.test(id) || !(await R.get(id))) return fail('gone', 'That world does not exist', 404);
    try { await env.ROOM.get(env.ROOM.idFromName(id)).destroy(); } catch (e) { /* the index entry still goes */ }
    await R.remove(id); return json({ ok: true });
  }
  if (b.action === 'grant') {
    // Makes a brand new account key and gives it owner or admin in one world. The key is shown once and never stored here (only its hash is).
    // Needs the OWNER_KEY secret as well as the ADMIN_KEY, so a server admin alone can never take over a world.
    if (!env.OWNER_KEY) return fail('noowner', 'Account keys are off. Add a secret named OWNER_KEY to this Worker to turn them on.', 403);
    if (typeof b.ownerKey !== 'string' || (await sha256hex(b.ownerKey)) !== (await sha256hex(String(env.OWNER_KEY)))) return fail('denied', 'Wrong owner key', 403);
    const id = String(b.id || '').toUpperCase(), role = b.role === 'owner' ? 'owner' : 'admin';
    if (!ROOM_RE.test(id) || !(await R.get(id))) return fail('gone', 'That world does not exist', 404);
    const master = newMasterKey(), kh = await sha256hex(await deriveKey(master, host)), name = cleanText(b.name, 16, role === 'owner' ? 'Owner' : 'Admin');
    let res; try { res = await env.ROOM.get(env.ROOM.idFromName(id)).adminGrant({ kh, name, role }); } catch (e) { res = null; }
    if (!res || !res.ok) return fail('server', 'Could not give access to that world', 500);
    if (role === 'owner') await R.setOwner(id, kh, name);
    return json({ ok: true, accountKey: master, role, name, host, world: id });
  }
  const rooms = await R.all(), out = [];
  for (const r of rooms) { let invite = null; try { invite = await env.ROOM.get(env.ROOM.idFromName(r.id)).adminInvite(); } catch (e) { /* skip */ } out.push({ ...r, invite }); }
  return json({ rooms: out });
}

async function createRoom(request, env, ctx, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object') return fail('bad', 'That request was not understood');
  // Always gated: a world can only be made with the creation key. No CREATE_KEY set on the server means nobody can make one.
  if (!env.CREATE_KEY) return fail('closed', 'World creation is turned off on this server. The person who runs it needs to set a creation key (secret named CREATE_KEY).', 403);
  if (typeof b.createKey !== 'string' || (await sha256hex(b.createKey)) !== (await sha256hex(String(env.CREATE_KEY)))) return fail('needkey', 'This server needs a creation key to make a world. Ask the person who runs it.', 403);
  if (typeof b.key !== 'string' || !KEY_RE.test(b.key)) return fail('key', 'Your player key is not valid');
  const name = cleanText(b.name, 40), desc = cleanText(b.desc, 140);
  if (name.length < 2) return fail('name', 'Give the world a name (at least 2 letters)');
  const max = Math.min(50, Math.max(2, Number.isInteger(b.max) ? b.max : 10)), defaultRole = b.defaultRole === 'visitor' ? 'visitor' : 'builder';
  if (typeof b.world === 'string' && b.world.length > 3000000) return fail('big', 'That world is too big to upload');
  const okh = await sha256hex(b.key), ownerName = cleanText(b.ownerName, 16, 'Owner');
  let id = ''; for (let i = 0; i < 6; i++) { id = randomId(); if (!(await reg(env).get(id))) break; id = ''; }
  if (!id) return fail('server', 'Could not pick a world id. Try again.', 500);
  const r = await reg(env).reserve({ id, name, desc, pub: !!b.public, max, owner: ownerName, okh, defaultRole }, num(env.MAX_WORLDS, 25), num(env.MAX_PER_PLAYER, 5));
  if (!r.ok) return fail(r.error, r.msg, 409);
  let res;
  try { res = await env.ROOM.get(env.ROOM.idFromName(id)).create({ id, name, desc, public: !!b.public, max, defaultRole, ownerKh: okh, ownerName, world: typeof b.world === 'string' ? b.world : null }); }
  catch (e) { await reg(env).remove(id); throw e; }
  if (!res.ok) { await reg(env).remove(id); return fail('server', 'Could not make the world', 500); }
  if (b.public) ctx.waitUntil(announce(env, host, false));
  return json({ id, name, invite: res.invite, public: !!b.public, max, kept: res.kept, dropped: res.dropped, host });
}
