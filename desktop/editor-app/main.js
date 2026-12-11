/* Video Editor desktop app. A window around the editor.
   When the computer is online it opens the live editor, so improvements reach the app as soon as the website is updated.
   When it is offline, the copy of the editor that ships inside the app is used instead (see build-web.js), so editing,
   auto edit, export and captions all work with no internet. The video work happens on this computer; nothing is uploaded. */
const { app, BrowserWindow, Menu, session, shell, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
app.setPath('userData', path.join(app.getPath('appData'), 'Video Editor'));      /* keep the saved settings after the rename */

const SITE = (process.env.EDITOR_URL || 'https://evansademilua.vercel.app').replace(/\/$/, '');
const ORIGIN = new URL(SITE).origin;
const START = SITE + '/tools/video-editor/app/?desktop=1&v=' + app.getVersion();
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm', onnx: 'application/octet-stream', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', ico: 'image/x-icon', txt: 'text/plain; charset=utf-8' };
let win = null, bundled = false;

function haveBundle() { try { return fs.statSync(path.join(WEB, 'tools', 'veditor.js')).isFile(); } catch (e) { return false; } }
function bundleFile(u) {
  let rel = decodeURIComponent(u.pathname); if (rel.endsWith('/')) rel += 'index.html';
  const f = path.normalize(path.join(WEB, rel));
  if (!f.startsWith(WEB + path.sep)) return null;
  try { return fs.statSync(f).isFile() ? f : null; } catch (e) { return null; }
}
/* offline: the editor's own address is answered from the copy inside the app */
function useBundle() {
  if (bundled || !haveBundle()) return bundled;
  protocol.handle('https', async (req) => {
    try {
      const u = new URL(req.url);
      if (u.origin === ORIGIN && req.method === 'GET') {
        const f = bundleFile(u);
        if (f) {
          const ext = path.extname(f).slice(1).toLowerCase();
          return new Response(fs.readFileSync(f), { status: 200, headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' } });
        }
      }
    } catch (e) { /* fall through to the network */ }
    return net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
  bundled = true;
  return true;
}
async function online() {
  try {
    if (!net.isOnline()) return false;
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 5000);
    const r = await net.fetch(SITE + '/tools/video-editor/app/', { method: 'HEAD', signal: ctl.signal, bypassCustomProtocolHandlers: true });
    clearTimeout(tm);
    return r.ok;
  } catch (e) { return false; }
}

async function create() {
  win = new BrowserWindow({
    width: 1500, height: 940, minWidth: 1100, minHeight: 640, backgroundColor: '#0b0b0c', title: 'Video Editor by Evans Large',
    autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.maximize();
  if (!(await online())) useBundle();
  win.loadURL(bundled ? START + '&bundled=1' : START).catch(() => { /* did-fail-load decides what to show */ });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;
    if (!bundled && useBundle()) { win.loadURL(START + '&bundled=1').catch(() => {}); return; }
    win.loadFile(path.join(__dirname, 'offline.html'));
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(SITE) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(['media', 'fullscreen', 'clipboard-sanitized-write'].includes(permission)));
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]));
  } else {
    Menu.setApplicationMenu(null);
  }
  create();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

/* in-app updates: when a newer version is published, the app asks once each time it opens (skip twice, then it is required) */
app.whenReady().then(() => {
  const { dialog } = require('electron');
  require('./update-gate')({ app, dialog, shell, getWindow: () => win, name: 'Video Editor by Evans Large', downloadPage: 'https://evansademilua.vercel.app/tools/video-editor/', macSigned: false });
});
