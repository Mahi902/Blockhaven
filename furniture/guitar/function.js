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
// Guitar: plays real notes, animates while playing.
const SONGS = [["Campfire chords", 480, [[48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [53, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [53, 57, 60, 65], [48, 55, 60, 64]], "Sing along!"], ["Twinkle", 300, [60, 60, 67, 67, 69, 69, 67, null, 65, 65, 64, 64, 62, 62, 60], "Little star..."], ["One big strum", 100, [48, 52, 55, 60, 64, 67], "Braaang!"]];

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
    
    api.save(); api.after(ms, () => step(i + 1));
  };
  step(0);
}

export default api => {
  const { h, choice } = api.ui;
  const rows = SONGS.map(s => choice(s[0], "Play", () => perform(api, s)));
  rows.push(choice("Stop", "Quiet please", () => { api.state._run = (api.state._run || 0) + 1; delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.closeModal(); api.save(); }));
  api.modal({ title: "Guitar", subtitle: "Strum chords or play a tune.", body: h("div", { class: "bh-list" }, rows) });
};
