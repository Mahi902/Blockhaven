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
// Blockhaven - soft procedural sound effects (no audio files needed).
// Everything is a quiet, muffled tap: short filtered-noise "ticks" and low sine "thocks" run through a
// low-pass filter and kept at a low level, so nothing is sharp, buzzy or loud.
let ctx = null, master = null, noiseBuf = null;
export let soundOn = true;

export function setSound(v) { soundOn = !!v; }

const VOLUME = 0.5;           // overall level (0-1)
const MUFFLE_HZ = 1800;       // everything above this is cut off

function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = MUFFLE_HZ; lp.Q.value = 0.4;
    master = ctx.createGain(); master.gain.value = VOLUME;
    master.connect(lp); lp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// a soft envelope: ~3 ms fade-in (no pops), then a quick fade-out
function env(a, t, vol, dur) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.01, dur));
  g.connect(master);
  return g;
}

/** low, round "thock" (kept below ~220 Hz so it reads as a soft thud, never a beep) */
function thock(freq, dur, vol, delay = 0, slideTo = null) {
  const a = ac(), t = a.currentTime + delay;
  const o = a.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  o.connect(env(a, t, vol, dur));
  o.start(t); o.stop(t + dur + 0.02);
}

/** a car horn blast: two detuned saw/triangle voices held at full level, then cut (the old one died away at once and was too quiet to hear) */
function horn(freq, dur, vol, delay = 0) {
  const a = ac(), t = a.currentTime + delay, g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  g.connect(master);
  for (const [type, f, v] of [['sawtooth', freq, 0.45], ['triangle', freq * 1.004, 0.8], ['square', freq * 2, 0.08]]) {
    const o = a.createOscillator(), og = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); og.gain.value = v;
    o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.02);
  }
}

/** dry "tick": a very short burst of band-limited noise (lower cutoff = more muffled) */
function tick(cutoff, dur, vol, delay = 0) {
  const a = ac(), t = a.currentTime + delay;
  const s = a.createBufferSource(); s.buffer = noiseBuf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.7;
  s.connect(f); f.connect(env(a, t, vol * 2.5, dur));   // filtered noise is naturally quiet
  s.start(t, Math.random() * 0.1); s.stop(t + dur + 0.02);
}

const SOUNDS = {
  step: () => tick(380 + Math.random() * 160, 0.035, 0.28),
  click: () => { tick(1500, 0.016, 0.18); tick(520, 0.03, 0.16, 0.004); },   // noise only: no pitch, so no beep
  pop: () => { tick(900, 0.035, 0.24); tick(380, 0.05, 0.2, 0.004); },
  place: () => { thock(170, 0.08, 0.16, 0, 110); tick(850, 0.03, 0.14); },
  delete: () => { tick(650, 0.08, 0.16); thock(150, 0.1, 0.14, 0, 80); },
  error: () => { thock(150, 0.07, 0.16); thock(115, 0.09, 0.16, 0.09); },
  sit: () => { thock(130, 0.13, 0.20, 0, 90); tick(420, 0.07, 0.10); },
  door: () => { thock(105, 0.11, 0.18, 0, 80); tick(300, 0.09, 0.12, 0.02); },
  good: () => { tick(700, 0.035, 0.22); tick(950, 0.035, 0.22, 0.08); tick(1250, 0.05, 0.22, 0.16); },
  chat: () => { tick(1300, 0.018, 0.20); tick(600, 0.03, 0.16, 0.004); },
  switch: () => { tick(1500, 0.016, 0.18); tick(1000, 0.022, 0.14, 0.035); },
  splash: () => { tick(950, 0.10, 0.24); tick(520, 0.14, 0.16, 0.035); thock(230, 0.09, 0.10, 0, 140); },
  purr: () => {
    const a = ac(), t = a.currentTime, s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 120; f.Q.value = 1.1;
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.45, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 1.6);
    const l = a.createOscillator(); l.frequency.value = 25; const lg = a.createGain(); lg.gain.value = 0.3; l.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1.7); l.start(t); l.stop(t + 1.7);
    thock(62, 1.3, 0.05, 0.05);
  },
  meow: () => { thock(520, 0.28, 0.07, 0, 380); thock(780, 0.2, 0.04, 0.02, 560); },
  snack: () => { tick(800, 0.03, 0.14); tick(700, 0.03, 0.14, 0.06); },
};

// ---- footsteps: each floor has a step sound. A world's admin panel can pick one per floor; otherwise it's guessed from the name.
// ---------------------------------------------------------------- vehicle engines: one continuous synth per driven vehicle
// A few detuned saw/square voices (the firing rate) go through soft clipping and a low-pass that opens with the revs, plus intake noise, wind,
// tyre screech and turbo whoosh. A gearbox keeps the revs rising and falling as the speed climbs, so it sounds like shifting, not a siren.
const ENG = {
  kart:  { lo: 85, hi: 270, idle: 0.3, cut: [1500, 4800], gears: [0, 0.34, 0.7, 1.8], vol: 0.2, rough: 0.1, v: 'buzz' },
  car:   { lo: 34, hi: 190, idle: 0.2, cut: [450, 2300], gears: [0, 0.16, 0.34, 0.54, 0.76, 1.8], vol: 0.24, rough: 0.2, v: 'v6' },
  bus:   { lo: 26, hi: 105, idle: 0.24, cut: [320, 1300], gears: [0, 0.2, 0.42, 0.66, 0.9, 1.8], vol: 0.3, rough: 0.34, v: 'diesel' },
  bike:  { lo: 70, hi: 900, idle: 0.25, cut: [1100, 8000], gears: [0, 0.14, 0.28, 0.43, 0.6, 0.78, 1.9], vol: 0.24, rough: 0.05, v: 'inline4' },
  super: { lo: 55, hi: 640, idle: 0.22, cut: [900, 7000], gears: [0, 0.15, 0.3, 0.46, 0.63, 0.82, 1.9], vol: 0.26, rough: 0.07, v: 'v10' },
};
let eng = null, engTimer = 0, engNoiseBuf = null;
function engNoise(a) {
  if (!engNoiseBuf) { engNoiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = engNoiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = a.createBufferSource(); n.buffer = engNoiseBuf; n.loop = true; return n;
}
function burst(a, dur, cut, vol, hp) {   // one short noise burst straight to the speakers (pops, blow-off)
  const t = a.currentTime, n = engNoise(a), f = a.createBiquadFilter(), g = a.createGain();
  f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); n.stop(t + dur + 0.05);
}
function engBuild(a, kind) {
  const P = ENG[kind], out = a.createGain(); out.gain.value = 0; out.connect(a.destination);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = kind === 'super' ? 2.2 : 1.4; lp.frequency.value = P.cut[0];
  const shaper = a.createWaveShaper(), curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.4); } shaper.curve = curve;
  const mix = a.createGain(); mix.gain.value = 0.55; mix.connect(shaper); shaper.connect(lp); lp.connect(out);
  const voices = [['sawtooth', 1, 0.5, 0], ['sawtooth', 2, 0.22, 9], ['square', 0.5, 0.28, -6]].map(([type, mul, v, det]) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.detune.value = det; o.frequency.value = P.lo * mul; g.gain.value = v; o.connect(g); g.connect(mix); o.start(); return { o, mul };
  });
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 10; lg.gain.value = 0.1; lfo.connect(lg); lg.connect(mix.gain); lfo.start();   // engine roughness
  const mk = (type, freq, q) => { const n = engNoise(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(out); n.start(); return { n, f, g }; };
  const intake = mk('bandpass', 600, 0.8), wind = mk('highpass', 900, 0.5), screech = mk('bandpass', 2000, 9), whoosh = mk('highpass', 2600, 0.6);
  return { kind, P, out, lp, mix, voices, lfo, lg, intake, wind, screech, whoosh, gear: 1, rpm: P.idle, shiftUntil: 0, thr: 0, boost: 0, nodes: [...voices.map(v => v.o), lfo, intake.n, wind.n, screech.n, whoosh.n] };
}
/** Call every frame while driving. s = { spd: speed as a fraction of the base top speed, thr: 0/1 gas, boost: 0/1, slip: 0..1 sliding, brake: 0/1 } */
export function engineSound(kind, s) {
  if (!soundOn || !ENG[kind]) { engineStop(); return; }
  const a = ac(); if (!eng || eng.kind !== kind) { engineStop(true); eng = engBuild(a, kind); }
  const e = eng, P = e.P, t = a.currentTime, G = P.gears.length - 1, spd = Math.max(0, s.spd);
  if (spd > P.gears[e.gear] && e.gear < G) { e.gear++; e.shiftUntil = t + 0.13; }                      // up-shift: revs drop, power cuts for a moment
  else if (e.gear > 1 && spd < P.gears[e.gear - 1] * 0.9) { e.gear--; e.shiftUntil = t + 0.08; }         // down-shift
  const lo = P.gears[e.gear - 1], hi = P.gears[e.gear], shifting = t < e.shiftUntil;
  let r = P.idle + (1 - P.idle) * Math.min(1, Math.max(0, (spd - lo) / (hi - lo)));
  if (s.thr && spd < 0.06) r = Math.max(r, 0.5);                                                          // revving from standstill
  if (shifting) r = Math.max(P.idle, r - 0.28);
  e.rpm += (r - e.rpm) * Math.min(1, 0.35 + (s.thr ? 0.1 : 0));
  const f0 = P.lo + (P.hi - P.lo) * e.rpm, tc = 0.04;
  for (const v of e.voices) v.o.frequency.setTargetAtTime(f0 * v.mul, t, tc);
  e.lp.frequency.setTargetAtTime(P.cut[0] + (P.cut[1] - P.cut[0]) * e.rpm * (s.thr ? 1 : 0.6), t, 0.06);
  e.lfo.frequency.setTargetAtTime(5 + e.rpm * 28, t, 0.1); e.lg.gain.setTargetAtTime(P.rough * (1.3 - e.rpm), t, 0.1);
  e.out.gain.setTargetAtTime(P.vol * (shifting ? 0.25 : s.thr ? 1 : 0.55) * (0.7 + 0.3 * e.rpm), t, 0.04);
  e.intake.f.frequency.setTargetAtTime(350 + e.rpm * 1400, t, 0.08); e.intake.g.gain.setTargetAtTime(s.thr ? 0.05 + e.rpm * 0.08 : 0.01, t, 0.08);
  e.wind.g.gain.setTargetAtTime(Math.min(0.1, Math.max(0, spd - 0.3) * 0.12), t, 0.15);
  const sl = s.slip || 0; e.screech.f.frequency.setTargetAtTime(1700 + sl * 1300 + Math.random() * 150, t, 0.05); e.screech.g.gain.setTargetAtTime(sl > 0.22 ? Math.min(0.11, (sl - 0.2) * 0.16) : 0, t, 0.05);
  e.whoosh.g.gain.setTargetAtTime(s.boost ? 0.06 : 0, t, 0.08);
  if (e.boost && !s.boost && spd > 0.5 && kind !== 'kart') burst(a, 0.4, 2500, 0.11, true);              // turbo blow-off when the boost ends
  if (kind === 'super' && e.thr && !s.thr && e.rpm > 0.5) { burst(a, 0.08, 900, 0.22); setTimeout(() => { if (eng === e) burst(a, 0.07, 700, 0.18); }, 70 + Math.random() * 80); }   // backfire pops on lift-off
  e.thr = s.thr ? 1 : 0; e.boost = s.boost ? 1 : 0;
  clearTimeout(engTimer); engTimer = setTimeout(() => engineStop(), 300);                                   // no updates (menu, paused): shut the engine off
}
export function engineStop(now) {
  clearTimeout(engTimer); const e = eng; if (!e) return; eng = null;
  try { const a = ctx, t = a.currentTime; e.out.gain.cancelScheduledValues(t); e.out.gain.setTargetAtTime(0, t, now ? 0.01 : 0.08); for (const n of e.nodes) n.stop(t + 0.4); } catch (_) {}
}

export const STEP_KINDS = ['soft', 'grass', 'wood', 'stone', 'tile', 'carpet', 'gravel', 'sand', 'snow', 'mud', 'metal', 'splash', 'silent'];
const STEPS = {
  soft: () => tick(380 + Math.random() * 160, 0.035, 0.28),
  grass: () => { tick(1400 + Math.random() * 300, 0.05, 0.16); tick(600, 0.04, 0.12, 0.01); },
  wood: () => { thock(140 + Math.random() * 25, 0.06, 0.2, 0, 100); tick(700, 0.025, 0.14); },
  stone: () => { tick(1100 + Math.random() * 300, 0.022, 0.26); thock(95, 0.04, 0.1); },
  tile: () => { tick(1700, 0.014, 0.24); tick(900, 0.02, 0.12, 0.006); },
  carpet: () => tick(220 + Math.random() * 60, 0.05, 0.22),
  gravel: () => { for (let i = 0; i < 4; i++) tick(900 + Math.random() * 700, 0.018, 0.15, i * 0.014 + Math.random() * 0.01); },
  sand: () => { tick(1100, 0.07, 0.12); tick(500, 0.05, 0.1, 0.012); },
  snow: () => { tick(450 + Math.random() * 120, 0.09, 0.2); tick(1200, 0.04, 0.06, 0.03); },
  mud: () => { thock(110, 0.09, 0.14, 0, 70); tick(350, 0.08, 0.14, 0.02); },
  metal: () => { thock(220, 0.05, 0.08); tick(1600, 0.03, 0.18); thock(330, 0.08, 0.04, 0.01); },
  splash: () => { tick(950, 0.08, 0.2); tick(520, 0.1, 0.12, 0.03); },
  horn: () => { for (const d of [0, 0.34]) { horn(420, 0.26, 0.5, d); horn(528, 0.26, 0.5, d); } },   // two-tone "beep beep"
  engine: () => { thock(78, 0.07, 0.09, 0, 52); tick(240, 0.04, 0.05, 0.02); },
  buzz: () => { for (let i = 0; i < 4; i++) tick(2400 + Math.random() * 600, 0.025, 0.05, i * 0.03); },
  silent: () => {},
};
let stepMap = {};
export function setStepMap(m) { stepMap = m && typeof m === 'object' ? m : {}; }
export function guessStep(f) {
  f = String(f || 'ground');
  if (f === 'water') return 'splash';
  if (/grass|turf|moss|ground/.test(f)) return 'grass';
  if (/wood|plank|parquet|maple|bamboo|deck|laminate|tatami/.test(f)) return 'wood';
  if (/carpet|rubber|vinyl|linoleum/.test(f)) return 'carpet';
  if (/gravel|pebble/.test(f)) return 'gravel';
  if (/sand|dirt|clay/.test(f)) return 'sand';
  if (/snow/.test(f)) return 'snow';
  if (/mud/.test(f)) return 'mud';
  if (/tile|marble|terrazzo|ice|hospital|travertine|checker/.test(f)) return 'tile';
  if (/stone|brick|slate|granite|concrete|asphalt|paver|sidewalk|cobble|court|sandstone|terracotta/.test(f)) return 'stone';
  return 'soft';
}
export function stepOn(floor) {
  if (!soundOn) return;
  const k = stepMap[floor || 'none'] || guessStep(floor);
  try { (STEPS[k] || STEPS.soft)(); } catch (e) { /* audio blocked */ }
}

export function sound(name) {
  if (!soundOn) return;
  try { (SOUNDS[name] || SOUNDS.click)(); } catch (e) { /* audio can be blocked until a gesture */ }
}

// ---- unlocking audio ----
// Browsers keep audio suspended until a tap / key press, and iOS also mutes Web Audio while the ring switch is
// on silent unless a media element is playing. The first gesture anywhere in the game fixes both, so the TV
// and piano are already live by the time you open them.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let mediaKick = null, kicked = false;
export function unlockAudio() {
  try {
    const a = ac();
    if (kicked && a.state === 'running') return true;      // already awake: nothing to do
    const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
    s.buffer = b; s.connect(a.destination); s.start(0);
    kicked = a.state === 'running';
    if (!mediaKick) { mediaKick = new Audio(SILENT_WAV); mediaKick.loop = true; mediaKick.setAttribute('playsinline', ''); }
    const pr = mediaKick.play(); if (pr && pr.catch) pr.catch(() => {});
  } catch (e) { /* no audio support */ }
  return audioReady();
}
export const audioReady = () => !!ctx && ctx.state === 'running';
const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown', 'click'];
function onGesture() {
  if (!unlockAudio()) { if (ctx && ctx.resume) ctx.resume().catch(() => {}); }
  if (audioReady()) UNLOCK_EVENTS.forEach(ev => window.removeEventListener(ev, onGesture, true));
}
if (typeof window !== 'undefined' && window.addEventListener) UNLOCK_EVENTS.forEach(ev => window.addEventListener(ev, onGesture, true));


// ---- music bus: full-range (the effects above are deliberately muffled; music is not) ----
let musicBus = null;
export function musicContext() {
  const a = ac();
  if (!musicBus) {
    musicBus = a.createGain(); musicBus.gain.value = 0.55;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
    // the synthesised tracks are written quietly, so lift them and let a limiter catch the peaks
    const lift = a.createGain(); lift.gain.value = 1.8;
    const lim = a.createDynamicsCompressor();
    lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
    musicBus.connect(lp); lp.connect(lift); lift.connect(lim); lim.connect(a.destination);
  }
  return { ctx: a, bus: musicBus, noise: noiseBuf };
}
