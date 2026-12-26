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
// Reads the file a world owner picked for "Import a world": a world export zip, or a .json backup. Gives back the build as compact JSON.
const text = u => new TextDecoder().decode(u);

async function unzip(buf) {   // { name: () => Promise<Uint8Array> }
  const v = new DataView(buf), out = Object.create(null); let e = buf.byteLength - 22;
  while (e >= 0 && e > buf.byteLength - 65600 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new Error('That zip file is damaged');
  const count = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
  for (let i = 0; i < count; i++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    out[text(new Uint8Array(buf, p + 46, nl))] = async () => {
      if (usize > 20000000) throw new Error('That world is too big');
      const raw = new Uint8Array(buf, at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), csize);
      if (method === 0) return raw;
      if (method !== 8) throw new Error('This zip uses a compression that is not supported');
      return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}

/** file: the picked File. id: the world being played. Only one world is ever taken from a zip. */
export async function readWorldFile(file, id) {
  if (file.size > 100000000) throw new Error('That file is too big');
  const buf = await file.arrayBuffer(); let json, from = '';
  if (buf.byteLength > 22 && new DataView(buf).getUint32(0, true) === 0x04034b50) {
    const z = await unzip(buf), man = Object.keys(z).filter(n => /(^|\/)manifest\.json$/.test(n)).sort((a, b) => a.length - b.length)[0];
    const m = man && JSON.parse(text(await z[man]()));
    if (!m || m.blockhaven !== 'worlds' || !Array.isArray(m.worlds)) throw new Error('This zip was not made by Blockhaven world export');
    const w = m.worlds.find(x => x.id === id) || (m.worlds.length === 1 ? m.worlds[0] : null);
    if (!w) throw new Error('This zip holds several worlds and none of them is this one');
    const entry = z[man.slice(0, -13) + 'worlds/' + w.id + '/world.json'];
    if (!entry) throw new Error('That zip has no build for this world');
    json = text(await entry()); if (w.id !== id) from = String(w.name || w.id);
  } else json = text(new Uint8Array(buf));
  let d; try { d = JSON.parse(json); } catch (e) { throw new Error('That is not a world file'); }
  if (d && d.game === 'Blockhaven' && d.data) d = d.data;   // a world saved from "Your worlds" on this device
  if (!d || !Array.isArray(d.items)) throw new Error('That is not a world file');
  const out = JSON.stringify(d);
  if (out.length > 3000000) throw new Error('That world is too big');
  return { json: out, items: d.items.length, from };
}
