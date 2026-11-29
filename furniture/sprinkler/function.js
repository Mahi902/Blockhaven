// A garden sprinkler: off / low / medium / high, as a single rotating jet or a full ring of water on every side.
// While it runs the water is drawn by fx.js, and walking toward its centre through the spray is slowed (player.js sprayDrag).
// The setting is saved with the room.
const SPEEDS = ["Off", "Low", "Medium", "High"];
const REACH = ["", "about 1 tile", "about 2 tiles", "about 2 tiles and more"];
const LINES = ["The sprinkler hisses and stops.", "A gentle shower.", "A steady spray.", "Full blast!"];

export default api => {
  const { h, choice } = api.ui;
  const sp = api.state.speed | 0, mode = api.state.mode === "ring" ? "ring" : "jet";
  const set = (speed, m) => () => {
    api.state.speed = speed; api.state.mode = m;
    api.sound(speed ? "switch" : "click");
    api.closeModal();
    api.say(LINES[speed]);
  };
  const rows = [choice("Off", sp ? "Turn the water off" : "Current setting", set(0, mode))];
  for (const [m, name, what] of [["jet", "Rotating jet", "One line of water sweeping around in a circle"], ["ring", "Full ring", "Water on every side at once"]]) {
    for (let s = 1; s <= 3; s++) {
      rows.push(choice(name + ": " + SPEEDS[s], sp === s && mode === m ? "Current setting" : what + ", reaches " + REACH[s], set(s, m)));
    }
  }
  api.modal({ title: "Sprinkler", subtitle: sp ? (mode === "ring" ? "Full ring, " : "Rotating jet, ") + SPEEDS[sp].toLowerCase() : "The sprinkler is off", body: h("div", { class: "bh-list" }, rows) });
};
