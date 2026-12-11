/* Keeps a copy of the Presenter files so the app also opens without internet. Online, the newest files always win. */
var CACHE = 'presenter-files-v2';
var BASE = '/tools/second-screen-presenter/';
/* the pages and scripts the app needs to open with no internet; everything else is saved the first time it is used */
var CORE = [BASE + 'app/', BASE + 'app/ssapp.js', BASE + 'app/design-render.js', BASE + 'app/designer.js', BASE + 'app/extras.js', BASE + 'app/bible-import.js',
  BASE + 'display/', BASE + 'stage/', BASE + 'remote/', BASE + 'camera/', BASE + 'hymns.json', BASE + 'manifest.webmanifest', BASE + 'icon-192.png', BASE + 'icon-512.png',
  BASE + 'backgrounds/index.json', '/tools/vendor/bible/index.json', '/tools/vendor/qrcode.js', '/tools/appdl.js', '/tools/presenter-download.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) return c.put(u, r); }).catch(function () { /* saved later, when it is used */ }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    /* the old copy is moved across first, so files saved before (like Bible texts) still open offline */
    var old = keys.filter(function (k) { return /^presenter-files-/.test(k) && k !== CACHE; });
    return Promise.all(old.map(function (k) {
      return caches.open(k).then(function (oc) { return oc.keys().then(function (reqs) { return caches.open(CACHE).then(function (nc) { return Promise.all(reqs.map(function (rq) { return nc.match(rq).then(function (have) { if (have) return; return oc.match(rq).then(function (res) { if (res) return nc.put(rq, res); }); }); })); }); }); }).then(function () { return caches.delete(k); });
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || r.headers.has('range')) return;
  if (u.pathname.indexOf('/tools/') !== 0 && u.pathname !== '/favicon.ico') return;
  if (/\/bundle\.json$/.test(u.pathname)) return; /* the version check always asks the website */
  if (/^\/tools\/(vendor\/(whisper|transformers)\/|whisper-worker\.js$)/.test(u.pathname)) {
    /* the speech files are saved once (by the app, in their own copy); use that copy so listening works offline */
    e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r); }));
    return;
  }
  e.respondWith(
    caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(function (cached) {
      var net = fetch(r).then(function (res) {
        if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
        return res;
      });
      if (!cached) return net;
      var slow = new Promise(function (resolve) { setTimeout(function () { resolve(cached); }, 4000); });
      return Promise.race([net.catch(function () { return cached; }), slow]);
    })
  );
});
