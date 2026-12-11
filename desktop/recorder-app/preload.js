'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sr', {
  sources: () => ipcRenderer.invoke('sources'),
  perm: () => ipcRenderer.invoke('perm'),
  askMic: () => ipcRenderer.invoke('ask-mic'),
  askCam: () => ipcRenderer.invoke('ask-cam'),
  start: (o) => ipcRenderer.invoke('rec:start', o),
  chunk: (buf) => ipcRenderer.send('rec:chunk', buf),
  stop: () => ipcRenderer.invoke('rec:stop'),
  tick: (t) => ipcRenderer.send('rec:tick', t),
  levels: (l) => ipcRenderer.send('rec:levels', l),
  state: (s) => ipcRenderer.send('rec:state', s),
  show: (p) => ipcRenderer.invoke('show', p),
  open: (p) => ipcRenderer.invoke('open', p),
  folder: () => ipcRenderer.invoke('folder'),
  onCmd: (fn) => ipcRenderer.on('cmd', (_e, c) => fn(c)),
  // trim and MP4: read the saved file in pieces and write the new copy in pieces
  fileSize: (p) => ipcRenderer.invoke('file:size', p),
  fileRead: (p, start, end) => ipcRenderer.invoke('file:read', p, start, end),
  outOpen: (name) => ipcRenderer.invoke('out:open', name),
  outWrite: (id, data, pos) => ipcRenderer.invoke('out:write', id, data, pos),
  outClose: (id, keep) => ipcRenderer.invoke('out:close', id, keep),
  trash: (p) => ipcRenderer.invoke('file:trash', p),
  // the small control bar, the camera bubble and the drawing layer
  ctl: (cmd) => ipcRenderer.send('ctl', cmd),
  onTick: (fn) => ipcRenderer.on('tick', (_e, t) => fn(t)),
  onLevels: (fn) => ipcRenderer.on('levels', (_e, l) => fn(l)),
  onState: (fn) => ipcRenderer.on('state', (_e, s) => fn(s)),
  onCursor: (fn) => ipcRenderer.on('cursor', (_e, p) => fn(p)),
  onDraw: (fn) => ipcRenderer.on('draw', (_e, d) => fn(d)),
  onClear: (fn) => ipcRenderer.on('clear', () => fn()),
  overlayEsc: () => ipcRenderer.send('overlay:esc'),
  // build checks
  e2eResult: (r) => ipcRenderer.invoke('e2e-result', r),
  e2eSize: (p) => ipcRenderer.invoke('e2e-size', p),
});
