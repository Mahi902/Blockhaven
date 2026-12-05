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
// Cat Bed: call any of your cats over. A sitting or sleeping cat wakes, stands up and trots to the bed.
export default api => {
  const { h, choice } = api.ui, cats = api.cats;
  const body = h("div", { class: "bh-list" });
  if (!cats.length) body.appendChild(h("p", { class: "bh-text" }, "No cats yet. Place one from the NPC section."));
  cats.forEach(c => body.appendChild(choice(c.name, c.color + (c.sleeping ? " - sleeping" : c.pose === "stand" ? " - standing" : " - sitting"), () => {
    api.closeModal(); api.sound("meow"); api.callCat(c.id);
  })));
  api.modal({ title: "Call Cat", subtitle: cats.length ? "Pick a cat to call over" : "", body, buttons: [] });
};
