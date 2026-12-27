// Light Speed: lobby rooms and racing on a real track in the world, in Blockhaven's own cars. Upload as an Active script (or use installer.html).
const T = 48, TOTAL = 303, CARS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'], COLORS = ['red', 'blue', 'green', 'yellow', 'purple'], TYPES = ['gokart', 'familycar', 'vantor', 'sportbike', 'monstertruck'], NAMES = ['Go-Kart', 'Family Car', 'Supercar', 'Sportbike', 'Monster Truck'], PLACE = ['🥇 1st', '🥈 2nd', '🥉 3rd'];
const BOX = i => ({ x: 2 + (i % 5) * 7, y: 3 + Math.floor(i / 5) * 9 });   // tiles, 5x5; the installer builds the same ones
const rooms = {}, busyAt = {}; let me = null, pos = null, inBox = -1, myCar = 0, pick = 2, race = null, ui = '', asked = 0;
document.body.style.cssText = 'margin:0;font:600 14px system-ui;color:#fff;overflow:hidden;touch-action:none;user-select:none';
document.body.innerHTML = '<div id="p" style="background:#0f172ae6;padding:5px;text-align:center;height:100%;box-sizing:border-box;overflow:auto"></div>';
const P = document.getElementById('p');
onkeydown = e => bh.key(e.key, true); onkeyup = e => bh.key(e.key, false);   // keep driving when this panel has the keyboard

// ---- sound: all made in the browser, starts at the first tap
let ac, muted = false, note = 0;
function tone(f, d, type = 'square', v = 0.05, at = 0) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function audio() {
  if (!ac) ac = new AudioContext();
  ac.resume();
}
setInterval(() => {
  const n = note++, tune = race ? [330, 392, 494, 392, 440, 523, 659, 523, 349, 440, 523, 440, 294, 370, 440, 587] : [262, 0, 330, 0, 392, 0, 330, 0, 294, 0, 349, 0, 440, 0, 349, 0];
  if (tune[n % 16]) tone(tune[n % 16], 0.17, 'triangle', 0.035);
  if (n % (race ? 2 : 8) === 0) tone(race ? 82 : 131, 0.15, 'sine', 0.09);
}, 180);
const SFX = { claim: [523, 784], join: [440, 660], leave: [440, 300], count: [440], go: [880, 1175], finish: [523, 659, 784], win: [523, 659, 784, 1047, 784, 1047] };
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
  else if (d.k === 'start' && r && r.host === from) { busyAt[d.r] = Date.now(); delete rooms[d.r]; d.members.forEach((m, i) => { if (m.id !== me) bh.ride(m.id, TYPES[m.car], COLORS[i]); }); if (!race && d.members.some(m => m.id === me)) begin(d); }
  else if (d.k === 'busy') { busyAt[d.r] = Date.now(); if (from !== me) bh.ride(from, TYPES[d.car], COLORS[d.n]); }
  else if (d.k === 'out') { if (from !== me) bh.ride(from); }
  else if (d.k === 'fin' && race && d.r === race.r && race.cars[from] && !race.order.includes(from)) { race.cars[from].time = d.t; race.order.push(from); race.firstAt ||= Date.now(); sfx(from === me && race.order.length === 1 ? 'win' : 'finish'); }
  draw();
});

bh.on('state', s => {
  me = s.id; pos = s; if (me == null) return; if (race) return update(s);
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
setInterval(() => { const i = mine(); if (i !== undefined) tell(i); if (race) bh.send({ k: 'busy', r: race.r, car: race.cars[me].car, n: race.n }); }, 1000);
setInterval(() => { if (race) bh.state(); }, 100);

const btn = (label, a, on, color) => `<button data-a="${a}" style="margin:3px;padding:7px 11px;border:2px solid ${on ? '#fff' : '#000'};border-radius:8px;background:${color || (on ? '#f59e0b' : '#2563eb')};color:#fff;font:inherit;text-shadow:0 1px 2px #000">${label}</button>`;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function draw() {
  if (race) return;
  let h = Array.from({ length: 10 }, (_, i) => { const r = live(i), [t, c] = busy(i) ? ['BUSY', '#f87171'] : !r ? ['free', '#4ade80'] : [r.members.length + '/' + (r.max || '?'), '#facc15']; return `<span style="display:inline-block;margin:1px 4px;font-size:12px;color:${c}">R${i + 1} ${t}</span>`; }).join('');
  const r = live(inBox), cars = NAMES.map((n, c) => btn((c === myCar ? '✓ ' : '') + n, 'car' + c, c === myCar)).join('');
  if (inBox >= 0 && busy(inBox)) h += `<div>Room ${inBox + 1} is busy racing. Try another room.</div>`;
  else if (r && r.host === me && !r.max) h += `<div>Create room ${inBox + 1}. Players: ${[2, 3, 4, 5].map(n => btn(n, 'n' + n, n === pick)).join('')}</div><div>Car: ${cars}</div>${btn('Create room', 'make', 0, '#16a34a')}${btn('Cancel', 'out')}`;
  else if (r && !r.max) h += '<div>The owner is setting up this room…</div>';
  else if (r && inside(r)) h += `<div>Room ${inBox + 1} (${r.members.length}/${r.max}): ${r.members.map(m => `<span style="color:${CARS[r.members.indexOf(m)]}">${esc(m.name)}</span>`).join(', ')}</div><div>${r.wait ? `<b style="font-size:20px">Starting in ${r.wait}…</b>` : 'Waiting for players…'}</div><div>${cars}</div>${r.host === me ? btn('Start now', 'go', 0, '#16a34a') + btn('Close room', 'out') : btn('Leave room', 'out')}`;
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

// ---- the race: countdown in your own starting bay, then three long straights to the checkered line
function begin(d) {
  const n = d.members.findIndex(m => m.id === me);
  race = { r: d.r, n, ids: d.members.map(m => m.id), order: [], t0: Date.now() + 4000, said: 4, html: '', cars: {} };
  d.members.forEach(m => { race.cars[m.id] = { ...m, p: 0, seen: Date.now() }; });
  inBox = -1; bh.lock(true); bh.teleport(4.5 * T, (26.5 + n * 3) * T); bh.car(TYPES[race.cars[me].car], COLORS[n], 0); bh.zoom(0.7);
}
const progress = (x, y) => y < 40 ? x - 5 : y < 56 ? 105 + (110 - x) : 205 + (x - 10);
function end() {
  const i = +race.r, b = BOX(i); race = null; ui = '';
  bh.car(); bh.send({ k: 'out' }); bh.zoom(1); bh.lock(false); bh.teleport((b.x + 2.5) * T, (b.y + 6.2) * T); draw();
}
function update(s) {
  const R = race, now = Date.now(), c = R.cars[me], left = Math.ceil((R.t0 - now) / 1000);
  if (left < R.said && left >= 0) { R.said = left; if (left < 4) sfx(left ? 'count' : 'go'); if (!left) bh.lock(false); }
  for (const p of [s, ...s.players]) { const o = R.cars[p.id]; if (o && left <= 0) { o.p = progress(p.x / T, p.y / T); o.seen = now; } }
  if (!c.done && left <= 0 && s.y / T >= 56 && s.x / T >= 108) { c.done = true; bh.send({ k: 'fin', r: R.r, t: now - R.t0 }, R.ids); }
  const gone = id => now - R.cars[id].seen > 6000;
  if (!R.close && (R.ids.every(id => R.order.includes(id) || (left < -5 && gone(id))) || (R.firstAt && now - R.firstAt > 30000) || now - R.t0 > 180000)) R.close = now + 8000;
  if (R.close && now > R.close) return end();
  const place = R.order.includes(me) ? R.order.indexOf(me) + 1 : R.order.length + 1 + R.ids.filter(id => !R.order.includes(id) && R.cars[id].p > c.p).length;
  let h = left > 0 ? `<div style="font-size:44px">${Math.min(3, left)}</div>` : `<div style="font-size:18px">${left === 0 ? 'GO! ' : ''}Position ${place}/${R.ids.length} · ${Math.max(0, Math.min(100, Math.floor(c.p / TOTAL * 100)))}% · ${Math.floor((now - R.t0) / 1000)}s</div>`;
  if (R.close) h = '<div style="font-size:20px;color:#facc15">Race results</div>' + [...R.order, ...R.ids.filter(id => !R.order.includes(id))].map((id, i) => { const done = R.order.includes(id); return `<div style="color:${CARS[R.ids.indexOf(id)]}">${done ? PLACE[i] || i + 1 + 'th' : 'DNF'} ${esc(R.cars[id].name)}${done ? ' ' + (R.cars[id].time / 1000).toFixed(1) + 's' : ''}</div>`; }).join('');
  if (h !== R.html) { R.html = h; P.innerHTML = h; bh.frame({ x: 15, y: 8, w: 70, h: R.close ? 34 : 12 }); }
}
bh.state();
