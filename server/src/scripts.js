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
// Scripts and plugins travelling with a world: zip, full world file and .json world file all use these checks.
import { cleanText, cleanOpts, randomId } from './util.js';

export const PLUGIN_MAX = 20, PLUGIN_BYTES = 200000;
export const SCRIPT_KINDS = ['script', 'plugin', 'call', 'active'];
export const cleanKind = k => (SCRIPT_KINDS.includes(k) ? k : 'script');

export function cleanScripts(list) {
  return list.slice(0, PLUGIN_MAX)
    .filter(p => p && typeof p.code === 'string' && p.code.trim() && new TextEncoder().encode(p.code).length <= PLUGIN_BYTES && cleanText(p.name, 40).length >= 2)
    .map(p => ({ id: randomId(), name: cleanText(p.name, 40), version: cleanText(p.version, 20, '1.0'), desc: cleanText(p.desc, 140), kind: cleanKind(p.kind), on: p.on !== false, opts: cleanOpts(p.opts, cleanKind(p.kind)), code: p.code }));
}

/** Takes the "scripts" list out of a .json world file's text; anything else comes back untouched with scripts: null. */
export function splitScripts(text) {
  let o = null; try { o = JSON.parse(text); } catch (e) { /* the room reports a bad file */ }
  if (!o || !Array.isArray(o.scripts)) return { world: text, scripts: null };
  const { scripts, ...build } = o;
  return { world: JSON.stringify(build), scripts };
}

/** Imports a .json world file. A "scripts" list in it replaces the world's scripts when `allowScripts`; a file without one leaves them alone. */
export async function importWorld(p, id, R, stub, allowScripts) {
  const { world, scripts } = splitScripts(p.world);
  if (!scripts) return stub.adminAct(p);
  const res = await stub.adminAct({ ...p, world });
  if (!res.ok) return res;
  if (!allowScripts) return { ...res, msg: res.msg + '. Scripts in the file were skipped (no right to change scripts)' };
  const list = cleanScripts(scripts);
  await R.scriptsReplace(id, list); await stub.scriptsChanged();
  return { ...res, scripts: list.length, msg: res.msg + '. Scripts: ' + list.length + ' loaded' + (list.length < scripts.length ? ', ' + (scripts.length - list.length) + ' left out' : '') };
}
