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
// Vending machine: pick a drink, it drops into the tray (see fx.js), use it again to take it.
const ITEMS = [
  ["Cola", "Fizzy and cold", "#e0524a", "Ice cold cola. Refreshing!"],
  ["Lemon Soda", "Zesty and bright", "#f2c230", "Tangy lemon soda."],
  ["Blue Raspberry", "Very blue", "#4fb0e8", "Sweet, and a little too blue."],
  ["Lime Fizz", "Crisp and green", "#7bc74d", "Crisp lime fizz."],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, V = st.vend;
  if (V) {
    const left = V.start + 1800 - Date.now();
    if (left > 0) { api.say("It's still dropping..."); return; }
    st.vend = null; api.sound("good"); api.say(V.line); api.save(); return;
  }
  const body = h("div", { class: "bh-list" }, ITEMS.map(([t, sub, col, line]) => choice(t, sub, () => {
    api.closeModal();
    st.vend = { start: Date.now(), col, line };
    api.sound("switch"); api.say("Bzzzt... one " + t.toLowerCase() + " coming up.");
    api.after(1800, () => { if (api.exists() && st.vend) { api.sound("good"); api.say("Your drink dropped into the tray."); api.survival && api.survival.eat(10); api.survival && api.survival.rest(5); } });
    api.save();
  })));
  api.modal({ title: "Vending Machine", subtitle: "Pick a drink", body });
};
