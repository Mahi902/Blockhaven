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
// Drum Kit: plays real notes, animates while playing.
const SONGS = [["Rock beat", 220, [36, [84], 38, 84, 36, 36, 38, 84, 36, [84], 38, 84, 36, 36, 38, 84], "Boom, tss, bap!"], ["Drum solo", 110, [36, 50, 48, 45, 38, 38, 36, 50, 48, 45, 38, 84, 36, 36, 38, [36, 84]], "Ba-dum tss!"], ["One hit", 100, [38], "Bap."]];

function perform(api, [, ms, notes, line]) {
  api.closeModal();
  if (!api.soundOn) return api.say("I can't hear it - sound is off.");
  const run = (api.state._run || 0) + 1;
  api.state._run = run; api.say(line);
  const step = i => {
    if (!api.exists() || api.state._run !== run) return;
    if (i >= notes.length) { delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.save(); return; }
    [].concat(notes[i] ?? []).forEach(m => api.note(m, m >= 80 ? 0.07 : 0.22, m >= 80 ? 0.4 : 1.4));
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
  api.modal({ title: "Drum Kit", subtitle: "Kick, snare and a little solo.", body: h("div", { class: "bh-list" }, rows) });
};
