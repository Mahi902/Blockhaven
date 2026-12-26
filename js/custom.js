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
// Blockhaven - custom furniture: the player draws (or uploads) a piece, gets all 16 colours of it, and scripts what it does.
// Saved on this device only, so it works in your own single player worlds (online and LAN players do not have the art or script).
import { COLOR_NAMES, COLOR_HEX } from './config.js';
import { catalog, order, bumpTextures } from './catalog.js';
import * as W from './world.js';
import { h, button, swatches, openModal, closeModal, toast } from './ui.js';

const KEY = 'blockhaven.custom.v1', PX = 16;
const FIXED = ['#ffffff', '#c9cdd3', '#8b919a', '#33353c', '#000000', '#8a5a3b', '#c8955f', '#f6d43c', '#ff8a1f', '#e03c3c', '#2fa953', '#7fc6f6', '#3166e0', '#f8a5c9'];
const TEMPLATES = {
  'Decoration': '',
  'Sit': 'api.sit();',
  'Sleep': 'api.lie();',
  'Light on/off': "api.state.on = !api.state.on;\napi.state.stage = api.state.on ? 1 : 0;   // shows the Active drawing\napi.glow(api.state.on ? '#ffd27a' : null, 3);\napi.sound('switch');",
  'Menu': "api.modal({ title: api.def.name, body: api.ui.h('div', {},\n  api.ui.choice('Play a note', 'Ding', () => api.note(72, 1)),\n  api.ui.choice('Light it up', 'Glows for 5 seconds', () => api.glow('#7fc6f6', 3, 5000))) });",
  'Animate': "const s = api.state, run = s.run = (s.run || 0) + 1;\ns.on = !s.on;\nconst step = () => {\n  if (s.run !== run || !api.exists()) return;\n  s.stage = s.on ? 1 - (s.stage || 0) : 0;\n  api.save();\n  if (s.on) api.after(350, step);\n};\nstep();",
};

let list = [];
try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { list = []; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { toast('Storage is full. Use a smaller SVG.'); return false; } };

const shade = (hex, t) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)).toString(16).padStart(2, '0'); }).join('');
const paint = (v, base) => (v === 'M' ? base : v === 'L' ? shade(base, 0.35) : v === 'D' ? shade(base, -0.35) : v);
const uri = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const blank = d => new Array(d.w * PX * d.h * PX).fill(null);

function svgOf(d, color, stage) {
  if (!stage && d.own && d.own[color]) return d.own[color];
  const f = (stage && d.frames[1]) || d.frames[0], W0 = d.w * 48, H0 = d.h * 48, base = COLOR_HEX[color];
  const size = `width="${W0 * 2}" height="${H0 * 2}" viewBox="0 0 ${W0} ${H0}"`;
  if (f.svg) {   // uploaded art: every use of the chosen "main colour" is swapped for the variation colour
    const inner = f.key ? f.svg.replace(new RegExp(f.key + '(?![0-9a-f])', 'gi'), base) : f.svg;
    return `<svg xmlns="http://www.w3.org/2000/svg" ${size}><image width="${W0}" height="${H0}" href="${uri(inner).replace(/"/g, '%22')}"/></svg>`;
  }
  const s = 48 / PX, cols = d.w * PX;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} shape-rendering="crispEdges">${f.px.map((v, i) => (v ? `<rect x="${(i % cols) * s}" y="${Math.floor(i / cols) * s}" width="${s}" height="${s}" fill="${paint(v, base)}"/>` : '')).join('')}</svg>`;
}

function compile(code) { return new Function('api', `return (async () => {\n${code}\n})();`); }

function register(d) {
  let fn = null;
  if (d.script.trim()) { try { fn = compile(d.script); } catch (e) { console.warn('[custom]', d.name, e); } }
  const cache = new Map();
  catalog.set(d.id, {
    id: d.id, name: d.name, description: d.desc || 'Custom furniture', block: d.w * d.h, tip: d.tip || 'Use', custom: true, fn,
    stages: d.frames[1] ? 1 : 0, edge: false, npc: false, kind: '', live: false, colors: COLOR_NAMES, spriteW: d.w * 48, spriteH: d.h * 48, w: d.w, h: d.h, hasFunction: !!fn,
    url: (color, stage) => { const k = color + stage; if (!cache.has(k)) cache.set(k, uri(svgOf(d, color, stage))); return cache.get(k); },
  });
  if (!order.custom.includes(d.id)) order.custom.push(d.id);
}

export function loadCustom() {
  for (const d of list) { try { register(d); } catch (e) { console.warn('[custom] skipped', d && d.id, e); } }
}

function remove(id) {
  list = list.filter(d => d.id !== id); persist();
  W.begin(); W.world.items = W.world.items.filter(it => it.type !== id);
  catalog.delete(id); order.custom.splice(order.custom.indexOf(id), 1);
  bumpTextures(); W.touch();
}

/** The furniture maker. id = edit that piece; no id = a new one. done(id | null) runs after saving or deleting. */
export function openMaker(id, done) {
  const old = list.find(d => d.id === id);
  const d = old ? JSON.parse(JSON.stringify(old)) : { id: 'c_' + Date.now().toString(36), name: '', desc: '', tip: 'Use', w: 1, h: 1, frames: [null, null], own: {}, script: '' };
  if (!d.frames[0]) d.frames[0] = { px: blank(d) };
  let frame = 0, pen = 'M', color = old ? 'red' : 'blue', down = false, sure = false;

  const field = (label, el) => h('div', {}, h('div', { class: 'bh-label' }, label), el);
  const text = (key, max, ph) => { const i = h('input', { class: 'bh-input', type: 'text', maxlength: max, placeholder: ph, value: d[key] }); i.addEventListener('input', () => { d[key] = i.value; }); return i; };
  const select = (values, value, onChange) => { const s = h('select', { class: 'bh-input' }, values.map(v => h('option', { value: v }, String(v)))); s.value = value; s.addEventListener('change', () => onChange(s.value)); return s; };

  const canvas = h('canvas', { style: { width: '100%', maxWidth: '288px', touchAction: 'none', display: 'block', margin: '6px auto', borderRadius: '8px', cursor: 'crosshair', background: '#1e293b' } });
  const prev = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: '4px' } });
  const previews = () => {
    prev.replaceChildren(...COLOR_NAMES.map(c => h('img', { src: uri(svgOf(d, c, frame)), title: c, alt: c, style: { width: '100%', height: '40px', objectFit: 'contain', background: c === color ? '#0284c7' : '#0b1220', borderRadius: '6px', cursor: 'pointer' }, onClick: () => { color = c; draw(); previews(); } })));
  };
  const draw = () => {
    const f = d.frames[frame], cols = d.w * PX, rows = d.h * PX, c = canvas.getContext('2d');
    canvas.width = cols * 12; canvas.height = rows * 12;
    canvas.style.pointerEvents = f.svg || (!frame && d.own[color]) ? 'none' : 'auto';
    if (f.svg || (!frame && d.own[color])) {
      const img = new Image(); img.onload = () => c.drawImage(img, 0, 0, canvas.width, canvas.height); img.src = uri(svgOf(d, color, frame)); return;
    }
    f.px.forEach((v, i) => { const x = i % cols, y = Math.floor(i / cols); c.fillStyle = v ? paint(v, COLOR_HEX[color]) : ((x + y) % 2 ? '#24334d' : '#1e293b'); c.fillRect(x * 12, y * 12, 12, 12); });
  };
  const dot = e => {
    const f = d.frames[frame]; if (!f.px) return;
    const r = canvas.getBoundingClientRect(), cols = d.w * PX, x = Math.floor((e.clientX - r.left) / r.width * cols), y = Math.floor((e.clientY - r.top) / r.height * d.h * PX);
    if (x < 0 || y < 0 || x >= cols || y >= d.h * PX) return;
    f.px[y * cols + x] = pen; draw();
  };
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); down = true; canvas.setPointerCapture(e.pointerId); dot(e); });
  canvas.addEventListener('pointermove', e => { if (down) dot(e); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { down = false; previews(); }));

  const pens = h('div', { class: 'bh-swatches' });
  const penList = [['M', 'Main colour'], ['L', 'Light shade'], ['D', 'Dark shade'], ...FIXED.map(c => [c, c]), [null, 'Eraser']];
  const markPens = () => [...pens.children].forEach((b, i) => b.classList.toggle('on', penList[i][0] === pen));
  const paintPens = () => [...pens.children].forEach((b, i) => { const v = penList[i][0]; if (v) b.style.background = paint(v, COLOR_HEX[color]); });
  penList.forEach(([v, title]) => pens.append(h('button', { class: `bh-swatch${v ? '' : ' bh-swatch-none'}`, type: 'button', title, onClick: () => { pen = v; markPens(); } }, v === 'M' ? 'M' : v === 'L' ? 'L' : v === 'D' ? 'D' : v ? '' : 'X')));
  const refresh = () => { draw(); previews(); paintPens(); markPens(); };
  prev.addEventListener('click', paintPens);

  const upload = use => {
    const i = h('input', { type: 'file', accept: '.svg,image/svg+xml' });
    i.addEventListener('change', async () => {
      const file = i.files[0]; if (!file) return;
      let svg = await file.text();
      if (!/<svg[\s>]/i.test(svg) || svg.length > 200000) { toast('Pick an SVG file under 200 KB.'); return; }
      if (!/xmlns=/.test(svg)) svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      use(svg); refresh();
    });
    i.click();
  };
  const keyIn = h('input', { class: 'bh-input', type: 'text', maxlength: 7, placeholder: 'Main colour in your SVG, e.g. #ff0000', value: (d.frames[0] && d.frames[0].key) || '' });
  const goodKey = () => (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(keyIn.value.trim()) ? keyIn.value.trim() : '');
  keyIn.addEventListener('input', () => { for (const f of d.frames) if (f && f.svg) f.key = goodKey(); refresh(); });

  const size = key => select([1, 2, 3], d[key], v => {
    const was = { w: d.w, h: d.h }; d[key] = Number(v);
    for (const f of d.frames) if (f && f.px) { const n = blank(d); f.px.forEach((p, i) => { const x = i % (was.w * PX), y = Math.floor(i / (was.w * PX)); if (x < d.w * PX && y < d.h * PX) n[y * d.w * PX + x] = p; }); f.px = n; }
    refresh();
  });
  const script = h('textarea', { class: 'bh-input', rows: 9, spellcheck: 'false', placeholder: 'Empty = decoration. Your code gets "api", the same as function.js in the game.', style: { fontFamily: 'monospace', resize: 'vertical', whiteSpace: 'pre' } });
  script.value = d.script; script.addEventListener('input', () => { d.script = script.value; });
  script.addEventListener('keydown', e => e.stopPropagation());

  const save = () => {
    d.name = d.name.trim(); if (!d.name) { toast('Give it a name.'); return; }
    if (d.frames[0].px && !d.frames[0].px.some(Boolean) && !COLOR_NAMES.every(c => d.own[c])) { toast('Draw something or upload an SVG.'); return; }
    if (d.frames[1] && d.frames[1].px && !d.frames[1].px.some(Boolean)) d.frames[1] = null;
    try { compile(d.script); } catch (e) { toast('Script error: ' + e.message, 4000); return; }
    const before = list; list = [...list.filter(x => x.id !== d.id), d];
    if (!persist()) { list = before; return; }
    register(d); bumpTextures(); W.touch(); closeModal(); toast(d.name + ' saved.'); done(d.id);
  };

  const row = (...c) => h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, ...c);
  const body = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
    field('Name', text('name', 24, 'My chair')), field('Description', text('desc', 80, 'Optional')), field('Button label', text('tip', 24, 'Use')),
    row(field('Width (tiles)', size('w')), field('Height (tiles)', size('h')),
      field('Drawing', select(['Normal', 'Active'], 'Normal', v => { frame = v === 'Active' ? 1 : 0; if (!d.frames[frame]) d.frames[frame] = d.frames[0].px ? { px: d.frames[0].px.slice() } : { px: blank(d) }; refresh(); }))),
    canvas, pens,
    row(button('Upload SVG', { kind: 'blue', small: true, icon: 'upload', onClick: () => upload(svg => { d.frames[frame] = { svg, key: goodKey() }; }) }),
      button('Own SVG for this colour', { kind: 'blue', small: true, onClick: () => upload(svg => { d.own[color] = svg; frame = 0; }) }),
      button('Back to drawing', { kind: 'dark', small: true, onClick: () => { delete d.own[color]; if (d.frames[frame].svg) d.frames[frame] = { px: blank(d) }; refresh(); } })),
    keyIn,
    h('div', { class: 'bh-label' }, 'All 16 colours (tap one to view it)'), prev,
    field('Start from a script', select(Object.keys(TEMPLATES), 'Decoration', v => { d.script = script.value = TEMPLATES[v]; })),
    script,
    h('p', { class: 'bh-hint' }, 'Also available: api.sit(), api.lie(), api.run(), api.spin(), api.sway(), api.say(text), api.toast(text), api.sound(name), api.setNight(true), api.setWeather(name). Set api.state.stage = 1 to show the Active drawing. Only paste code you trust. Custom furniture stays on this device and is for single player.'));

  openModal({
    title: old ? 'Edit furniture' : 'New furniture', body, wide: true, locked: true,
    buttons: [
      ...(old ? [{ label: 'Delete', kind: 'red', onClick: () => { if (!sure) { sure = true; toast('Press Delete again to remove it and every placed copy here.', 3500); return; } remove(d.id); closeModal(); done(null); } }] : []),
      { label: 'Cancel', kind: 'dark', onClick: closeModal }, { label: 'Save', kind: 'green', onClick: save },
    ],
  });
  refresh();
}
