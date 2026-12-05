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
// Cat (NPC): sit it where it is, or stand it so it follows you. Rename it. It purrs, and at night it curls up
// (in a cat bed if there is one).
export default api => {
  const b = api.bot, { h, choice } = api.ui;
  const body = h("div", { class: "bh-list" });
  const inp = h("input", { value: b.name, maxlength: 16, placeholder: "Cat name", style: "width:100%;box-sizing:border-box;padding:10px;font:700 16px sans-serif;border:3px solid #0f172a;border-radius:10px;margin-bottom:8px;user-select:text" });
  inp.addEventListener("input", () => b.rename(inp.value));
  inp.addEventListener("keydown", e => e.stopPropagation());
  inp.addEventListener("keyup", e => e.stopPropagation());
  body.appendChild(inp);
  const mk = (label, sub, pose) => {
    const el = choice(label, b.pose === pose ? "Current" : sub, () => { api.closeModal(); b.setPose(pose); });
    if (b.pose === pose) el.style.outline = "3px solid #22c55e";
    return el;
  };
  body.appendChild(mk("Sit", "Stays where it is", "sit"));
  body.appendChild(mk("Stand", "Follows you around", "stand"));
  api.modal({ title: b.name || "Cat", subtitle: b.sleeping ? "Sleeping" : b.pose === "stand" ? "Standing, following you" : "Sitting", body, buttons: [] });
};
