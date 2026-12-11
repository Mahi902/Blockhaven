const B = globalThis.browser || chrome, st = B.storage.local;
const $ = s => document.querySelector(s);
const E = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) k === 'cls' ? e.className = p[k] : e[k] = p[k]; e.append(...c.filter(x => x != null && x !== false)); return e; };
let base = '', key = '', status = null;

const norm = h => { h = h.trim(); if (!h) return ''; if (!/^https?:\/\//i.test(h)) h = 'https://' + h; try { return new URL(h).origin; } catch { return ''; } };
const get = async p => { const r = await fetch(base + p, { cache: 'no-store' }); if (!r.ok) throw Error('Server answered ' + r.status); return r.json(); };
const adm = async body => {
  const r = await fetch(base + '/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ adminKey: key, ...body }) });
  const j = await r.json().catch(() => ({})); if (j.error) throw Error(j.msg || j.error); if (!r.ok) throw Error('Server answered ' + r.status); return j;
};
const ago = t => { if (!t) return '-'; const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? (s / 60 | 0) + 'm' : s < 86400 ? (s / 3600 | 0) + 'h' : (s / 86400 | 0) + 'd'; };
const err = (el, m) => el.replaceChildren(E('div', { cls: 'err', textContent: m }));
const sec = (title, n, open, ...kids) => E('details', { open }, E('summary', {}, E('span', { textContent: title }), n != null ? E('span', { cls: 'n', textContent: n }) : null), ...kids);
const tbl = rows => E('table', {}, ...rows.filter(r => r[1] != null && r[1] !== '' && !(Array.isArray(r[1]) && !r[1].length)).map(([k, v]) => E('tr', {}, E('td', { textContent: k }), E('td', { textContent: Array.isArray(v) ? v.join(', ') : String(v) }))));
const stat = (v, l) => E('div', {}, E('b', { textContent: v ?? '-' }), E('span', { textContent: l }));
const noteText = n => !n ? '' : typeof n === 'string' ? n : (n.md || n.text || n.msg || '');
const players = s => Array.isArray(s.players) ? s.players[s.players.length - 1] ?? 0 : (s.rooms || []).reduce((a, r) => a + (r.players || 0), 0);
const worldRow = r => E('div', { cls: 'r' }, r.icon ? E('img', { src: base + r.icon }) : null,
  E('span', { cls: 't', title: r.desc || '', textContent: (r.locked ? '🔒 ' : '') + r.name }), E('span', { cls: 'n', textContent: (r.players || 0) + '/' + r.max }));

async function loadPublic() {
  const el = $('#pub'); el.replaceChildren(E('div', { cls: 'mu c' }, E('i', { cls: 'sp' }), 'Loading…'));
  try {
    status = await get('/api/status');
    const s = status, rooms = s.rooms || [], nt = noteText(s.note), ct = s.contact || {};
    const contact = [...(ct.emails || []), ...(ct.phones || []), ...(ct.links || [])];
    el.replaceChildren(
      E('div', { cls: 'hd' }, E('img', { src: base + '/favicon.png', onerror() { this.onerror = null; this.src = 'icons/icon48.png'; } }),
        E('div', {}, E('h1', {}, E('span', { cls: 'dot' + (s.off ? ' off' : '') }), s.name || 'BSS server'), E('div', { cls: 'mu', textContent: s.desc || '' }))),
      nt ? E('div', { cls: 'note', textContent: nt }) : null,
      E('div', { cls: 'stats' }, stat(players(s), 'online'), stat(rooms.length, 'worlds'), stat(s.maxWorlds, 'max worlds')),
      sec('Worlds', rooms.length, true, ...(rooms.length ? rooms.sort((a, b) => b.players - a.players).map(worldRow) : [E('div', { cls: 'mu', textContent: 'No public worlds' })])),
      sec('Server info', null, false, tbl([['Status', s.off ? 'Off' : 'Online'], ['Creator', s.creator], ['Admins', s.admins], ['Version', s.cv], ['Contact', contact]])),
      E('div', { cls: 'row' }, E('button', { cls: 'g', textContent: 'Mini page', onclick: () => show('pg') }), E('button', { cls: 'g', textContent: 'Play', onclick: () => open('https://mahi902.github.io/Blockhaven/play.html') }))
    );
  } catch (e) { err(el, 'Could not reach that server. Check the address. (' + e.message + ')'); }
}

async function worldDetail(id, box) {
  box.replaceChildren(E('div', { cls: 'mu c' }, E('i', { cls: 'sp' }), 'Loading…'));
  try {
    const d = await adm({ action: 'world', id }), i = d.info || {}, mem = d.members || [], role = r => mem.filter(m => m.role === r).length;
    const online = mem.filter(m => m.on || m.online).map(m => m.name);
    box.replaceChildren(
      tbl([['ID', id], ['Owner', i.owner], ['Players', (i.players ?? '-') + '/' + (i.max ?? '-')], ['Public', i.public ?? i.pub], ['Frozen', i.frozen ? 'yes' : null], ['Whitelist', i.wl ? 'on' : null],
        ['Online', online], ['Members', mem.length + (mem.length ? ' (' + ['owner', 'admin', 'mod', 'builder'].filter(k => role(k)).map(k => role(k) + ' ' + k).join(' · ') + ')' : '')], ['Bans', (d.bans || []).length]]),
      (d.chat || []).length ? sec('Recent chat', d.chat.length, false, E('div', { cls: 'feed' }, ...d.chat.slice(-30).reverse().map(c =>
        E('div', { cls: 'r' }, E('span', { cls: 't', style: 'white-space:normal', textContent: (c.name || c.who || '?') + ': ' + (c.text || c.msg || '') }), E('span', { cls: 'n', textContent: ago(c.t) }))))) : null,
      (d.bans || []).length ? sec('Bans', d.bans.length, false, ...d.bans.slice(0, 20).map(b => E('div', { cls: 'r' }, E('span', { cls: 't', textContent: b.name + (b.why ? ' — ' + b.why : '') }), E('span', { cls: 'n', textContent: ago(b.at) })))) : null
    );
  } catch (e) { err(box, e.message); }
}

async function loadAdmin() {
  const out = $('#out'); out.replaceChildren(E('div', { cls: 'mu c' }, E('i', { cls: 'sp' }), 'Checking key…'));
  try {
    const [n] = await Promise.all([adm({ action: 'notes' }), status ? 0 : get('/api/status').then(s => status = s)]);
    st.set({ key });
    const s = status, rooms = s.rooms || [], notes = n.notes || [];
    const q = E('input', { placeholder: 'Search players, chat, worlds…' }), res = E('div');
    const search = async () => {
      if (q.value.trim().length < 2) return res.replaceChildren();
      res.replaceChildren(E('div', { cls: 'mu', textContent: 'Searching…' }));
      try {
        const r = await adm({ action: 'search', q: q.value }), hits = [...(r.server || []).map(h => ({ ...h, w: 'Server' })), ...(r.results || []).flatMap(w => w.hits.map(h => ({ ...h, w: w.name })))];
        res.replaceChildren(...(hits.length ? hits.slice(0, 40).map(h => E('div', { cls: 'r' }, E('span', { cls: 'tag', textContent: h.kind }), E('span', { cls: 't', title: h.sub || '', textContent: h.text }), E('span', { cls: 'n', textContent: h.w }))) : [E('div', { cls: 'mu', textContent: 'Nothing found' })]));
      } catch (e) { err(res, e.message); }
    };
    out.replaceChildren(
      E('div', { cls: 'stats' }, stat(players(s), 'online'), stat(rooms.length, 'worlds'), stat(notes.length, 'events')),
      E('form', { onsubmit: e => { e.preventDefault(); search(); } }, q, E('button', { textContent: 'Search' })), res,
      sec('Worlds', rooms.length, true, ...rooms.map(r => { const box = E('div'); let done = false;
        const d = E('details', {}, E('summary', {}, r.icon ? E('img', { src: base + r.icon, style: 'width:18px;height:18px;border-radius:4px' }) : null, E('span', { cls: 't', textContent: (r.locked ? '🔒 ' : '') + r.name }), E('span', { cls: 'n', textContent: (r.players || 0) + '/' + r.max })), box);
        d.ontoggle = () => { if (d.open && !done) { done = true; worldDetail(r.id, box); } }; return d; })),
      sec('Notifications', notes.length, false, E('div', { cls: 'feed' }, ...(notes.length ? notes.slice(0, 60).map(x => E('div', { cls: 'r' },
        E('span', { cls: 'tag', textContent: x.kind || '' }), E('span', { cls: 't', style: 'white-space:normal', textContent: [x.world, x.who, x.text].filter(Boolean).join(' · ') }), E('span', { cls: 'n', textContent: ago(x.t) }))) : [E('div', { cls: 'mu', textContent: 'No events' })]))),
      E('div', { cls: 'row' }, E('button', { textContent: 'Open full admin panel', onclick: () => show('pg') }), E('button', { cls: 'g', textContent: 'Lock', onclick: () => { key = ''; $('#key').value = ''; st.remove('key'); out.replaceChildren(); } }))
    );
  } catch (e) { err(out, /admin key|denied/i.test(e.message) ? 'Wrong admin key' : e.message); }
}

const show = t => { document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t)); $('#pub').hidden = t !== 'pub'; $('#adm').hidden = t !== 'adm'; $('#pg').hidden = t !== 'pg'; if (t === 'pg') { const u = base ? base + '/?mini=1' : 'about:blank'; if ($('#fr').src !== u) $('#fr').src = u; } };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
$('#f').onsubmit = e => { e.preventDefault(); const b = norm($('#host').value); if (!b) return; if (b !== base) { status = null; $('#out').replaceChildren(); $('#fr').src = 'about:blank'; } base = b; $('#host').value = b; st.set({ host: b }); loadPublic(); };
$('#af').onsubmit = e => { e.preventDefault(); key = $('#key').value; if (!base) return err($('#out'), 'Enter the server address first'); if (key) loadAdmin(); };
const init = v => { v = v || {}; if (v.host) { base = v.host; $('#host').value = v.host; loadPublic(); } if (v.key) { key = $('#key').value = v.key; } };
try { const p = st.get(['host', 'key']); p && p.then ? p.then(init) : null; } catch { st.get(['host', 'key'], init); }
