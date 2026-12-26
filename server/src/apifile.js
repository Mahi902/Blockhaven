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
// The whole world as files, for API keys with the "file" right. The names match the admin panel's world zip. Docs: docs/API.md
// `zip` is the server's own export/import step (worldZip in index.js), so both ways of moving a world follow the same checks.
const LISTS = { 'members.json': 'members', 'bans.json': 'bans' };
const HEAD = { 'settings.json': 'meta', 'log.json': 'log', 'chat.json': 'chat', 'activity.json': 'act', 'wind.json': 'wind' };
const MUSIC_STEP = 786432, EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const KNOWN = /^(settings|log|chat|activity|wind|world|members|bans|messages|plugins)\.json$|^textures\/[^/]+\/[^/]+\.svg$|^music\.mp3$|^favicon\.(png|webp)$|^screenshots\/\d{2}\.(png|jpg|webp)$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const toBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const to64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

async function step(zip, b) {
  const r = await zip(b), j = await r.json();
  if (!r.ok || j.error) throw new Error(j.msg || 'That step failed');
  return j;
}

export async function exportFiles(zip, id) {
  const call = (part, after) => step(zip, { action: 'wzx', id, part, after });
  const all = async part => { let rows = [], after = 0; do { const j = await call(part, after); rows = rows.concat(j.rows); after = j.next; } while (after !== null); return rows; };
  const files = {}, head = await call('head');
  for (const [name, k] of Object.entries(HEAD)) files[name] = head[k];
  const world = { w: head.meta.w, h: head.meta.h, next: head.meta.nextId, items: [], edges: [], rooms: [], floors: {} }, seen = new Map();
  for (const r of await all('ent')) seen.set(r.k + r.id, r);
  for (const r of seen.values()) world[r.k === 'i' ? 'items' : r.k === 'e' ? 'edges' : 'rooms'].push(JSON.parse(r.v));
  for (const r of await all('flr')) world.floors[r.c] = r.v;
  files['world.json'] = world;
  for (const [name, part] of Object.entries(LISTS)) files[name] = await all(part);
  for (const r of await all('tex')) files['textures/' + r.t + '/' + r.c + '.svg'] = r.s;
  const music = (await all('music')).map(toBytes);
  if (music.length) { const u = new Uint8Array(music.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of music) { u.set(c, o); o += c.length; } files['music.mp3'] = to64(u); }
  const x = await call('extras'), pic = (base, url) => { const m = /^data:([^;]+);base64,/.exec(url || ''); if (m && EXT[m[1]]) files[base + '.' + EXT[m[1]]] = url; };
  pic('favicon', x.icon); x.shots.forEach((s, i) => pic('screenshots/' + String(i + 1).padStart(2, '0'), s));
  files['messages.json'] = x.contacts; files['plugins.json'] = x.plugins;
  return files;
}

/** Replaces the files that were sent (null deletes a picture, texture or the music); every other file stays as it is now. */
export async function replaceFiles(zip, id, changes) {
  const no = msg => ({ ok: false, msg }), names = Object.keys(changes);
  if (!names.length) return no('Send at least one file in "files"');
  for (const n of names) {
    const v = changes[n];
    if (!KNOWN.test(n)) return no('Unknown file: ' + n.slice(0, 80));
    if (/\.json$/.test(n)) {
      const wantObj = n === 'settings.json' || n === 'world.json';
      if (n === 'wind.json' ? !(v === null || typeof v === 'object') : wantObj ? !isObj(v) : !Array.isArray(v)) return no(n + ' must be ' + (wantObj ? 'a JSON object' : 'a JSON list'));
      if ((n === 'members.json' || n === 'bans.json') && !v.every(isObj)) return no(n + ' must be a list of objects');
    } else if (v !== null && typeof v !== 'string') return no(n + ' must be text, or null to delete it');
  }
  if (changes['world.json']) {
    const w = changes['world.json'];
    if (!['items', 'edges', 'rooms'].every(k => Array.isArray(w[k]) && w[k].every(isObj)) || !isObj(w.floors)) return no('world.json needs items, edges and rooms (lists) and floors (object)');
  }
  if (typeof changes['music.mp3'] === 'string') { try { atob(changes['music.mp3']); } catch (e) { return no('music.mp3 must be base64'); } }
  const files = { ...(await exportFiles(zip, id)), ...changes };
  // a new favicon replaces the old one even when its type differs
  if (typeof changes['favicon.png'] === 'string') delete files['favicon.webp'];
  if (typeof changes['favicon.webp'] === 'string') delete files['favicon.png'];
  const head = {}; for (const [name, k] of Object.entries(HEAD)) head[k] = files[name];
  const world = files['world.json'];
  await step(zip, { action: 'wzi', step: 'begin', id });
  const send = async (part, rows) => {
    let batch = [], size = 0;
    for (let i = 0; i < rows.length; i++) {
      batch.push(rows[i]); size += JSON.stringify(rows[i]).length;
      if (size > 400000 || batch.length >= 2000 || i === rows.length - 1) { await step(zip, { action: 'wzi', step: 'part', id, part, rows: batch }); batch = []; size = 0; }
    }
  };
  await send('ent', [['i', world.items], ['e', world.edges], ['r', world.rooms]].flatMap(([k, l]) => l.map(o => ({ k, v: JSON.stringify(o) }))));
  await send('flr', Object.entries(world.floors).map(([c, v]) => ({ c, v })));
  for (const [name, part] of Object.entries(LISTS)) await send(part, files[name]);
  await send('tex', Object.keys(files).filter(n => n.startsWith('textures/') && files[n] !== null).map(n => { const [, t, c] = n.split('/'); return { t, c: c.slice(0, -4), s: files[n] }; }));
  if (files['music.mp3']) { const u = toBytes(files['music.mp3']); for (let o = 0; o < u.length; o += MUSIC_STEP) await send('music', [to64(u.subarray(o, o + MUSIC_STEP))]); }
  const res = await step(zip, { action: 'wzi', step: 'commit', id, head });
  const pics = prefix => Object.keys(files).filter(n => n.startsWith(prefix) && files[n]).sort().map(n => files[n]);
  await step(zip, { action: 'wzi', step: 'extras', id, extras: { icon: pics('favicon.')[0] || '', shots: pics('screenshots/'), contacts: files['messages.json'], plugins: files['plugins.json'] } });
  return { ok: true, msg: 'World replaced: ' + names.length + ' file' + (names.length === 1 ? '' : 's') + ' changed', dropped: res.dropped || 0 };
}
