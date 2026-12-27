// Light Speed: lobby rooms and racing. Upload as an Active script (or use installer.html).
const T = 48, W = 600, LEN = 16000, CARS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'], NAMES = ['Blaze', 'Bolt', 'Viper', 'Comet', 'Phantom'], PLACE = ['🥇 1st', '🥈 2nd', '🥉 3rd'];
const BOX = i => ({ x: 2 + (i % 5) * 7, y: 3 + Math.floor(i / 5) * 9 });   // tiles, 5x5; the installer builds the same ones
const rooms = {}, busyAt = {}; let me = null, pos = null, inBox = -1, myCar = 0, pick = 2, race = null, ui = '', asked = 0;
document.body.style.cssText = 'margin:0;font:600 14px system-ui;color:#fff;overflow:hidden;touch-action:none;user-select:none';
document.body.innerHTML = '<div id="p" style="background:#0f172ae6;padding:5px;text-align:center;height:100%;box-sizing:border-box;overflow:auto"></div><canvas id="c" style="display:none;position:fixed;inset:0;width:100%;height:100%"></canvas>';
const P = document.getElementById('p'), C = document.getElementById('c'), G = C.getContext('2d');

// ---- sound: all made in the browser, starts at the first tap
let ac, engine, gain, muted = false, note = 0;
function tone(f, d, type = 'square', v = 0.05, at = 0) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function audio() {
  if (!ac) { ac = new AudioContext(); engine = ac.createOscillator(); gain = ac.createGain(); engine.type = 'sawtooth'; gain.gain.value = 0; engine.connect(gain).connect(ac.destination); engine.start(); }
  ac.resume();
}
setInterval(() => {
  const n = note++, tune = race ? [330, 392, 494, 392, 440, 523, 659, 523, 349, 440, 523, 440, 294, 370, 440, 587] : [262, 0, 330, 0, 392, 0, 330, 0, 294, 0, 349, 0, 440, 0, 349, 0];
  if (tune[n % 16]) tone(tune[n % 16], 0.17, 'triangle', 0.035);
  if (n % (race ? 2 : 8) === 0) tone(race ? 82 : 131, 0.15, 'sine', 0.09);
}, 180);
const SFX = { claim: [523, 784], join: [440, 660], leave: [440, 300], count: [440], go: [880, 1175], hit: [110, 60], oil: [300, 200, 130], boost: [330, 550, 880], finish: [523, 659, 784], win: [523, 659, 784, 1047, 784, 1047] };
const sfx = k => SFX[k].forEach((f, i) => tone(f, 0.2, 'square', 0.07, i * 0.09));

// ---- rooms
const live = i => rooms[i] && Date.now() - rooms[i].seen < 4000 ? rooms[i] : null;
const busy = i => Date.now() - (busyAt[i] || 0) < 4000;
const mine = () => Object.keys(rooms).find(i => live(i) && rooms[i].host === me);
const inside = r => r && r.members.some(m => m.id === me);
const tell = i => { const r = rooms[i]; bh.send({ k: 'room', r: i, max: r.max, members: r.members, wait: r.fullAt ? Math.ceil((r.fullAt - Date.now()) / 1000) : 0 }); };
const close = i => { bh.send({ k: 'close', r: i }); delete rooms[i]; };

bh.on('msg', ({ from, data: d }) => {
  const r = rooms[d.r];
  if (d.k === 'claim') { if (!live(d.r) && !busy(d.r)) { rooms[d.r] = { host: from, max: 0, members: [], wait: 0, seen: Date.now() }; if (from === me) sfx('claim'); } }
  else if (d.k === 'room') { if (!live(d.r) || r.host === from) { if (inside(r) && d.members.length > r.members.length) sfx('join'); rooms[d.r] = { ...r, host: from, max: d.max, members: d.members, wait: d.wait, seen: Date.now() }; } }
  else if (d.k === 'join' && r && r.host === me) { if (r.members.length < r.max && !r.members.some(m => m.id === from)) { r.members.push({ id: from, name: String(d.name).slice(0, 16), car: d.car % 5 }); sfx('join'); tell(d.r); } }
  else if (d.k === 'car' && r && r.host === me) { const m = r.members.find(m => m.id === from); if (m) { m.car = d.car % 5; tell(d.r); } }
  else if (d.k === 'leave' && r && r.host === me) { r.members = r.members.filter(m => m.id !== from); sfx('leave'); tell(d.r); }
  else if (d.k === 'close' && r && r.host === from) delete rooms[d.r];
  else if (d.k === 'start' && r && r.host === from) { busyAt[d.r] = Date.now(); delete rooms[d.r]; if (!race && d.members.some(m => m.id === me)) begin(d); }
  else if (d.k === 'busy') busyAt[d.r] = Date.now();
  else if (race && d.r === race.r && race.cars[from]) {
    const c = race.cars[from];
    if (d.k === 'p') Object.assign(c, { tx: d.x, ty: d.y, seen: Date.now() });
    else if (d.k === 'fin' && !race.order.includes(from)) { c.time = d.t; race.order.push(from); race.firstAt ||= Date.now(); if (from === me) sfx(race.order.length === 1 ? 'win' : 'finish'); else sfx('finish'); }
  }
  draw();
});

bh.on('state', s => {
  me = s.id; pos = s; if (race || me == null) return;
  let now = -1; for (let i = 0; i < 10; i++) { const b = BOX(i), x = s.x / T - b.x, y = s.y / T - b.y; if (x >= 0 && x < 5 && y >= 0 && y < 5) now = i; }
  if (now !== inBox) {
    const old = rooms[inBox];
    if (old && old.host === me) close(inBox); else if (inside(old)) bh.send({ k: 'leave', r: inBox });
    inBox = now; asked = 0;
  }
  const r = live(inBox);
  if (inBox >= 0 && !busy(inBox) && Date.now() - asked > 1000) {
    if (!r && mine() === undefined) { asked = Date.now(); bh.send({ k: 'claim', r: inBox }); }
    else if (r && r.host !== me && r.members.length < r.max && !inside(r)) { asked = Date.now(); bh.send({ k: 'join', r: inBox, name: s.name, car: myCar }); }
  }
  draw();
});

function start(i) {
  const r = rooms[i]; if (r.members.length < 2) return bh.toast('At least 2 players are needed');
  bh.send({ k: 'start', r: i, members: r.members, seed: 1 + Math.floor(Math.random() * 1e9) });
}
setInterval(() => {
  bh.state();
  if (race) return;
  const i = mine(); if (i === undefined) return draw();
  const r = rooms[i], here = new Set([me, ...(pos?.players || []).map(p => p.id)]);
  r.seen = Date.now(); r.members = r.members.filter(m => here.has(m.id));
  if (r.max && r.members.length === r.max) { r.fullAt ||= Date.now() + 5000; r.wait = Math.ceil((r.fullAt - Date.now()) / 1000); if (r.wait <= 0 && !r.sent) { r.sent = true; start(i); } } else r.fullAt = r.wait = 0;
  draw();
}, 250);
setInterval(() => { const i = mine(); if (i !== undefined) tell(i); if (race) bh.send({ k: 'busy', r: race.r }); }, 1000);

const btn = (label, a, on, color) => `<button data-a="${a}" style="margin:3px;padding:7px 11px;border:2px solid ${on ? '#fff' : '#000'};border-radius:8px;background:${color || (on ? '#f59e0b' : '#2563eb')};color:#fff;font:inherit;text-shadow:0 1px 2px #000">${label}</button>`;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function draw() {
  if (race) return;
  let h = Array.from({ length: 10 }, (_, i) => { const r = live(i), [t, c] = busy(i) ? ['BUSY', '#f87171'] : !r ? ['free', '#4ade80'] : [r.members.length + '/' + (r.max || '?'), '#facc15']; return `<span style="display:inline-block;margin:1px 4px;font-size:12px;color:${c}">R${i + 1} ${t}</span>`; }).join('');
  const r = live(inBox), cars = NAMES.map((n, c) => btn((c === myCar ? '✓ ' : '') + n, 'car' + c, c === myCar, CARS[c])).join('');
  if (inBox >= 0 && busy(inBox)) h += `<div>Room ${inBox + 1} is busy racing. Try another room.</div>`;
  else if (r && r.host === me && !r.max) h += `<div>Create room ${inBox + 1}. Players: ${[2, 3, 4, 5].map(n => btn(n, 'n' + n, n === pick)).join('')}</div><div>Car: ${cars}</div>${btn('Create room', 'make', 0, '#16a34a')}${btn('Cancel', 'out')}`;
  else if (r && !r.max) h += '<div>The owner is setting up this room…</div>';
  else if (r && inside(r)) h += `<div>Room ${inBox + 1} (${r.members.length}/${r.max}): ${r.members.map(m => `<span style="color:${CARS[m.car]}">${esc(m.name)}</span>`).join(', ')}</div><div>${r.wait ? `<b style="font-size:20px">Starting in ${r.wait}…</b>` : 'Waiting for players…'}</div><div>${cars}</div>${r.host === me ? btn('Start now', 'go', 0, '#16a34a') + btn('Close room', 'out') : btn('Leave room', 'out')}`;
  else if (r) h += '<div>This room is full.</div>';
  h += `<div>${btn(muted ? '🔇 Sound off' : '🔊 Sound', 'mute')}</div>`;
  if (h === ui) return; ui = h; P.innerHTML = h; bh.frame({ x: 0, y: 8, w: 100, h: inBox >= 0 ? 40 : 14 });
}
P.addEventListener('pointerdown', e => {
  audio(); const a = e.target.dataset.a; if (!a) return;
  const r = rooms[inBox];
  if (a === 'mute') muted = !muted;
  else if (!r) return;
  else if (a[0] === 'n') pick = +a[1];
  else if (a.startsWith('car')) { myCar = +a[3]; if (r.host === me) { const m = r.members.find(m => m.id === me); if (m) m.car = myCar; } else bh.send({ k: 'car', r: inBox, car: myCar }); }
  else if (a === 'make') { r.max = pick; r.members = [{ id: me, name: pos.name, car: myCar }]; tell(inBox); }
  else if (a === 'go') start(inBox);
  else if (a === 'out') { const b = BOX(inBox); if (r.host === me) close(inBox); else bh.send({ k: 'leave', r: inBox }); bh.teleport((b.x + 2.5) * T, (b.y + 6.2) * T); inBox = -1; }
  ui = ''; draw();
});

// ---- the race
const keys = {}, touch = {};
const setKey = (k, v) => { keys[String(k).toLowerCase()] = v; };
bh.on('keydown', e => setKey(e.key, true)); bh.on('keyup', e => setKey(e.key, false));
onkeydown = e => setKey(e.key, true); onkeyup = e => setKey(e.key, false);
C.onpointerdown = C.onpointermove = e => { audio(); if (e.buttons || e.pointerType === 'touch') touch[e.pointerId] = [e.clientX, e.clientY]; };
C.onpointerup = C.onpointercancel = e => delete touch[e.pointerId];
const pads = () => { const w = innerWidth, h = innerHeight, s = Math.min(84, w / 5); return { a: [8, h - s - 16, s, s, '◀'], d: [16 + s, h - s - 16, s, s, '▶'], s: [w - 2 * s - 16, h - s - 16, s, s, 'BRAKE'], w: [w - s - 8, h - s - 16, s, s, 'GAS'] }; };

function begin(d) {
  const n = d.members.length, lane = W / n; let seed = d.seed; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  race = { r: d.r, lane, ids: d.members.map(m => m.id), order: [], t0: performance.now() + 4000, last: performance.now(), sent: 0, said: 4, cars: {},
    obs: Array.from({ length: 30 }, (_, i) => ({ x: 50 + rnd() * (W - 100), y: 1100 + i * ((LEN - 1800) / 30), type: i % 5 === 2 ? 'boost' : i % 4 === 1 ? 'oil' : 'wall' })) };
  d.members.forEach((m, i) => { const x = lane * (i + 0.5); race.cars[m.id] = { ...m, x, y: 0, tx: x, ty: 0, v: 0, boost: 0, spin: 0, seen: Date.now() }; });
  P.style.display = 'none'; C.style.display = 'block'; bh.lock(true); bh.frame({ x: 0, y: 0, w: 100, h: 100 }); requestAnimationFrame(tick);
}
function end() {
  const b = BOX(+race.r); race = null; ui = ''; inBox = -1; gain && (gain.gain.value = 0);
  for (const k in touch) delete touch[k];
  C.style.display = 'none'; P.style.display = ''; bh.lock(false); bh.teleport((b.x + 2.5) * T, (b.y + 6.2) * T); draw();
}
function box(x, y, w, h, color, r = 8) { G.fillStyle = color; G.beginPath(); G.roundRect(x, y, w, h, r); G.fill(); }
function text(t, x, y, size = 16, color = '#fff') { G.font = `800 ${size}px system-ui`; G.textAlign = 'center'; G.lineWidth = 4; G.strokeStyle = '#000a'; G.strokeText(t, x, y); G.fillStyle = color; G.fillText(t, x, y); }
function tick(now) {
  if (!race) return;
  const R = race, c = R.cars[me], dt = Math.min(0.05, (now - R.last) / 1000), left = Math.ceil((R.t0 - now) / 1000), w = innerWidth, h = innerHeight, B = pads(); R.last = now;
  if (left < R.said && left >= 0) { R.said = left; if (left < 4) sfx(left ? 'count' : 'go'); }
  const down = k => Object.values(touch).some(([x, y]) => x >= B[k][0] && x <= B[k][0] + B[k][2] && y >= B[k][1] && y <= B[k][1] + B[k][3]);
  const gas = keys.w || keys.arrowup || down('w'), brake = keys.s || keys.arrowdown || down('s');
  const steer = (keys.d || keys.arrowright || down('d') ? 1 : 0) - (keys.a || keys.arrowleft || down('a') ? 1 : 0);
  if (left <= 0 && !c.done) {
    c.boost -= dt; c.spin -= dt;
    c.v = c.boost > 0 ? 900 : Math.max(0, c.v + (brake ? -800 : gas ? (c.v < 620 ? 340 : -400) : -180) * dt);
    c.x = Math.max(24, Math.min(W - 24, c.x + (steer * 320 + (c.spin > 0 ? Math.sin(now / 60) * 260 : 0)) * dt)); c.y += c.v * dt;
    for (const o of R.obs) if (!o.hit && Math.abs(o.x - c.x) < 48 && Math.abs(o.y - c.y) < 55) { o.hit = true; if (o.type === 'boost') { c.boost = 1.5; sfx('boost'); } else if (o.type === 'oil') { c.spin = 1.2; c.v *= 0.6; sfx('oil'); } else { c.v *= 0.2; c.boost = 0; sfx('hit'); } }
    if (c.y >= LEN) { c.done = true; bh.send({ k: 'fin', r: R.r, t: Math.round(now - R.t0) }, R.ids); }
    if (now - R.sent > 100) { R.sent = now; bh.send({ k: 'p', r: R.r, x: Math.round(c.x), y: Math.round(c.y) }, R.ids); }
  }
  if (c.done) c.v = Math.max(0, c.v - 500 * dt);
  if (engine) { engine.frequency.value = 45 + c.v / 5; gain.gain.value = muted || R.close ? 0 : 0.012 + c.v / 60000; }
  if (C.width !== w || C.height !== h) { C.width = w; C.height = h; }
  const k = Math.min(w / W, h / 800), X = x => (w - W * k) / 2 + x * k, Y = y => h * 0.68 - (y - c.y) * k;
  box(0, 0, w, h, '#166534', 0); box(X(0), 0, W * k, h, '#334155', 0);
  for (let y = Math.floor(c.y / 160) * 160 - 480; y < c.y + 2000; y += 160) {
    for (let l = 1; l < R.ids.length; l++) box(X(l * R.lane) - 2, Y(y), 4, 80 * k, '#ffffff55', 0);
    for (const x of [-14, W]) box(X(x), Y(y), 14 * k, 80 * k, '#ef4444', 0);
  }
  for (let i = 0; i < 40; i++) box(X((i % 20) * 30), Y(LEN + (i < 20 ? 30 : 60)), 30 * k, 30 * k, (i + (i < 20 ? 0 : 1)) % 2 ? '#000' : '#fff', 0);
  for (const o of R.obs) {
    if (o.type === 'wall') { box(X(o.x - 30), Y(o.y + 18), 60 * k, 36 * k, '#f97316'); box(X(o.x - 30), Y(o.y + 4), 60 * k, 9 * k, '#fff', 0); }
    else if (o.type === 'oil') box(X(o.x - 32), Y(o.y + 24), 64 * k, 48 * k, '#020617', 30 * k);
    else { box(X(o.x - 28), Y(o.y + 30), 56 * k, 60 * k, '#06b6d4'); text('▲▲', X(o.x), Y(o.y - 8), 26 * k); }
  }
  if (left > 0) for (let i = 0; i < R.ids.length; i++) { G.strokeStyle = '#facc15'; G.lineWidth = 4; G.strokeRect(X(i * R.lane + 4), Y(80), (R.lane - 8) * k, 160 * k); }
  for (const id of R.ids) {
    const o = R.cars[id]; if (id !== me) { o.x += (o.tx - o.x) * 0.2; o.y += (o.ty - o.y) * 0.2; }
    for (const [dx, dy] of [[-28, 34], [18, 34], [-28, -12], [18, -12]]) box(X(o.x + dx), Y(o.y + dy), 10 * k, 22 * k, '#020617', 3);
    box(X(o.x - 22), Y(o.y + 40), 44 * k, 80 * k, CARS[o.car], 14 * k); box(X(o.x - 16), Y(o.y + 18), 32 * k, 24 * k, '#0f172a', 5);
    text((id === me ? '★ ' : '') + o.name, X(o.x), Y(o.y - 62), 12);
  }
  R.ids.forEach((id, i) => { const o = R.cars[id], x = 14 + i * 10; box(x, h * 0.2 + (1 - Math.min(1, o.y / LEN)) * h * 0.4, 8, 8, CARS[o.car], 4); });
  const place = R.order.includes(me) ? R.order.indexOf(me) + 1 : R.order.length + 1 + R.ids.filter(id => !R.order.includes(id) && R.cars[id].y > c.y).length;
  text(`Position ${place}/${R.ids.length}   ${Math.min(100, Math.floor(c.y / LEN * 100))}%   ${Math.max(0, (now - R.t0) / 1000).toFixed(1)}s`, w / 2, 66, 18);
  if (left > 0) text(Math.min(3, left), w / 2, h / 3, 90, '#facc15'); else if (left === 0) text('GO!', w / 2, h / 3, 90, '#4ade80');
  for (const [key, [x, y, s, t, label]] of Object.entries(B)) { box(x, y, s, t, down(key) ? '#f59e0bdd' : '#0f172a99', 16); text(label, x + s / 2, y + t / 2 + 6, label.length > 1 ? 15 : 28); }
  const gone = id => Date.now() - R.cars[id].seen > 6000;
  if (!R.close && (R.ids.every(id => R.order.includes(id) || (left < -5 && gone(id))) || (R.firstAt && Date.now() - R.firstAt > 30000) || now - R.t0 > 150000)) R.close = now + 8000;
  if (R.close) {
    box(w / 2 - 150, h * 0.18, 300, 70 + R.ids.length * 34, '#0f172aee', 16); text('Race results', w / 2, h * 0.18 + 32, 22, '#facc15');
    [...R.order, ...R.ids.filter(id => !R.order.includes(id))].forEach((id, i) => { const o = R.cars[id], done = R.order.includes(id); text(`${done ? PLACE[i] || i + 1 + 'th' : 'DNF'}  ${o.name}${done ? '  ' + (o.time / 1000).toFixed(1) + 's' : ''}`, w / 2, h * 0.18 + 68 + i * 34, 17, CARS[o.car]); });
    text('Back to the lobby in ' + Math.max(1, Math.ceil((R.close - now) / 1000)), w / 2, h * 0.18 + 66 + R.ids.length * 34, 12);
    if (now > R.close) return end();
  }
  requestAnimationFrame(tick);
}
bh.state();
