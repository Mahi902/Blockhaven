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
// Heat something up. The window glows while it runs.
const FOODS = [["Leftover pizza", "Crispy edge, lava middle", "Hot pizza. Mind the cheese."], ["Popcorn", "Listen for the pops", "Popped! Slightly burnt, as tradition demands."], ["Soup", "Stir halfway", "Steaming soup, ready to go."], ["Mug cake", "Two minutes of magic", "Warm mug cake. Dangerously good."]];
export default api => {
  const { h, choice } = api.ui;
  if (api.state.busy) { api.say("Still heating..."); return; }
  const body = h("div", { class: "bh-list" }, FOODS.map(([t, sub, line]) => choice(t, sub, () => {
    api.closeModal();
    api.state.busy = true;
    api.glow("#ffe9a0", 2);
    api.sound("switch");
    api.say("Heating " + t.toLowerCase() + "...");
    api.after(2400, () => { api.state.busy = false; api.glow(null); api.sound("good"); api.say(line); api.survival && api.survival.eat(25); });
  })));
  api.modal({ title: "Microwave", subtitle: "What are we heating?", body });
};
