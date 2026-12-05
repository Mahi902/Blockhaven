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
// Telescope: pick an object in the sky, look through the eyepiece (a live canvas drawn in code, nothing to download),
// zoom with the buttons and drag to move the view. Every object you view for the first time is logged on the telescope.
const S = 300;
const TARGETS = [
  ["moon", "The Moon", "Craters and dark seas", "Every crater has a name. Somebody had to name them all."],
  ["saturn", "Saturn", "The ringed planet", "The rings are real, and they are made of ice."],
  ["jupiter", "Jupiter", "Banded giant with four moons", "That red storm has been raging for centuries."],
  ["orion", "Orion Nebula", "A glowing star nursery", "New stars are being born right in front of you."],
  ["andromeda", "Andromeda Galaxy", "Our neighbour, far away", "That light left 2.5 million years ago."],
  ["pleiades", "Pleiades", "The Seven Sisters cluster", "Seven bright blue stars, and many more hiding."],
];
const rng = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace("A", a)); g.addColorStop(1, col.replace("A", 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function stars(c, t, px, py) {
  for (let i = 0; i < 110; i++) {
    const x = (((rng(i) * S + t * 2 + px * 0.3) % S) + S) % S, y = (((rng(i + 500) * S + py * 0.3) % S) + S) % S;
    c.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5 + i))})`;
    c.beginPath(); c.arc(x, y, 0.4 + rng(i + 900) * 1.1, 0, 7); c.fill();
  }
}
const OBJ = {
  moon(c, t, z) {
    const R = 78 * z, g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
    g.addColorStop(0, "#f4f1e6"); g.addColorStop(1, "#8f8d86"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
    c.fillStyle = "rgba(80,80,88,.42)";
    [[-0.3, -0.2, 0.3, 0.2], [0.15, -0.35, 0.22, 0.16], [0.2, 0.2, 0.34, 0.2], [-0.35, 0.25, 0.16, 0.12]].forEach(([x, y, a, b]) => { c.beginPath(); c.ellipse(x * R, y * R, a * R, b * R, 0.5, 0, 7); c.fill(); });
    [[0.3, 0.25, 0.12], [-0.35, 0.3, 0.1], [0.05, 0.5, 0.08], [0.45, -0.15, 0.07], [-0.1, -0.55, 0.09], [-0.55, -0.1, 0.07]].forEach(([x, y, r]) => {
      c.fillStyle = "rgba(0,0,0,.14)"; c.beginPath(); c.arc(x * R, y * R, r * R, 0, 7); c.fill();
      c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 1; c.stroke();
    });
    c.fillStyle = "rgba(0,0,12,.82)"; c.beginPath(); c.arc(-R * (1.35 + 0.1 * Math.sin(t * 0.2)), 0, R, 0, 7); c.fill();
    c.restore();
  },
  saturn(c, t, z) {
    c.save(); c.rotate(-0.35);
    const ring = (a0, a1) => [[58, 0.8], [64, 0.55], [74, 0.8], [80, 0.45]].forEach(([r, a]) => {
      c.strokeStyle = `rgba(214,190,140,${a})`; c.lineWidth = 6 * z; c.beginPath(); c.ellipse(0, 0, r * z, r * 0.26 * z, 0, a0, a1); c.stroke();
    });
    ring(Math.PI, Math.PI * 2);
    const R = 34 * z; c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
    ["#e6cf9a", "#d1b479", "#ecd9aa", "#c9a96c", "#e2c78d", "#d8bd82"].forEach((col, i) => { c.fillStyle = col; c.fillRect(-R, -R + i * R / 3, R * 2, R / 3 + 1); });
    const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.2, 0, 0, R * 1.05); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
    c.restore(); ring(0, Math.PI); c.restore();
  },
  jupiter(c, t, z) {
    const R = 46 * z; c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
    const cols = ["#e8d2b0", "#c9a074", "#efe0c6", "#b98a5e", "#e6cfa8", "#c49468", "#ead8b8", "#b58557", "#e2c9a0"];
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(-R, -R + i * (R * 2) / 9, R * 2, (R * 2) / 9 + 1); });
    c.fillStyle = "#b9503a"; c.strokeStyle = "rgba(255,220,200,.5)"; c.beginPath(); c.ellipse(R * 0.28, R * 0.3, R * 0.22, R * 0.13, 0, 0, 7); c.fill(); c.stroke();
    const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.2, 0, 0, R * 1.05); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)"); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
    c.restore();
    for (let k = 0; k < 4; k++) {
      const a = t * (0.5 / (k + 1)) + k * 1.7, x = Math.cos(a) * (R + (34 + k * 30) * z * 0.9), y = Math.sin(a) * 4 * z;
      if (Math.sin(a) < 0 && Math.abs(x) < R) continue;
      glow(c, x, y, 7 * z, "rgba(255,255,255,A)", 0.7); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 2 * z, 0, 7); c.fill();
    }
  },
  orion(c, t, z) {
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const a = rng(i) * 6.283, d = rng(i + 40) * 80 * z, col = ["rgba(255,110,180,A)", "rgba(100,160,255,A)", "rgba(190,110,255,A)"][i % 3];
      glow(c, Math.cos(a) * d, Math.sin(a) * d * 0.8, (28 + rng(i + 80) * 36) * z, col, 0.12 + 0.1 * Math.sin(t * 0.6 + i));
    }
    glow(c, 0, 0, 34 * z, "rgba(255,230,240,A)", 0.55);
    c.globalCompositeOperation = "source-over";
    [[-6, -4], [5, -3], [-3, 5], [6, 6]].forEach(([x, y], i) => { c.fillStyle = "#d8e8ff"; c.beginPath(); c.arc(x * z, y * z, 1.6 * z, 0, 7); c.fill(); });
  },
  andromeda(c, t, z) {
    c.save(); c.rotate(-0.6); c.scale(1, 0.38);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 125 * z);
    g.addColorStop(0, "#fff4d6"); g.addColorStop(0.15, "#e7c98c"); g.addColorStop(0.5, "rgba(150,150,220,.35)"); g.addColorStop(1, "rgba(100,100,200,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 125 * z, 0, 7); c.fill();
    c.strokeStyle = "rgba(30,20,10,.38)"; c.lineWidth = 3 * z;
    [42, 62].forEach(r => { c.beginPath(); c.arc(0, 0, r * z, 0.4, 5.6); c.stroke(); });
    c.restore();
    glow(c, 62 * z, -38 * z, 12 * z, "rgba(230,215,180,A)", 0.7);
  },
  pleiades(c, t, z) {
    glow(c, 0, 0, 90 * z, "rgba(110,160,255,A)", 0.12);
    [[-60, -20, 5], [-25, -45, 4], [10, -10, 6], [35, 25, 4.5], [-20, 30, 4], [60, -35, 3.5], [-70, 40, 3]].forEach(([x, y, r], i) => {
      glow(c, x * z, y * z, r * 6 * z, "rgba(156,200,255,A)", 0.55 + 0.1 * Math.sin(t * 2 + i));
      c.fillStyle = "#fff"; c.beginPath(); c.arc(x * z, y * z, r * 0.45 * z, 0, 7); c.fill();
    });
  },
};
/** Draws one eyepiece view into a 2D context (S x S units). Exported so the screenshot tool can render it too. */
export function drawSky(c, id, t, z = 1, px = 0, py = 0) {
  c.fillStyle = "#05060c"; c.fillRect(0, 0, S, S);
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 6, 0, 7); c.clip();
  c.fillStyle = "#02030a"; c.fillRect(0, 0, S, S);
  stars(c, t, px, py);
  c.save(); c.translate(S / 2 + px, S / 2 + py); (OBJ[id] || OBJ.moon)(c, t, z); c.restore();
  const v = c.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = v; c.fillRect(0, 0, S, S);
  c.restore();
  c.strokeStyle = "#1b1f2e"; c.lineWidth = 6; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.stroke();
}

function open(api) {
  const { h, choice } = api.ui;
  const seen = api.state.seen || [];
  const rows = TARGETS.map(([id, name, sub]) => choice(name, (seen.includes(id) ? "Observed - " : "") + sub, () => view(api, id)));
  api.modal({ title: "Telescope", subtitle: "Objects observed: " + seen.length + " of " + TARGETS.length, body: h("div", { class: "bh-list" }, rows) });
}
function view(api, id) {
  const { h, button } = api.ui;
  const T = TARGETS.find(x => x[0] === id), st = api.state;
  let z = 1, px = 0, py = 0, raf = 0, stopped = false, drag = null;
  const canvas = h("canvas", { width: S * 2, height: S * 2, style: { width: "100%", maxWidth: "320px", display: "block", margin: "0 auto", borderRadius: "50%", touchAction: "none", cursor: "grab" } });
  const c = canvas.getContext("2d"); c.scale(2, 2);
  const t0 = performance.now();
  const loop = () => { if (stopped) return; drawSky(c, id, (performance.now() - t0) / 1000, z, px, py); raf = requestAnimationFrame(loop); };
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, px, py }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (!drag) return; const k = S / canvas.getBoundingClientRect().width; px = Math.max(-120, Math.min(120, drag.px + (e.clientX - drag.x) * k)); py = Math.max(-120, Math.min(120, drag.py + (e.clientY - drag.y) * k)); });
  canvas.addEventListener("pointerup", () => { drag = null; });
  const zoom = d => { z = Math.max(0.6, Math.min(2.2, Math.round((z + d) * 10) / 10)); api.sound("switch"); };
  const bar = h("div", { style: { display: "flex", gap: "8px", justifyContent: "center", marginTop: "12px" } }, [
    button("Zoom out", { small: true, kind: "blue", onClick: () => zoom(-0.4) }),
    button("Zoom in", { small: true, kind: "blue", onClick: () => zoom(0.4) }),
    button("Back", { small: true, kind: "red", onClick: () => open(api) }),
  ]);
  api.modal({ title: T[1], subtitle: T[2] + " - drag to move the view", body: h("div", {}, canvas, bar, h("p", { class: "bh-text", style: { textAlign: "center", marginTop: "10px" } }, T[3])), onClose: () => { stopped = true; cancelAnimationFrame(raf); } });
  raf = requestAnimationFrame(loop);
  if (!(st.seen || []).includes(id)) { st.seen = (st.seen || []).concat(id); api.save(); api.sound("good"); api.say("New object logged: " + T[1] + " (" + st.seen.length + "/" + TARGETS.length + ")"); }
}
export default api => open(api);
