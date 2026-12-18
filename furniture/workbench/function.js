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
// Workbench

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

const face = api => ({ face: api.itemPos });
const setStage = (api, stage) => { api.state._t = Date.now(); if (stage) api.state.stage = stage; else delete api.state.stage; api.save(); };
const field = (api, tag, props) => {
  const el = api.ui.h(tag, Object.assign({ style: "width:100%;box-sizing:border-box;padding:10px;font:600 15px sans-serif;border:3px solid #0f172a;border-radius:12px;margin-bottom:8px;" }, props));
  el.addEventListener("keydown", e => e.stopPropagation());
  el.addEventListener("keyup", e => e.stopPropagation());
  return el;
};

export default api => {
  const st = api.state, s = st.stage | 0;
  menu(api, "Workbench", ["Bare bench.", "Boards cut and ready.", "A birdhouse sits on the bench."][s], [
    s === 0 ? ["Saw some boards", "Takes a few seconds", () => {
      api.sound("click"); api.lock(Object.assign({ ms: 3000, anim: "scrub" }, face(api)));
      for (let i = 1; i <= 5; i++) api.after(i * 550, () => api.sound("wood"));
      api.after(3000, () => { if (api.exists()) setStage(api, 1); });
    }] : null,
    s === 1 ? ["Assemble a birdhouse", "Nail the boards together", () => {
      api.sound("click"); api.lock(Object.assign({ ms: 3200, anim: "scrub" }, face(api)));
      for (let i = 1; i <= 6; i++) api.after(i * 500, () => api.sound("wood"));
      api.after(3200, () => { if (api.exists()) { setStage(api, 2); api.sound("good"); } });
    }] : null,
    s > 0 ? ["Clear the bench", "Sweep it off", () => { api.sound("switch"); api.lock(Object.assign({ ms: 1200, anim: "scrub" }, face(api))); api.after(1200, () => { if (api.exists()) setStage(api, 0); }); }] : null,
  ]);
};
