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
// Show off those muscles.
export default {
  pose(t, P, fx) {
    const k = Math.min(1, t / 0.3, (2.6 - t) / 0.3), pump = Math.sin(t * 8) * 0.12 * k;
    return {
      sx: 1 + 0.05 * k, sy: 1 + 0.02 * k, y: -Math.abs(Math.sin(t * 8)) * 1.2 * k,
      arms: { l: { a: 0.12 + 1.45 * k, f: (1.6 + pump) * k, hand: 'fist' }, r: { a: 0.12 + 1.45 * k, f: (1.6 + pump) * k, hand: 'fist' } },
      face: { eyes: 'open', mouth: 'grin', brows: 'angry', blush: false },
    };
  },
  draw(c, P, t, fx) {
    for (let i = 0; i < 3; i++) { const on = Math.sin(t * 7 + i * 2) > 0.2; if (on) fx.shape(c, 'spark', P.x + (i - 1) * 26, P.y - 12 - (i === 1 ? 14 : 0), 10, '#fde047', 0.9, i); }
  },
};
