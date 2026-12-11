/* Saving and opening projects, and the automatic save that brings your work back after a crash or a closed tab.

   A project file (.veproj) is a small text file with the timeline in it. Your videos are not copied
   into it (they can be gigabytes); when you open the project you point the editor at the same files
   again, and they are matched by name and size. Pictures the editor made itself (freeze frames,
   cut outs) are small and travel inside the project file.

   The automatic save keeps the timeline and, while they are not too big, the media files in this
   browser's own storage (IndexedDB), on this device only. */

export const PROJECT_EXT = '.veproj';
const DB = 've-autosave', STORE = 'kv';
const MAX_FILE = 400 * 1048576, MAX_TOTAL = 1500 * 1048576;

export function serializeProject(stateJson, media, luts) {
  const list = [];
  for (const m of media.values()) {
    const e = { id: m.id, name: m.name, type: m.type, dur: m.dur, w: m.w, h: m.h, voice: !!m.voice };
    if (m.file && m.url) { e.size = m.file.size; e.lastModified = m.file.lastModified; }
    else if (m.el && m.el.getContext) { try { e.gen = (m.el.toDataURL ? m.el.toDataURL('image/png') : ''); } catch (er) { /* skip */ } }
    if (m.beats) e.beats = m.beats;
    list.push(e);
  }
  return JSON.stringify({ app: 'video-editor', v: 2, saved: new Date().toISOString(), state: JSON.parse(stateJson), media: list, luts: luts || {} });
}
export function parseProject(text) {
  const o = JSON.parse(text);
  if (!o || o.app !== 'video-editor' || !o.state) throw new Error('This is not a video editor project.');
  return o;
}
/* which of the picked files belong to which media of the project */
export function matchFiles(project, files) {
  const out = new Map(), pool = [...files];
  for (const m of project.media) {
    if (m.gen) continue;
    let i = pool.findIndex((f) => f.name === m.name && (m.size == null || f.size === m.size));
    if (i < 0) i = pool.findIndex((f) => f.name === m.name);
    if (i < 0 && m.size != null) i = pool.findIndex((f) => f.size === m.size);
    if (i >= 0) { out.set(m.id, pool[i]); pool.splice(i, 1); }
  }
  return out;
}

/* ------------------------------------------------------------------ browser storage */
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
    const out = fn(s);
    t.oncomplete = () => { d.close(); res(out && out.result !== undefined ? out.result : out); };
    t.onerror = () => { d.close(); rej(t.error); }; t.onabort = () => { d.close(); rej(t.error); };
  });
}
const fileKey = (m) => 'file:' + m.name + ':' + m.file.size + ':' + m.file.lastModified;

export async function autosave(json, media) {
  const keep = [];
  let total = 0;
  for (const m of media.values()) {
    if (!m.file || !m.url) continue;
    if (m.file.size > MAX_FILE || total + m.file.size > MAX_TOTAL) continue;
    total += m.file.size; keep.push(m);
  }
  const have = await tx('readonly', (s) => s.getAllKeys()).catch(() => []);
  const want = new Set(keep.map(fileKey));
  await tx('readwrite', (s) => {
    s.put(json, 'project');
    s.put(Date.now(), 'time');
    for (const m of keep) { const k = fileKey(m); if (!(have || []).includes(k)) s.put(m.file, k); }
    for (const k of have || []) if (String(k).startsWith('file:') && !want.has(k)) s.delete(k);
  });
}
export async function loadAutosave() {
  try {
    const json = await tx('readonly', (s) => s.get('project'));
    if (!json) return null;
    const time = await tx('readonly', (s) => s.get('time'));
    return { json, time };
  } catch (e) { return null; }
}
export async function autosavedFiles(project) {
  const out = new Map();
  for (const m of project.media) {
    if (m.gen || m.size == null) continue;
    const k = 'file:' + m.name + ':' + m.size + ':' + m.lastModified;
    try {
      const b = await tx('readonly', (s) => s.get(k));
      if (b) out.set(m.id, b instanceof File ? b : new File([b], m.name, { type: b.type, lastModified: m.lastModified }));
    } catch (e) { /* missing */ }
  }
  return out;
}
export async function clearAutosave() { try { await tx('readwrite', (s) => s.clear()); } catch (e) { /* nothing saved */ } }
