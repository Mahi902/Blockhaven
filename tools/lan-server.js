// Blockhaven LAN server. Run on one computer on your Wi-Fi:  node tools/lan-server.js [port]
// It serves the game AND lets "Open to LAN" worlds show up in everyone's world list. No dependencies.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const PORT = +process.argv[2] || 8080, ROOT = path.join(__dirname, '..');
const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', webmanifest: 'application/manifest+json', mp4: 'video/mp4', woff2: 'font/woff2', txt: 'text/plain' };
const hosts = new Map();   // hid -> { info, seen, reqs: [gid], offers: {gid: code}, answers: {gid: code} }
const sweep = () => { const n = Date.now(); for (const [k, v] of hosts) if (n - v.seen > 9000) hosts.delete(k); };
const json = (res, o, c = 200) => { res.writeHead(c, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const body = req => new Promise(r => { let s = ''; req.on('data', d => { s += d; if (s.length > 2e6) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch (e) { r({}); } }); });
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end(); }
  if (u.pathname.startsWith('/lan/')) {
    sweep(); const a = u.pathname.slice(5), q = u.searchParams;
    if (a === 'ping') return json(res, { ok: 1 });
    if (a === 'list') return json(res, [...hosts.entries()].map(([hid, h]) => ({ hid, ...h.info })));
    if (a === 'poll') { const h = hosts.get(q.get('hid')); if (!h) return json(res, { gone: 1 }); h.seen = Date.now(); const out = { reqs: h.reqs, answers: h.answers }; h.reqs = []; h.answers = {}; return json(res, out); }
    if (a === 'offer') { const h = hosts.get(q.get('hid')); const gid = q.get('gid'); const c = h && h.offers[gid]; if (c) delete h.offers[gid]; return json(res, { code: c || null, gone: !h }); }
    const b = await body(req), h = hosts.get(b.hid);
    if (a === 'announce') { const x = hosts.get(b.hid) || { reqs: [], offers: {}, answers: {} }; x.info = { world: String(b.world || '').slice(0, 24), host: String(b.host || '').slice(0, 16), players: b.players | 0, ver: String(b.ver || '') }; x.seen = Date.now(); hosts.set(b.hid, x); return json(res, { ok: 1 }); }
    if (a === 'close') { hosts.delete(b.hid); return json(res, { ok: 1 }); }
    if (!h) return json(res, { gone: 1 });
    if (a === 'request') { if (!h.reqs.includes(b.gid)) h.reqs.push(b.gid); return json(res, { ok: 1 }); }
    if (a === 'sendoffer') { h.offers[b.gid] = b.code; return json(res, { ok: 1 }); }
    if (a === 'answer') { h.answers[b.gid] = b.code; return json(res, { ok: 1 }); }
    return json(res, { error: 1 }, 404);
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'Content-Type': T[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(d); });
}).listen(PORT, '0.0.0.0', () => {
  console.log('Blockhaven LAN server running. Everyone on your Wi-Fi opens one of:');
  for (const L of Object.values(os.networkInterfaces())) for (const i of L) if (i.family === 'IPv4' && !i.internal) console.log('  http://' + i.address + ':' + PORT + '/play.html');
});
