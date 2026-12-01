// Blockhaven service worker: cache-first from the complete offline copy that js/offline.js downloads and keeps up to date.
// Anything not stored (yet) falls through to the network. assets.json and this file are never served from the cache.
const CACHE = 'bh-app';
const base = self.registration.scope;
const keyOf = rel => base + '__f/' + encodeURIComponent(rel);       // same key scheme as js/offline.js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('blockhaven-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });   // drop the old versioned caches
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.cache === 'reload' || r.cache === 'no-store') return;   // the installer's downloads must always reach the network, never the stored copy
  const u = new URL(r.url); if (u.origin !== location.origin || !r.url.startsWith(base)) return;
  let rel; try { rel = decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)); } catch (err) { return; }
  if (rel === 'assets.json' || rel === 'sw.js') return;
  if (rel === '') rel = 'index.html';
  e.respondWith(caches.open(CACHE).then(c => c.match(keyOf(rel))).then(m => m || fetch(r)));
});
