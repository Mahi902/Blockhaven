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
// Throw a punch. The bag flashes on impact and keeps your running total.
const PUNCHES = [["Jab", "Quick and light", "Pap pap! Nice and snappy.", 2], ["Hook", "Swing from the side", "WHAM! The bag swings.", 1], ["Uppercut", "Straight up", "Pow! Feeling stronger already.", 1], ["Combo", "Everything you have", "One-two-three-four... phew!", 4]];
export default api => {
  const { h, choice } = api.ui;
  const total = api.state.punches || 0;
  const body = h("div", { class: "bh-list" }, PUNCHES.map(([t, sub, line, hits]) => choice(t, sub, () => {
    api.closeModal();
    api.state.punches = total + hits;
    for (let i = 0; i < hits; i++) api.after(i * 160, () => api.sound("door"));
    api.glow("#ff8a8a", 2);
    api.say(line);
    api.after(hits * 160 + 250, () => { api.glow(null); api.save(); });
  })));
  api.modal({ title: "Punching Bag", subtitle: total ? "Punches thrown: " + total : "Pick a move", body });
};
