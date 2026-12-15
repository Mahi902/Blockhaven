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
// Popcorn machine: pick a flavour, kernels pop inside the glass (see fx.js), then use it again to scoop a bucket.
const FLAVOURS = [
  ["Salted", "Classic, 6 seconds", 6000, "#fff3c4", "Perfectly salted. Movie night!"],
  ["Buttery", "Rich and golden, 7 seconds", 7000, "#ffe27a", "Buttery goodness."],
  ["Caramel", "Sweet and sticky, 8 seconds", 8000, "#e0a050", "Sweet caramel crunch."],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, P = st.pop;
  if (P) {
    const left = P.start + P.dur - Date.now();
    if (left > 0) { api.say("Still popping... " + api.fmtTime(left) + " left."); api.sound("switch"); return; }
    st.pop = null; api.sound("good"); api.say(P.line); api.save(); return;
  }
  const body = h("div", { class: "bh-list" }, FLAVOURS.map(([t, sub, ms, col, line]) => choice(t, sub, () => {
    api.closeModal();
    st.pop = { start: Date.now(), dur: ms, col, line };
    api.glow("#ffd27a", 1, ms);
    api.sound("switch"); api.say("Popping " + t.toLowerCase() + " popcorn...");
    api.after(ms, () => { if (api.exists() && st.pop) { api.sound("good"); api.say("Popcorn is ready."); api.survival && api.survival.eat(15); } });
    api.save();
  })));
  api.modal({ title: "Popcorn Machine", subtitle: "Pick a flavour", body });
};
