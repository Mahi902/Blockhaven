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
// Blockhaven - the Rhino Rampage monster truck, seen from above (nose along +x, y to the right). An original design: no real-world names, badges or model shapes.
// Pure canvas drawing, no imports: js/npcx.js draws it live (drawMonsterLive) and tools/render_monstertruck.mjs bakes the placement pictures furniture/monstertruck/*.svg from the same code.
// Its handling numbers are TRUCK in js/npcx.js: heavy, slow to pick up speed and to stop, wide turns.
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function rgb(hex) { const n = parseInt(String(hex).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(hex, f) { const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); const [r, g, b] = rgb(hex); return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')'; }
const lum = hex => { const [r, g, b] = rgb(hex); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const HALF = [[92, -26], [88, -34], [30, -34], [28, -38], [-22, -38], [-26, -36], [-84, -36], [-88, -31]];   // body outline, left half nose -> tail (mirrored for the right half)
function bodyPath(c) {
  const pts = HALF.concat(HALF.map(([x, y]) => [x, -y]).reverse());
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
}
const glow = (c, x, y, r, rgba) => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba); g.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export function drawMonster(c, b, col, o = {}) {
  const dark = '#101216', da = o.da || [0, 0], tga = o.tra || 0, lights = !!o.lights, still = !!o.still, bob = still ? 0 : (o.bob || 0), now = o.now || 0;
  const hi = shade(col, 0.3), lo = shade(col, -0.35), deco = lum(col) > 0.62 ? '#c2290f' : '#ffc933', deco2 = lum(col) > 0.62 ? '#ff7a2a' : '#ff6a1a';
  if (!still) { c.fillStyle = 'rgba(0,0,0,.27)'; c.beginPath(); c.ellipse(b.x, b.y + 11, 98, 72, b.ang, 0, 7); c.fill(); }
  c.save(); c.translate(b.x, b.y); c.rotate(b.ang); c.lineJoin = 'round'; c.lineCap = 'round';
  if (lights) { const g = c.createRadialGradient(92, 0, 8, 92, 0, 280); g.addColorStop(0, 'rgba(255,248,210,.45)'); g.addColorStop(1, 'rgba(255,248,210,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(92, -34); c.lineTo(330, -130); c.lineTo(330, 130); c.lineTo(92, 34); c.closePath(); c.fill(); }
  // monster tyres: chunky lugs that roll with the truck
  const roll = (((b.spin || 0) % 8) + 8) % 8;
  for (const [wx, wy] of [[56, -56], [56, 56], [-56, -56], [-56, 56]]) {
    c.fillStyle = '#08090b'; rr(c, wx - 23, wy - 15, 46, 30, 9); c.fill();
    c.fillStyle = '#20242b'; for (let x = -26 + roll; x < 23; x += 8) { const x0 = Math.max(x, -21), x1 = Math.min(x + 5, 21); if (x1 > x0) { rr(c, wx + x0, wy - 13, x1 - x0, 26, 2); c.fill(); } }
    c.fillStyle = '#3d424c'; rr(c, wx - 19, wy + (wy < 0 ? -15 : 12.5), 38, 2.5, 1); c.fill();
    if (b.brk) { c.fillStyle = 'rgba(255,90,40,.7)'; c.beginPath(); c.arc(wx, wy + (wy < 0 ? -9 : 9), 4.5, 0, 7); c.fill(); }
  }
  // axles, chassis rails, coil-over springs (they squash as the truck bounces)
  c.strokeStyle = '#4a505b'; c.lineWidth = 6; c.beginPath(); c.moveTo(56, -44); c.lineTo(56, 44); c.moveTo(-56, -44); c.lineTo(-56, 44); c.stroke();
  c.strokeStyle = '#2b2f37'; c.lineWidth = 5; c.beginPath(); c.moveTo(-84, -19); c.lineTo(84, -19); c.moveTo(-84, 19); c.lineTo(84, 19); c.stroke();
  for (const ax of [56, -56]) for (const sy of [-1, 1]) {
    const len = 15 - bob * 3; c.strokeStyle = '#ffcf33'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(ax, sy * 22);
    for (let i = 1; i <= 6; i++) c.lineTo(ax + (i % 2 ? 4 : -4), sy * (22 + len * i / 6)); c.stroke();
    c.strokeStyle = '#8b919a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax + 7, sy * 22); c.lineTo(ax + 7, sy * (22 + len)); c.stroke();
  }
  // the lifted body (bounces a little with speed)
  c.save(); const sc = 1 + bob * 0.014; c.scale(sc, sc);
  const g = c.createLinearGradient(0, -38, 0, 38); g.addColorStop(0, lo); g.addColorStop(.3, col); g.addColorStop(.5, hi); g.addColorStop(.7, col); g.addColorStop(1, lo);
  bodyPath(c); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2.4; c.stroke();
  c.save(); bodyPath(c); c.clip();
  for (const sy of [-1, 1]) for (let i = 0; i < 6; i++) {   // flame decals licking back from the nose
    const x0 = 86 - i * 10, t = (i % 2) * 4;
    c.fillStyle = deco; c.beginPath(); c.moveTo(x0, sy * 34); c.quadraticCurveTo(x0 - 5, sy * 26, x0 - 15, sy * (21 - t)); c.quadraticCurveTo(x0 - 9, sy * 28, x0 - 11, sy * 34); c.closePath(); c.fill();
    c.fillStyle = deco2; c.beginPath(); c.moveTo(x0 - 1, sy * 34); c.quadraticCurveTo(x0 - 5, sy * 29, x0 - 10, sy * (26 - t * .5)); c.quadraticCurveTo(x0 - 6, sy * 31, x0 - 8, sy * 34); c.closePath(); c.fill();
  }
  c.restore();
  // hood: blower scoop with mesh, chrome stacks
  c.fillStyle = '#0a0b0d'; c.strokeStyle = '#c9ced6'; c.lineWidth = 1.8; rr(c, 48, -11, 26, 22, 4); c.fill(); c.stroke();
  c.strokeStyle = '#3a3f48'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(48 + i * 6.5, -10); c.lineTo(48 + i * 6.5, 10); } for (let i = 1; i < 3; i++) { c.moveTo(49, -11 + i * 7.3); c.lineTo(73, -11 + i * 7.3); } c.stroke();
  for (const sy of [-1, 1]) { c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(40, sy * 26, 5.6, 0, 7); c.fill(); c.fillStyle = '#07080a'; c.beginPath(); c.arc(40, sy * 26, 3.4, 0, 7); c.fill(); }
  c.fillStyle = '#dfe3ea'; c.beginPath(); c.moveTo(78, -4.5); c.lineTo(90, 0); c.lineTo(78, 4.5); c.closePath(); c.fill();   // little horn on the nose
  // cab: roof, windscreen, rear window
  const rg = c.createLinearGradient(0, -32, 0, 32); rg.addColorStop(0, col); rg.addColorStop(.5, hi); rg.addColorStop(1, col);
  c.fillStyle = rg; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; rr(c, -20, -32, 46, 64, 12); c.fill(); c.stroke();
  c.fillStyle = 'rgba(40,70,100,.88)'; c.beginPath(); c.moveTo(27, -30); c.lineTo(37, -26); c.lineTo(37, 26); c.lineTo(27, 30); c.closePath(); c.fill(); c.strokeStyle = dark; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(35, -20); c.lineTo(29, -26); c.lineTo(31, -26); c.lineTo(37, -14); c.closePath(); c.fill();
  c.fillStyle = 'rgba(35,55,78,.9)'; rr(c, -25, -24, 5, 48, 2); c.fill();
  // roof light bar (white at night, amber flashing for hazards)
  const flash = o.hz ? Math.floor(now / 380) % 2 : 0;
  c.fillStyle = '#16181c'; rr(c, -6, -29, 8, 58, 3); c.fill();
  for (let i = 0; i < 6; i++) { c.fillStyle = flash ? '#ffa21a' : lights ? '#fff6c8' : '#454a53'; rr(c, -5, -27 + i * 9.3, 6, 7.4, 2); c.fill(); }
  if (lights || flash) glow(c, -2, 0, 44, flash ? 'rgba(255,162,26,.35)' : 'rgba(255,246,200,.3)');
  // bed: liner, roll bar, rails
  c.fillStyle = '#0c0d10'; rr(c, -82, -30, 54, 60, 5); c.fill();
  c.strokeStyle = '#1d2026'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(-78 + i * 9.6, -28); c.lineTo(-78 + i * 9.6, 28); } c.stroke();
  c.strokeStyle = '#c9ced6'; c.lineWidth = 3; c.beginPath(); c.moveTo(-84, -34); c.lineTo(-28, -34); c.moveTo(-84, 34); c.lineTo(-28, 34); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(-34, -33); c.lineTo(-34, 33); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-64, -33); c.lineTo(-64, 33); c.stroke();
  c.restore();   // end of the bouncing body
  // cab doors swing out on front hinges; tailgate drops to the back
  for (const s of [-1, 1]) {
    const a = Math.max(0, Math.min(1, da[s < 0 ? 0 : 1]));
    if (a < 0.02) continue;
    const th = a * 1.15, hx = 24, hy = s * 39, L = 40, tx = hx - L * Math.cos(th), ty = hy + s * L * Math.sin(th);
    c.fillStyle = 'rgba(6,7,9,' + Math.min(1, a * 3) * 0.9 + ')'; rr(c, -18, s < 0 ? -42 : 31, 42, 11, 3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 9; c.beginPath(); c.moveTo(hx + 4, hy + s * 8); c.lineTo(tx + 4, ty + s * 8); c.stroke();
    c.strokeStyle = dark; c.lineWidth = 9; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = 'rgba(30,50,70,.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(hx - 6 * Math.cos(th), hy + s * 6 * Math.sin(th)); c.lineTo(tx + 8 * Math.cos(th), ty - s * 8 * Math.sin(th)); c.stroke();
  }
  if (tga > 0.02) { c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -92 - 32 * tga, -28, 32 * tga + 6, 60, 3); c.fill(); c.fillStyle = lo; c.strokeStyle = dark; c.lineWidth = 1.8; rr(c, -90 - 32 * tga, -30, 32 * tga + 4, 60, 3); c.fill(); c.stroke(); }
  // bumpers, winch, tow hooks, headlights, taillights, hazards
  c.fillStyle = '#c9ced6'; c.strokeStyle = dark; c.lineWidth = 1.5; rr(c, 88, -36, 8, 72, 3); c.fill(); c.stroke(); rr(c, -96, -34, 6, 68, 3); c.fill(); c.stroke();
  c.fillStyle = '#16181c'; rr(c, 90, -8, 5, 16, 2); c.fill(); c.fillStyle = '#ffcf33'; for (const sy of [-1, 1]) { c.beginPath(); c.arc(95, sy * 22, 2.2, 0, 7); c.fill(); }
  for (const sy of [-1, 1]) for (const oy of [13, 27]) {
    c.fillStyle = lights ? '#fffbe0' : '#9fb0c4'; c.strokeStyle = '#0a0c10'; c.lineWidth = 1; c.beginPath(); c.arc(91.5, sy * oy, 3.6, 0, 7); c.fill(); c.stroke();
    if (lights) glow(c, 92, sy * oy, 15, 'rgba(255,255,225,.65)');
  }
  const tl = b.brk ? '#ff2a2a' : '#a50f14';
  c.fillStyle = tl; for (const sy of [-1, 1]) { rr(c, -95.5, sy * 24 - 6, 3, 12, 1.5); c.fill(); }
  if (b.brk || lights) { glow(c, -98, -24, 17, 'rgba(255,40,40,' + (b.brk ? .55 : .25) + ')'); glow(c, -98, 24, 17, 'rgba(255,40,40,' + (b.brk ? .55 : .25) + ')'); }
  if (flash) for (const [hx, hy] of [[93, -34], [93, 34], [-97, -34], [-97, 34]]) { c.fillStyle = 'rgba(255,162,26,.38)'; c.beginPath(); c.arc(hx, hy, 10, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; c.beginPath(); c.arc(hx, hy, 3.4, 0, 7); c.fill(); }
  // nitro: fire out of both stacks
  if (b.bst) for (const sy of [-1, 1]) { const f = 12 + Math.random() * 9; glow(c, 40, sy * 26, f + 6, 'rgba(255,120,30,.55)'); c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(40, sy * 26, f * 0.55, 0, 7); c.fill(); c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(40, sy * 26, f * 0.28, 0, 7); c.fill(); }
  c.restore();
}
/** Live drawing in the game: exhaust smoke from the stacks, doors / tailgate eased open, suspension bounce, then the truck. */
export function drawMonsterLive(c, b, col) {
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (b.t0 || now)) / 1000)); b.t0 = now;
  b.mda = b.mda || [0, 0];
  for (let i = 0; i < 2; i++) b.mda[i] += (((b.dr >> i) & 1) - b.mda[i]) * Math.min(1, dt * 5);
  b.mtra = (b.mtra || 0) + ((b.tr ? 1 : 0) - (b.mtra || 0)) * Math.min(1, dt * 4);
  const ca = Math.cos(b.ang), sa = Math.sin(b.ang);
  if (b.driver && Math.random() < (b.bst ? 0.9 : 0.25)) for (const sy of [-26, 26]) b.smk.push({ x: b.x + ca * 40 - sa * sy, y: b.y + sa * 40 + ca * sy, vx: -ca * b.v * 0.15 + (Math.random() - .5) * 26, vy: -sa * b.v * 0.15 + (Math.random() - .5) * 26, t: now, r: 3 + Math.random() * 3, k: b.bst ? 1 : 0 });
  b.smk = b.smk.filter(s => now - s.t < 1100); if (b.smk.length > 60) b.smk.splice(0, b.smk.length - 60);
  for (const s of b.smk) { const k = (now - s.t) / 1100; c.fillStyle = s.k ? 'rgba(25,25,28,' + (0.55 * (1 - k)).toFixed(2) + ')' : 'rgba(90,92,98,' + (0.4 * (1 - k)).toFixed(2) + ')'; c.beginPath(); c.arc(s.x + s.vx * k, s.y + s.vy * k, s.r * (1 + k * 2.2), 0, 7); c.fill(); }
  const bob = Math.sin((b.spin || 0) * 0.045) * Math.min(1, (b.v || 0) / 220);
  drawMonster(c, b, col, { da: b.mda, tra: b.mtra, lights: !!b.lt, hz: !!b.hz, bob, now });
}
