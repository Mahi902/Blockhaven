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
// Hand to the lips, then throw the kiss up and out.
// Front view: the arm crosses the chest to the mouth. Side/back views: the same pose mirrored, so the arm swings FORWARD
// (a negative angle there would put the hand behind the body).
const AM = -1.29, FM = 4.59;                                   // arm angles that put the hand at the mouth (front view)
export default {
  pose(t, P, fx) {
    const lerp = (x, y, u) => x + (y - x) * u;
    let a, f;
    if (t < 0.9) { const u = fx.clamp(t / 0.4); a = lerp(0.12, AM, u); f = lerp(0, FM, u); }
    else if (t < 1.5) { const u = fx.clamp((t - 0.9) / 0.25); a = lerp(AM, 2.0, u); f = lerp(FM, -0.3, u); }
    else { const u = fx.clamp((t - 1.5) / 0.45); a = lerp(2.0, 0.12, u); f = lerp(-0.3, 0, u); }
    if (P.dir !== 'down') { a = 0.12 - (a - 0.12); f = -f; }    // mirror around the resting arm
    return { rot: t > 0.9 && t < 1.5 ? -0.04 : 0, arms: { r: { a, f, hand: 'open' } }, face: { eyes: 'wink', mouth: t < 0.9 ? 'o' : 'smile', mo: 0.1, blush: true } };
  },
  draw(c, P, t, fx) {
    if (t < 0.95 || t > 2.2) return;
    const p = (t - 0.95) / 1.25, s = P.dir === 'left' ? -1 : 1;   // hearts fly out the way the player faces
    for (let i = 0; i < 2; i++) { const q = Math.max(0, p - i * 0.18); fx.shape(c, 'heart', P.x + s * (12 + q * 44), P.y - 22 - q * 30 + Math.sin(q * 9) * 3, 9 + 5 * (1 - q), '#f43f5e', 1 - q); }
  },
};
