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
// Cook a meal. The burners glow while you cook.
const MEALS = [
  ["Fried eggs", "Quick and easy", "Sunny side up!"],
  ["Pasta", "With too much cheese", "Al dente. Mostly."],
  ["Pancakes", "A tall stack", "Flip! ...Nailed it."],
  ["Soup", "Warm and comforting", "Smells like home."],
  ["Toast", "Slightly burnt", "Perfectly burnt, just how I like it."],
];
export default api => {
  const { h, choice } = api.ui;
  const body = h("div", { class: "bh-list" }, MEALS.map(([t, sub, line]) => choice(t, sub, () => {
    api.closeModal();
    api.glow("#ff8a3c", 2);
    api.sound("snack");
    api.say("Cooking " + t.toLowerCase() + "...");
    api.after(2600, () => { api.glow(null); api.say(line); api.survival && api.survival.eat(35); });
  })));
  api.modal({ title: "Stove", subtitle: "What are we cooking?", body });
};
