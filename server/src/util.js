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
// Shared helpers for the Blockhaven cloud server.
export const PROTO = 1;
export const RANKS = { visitor: 0, builder: 1, mod: 2, admin: 3, owner: 4 };
export const ROLES = Object.keys(RANKS);
export const rankOf = r => (Object.prototype.hasOwnProperty.call(RANKS, r) ? RANKS[r] : 0);
export const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';        // room ids: 8 characters, no 0 O 1 I
export const ROOM_RE = /^[A-HJ-NP-Z2-9]{8}$/;
export const WEATHER = ['sunny', 'rain', 'autumn', 'lateautumn', 'spring', 'winter'];

export const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors(), ...extra } });
export const cors = () => ({ 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type, authorization, x-api-key' });
export const fail = (code, msg, status = 400) => json({ error: code, msg }, status);

const rnd = n => crypto.getRandomValues(new Uint8Array(n));
export const randomId = () => { let s = ''; for (const b of rnd(8)) s += ID_ALPHABET[b % ID_ALPHABET.length]; return s; };
const B62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export const randomInvite = () => { let s = ''; for (const b of rnd(10)) s += B62[b % 62]; return s; };
export async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
}
/** One-time recovery keys: 32 characters (160 bits) from the unambiguous id alphabet, shown in 4 groups of 8. */
export const newRecoveryKey = () => { let s = ''; for (const b of rnd(32)) s += ID_ALPHABET[b % ID_ALPHABET.length]; return s.match(/.{8}/g).join('-'); };
export const normRecovery = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const kidOf = kh => kh.slice(0, 12);
export const KEY_RE = /^[0-9a-f]{64}$/;

/** Plain text from a player: no control characters, collapsed spaces, limited length. */
export function cleanText(s, max, fallback = '') {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  s = [...s].slice(0, max).join('');
  return s || fallback;
}
/** A player look is a small object of short strings. Anything else is dropped. */
export function cleanLook(l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const o = {}; let n = 0;
  for (const [k, v] of Object.entries(l)) {
    if (++n > 16 || k.length > 20 || k === '__proto__') continue;
    if (typeof v === 'string' && v.length <= 40) o[k] = v; else if (typeof v === 'number' && Number.isFinite(v)) o[k] = v; else if (typeof v === 'boolean') o[k] = v;
  }
  return o;
}
export const isInt = v => Number.isInteger(v);
/** The built-in settings of a brand-new server. The Owner Area is the only place that changes them (saved in the registry, synced to bss-settings.jsonc in the owner's repo). */
export const DEFAULTS = { name: 'My Blockhaven Server', desc: '', maxWorlds: 25, maxPerPlayer: 5, announce: true, creator: '', admins: [] };
export const MAX_ADMINS = 8;
/** A list of names (an array, or one text with commas) as a clean array of up to 40 letters each. Does not limit how many; the caller checks MAX_ADMINS. */
export const cleanNames = x => (Array.isArray(x) ? x : String(x == null ? '' : x).split(',')).map(n => cleanText(n, 40)).filter(Boolean);
export const num = (v, lo, hi, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

/** A small token bucket: take(n) tells whether n units may pass now. */
export class Bucket {
  constructor(rate, burst) { this.rate = rate; this.burst = burst; this.v = burst; this.t = Date.now(); }
  take(n = 1) {
    const now = Date.now(); this.v = Math.min(this.burst, this.v + (now - this.t) / 1000 * this.rate); this.t = now;
    if (this.v >= n) { this.v -= n; return true; } return false;
  }
}

/** How an on call or active script gets started. manual = players get a button and /name; auto = the game calls it itself. */
export function cleanOpts(o, kind) {
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { o = null; } }
  o = o || {};
  const sec = (v, lo, d) => Math.max(lo, Math.min(3600, Math.round(Number(v)) || d));
  return { manual: typeof o.manual === 'boolean' ? o.manual : kind === 'call', auto: ['join', 'playerjoin', 'chat', 'timer'].includes(o.auto) ? o.auto : '', every: sec(o.every, 5, 60), cooldown: sec(o.cooldown, 0, 0) };
}
