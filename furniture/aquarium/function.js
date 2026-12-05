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
// Feed the fish or toggle the tank light.
const LINES = ["The fish swarm up to eat.", "Bloop bloop. They look happy.", "One fish ate everything. Typical."];
export default api => {
  const { h, choice } = api.ui;
  const lit = !!api.state.lit;
  const body = h("div", { class: "bh-list" }, [
    choice("Feed the fish", "A pinch of flakes", () => {
      api.closeModal(); api.sound("snack"); api.say(LINES[Math.floor(Math.random() * LINES.length)]);
    }),
    choice(lit ? "Tank light off" : "Tank light on", "A soft blue glow", () => {
      api.state.lit = !lit; api.glow(lit ? null : "#6fd3ff", 3); api.sound("switch"); api.closeModal();
    }),
  ]);
  api.modal({ title: "Aquarium", subtitle: "Three happy fish", body });
};
