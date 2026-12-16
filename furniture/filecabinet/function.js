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
const ACTS = [["Top drawer", 1, "Receipts. So many receipts.", "click", "🧾", 0], ["Middle drawer", 2, "A folder labelled DO NOT OPEN.", "click", "📁", 0], ["Bottom drawer", 3, "Emergency snacks! Jackpot.", "good", "🍫", 0], ["Close it", 0, "Tidy.", "switch", "", 0]];
const PLACES = ["Tokyo! Ramen time.", "Cairo! Pyramids ahead.", "Dhaka! Rickshaws and biryani.", "Iceland! Brr.", "Brazil! Samba!", "The middle of the ocean. Oops."];

export default api => {
  const { h, choice } = api.ui;
  const rows = ACTS.map(([label, stage, line, snd, emoji, ms]) => choice(label, "Do it", () => {
    api.closeModal(); api.sound(snd);
    const t = api.state._t = Date.now();
    if (stage) api.state.stage = stage; else delete api.state.stage;
    api.say(line === "SPIN" ? PLACES[Math.floor(Math.random() * PLACES.length)] : line);
    api.badge(emoji || null, { temp: true, ms: 2500 });
    if (ms) api.after(ms, () => { if (api.exists() && api.state._t === t) { delete api.state.stage; api.save(); } });
    api.save();
  }));
  api.modal({ title: "Filing Cabinet", subtitle: "Three drawers of important paper.", body: h("div", { class: "bh-list" }, rows) });
};
