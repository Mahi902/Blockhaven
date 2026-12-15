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
// Blockhaven offline installer (classic script, no dependencies).
// First visit online: downloads EVERY app file (code, sprites, furniture, emotes...) behind a dark green screen; the game can't be played meanwhile.
// Later visits / updates: compares assets.json with what is stored and downloads ONLY the changed files, then reloads. Offline: plays from the stored copy (sw.js).
// Downloads are staged first and swapped in all at once, so an interrupted update never leaves a half-old, half-new game.
(function () {
  var CACHE = 'bh-app2', STAGE = 'bh-next2', META = '__installed.json', SMETA = '__staged.json';
  var base = new URL('./', location.href).href;
  var keyOf = function (p) { return base + '__f/' + encodeURIComponent(p); };       // identical to sw.js
  var never = function () { return new Promise(function () {}); };

  async function jget(c, k) { var r = await c.match(base + k); return r ? r.json() : null; }
  function jput(c, k, o) { return c.put(base + k, new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } })); }

  async function manifest() {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 6000);
    try { var r = await fetch(base + 'assets.json?_=' + Date.now(), { cache: 'no-store', signal: ctl.signal }); if (!r.ok) throw new Error('assets.json ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  async function plan() {
    var m = await manifest(), app = await caches.open(CACHE), inst = await jget(app, META);
    var have = new Set((await app.keys()).map(function (r) { return r.url; })), todo = [], gone = [];
    for (var p in m.files) if (!inst || !inst.files[p] || inst.files[p][0] !== m.files[p][0] || !have.has(keyOf(p))) todo.push(p);
    if (inst) for (var q in inst.files) if (!(q in m.files)) gone.push(q);
    return { m: m, inst: inst, todo: todo, gone: gone, app: app };
  }

  // ---- the dark green screen (matches the world loading screen) ----
  var ui = null;
  function show(first, files, bytes) {
    if (!ui) {
      var st = document.createElement('style');
      st.textContent = '#bhDl{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:#0f4d22;color:#fff;font-family:Fredoka,"Plus Jakarta Sans",sans-serif;text-align:center}' +
        '#bhDl .b{width:min(360px,82vw)}#bhDl .t{font-size:26px;font-weight:700;margin-bottom:6px}#bhDl .s{font-size:14px;opacity:.8;margin-bottom:18px}' +
        '#bhDl .bar{height:14px;border-radius:9px;background:rgba(0,0,0,.35);overflow:hidden}#bhDl .bar i{display:block;height:100%;width:0;background:#4ade80;border-radius:9px;transition:width .2s}' +
        '#bhDl .n{margin-top:10px;font-size:14px;font-weight:600}#bhDl .h{margin-top:16px;font-size:12px;opacity:.65}' +
        '#bhDl button{margin-top:16px;padding:10px 22px;border:0;border-radius:10px;background:#4ade80;color:#04210d;font:700 16px sans-serif}';
      document.head.appendChild(st);
      ui = document.createElement('div'); ui.id = 'bhDl';
      ui.innerHTML = '<div class="b"><div class="t"></div><div class="s"></div><div class="bar"><i></i></div><div class="n"></div><div class="h"></div></div>';
      (document.body || document.documentElement).appendChild(ui);
    }
    ui.querySelector('.t').textContent = first ? 'Downloading Blockhaven' : 'Updating Blockhaven';
    ui.querySelector('.s').textContent = first ? 'One-time download so the game works offline' : 'Only changed files are downloaded';
    ui.querySelector('.h').textContent = 'Please keep this screen open. You can play as soon as it finishes.';
    ui.querySelector('.n').textContent = '0 / ' + files + ' files';
    var old = ui.querySelector('button'); if (old) old.remove();
  }
  function progress(done, total, bytes, totalBytes) {
    if (!ui) return;
    ui.querySelector('.bar i').style.width = (totalBytes ? Math.min(100, bytes / totalBytes * 100) : (done / total * 100)) + '%';
    ui.querySelector('.n').textContent = done + ' / ' + total + ' files  \u00b7  ' + (bytes / 1e6).toFixed(1) + ' / ' + (totalBytes / 1e6).toFixed(1) + ' MB';
  }
  function hide() { if (ui) { ui.remove(); ui = null; } }

  // ONE request for the whole app: pack.bin is every file in a single gzip stream (built by tools/build_manifest.py).
  async function getPack(m, cb) {
    if (!window.DecompressionStream || !window.Blob) return null;
    var r = await fetch(new URL('pack.bin', base).href + '?v=' + encodeURIComponent(m.v), { cache: 'reload' });
    if (!r.ok) return null;
    var total = m.pack || +r.headers.get('content-length') || 0, chunks = [], got = 0;
    if (r.body && r.body.getReader) { var rd = r.body.getReader(); for (;;) { var x = await rd.read(); if (x.done) break; chunks.push(x.value); got += x.value.length; cb(got, total); } }
    else chunks.push(new Uint8Array(await r.arrayBuffer()));
    var buf = await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    var hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    if (head.v !== m.v) return null;                                       // pack from another version: use the per-file route
    return { buf: buf, head: head.files, off: 4 + hl };
  }
  async function download(pl, first) {
    var m = pl.m, total = pl.todo.length, totalBytes = pl.todo.reduce(function (s, p) { return s + m.files[p][1]; }, 0);
    show(first, total, totalBytes); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }
    var stage = await caches.open(STAGE), sm = (await jget(stage, SMETA)) || { files: {} };
    var have = new Set((await stage.keys()).map(function (r) { return r.url; }));
    var done = 0, bytes = 0, i = 0, last = 0, todo = [];
    pl.todo.forEach(function (p) { if (sm.files[p] === m.files[p][0] && have.has(keyOf(p))) { done++; bytes += m.files[p][1]; } else todo.push(p); });   // resume an interrupted download
    progress(done, total, bytes, totalBytes);
    if (todo.length > 25 && m.pack) {                                       // lots to fetch (first install, big update): one package
      try {
        var pk = await getPack(m, function (got, tot) {
          if (!ui) return; ui.querySelector('.bar i').style.width = (tot ? Math.min(100, got / tot * 100) : 0) + '%';
          ui.querySelector('.n').textContent = 'Downloading package  \u00b7  ' + (got / 1e6).toFixed(1) + ' / ' + (tot / 1e6).toFixed(1) + ' MB';
        });
        if (pk) {
          var rest = [];
          for (var q = 0; q < todo.length; q++) {
            var pp = todo[q], e = pk.head[pp];
            if (e && e[3] === m.files[pp][0]) {
              await stage.put(keyOf(pp), new Response(new Blob([pk.buf.slice(pk.off + e[0], pk.off + e[0] + e[1])], { type: e[2] }), { headers: { 'content-type': e[2] } }));
              sm.files[pp] = m.files[pp][0]; done++; bytes += e[1];
              if (q % 60 === 0) progress(done, total, bytes, totalBytes);
            } else rest.push(pp);
          }
          todo = rest; progress(done, total, bytes, totalBytes); await jput(stage, SMETA, sm);
        }
      } catch (e) { /* any problem: fall back to downloading the files one by one */ }
    }
    async function worker() {
      while (i < todo.length) {
        var p = todo[i++], ok = false, err;
        for (var a = 0; a < 3 && !ok; a++) {
          try {
            var r = await fetch(new URL(p, base).href, { cache: 'reload' }); if (!r.ok) throw new Error(p + ' ' + r.status);
            var b = await r.blob(); await stage.put(keyOf(p), new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '' } }));
            sm.files[p] = m.files[p][0]; bytes += b.size; ok = true;
          } catch (e) { err = e; await new Promise(function (s) { setTimeout(s, 400 * (a + 1)); }); }
        }
        if (!ok) throw err;
        done++; progress(done, total, bytes, totalBytes);
        if (done - last >= 40) { last = done; await jput(stage, SMETA, sm); }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    await jput(stage, SMETA, sm);
    // commit: swap everything in at once
    var app = pl.app;
    for (var k = 0; k < pl.todo.length; k++) await app.put(keyOf(pl.todo[k]), await stage.match(keyOf(pl.todo[k])));
    for (var g = 0; g < pl.gone.length; g++) await app.delete(keyOf(pl.gone[g]));
    await jput(app, META, { v: m.v, files: m.files });
    await caches.delete(STAGE);
    try { localStorage.setItem('bh_app_version', m.v); } catch (e) { /* ignore */ }
  }
  async function install(pl, first) {
    window.__bhHold = true;
    for (;;) {
      try { await download(pl, first); hide(); return; }
      catch (e) {
        await new Promise(function (resolve) {
          show(first, pl.todo.length, 0);
          ui.querySelector('.t').textContent = 'Download interrupted';
          ui.querySelector('.s').textContent = (navigator.onLine ? String(e && e.message || e) : 'No internet connection');
          ui.querySelector('.h').textContent = 'Finished files are kept: it continues where it stopped.';
          var b = document.createElement('button'); b.textContent = 'Retry'; b.onclick = resolve; ui.querySelector('.b').appendChild(b);
        });
      }
    }
  }

  var api = {
    /** Boot gate: resolves when the game may start. */
    gate: async function () {
      if (!window.caches || !navigator.onLine) return;                       // offline (or unsupported): play from what is stored
      var pl; try { pl = await plan(); } catch (e) { return; }               // server unreachable: same
      if (!pl.todo.length && !pl.gone.length) { if (pl.inst) try { localStorage.setItem('bh_app_version', pl.inst.v); } catch (e) { /* ignore */ } return; }
      var first = !pl.inst; await install(pl, first);
      if (first) { window.__bhHold = false; return; }                        // this page was just loaded from the server: already current
      location.reload(); await never();                                       // updated: restart on the new files
    },
    /** Manual check (version tag / website button). Resolves {changed}. Reloads after an update unless {reload:false}. */
    update: async function (o) {
      if (!window.caches) return { changed: false, error: true };
      var pl; try { pl = await plan(); } catch (e) { return { changed: false, error: true }; }
      if (!pl.todo.length && !pl.gone.length) return { changed: false };
      await install(pl, !pl.inst);
      if (!o || o.reload !== false) { location.reload(); await never(); }
      window.__bhHold = false; return { changed: true };
    },
  };
  window.BHOffline = api;
})();
