'use strict';
/* Fast, low-memory disk writing for incoming files.
   A network socket hands over small pieces (often 16 to 64 KB). Writing each piece on its own is slow on
   Windows, where every write is also looked at by the antivirus: measured on the test laptop, 64 KB writes
   ran at about 157 MB/s and 1 MB writes at about 990 MB/s. This writer gathers the pieces into large blocks
   (4 MB by default) and writes them straight to the file at the right offset, with at most a few blocks
   waiting in memory. When too much is waiting, push() returns false and the caller pauses the socket
   until 'drain' (backpressure), so a slow disk never fills the memory. */
const fs = require('fs');
const { EventEmitter } = require('events');

const BLOCK = 4 * 1024 * 1024;
const HIGH_WATER = 16 * 1024 * 1024;

class BlockWriter extends EventEmitter {
  /* path: the file; offset: where to start writing (0 for a new file, the current size to resume). */
  constructor(file, { offset = 0, block = BLOCK, highWater = HIGH_WATER } = {}) {
    super();
    this.file = file;
    this.pos = offset;
    this.block = block;
    this.highWater = Math.max(highWater, block);
    this.fd = null;
    this.parts = [];
    this.waiting = 0;            /* bytes gathered but not yet handed to the disk */
    this.inFlight = 0;           /* bytes being written right now */
    this.writing = false;
    this.ending = false;
    this.error = null;
    this.needDrain = false;
    this.written = offset;
    this._endCbs = [];
    this._opening = new Promise((resolve) => {
      fs.open(file, offset ? 'r+' : 'w', (err, fd) => {
        if (err) { this._fail(err); return resolve(); }
        this.fd = fd; resolve(); this._pump();
      });
    });
  }

  /* Returns false when the caller should wait for 'drain'. */
  push(buf) {
    if (this.error) return false;
    if (!buf || !buf.length) return true;
    this.parts.push(buf); this.waiting += buf.length;
    this._pump();
    if (this.waiting + this.inFlight >= this.highWater) { this.needDrain = true; return false; }
    return true;
  }

  _pump() {
    if (this.writing || this.fd === null || this.error) return;
    if (!this.waiting) { if (this.ending) this._close(); return; }
    if (this.waiting < this.block && !this.ending) return;
    const take = [];
    let n = 0;
    while (this.parts.length && n < this.block) { const p = this.parts.shift(); take.push(p); n += p.length; }
    const buf = take.length === 1 ? take[0] : Buffer.concat(take, n);
    this.waiting -= n; this.inFlight = n; this.writing = true;
    const at = this.pos; this.pos += n;
    const writeAll = (off) => {
      fs.write(this.fd, buf, off, buf.length - off, at + off, (err, w) => {
        if (err) return this._fail(err);
        if (off + w < buf.length) return writeAll(off + w);
        this.writing = false; this.inFlight = 0; this.written += n;
        this.emit('written', this.written);
        if (this.needDrain && this.waiting < this.highWater / 2) { this.needDrain = false; this.emit('drain'); }
        this._pump();
      });
    };
    writeAll(0);
  }

  /* Flush everything and close the file. cb(err) */
  end(cb) {
    if (cb) this._endCbs.push(cb);
    if (this._closed) return this._finish();
    if (this.ending) return;
    this.ending = true;
    this._opening.then(() => this._pump());
  }

  /* Close without writing what is still waiting (the transfer was cancelled or failed). */
  destroy(cb) {
    this.parts = []; this.waiting = 0; this.ending = true;
    if (cb) this._endCbs.push(cb);
    if (this._closed) return this._finish();
    this._opening.then(() => { if (!this.writing) this._close(); });
  }

  _close() {
    if (this._closing) return; this._closing = true;
    const done = () => { this._closed = true; this._finish(); };
    if (this.fd === null) return done();
    const fd = this.fd; this.fd = null;
    fs.close(fd, (err) => { if (err && !this.error) this.error = err; done(); });
  }

  _finish() { const cbs = this._endCbs; this._endCbs = []; for (const cb of cbs) cb(this.error); }

  _fail(err) {
    if (this.error) return;
    this.error = err; this.writing = false;
    this.emit('error', err);
    this._close();
  }
}

/* ------------------------------------------------------------------ SHA-256 off the main thread
   Hashing costs about as much CPU as everything else in a transfer together. For big files it runs in a
   worker thread (a second CPU core), so the main thread only moves bytes between the socket and the disk.
   Small files are hashed inline, where starting a job costs more than it saves. */
const crypto = require('crypto');
let Worker = null;
try { ({ Worker } = require('worker_threads')); } catch (e) { Worker = null; }

const WORKER_SRC = `
const { parentPort } = require('worker_threads');
const crypto = require('crypto');
const jobs = new Map();
parentPort.on('message', (m) => {
  if (m.t === 'u') { let h = jobs.get(m.id); if (!h) { h = crypto.createHash('sha256'); jobs.set(m.id, h); } h.update(new Uint8Array(m.b, m.o, m.n)); }
  else if (m.t === 'd') { const h = jobs.get(m.id) || crypto.createHash('sha256'); jobs.delete(m.id); parentPort.postMessage({ id: m.id, hex: h.digest('hex') }); }
  else if (m.t === 'x') jobs.delete(m.id);
});`;

const POOL_SIZE = 2;
const pool = [];
let nextJob = 1, nextWorker = 0;
function getWorker() {
  if (!Worker) return null;
  if (pool.length < POOL_SIZE) {
    try {
      const w = new Worker(WORKER_SRC, { eval: true });
      w.unref();
      const slot = { w, waiting: new Map(), jobs: 0 };
      w.on('message', (m) => { const cb = slot.waiting.get(m.id); if (cb) { slot.waiting.delete(m.id); slot.jobs--; cb(null, m.hex); } });
      w.on('error', (e) => { for (const cb of slot.waiting.values()) cb(e); slot.waiting.clear(); const i = pool.indexOf(slot); if (i >= 0) pool.splice(i, 1); });
      pool.push(slot);
      return slot;
    } catch (e) { Worker = null; return null; }
  }
  nextWorker = (nextWorker + 1) % pool.length;
  return pool.reduce((a, b) => (b.jobs < a.jobs ? b : a), pool[nextWorker]);
}

const BATCH = 1024 * 1024;
const INLINE_BELOW = 8 * 1024 * 1024;

class Hasher {
  /* expectedSize lets small files stay inline. */
  constructor(expectedSize) {
    this.slot = expectedSize >= INLINE_BELOW ? getWorker() : null;
    if (this.slot) { this.id = nextJob++; this.slot.jobs++; this.parts = []; this.n = 0; }
    else this.h = crypto.createHash('sha256');
  }
  update(buf) {
    if (!this.slot) { this.h.update(buf); return this; }
    this.parts.push(buf); this.n += buf.length;
    if (this.n >= BATCH) this._post();
    return this;
  }
  _post() {
    if (!this.n) return;
    const b = Buffer.allocUnsafeSlow(this.n);          /* its own memory, so it can be handed over without a copy */
    let o = 0; for (const p of this.parts) { p.copy(b, o); o += p.length; }
    this.parts = []; this.n = 0;
    this.slot.w.postMessage({ t: 'u', id: this.id, b: b.buffer, o: b.byteOffset, n: b.length }, [b.buffer]);
  }
  digest() {
    this.finished = true;
    if (!this.slot) return Promise.resolve(this.h.digest('hex'));
    this._post();
    return new Promise((resolve, reject) => {
      this.slot.waiting.set(this.id, (e, hex) => (e ? reject(e) : resolve(hex)));
      this.slot.w.postMessage({ t: 'd', id: this.id });
    });
  }
  /* Forget a hash that will never be finished (cancelled transfer). */
  discard() { if (this.slot && !this.finished) { this.slot.jobs--; this.slot.w.postMessage({ t: 'x', id: this.id }); this.slot = null; this.h = crypto.createHash('sha256'); } }
}

module.exports = { BlockWriter, Hasher, BLOCK, HIGH_WATER };
