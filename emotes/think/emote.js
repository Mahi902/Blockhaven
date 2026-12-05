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
// One hand on the chin, the other arm across the body, head tilted, with a thought bubble.
// Side/back views mirror the arm swing (see kiss) so the hands go forward instead of behind the body.
export default {
  pose(t, P, fx) {
    const k = Math.min(1, t / 0.4, (3.4 - t) / 0.4);
    const front = P.dir === 'down', m = front ? 1 : -1;
    return {
      rot: 0.035 * k,
      arms: { r: { a: 0.12 + m * (-0.87 * k), f: m * 4.0 * k, hand: 'fist' }, l: { a: 0.12 + m * (-1.12 * k), f: m * -0.57 * k } },
      face: { eyes: 'open', mouth: 'flat', brows: 'up', blush: false },
    };
  },
  draw(c, P, t, fx) {
    const k = Math.min(1, (t - 0.5) / 0.3, (3.4 - t) / 0.3);
    if (k <= 0) return;
    const n = 1 + Math.floor(t * 2.2) % 3, s = P.dir === 'left' ? -1 : 1;
    fx.text(c, '.'.repeat(n), P.x + s * 28, P.y - 64, 22, '#e2e8f0', k);
  },
};
