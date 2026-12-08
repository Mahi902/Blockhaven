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
// GitHub sync for the server owner. The owner gives the server a fine-grained GitHub token (Contents: read and write, one repo) in the Owner Area. Then:
//   server -> repo   saving the settings in the Owner Area commits them to server/bss-settings.jsonc (made on the first save), so the repo keeps a copy
//   repo -> server   a change to the values in that file is picked up by the server (every 2 hours, or with "Sync now")
// wrangler.jsonc no longer holds any of these settings: the Owner Area is their only home. The mega switch (enabled) is never synced.
//   worlds           worlds are backed up as files to a PRIVATE repo (worlds hold private data, so a public repo is refused)
import { cleanText, cleanNames, sha256hex, MAX_ADMINS } from './util.js';

export const SETTINGS_PATH = 'server/bss-settings.jsonc';
export const SETTING_KEYS = ['name', 'desc', 'creator', 'admins', 'maxWorlds', 'maxPerPlayer', 'announce'];
export const REPO_RE = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/, BRANCH_RE = /^[A-Za-z0-9._/-]{1,100}$/, PATH_RE = /^[A-Za-z0-9_./-]{1,200}$/;
export class GhError extends Error { constructor(msg) { super(msg); this.msg = msg; } }

const enc = p => p.split('/').map(encodeURIComponent).join('/');
const b64 = s => { const u = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, '')), c => c.charCodeAt(0)));
const why = r => r.status === 401 ? 'GitHub did not accept the token. It is wrong, expired or was revoked.'
  : r.status === 403 || r.status === 404 ? 'GitHub says no. The token cannot see that repo, or it is missing the Contents permission (read and write).'
  : r.status === 409 || r.status === 422 ? 'The file changed on GitHub while saving. Try again.' : 'GitHub answered with an error (' + r.status + ')' + (r.j && r.j.message ? ': ' + cleanText(r.j.message, 120) : '') + '.';

async function gh(g, method, path, body) {
  let r;
  try { r = await fetch((g.api || 'https://api.github.com') + path, { method, headers: { authorization: 'Bearer ' + g.token, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'blockhaven-bss', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw new GhError('Could not reach GitHub from the server. Try again in a moment.'); }
  let j = null; try { j = await r.json(); } catch (e) { /* no body */ }
  return { ok: r.ok, status: r.status, j };
}
export async function getFile(g, repo, path) {
  const r = await gh(g, 'GET', '/repos/' + repo + '/contents/' + enc(path) + '?ref=' + encodeURIComponent(g.branch));
  if (r.status === 404) return null;
  if (!r.ok) throw new GhError(why(r));
  return { sha: r.j.sha, text: r.j.encoding === 'base64' && r.j.content ? unb64(r.j.content) : '' };
}
export async function putFile(g, repo, path, text, sha, message) {
  const r = await gh(g, 'PUT', '/repos/' + repo + '/contents/' + enc(path), { message, content: b64(text), branch: g.branch, ...(sha ? { sha } : {}) });
  if (!r.ok) { const e = new GhError(why(r)); e.status = r.status; throw e; }
  return r.j.content.sha;
}
export async function repoInfo(g, repo) {
  const r = await gh(g, 'GET', '/repos/' + repo);
  if (!r.ok) throw new GhError(why(r));
  return { private: !!r.j.private };
}

// wrangler.jsonc has comments and trailing commas: strip them (outside strings) before reading it as JSON.
export function parseJsonc(t) {
  let o = '', i = 0, s = false;
  while (i < t.length) {
    const c = t[i], n = t[i + 1];
    if (s) { o += c; if (c === '\\') { o += n || ''; i += 2; continue; } if (c === '"') s = false; i++; continue; }
    if (c === '"') { s = true; o += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < t.length && !(t[i] === '*' && t[i + 1] === '/')) i++; i += 2; continue; }
    o += c; i++;
  }
  return JSON.parse(o.replace(/,(\s*[}\]])/g, '$1'));
}
// The small settings file the Owner Area keeps in the repo: the license header, one comment line, then plain JSON.
const FILE_HEAD = '// BLOCKHAVEN: THE VANILLA BLOCKHAVEN GAME AT ITS CORE, AND EVERYTHING IN IT,\n// INCLUDING ITS GAMEPLAY, WORLDS, BUILDING, FURNITURE, CHARACTERS, EMOTES,\n// MUSIC, ARTWORK, CODE AND THE SERVER SOFTWARE THAT HOSTS ITS ONLINE WORLDS,\n// BELONGS TO MOHTADI AZAD MAHI (GITHUB: MAHI902, HTTPS://GITHUB.COM/MAHI902).\n// COPYRIGHT (C) 2026 MOHTADI AZAD MAHI. ALL RIGHTS RESERVED. PERMISSION IS\n// GRANTED ONLY FOR PERSONAL, NON-COMMERCIAL, UNPUBLISHED, EDUCATIONAL USE\n// UNDER THE BLOCKHAVEN PERSONAL USE LICENSE (SEE THE FILE NAMED LICENSE).\n// PUBLISHING, SHARING, HOSTING FOR OTHERS, OR ANY COMMERCIAL USE IS NOT\n// ALLOWED WITHOUT WRITTEN PERMISSION FROM THE OWNER. THIS NOTICE AND THE\n// ORIGINAL LICENSE MUST STAY IN EVERY FILE YOU COPY OR CHANGE, AND MUST NEVER\n// BE REMOVED, HIDDEN OR ALTERED. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT\n// WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, AND THE OWNER IS NOT LIABLE FOR\n// ANY CLAIM, DAMAGES OR OTHER LIABILITY ARISING FROM IT OR ITS USE.';
const settingsText = vals => FILE_HEAD + '\n// Blockhaven server settings. The Owner Area writes this file when you save. Edit it on GitHub and the server picks the change up within 2 hours (or press Sync now).\n// The server key, mega switch and secrets are never stored here.\n' + JSON.stringify(vals, null, 2) + '\n';
/** The settings in force, in the shape of the file (and of the last-synced values). */
export const asSettings = cf => ({ name: cf.name, desc: cf.desc, creator: cf.creator || '', admins: cf.admins || [], maxWorlds: cf.maxWorlds, maxPerPlayer: cf.maxPerPlayer, announce: !!cf.announce });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** server -> repo. cf = the settings now in force. Makes the file on the first save. Changes g.snap. */
export async function pushSettings(g, cf) {
  const vals = asSettings(cf), f = await getFile(g, g.repo, g.path);
  if (f) { let cur = null; try { cur = parseJsonc(f.text); } catch (e) { /* unreadable: it is replaced below */ } if (cur && SETTING_KEYS.every(k => same(cur[k], vals[k]))) { g.snap = { sha: f.sha, vars: vals }; return 'Settings already match ' + g.repo + '.'; } }
  const sha = await putFile(g, g.repo, g.path, settingsText(vals), f ? f.sha : undefined, 'BSS: update server settings from the Owner Area');
  g.snap = { sha, vars: vals }; return (f ? 'Settings saved to ' : 'Settings file made in ') + g.repo + '.';
}
/** repo -> server. Returns the settings that changed in the repo since the last sync (to be saved as the new settings), and a message. Changes g.snap. */
export async function pullSettings(g, worlds) {
  const f = await getFile(g, g.repo, g.path);
  if (!f) return { changed: null, msg: 'The settings file ' + g.path + ' is not in the repo yet. It is made the next time you save the settings.' };
  if (g.snap && g.snap.sha === f.sha) return { changed: null, msg: 'No new changes in the repo.' };
  let v; try { v = parseJsonc(f.text); } catch (e) { throw new GhError('Could not read ' + g.path + '. Is it valid? (' + cleanText(e.message, 80) + ')'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new GhError('Could not read ' + g.path + '. It must hold one JSON object.');
  const old = g.snap ? g.snap.vars : null, ch = {}, notes = [], seen = {};
  for (const k of SETTING_KEYS) {
    if (v[k] === undefined) continue; seen[k] = v[k];
    if (!old || same(old[k], v[k])) continue;
    const x = v[k];
    if (k === 'name') { const t = cleanText(x, 40); if (t.length < 2) { notes.push('name is too short, kept the old one'); continue; } ch.name = t; }
    else if (k === 'desc') ch.desc = cleanText(x, 140);
    else if (k === 'creator') ch.creator = cleanText(x, 40);
    else if (k === 'admins') { const l = cleanNames(x); if (l.length > MAX_ADMINS) { notes.push('admins can list ' + MAX_ADMINS + ' names at most, kept the old ones'); continue; } ch.admins = l; }
    else if (k === 'announce') { if (x !== true && x !== false && x !== 'true' && x !== 'false') { notes.push('announce must be true or false, kept the old one'); continue; } ch.announce = x === true || x === 'true'; }
    else if (k === 'maxWorlds') { const m = typeof x === 'number' || /^\d+$/.test(String(x)) ? Number(x) : NaN, lo = Math.max(1, worlds); if (!(Number.isInteger(m) && m >= lo && m <= 1000)) { notes.push('maxWorlds must be ' + lo + ' to 1000, kept the old one'); continue; } ch.maxWorlds = m; }
    else if (k === 'maxPerPlayer') { const m = typeof x === 'number' || /^\d+$/.test(String(x)) ? Number(x) : NaN; if (!(Number.isInteger(m) && m >= 1 && m <= 100)) { notes.push('maxPerPlayer must be 1 to 100, kept the old one'); continue; } ch.maxPerPlayer = m; }
  }
  g.snap = { sha: f.sha, vars: { ...(old || {}), ...seen } };
  const keys = Object.keys(ch);
  return { changed: keys.length ? ch : null, msg: (keys.length ? 'Picked up ' + keys.length + ' change' + (keys.length === 1 ? '' : 's') + ' from the repo.' : 'The repo changed, but not these settings.') + (notes.length ? ' ' + notes.join('. ') + '.' : '') };
}
/** worlds -> a private repo, as one file each (the same file the game's export makes). Does at most `limit` worlds per run and carries on from where it stopped next time. */
export async function backupWorlds(g, ids, exportOf, limit) {
  const repo = g.backupRepo || g.repo, info = await repoInfo(g, repo);
  if (!info.private) throw new GhError('Worlds hold private data, so they are only backed up to a PRIVATE repo. ' + repo + ' is public. Make a private repo, give the token access to it, and put it in "Backup repo".');
  const bk = g.bk = g.bk || { files: {}, cursor: 0 }; let up = 0, same = 0, n = 0;
  const list = ids.slice().sort(); if (!list.length) return { total: 0, uploaded: 0, left: 0, msg: 'There are no worlds to back up.' };
  let start = bk.cursor % list.length;
  for (let i = 0; i < Math.min(limit, list.length); i++) {
    const id = list[(start + i) % list.length], ex = await exportOf(id); n++;
    if (!ex) continue;
    const text = JSON.stringify(ex.world), h = await sha256hex(text), cur = bk.files[id] || {};
    if (text.length > 20e6) continue;
    if (cur.h === h) { same++; continue; }
    const path = 'server-backups/worlds/' + id + '.json', msg = 'BSS backup: ' + id + ' (' + cleanText(ex.name, 40, 'world') + ')';
    let sha;
    try { sha = await putFile(g, repo, path, text, cur.sha, msg); }
    catch (e) { if (e.status !== 409 && e.status !== 422) throw e; const f = await getFile(g, repo, path); sha = await putFile(g, repo, path, text, f && f.sha, msg); }
    bk.files[id] = { h, sha }; up++;
  }
  bk.cursor = (start + n) % list.length;
  const left = Math.max(0, list.length - n);
  for (const id of Object.keys(bk.files)) if (!list.includes(id)) delete bk.files[id];
  bk.at = Date.now();
  return { total: list.length, uploaded: up, left, msg: 'Backed up ' + up + ' changed world' + (up === 1 ? '' : 's') + ' to ' + repo + (same ? ' (' + same + ' unchanged)' : '') + (left ? '. ' + left + ' more to check, they go next time.' : '.') };
}
