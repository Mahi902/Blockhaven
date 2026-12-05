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
// Weight bench: pick a set, you lie back on the bench and the barbell rises and falls (see fx.js).
// Press E (or move) to rack the bar: the reps you managed are added to the bench's running total.
const SETS = [
  ["Warm-up", "20 kg, quick easy reps", 2000, "Light work. Nice and smooth."],
  ["Working set", "60 kg, steady reps", 2600, "Press! Control it on the way down."],
  ["Heavy set", "100 kg, slow and grinding", 4000, "Huge weight... do not drop it on your face!"],
];
const sessions = new Map();   // item id -> { t0, per } (kept out of the saved room on purpose)
export default api => {
  const { h, choice } = api.ui;
  const id = api.item.id, reps = api.state.reps || 0;
  const body = h("div", { class: "bh-list" }, SETS.map(([t, sub, per, line]) => choice(t, sub, () => {
    api.closeModal();
    api.lie();
    const now = Date.now();
    api.state._lift = { start: now, per };
    sessions.set(id, { t0: now, per });
    api.sound("switch");
    api.say(t + " started. " + line + " (E to rack the bar)");
  })));
  api.modal({ title: "Weight Bench", subtitle: reps ? "Reps so far: " + reps : "Pick a set", body });
};
// Called when the player gets up (E, a move key, or clicking away).
export function leave(api) {
  api.state._lift = null;
  const s = sessions.get(api.item.id);
  if (!s) return;
  sessions.delete(api.item.id);
  const gained = Math.floor((Date.now() - s.t0) / s.per);
  api.state.reps = (api.state.reps || 0) + gained;
  api.sound(gained > 0 ? "good" : "switch");
  api.say(gained > 0 ? "Bar racked. +" + gained + " reps (" + api.state.reps + " total)" : "Not even one rep. The bar is racked.");
}
