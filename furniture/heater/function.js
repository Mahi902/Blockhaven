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
// Space heater: off / low / high. The bars glow brighter on high (see fx.js) and it casts a warm glow.
const LEVELS = [
  ["Off", "Cool down", 0, null, "The heater clicks off."],
  ["Low", "Gentle warmth", 1, 2, "Pleasantly warm."],
  ["High", "Toasty", 2, 3, "Whoa, toasty!"],
];
export default api => {
  const { h, choice } = api.ui;
  const now = api.state.lvl || 0;
  const rows = LEVELS.map(([t, sub, lvl, r, line]) => choice(t, now === lvl ? "Current setting" : sub, () => {
    api.state.lvl = lvl;
    if (r) api.glow(lvl === 2 ? "#ff7a2e" : "#ffae5a", r); else api.glow(null);
    api.sound(lvl ? "switch" : "click");
    api.closeModal();
    api.say(line);
  }));
  api.modal({ title: "Space Heater", subtitle: now ? "Running on " + LEVELS[now][0].toLowerCase() : "Switched off", body: h("div", { class: "bh-list" }, rows) });
};
