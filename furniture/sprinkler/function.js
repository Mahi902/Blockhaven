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
