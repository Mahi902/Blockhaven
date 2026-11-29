// Dishwasher: pick a cycle, the spray arm whirls behind the glass (see fx.js), then use it again to unload the clean dishes.
const CYCLES = [
  ["Eco", "18 seconds, 12 dishes", 18000, 12, "Gentle on water and power."],
  ["Normal", "28 seconds, 20 dishes", 28000, 20, "Everything is spotless."],
  ["Intensive", "45 seconds, 30 dishes", 45000, 30, "Even the burnt-on lasagne gave up."],
  ["Quick rinse", "8 seconds, 6 dishes", 8000, 6, "A fast rinse. Good enough."],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, J = st.dw, total = st.clean || 0;
  if (J) {
    const left = J.start + J.dur - Date.now();
    if (left > 0) {
      const body = h("div", { class: "bh-list" }, [
        choice("Keep washing", api.fmtTime(left) + " left", () => { api.closeModal(); api.sound("switch"); }),
        choice("Cancel the cycle", "Stops now, nothing gets cleaned", () => {
          api.closeModal(); st.dw = null; api.glow(null); api.sound("door"); api.say("Cycle cancelled. The dishes stay dirty."); api.save();
        }),
      ]);
      api.modal({ title: "Dishwasher", subtitle: J.name + " cycle is running", body });
      return;
    }
    st.dw = null; st.clean = total + J.dishes; api.glow(null);
    api.sound("good"); api.say(J.line + " (" + st.clean + " dishes cleaned in total)"); api.save();
    return;
  }
  const body = h("div", { class: "bh-list" }, CYCLES.map(([t, sub, ms, dishes, line]) => choice(t, sub, () => {
    api.closeModal();
    st.dw = { start: Date.now(), dur: ms, name: t, dishes, line };
    api.glow("#8cc8ff", 2, ms);
    api.sound("switch"); api.say(t + " cycle started.");
    api.after(ms, () => { if (api.exists() && st.dw) { api.sound("good"); api.say("Dishwasher finished. Ding!"); } });
    api.save();
  })));
  api.modal({ title: "Dishwasher", subtitle: total ? "Dishes cleaned so far: " + total : "Pick a cycle", body });
};
