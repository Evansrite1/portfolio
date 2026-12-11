/* Offline helper for the video editor. It keeps the editor's own files on this device so the editor opens and
   works with no internet: editing, auto edit, export, and captions once the speech model has been kept.
   Your videos are never stored here; they are opened straight from your device.
   Code (pages and scripts) is fetched fresh when online and the kept copy is used when offline.
   Large fixed files (the speech model, the video library) are kept the first time and then used from here. */
const VERSION = 've-1.1.0-1';
const CODE = VERSION + '-code', LIBS = 've-libs-1';
const SHELL = [
  '/tools/video-editor/app/', '/tools/veditor.js', '/tools/gifenc.js', '/tools/whisper-worker.js',
  '/tools/video-editor/app/w-analyze.js', '/tools/video-editor/app/w-whisper.js',
  '/tools/ve/anim.js', '/tools/ve/brand.js', '/tools/ve/cutout.js', '/tools/ve/ease.js', '/tools/ve/export.js', '/tools/ve/fx.js', '/tools/ve/layers.js',
  '/tools/ve/panels.js', '/tools/ve/paper.js', '/tools/ve/physics.js', '/tools/ve/templates.js', '/tools/ve/text.js', '/tools/ve/textfx.js',
  '/tools/ve/timemap.js', '/tools/ve/keyframes.js', '/tools/ve/transitions.js', '/tools/ve/grade.js', '/tools/ve/audiofx.js', '/tools/ve/analyze.js',
  '/tools/ve/autoedit.js', '/tools/ve/project.js', '/tools/ve/textanim.js', '/favicon.ico'
];
const LIB_FILES = ['/tools/vendor/mediabunny/mediabunny.min.mjs', '/tools/vendor/fflate/fflate.min.js'];
const MODEL_FILES = [
  '/tools/vendor/transformers/transformers.min.js', '/tools/vendor/transformers/ort-wasm-simd-threaded.jsep.mjs', '/tools/vendor/transformers/ort-wasm-simd-threaded.jsep.wasm',
  '/tools/vendor/whisper/tiny/config.json', '/tools/vendor/whisper/tiny/generation_config.json', '/tools/vendor/whisper/tiny/preprocessor_config.json',
  '/tools/vendor/whisper/tiny/tokenizer.json', '/tools/vendor/whisper/tiny/tokenizer_config.json',
  '/tools/vendor/whisper/tiny/onnx/encoder_model_quantized.onnx', '/tools/vendor/whisper/tiny/onnx/decoder_model_merged_quantized.onnx'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CODE), l = await caches.open(LIBS);
    await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await Promise.all(LIB_FILES.map(async (u) => { if (!(await l.match(u))) await l.add(u).catch(() => {}); }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ve-') && k !== CODE && k !== LIBS) await caches.delete(k);
    await self.clients.claim();
  })());
});

function isLib(path) { return path.startsWith('/tools/vendor/'); }
function isCode(path) { return path.startsWith('/tools/video-editor/app/') || path === '/tools/veditor.js' || path.startsWith('/tools/ve/') || path === '/tools/gifenc.js' || path === '/tools/whisper-worker.js' || path === '/favicon.ico'; }

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;
  const path = url.pathname;
  if (isLib(path)) {
    e.respondWith((async () => {
      const l = await caches.open(LIBS), hit = await l.match(path);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok && r.status === 200) l.put(path, r.clone()).catch(() => {});
      return r;
    })());
    return;
  }
  if (isCode(path)) {
    e.respondWith((async () => {
      const c = await caches.open(CODE), key = path.endsWith('/app/index.html') ? '/tools/video-editor/app/' : path;
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok && r.status === 200) c.put(key, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        const hit = await c.match(key, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    })());
  }
});

/* "Keep everything for offline use": the speech model and its engine, about 65 MB */
self.addEventListener('message', (e) => {
  const d = e.data || {}, port = e.ports && e.ports[0];
  if (d.type !== 'precache-all') return;
  e.waitUntil((async () => {
    const l = await caches.open(LIBS), c = await caches.open(CODE), all = LIB_FILES.concat(MODEL_FILES);
    let done = 0, failed = 0;
    for (const u of SHELL) { try { await c.add(u); } catch (er) { /* kept from before */ } }
    for (const u of all) {
      try { if (!(await l.match(u))) await l.add(u); } catch (er) { failed++; }
      done++; if (port) port.postMessage({ type: 'progress', frac: done / all.length });
    }
    if (port) port.postMessage({ type: 'done', failed });
  })());
});
