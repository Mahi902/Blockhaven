// Keeps the server's floor list in step with the game: every svg in the repo's img/floor folder is a floor the server accepts.
// Push a new floor svg to GitHub and every server picks it up within ~10 minutes, with no redeploy.
import { setFloors } from './world.js';
const SITE = 'https://mahi902.github.io/Blockhaven', API = 'https://api.github.com/repos/Mahi902/Blockhaven/contents/img/floor';
const OK = n => typeof n === 'string' && /^[a-z0-9 ]{1,30}$/.test(n) && n !== 'none';
let at = 0, busy = null;
async function load() {
  let names = null;
  try { const r = await fetch(API, { headers: { 'user-agent': 'blockhaven-server', accept: 'application/vnd.github+json' } }); if (r.ok) { const j = await r.json(); if (Array.isArray(j)) names = j.filter(f => f && f.type === 'file' && /\.svg$/i.test(f.name)).map(f => f.name.slice(0, -4)); } } catch (e) { /* try the index */ }
  if (!names || !names.length) { try { const r = await fetch(SITE + '/img/floor/index.json'); if (r.ok) { const j = await r.json(); if (j && Array.isArray(j.floors)) names = j.floors; } } catch (e) { /* keep what we have */ } }
  if (names && names.length) { setFloors(names.filter(OK)); return true; }
  return false;
}
export function ensureFloors() {
  if (Date.now() - at < 600000) return Promise.resolve();
  if (!busy) busy = load().then(ok => { at = ok ? Date.now() : Date.now() - 540000; }, () => { at = Date.now() - 540000; }).finally(() => { busy = null; });
  return busy;
}
