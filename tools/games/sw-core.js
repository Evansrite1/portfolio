/* Offline play for the games. Each game folder has a small sw.js that lists its files in self.GK_FILES and loads this file.
   Network first, so a new version is always used when online; the saved copy is used only when the network fails. */
var GK_CACHE = 'gk-games-v1';
var GK_SHARED = ['/tools/games/kit.js', '/tools/games/kit.css', '/tools/tools.css', '/tools/css/skin.css', '/tools/css/games.css', '/js/theme.js', '/favicon-32.png'];

self.addEventListener('install', function (e) {
  var files = GK_SHARED.concat(self.GK_FILES || []);
  e.waitUntil(caches.open(GK_CACHE).then(function (c) {
    return Promise.all(files.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* a missing file must not stop the rest */ }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(GK_CACHE).then(function (c) { c.put(r, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) {
      if (m) return m;
      if (r.mode !== 'navigate') return Response.error();
      return caches.match(self.registration.scope).then(function (p) { return p || Response.error(); });
    });
  }));
});
