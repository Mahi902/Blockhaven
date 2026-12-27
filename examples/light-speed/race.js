// Light Speed: lobby rooms and racing. Upload as an Active script.
const T = 48, W = 600, LEN = 14000, CARS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'], NAMES = ['Blaze', 'Bolt', 'Viper', 'Comet', 'Phantom'];
const BOX = i => ({ x: 2 + (i % 5) * 7, y: 3 + Math.floor(i / 5) * 9 });   // tiles, 5x5; install.py builds the same ones
const rooms = {}; let me = null, pos = null, inBox = -1, myCar = 0, race = null, pick = 2, ui = '';
document.body.style.cssText = 'margin:0;font:600 15px system-ui;color:#fff;overflow:hidden;touch-action:none;user-select:none';
document.body.innerHTML = '<div id="p" style="background:#0f172ae6;padding:6px;text-align:center;height:100%;overflow:auto"></div><canvas id="c" style="display:none;position:fixed;inset:0;width:100%;height:100%"></canvas>';
const P = document.getElementById('p'), C = document.getElementById('c'), G = C.getContext('2d');
let ac, beat;
function tone(f, d, type = 'square', v = 0.05, at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function audio() { if (!ac) { ac = new AudioContext(); let n = 0; beat = setInterval(() => { const tune = race ? [220, 330, 440, 330, 262, 392, 523, 392] : [262, 0, 330, 0, 392, 0, 330, 0]; const f = tune[n++ % 8]; if (f) tone(f, 0.18, 'triangle', 0.03); if (race && n % 2) tone(55, 0.1, 'sawtooth', 0.04); }, 200); } ac.resume(); }
const sfx = k => ({ claim: [523, 784], join: [440, 660], count: [440], go: [880, 1175], hit: [90, 60], finish: [523, 659, 784, 1047] }[k].forEach((f, i) => tone(f, 0.2, 'square', 0.08, i * 0.1)));
const live = i => rooms[i] && Date.now() - rooms[i].seen < 4000 ? rooms[i] : null;
const beatRoom = i => { const r = rooms[i]; bh.send({ k: 'room', r: i, max: r.max, members: r.members, busy: r.busy }); };
const hosting = () => Object.keys(rooms).find(i => live(i) && rooms[i].host === me);

bh.on('msg', ({ from, data: d }) => {
  const r = rooms[d.r];
  if (d.k === 'claim') { if (!live(d.r)) { rooms[d.r] = { host: from, max: 0, members: [], busy: false, seen: Date.now() }; sfx('claim'); } }
  else if (d.k === 'room') { if (!live(d.r) || r.host === from) rooms[d.r] = { ...r, host: from, max: d.max, members: d.members, busy: d.busy, seen: Date.now() }; }
  else if (d.k === 'join' && r && r.host === me) { if (!r.busy && r.max && r.members.length < r.max && !r.members.some(m => m.id === from)) { r.members.push({ id: from, name: d.name, car: d.car }); r.fullAt = 0; sfx('join'); beatRoom(d.r); } }
  else if (d.k === 'leave' && r && r.host === me) { r.members = r.members.filter(m => m.id !== from); beatRoom(d.r); }
  else if (d.k === 'close' && r && r.host === from) delete rooms[d.r];
  else if (d.k === 'start' && r && r.host === from && d.members.some(m => m.id === me)) begin(d);
  else if (race && d.k === 'p' && race.cars[from]) Object.assign(race.cars[from], { tx: d.x, ty: d.y });
  else if (race && d.k === 'fin' && race.cars[from] && !race.order.includes(from)) { race.order.push(from); sfx('finish'); }
  draw();
});

bh.on('state', s => {
  me = s.id; pos = s; if (race || me == null) return;
  const tx = s.x / T, ty = s.y / T;
  let now = -1; for (let i = 0; i < 10; i++) { const b = BOX(i); if (tx >= b.x && tx < b.x + 5 && ty >= b.y && ty < b.y + 5) now = i; }
  if (now !== inBox) {
    const old = rooms[inBox];
    if (old && old.host === me && !old.busy) { bh.send({ k: 'close', r: inBox }); delete rooms[inBox]; }
    else if (old && old.members.some(m => m.id === me)) bh.send({ k: 'leave', r: inBox });
    inBox = now; if (now >= 0 && !live(now) && hosting() === undefined) bh.send({ k: 'claim', r: now });
  }
  const r = live(inBox);
  if (r && r.host !== me && r.max && !r.busy && r.members.length < r.max && !r.members.some(m => m.id === me)) bh.send({ k: 'join', r: inBox, name: s.name, car: myCar });
  draw();
});

function startRoom(i) {
  const r = rooms[i]; if (r.busy || r.members.length < 2) return bh.toast('At least 2 players are needed');
  r.busy = true; bh.send({ k: 'start', r: i, members: r.members, seed: Math.floor(Math.random() * 1e9) }); beatRoom(i);
}
setInterval(() => {
  bh.state();
  const i = hosting(); if (i === undefined) return;
  const r = rooms[i]; r.seen = Date.now();
  const here = new Set([me, ...(pos?.players || []).map(p => p.id)]); r.members = r.members.filter(m => here.has(m.id));
  if (r.max && r.members.length === r.max && !r.busy) { r.fullAt ||= Date.now() + 5000; if (Date.now() >= r.fullAt) startRoom(i); } else r.fullAt = 0;
  if (r.busy && Date.now() - (r.since ||= Date.now()) > 120000) { bh.send({ k: 'close', r: i }); delete rooms[i]; return; }
}, 250);
setInterval(() => { const i = hosting(); if (i !== undefined) beatRoom(i); }, 1000);

const btn = (label, act, on) => `<button data-a="${act}" style="margin:3px;padding:6px 12px;border:2px solid #000;border-radius:8px;background:${on ? '#f59e0b' : '#2563eb'};color:#fff;font:inherit">${label}</button>`;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function draw() {
  if (race) return;
  let h = Array.from({ length: 10 }, (_, i) => { const r = live(i); return `<span style="margin:0 5px;font-size:12px;color:${!r ? '#4ade80' : r.busy ? '#f87171' : '#facc15'}">R${i + 1} ${!r ? 'free' : r.busy ? 'busy' : r.members.length + '/' + (r.max || '?')}</span>`; }).join('');
  const r = live(inBox);
  if (r) {
    const cars = NAMES.map((n, c) => btn(n, 'car' + c, c === myCar)).join('');
    if (r.busy) h += '<div>This room is busy</div>';
    else if (r.host === me && !r.max) h += `<div>Create room ${inBox + 1}: players ${[2, 3, 4, 5].map(n => btn(n, 'n' + n, n === pick)).join('')}</div><div>${cars}</div>${btn('Create room', 'make')}`;
    else if (!r.max) h += '<div>The owner is setting up this room</div>';
    else h += `<div>${r.members.map(m => esc(m.name)).join(', ')} (${r.members.length}/${r.max})</div><div>${cars}</div>${r.host === me ? btn('Start now', 'go') + btn('Close room', 'out') : btn('Leave room', 'out')}`;
  }
  if (h === ui) return; ui = h; P.innerHTML = h; bh.frame({ x: 0, y: 8, w: 100, h: r ? 34 : 8 });
}
P.addEventListener('pointerdown', e => {
  audio(); const a = e.target.dataset.a, r = rooms[inBox]; if (!a || !r) return;
  if (a[0] === 'n') pick = +a[1];
  else if (a[0] === 'c') { myCar = +a[3]; const m = r.members.find(m => m.id === me); if (m) { if (r.host === me) m.car = myCar; else { bh.send({ k: 'leave', r: inBox }); } } }
  else if (a === 'make') { r.max = pick; r.members = [{ id: me, name: pos.name, car: myCar }]; beatRoom(inBox); }
  else if (a === 'go') startRoom(inBox);
  else if (a === 'out') { const b = BOX(inBox); if (r.host === me) { bh.send({ k: 'close', r: inBox }); delete rooms[inBox]; } else bh.send({ k: 'leave', r: inBox }); bh.teleport((b.x + 2.5) * T, (b.y + 6.5) * T); inBox = -1; }
  ui = ''; draw();
});
addEventListener('pointerdown', audio);

const keys = {};
const setKey = (k, v) => { keys[String(k).toLowerCase()] = v; };
bh.on('keydown', e => setKey(e.key, true)); bh.on('keyup', e => setKey(e.key, false));
onkeydown = e => setKey(e.key, true); onkeyup = e => setKey(e.key, false);
const touch = {};
C.onpointerdown = C.onpointermove = e => { if (e.buttons) touch[e.pointerId] = [e.clientX / innerWidth, e.clientY / innerHeight]; };
C.onpointerup = C.onpointercancel = e => delete touch[e.pointerId];

function begin(d) {
  audio(); const n = d.members.length, lane = W / n; let s = d.seed; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  race = { r: d.r, n, lane, ids: d.members.map(m => m.id), order: [], t0: performance.now() + 4000, sent: 0, last: performance.now(), said: 4, cars: {},
    obs: Array.from({ length: 36 }, (_, i) => ({ x: 40 + rnd() * (W - 80), y: 900 + i * ((LEN - 1500) / 36) })) };
  d.members.forEach((m, i) => { const x = lane * (i + 0.5); race.cars[m.id] = { ...m, x, y: 0, tx: x, ty: 0, v: 0, lane: i }; });
  P.style.display = 'none'; C.style.display = 'block'; bh.lock(true); bh.frame({ x: 0, y: 0, w: 100, h: 100 }); requestAnimationFrame(tick);
}
function end() {
  const i = race.r; race = null; ui = ''; inBox = -1; C.style.display = 'none'; P.style.display = ''; bh.lock(false);
  if (rooms[i]?.host === me) { bh.send({ k: 'close', r: +i }); delete rooms[i]; }
  const b = BOX(+i); bh.teleport((b.x + 2.5) * T, (b.y + 6.5) * T); draw();
}
function tick(now) {
  if (!race) return;
  const R = race, c = R.cars[me], dt = Math.min(0.05, (now - R.last) / 1000), left = Math.ceil((R.t0 - now) / 1000); R.last = now;
  if (left < R.said && left >= 0) { R.said = left; sfx(left ? 'count' : 'go'); }
  const t = Object.values(touch), gas = keys.w || keys.arrowup || t.some(p => p[0] > 0.66), brake = keys.s || keys.arrowdown || t.some(p => p[0] > 0.34 && p[0] < 0.66);
  const steer = (keys.d || keys.arrowright || t.some(p => p[0] < 0.34 && p[0] > 0.17) ? 1 : 0) - (keys.a || keys.arrowleft || t.some(p => p[0] <= 0.17) ? 1 : 0);
  if (left <= 0 && !R.order.includes(me)) {
    c.v = Math.max(0, Math.min(620, c.v + (gas ? 320 : brake ? -700 : -150) * dt));
    c.x = Math.max(20, Math.min(W - 20, c.x + steer * 300 * dt)); c.y += c.v * dt;
    for (const o of R.obs) if (!o.hit && Math.abs(o.x - c.x) < 45 && Math.abs(o.y - c.y) < 50) { o.hit = true; c.v *= 0.25; sfx('hit'); }
    if (c.y >= LEN) bh.send({ k: 'fin', r: R.r }, R.ids);
    if (now - R.sent > 100) { R.sent = now; bh.send({ k: 'p', x: Math.round(c.x), y: Math.round(c.y) }, R.ids); }
  }
  C.width = innerWidth; C.height = innerHeight;
  const k = Math.min(innerWidth / W, innerHeight / 700), Y = y => innerHeight * 0.75 - (y - c.y) * k, X = x => (innerWidth - W * k) / 2 + x * k;
  G.fillStyle = '#166534'; G.fillRect(0, 0, C.width, C.height); G.fillStyle = '#334155'; G.fillRect(X(0), 0, W * k, C.height);
  G.fillStyle = '#ffffff55'; for (let l = 1; l < R.n; l++) for (let y = Math.floor(c.y / 120) * 120 - 360; y < c.y + 1500; y += 120) G.fillRect(X(l * R.lane) - 2, Y(y), 4, 60 * k);
  for (let i = 0; i < 20; i++) { G.fillStyle = i % 2 ? '#000' : '#fff'; G.fillRect(X(i * 30), Y(LEN), 30 * k, 30 * k); }
  G.fillStyle = '#f97316'; for (const o of R.obs) G.fillRect(X(o.x - 25), Y(o.y + 20), 50 * k, 40 * k);
  if (left > 0) { G.strokeStyle = '#facc15'; G.lineWidth = 4; for (let i = 0; i < R.n; i++) G.strokeRect(X(i * R.lane + 4), Y(80), (R.lane - 8) * k, 160 * k); }
  G.textAlign = 'center';
  for (const id of R.ids) { const o = R.cars[id]; if (id !== me) { o.x += (o.tx - o.x) * 0.2; o.y += (o.ty - o.y) * 0.2; }
    G.fillStyle = CARS[o.car]; G.beginPath(); G.roundRect(X(o.x - 22), Y(o.y + 40), 44 * k, 80 * k, 12 * k); G.fill();
    G.fillStyle = '#0f172a'; G.fillRect(X(o.x - 16), Y(o.y + 18), 32 * k, 20 * k); G.fillStyle = '#fff'; G.font = '600 13px system-ui'; G.fillText(o.name, X(o.x), Y(o.y + 48)); }
  G.font = '700 22px system-ui'; G.fillText(Math.min(100, Math.floor(c.y / LEN * 100)) + '%', innerWidth / 2, 70);
  G.font = '800 64px system-ui'; if (left > 0) G.fillText(Math.min(3, left), innerWidth / 2, innerHeight / 3); else if (left === 0) G.fillText('GO!', innerWidth / 2, innerHeight / 3);
  G.font = '700 24px system-ui'; R.order.slice(0, 3).forEach((id, i) => G.fillText(['1st ', '2nd ', '3rd '][i] + R.cars[id].name, innerWidth / 2, 110 + i * 30));
  G.font = '12px system-ui'; G.fillText('Keys: WASD or arrows. Touch: left side steers, middle brakes, right side accelerates', innerWidth / 2, innerHeight - 10);
  if (R.order.length === R.n || (R.order.length && (R.endAt ||= now + 30000) < now) || now - R.t0 > 90000) R.close ||= now + 6000;
  if (R.close && now > R.close) return end();
  requestAnimationFrame(tick);
}
bh.state();
