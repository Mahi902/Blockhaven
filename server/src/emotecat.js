// Blockhaven (c) 2026 Mohtadi Azad Mahi. Personal-use license: see LICENSE and NOTICE.
// The list of emotes comes from the game itself every time (emotes/index.json plus each emote's info.txt), so a new emote
// shows up in the admin panel without updating the server software. It is cached for a couple of minutes, and the last good
// copy is kept if the game site is briefly unreachable.
const DEFAULT_GAME = 'https://mahi902.github.io/Blockhaven/';
const TTL = 2 * 60 * 1000;
let cache = { t: 0, base: '', list: null };

const parseInfo = txt => Object.fromEntries(String(txt).split(/\r?\n/).map(l => l.match(/^\s*(\w+)\s*=\s*(.*)$/)).filter(Boolean).map(m => [m[1].toLowerCase(), m[2].trim()]));
const get = async (url, json) => { const r = await fetch(url, { cf: { cacheTtl: 60, cacheEverything: true } }); if (!r.ok) throw new Error(String(r.status)); return json ? r.json() : r.text(); };

/** [{ id, name, together, order }] or [] if the game site could not be reached and nothing was cached. */
export async function emoteCatalog(env) {
  const base = String((env && env.GAME_URL) || DEFAULT_GAME).replace(/\/*$/, '/');
  if (cache.list && cache.base === base && Date.now() - cache.t < TTL) return cache.list;
  try {
    const idx = await get(base + 'emotes/index.json', true);
    const ids = Object.keys(idx).filter(id => /^[\w-]{1,40}$/.test(id) && Array.isArray(idx[id]) && idx[id].includes('emote.js'));
    const list = (await Promise.all(ids.map(async id => {
      let info = {}; try { info = parseInfo(await get(base + 'emotes/' + encodeURIComponent(id) + '/info.txt')); } catch (e) { /* keep the id as its name */ }
      return { id, name: info.name || id, together: info.together === '1' || /^(true|yes)$/i.test(info.together || ''), order: Number(info.order) || 0 };
    }))).sort((a, b) => a.together - b.together || a.order - b.order || a.name.localeCompare(b.name));
    cache = { t: Date.now(), base, list };
    return list;
  } catch (e) {
    if (cache.list) { cache.t = Date.now() - TTL + 15000; return cache.list; }   // try again in 15 s
    return [];
  }
}
