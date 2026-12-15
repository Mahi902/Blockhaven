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
// Grab a snack. The fridge keeps real stock (saved with the room) and can be restocked.
const SNACKS = [["Cold soda", "a cold soda"], ["Pizza", "yesterday\u0027s pizza"], ["Yoghurt", "a suspicious yoghurt"], ["Apple", "an apple"], ["Noodles", "leftover noodles"], ["Cake", "a slice of cake"]];
const FULL = 6;
export default api => {
  const { h, choice } = api.ui;
  const left = typeof api.state.stock === "number" ? api.state.stock : FULL;
  const rows = left > 0
    ? SNACKS.map(([t, what]) => choice(t, left + " left in the fridge", () => {
        api.state.stock = left - 1; api.closeModal(); api.sound("snack"); api.survival && api.survival.eat(25);
        api.say("Mmm, " + what + "!" + (left - 1 === 0 ? " ...That was the last one." : ""));
      }))
    : [h("div", { class: "bh-label" }, "The fridge is empty. Just a light bulb and regret.")];
  if (left < FULL) rows.push(choice("Restock", "Fill it back up", () => {
    api.state.stock = FULL; api.closeModal(); api.sound("good"); api.say("Fridge restocked. Future me says thanks.");
  }));
  api.modal({ title: "Fridge", subtitle: left > 0 ? "Grab a snack" : "Nothing left", body: h("div", { class: "bh-list" }, rows) });
};
