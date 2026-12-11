/* Screen Recorder by Evans Large. Records the whole screen or any window (also apps and games outside the browser)
   with computer sound and the microphone, an optional camera bubble, drawing on the screen and a cursor highlight,
   and saves the video straight into the Videos folder on this computer. Nothing is uploaded. */
'use strict';
const { app, BrowserWindow, ipcMain, desktopCapturer, shell, screen, systemPreferences, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null, ctl = null, cam = null, overlay = null;
let out = null, outPath = '', bytes = 0, recording = false;
let opts = {};                     /* what the person chose for this recording: camera, highlight, display */
let cursorTimer = null;
const E2E = process.env.REC_E2E || '';
const R = (f) => path.join(__dirname, 'renderer', f);
const WEB = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true };

/* The main window is minimised while it records. Without these, Windows can tell Chromium the window is hidden
   and the recorder then gets no frames. */
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');

if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
}

function folder() {
  const d = E2E ? path.join(app.getPath('temp'), 'rec-e2e') : path.join(app.getPath('videos'), 'Screen Recordings');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
/* Only files inside the recordings folder may be read, written, shown or opened from the screen. */
function inFolder(p) {
  if (typeof p !== 'string' || !p) return false;
  const rel = path.relative(folder(), path.resolve(p));
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function stamp() {
  const n = new Date(), p = (x) => String(x).padStart(2, '0');
  return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + ' ' + p(n.getHours()) + '-' + p(n.getMinutes()) + '-' + p(n.getSeconds());
}

const send = (w, ch, data) => { if (w && !w.isDestroyed()) w.webContents.send(ch, data); };

function createWindow() {
  win = new BrowserWindow({
    width: 1000, height: 740, minWidth: 760, minHeight: 560, show: false, backgroundColor: '#14171c', autoHideMenuBar: true,
    title: 'Screen Recorder by Evans Large', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: Object.assign({ backgroundThrottling: false }, WEB),
  });
  win.removeMenu();
  win.loadFile(R('index.html'), { query: E2E ? { e2e: '1', fmt: process.env.REC_FMT || 'mp4', cam: process.env.REC_CAM || '', trim: process.env.REC_TRIM || '', fake: process.env.REC_FAKE || '' } : {} });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; app.quit(); });
  /* camera and microphone are allowed for this app's own page only */
  if (!process.env.REC_NOPERM) win.webContents.session.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'display-capture'].includes(perm) && /^file:/.test(wc.getURL())));
}

/* ------------------------------------------------------------------ the small bar shown while recording */
function openController() {
  const d = screen.getPrimaryDisplay().workArea;
  const w = 560, h = 58;
  ctl = new BrowserWindow({
    width: w, height: h, x: Math.round(d.x + d.width / 2 - w / 2), y: d.y + 12, frame: false, resizable: false, alwaysOnTop: true, skipTaskbar: true,
    focusable: true, show: false, backgroundColor: '#14171c', transparent: false, hasShadow: true, webPreferences: WEB,
  });
  ctl.setAlwaysOnTop(true, 'screen-saver', 2);
  try { ctl.setContentProtection(true); } catch (e) { /* keeps this bar out of the recording where the system allows */ }
  ctl.loadFile(R('controller.html'), { query: { draw: opts.canDraw ? '1' : '', mic: opts.mic ? '1' : '', sys: opts.sys ? '1' : '' } });
  ctl.once('ready-to-show', () => ctl.showInactive());
  ctl.on('closed', () => { ctl = null; });
}

/* ------------------------------------------------------------------ the camera bubble (Loom style) */
/* A round, always-on-top window on the recorded screen. It is part of the screen, so it is burned into the video.
   Drag it anywhere; make it bigger or smaller with the buttons that appear when the mouse is over it, or the mouse wheel. */
const CAM_SIZES = [140, 200, 280, 380];
let camSize = 1;
function openCamera(display) {
  const b = display.workArea, s = CAM_SIZES[camSize];
  cam = new BrowserWindow({
    width: s, height: s, x: b.x + 32, y: b.y + b.height - s - 32, frame: false, transparent: true, resizable: false, alwaysOnTop: true, skipTaskbar: true,
    hasShadow: false, focusable: true, show: false, backgroundColor: '#00000000', webPreferences: WEB,
  });
  cam.setAlwaysOnTop(true, 'screen-saver', 1);
  cam.loadFile(R('camera.html'), { query: { dev: opts.camDev || '', shape: opts.camShape || 'circle' } });
  cam.once('ready-to-show', () => { cam.showInactive(); if (ctl && !ctl.isDestroyed()) ctl.moveTop(); });
  cam.on('closed', () => { cam = null; });
}
function resizeCamera(step) {
  if (!cam || cam.isDestroyed()) return;
  const next = Math.max(0, Math.min(CAM_SIZES.length - 1, camSize + step));
  if (next === camSize) return;
  const [x, y] = cam.getPosition(), old = CAM_SIZES[camSize], s = CAM_SIZES[next];
  camSize = next;
  cam.setBounds({ x: Math.round(x + (old - s) / 2), y: Math.round(y + (old - s) / 2), width: s, height: s });
}

/* ------------------------------------------------------------------ drawing and cursor highlight */
/* A clear window over the whole recorded screen. Normally every click goes through it to the apps below.
   In drawing mode it takes the mouse so you can draw; the drawing is part of the screen, so it is recorded. */
let drawing = false;
function openOverlay(display) {
  const b = display.bounds;
  overlay = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height, frame: false, transparent: true, resizable: false, movable: false, alwaysOnTop: true,
    skipTaskbar: true, hasShadow: false, focusable: false, show: false, backgroundColor: '#00000000', enableLargerThanScreen: true, webPreferences: WEB,
  });
  overlay.setAlwaysOnTop(true, 'screen-saver', 0);
  overlay.setIgnoreMouseEvents(true);
  overlay.loadFile(R('overlay.html'), { query: { hl: opts.highlight ? '1' : '' } });
  overlay.once('ready-to-show', () => {
    overlay.showInactive();
    if (cam && !cam.isDestroyed()) cam.moveTop();
    if (ctl && !ctl.isDestroyed()) ctl.moveTop();
  });
  overlay.on('closed', () => { overlay = null; });
  if (opts.highlight) {
    /* Electron cannot see clicks in other apps without a native add-on, so this follows the cursor instead. */
    cursorTimer = setInterval(() => {
      if (!overlay || overlay.isDestroyed()) return;
      const p = screen.getCursorScreenPoint();
      send(overlay, 'cursor', { x: p.x - b.x, y: p.y - b.y });
    }, 1000 / 60);
  }
}
function setDrawing(on) {
  if (!overlay || overlay.isDestroyed()) return;
  drawing = on;
  overlay.setIgnoreMouseEvents(!on);
  overlay.setFocusable(on);
  if (on) overlay.focus();
  send(overlay, 'draw', { on });
  send(ctl, 'state', { drawing: on });
  if (ctl && !ctl.isDestroyed()) ctl.moveTop();
  if (cam && !cam.isDestroyed()) cam.moveTop();
}

function closeExtras() {
  clearInterval(cursorTimer); cursorTimer = null; drawing = false;
  for (const w of [ctl, cam, overlay]) if (w && !w.isDestroyed()) w.close();
  ctl = cam = overlay = null;
  for (const k of ['Alt+Shift+P', 'Alt+Shift+D', 'Alt+Shift+C', 'Alt+Shift+M']) { try { globalShortcut.unregister(k); } catch (e) {} }
}

/* ------------------------------------------------------------------ IPC */
ipcMain.handle('sources', async () => {
  const list = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: false });
  return list.map((s) => ({ id: s.id, name: s.name, kind: s.id.startsWith('screen') ? 'screen' : 'window', display: s.display_id || '', thumb: s.thumbnail.isEmpty() ? '' : s.thumbnail.toDataURL() }));
});
ipcMain.handle('perm', () => {
  if (process.platform !== 'darwin') return { screen: 'granted', mic: 'granted', camera: 'granted' };
  return { screen: systemPreferences.getMediaAccessStatus('screen'), mic: systemPreferences.getMediaAccessStatus('microphone'), camera: systemPreferences.getMediaAccessStatus('camera') };
});
ipcMain.handle('ask-mic', async () => (process.platform === 'darwin' ? systemPreferences.askForMediaAccess('microphone') : true));
ipcMain.handle('ask-cam', async () => (process.platform === 'darwin' ? systemPreferences.askForMediaAccess('camera') : true));

/* o = { ext, kind, display, camera, camDev, camShape, highlight, mic, sys } */
ipcMain.handle('rec:start', (_e, o) => {
  o = o || {};
  const ext = o.ext === 'mp4' ? 'mp4' : 'webm';
  outPath = path.join(folder(), 'Recording ' + stamp() + '.' + ext);
  out = fs.createWriteStream(outPath, { highWaterMark: 4 * 1024 * 1024 });
  bytes = 0; recording = true;
  const displays = screen.getAllDisplays();
  const display = displays.find((d) => String(d.id) === String(o.display)) || screen.getPrimaryDisplay();
  opts = { camera: !!o.camera && o.kind === 'screen', camDev: String(o.camDev || ''), camShape: o.camShape === 'rounded' ? 'rounded' : 'circle', highlight: !!o.highlight && o.kind === 'screen', canDraw: o.kind === 'screen', mic: !!o.mic, sys: !!o.sys };
  if (!E2E || process.env.REC_E2E_WINDOWS) {
    if (opts.canDraw || opts.highlight) openOverlay(display);
    if (opts.camera) openCamera(display);
    openController();
    if (win && !E2E) win.minimize();
    globalShortcut.register('Alt+Shift+P', () => send(win, 'cmd', 'pause'));
    globalShortcut.register('Alt+Shift+M', () => send(win, 'cmd', 'mute-mic'));
    if (opts.canDraw) {
      globalShortcut.register('Alt+Shift+D', () => setDrawing(!drawing));
      globalShortcut.register('Alt+Shift+C', () => send(overlay, 'clear', {}));
    }
  }
  return outPath;
});
ipcMain.on('rec:chunk', (_e, buf) => { if (out && recording) { const b = Buffer.from(buf); bytes += b.length; out.write(b); } });
ipcMain.handle('rec:stop', () => new Promise((resolve) => {
  recording = false;
  closeExtras();
  const done = () => { if (win) { win.restore(); win.show(); win.focus(); } resolve({ path: outPath, bytes }); };
  if (out) { out.end(done); out = null; } else done();
}));
ipcMain.on('rec:tick', (_e, t) => send(ctl, 'tick', t));
ipcMain.on('rec:levels', (_e, l) => send(ctl, 'levels', l));
ipcMain.on('ctl', (_e, cmd) => {
  if (cmd === 'draw') return setDrawing(!drawing);
  if (cmd === 'clear') return send(overlay, 'clear', {});
  if (cmd === 'cam-bigger') return resizeCamera(1);
  if (cmd === 'cam-smaller') return resizeCamera(-1);
  if (win && !win.isDestroyed() && ['stop', 'pause', 'mute-mic', 'mute-sys'].includes(cmd)) win.webContents.send('cmd', cmd);
});
ipcMain.on('rec:state', (_e, s) => send(ctl, 'state', s));
ipcMain.on('overlay:esc', () => setDrawing(false));
ipcMain.handle('show', (_e, p) => { if (inFolder(p) && fs.existsSync(p)) shell.showItemInFolder(p); return true; });
ipcMain.handle('open', (_e, p) => { if (inFolder(p) && fs.existsSync(p)) shell.openPath(p); return true; });
ipcMain.handle('folder', () => { shell.openPath(folder()); return true; });

/* Reading a recording (for the trim and MP4 screen) and writing the new copy, in pieces, never the whole file in memory. */
ipcMain.handle('file:size', (_e, p) => { if (!inFolder(p)) throw new Error('Not allowed'); return fs.statSync(p).size; });
ipcMain.handle('file:read', async (_e, p, start, end) => {
  if (!inFolder(p) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start || end - start > 64 * 1024 * 1024) throw new Error('Not allowed');
  const fh = await fs.promises.open(p, 'r');
  try { const buf = Buffer.allocUnsafe(end - start); const { bytesRead } = await fh.read(buf, 0, buf.length, start); return buf.subarray(0, bytesRead); }
  finally { await fh.close(); }
});
const writers = new Map();
let nextWriter = 1;
ipcMain.handle('out:open', async (_e, name) => {
  const p = path.join(folder(), String(name || 'Recording').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 150));
  if (!inFolder(p)) throw new Error('Not allowed');
  const id = nextWriter++;
  writers.set(id, { fh: await fs.promises.open(p, 'w'), path: p });
  return { id, path: p };
});
ipcMain.handle('out:write', async (_e, id, data, pos) => { const w = writers.get(id); if (!w) throw new Error('closed'); const b = Buffer.from(data); await w.fh.write(b, 0, b.length, pos); return b.length; });
ipcMain.handle('out:close', async (_e, id, keep) => {
  const w = writers.get(id); if (!w) return null; writers.delete(id);
  await w.fh.close();
  if (!keep) { await fs.promises.rm(w.path, { force: true }); return null; }
  return { path: w.path, bytes: fs.statSync(w.path).size };
});
/* The full-length copy goes to the Recycle Bin (or Trash), never deleted outright, so it can be brought back. */
ipcMain.handle('file:trash', async (_e, p) => { if (!inFolder(p) || !fs.existsSync(p)) return false; await shell.trashItem(p); return true; });
ipcMain.handle('e2e-result', (_e, r) => { fs.writeFileSync(E2E, JSON.stringify(r)); setTimeout(() => app.quit(), 200); return true; });
ipcMain.handle('e2e-size', (_e, p) => { try { return fs.statSync(p).size; } catch (e) { return -1; } });

app.whenReady().then(() => {
  createWindow();
  globalShortcut.register('CommandOrControl+Shift+R', () => send(win, 'cmd', 'toggle'));
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());

/* in-app updates: asks when a newer version exists (skip twice, then it is required) */
app.whenReady().then(() => { const { dialog } = require('electron'); require('./update-gate')({ app, dialog, shell, getWindow: () => win, name: 'Screen Recorder by Evans Large', downloadPage: 'https://evansademilua.vercel.app/tools/screen-recorder/', macSigned: false }); });
