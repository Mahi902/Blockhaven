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
// Cracking up together, leaning back and holding bellies.
export default {
  pose(t, P, fx, ctx) {
    const k = Math.min(1, t / 0.3, (3.4 - t) / 0.4), ph = t * 15 + ctx.role * 1.3;
    return {
      y: -Math.abs(Math.sin(ph)) * 3 * k, rot: -ctx.fwd * 0.05 * k + Math.sin(ph * 0.8) * 0.04 * k,
      arms: { r: { a: 0.3, f: 0.9 * k }, l: { a: 0.3, f: 0.9 * k } },
      face: { eyes: 'squint', mouth: 'open', mo: 0.55 + 0.45 * Math.sin(ph), brows: 'up', blush: true },
    };
  },
  draw(c, P, t, fx, ctx) {
    const k = Math.min(1, t / 0.3, (3.4 - t) / 0.4);
    fx.text(c, ctx.role ? 'ha!' : 'ha ha!', P.x, P.y - 88 - Math.abs(Math.sin(t * 8 + ctx.role)) * 4, 14 * Math.max(0, k) + 2, '#fde047', Math.max(0, k));
  },
};
