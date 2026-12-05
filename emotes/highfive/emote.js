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
// Both raise a hand and slap them together with a flash.
export default {
  pose(t, P, fx, ctx) {
    const swing = t < 1 ? fx.clamp(t / 1) : 1, hit = t >= 1.15 && t < 1.6;
    return {
      y: hit ? -3 : 0, sy: hit ? 1.03 : 1,
      arms: { r: { a: 0.12 + 1.98 * swing, f: 0, hand: 'open' } },
      face: { eyes: 'happy', mouth: 'grin', blush: true },
    };
  },
  draw(c, P, t, fx, ctx) {
    if (ctx.role || t < 1.12 || t > 1.7) return;
    const p = (t - 1.12) / 0.58;
    fx.shape(c, 'spark', ctx.mid.x, ctx.mid.y - 16, 16 + 18 * p, '#fde047', 1 - p, p * 2);
    fx.shape(c, 'spark', ctx.mid.x - 10, ctx.mid.y - 26, 9 + 9 * p, '#ffffff', 1 - p, -p * 2);
  },
};
