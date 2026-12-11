const B = globalThis.browser || chrome, st = B.storage.local;
const $ = s => document.querySelector(s);
const E = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) k === 'cls' ? e.className = p[k] : e[k] = p[k]; e.append(...c.filter(x => x != null && x !== false)); return e; };
let base = '', key = '', status = null, hosts = [], keys = {}, ping = null, tab = 'pub', timer = null;

const sget = k => { try { const p = st.get(k); if (p && p.then) return p; } catch { } return new Promise(r => st.get(k, r)); };
const sset = o => { try { st.set(o); } catch { } };
const norm = h => { h = h.trim(); if (!h) return ''; if (!/^https?:\/\//i.test(h)) h = 'https://' + h; try { return new URL(h).origin; } catch { return ''; } };
const hostOf = u => u.replace(/^https?:\/\//i, '');
const msg = e => e && e.name === 'AbortError' ? 'timed out after 10 s' : (e && e.message) || String(e);
const tf = (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 10000); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
const get = async p => {
  const t0 = performance.now(), r = await tf(base + p, { cache: 'no-store' }); ping = Math.round(performance.now() - t0);
  if (!r.ok) throw Error('Server answered ' + r.status); return r.json();
};
const adm = async body => {
  if (/^http:\/\//i.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/i.test(base)) throw Error('Refusing to send the key over plain http. Use https.');
  const r = await tf(base + '/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ adminKey: key, ...body }) });
  const j = await r.json().catch(() => ({})); if (j.error) throw Error(j.msg || j.error); if (!r.ok) throw Error('Server answered ' + r.status); return j;
};
const ago = t => { if (!t) return '-'; const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? (s / 60 | 0) + 'm' : s < 86400 ? (s / 3600 | 0) + 'h' : (s / 86400 | 0) + 'd'; };
const loading = t => E('div', { cls: 'mu c' }, E('i', { cls: 'sp' }), t);
const err = (el, m, retry) => el.replaceChildren(...[E('div', { cls: 'err', textContent: m }), retry ? E('div', { cls: 'row' }, E('button', { cls: 'g', textContent: 'Retry', onclick: retry })) : null].filter(Boolean));
const sec = (title, n, open, ...kids) => { const d = E('details', { open }, E('summary', {}, E('span', { textContent: title }), n != null ? E('span', { cls: 'n', textContent: n }) : null), ...kids); d.dataset.k = title; return d; };
const tbl = rows => E('table', {}, ...rows.filter(r => r[1] != null && r[1] !== '' && !(Array.isArray(r[1]) && !r[1].length)).map(([k, v]) => E('tr', {}, E('td', { textContent: k }), E('td', { textContent: Array.isArray(v) ? v.join(', ') : String(v) }))));
const stat = (v, l) => E('div', {}, E('b', { textContent: v ?? '-' }), E('span', { textContent: l }));
const noteText = n => !n ? '' : typeof n === 'string' ? n : (n.md || n.text || n.msg || '');
const players = s => Array.isArray(s.players) ? s.players[s.players.length - 1] ?? 0 : (s.rooms || []).reduce((a, r) => a + (r.players || 0), 0);
const snap = root => Object.fromEntries([...root.querySelectorAll('details[data-k]')].map(d => [d.dataset.k, d.open]));
const restore = (root, m) => root.querySelectorAll('details[data-k]').forEach(d => { if (d.dataset.k in m) d.open = m[d.dataset.k]; });

const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1500); };
const copy = async (txt, label) => {
  try { await navigator.clipboard.writeText(txt); } catch { const a = E('textarea', { value: txt }); document.body.append(a); a.select(); try { document.execCommand('copy'); } catch { } a.remove(); }
  toast(label + ' copied');
};
const touch = () => { const d = new Date(); $('#upd').textContent = 'Updated ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (ping != null ? ' \u00b7 ' + ping + ' ms' : ''); };

const worldRow = r => E('div', { cls: 'r' + (r.id ? ' cp' : ''), title: r.id ? 'Click to copy world ID' : '', onclick: r.id ? () => copy(r.id, 'World ID') : null },
  r.icon ? E('img', { src: base + r.icon, alt: '' }) : null,
  E('span', { cls: 't', title: r.desc || '', textContent: r.name }), r.locked ? E('span', { cls: 'tag', textContent: 'Locked' }) : null,
  E('span', { cls: 'n', textContent: (r.players || 0) + '/' + r.max }));

async function loadPublic(quiet) {
  const el = $('#pub'), m = snap(el);
  if (!quiet) el.replaceChildren(loading('Loading'));
  try {
    status = await get('/api/status');
    const s = status, rooms = [...(s.rooms || [])].sort((a, b) => (b.players || 0) - (a.players || 0)), nt = noteText(s.note), ct = s.contact || {};
    const contact = [...(ct.emails || []), ...(ct.phones || []), ...(ct.links || [])];
    const list = E('div', {}, ...(rooms.length ? rooms.map(r => { const e = worldRow(r); e.dataset.n = (r.name || '').toLowerCase(); return e; }) : [E('div', { cls: 'mu c', textContent: 'No public worlds' })]));
    const filt = rooms.length > 6 ? E('input', { type: 'search', placeholder: 'Filter worlds', oninput() { const q = this.value.trim().toLowerCase(); list.childNodes.forEach(n => n.hidden = !!q && !(n.dataset.n || '').includes(q)); } }) : null;
    el.replaceChildren(
      E('div', { cls: 'hd' }, E('img', { src: base + '/favicon.png', alt: '', onerror() { this.onerror = null; this.src = 'icons/icon48.png'; } }),
        E('div', {}, E('h1', {}, E('span', { cls: 'dot' + (s.off ? ' off' : '') }), s.name || 'BSS server'), E('div', { cls: 'mu', textContent: s.desc || '' }))),
      nt ? E('div', { cls: 'note', textContent: nt }) : null,
      E('div', { cls: 'stats' }, stat(players(s), 'online'), stat(rooms.length, 'worlds'), stat(s.maxWorlds, 'max worlds')),
      sec('Worlds', rooms.length, true, filt, list),
      sec('Server info', null, false, tbl([['Address', hostOf(base)], ['Status', s.off ? 'Off' : 'Online'], ['Creator', s.creator], ['Admins', s.admins], ['Version', s.cv], ['Contact', contact]])),
      E('div', { cls: 'row' }, E('button', { cls: 'g', textContent: 'Mini page', onclick: () => show('pg') }), E('button', { cls: 'g', textContent: 'Copy address', onclick: () => copy(hostOf(base), 'Address') }), E('button', { cls: 'g', textContent: 'Play', onclick: () => open('https://mahi902.github.io/Blockhaven/play.html') }))
    );
    restore(el, m); touch(); remember();
  } catch (e) {
    if (quiet) return void ($('#upd').textContent = 'Update failed, retrying');
    err(el, 'Could not reach that server. Check the address. (' + msg(e) + ')', () => loadPublic());
  }
}

async function worldDetail(id, box) {
  box.replaceChildren(loading('Loading'));
  try {
    const d = await adm({ action: 'world', id }), i = d.info || {}, mem = d.members || [], role = r => mem.filter(m => m.role === r).length;
    const online = mem.filter(m => m.on || m.online).map(m => m.name), roles = ['owner', 'admin', 'mod', 'builder'].filter(k => role(k)).map(k => role(k) + ' ' + k);
    box.replaceChildren(...[
      tbl([['ID', id], ['Owner', i.owner], ['Players', (i.players ?? '-') + '/' + (i.max ?? '-')], ['Public', i.public ?? i.pub], ['Frozen', i.frozen ? 'yes' : null], ['Whitelist', i.wl ? 'on' : null],
        ['Online', online], ['Members', mem.length ? mem.length + (roles.length ? ' (' + roles.join(' \u00b7 ') + ')' : '') : null], ['Bans', (d.bans || []).length]]),
      (d.chat || []).length ? sec('Recent chat', d.chat.length, false, E('div', { cls: 'feed' }, ...d.chat.slice(-30).reverse().map(c =>
        E('div', { cls: 'r' }, E('span', { cls: 't', style: 'white-space:normal', textContent: (c.name || c.who || '?') + ': ' + (c.text || c.msg || '') }), E('span', { cls: 'n', textContent: ago(c.t) }))))) : null,
      (d.bans || []).length ? sec('Bans', d.bans.length, false, ...d.bans.slice(0, 20).map(b => E('div', { cls: 'r' }, E('span', { cls: 't', textContent: b.name + (b.why ? ': ' + b.why : '') }), E('span', { cls: 'n', textContent: ago(b.at) })))) : null,
      E('div', { cls: 'row' }, E('button', { cls: 'g sm', textContent: 'Copy world ID', onclick: () => copy(id, 'World ID') }))
    ].filter(Boolean));
  } catch (e) { err(box, msg(e)); }
}

async function loadAdmin() {
  const out = $('#out'), m = snap(out);
  out.replaceChildren(loading('Checking key'));
  try {
    const [n] = await Promise.all([adm({ action: 'notes' }), status ? 0 : get('/api/status').then(s => status = s)]);
    if ($('#rem').checked) keys[base] = key; else delete keys[base]; sset({ keys });
    const s = status, rooms = s.rooms || [], notes = n.notes || [];
    const q = E('input', { placeholder: 'Search players, chat, worlds' }), res = E('div');
    const search = async () => {
      if (q.value.trim().length < 2) return res.replaceChildren();
      res.replaceChildren(loading('Searching'));
      try {
        const r = await adm({ action: 'search', q: q.value }), hits = [...(r.server || []).map(h => ({ ...h, w: 'Server' })), ...(r.results || []).flatMap(w => w.hits.map(h => ({ ...h, w: w.name })))];
        res.replaceChildren(...(hits.length ? hits.slice(0, 40).map(h => E('div', { cls: 'r' }, E('span', { cls: 'tag', textContent: h.kind }), E('span', { cls: 't', title: h.sub || '', textContent: h.text }), E('span', { cls: 'n', textContent: h.w }))) : [E('div', { cls: 'mu c', textContent: 'Nothing found' })]));
      } catch (e) { err(res, msg(e)); }
    };
    const kinds = [...new Set(notes.map(x => x.kind).filter(Boolean))], feed = E('div', { cls: 'feed' });
    const drawFeed = k => { const l = notes.filter(x => !k || x.kind === k).slice(0, 60); feed.replaceChildren(...(l.length ? l.map(x => E('div', { cls: 'r' },
      E('span', { cls: 'tag', textContent: x.kind || '' }), E('span', { cls: 't', style: 'white-space:normal', textContent: [x.world, x.who, x.text].filter(Boolean).join(' \u00b7 ') }), E('span', { cls: 'n', textContent: ago(x.t) }))) : [E('div', { cls: 'mu c', textContent: 'No events' })])); };
    drawFeed('');
    const sel = kinds.length > 1 ? E('select', { onchange() { drawFeed(this.value); } }, E('option', { value: '', textContent: 'All events' }), ...kinds.map(k => E('option', { value: k, textContent: k }))) : null;
    out.replaceChildren(
      E('div', { cls: 'stats' }, stat(players(s), 'online'), stat(rooms.length, 'worlds'), stat(notes.length, 'events')),
      E('form', { onsubmit: e => { e.preventDefault(); search(); } }, q, E('button', { textContent: 'Search' })), res,
      sec('Worlds', rooms.length, true, ...rooms.map(r => { const box = E('div'); let done = false;
        const d = E('details', {}, E('summary', {}, r.icon ? E('img', { src: base + r.icon, alt: '', style: 'width:18px;height:18px;border-radius:4px' }) : null, E('span', { cls: 't', textContent: r.name }), r.locked ? E('span', { cls: 'tag', textContent: 'Locked' }) : null, E('span', { cls: 'n', textContent: (r.players || 0) + '/' + r.max })), box);
        d.dataset.k = 'w' + r.id; d.ontoggle = () => { if (d.open && !done) { done = true; worldDetail(r.id, box); } }; return d; })),
      sec('Notifications', notes.length, false, sel, feed),
      E('div', { cls: 'row' }, E('button', { textContent: 'Open full admin panel', onclick: () => show('pg') }), E('button', { cls: 'g', textContent: 'Lock', onclick: () => { key = ''; $('#key').value = ''; $('#rem').checked = false; delete keys[base]; sset({ keys }); out.replaceChildren(); } }))
    );
    restore(out, m); touch();
  } catch (e) { err(out, /admin key|denied/i.test(msg(e)) ? 'Wrong admin key' : msg(e)); }
}

const tick = () => { clearInterval(timer); timer = null; if ($('#auto').checked && base && tab === 'pub') timer = setInterval(() => loadPublic(true), 15000); };
const show = t => {
  tab = t;
  document.querySelectorAll('#tabs button').forEach(x => { const on = x.dataset.t === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
  $('#pub').hidden = t !== 'pub'; $('#adm').hidden = t !== 'adm'; $('#pg').hidden = t !== 'pg';
  $('#bar').hidden = t === 'pg' || !base; $('#autol').hidden = t !== 'pub';
  if (t === 'pg') { const u = base ? base + '/?mini=1' : 'about:blank'; if ($('#fr').src !== u) $('#fr').src = u; }
  tick();
};

const drawHosts = () => $('#recent').replaceChildren(...hosts.map(h => E('span', { cls: 'chip' + (h === base ? ' on' : '') },
  E('button', { type: 'button', cls: 'cb', textContent: hostOf(h), title: h, onclick: () => setHost(h) }),
  E('button', { type: 'button', cls: 'cx', textContent: '\u00d7', title: 'Remove ' + hostOf(h), onclick: () => { hosts = hosts.filter(x => x !== h); sset({ hosts }); drawHosts(); } }))));
const remember = () => { if (hosts[0] === base) return; hosts = [base, ...hosts.filter(x => x !== base)].slice(0, 6); sset({ hosts }); drawHosts(); };
const setHost = h => {
  const b = norm(h); if (!b) return;
  if (b !== base) { status = null; ping = null; $('#out').replaceChildren(); $('#fr').src = 'about:blank'; key = keys[b] || ''; $('#key').value = key; $('#rem').checked = !!keys[b]; }
  base = b; $('#host').value = b; sset({ host: b }); drawHosts(); show(tab); loadPublic();
};

document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
$('#f').onsubmit = e => { e.preventDefault(); setHost($('#host').value); };
$('#af').onsubmit = e => { e.preventDefault(); key = $('#key').value; if (!base) return err($('#out'), 'Enter the server address first'); if (key) loadAdmin(); };
$('#rf').onclick = () => { if (tab === 'pub') loadPublic(); else if (tab === 'adm' && key) loadAdmin(); };
$('#auto').onchange = () => { sset({ auto: $('#auto').checked }); tick(); };

sget(['host', 'hosts', 'keys', 'auto']).then(v => {
  v = v || {}; hosts = v.hosts || []; keys = v.keys || {}; $('#auto').checked = !!v.auto;
  try { st.remove('key'); } catch { }
  drawHosts(); if (v.host) setHost(v.host);
});
