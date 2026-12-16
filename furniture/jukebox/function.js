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
// Jukebox: plays real notes, animates while playing.
const SONGS = [["Diner swing", 240, [[48, 64], 67, [52, 69], 67, [53, 72], 69, [55, 67], 64, [48, 64], 67, [52, 69], 67, [53, 72], 69, [55, 67], 64, [48, 64], 67, [52, 69], 67, [53, 72], 69, [55, 67], 64], "Now this is a tune."], ["Slow dance", 520, [[48, 72], 76, [45, 72], 76, [41, 69], 72, [43, 71], 74], "May I have this dance?"], ["Dance party", 160, [[36, 72], 84, [36, 72], 79, [41, 77], 84, [43, 79], 83, [36, 72], 84, [36, 72], 79, [41, 77], 84, [43, 79], 83, [36, 72], 84, [36, 72], 79, [41, 77], 84, [43, 79], 83, [36, 72], 84, [36, 72], 79, [41, 77], 84, [43, 79], 83], "Dance break!"]];

function perform(api, [, ms, notes, line]) {
  api.closeModal();
  if (!api.soundOn) return api.say("I can't hear it - sound is off.");
  const run = (api.state._run || 0) + 1;
  api.state._run = run; api.say(line);
  const step = i => {
    if (!api.exists() || api.state._run !== run) return;
    if (i >= notes.length) { delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.save(); return; }
    [].concat(notes[i] ?? []).forEach(m => api.note(m, 1.4, 1));
    api.state.stage = i % 2 ? 0 : 1; api.state._t = Date.now();
    api.badge(i % 2 ? "\u{1F3B5}" : "\u{1F3B6}", { temp: true });
    api.glow(api.palette ? ['#ff4fa3', '#4fd2ff', '#ffe04f', '#7dff6b'][i % 4] : '#ffe04f', 3, { temp: true });
    api.save(); api.after(ms, () => step(i + 1));
  };
  step(0);
}

export default api => {
  const { h, choice } = api.ui;
  const rows = SONGS.map(s => choice(s[0], "Play", () => perform(api, s)));
  rows.push(choice("Stop", "Quiet please", () => { api.state._run = (api.state._run || 0) + 1; delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.closeModal(); api.save(); }));
  api.modal({ title: "Jukebox", subtitle: "Pick a record and the lights dance.", body: h("div", { class: "bh-list" }, rows) });
};
