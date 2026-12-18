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
// Filing Cabinet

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

const NAMES = ["Top drawer", "Middle drawer", "Bottom drawer"];
export default api => {
  const { h } = api.ui, open = api.state.stage | 0;
  if (!open) {
    menu(api, "Filing Cabinet", "All drawers shut.", NAMES.map((n, i) => ["Open the " + n.toLowerCase(), (api.state.notes && api.state.notes[i]) ? "Has notes" : "Empty", () => {
      api.sound("click"); api.lock(Object.assign({ ms: 900, anim: "scrub" }, face(api))); api.after(900, () => { if (api.exists()) { setStage(api, i + 1); showDrawer(api, i); } });
    }]));
    return;
  }
  showDrawer(api, open - 1);
};
function showDrawer(api, i) {
  const { h } = api.ui, notes = api.state.notes || (api.state.notes = ["", "", ""]);
  const box = field(api, "textarea", { rows: 7, maxlength: 600, placeholder: "Write a note to file away" }); box.value = notes[i] || "";
  box.addEventListener("input", () => { notes[i] = box.value; api.save(); });
  api.modal({ title: NAMES[i], subtitle: "Notes you put here stay in the drawer.", body: h("div", {}, [box]), buttons: [
    { label: "Close the drawer", kind: "blue", onClick: () => { api.closeModal(); api.sound("switch"); setStage(api, 0); } },
    ...[0, 1, 2].filter(n => n !== i).map(n => ({ label: NAMES[n], kind: "green", onClick: () => { api.closeModal(); api.sound("click"); setStage(api, n + 1); showDrawer(api, n); } })),
  ] });
}
