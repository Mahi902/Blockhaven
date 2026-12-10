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
// Banned words for server reviews. A review with any of these is refused before it is saved.
// STRONG words are caught anywhere in the text, even with spaces, dots or symbols between the letters (f.u.c.k, fuuuck, f@ck).
// WHOLE words are short or common inside other words, so they only count as a whole word.
const STRONG = ['fuck', 'fuk', 'bitch', 'shit', 'cunt', 'bastard', 'asshole', 'arsehole', 'dickhead', 'motherfucker', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'retard', 'pussy', 'wanker', 'bullshit', 'jackass', 'porn', 'rape', 'kys', 'chutiya', 'madarchod', 'bhenchod', 'harami', 'khanki', 'shuor'];
const WHOLE = ['ass', 'dick', 'cock', 'cum', 'tit', 'tits', 'fag', 'sex', 'slag', 'twat', 'piss', 'bsdk', 'stfu', 'lund'];
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't' };
const norm = s => String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[01345788@$!|+]/g, c => LEET[c] || c);
/** True when the text has none of the banned words. */
export function reviewIsClean(text) {
  const t = norm(text), words = t.split(/[^a-z]+/).filter(Boolean);
  if (words.some(w => WHOLE.includes(w) || STRONG.includes(w))) return false;
  const squeezed = t.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');   // "f.u.c.k" and "fuuuck" both become "fuk"
  const plain = t.replace(/[^a-z]/g, '');
  return !STRONG.some(w => plain.includes(w) || squeezed.includes(w.replace(/(.)\1+/g, '$1')));
}
