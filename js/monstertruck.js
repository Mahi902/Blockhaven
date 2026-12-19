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
// Blockhaven - the Rhino Rampage monster truck. The body is the picture furniture/monstertruck/<colour>.svg (tools/gen_monstertruck.py, from tools/monstertruck_art.svg);
// doors, tailgate, lights, hazards, nitro flames, exhaust smoke and the suspension bounce are drawn live on top. Its handling numbers are TRUCK in js/npcx.js.
// Overlays are drawn in the artwork's own coordinates (380 x 540, nose at the top), so they line up with the picture exactly.
const S = 192 / 540;   // art pixels -> game pixels
const imgs = new Map();
function truckImg(name) {
  let im = imgs.get(name);
  if (!im) { im = new Image(); im.src = 'furniture/monstertruck/' + encodeURIComponent(name) + '.svg'; imgs.set(name, im); }
  return im;
}
function rgb(hex) { const n = parseInt(String(hex).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(hex, f) { const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); const [r, g, b] = rgb(hex); return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')'; }
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const glow = (c, x, y, r, rgba) => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba); g.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
/** o = { img (the body picture), da: [left, right door 0-1], tra: tailgate 0-1, lights, hz, bob: -1..1, now } */
export function drawMonster(c, b, col, o = {}) {
  const da = o.da || [0, 0], tra = o.tra || 0, lights = !!o.lights, flash = o.hz ? Math.floor((o.now || 0) / 380) % 2 : 0, bob = o.bob || 0, img = o.img;
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(b.x, b.y + 10, 90, 66, b.ang, 0, 7); c.fill();
  c.save(); c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  if (lights) {   // two wide beams from the headlights
    for (const sy of [-1, 1]) { const g = c.createRadialGradient(74, sy * 23, 6, 74, sy * 23, 260); g.addColorStop(0, 'rgba(255,248,210,.42)'); g.addColorStop(1, 'rgba(255,248,210,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(74, sy * 30); c.lineTo(310, sy * 110); c.lineTo(310, sy * 10); c.lineTo(74, sy * 16); c.closePath(); c.fill(); }
  }
  // the truck picture (nose is the bottom of the picture, so turn it onto +x), bouncing on its suspension
  c.save(); c.rotate(-Math.PI / 2); const sc = 1 + bob * 0.012; c.scale(sc, sc);
  if (img && (img.naturalWidth || img.width)) c.drawImage(img, -72, -96, 144, 192);
  c.restore();
  // everything else is drawn in art coordinates
  c.rotate(-Math.PI / 2); c.scale(-S, -S); c.translate(-190, -270);
  const dark = '#0a0b0e', body = col;
  for (const s of [-1, 1]) {   // cab doors swing out on front hinges
    const a = Math.max(0, Math.min(1, da[s < 0 ? 0 : 1])); if (a < 0.02) continue;
    const th = a * 1.15, hx = 190 + s * 80, hy = 206, L = 112, tx = hx + s * L * Math.sin(th), ty = hy + L * Math.cos(th);
    c.fillStyle = 'rgba(6,7,9,' + Math.min(1, a * 3) * 0.92 + ')'; rr(c, s < 0 ? 102 : 254, 202, 24, 120, 5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 18; c.beginPath(); c.moveTo(hx + 8, hy + 10); c.lineTo(tx + 8, ty + 10); c.stroke();
    c.strokeStyle = dark; c.lineWidth = 17; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = body; c.lineWidth = 12; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = 'rgba(25,45,70,.88)'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + s * 14 * Math.sin(th), hy + 14 * Math.cos(th)); c.lineTo(hx + s * (L - 18) * Math.sin(th), hy + (L - 18) * Math.cos(th)); c.stroke();
  }
  if (tra > 0.02) { const h = 92 * tra; c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, 134, 470, 120, h + 6, 8); c.fill(); c.fillStyle = shade(body, -0.3); c.strokeStyle = dark; c.lineWidth = 3; rr(c, 130, 466, 120, h, 8); c.fill(); c.stroke(); }   // tailgate drops out the back
  if (lights) {
    for (const x of [126, 254]) glow(c, x, 64, 62, 'rgba(255,255,225,.8)');
    c.fillStyle = 'rgba(255,246,200,.85)'; rr(c, 138, 219, 104, 6, 3); c.fill(); glow(c, 190, 222, 70, 'rgba(255,246,200,.3)');
    c.fillStyle = 'rgba(255,246,200,.9)'; for (const x of [148, 172, 194, 218]) { rr(c, x, 331, 14, 6, 2); c.fill(); } glow(c, 190, 334, 62, 'rgba(255,246,200,.3)');
  }
  const tl = b.brk ? 0.6 : lights ? 0.28 : 0;
  if (tl) for (const x of [121, 259]) { glow(c, x, 462, 52, 'rgba(255,40,40,' + tl + ')'); if (b.brk) { c.fillStyle = '#ff2a2a'; rr(c, x - 9, 456, 18, 6, 2); c.fill(); } }
  if (flash) for (const [hx, hy] of [[100, 74], [280, 74], [104, 456], [276, 456]]) { c.fillStyle = 'rgba(255,162,26,.4)'; c.beginPath(); c.arc(hx, hy, 24, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 8, 0, 7); c.fill(); }
  if (b.bst) for (const x of [158, 222]) {   // nitro: twin flames out of the back
    const f = 110 + Math.random() * 90; glow(c, x, 488, 50, 'rgba(255,120,30,.55)');
    c.fillStyle = 'rgba(255,110,20,.9)'; c.beginPath(); c.moveTo(x - 16, 482); c.quadraticCurveTo(x - 10, 482 + f * .55, x, 482 + f); c.quadraticCurveTo(x + 10, 482 + f * .55, x + 16, 482); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,214,70,.95)'; c.beginPath(); c.moveTo(x - 9, 482); c.quadraticCurveTo(x - 6, 482 + f * .4, x, 482 + f * .68); c.quadraticCurveTo(x + 6, 482 + f * .4, x + 9, 482); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,215,255,.95)'; c.beginPath(); c.moveTo(x - 4, 482); c.lineTo(x, 482 + f * .34); c.lineTo(x + 4, 482); c.closePath(); c.fill();
  }
  c.restore();
}
/** Live drawing in the game: exhaust smoke out the back, doors / tailgate eased open, suspension bounce, then the truck. */
export function drawMonsterLive(c, b, col) {
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.mda = b.mda || [0, 0];
  for (let i = 0; i < 2; i++) b.mda[i] += (((b.dr >> i) & 1) - b.mda[i]) * Math.min(1, dt * 5);
  b.mtra = (b.mtra || 0) + ((b.tr ? 1 : 0) - (b.mtra || 0)) * Math.min(1, dt * 4);
  const ca = Math.cos(b.ang), sa = Math.sin(b.ang);
  if (b.driver && Math.random() < (b.bst ? 0.9 : 0.22)) for (const sy of [-11, 11]) b.smk.push({ x: b.x - ca * 76 - sa * sy, y: b.y - sa * 76 + ca * sy, vx: -ca * (b.v || 0) * 0.12 - ca * 18 + (Math.random() - .5) * 24, vy: -sa * (b.v || 0) * 0.12 - sa * 18 + (Math.random() - .5) * 24, t: now, r: 3 + Math.random() * 3, k: b.bst ? 1 : 0 });
  b.smk = b.smk.filter(s => now - s.t < 1100); if (b.smk.length > 60) b.smk.splice(0, b.smk.length - 60);
  for (const s of b.smk) { const k = (now - s.t) / 1100; c.fillStyle = s.k ? 'rgba(25,25,28,' + (0.55 * (1 - k)).toFixed(2) + ')' : 'rgba(90,92,98,' + (0.4 * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k, s.y + s.vy * k, s.r * (1 + k * 2.2), 0, 7); c.fill(); }
  const bob = Math.sin((b.spin || 0) * 0.045) * Math.min(1, (b.v || 0) / 220);
  drawMonster(c, b, col, { img: truckImg(b.cn || 'white'), da: b.mda, tra: b.mtra, lights: !!b.lt, hz: !!b.hz, bob, now });
}
