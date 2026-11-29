// Printer: pick a job, the page slides out of the slot line by line (see fx.js), use it again to take the page.
const JOBS = [
  ["Document", "Black and white, 5 seconds", 5000, "text", "A crisp printed page."],
  ["Photo", "Full colour, 8 seconds", 8000, "photo", "A glossy photo. Frame it!"],
  ["Poster", "Big and bold, 7 seconds", 7000, "poster", "A bold poster. Wall space, anyone?"],
];
export default api => {
  const { h, choice } = api.ui;
  const st = api.state, J = st.job;
  if (J) {
    const left = J.start + J.dur - Date.now();
    if (left > 0) { api.say("Still printing... " + api.fmtTime(left) + " left."); api.sound("switch"); return; }
    st.job = null; api.sound("good"); api.say(J.line); api.save(); return;
  }
  const body = h("div", { class: "bh-list" }, JOBS.map(([t, sub, ms, kind, line]) => choice(t, sub, () => {
    api.closeModal();
    st.job = { start: Date.now(), dur: ms, kind, line };
    api.sound("switch"); api.say("Printing " + t.toLowerCase() + "...");
    api.after(ms, () => { if (api.exists() && st.job) { api.sound("good"); api.say("Printing finished."); } });
    api.save();
  })));
  api.modal({ title: "Printer", subtitle: "What are we printing?", body });
};
