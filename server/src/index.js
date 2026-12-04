// Blockhaven cloud server - the front door. Deployed to Cloudflare Workers; every world is a Durable Object (room.js).
//   GET  /               a page with this server's address
//   GET  /api/info       what this server is
//   GET  /api/rooms      the public worlds
//   POST /api/rooms      make a world
//   GET  /api/room/:id   one world
//   GET  /ws/:id         the live connection (WebSocket)
import { Room } from './room.js';
import { Registry } from './registry.js';
import { CV } from './version.js';
import { PROTO, ROOM_RE, KEY_RE, json, fail, cors, randomId, sha256hex, cleanText } from './util.js';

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

const page = (host, name) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name.replace(/[<>&]/g, '')} - Blockhaven server</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#e2e8f0;font:16px/1.5 system-ui,sans-serif}main{max-width:520px;padding:28px;text-align:center}h1{margin:0 0 6px;font-size:26px;color:#fde047}code{display:block;margin:18px 0 10px;padding:14px;border-radius:12px;background:#1e293b;color:#7dd3fc;font-size:18px;word-break:break-all}button{padding:11px 22px;border:0;border-radius:10px;background:#22c55e;color:#04210d;font:700 16px system-ui;cursor:pointer}p{color:#94a3b8}</style>
<main><h1>Your Blockhaven server is running</h1><p>Copy this address into Blockhaven (Multiplayer, Online, Add server):</p><code id="a">${host}</code><button onclick="navigator.clipboard.writeText(document.getElementById('a').textContent);this.textContent='Copied'">Copy address</button><p>Game version ${CV}. Nothing else to set up - worlds are made from inside the game.</p></main></html>`;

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
      if (path === '/') return new Response(page(host, cleanText(env.SERVER_NAME, 40, 'Blockhaven')), { headers: { 'content-type': 'text/html; charset=utf-8', ...cors() } });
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

async function createRoom(request, env, ctx, host) {
  let b; try { b = await request.json(); } catch (e) { return fail('bad', 'That request was not understood'); }
  if (!b || typeof b !== 'object') return fail('bad', 'That request was not understood');
  if (env.CREATE_KEY && b.createKey !== env.CREATE_KEY) return fail('needkey', 'This server needs a creation key to make a world. Ask the person who runs it.', 403);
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
