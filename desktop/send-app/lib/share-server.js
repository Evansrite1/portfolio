'use strict';
/* The sending side. It serves ONLY the files the person picked (each under a random id, never a path),
   behind a secret token that is handed out by a 6 digit code, a copied link or a QR code.
   Since 1.3.0 it also serves a small web page (no files, no names, nothing secret) so a phone or tablet can
   pair in its browser, download the files, and, when the person allows it, send files to this computer. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EventEmitter } = require('events');
const { newToken, newCode, newId, safeEqual, safeJoin } = require('./safe');
const { BlockWriter, Hasher } = require('./fastio');

/* The phone page. Loaded once; it holds no file data, so it is served without the token. */
const WEB_DIR = path.join(__dirname, 'web');
const WEB = {};
for (const [url, file, type] of [
  ['/', 'index.html', 'text/html; charset=utf-8'], ['/phone.js', 'phone.js', 'text/javascript; charset=utf-8'],
  ['/phone.css', 'phone.css', 'text/css; charset=utf-8'], ['/manifest.webmanifest', 'manifest.webmanifest', 'application/manifest+json'],
  ['/icon-180.png', 'icon-180.png', 'image/png'], ['/icon-512.png', 'icon-512.png', 'image/png'], ['/logo.svg', 'logo.svg', 'image/svg+xml']
]) { try { WEB[url] = { body: fs.readFileSync(path.join(WEB_DIR, file)), type }; } catch (e) { /* a missing asset is just not served */ } }
const WEB_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const READ_CHUNK = 2 * 1024 * 1024;              /* large reads keep the socket full with few system calls */
const MAX_UPLOADS = 5000;
const MAX_UPLOAD_SIZE = 1024 * 1024 * 1024 * 1024;   /* 1 TB */

const MAX_ENTRIES = 50000;
const PAIR_ATTEMPTS = 5;
const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000;

class ShareServer extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.deviceName = opts.deviceName || 'This computer';
    this.platform = opts.platform || process.platform;
    this.ttl = opts.ttlMs || DEFAULT_TTL_MS;
    this.files = new Map();        /* id -> { id, name, abs, size, mtimeMs, hash } */
    this.server = null;
    this.token = null;
    this.code = null;
    this.failures = 0;
    this.expiresAt = 0;
    this.sent = new Map();         /* id -> bytes served (highest offset reached) */
    this.clients = new Set();
    this._hashing = false;
    this._timer = null;
    this._progressTimer = null;
    this._sockets = new Set();
    this.acceptUploads = false;
    this.uploadDir = opts.uploadDir || null;
    this.uploads = new Map();      /* upload id -> { id, name, size, final, part, received, done, busy } */
    this._streaming = new Map();   /* file id -> number of full reads that are hashing on the way out */
    this.setMaxListeners(0);       /* each receiver waiting for a checksum listens for a moment */
  }

  /* ------------------------------------------------------------ choosing files */
  /* Files can be added while sharing (a phone may ask for more); removing waits until sharing stops. */
  async addPaths(paths) {
    const have = new Set([...this.files.values()].map((f) => f.abs));
    let added = 0, skipped = 0;
    const add = async (abs, name) => {
      if (this.files.size >= MAX_ENTRIES) { skipped++; return; }
      if (have.has(abs)) return;
      let st; try { st = await fs.promises.lstat(abs); } catch (e) { skipped++; return; }
      if (!st.isFile()) { skipped++; return; }       /* symbolic links, sockets and devices are never shared */
      have.add(abs);
      const id = newId();
      this.files.set(id, { id, name, abs, size: st.size, mtimeMs: st.mtimeMs, hash: null });
      added++;
    };
    const walk = async (dir, prefix) => {
      let list; try { list = await fs.promises.readdir(dir, { withFileTypes: true }); } catch (e) { skipped++; return; }
      list.sort((a, b) => a.name.localeCompare(b.name));
      for (const d of list) {
        if (this.files.size >= MAX_ENTRIES) { skipped++; return; }
        const abs = path.join(dir, d.name);
        if (d.isSymbolicLink()) { skipped++; continue; }
        if (d.isDirectory()) await walk(abs, prefix + '/' + d.name);
        else if (d.isFile()) await add(abs, prefix + '/' + d.name);
      }
    };
    for (const p of paths) {
      if (typeof p !== 'string' || !path.isAbsolute(p)) { skipped++; continue; }
      let st; try { st = await fs.promises.lstat(p); } catch (e) { skipped++; continue; }
      if (st.isSymbolicLink()) { skipped++; continue; }
      if (st.isDirectory()) await walk(p, path.basename(p));
      else await add(p, path.basename(p));
    }
    if (added && this.server) { this._hashAll(); this.emit('files', this.list()); }
    return { added, skipped, files: this.list() };
  }
  remove(id) { if (this.server) return false; return this.files.delete(id); }
  clear() { if (this.server) return false; this.files.clear(); return true; }
  list() { return [...this.files.values()].map((f) => ({ id: f.id, name: f.name, size: f.size, hashed: !!f.hash })); }
  total() { let n = 0; for (const f of this.files.values()) n += f.size; return n; }

  /* ------------------------------------------------------------ start and stop */
  async start(opts = {}) {
    if (this.server) throw new Error('Already sharing');
    this.acceptUploads = !!opts.acceptUploads;
    if (opts.uploadDir) this.uploadDir = opts.uploadDir;
    if (this.acceptUploads && !this.uploadDir) throw new Error('No folder to save received files');
    if (!this.files.size && !this.acceptUploads) throw new Error('Choose at least one file first');
    this.uploads.clear();
    this.token = newToken(); this.code = newCode(); this.failures = 0;
    this.sent.clear(); this.clients.clear();
    this.expiresAt = Date.now() + this.ttl;
    const server = http.createServer((req, res) => this._handle(req, res));
    server.headersTimeout = 15000;
    server.requestTimeout = 0;                         /* downloads of large files must never be cut off */
    server.on('connection', (s) => { this._sockets.add(s); s.on('close', () => this._sockets.delete(s)); });
    /* A fixed port lets a firewall rule name it; if something else holds it, any free port does. */
    const listen = (port) => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '0.0.0.0', () => { server.removeListener('error', reject); resolve(); });
    });
    try { await listen(opts.port || 0); }
    catch (e) { if (opts.port && e.code === 'EADDRINUSE') await listen(0); else throw e; }
    server.on('error', (e) => this.emit('error', e));
    this.server = server;
    this.port = server.address().port;
    this._timer = setInterval(() => { if (Date.now() > this.expiresAt) { this.stop(); this.emit('expired'); } }, 5000);
    this._timer.unref && this._timer.unref();
    this._progressTimer = setInterval(() => this._flushProgress(), 250);
    this._progressTimer.unref && this._progressTimer.unref();
    this._hashAll();
    return { port: this.port, uploads: this.acceptUploads, token: this.token, code: this.code, expiresAt: this.expiresAt };
  }

  stop() {
    clearInterval(this._timer); clearInterval(this._progressTimer);
    this._timer = this._progressTimer = null;
    const s = this.server; this.server = null; this.token = null; this.code = null;
    if (s) { try { s.close(); } catch (e) {} for (const sock of this._sockets) sock.destroy(); this._sockets.clear(); }
    this.emit('stopped');
  }

  get active() { return !!this.server; }

  /* ------------------------------------------------------------ checksums */
  /* Every file gets a SHA-256 so the receiver can check it. A file that is being downloaded from the start
     is hashed on its way out (see _file), so it is not read from the disk twice; this loop waits for it. */
  async _hashAll() {
    if (this._hashing) { this._hashAgain = true; return; }
    this._hashing = true;
    try {
      let later;
      do {
        later = false;
        for (const f of this.files.values()) {
          if (!this.server) break;
          if (f.hash || f.changed) continue;
          if (this._streaming.get(f.id)) { later = true; continue; }        /* being hashed on its way out */
          await this._hashOne(f);
        }
        if (later) await new Promise((r) => setTimeout(r, 200));
      } while (later && this.server);
    } finally { this._hashing = false; }
    if (this._hashAgain && this.server) { this._hashAgain = false; this._hashAll(); }
  }

  /* Hash one file from the disk (shared if two callers ask at once). */
  _hashOne(f) {
    if (f.hash || f.changed) return Promise.resolve();
    if (f.hashP) return f.hashP;
    f.hashP = (async () => {
      try {
        const hex = await new Promise((resolve, reject) => {
          const h = new Hasher(f.size);
          fs.createReadStream(f.abs, { highWaterMark: READ_CHUNK }).on('data', (c) => h.update(c)).on('error', (e) => { h.discard(); reject(e); }).on('end', () => h.digest().then(resolve, reject));
        });
        const st = await fs.promises.stat(f.abs);
        if (st.size !== f.size || st.mtimeMs !== f.mtimeMs) f.changed = true;
        else if (!f.hash) f.hash = hex;
      } catch (e) { f.changed = true; }
      f.hashP = null;
      this.emit('hashed', { id: f.id, ok: !!f.hash });
    })();
    return f.hashP;
  }

  /* ------------------------------------------------------------ progress for the sender's screen */
  _note(id, upTo) {
    const cur = this.sent.get(id) || 0;
    if (upTo > cur) { this.sent.set(id, upTo); this._dirty = true; }
  }
  _flushProgress() {
    if (this._upDirty) { this._upDirty = false; this.emit('uploads', this.uploadList()); }
    if (!this._dirty) return;
    this._dirty = false;
    const o = {}; for (const [id, n] of this.sent) o[id] = n;
    this.emit('progress', o);
  }

  /* ------------------------------------------------------------ HTTP */
  _tokenOk(url) {
    const t = url.searchParams.get('t');
    return !!(this.token && t && /^[0-9a-f]{32}$/.test(t) && safeEqual(t, this.token));
  }

  _send(res, status, body, type) {
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
    res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Content-Length': buf.length });
    res.end(buf);
  }
  _json(res, status, obj) { this._send(res, status, JSON.stringify(obj), 'application/json; charset=utf-8'); }

  _handle(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (!this.server) return this._send(res, 410, 'This share has ended.');
    if (Date.now() > this.expiresAt) { this.stop(); this.emit('expired'); return this._send(res, 410, 'This share has expired.'); }
    let url;
    try { url = new URL(req.url, 'http://file-share.local'); } catch (e) { return this._send(res, 400, 'Bad request'); }
    const ip = req.socket.remoteAddress;

    if (req.method === 'POST' && url.pathname === '/api/pair') return this._pair(req, res, ip);
    if (url.pathname === '/api/ping') return this._json(res, 200, { app: 'file-share-1' });       /* tells a receiver which address works; shares nothing */
    if ((req.method === 'GET' || req.method === 'HEAD') && WEB[url.pathname === '/index.html' ? '/' : url.pathname]) return this._web(req, res, url.pathname === '/index.html' ? '/' : url.pathname);
    let um;
    if ((um = /^\/api\/upload\/([0-9a-f]{16,32})$/.exec(url.pathname))) {
      if (!this._tokenOk(url)) return this._send(res, 401, 'This link is not valid. Ask the sender for a new one.');
      if (!this.acceptUploads) return this._json(res, 403, { error: 'This computer is not taking files right now.' });
      this._seen(ip);
      if (req.method === 'PUT') return this._upload(req, res, url, um[1]);
      if (req.method === 'GET') return this._uploadStatus(res, url, um[1]);
      return this._send(res, 405, 'Method not allowed');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return this._send(res, 405, 'Method not allowed');
    if (!this._tokenOk(url)) return this._send(res, 401, 'This link is not valid. Ask the sender for a new one.');
    this._seen(ip);

    if (url.pathname === '/api/offer') {
      return this._json(res, 200, {
        name: this.deviceName, platform: this.platform, total: this.total(), uploads: this.acceptUploads,
        files: [...this.files.values()].map((f) => ({ id: f.id, name: f.name, size: f.size }))
      });
    }
    let m;
    if ((m = /^\/api\/hash\/([0-9a-f]{12})$/.exec(url.pathname))) {
      const f = this.files.get(m[1]);
      if (!f) return this._send(res, 404, 'No such file');
      if (f.changed) return this._json(res, 409, { error: 'changed' });
      const answer = () => (f.changed ? this._json(res, 409, { error: 'changed' }) : this._json(res, 200, { ready: !!f.hash, sha256: f.hash || null }));
      if (f.hash || !url.searchParams.get('wait')) return answer();
      /* wait=1: answer as soon as the checksum exists (up to 15 s) instead of making the receiver ask again and again */
      let timer = null;
      const onHashed = (h) => { if (h.id === f.id) finish(); };
      const finish = () => { clearTimeout(timer); this.removeListener('hashed', onHashed); this.removeListener('stopped', finish); if (!res.writableEnded && !res.destroyed) answer(); };
      this.on('hashed', onHashed); this.once('stopped', finish);
      timer = setTimeout(finish, 15000);
      res.on('close', () => { clearTimeout(timer); this.removeListener('hashed', onHashed); this.removeListener('stopped', finish); });
      if (!this._streaming.get(f.id)) this._hashOne(f);
      return;
    }
    if ((m = /^\/api\/file\/([0-9a-f]{12})$/.exec(url.pathname))) return this._file(req, res, m[1]);
    return this._send(res, 404, 'Not found');
  }

  _seen(ip) {
    if (!this.clients.has(ip)) { this.clients.add(ip); this.emit('client', ip); }
  }

  _readBody(req, max) {
    return new Promise((resolve, reject) => {
      let n = 0; const parts = [];
      req.on('data', (c) => { n += c.length; if (n > max) { reject(new Error('too large')); req.destroy(); } else parts.push(c); });
      req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
      req.on('error', reject);
    });
  }

  async _pair(req, res, ip) {
    if (this.failures >= PAIR_ATTEMPTS) return this._json(res, 423, { error: 'locked', message: 'Too many wrong codes. The sender must share again to get a new code.' });
    let code = '';
    try { code = String(JSON.parse(await this._readBody(req, 1024)).code || ''); } catch (e) { return this._json(res, 400, { error: 'bad request' }); }
    if (!/^\d{6}$/.test(code) || !safeEqual(code, this.code)) {
      this.failures++;
      this.emit('wrong-code', { ip, left: Math.max(0, PAIR_ATTEMPTS - this.failures) });
      return this._json(res, 403, { error: 'wrong code', left: Math.max(0, PAIR_ATTEMPTS - this.failures) });
    }
    this._seen(ip);
    this.emit('paired', ip);
    return this._json(res, 200, { token: this.token });
  }

  _file(req, res, id) {
    const f = this.files.get(id);
    if (!f) return this._send(res, 404, 'No such file');
    fs.stat(f.abs, (err, st) => {
      if (err || !st.isFile()) return this._send(res, 404, 'The file is no longer on the sender\'s computer.');
      if (st.size !== f.size || st.mtimeMs !== f.mtimeMs) return this._send(res, 409, 'The file changed after it was chosen. Share again.');
      let start = 0, end = f.size - 1, partial = false;
      const range = req.headers.range;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
        if (!m || (m[1] === '' && m[2] === '')) { res.setHeader('Content-Range', 'bytes */' + f.size); return this._send(res, 416, 'Bad range'); }
        if (m[1] === '') { const n = Number(m[2]); start = Math.max(0, f.size - n); }
        else { start = Number(m[1]); if (m[2] !== '') end = Math.min(Number(m[2]), f.size - 1); }
        if (start >= f.size || start > end) { res.setHeader('Content-Range', 'bytes */' + f.size); return this._send(res, 416, 'Range not satisfiable'); }
        partial = true;
      }
      if (f.size === 0) { res.writeHead(200, { 'Content-Length': 0, 'Content-Type': 'application/octet-stream' }); return res.end(); }
      const len = end - start + 1;
      const base = path.basename(f.name);
      const headers = {
        'Content-Type': 'application/octet-stream', 'Content-Length': len, 'Accept-Ranges': 'bytes',
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(base).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
      };
      if (partial) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + f.size;
      res.writeHead(partial ? 206 : 200, headers);
      if (req.method === 'HEAD') return res.end();
      if (res.socket) res.socket.setNoDelay(true);
      const rs = fs.createReadStream(f.abs, { start, end, highWaterMark: READ_CHUNK });
      let pos = start;
      /* A full read of a file that has no checksum yet hashes it on the way out (one disk read instead of two). */
      const h = (!f.hash && start === 0 && end === f.size - 1) ? new Hasher(f.size) : null;
      if (h) this._streaming.set(id, (this._streaming.get(id) || 0) + 1);
      let released = false;
      const release = () => { if (h && !released) { released = true; const n = (this._streaming.get(id) || 1) - 1; if (n > 0) this._streaming.set(id, n); else this._streaming.delete(id); } };
      rs.on('data', (c) => { pos += c.length; if (h) h.update(c); this._note(id, pos); });
      rs.on('end', () => {
        if (!h) return;
        if (f.hash) { h.discard(); return release(); }
        h.digest().then((digest) => fs.stat(f.abs, (e, st2) => {
          if (!e && st2.size === f.size && st2.mtimeMs === f.mtimeMs && !f.hash) { f.hash = digest; this.emit('hashed', { id: f.id, ok: true }); }
          release();
        }), () => release());
      });
      rs.on('error', () => { release(); res.destroy(); });
      res.on('close', () => { rs.destroy(); if (pos < f.size) { if (h) h.discard(); release(); } this._flushProgress(); this.emit('served', { id, to: pos, complete: pos >= f.size }); });
      rs.pipe(res);
    });
  }
}

/* ------------------------------------------------------------ the phone page and phone uploads */
ShareServer.prototype._web = function (req, res, p) {
  const a = WEB[p];
  res.writeHead(200, {
    'Content-Type': a.type, 'Content-Length': a.body.length, 'Content-Security-Policy': WEB_CSP,
    'X-Frame-Options': 'DENY', 'Cross-Origin-Opener-Policy': 'same-origin'
  });
  res.end(req.method === 'HEAD' ? undefined : a.body);
};

ShareServer.prototype.uploadList = function () {
  return [...this.uploads.values()].map((u) => ({ id: u.id, name: u.name, size: u.size, received: Math.max(u.received, u.progress || 0), done: u.done, path: u.done ? u.final : null }));
};

/* Find (or, with name and size, create) the record of one upload. Names are made safe, and two uploads never
   get the same final name. */
ShareServer.prototype._uploadEntry = function (url, uid, create) {
  let u = this.uploads.get(uid);
  if (u || !create) return u || null;
  const name = String(url.searchParams.get('name') || '').slice(0, 500);
  const size = Number(url.searchParams.get('size'));
  if (!name || !Number.isSafeInteger(size) || size < 0 || size > MAX_UPLOAD_SIZE) throw Object.assign(new Error('Bad name or size'), { status: 400 });
  if (this.uploads.size >= MAX_UPLOADS) throw Object.assign(new Error('Too many files'), { status: 429 });
  let final = safeJoin(this.uploadDir, path.basename(name.replace(/\\/g, '/')));
  const taken = (c) => fs.existsSync(c) || fs.existsSync(c + '.part') || [...this.uploads.values()].some((x) => x.final.toLowerCase() === c.toLowerCase());
  if (taken(final)) {
    const dir = path.dirname(final), ext = path.extname(final), base = path.basename(final, ext);
    for (let i = 1; i < 10000; i++) { const c = path.join(dir, base + ' (' + i + ')' + ext); if (!taken(c)) { final = c; break; } }
  }
  u = { id: uid, name: path.basename(final), size, final, part: final + '.part', received: 0, done: false, busy: false };
  this.uploads.set(uid, u);
  return u;
};

ShareServer.prototype._uploadStatus = function (res, url, uid) {
  const u = this.uploads.get(uid);
  return this._json(res, 200, u ? { received: u.received, size: u.size, done: u.done, name: u.name } : { received: 0, done: false });
};

/* PUT /api/upload/<id>?t=..&name=..&size=..&offset=..  The body is the file from `offset` on, streamed
   straight to the disk in large blocks. If the connection drops, the phone asks how much arrived and goes on
   from there (resume). */
ShareServer.prototype._upload = async function (req, res, url, uid) {
  let u;
  try { u = this._uploadEntry(url, uid, true); } catch (e) { req.resume(); return this._json(res, e.status || 400, { error: e.message }); }
  const offset = Number(url.searchParams.get('offset') || 0);
  const len = Number(req.headers['content-length']);
  if (u.done) { req.resume(); return this._json(res, 200, { received: u.received, done: true, name: u.name }); }
  if (u.busy) { req.resume(); return this._json(res, 409, { error: 'busy', received: u.received }); }
  if (offset !== u.received) { req.resume(); return this._json(res, 409, { error: 'offset', received: u.received }); }
  if (!Number.isSafeInteger(len) || len < 0 || offset + len > u.size) { req.resume(); return this._json(res, 400, { error: 'Bad length' }); }
  u.busy = true;
  try { await fs.promises.mkdir(path.dirname(u.part), { recursive: true }); }
  catch (e) { u.busy = false; req.resume(); return this._json(res, 500, { error: 'Could not make the folder' }); }
  if (offset === 0) { try { await fs.promises.rm(u.part, { force: true }); } catch (e) {} }
  const out = new BlockWriter(u.part, { offset });
  let got = 0, finished = false;
  const finish = (err) => {
    if (finished) return; finished = true;
    out.end((werr) => {
      const e = err || werr;
      u.received = out.written; u.progress = u.received;           /* only bytes that really reached the disk count */
      u.busy = false; this._upDirty = true;
      const reply = (status, obj) => { if (!res.headersSent && !res.destroyed) this._json(res, status, obj); };
      if (werr) return reply(werr.code === 'ENOSPC' ? 507 : 500, { error: werr.code === 'ENOSPC' ? 'This computer is out of space.' : 'Could not save the file.', received: u.received });
      if (u.received === u.size) {
        fs.rename(u.part, u.final, (re) => {
          if (re) return reply(500, { error: 'Could not save the file.', received: u.received });
          u.done = true; this._upDirty = true; this._flushProgress();
          this.emit('uploaded', { id: u.id, name: u.name, path: u.final, size: u.size });
          reply(200, { received: u.received, done: true, name: u.name });
        });
      } else reply(e ? 400 : 200, { received: u.received, done: false });
    });
  };
  out.on('error', (e) => { req.destroy(); finish(e); });
  out.on('drain', () => req.resume());
  req.on('data', (c) => {
    if (finished) return;
    if (got + c.length > len) { req.destroy(); return finish(new Error('too much')); }
    got += c.length;
    if (!out.push(c)) req.pause();
    u.progress = offset + got; this._upDirty = true;
  });
  req.on('end', () => finish(got === len ? null : new Error('short')));
  req.on('aborted', () => finish(new Error('aborted')));
  req.on('close', () => { if (!req.complete) finish(new Error('closed')); });
  req.on('error', (e) => finish(e));
};

module.exports = { ShareServer };
