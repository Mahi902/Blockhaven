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
// Blender: pick a recipe, the jar shakes and the drink swirls (see fx.js), then use it again to pour it out.
const DRINKS = [
  ["Strawberry Smoothie", "Fruity, 5 seconds", 5000, "#f0607e", "Thick and strawberry-sweet."],
  ["Green Smoothie", "Spinach and apple, 6 seconds", 6000, "#7bc74d", "Surprisingly tasty for something that green."],
  ["Banana Milkshake", "Creamy, 6 seconds", 6000, "#f3e2a0", "A proper milkshake. Straw not included."],
  ["Berry Blast", "Blueberry mix, 7 seconds", 7000, "#7a58c9", "Deep purple and delicious."],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, M = st.mix;
  if (M) {
    const left = M.start + M.dur - Date.now();
    if (left > 0) { api.say("Still blending... " + api.fmtTime(left) + " left."); api.sound("switch"); return; }
    st.mix = null; api.sound("good"); api.say(M.line); api.save(); return;
  }
  const body = h("div", { class: "bh-list" }, DRINKS.map(([t, sub, ms, col, line]) => choice(t, sub, () => {
    api.closeModal();
    st.mix = { start: Date.now(), dur: ms, col, line };
    api.sound("switch"); api.say("Blending " + t.toLowerCase() + "...");
    api.after(ms, () => { if (api.exists() && st.mix) { api.sound("good"); api.say("Your drink is ready."); } });
    api.save();
  })));
  api.modal({ title: "Blender", subtitle: "What are we blending?", body });
};
