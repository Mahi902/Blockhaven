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
// A TV with real channels. Each has its own live-synthesised soundtrack and a flickering screen glow.
// Sandbox

const timed = (api, stage, ms, glow) => {
  const t = api.state._t = Date.now();
  if (stage) api.state.stage = stage; else delete api.state.stage;
  if (glow) api.glow(glow[0], glow[1], { ms, temp: true });
  api.save();
  if (stage && ms) api.after(ms, () => { if (api.exists() && api.state._t === t) { delete api.state.stage; api.save(); } });
};
const whileInside = (api, stage) => {
  const t = api.state._t = Date.now();
  api.state.stage = stage; api.save();
  const tick = () => {
    if (!api.exists()) return;
    if (api.inside) return api.after(400, tick);
    if (api.state._t === t) { delete api.state.stage; api.save(); }
  };
  api.after(1500, tick);
};
const menu = (api, title, subtitle, rows) => {
  const { h, choice } = api.ui;
  api.modal({ title, subtitle, body: h("div", { class: "bh-list" }, rows.filter(Boolean).map(([label, hint, fn]) => choice(label, hint, () => { api.closeModal(); fn(); }))) });
};

export default api => {
  const cur = api.state.stage | 0;
  menu(api, "Sandbox", "Currently " + ["smooth sand", "a dug hole", "a sandcastle"][cur] + ".", [
    ["Sit in the sand and play", "Dig, then build", () => {
      api.sit();
      let n = 0;
      const tick = () => {
        if (!api.exists() || !api.inside) return;
        n++; api.sound("click"); api.state._t = Date.now();
        if (n === 3) api.state.stage = 1;
        if (n === 9) api.state.stage = 2;
        api.save();
        if (n < 14) api.after(750, tick);
      };
      api.after(750, tick);
    }],
    cur ? ["Smooth the sand", "Rake it flat", () => { api.sound("click"); api.state._t = Date.now(); delete api.state.stage; api.save(); }] : null,
  ]);
};
