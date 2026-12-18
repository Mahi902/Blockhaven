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
// Globe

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

const PLACES = [["Japan", "Tokyo", "Asia"], ["Egypt", "Cairo", "Africa"], ["Bangladesh", "Dhaka", "Asia"], ["Iceland", "Reykjavik", "Europe"], ["Brazil", "Brasilia", "South America"], ["Canada", "Ottawa", "North America"], ["Australia", "Canberra", "Oceania"], ["Kenya", "Nairobi", "Africa"], ["Peru", "Lima", "South America"], ["Norway", "Oslo", "Europe"], ["India", "New Delhi", "Asia"], ["Mexico", "Mexico City", "North America"], ["Turkey", "Ankara", "Asia and Europe"], ["New Zealand", "Wellington", "Oceania"], ["Morocco", "Rabat", "Africa"], ["Chile", "Santiago", "South America"], ["Thailand", "Bangkok", "Asia"], ["Italy", "Rome", "Europe"], ["Argentina", "Buenos Aires", "South America"], ["Vietnam", "Hanoi", "Asia"]];
export default api => spin(api);
function spin(api) {
  api.sound("click");
  api.lock(Object.assign({ ms: 1500, anim: "scrub" }, face(api)));
  setStage(api, 1);
  api.after(750, () => { if (api.exists()) setStage(api, 2); });
  api.after(1500, () => {
    if (!api.exists()) return;
    const p = PLACES[Math.floor(Math.random() * PLACES.length)];
    api.state.last = p; setStage(api, 0); api.sound("good");
    const { h } = api.ui;
    api.modal({ title: p[0], subtitle: p[2], body: h("div", { class: "bh-list" }, [h("p", { class: "bh-text" }, "Capital: " + p[1])]), buttons: [{ label: "Spin again", kind: "green", onClick: () => { api.closeModal(); spin(api); } }, { label: "Done", kind: "blue", onClick: () => api.closeModal() }] });
  });
}
