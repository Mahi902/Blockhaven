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
// Banned words and phrases for a world's chat. Matching ignores upper and lower case.
// If the banned parts are less than 40% of the message, only those characters turn into #.
// From 40% up, the whole message becomes #.
export const FILTER_RATIO = 0.4;
export const MAX_WORDS = 200, MAX_WORD_LEN = 40;

export function cleanWord(w) { return [...String(w == null ? '' : w).replace(/\s+/g, ' ').trim().toLowerCase()].slice(0, MAX_WORD_LEN).join(''); }

/** Returns { text, hidden, all } for one chat message. */
export function filterChat(text, words) {
  if (!Array.isArray(words) || !words.length || !text) return { text, hidden: 0, all: false };
  const chars = [...text], low = chars.map(c => c.toLowerCase()).join('');   // same length as chars for normal text
  const lc = [...low];
  if (lc.length !== chars.length) return { text, hidden: 0, all: false };
  const mask = new Array(chars.length).fill(false);
  for (const w of words) {
    const wc = [...w]; if (!wc.length) continue;
    for (let i = 0; i + wc.length <= lc.length; i++) {
      let ok = true; for (let j = 0; j < wc.length; j++) if (lc[i + j] !== wc[j]) { ok = false; break; }
      if (ok) for (let j = 0; j < wc.length; j++) mask[i + j] = true;
    }
  }
  const hidden = mask.reduce((n, b) => n + (b ? 1 : 0), 0);
  if (!hidden) return { text, hidden: 0, all: false };
  if (hidden / chars.length >= FILTER_RATIO) return { text: '#'.repeat(chars.length), hidden: chars.length, all: true };
  return { text: chars.map((c, i) => mask[i] ? '#' : c).join(''), hidden, all: false };
}
