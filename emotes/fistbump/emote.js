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
// Pull the fist back, then bump.
export default {
  pose(t, P, fx, ctx) {
    const back = fx.hump((t - 0.4) / 0.6), a = t < 0.4 ? 0.12 + 1.38 * (t / 0.4) : 1.5 - 0.35 * back + (t > 1.0 ? 0 : 0);
    const bump = t >= 1.0 && t < 1.3;
    return {
      x: ctx.fwd * (bump ? 1.5 : 0), rot: ctx.fwd * (bump ? 0.04 : -0.02 * back),
      arms: { r: { a: Math.min(1.5, a), f: 0, hand: 'fist' } },
      face: { eyes: 'open', mouth: 'smirk', brows: 'flat' },
    };
  },
  draw(c, P, t, fx, ctx) {
    if (ctx.role || t < 1.0 || t > 1.6) return;
    const p = (t - 1.0) / 0.6;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.4; fx.shape(c, 'star', ctx.mid.x + Math.cos(a) * (6 + 16 * p), ctx.mid.y - 14 + Math.sin(a) * (6 + 16 * p), 8, '#fde047', 1 - p, a + p * 3); }
  },
};
