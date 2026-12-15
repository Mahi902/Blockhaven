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
// Brew a coffee. The machine glows while it brews.
const DRINKS = [["Espresso", "Short and strong", "Wide awake now."], ["Latte", "Milky and smooth", "Perfect with a little foam art."], ["Mocha", "Chocolate coffee", "Dessert disguised as coffee."], ["Hot chocolate", "No coffee at all", "Warm and cosy."]];
export default api => {
  const { h, choice } = api.ui;
  if (api.state.busy) { api.say("Still brewing..."); return; }
  const body = h("div", { class: "bh-list" }, DRINKS.map(([t, sub, line]) => choice(t, sub, () => {
    api.closeModal();
    api.state.busy = true;
    api.glow("#ff9a3c", 2);
    api.sound("switch");
    api.say("Brewing " + t.toLowerCase() + "...");
    api.after(2400, () => { api.state.busy = false; api.glow(null); api.sound("snack"); api.say(line); api.survival && api.survival.rest(15); api.survival && api.survival.eat(5); });
  })));
  api.modal({ title: "Coffee Machine", subtitle: "What would you like?", body });
};
