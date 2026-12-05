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
// Face to face, bouncing in turns with arms swinging.
export default {
  pose(t, P, fx, ctx) {
    const ph = t * 6 + ctx.role * Math.PI, s = Math.sin(ph), k = Math.min(1, t / 0.5, (5 - t) / 0.5);
    return {
      y: -Math.abs(s) * 5 * k, rot: s * 0.07 * k, sy: 1 + Math.abs(Math.cos(ph)) * 0.03 * k,
      arms: { r: { a: 0.12 + (1.3 + s * 0.8) * k, f: s * 0.4 * k }, l: { a: 0.12 + (1.3 - s * 0.8) * k } },
      face: { eyes: 'happy', mouth: 'grin', blush: true },
    };
  },
  draw(c, P, t, fx, ctx) {
    if (ctx.role) return;
    for (let i = 0; i < 3; i++) { const p = ((t * 0.5 + i / 3) % 1); fx.shape(c, 'note', ctx.mid.x + (i - 1) * 18, ctx.mid.y - 40 - p * 30, 14, ['#c084fc', '#38bdf8', '#4ade80'][i], 1 - p, (i - 1) * 0.25); }
  },
};
