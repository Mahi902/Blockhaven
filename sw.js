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
// Blockhaven service worker: cache-first from the complete offline copy that js/offline.js downloads and keeps up to date.
// Anything not stored (yet) falls through to the network. assets.json and this file are never served from the cache.
const CACHE = 'bh-app2';   // new name forces every device to drop its stale copy and download fresh files
const base = self.registration.scope;
const keyOf = rel => base + '__f/' + encodeURIComponent(rel);       // same key scheme as js/offline.js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('blockhaven-') || k === 'bh-app' || k === 'bh-next').map(k => caches.delete(k)))).then(() => self.clients.claim())); });   // drop the old versioned caches
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.cache === 'reload' || r.cache === 'no-store') return;   // the installer's downloads must always reach the network, never the stored copy
  const u = new URL(r.url); if (u.origin !== location.origin || !r.url.startsWith(base)) return;
  let rel; try { rel = decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)); } catch (err) { return; }
  if (rel === 'assets.json' || rel === 'sw.js') return;
  if (rel === '') rel = 'index.html';
  if (rel === 'index.html') {   // landing page: network first so edits show at once; the stored copy is only the offline fallback
    e.respondWith(fetch(r).catch(() => caches.open(CACHE).then(c => c.match(keyOf(rel))).then(m => m || Response.error())));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(keyOf(rel))).then(m => m || fetch(r)));
});
