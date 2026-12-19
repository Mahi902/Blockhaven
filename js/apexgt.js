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
// Blockhaven - the Apex GT supercar, seen from above (nose along +x, y to the right). An original design: no real-world badges or model shapes.
// Pure canvas drawing, no imports: js/npcx.js draws it live (drawApexLive) and tools/render_apexgt.mjs bakes the placement pictures furniture/apexgt/*.svg from the same code.
// Its handling numbers are APEX in js/npcx.js: a supercar, but deliberately slower than the Aeron Vantor.
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function shade(hex, f) {
  const n = parseInt(String(hex).slice(1), 16), r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return 'rgb(' + m(r) + ',' + m(g) + ',' + m(bl) + ')';
}
// body outline, left half nose -> tail; the right half is the mirror image
const HALF = [[98, -5], [96, -15], [86, -26], [68, -35], [53, -40], [38, -37], [22, -33], [0, -35], [-22, -40], [-50, -43], [-74, -42], [-90, -34], [-97, -21], [-97, 0]];
function bodyPath(c) {
  const P = HALF, M = P.map(([x, y]) => [x, -y]).reverse();
  const all = P.concat(M.slice(1));   // closed loop around the car
  c.beginPath(); c.moveTo((all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2);
  for (let i = 1; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
}
function flame(c, x, y, L, w) {   // a flame pointing backwards from an exhaust tip
  c.fillStyle = 'rgba(255,110,20,.85)'; c.beginPath(); c.moveTo(x, y - w); c.quadraticCurveTo(x - L * 0.55, y - w * 1.4, x - L, y); c.quadraticCurveTo(x - L * 0.55, y + w * 1.4, x, y + w); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,214,70,.95)'; c.beginPath(); c.moveTo(x, y - w * .62); c.quadraticCurveTo(x - L * 0.4, y - w * .8, x - L * 0.68, y); c.quadraticCurveTo(x - L * 0.4, y + w * .8, x, y + w * .62); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,215,255,.95)'; c.beginPath(); c.moveTo(x, y - w * .32); c.quadraticCurveTo(x - L * 0.22, y - w * .4, x - L * 0.36, y); c.quadraticCurveTo(x - L * 0.22, y + w * .4, x, y + w * .32); c.closePath(); c.fill();
}
export function drawApex(c, b, col, o = {}) {
  const dark = '#101216', da = o.da || [0, 0], lights = !!o.lights, tra = o.tra || 0, still = !!o.still, v = b.v || 0;
  const hi = shade(col, 0.32), lo = shade(col, -0.32), tip = [[-14, 'a'], [-6, 'b'], [6, 'c'], [14, 'd']];
  if (!still) { c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(b.x, b.y + 9, 98, 44, b.ang, 0, 7); c.fill(); }
  c.save(); c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  // headlight beams at night
  if (lights) {
    const g = c.createRadialGradient(92, 0, 6, 92, 0, 240); g.addColorStop(0, 'rgba(255,250,215,.42)'); g.addColorStop(1, 'rgba(255,250,215,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(90, -16); c.lineTo(300, -86); c.lineTo(300, 86); c.lineTo(90, 16); c.closePath(); c.fill();
  }
  if (b.bst) { const g = c.createRadialGradient(0, 0, 20, 0, 0, 115); g.addColorStop(0, 'rgba(90,200,255,.0)'); g.addColorStop(.75, 'rgba(90,200,255,.28)'); g.addColorStop(1, 'rgba(90,200,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 118, 62, 0, 0, 7); c.fill(); }
  // tyres (tread rolls with the car), brake discs glow when braking
  const roll = (((b.spin || 0) % 6) + 6) % 6;
  for (const [wx, wy, wl] of [[56, -40, 30], [56, 40, 30], [-58, -40, 32], [-58, 40, 32]]) {
    c.fillStyle = '#0b0c0f'; rr(c, wx - wl / 2, wy - 7.5, wl, 15, 5); c.fill();
    c.strokeStyle = '#272a31'; c.lineWidth = 1.3; c.beginPath();
    for (let x = -wl / 2 + 2 + roll; x < wl / 2 - 1; x += 6) { c.moveTo(wx + x, wy - 6); c.lineTo(wx + x, wy + 6); } c.stroke();
    c.fillStyle = '#4a4f5a'; rr(c, wx - wl / 2 + 3, wy + (wy < 0 ? -7.5 : 5.5), wl - 6, 2, 1); c.fill();   // sidewall rim edge
    if (b.brk) { c.fillStyle = 'rgba(255,90,40,.75)'; c.beginPath(); c.arc(wx, wy + (wy < 0 ? -5 : 5), 4, 0, 7); c.fill(); }
  }
  // body with a curved paint gradient
  const g = c.createLinearGradient(0, -44, 0, 44);
  g.addColorStop(0, lo); g.addColorStop(.28, col); g.addColorStop(.5, hi); g.addColorStop(.72, col); g.addColorStop(1, lo);
  bodyPath(c); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.stroke();
  c.save(); bodyPath(c); c.clip();
  c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, -97, -8, 196, 5, 1); c.fill(); rr(c, -97, 3, 196, 5, 1); c.fill();   // racing stripes
  c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(56 + i * 5, -16); c.lineTo(60 + i * 5, -16); c.lineTo(57 + i * 5, -26); c.lineTo(53 + i * 5, -26); c.closePath(); c.fill(); c.save(); c.scale(1, -1); c.beginPath(); c.moveTo(56 + i * 5, -16); c.lineTo(60 + i * 5, -16); c.lineTo(57 + i * 5, -26); c.lineTo(53 + i * 5, -26); c.closePath(); c.fill(); c.restore(); }   // bonnet vents
  c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(94, -4); c.lineTo(60, -30); c.lineTo(68, -30); c.lineTo(96, -8); c.closePath(); c.fill();   // paint sheen
  c.restore();
  // splitter, side intakes, engine deck
  c.strokeStyle = dark; c.lineWidth = 3; c.beginPath(); c.moveTo(97, -9); c.lineTo(95, -17); c.lineTo(86, -27.5); c.moveTo(97, 9); c.lineTo(95, 17); c.lineTo(86, 27.5); c.stroke();
  c.fillStyle = '#0a0b0d'; rr(c, -42, -41, 22, 7, 3); c.fill(); rr(c, -42, 34, 22, 7, 3); c.fill();
  c.fillStyle = '#0d0f12'; rr(c, -76, -17, 32, 34, 5); c.fill(); c.strokeStyle = '#2b2f37'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 7; i++) { c.moveTo(-73 + i * 4.6, -14); c.lineTo(-73 + i * 4.6, 14); } c.stroke();
  if (b.bst || tra > 0.02) { c.fillStyle = 'rgba(255,90,30,' + (b.bst ? .35 : .4 * tra) + ')'; rr(c, -76, -17, 32, 34, 5); c.fill(); }
  if (tra > 0.02) { c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -96 - 18 * tra, -19, 26, 38, 6); c.fill(); c.fillStyle = lo; c.strokeStyle = dark; c.lineWidth = 1.6; rr(c, -99 - 20 * tra, -21, 22, 38, 6); c.fill(); c.stroke(); c.fillStyle = '#08090b'; rr(c, -95 - 16 * tra, -15, 14, 26, 4); c.fill(); }
  // cockpit: tub, seats, wheel, dash screen
  c.fillStyle = '#0e1013'; rr(c, -34, -24, 76, 48, 14); c.fill();
  for (const [sy, i] of [[-13, 0], [13, 1]]) {
    c.fillStyle = '#1b1e24'; rr(c, -5, sy - 8, 24, 16, 5); c.fill(); rr(c, -13, sy - 9, 8, 18, 3); c.fill();
    c.fillStyle = col; rr(c, -12, sy - 4, 2.4, 8, 1); c.fill(); c.fillStyle = '#272b33'; rr(c, 0, sy - 5.5, 14, 11, 3); c.fill();
  }
  c.strokeStyle = '#4a4f58'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(30, -13); c.lineTo(22, -13); c.stroke();
  c.strokeStyle = '#06070a'; c.lineWidth = 3; c.beginPath(); c.arc(25, -13, 6.2, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(25, -18); c.lineTo(25, -16); c.stroke();
  c.fillStyle = '#031722'; rr(c, 31, -9, 5, 18, 2); c.fill(); c.fillStyle = 'rgba(80,220,255,.85)'; rr(c, 32, -6, 3, 12, 1); c.fill();
  // butterfly doors: dark opening, ground shadow, then the panel swung out on its front hinge
  for (const s of [-1, 1]) {
    const door = Math.max(0, Math.min(1, da[s < 0 ? 0 : 1])), th = door * 1.15, hx = 20, hy = s * 30, Ld = 46, cs = Math.cos(th), sn = Math.sin(th), dx = -cs, dy = s * sn, px = s * sn, py = cs;
    if (door > 0.02) { c.fillStyle = 'rgba(8,9,12,' + (0.9 * Math.min(1, door * 3)) + ')'; rr(c, -26, s < 0 ? -37 : 23, 46, 14, 4); c.fill(); }
    const quad = (u0, u1, v0, v1, ox, oy) => { c.beginPath(); for (const [u, w] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { const X = hx + dx * u + px * w + ox, Y = hy + dy * u + py * w + oy; c.lineTo(X, Y); } c.closePath(); };
    if (door > 0.05) { c.fillStyle = 'rgba(0,0,0,.28)'; quad(0, Ld, -6, 6, 5, 9); c.fill(); }
    const dg = c.createLinearGradient(hx, hy - 8, hx - Ld, hy + 8); dg.addColorStop(0, hi); dg.addColorStop(1, col);
    quad(0, Ld, -6.5, 6.5, 0, 0); c.fillStyle = dg; c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.4; c.stroke();
    quad(6, Ld - 8, -2.2, 2.2, 0, 0); c.fillStyle = 'rgba(10,16,22,.7)'; c.fill();                    // window
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + dx * (Ld - 12) + px * 4, hy + dy * (Ld - 12) + py * 4); c.lineTo(hx + dx * (Ld - 20) + px * 4, hy + dy * (Ld - 20) + py * 4); c.stroke();   // handle
  }
  // glass canopy over the cockpit
  const cg = c.createLinearGradient(46, 0, -34, 0); cg.addColorStop(0, 'rgba(170,215,245,.62)'); cg.addColorStop(.45, 'rgba(60,95,125,.5)'); cg.addColorStop(1, 'rgba(25,40,55,.62)');
  c.beginPath(); c.moveTo(47, -15); c.lineTo(37, -26); c.lineTo(-6, -26); c.lineTo(-26, -22); c.lineTo(-35, -13); c.lineTo(-35, 13); c.lineTo(-26, 22); c.lineTo(-6, 26); c.lineTo(37, 26); c.lineTo(47, 15); c.closePath();
  c.fillStyle = cg; c.fill(); c.strokeStyle = dark; c.lineWidth = 2.6; c.stroke();
  c.strokeStyle = 'rgba(8,10,13,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(37, -26); c.lineTo(31, -3); c.moveTo(37, 26); c.lineTo(31, 3); c.stroke();   // A-pillars
  c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(44, -10); c.lineTo(36, -22); c.lineTo(28, -22); c.lineTo(38, -6); c.closePath(); c.fill();
  // mirrors
  for (const s of [-1, 1]) { c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2; rr(c, 12, s < 0 ? -46 : 41, 11, 5, 2.5); c.fill(); c.stroke(); c.strokeStyle = dark; c.lineWidth = 1.6; c.beginPath(); c.moveTo(18, s * 34); c.lineTo(18, s * 41); c.stroke(); }
  // headlights (angular LED blades + daytime strip)
  for (const s of [-1, 1]) {
    c.fillStyle = lights ? '#fffbe0' : '#c8d6e6'; c.strokeStyle = '#0a0c10'; c.lineWidth = 1; c.beginPath(); c.moveTo(80, s * 27); c.lineTo(93, s * 15); c.lineTo(91, s * 12.5); c.lineTo(77, s * 24); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(120,200,255,.9)'; c.fillRect(86, s * 9 - 1, 8, 2);
    if (lights) { const gg = c.createRadialGradient(90, s * 17, 1, 90, s * 17, 20); gg.addColorStop(0, 'rgba(255,255,225,.8)'); gg.addColorStop(1, 'rgba(255,255,225,0)'); c.fillStyle = gg; c.beginPath(); c.arc(90, s * 17, 20, 0, 7); c.fill(); }
  }
  c.fillStyle = '#e8ecf2'; c.beginPath(); c.moveTo(70, 0); c.lineTo(75, -4); c.lineTo(80, 0); c.lineTo(75, 4); c.closePath(); c.fill();   // small diamond emblem (no real brand)
  if (o.hz) for (const [hx, hy] of [[86, -23], [86, 23], [-96, -28], [-96, 28]]) { c.fillStyle = 'rgba(255,162,26,.35)'; c.beginPath(); c.arc(hx, hy, 10, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 3.4, 0, 7); c.fill(); }
  // rear: diffuser band, tail-light bar, quad exhaust
  c.fillStyle = '#0a0b0d'; rr(c, -98, -20, 9, 40, 2); c.fill(); c.strokeStyle = '#2b2f37'; c.lineWidth = 1; c.beginPath(); for (let i = -3; i <= 3; i++) { c.moveTo(-98, i * 5.5); c.lineTo(-90, i * 5.5); } c.stroke();
  const tl = b.brk ? '#ff2a2a' : '#a50f14';
  c.fillStyle = tl; rr(c, -100, -34, 4.5, 29, 2); c.fill(); rr(c, -100, 5, 4.5, 29, 2); c.fill();
  if (b.brk || lights) { const gg = c.createRadialGradient(-102, 0, 2, -102, 0, 34); gg.addColorStop(0, 'rgba(255,40,40,' + (b.brk ? .5 : .25) + ')'); gg.addColorStop(1, 'rgba(255,40,40,0)'); c.fillStyle = gg; c.beginPath(); c.arc(-102, 0, 34, 0, 7); c.fill(); }
  for (const [ty] of tip) { c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(-98.5, ty, 3.6, 0, 7); c.fill(); c.fillStyle = '#07080a'; c.beginPath(); c.arc(-98.5, ty, 2.3, 0, 7); c.fill(); }
  // active rear wing: it rises (bigger shadow) as the car speeds up
  const lift = Math.min(1, v / 300) * 4;
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -94 + lift, -47 + lift, 15, 94, 3); c.fill();
  c.strokeStyle = '#2b2f37'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-82, -13); c.lineTo(-74, -13); c.moveTo(-82, 13); c.lineTo(-74, 13); c.stroke();
  c.fillStyle = '#14161a'; c.strokeStyle = '#000'; c.lineWidth = 1.2; rr(c, -94, -46, 15, 92, 3); c.fill(); c.stroke();
  c.fillStyle = col; rr(c, -94, -46, 3, 92, 1.5); c.fill(); rr(c, -97, -48, 21, 3, 1.5); c.fill(); rr(c, -97, 45, 21, 3, 1.5); c.fill();
  c.strokeStyle = '#2f343d'; c.lineWidth = 1; c.beginPath(); c.moveTo(-90, -44); c.lineTo(-90, 44); c.moveTo(-84, -44); c.lineTo(-84, 44); c.stroke();
  // flames: nitro out of all four pipes, and little backfire pops when lifting off at speed
  if (b.bst) for (const [ty] of tip) flame(c, -101, ty, 34 + Math.random() * 30, 3.6);
  else if (!still && !b.thr && v > 140 && Math.random() < 0.16) { const [ty] = tip[(Math.random() * 4) | 0]; flame(c, -101, ty, 12 + Math.random() * 14, 2.6); }
  c.restore();
}

/** Live drawing inside the game: tyre marks and smoke on the ground, doors/engine cover eased open, then the car itself. */
export function drawApexLive(c, b, col) {
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.ada = b.ada || [0, 0];
  for (let i = 0; i < 2; i++) b.ada[i] += (((b.dr >> i) & 1) - b.ada[i]) * Math.min(1, dt * 6);
  b.atra = (b.atra || 0) + ((b.tr ? 1 : 0) - (b.atra || 0)) * Math.min(1, dt * 5);
  c.lineCap = 'round'; c.lineWidth = 5;
  b.sk = b.sk.filter(s => now - s.t < 7000);
  for (const s of b.sk) { c.strokeStyle = 'rgba(15,15,18,' + (0.5 * (1 - (now - s.t) / 7000)).toFixed(2) + ')'; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke(); }
  b.smk = b.smk.filter(s => now - s.t < 900);
  for (const s of b.smk) { const k = (now - s.t) / 900; c.fillStyle = 'rgba(225,225,230,' + (0.45 * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k * 0.9, s.y + s.vy * k * 0.9, s.r * (1 + k * 1.6), 0, 7); c.fill(); }
  drawApex(c, b, col, { da: b.ada, tra: b.atra, lights: !!b.lt, hz: !!(b.hz && Math.floor(now / 380) % 2) });
}
