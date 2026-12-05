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
// Crouch, leap with both arms up, land with a squash.
export default {
  pose(t) {
    if (t < 0.18) { const k = t / 0.18; return { face: { eyes: 'closed', mouth: 'flat' }, sy: 1 - 0.14 * k, sx: 1 + 0.07 * k, arms: { l: { a: 0.12 + 0.5 * k }, r: { a: 0.12 + 0.5 * k } } }; }
    if (t < 0.88) {
      const u = (t - 0.18) / 0.7;
      return { face: { eyes: 'happy', mouth: 'open', mo: 0.85, brows: 'up' }, y: -38 * 4 * u * (1 - u), sy: 1.06 - 0.06 * u, sx: 0.97, arms: { l: { a: 2.6, f: 0.2 }, r: { a: 2.6, f: -0.2 } } };
    }
    const k = (t - 0.88) / 0.22;
    return { face: { eyes: 'happy', mouth: 'grin' }, sy: 0.86 + 0.14 * k, sx: 1.08 - 0.08 * k, arms: { l: { a: 0.8 * (1 - k) + 0.12 }, r: { a: 0.8 * (1 - k) + 0.12 } } };
  },
};
