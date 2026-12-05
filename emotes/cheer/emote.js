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
// Both arms up, hopping, with confetti.
const COLORS = ['#f87171', '#fbbf24', '#4ade80', '#38bdf8', '#c084fc', '#f472b6'];
export default {
  pose(t) {
    const hop = Math.abs(Math.sin(t * 7));
    return { face: { eyes: 'happy', mouth: 'open', mo: 0.9, brows: 'up', blush: true }, y: -hop * 10, sy: 1 + hop * 0.04, arms: { l: { a: 2.8, f: Math.sin(t * 14) * 0.3 }, r: { a: 2.8, f: -Math.sin(t * 14) * 0.3 } } };
  },
  draw(c, P, t, fx) {
    const fade = Math.min(1, (2.6 - t) / 0.5);
    for (let i = 0; i < 16; i++) {
      const p = ((t * (0.5 + fx.rand(i + 9) * 0.5) + fx.rand(i + 3)) % 1);
      const x = P.x + (fx.rand(i) - 0.5) * 80 + Math.sin(t * 3 + i) * 5, y = P.y - 100 + p * 105;
      c.save(); c.globalAlpha = Math.max(0, fade); c.translate(x, y); c.rotate(t * 5 + i); c.fillStyle = COLORS[i % COLORS.length]; c.fillRect(-2.5, -1.5, 5, 3); c.restore();
    }
    for (let i = 0; i < 3; i++) fx.shape(c, i === 1 ? 'star' : 'spark', P.x + (i - 1) * 24, P.y - 88 - (i === 1 ? 6 : 0) + Math.sin(t * 6 + i) * 3, 16, COLORS[(i * 2 + 1) % COLORS.length], Math.max(0, fade), t * 2 + i);
  },
};
