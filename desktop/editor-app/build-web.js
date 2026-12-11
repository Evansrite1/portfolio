'use strict';
/* Copies the editor's pages, scripts and models into ./web so they travel inside the installer.
   Then the app opens and works with no internet: editing, auto edit, export and captions.
   Run by the dist scripts in package.json before electron-builder. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const out = path.join(__dirname, 'web');

/* folders copied whole, and single files */
const DIRS = ['tools/video-editor/app', 'tools/ve', 'tools/vendor/mediabunny', 'tools/vendor/transformers', 'tools/vendor/whisper', 'tools/vendor/fflate', 'tools/vendor/ort', 'tools/vendor/models'];
const FILES = ['tools/veditor.js', 'tools/gifenc.js', 'tools/whisper-worker.js', 'favicon.ico'];
const SKIP = /(\.md|\.mjs\.map|selftest\.html|featuretest\.mjs|pixeldiff\.mjs)$/i;

fs.rmSync(out, { recursive: true, force: true });
let n = 0, bytes = 0;
function copy(rel) {
  const from = path.join(root, rel), to = path.join(out, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to); n++; bytes += fs.statSync(from).size;
}
function walk(rel) {
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) walk(r); else if (!SKIP.test(e.name)) copy(r);
  }
}
DIRS.forEach(walk);
FILES.forEach(copy);
fs.writeFileSync(path.join(out, 'bundle.json'), JSON.stringify({ v: require('./package.json').version, made: new Date().toISOString(), files: n }));
console.log('editor web bundle: ' + n + ' files, ' + Math.round(bytes / 1048576) + ' MB');
