// Service Worker: immer zuerst das Netz fragen (damit neue Vokabeln sofort ankommen),
// bei fehlender Verbindung die zuletzt gespeicherte Version nehmen.
const CACHE = 'vokabel-held-v5';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/util.js', 'js/parser.js', 'js/store.js', 'js/check.js', 'js/fx.js', 'js/nav.js', 'js/session.js',
  'js/views/home.js', 'js/views/stats.js', 'js/views/settings.js', 'js/views/rewards.js', 'js/rewards.js', 'js/games.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true })));
});
