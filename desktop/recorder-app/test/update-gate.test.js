'use strict';
/* The update prompt: an installed 1.0.x sees the prompt for 1.1.0, can skip it twice, and then must update.
   electron-updater is replaced by a stand-in, so this runs with plain node (npm test). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');
const { EventEmitter } = require('events');

function harness(version) {
  const updater = new EventEmitter();
  updater.checks = 0; updater.downloads = 0;
  updater.checkForUpdates = () => { updater.checks++; return Promise.resolve(); };
  updater.downloadUpdate = () => { updater.downloads++; return Promise.resolve(); };
  updater.quitAndInstall = () => {};
  const orig = Module._load;
  Module._load = function (req, ...rest) { if (req === 'electron-updater') return { autoUpdater: updater }; return orig.call(this, req, ...rest); };
  delete require.cache[require.resolve('../update-gate')];
  const real = require('../update-gate');
  Module._load = orig;
  /* electron-updater is required when the gate starts, and its 4 hour timer must not keep the test running */
  const gate = (o) => { const si = global.setInterval; global.setInterval = (f, ms) => { const t = si(f, ms); t.unref(); return t; }; Module._load = function (req, ...rest) { if (req === 'electron-updater') return { autoUpdater: updater }; return orig.call(this, req, ...rest); }; try { return real(o); } finally { Module._load = orig; global.setInterval = si; } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-'));
  const shown = [];
  const app = { isPackaged: true, getVersion: () => version, getPath: () => dir };
  const dialog = { showMessageBox: async (_w, o) => { shown.push(o); return { response: o.buttons.length > 1 ? 1 : 0 }; } };
  return { updater, gate, app, dialog, shown, dir };
}

/* electron-updater only says "update-available" when the feed version is newer (semver). */
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if (x[i] !== y[i]) return x[i] > y[i]; } return false; };

test('a 1.0.2 install is asked to update to 1.1.0, may skip twice, then must update', async () => {
  const feed = require('../package.json').version;
  assert.strictEqual(feed, '1.1.0');
  assert.ok(newer(feed, '1.0.2'), 'the feed version must be newer than the old app');
  assert.ok(!newer(feed, feed), 'the new app does not prompt itself');
  for (let round = 0; round < 3; round++) {
    const h = harness('1.0.2');
    if (round) fs.writeFileSync(path.join(h.dir, 'update-skips.json'), JSON.stringify({ from: '1.0.2', n: round }));
    h.gate({ app: h.app, dialog: h.dialog, shell: { openExternal() {} }, getWindow: () => null, name: 'Screen Recorder by Evans Large', downloadPage: 'x', firstCheckMs: 1 });
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(h.updater.checks >= 1, 'it checks for updates');
    h.updater.emit('update-available', { version: feed });
    await new Promise((r) => setTimeout(r, 20));
    assert.strictEqual(h.shown.length, 1, 'the prompt is shown');
    assert.match(h.shown[0].message, /version 1\.1\.0/);
    if (round < 2) assert.deepStrictEqual(h.shown[0].buttons, ['Update now', 'Skip for now']);
    else assert.deepStrictEqual(h.shown[0].buttons, ['Update now']);
    fs.rmSync(h.dir, { recursive: true, force: true });
  }
});
