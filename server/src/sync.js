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
//   server -> repo   saving the settings in the Owner Area commits them to server/wrangler.jsonc, so the repo (and GitHub Pages, Cloudflare Git builds) pick them up
//   repo -> server   a change to those values in wrangler.jsonc is picked up by the server (every 2 hours, or with "Sync now")
//   worlds           worlds are backed up as files to a PRIVATE repo (worlds hold private data, so a public repo is refused)
import { cleanText, sha256hex } from './util.js';

export const VARS = { SERVER_NAME: 'name', SERVER_DESC: 'desc', ANNOUNCE: 'announce', MAX_WORLDS: 'maxWorlds', MAX_PER_PLAYER: 'maxPerPlayer' };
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
// Changes only the values of the named vars, keeping every comment and the layout of the file.
export function setVars(text, vals) {
  let out = text;
  for (const [k, v] of Object.entries(vals)) out = out.replace(new RegExp('("' + k + '"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"'), (m, a) => a + JSON.stringify(String(v)));
  return out;
}
const asVars = cf => ({ SERVER_NAME: cf.name, SERVER_DESC: cf.desc, ANNOUNCE: String(cf.announce), MAX_WORLDS: String(cf.maxWorlds), MAX_PER_PLAYER: String(cf.maxPerPlayer) });

/** server -> repo. cf = the settings now in force. Changes g.snap. */
export async function pushSettings(g, cf) {
  const vals = asVars(cf), f = await getFile(g, g.repo, g.path);
  if (!f) throw new GhError('The file ' + g.path + ' was not found in ' + g.repo + ' (branch ' + g.branch + '). Check the repo, branch and file path.');
  const next = setVars(f.text, vals);
  if (next === f.text) { g.snap = { sha: f.sha, vars: vals }; return 'Settings already match ' + g.repo + '.'; }
  const sha = await putFile(g, g.repo, g.path, next, f.sha, 'BSS: update server settings from the Owner Area');
  g.snap = { sha, vars: vals }; return 'Settings saved to ' + g.repo + '.';
}
/** repo -> server. Returns the settings that changed in the repo since the last sync (to be saved as the new settings), and a message. Changes g.snap. */
export async function pullSettings(g, worlds) {
  const f = await getFile(g, g.repo, g.path);
  if (!f) throw new GhError('The file ' + g.path + ' was not found in ' + g.repo + ' (branch ' + g.branch + ').');
  if (g.snap && g.snap.sha === f.sha) return { changed: null, msg: 'No new changes in the repo.' };
  let v; try { v = parseJsonc(f.text).vars || {}; } catch (e) { throw new GhError('Could not read ' + g.path + '. Is it valid? (' + cleanText(e.message, 80) + ')'); }
  const old = g.snap ? g.snap.vars : null, ch = {}, notes = [], seen = {};
  for (const [k, n] of Object.entries(VARS)) {
    if (v[k] === undefined) continue; seen[k] = String(v[k]);
    if (!old || String(old[k]) === String(v[k])) continue;
    const x = v[k];
    if (n === 'name') { const t = cleanText(x, 40); if (t.length < 2) { notes.push('SERVER_NAME is too short, kept the old one'); continue; } ch.name = t; }
    else if (n === 'desc') ch.desc = cleanText(x, 140);
    else if (n === 'announce') ch.announce = String(x) !== 'false';
    else if (n === 'maxWorlds') { const m = parseInt(x, 10); if (!(m >= Math.max(1, worlds) && m <= 1000)) { notes.push('MAX_WORLDS must be ' + Math.max(1, worlds) + ' to 1000, kept the old one'); continue; } ch.maxWorlds = m; }
    else if (n === 'maxPerPlayer') { const m = parseInt(x, 10); if (!(m >= 1 && m <= 100)) { notes.push('MAX_PER_PLAYER must be 1 to 100, kept the old one'); continue; } ch.maxPerPlayer = m; }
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
