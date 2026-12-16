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
// Whiteboard: draw on it with mouse or finger. The drawing is saved with the piece.
const PENS = [["Black", "#1d1f24"], ["Red", "#e03c3c"], ["Blue", "#3166e0"], ["Green", "#2fa953"], ["Orange", "#f28a2e"], ["Eraser", "#ffffff"]];
const W = 480, H = 320;

export default api => {
  const { h } = api.ui;
  const cv = h("canvas", {});
  cv.width = W; cv.height = H;
  cv.style.cssText = "width:100%;aspect-ratio:3/2;background:#fff;border:3px solid #8b8f96;border-radius:8px;touch-action:none;cursor:crosshair";
  const g = cv.getContext("2d");
  const blank = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); };
  blank();
  if (api.state.art) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0); im.src = api.state.art; }

  let color = PENS[0][1], size = 4, last = null;
  const keep = () => {
    api.state.art = cv.toDataURL("image/webp", 0.6);
    api.state.stage = 2; api.save();
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const stroke = (a, b) => {
    g.strokeStyle = color; g.lineWidth = color === "#ffffff" ? size * 4 : size; g.lineCap = "round";
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  };
  cv.addEventListener("pointerdown", e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); last = pos(e); stroke(last, last); });
  cv.addEventListener("pointermove", e => { if (!last) return; const p = pos(e); stroke(last, p); last = p; });
  const end = () => { if (!last) return; last = null; keep(); };
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointercancel", end);

  const btn = (label, fn, col) => {
    const b = h("button", {}, label);
    b.type = "button";
    b.style.cssText = "padding:6px 10px;border-radius:8px;border:2px solid #8b8f96;background:#fff;font:inherit;cursor:pointer;color:" + (col && col !== "#ffffff" ? col : "#1d1f24");
    b.addEventListener("click", () => fn(b));
    return b;
  };
  const row = kids => { const r = h("div", {}, kids); r.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"; return r; };
  const pens = PENS.map(([n, c]) => btn(n, b => { color = c; pens.forEach(x => x.style.borderColor = "#8b8f96"); b.style.borderColor = "#f6b93c"; }, c));
  pens[0].style.borderColor = "#f6b93c";
  const sizes = [["Thin", 2], ["Medium", 4], ["Thick", 10]].map(([n, v]) => btn(n, () => { size = v; }));
  sizes.push(btn("Clear board", () => { blank(); delete api.state.art; delete api.state.stage; api.sound("switch"); api.save(); }));

  api.modal({ title: "Whiteboard", subtitle: "Draw with your mouse or finger. It saves by itself.", body: h("div", {}, [cv, row(pens), row(sizes)]) });
};
