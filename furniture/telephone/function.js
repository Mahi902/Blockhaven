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
// Desk Phone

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

const TONES = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], "*": [941, 1209], 0: [941, 1336], "#": [941, 1477] };
const midi = f => Math.round(69 + 12 * Math.log2(f / 440));
export default api => {
  const { h, button } = api.ui;
  let num = "", ringing = 0;
  setStage(api, 1);
  api.sound("click");
  const readout = h("div", { style: "font:800 26px monospace;text-align:center;padding:10px;background:#0f172a;color:#8fe7a5;border-radius:12px;margin-bottom:8px;min-height:40px;" }, " ");
  const show = t => { readout.textContent = t || " "; };
  const key = k => { if (ringing || num.length >= 14) return; num += k; show(num); const t = TONES[k]; if (t) api.note(midi(t[0]), 0.12, 0.5); };
  const call = () => {
    if (!num || ringing) return;
    ringing = 1; show("Calling " + num);
    let n = 0;
    const ring = () => {
      if (!ringing) return;
      if (n++ >= 4) { show("No answer"); ringing = 0; return; }
      api.sound("good"); api.note(76, 0.3, 0.6); api.after(350, () => api.note(81, 0.3, 0.6));
      api.after(1800, ring);
    };
    ring();
  };
  const pad = h("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;" }, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map(k => h("button", { style: "padding:14px;font:800 20px sans-serif;border:3px solid #0f172a;border-radius:12px;background:#fff;", onclick: () => key(k) }, k)));
  api.modal({ title: "Desk Phone", subtitle: "Handset off the hook.", body: h("div", {}, [readout, pad]), onClose: () => { ringing = 0; if (api.exists()) setStage(api, 0); }, buttons: [
    { label: "Call", kind: "green", onClick: () => { call(); return false; } },
    { label: "Clear", kind: "blue", onClick: () => { if (!ringing) { num = ""; show(""); } return false; } },
    { label: "Hang up", kind: "blue", onClick: () => { api.sound("switch"); api.closeModal(); } },
  ] });
};
