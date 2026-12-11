const $ = s => document.querySelector(s), E = (t, p = {}, ...c) => { const e = document.createElement(t); Object.assign(e, p); e.append(...c); return e; };
const st = (globalThis.browser || chrome).storage.local;
let base = '';
const norm = h => { h = h.trim().replace(/\/+$/, ''); return h ? (/^https?:\/\//.test(h) ? h : 'https://' + h) : ''; };
const get = async p => { const r = await fetch(base + p); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); };
const post = async (p, b) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || j.msg || 'HTTP ' + r.status); return j; };
const err = (el, m) => el.replaceChildren(E('div', { className: 'err', textContent: m }));
const sec = (title, open, ...kids) => E('details', { open }, E('summary', { textContent: title }), ...kids);
const tbl = rows => E('table', {}, ...rows.map(([k, v]) => E('tr', {}, E('td', { textContent: k }), E('td', { textContent: Array.isArray(v) ? v.join(', ') : String(v ?? '-') }))));

async function loadPublic() {
  const el = $('#pub'); el.textContent = 'Loading…';
  try {
    const s = await get('/api/status');
    const rooms = s.rooms || [];
    el.replaceChildren(
      E('h1', { textContent: s.name || 'Server' }),
      E('div', { className: 'mu', textContent: (s.off ? 'OFF · ' : '') + (s.desc || '') }),
      sec('Info', false, tbl([['Creator', s.creator], ['Admins', s.admins], ['Version', s.cv], ['Note', s.note?.text || s.note]])),
      sec('Worlds (' + rooms.length + ')', true, ...(rooms.length ? rooms.map(r => E('div', { className: 'r' },
        r.icon ? E('img', { src: base + r.icon }) : '',
        E('span', { title: r.desc || '', textContent: (r.locked ? '🔒 ' : '') + r.name }),
        E('span', { className: 'n', textContent: r.players + '/' + r.max }))) : [E('div', { className: 'mu', textContent: 'No public worlds' })]))
    );
  } catch (e) { err(el, 'Could not reach server: ' + e.message); }
}

async function loadAdmin() {
  const out = $('#out'), adminKey = $('#key').value; out.textContent = 'Loading…';
  try {
    const d = await post('/api/admin', { adminKey, action: 'ui' });
    st.set({ key: adminKey });
    const kids = [];
    if (d.server) kids.push(sec('Server', true, tbl(d.server)));
    for (const w of d.worlds || d.rooms || []) kids.push(sec((w.name || w.id) + (w.players != null ? ' · ' + w.players : ''), false, tbl(w.rows || Object.entries(w).filter(([, v]) => typeof v !== 'object'))));
    if (!kids.length) kids.push(sec('Data', true, E('pre', { style: 'white-space:pre-wrap;margin:0', textContent: JSON.stringify(d, null, 1) })));
    out.replaceChildren(...kids);
  } catch (e) { err(out, e.message); }
}

$('#f').onsubmit = e => { e.preventDefault(); base = norm($('#host').value); if (!base) return; st.set({ host: base }); loadPublic(); $('#out').textContent = ''; };
$('#af').onsubmit = e => { e.preventDefault(); if (base) loadAdmin(); };
document.querySelectorAll('#tabs b').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabs b').forEach(x => x.classList.toggle('on', x === b));
  $('#pub').hidden = b.dataset.t !== 'pub'; $('#adm').hidden = b.dataset.t !== 'adm';
});
st.get(['host', 'key']).then?.(v => init(v)) ?? st.get(['host', 'key'], init);
function init(v) { if (v.key) $('#key').value = v.key; if (v.host) { $('#host').value = v.host; base = v.host; loadPublic(); } }
