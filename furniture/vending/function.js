// Vending machine: pick a drink, it drops into the tray (see fx.js), use it again to take it.
const ITEMS = [
  ["Cola", "Fizzy and cold", "#e0524a", "Ice cold cola. Refreshing!"],
  ["Lemon Soda", "Zesty and bright", "#f2c230", "Tangy lemon soda."],
  ["Blue Raspberry", "Very blue", "#4fb0e8", "Sweet, and a little too blue."],
  ["Lime Fizz", "Crisp and green", "#7bc74d", "Crisp lime fizz."],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, V = st.vend;
  if (V) {
    const left = V.start + 1800 - Date.now();
    if (left > 0) { api.say("It's still dropping..."); return; }
    st.vend = null; api.sound("good"); api.say(V.line); api.save(); return;
  }
  const body = h("div", { class: "bh-list" }, ITEMS.map(([t, sub, col, line]) => choice(t, sub, () => {
    api.closeModal();
    st.vend = { start: Date.now(), col, line };
    api.sound("switch"); api.say("Bzzzt... one " + t.toLowerCase() + " coming up.");
    api.after(1800, () => { if (api.exists() && st.vend) { api.sound("good"); api.say("Your drink dropped into the tray."); } });
    api.save();
  })));
  api.modal({ title: "Vending Machine", subtitle: "Pick a drink", body });
};
