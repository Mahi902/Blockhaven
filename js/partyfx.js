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
// Blockhaven - party piece animations: balloons float and pop, candles flicker, confetti flies, the disco ball sparkles.
// Pieces stamp state._t (a temporary, unsaved key) when used; effects here are measured from that moment.
export const PARTY = new Set(['balloon', 'balloons', 'bdaycake', 'cupcake', 'pizza', 'punchbowl', 'gift', 'pinata', 'discoball', 'popper', 'banner', 'sandcastle', 'beachumbrella', 'icecream', 'cooler', 'beachball', 'surfboard', 'tikitorch', 'crab', 'shell', 'floatduck', 'guitar', 'drums', 'xylophone', 'harp', 'violin', 'trumpet', 'microphone', 'jukebox', 'whiteboard', 'filecabinet', 'globe', 'watercooler', 'shredder', 'telephone', 'projector', 'serverrack', 'toolbox', 'workbench', 'tirestack', 'lawnmower', 'ladder', 'gokart', 'familycar', 'aircompressor', 'oildrum', 'swingset', 'slide', 'seesaw', 'sandbox', 'merrygoround', 'monkeybars']);
const CONF = ['#e03c3c', '#f6d43c', '#3166e0', '#2fa953', '#d63fc0', '#f28a2e'];
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const phase = it => { let h = 0; for (const ch of String(it.id)) h = (h * 31 + ch.charCodeAt(0)) % 1000; return h / 160; };
const ageOf = (st, now) => (st && st._t ? now - st._t : 1e9);

/** Idle and reaction motion of the whole sprite: { dx, dy, rot } or null. */
export function partyWobble(it) {
  const st = it.state, now = Date.now(), stage = st ? st.stage | 0 : 0, p = phase(it), a = ageOf(st, now);
  switch (it.type) {
    case 'monkeybars': return stage ? { dx: Math.sin(now / 240) * 0.8, dy: 0, rot: 0 } : null;
    case 'merrygoround': return stage ? { dx: 0, dy: 0, rot: now / 450 } : null;
    case 'sandbox': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'seesaw': return stage ? { dx: 0, dy: 0, rot: Math.sin(now / 520 + p) * 0.2 } : null;
    case 'slide': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'swingset': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'oildrum': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'aircompressor': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'familycar':
    case 'vantor':
    case 'apexgt':
    case 'monstertruck':
    case 'gokart': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'ladder': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'lawnmower': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'tirestack': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'workbench': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'toolbox': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'serverrack': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'projector': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'telephone': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'shredder': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'watercooler': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'globe': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'filecabinet': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'whiteboard': return a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null;
    case 'jukebox': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'microphone': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'trumpet': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'violin': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'harp': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'xylophone': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'drums': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'guitar': return a < 900 ? { dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 } : null;
    case 'balloon': {
      if (stage >= 4) return null;
      const k = a < 350 ? 1 - a / 350 : 0;
      return { dx: Math.sin(now / 1300 + p) * 0.8 + Math.sin(a / 20) * 1.6 * k, dy: Math.sin(now / 650 + p) * 1.5, rot: Math.sin(now / 1100 + p) * 0.045 };
    }
    case 'balloons': return stage >= 3 ? null : { dx: Math.sin(now / 1400 + p) * 0.6, dy: Math.sin(now / 800 + p) * 0.9, rot: Math.sin(now / 1200 + p) * 0.03 };
    case 'pinata': {
      if (stage >= 3) return null;
      const hit = a < 1800 ? Math.sin(a / 110) * 0.35 * Math.exp(-a / 600) : 0, r = Math.sin(now / 700 + p) * 0.04 + hit;
      return { dx: -r * 22, dy: 0, rot: r };
    }
    case 'discoball': return { dx: 0, dy: Math.sin(now / 900 + p) * 0.7, rot: Math.sin(now / 1200 + p) * 0.05 };
    case 'banner': return { dx: 0, dy: Math.sin(now / 900 + p) * 0.6, rot: Math.sin(now / 1500 + p) * 0.012 };
    case 'gift': return stage === 1 && a < 500 ? { dx: 0, dy: -Math.abs(Math.sin(a / 70)) * 4 * (1 - a / 500), rot: 0 } : null;
    case 'popper': return stage === 1 && a < 250 ? { dx: 0, dy: 0, rot: Math.sin(a / 30) * 0.08 * (1 - a / 250) } : null;
    case 'sandcastle': return stage === 3 || a > 600 ? null : { dx: 0, dy: Math.sin(a / 45) * (1 - a / 600) * 1.5, rot: 0 };
    case 'beachumbrella': return { dx: 0, dy: stage ? 0 : Math.sin(now / 800 + p) * 0.5, rot: Math.sin(now / 1500 + p) * 0.025 };
    case 'icecream': return stage > 0 && a < 300 ? { dx: 0, dy: Math.sin(a / 40) * (1 - a / 300) * 1.4, rot: 0 } : null;
    case 'cooler': return a < 300 && stage > 0 ? { dx: 0, dy: -Math.sin(a / 300 * Math.PI) * 2, rot: 0 } : null;
    case 'beachball': { if (a > 1500) return null; const k = Math.exp(-a / 650); return { dx: Math.sin(a / 260) * 4 * k, dy: -Math.abs(Math.sin(a / 190)) * 20 * k, rot: a / 140 * k }; }
    case 'surfboard': return { dx: 0, dy: 0, rot: Math.sin(now / 1800 + p) * 0.015 };
    case 'crab': { const sc = Math.sin(now / 1500 + p), mv = Math.abs(Math.cos(now / 1500 + p)); return { dx: sc * 8, dy: -Math.abs(Math.sin(now / 130)) * 0.8 * mv, rot: Math.sin(now / 110) * 0.03 * mv + (stage && a < 500 ? Math.sin(a / 40) * 0.08 : 0) }; }
    case 'floatduck': return { dx: Math.sin(now / 1700 + p) * 1.2, dy: Math.sin(now / 800 + p) * 1.6 - (a < 500 ? Math.abs(Math.sin(a / 90)) * 6 * (1 - a / 500) : 0), rot: Math.sin(now / 1100 + p) * 0.05 };
    case 'shell': return a < 600 ? { dx: 0, dy: -Math.sin(a / 600 * Math.PI) * 2, rot: 0 } : null;
    case 'bdaycake': case 'pizza': case 'cupcake': return stage > 0 && a < 300 ? { dx: 0, dy: Math.sin(a / 50) * (1 - a / 300), rot: 0 } : null;
  }
  return null;
}

function piece(c, x, y, w, h, col, al, rot) { c.save(); c.globalAlpha = Math.max(0, al); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); }
function dot(c, x, y, r, col, al) { c.save(); c.globalAlpha = Math.max(0, al); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore(); }
function ring(c, x, y, r, col, al, w = 2) { c.save(); c.globalAlpha = Math.max(0, al); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.restore(); }
function star(c, x, y, r, col, al) { c.save(); c.globalAlpha = Math.max(0, al); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, an = i * Math.PI / 4; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore(); }
/** n pieces flying out of (ox, oy): speed px/s, life ms, up = extra upward kick, cols = colour list (default confetti). */
function burst(c, n, a, ox, oy, speed, life, seed, up = 0, cols = CONF, size = 3) {
  if (a < 0 || a > life) return;
  const t = a / 1000;
  for (let i = 0; i < n; i++) {
    const an = rnd(seed + i) * Math.PI * 2, sp = speed * (0.35 + rnd(seed + i + 50) * 0.65);
    const x = ox + Math.cos(an) * sp * t, y = oy + Math.sin(an) * sp * t - up * t + 95 * t * t;
    piece(c, x, y, size, size * 0.55, cols[i % cols.length], 1 - a / life, t * 8 + i);
  }
}
const FLAME = [[-8, -24], [0, -27.5], [8, -24]];   // cake candle flames (local px)

export function drawPartyFx(c, it) {
  const st = it.state, now = Date.now(), stage = st ? st.stage | 0 : 0, a = ageOf(st, now), p = phase(it);
  switch (it.type) {
    case 'swingset':
      if (stage === 1) for (const [i, x] of [[0, -24], [1, 24]]) {
        const th = Math.sin(now / 430 + i * 1.9 + p) * 0.75, sx = x + Math.sin(th) * 46, sy = -36 + Math.cos(th) * 46, k = Math.cos(th) * 8, m = Math.sin(th) * 8;
        c.save(); c.strokeStyle = '#9aa1ab'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 5, -36); c.lineTo(sx - k, sy + m); c.moveTo(x + 5, -36); c.lineTo(sx + k, sy - m); c.stroke();
        c.strokeStyle = '#2a2d33'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx - k, sy + m); c.lineTo(sx + k, sy - m); c.stroke(); c.restore();
      }
      if (stage >= 2) { const x = stage === 2 ? 24 : -24; c.save(); c.strokeStyle = '#9aa1ab'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 5, -36); c.lineTo(x - 8, 8); c.moveTo(x + 5, -36); c.lineTo(x + 8, 8); c.stroke(); c.strokeStyle = '#2a2d33'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 9, 8); c.lineTo(x + 9, 8); c.stroke(); c.restore(); }
      break;
    case 'balloon':
      if (stage === 4 && a < 900) { ring(c, 0, -2, 6 + a / 900 * 26, '#ffffff', 0.8 * (1 - a / 900), 2.5); if (a < 90) dot(c, 0, -2, 14, '#fff6c2', 1 - a / 90); burst(c, 16, a, 0, -2, 90, 900, 1, 20); }
      else if (stage > 0 && stage < 4 && a < 260) ring(c, 0, 8, 4 + a / 260 * 12, '#ffffff', 0.5 * (1 - a / 260), 1.5);   // puff of air
      break;
    case 'balloons': {
      if (stage > 0 && a < 900) { const P = [[-9, -7], [9, -9], [0, -13]][stage - 1]; ring(c, P[0], P[1], 5 + a / 900 * 22, '#ffffff', 0.8 * (1 - a / 900), 2.5); if (a < 90) dot(c, P[0], P[1], 12, '#fff6c2', 1 - a / 90); burst(c, 12, a, P[0], P[1], 80, 900, 3 + stage * 20, 15); }
      break;
    }
    case 'bdaycake':
      if (stage === 0) FLAME.forEach(([x, y], i) => {
        const fl = 0.75 + 0.25 * Math.sin(now / 70 + i * 2 + p) + 0.1 * Math.sin(now / 33 + i * 5);
        const g = c.createRadialGradient(x, y, 0, x, y, 11); g.addColorStop(0, 'rgba(255,190,80,0.45)'); g.addColorStop(1, 'rgba(255,190,80,0)');
        c.save(); c.fillStyle = g; c.fillRect(x - 11, y - 11, 22, 22); c.restore();
        c.save(); c.translate(x + Math.sin(now / 90 + i) * 0.5, y); c.scale(1, fl); c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(0, 0, 1.7, 3.6, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff4c2'; c.beginPath(); c.ellipse(0, 0.9, 0.8, 1.7, 0, 0, Math.PI * 2); c.fill(); c.restore();
      });
      else if (stage === 1 && a < 3500) FLAME.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) { const t = ((a / 1200) + k / 3) % 1; if (a > 3500 - t * 1000) continue; dot(c, x + Math.sin(t * 6 + i + k) * 2.5, y - t * 16, 1.4 + t * 2.2, '#cfd5de', 0.45 * (1 - t) * (1 - a / 3500)); } });
      if (stage >= 2 && a < 700) burst(c, 9, a, 0, 4, 45, 700, 9, 20, ['#f2d49a', '#c9a465', '#e86fa0'], 2.4);
      break;
    case 'cupcake':
      if (stage === 0) star(c, -1, -18, 3.2, '#ffffff', 0.5 + 0.5 * Math.sin(now / 420 + p) ** 3);
      if (stage > 0 && a < 600) burst(c, 9, a, 0, -6, 45, 600, 21, 20, ['#ffd6e8', '#f2d49a', '#ffffff'], 2.4);
      break;
    case 'pizza':
      if (stage < 6) for (let k = 0; k < 3; k++) { const t = ((now / 2200) + k / 3 + p) % 1; dot(c, (k - 1) * 9 + Math.sin(t * 7 + k * 2) * 2.5, -4 - t * 20, 2.6 + t * 3.4, '#ffffff', 0.3 * (1 - t) * (1 - stage / 8)); }
      if (stage > 0 && a < 500) burst(c, 8, a, 0, 2, 40, 500, 31, 15, ['#f6d46a', '#d1453b', '#e0a85a'], 2.4);
      break;
    case 'punchbowl':
      if (stage < 3) {
        const sy = -3 + stage * 2.5;
        for (let k = 0; k < 3; k++) { const t = ((now / 1600) + k / 3 + p) % 1; dot(c, -8 + k * 8 + Math.sin(t * 8 + k) * 1.5, sy + 8 - t * 9, 1 + (1 - t) * 0.6, '#ffd1da', 0.7 * (1 - t)); }
      }
      if (stage > 0 && a < 900) { const t = a / 900; c.save(); c.globalAlpha = 0.6 * (1 - t); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, -3 + stage * 2.5, 4 + t * 12, 1.2 + t * 3, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
      break;
    case 'gift':
      if (stage === 0) { star(c, -6 + Math.sin(now / 900 + p) * 3, -14, 2.8, '#ffffff', 0.5 + 0.5 * Math.sin(now / 500 + p) ** 3); star(c, 7, -8 + Math.sin(now / 700) * 2, 2.2, '#fff6c2', 0.5 + 0.5 * Math.sin(now / 430 + 2) ** 3); }
      else if (a < 1900) { if (a < 120) dot(c, 0, -8, 18, '#fff6c2', 0.8 * (1 - a / 120)); burst(c, 28, a, 0, -8, 120, 1900, 41, 120); star(c, 0, -14 - Math.min(a, 600) / 40, 5, '#ffe14d', 1 - a / 1900); }
      break;
    case 'pinata':
      if (stage < 3 && a < 350) for (let i = 0; i < 5; i++) star(c, (rnd(i) - 0.5) * 24, (rnd(i + 9) - 0.5) * 24, 3, '#ffe14d', 1 - a / 350);
      if (stage === 3 && a < 1700) burst(c, 22, a, 0, -6, 120, 1700, 61, 130, ['#e03c3c', '#f6d43c', '#2bc9d8', '#d63fc0', '#2fa953'], 3.4);
      break;
    case 'discoball': {
      const on = !!(st && st.glow), n = on ? 11 : 6;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const an = now / (on ? 900 : 1600) + i * (Math.PI * 2 / n), r = 20 + 6 * Math.sin(now / 700 + i);
        dot(c, Math.cos(an) * r * 1.35, Math.sin(an) * r * 0.75 + 5, on ? 3 : 2, `hsl(${(now / 6 + i * 40) % 360},100%,65%)`, on ? 0.75 : 0.45);
      }
      c.restore();
      for (let i = 0; i < 3; i++) star(c, Math.cos(i * 2.1 + p) * 8, Math.sin(i * 2.1 + p) * 8, 3, '#ffffff', 0.5 + 0.5 * Math.sin(now / (260 + i * 90) + i * 3) ** 4);
      break;
    }
    case 'popper':
      if (stage === 1 && a < 2300) { if (a < 140) dot(c, 1, -11, 10 + a / 14, '#fff6c2', 0.9 * (1 - a / 140)); burst(c, 34, a, 1, -11, 150, 2300, 81, 190); }
      break;
    case 'sandcastle':
      if (stage < 3 && stage > 0 && a < 600) burst(c, 12, a, 0, 8, 50, 600, 101, 20, ['#e8cf8f', '#b99a55', '#f3e2b0'], 2.4);
      if (stage === 3) {
        if (a < 1500) { const x = -40 + a / 1500 * 80; c.save(); c.globalAlpha = 0.55 * Math.sin(Math.min(1, a / 1500) * Math.PI); c.fillStyle = '#4fb8e8'; c.beginPath(); c.moveTo(x - 30, 24); for (let k = 0; k <= 6; k++) c.lineTo(x - 30 + k * 10, 24 - 3 * Math.sin(now / 120 + k * 2)); c.lineTo(x + 30, 24 - 2); c.lineTo(x + 30, 34); c.lineTo(x - 30, 34); c.closePath(); c.fill(); c.restore(); for (let k = 0; k < 5; k++) dot(c, x + 28 - k * 3, 23 + Math.sin(now / 150 + k) * 1.5, 2, '#ffffff', 0.7); }
        else for (let k = 0; k < 4; k++) { const t = ((now / 2000) + k / 4) % 1; dot(c, -14 + k * 9 + Math.sin(t * 6 + k) * 2, 14 - t * 5, 1.4, '#ffffff', 0.7 * (1 - t)); }
      }
      break;
    case 'beachumbrella':
      if (a < 500) burst(c, 8, a, 0, -14, 40, 500, 111, 10, ['#ffffff', '#f6d43c'], 2.4);
      break;
    case 'icecream': {
      if (stage < 3) { const t = ((now / 1000) + p) % 6; if (t < 1.3) dot(c, 5 + (stage ? 0 : 1), -4 + t * t * 13 + stage * 6, 2.2 * (1 - t / 3), '#ffffff', 0.9 * (1 - t / 1.3)); }
      if (stage > 0 && a < 700) burst(c, 8, a, 0, -6 + stage * 4, 40, 700, 121, 25, ['#ffffff', '#e03c3c', '#2bc9d8', '#f6d43c'], 2);
      break;
    }
    case 'cooler':
      if (stage > 0) for (let k = 0; k < 4; k++) { const t = ((now / 2400) + k / 4 + p) % 1; dot(c, -10 + k * 7 + Math.sin(t * 6 + k * 2) * 3, -4 - t * 18, 3 + t * 4, '#dff4ff', 0.35 * (1 - t)); }
      if (stage > 0 && a < 600) burst(c, 10, a, 0, -6, 60, 600, 131, 35, ['#dff4ff', '#bfe6f7', '#ffffff'], 2.4);
      break;
    case 'beachball':
      if (a < 1500) { const k = Math.exp(-a / 650), hh = Math.abs(Math.sin(a / 190)) * 20 * k; ring(c, 0, 18, 8 + hh * 0.2, '#000', 0.12 * (1 - hh / 20), 4); }
      break;
    case 'tikitorch':
      if (stage === 1) {
        const fl = 0.8 + 0.2 * Math.sin(now / 80 + p) + 0.1 * Math.sin(now / 37);
        const g = c.createRadialGradient(0, -20, 0, 0, -20, 16); g.addColorStop(0, 'rgba(255,170,60,0.5)'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.save(); c.fillStyle = g; c.fillRect(-16, -36, 32, 32); c.restore();
        c.save(); c.translate(Math.sin(now / 110) * 0.8, -12); c.scale(1, fl); c.fillStyle = '#ffb02e'; c.beginPath(); c.ellipse(0, -7, 3.6, 7, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff0a8'; c.beginPath(); c.ellipse(0, -5, 1.8, 3.6, 0, 0, Math.PI * 2); c.fill(); c.restore();
        for (let k = 0; k < 3; k++) { const t = ((now / 1400) + k / 3) % 1; dot(c, Math.sin(t * 9 + k * 2) * 5, -16 - t * 20, 1, '#ffd24a', 1 - t); }
      }
      else if (a < 1500) for (let k = 0; k < 3; k++) { const t = a / 1500; dot(c, Math.sin(t * 5 + k) * 3, -14 - t * 18 - k * 3, 1.6 + t * 2.6, '#cfd5de', 0.5 * (1 - t)); }
      break;
    case 'crab':
      if (stage === 1 && a < 600) { star(c, -16, -12, 3, '#ffffff', 1 - a / 600); star(c, 16, -12, 3, '#ffffff', 1 - a / 600); }
      break;
    case 'shell':
      if (a < 1600) for (let k = 0; k < 3; k++) { const t = a / 1600 + k * 0.18; if (t > 1) continue; ring(c, 0, -6 - t * 14, 3 + t * 9, '#4fb8e8', 0.6 * (1 - t), 1.6); }
      else star(c, 6, -8, 2.6, '#ffffff', 0.4 + 0.6 * Math.sin(now / 500 + p) ** 4);
      break;
    case 'floatduck':
      for (let k = 0; k < 2; k++) { const t = ((now / 2200) + k / 2 + p) % 1; c.save(); c.globalAlpha = 0.5 * (1 - t); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, 14, 12 + t * 12, 4 + t * 4, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
      if (a < 500) { star(c, 10, -16, 3, '#fff6c2', 1 - a / 500); star(c, -10, -12, 2.4, '#ffffff', 1 - a / 500); }
      break;
    case 'banner':
      if (a < 2000) for (let i = 0; i < 32; i++) { const t = a / 1000, x = (rnd(i + 5) * 2 - 1) * 44 + Math.sin(t * 3 + i) * 3, y = -22 + t * (22 + rnd(i + 90) * 36); piece(c, x, y, 3, 1.8, CONF[i % 6], 1 - a / 2000, t * 6 + i); }
      break;
  }
}
