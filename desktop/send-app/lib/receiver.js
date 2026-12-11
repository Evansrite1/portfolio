'use strict';
/* The receiving side. Pairs with a code, lists the offer, downloads every file with resume, and checks
   each one against the sender's SHA-256 before it is given its real name. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { safeJoin } = require('./safe');
const { BlockWriter, Hasher } = require('./fastio');

/* How many files travel at the same time. Several streams hide the per-file start-up time (many small
   photos) and keep a Wi-Fi link busy; more than this mostly makes the disk jump around. */
const PARALLEL = 4;
/* One keep-alive connection pool per receive, so files and checks reuse open connections. */
function makeAgent() { return new http.Agent({ keepAlive: true, maxSockets: PARALLEL + 2, keepAliveMsecs: 10000 }); }

function request(host, port, method, p, { body, headers, signal, timeout = 30000, agent } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host, port, method, path: p, headers: Object.assign(agent ? {} : { Connection: 'close' }, headers || {}), agent: agent || false }, (res) => { if (res.socket) res.socket.setNoDelay(true); resolve(res); });
    req.setTimeout(timeout, () => req.destroy(Object.assign(new Error('The other computer stopped answering'), { code: 'ETIMEDOUT' })));
    req.on('error', reject);
    if (signal) {
      if (signal.aborted) return req.destroy(Object.assign(new Error('Cancelled'), { code: 'ABORT' }));
      signal.addEventListener('abort', () => req.destroy(Object.assign(new Error('Cancelled'), { code: 'ABORT' })), { once: true });
    }
    if (body) req.write(body);
    req.end();
  });
}

async function readJson(res, max = 5 * 1024 * 1024) {
  const parts = []; let n = 0;
  for await (const c of res) { n += c.length; if (n > max) { res.destroy(); throw new Error('Reply too large'); } parts.push(c); }
  const text = Buffer.concat(parts).toString('utf8');
  try { return JSON.parse(text); } catch (e) { return { _text: text }; }
}

/* Say what went wrong in words a person can act on. */
function explain(e) {
  const c = e && e.code;
  if (c === 'ETIMEDOUT' || c === 'ECONNABORTED') return 'The other computer did not answer. Its firewall may be blocking File Share, or it is on a different network. On that computer, reinstall File Share and press Yes, Allow.';
  if (c === 'ECONNREFUSED') return 'The other computer refused the connection. Ask the sender to press Start sharing again.';
  if (c === 'EHOSTUNREACH' || c === 'ENETUNREACH') return 'This computer cannot reach the other one. Check that both are on the same Wi-Fi, not a Guest network.';
  if (c === 'EACCES' || c === 'EPERM') return 'Windows or a security program stopped File Share from connecting. Allow File Share in the firewall and try again.';
  if (c === 'ECONNRESET') return 'The connection was cut. Try again.';
  return (e && e.message) || 'The connection failed.';
}

/* A computer can have several addresses (Wi-Fi, a virtual adapter). Ask each one and use the first that answers. */
function ping(host, port, ms) {
  return new Promise((resolve) => {
    const req = http.get({ host, port, path: '/api/ping', agent: false, timeout: ms, headers: { Connection: 'close' } }, (res) => {
      let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { if (b.length < 200) b += c; });
      res.on('end', () => { try { resolve(res.statusCode === 200 && JSON.parse(b).app === 'file-share-1' ? host : null); } catch (e) { resolve(null); } });
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}
async function pickHost(hosts, port, ms = 2500) {
  const list = [...new Set(hosts.filter(Boolean))];
  if (list.length <= 1) return list[0] || null;
  return new Promise((resolve) => {
    let left = list.length, done = false;
    list.forEach((h) => ping(h, port, ms).then((ok) => { if (done) return; if (ok) { done = true; resolve(ok); } else if (--left === 0) resolve(null); }));
  });
}

/* Trade the 6 digit code for the secret token. */
async function pair(host, port, code, opts = {}) {
  const res = await request(host, port, 'POST', '/api/pair', { body: JSON.stringify({ code: String(code) }), headers: { 'Content-Type': 'application/json' }, signal: opts.signal });
  const j = await readJson(res);
  if (res.statusCode === 200 && j.token) return j.token;
  if (res.statusCode === 403) { const e = new Error('That code is not right.' + (typeof j.left === 'number' ? ' ' + j.left + ' tries left.' : '')); e.code = 'WRONG_CODE'; throw e; }
  if (res.statusCode === 423) { const e = new Error(j.message || 'Too many wrong codes.'); e.code = 'LOCKED'; throw e; }
  if (res.statusCode === 410) { const e = new Error('That share has ended.'); e.code = 'ENDED'; throw e; }
  throw new Error('Could not connect (' + res.statusCode + ')');
}

async function getOffer(host, port, token, opts = {}) {
  const res = await request(host, port, 'GET', '/api/offer?t=' + encodeURIComponent(token), { signal: opts.signal });
  const j = await readJson(res);
  if (res.statusCode === 401) { const e = new Error('This link is not valid or has ended.'); e.code = 'BAD_TOKEN'; throw e; }
  if (res.statusCode === 410) { const e = new Error('That share has ended.'); e.code = 'ENDED'; throw e; }
  if (res.statusCode !== 200 || !Array.isArray(j.files)) throw new Error('Could not read the list of files (' + res.statusCode + ')');
  const files = j.files.filter((f) => f && /^[0-9a-f]{12}$/.test(f.id) && typeof f.name === 'string' && Number.isSafeInteger(f.size) && f.size >= 0).slice(0, 50000);
  return { name: String(j.name || '').replace(/[\u0000-\u001f]/g, '').slice(0, 64), platform: String(j.platform || ''), files, total: files.reduce((a, f) => a + f.size, 0) };
}

async function getHash(host, port, token, id, opts = {}) {
  const deadline = Date.now() + (opts.waitMs == null ? 20 * 60 * 1000 : opts.waitMs);
  let wait = 100;
  for (;;) {
    if (opts.signal && opts.signal.aborted) throw Object.assign(new Error('Cancelled'), { code: 'ABORT' });
    const res = await request(host, port, 'GET', '/api/hash/' + id + '?t=' + encodeURIComponent(token) + '&wait=1', { signal: opts.signal, agent: opts.agent });
    const j = await readJson(res);
    if (res.statusCode === 409) throw Object.assign(new Error('The file changed on the sender\'s computer while it was being shared.'), { code: 'CHANGED' });
    if (res.statusCode !== 200) throw new Error('Could not get the safety check (' + res.statusCode + ')');
    if (j.ready && /^[0-9a-f]{64}$/.test(j.sha256)) return j.sha256;
    if (Date.now() > deadline) throw new Error('The sender is still checking this file. Try again in a moment.');
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(1000, wait * 2);
  }
}

/* Hash the first `upTo` bytes of a file already on disk (used when a download resumes). */
function hashExisting(file, upTo, hash) {
  if (upTo <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => fs.createReadStream(file, { end: upTo - 1, highWaterMark: 4 * 1024 * 1024 }).on('data', (c) => hash.update(c)).on('error', reject).on('end', resolve));
}

/* Download one file into `finalPath` (via finalPath + ".part"), resuming and retrying on a bad network.
   Bytes go from the socket into large disk blocks (lib/fastio.js) and through the SHA-256 at the same time,
   so nothing is read twice and the whole file is never held in memory. */
async function downloadOne({ host, port, token, file, finalPath, onBytes, onStatus, signal, retries = 6, agent }) {
  const part = finalPath + '.part';
  await fs.promises.mkdir(path.dirname(finalPath), { recursive: true });
  let attempt = 0, restarted = false;
  for (;;) {
    if (signal && signal.aborted) throw Object.assign(new Error('Cancelled'), { code: 'ABORT' });
    let offset = 0;
    try { offset = (await fs.promises.stat(part)).size; } catch (e) { offset = 0; }
    if (offset > file.size) { await fs.promises.rm(part, { force: true }); offset = 0; }
    const hash = new Hasher(file.size);
    await hashExisting(part, offset, hash);            /* hash what we already have */
    onBytes && onBytes(offset);
    try {
      if (offset < file.size || file.size === 0) {
        const res = await request(host, port, 'GET', '/api/file/' + file.id + '?t=' + encodeURIComponent(token), { headers: offset ? { Range: 'bytes=' + offset + '-' } : {}, signal, agent });
        if (res.statusCode === 409) { res.resume(); throw Object.assign(new Error('The file changed on the sender\'s computer while it was being shared.'), { code: 'CHANGED' }); }
        if (res.statusCode === 404 || res.statusCode === 410 || res.statusCode === 401) { res.resume(); throw Object.assign(new Error('The sender stopped sharing or removed this file.'), { code: 'GONE' }); }
        if (res.statusCode !== 200 && res.statusCode !== 206) { res.resume(); throw new Error('The sender answered with an error (' + res.statusCode + ')'); }
        if (res.statusCode === 200 && offset > 0) { await fs.promises.rm(part, { force: true }); res.destroy(); offset = 0; throw Object.assign(new Error('restart'), { code: 'RESTART' }); }
        if (res.statusCode === 206) {
          const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(res.headers['content-range'] || '');
          if (!m || Number(m[1]) !== offset || Number(m[3]) !== file.size) { res.destroy(); throw Object.assign(new Error('The sender answered with the wrong part of the file'), { code: 'BADRANGE' }); }
        }
        const out = new BlockWriter(part, { offset });
        let got = offset;
        await new Promise((resolve, reject) => {
          let done = false;
          const fin = (e) => {
            if (done) return; done = true;
            if (e) { res.destroy(); out.end(() => reject(e)); }        /* keep what arrived so a retry can resume */
            else out.end((err) => (err ? reject(err) : resolve()));
          };
          res.on('data', (c) => {
            got += c.length;
            if (got > file.size) return fin(new Error('The sender sent more data than expected'));
            hash.update(c);
            if (!out.push(c)) res.pause();
            onBytes && onBytes(got);
          });
          out.on('drain', () => res.resume());
          out.on('error', (e) => fin(e));
          res.on('end', () => (got === file.size ? fin() : fin(Object.assign(new Error('The connection ended early'), { code: 'SHORT' }))));
          res.on('aborted', () => fin(Object.assign(new Error('The connection was interrupted'), { code: 'SHORT' })));
          res.on('close', () => { if (!res.complete) fin(Object.assign(new Error('The connection was interrupted'), { code: 'SHORT' })); });
          res.on('error', (e) => fin(e));
          res.setTimeout(30000, () => res.destroy(Object.assign(new Error('The other computer stopped answering'), { code: 'ETIMEDOUT' })));
        });
      } else {
        onBytes && onBytes(file.size);
      }
      /* got every byte: now the safety check */
      onStatus && onStatus('checking');
      const [expected, actual] = await Promise.all([getHash(host, port, token, file.id, { signal, agent }), hash.digest()]);
      if (actual !== expected) {
        await fs.promises.rm(part, { force: true });
        if (!restarted) { restarted = true; attempt = 0; continue; }       /* one fresh start, then give up */
        throw Object.assign(new Error('The file arrived damaged twice. Try again.'), { code: 'HASH' });
      }
      await fs.promises.rename(part, finalPath);
      return { path: finalPath, size: file.size, sha256: actual };
    } catch (e) {
      hash.discard();
      if (e.code === 'RESTART') { continue; }
      if (signal && signal.aborted) throw Object.assign(new Error('Cancelled'), { code: 'ABORT' });
      if (e.code === 'ABORT' || e.code === 'CHANGED' || e.code === 'GONE' || e.code === 'HASH' || e.code === 'BADRANGE' || e.code === 'ENOSPC' || e.code === 'EACCES' || e.code === 'EPERM') throw e;
      if (++attempt > retries) throw e;
      onStatus && onStatus('retrying');
      await new Promise((r) => setTimeout(r, Math.min(4000, 400 * attempt)));
    }
  }
}

/* Choose a free, safe name for every file before any download starts, so files that travel at the same
   time can never pick the same name. */
function planPaths(destDir, files) {
  const taken = new Set(), plan = new Map();
  for (const file of files) {
    let p;
    try { p = safeJoin(destDir, file.name); } catch (e) { plan.set(file.id, null); continue; }
    if (taken.has(p.toLowerCase()) || fs.existsSync(p) || fs.existsSync(p + '.part')) {
      const dir = path.dirname(p), ext = path.extname(p), base = path.basename(p, ext);
      for (let i = 1; i < 10000; i++) {
        const c = path.join(dir, base + ' (' + i + ')' + ext);
        if (!taken.has(c.toLowerCase()) && !fs.existsSync(c) && !fs.existsSync(c + '.part')) { p = c; break; }
      }
    }
    taken.add(p.toLowerCase()); plan.set(file.id, p);
  }
  return plan;
}

/* Download everything in the offer into destDir, several files at a time. Returns { done: [...], failed: [...] }
   in the order of the offer. */
async function downloadAll({ host, port, token, offer, destDir, onFile, onBytes, signal, parallel = PARALLEL }) {
  const results = new Map();
  await fs.promises.mkdir(destDir, { recursive: true });
  const plan = planPaths(destDir, offer.files);
  const agent = makeAgent();
  let next = 0, stop = false;
  const worker = async () => {
    while (!stop && next < offer.files.length) {
      if (signal && signal.aborted) return;
      const file = offer.files[next++];
      const finalPath = plan.get(file.id);
      if (!finalPath) { results.set(file.id, { failed: { id: file.id, name: file.name, error: 'Skipped: unsafe file name' } }); onFile && onFile({ id: file.id, state: 'failed', error: 'Skipped: unsafe file name' }); continue; }
      onFile && onFile({ id: file.id, state: 'downloading', path: finalPath });
      try {
        const r = await downloadOne({
          host, port, token, file, finalPath, signal, agent,
          onBytes: (n) => onBytes && onBytes(file.id, n),
          onStatus: (s) => onFile && onFile({ id: file.id, state: s })
        });
        results.set(file.id, { done: { id: file.id, name: file.name, path: r.path, size: r.size } });
        onFile && onFile({ id: file.id, state: 'done', path: r.path });
      } catch (e) {
        if (e.code === 'ABORT') { onFile && onFile({ id: file.id, state: 'cancelled' }); stop = true; return; }
        results.set(file.id, { failed: { id: file.id, name: file.name, error: e.message } });
        onFile && onFile({ id: file.id, state: 'failed', error: e.message });
        if (e.code === 'GONE') stop = true;
      }
    }
  };
  try { await Promise.all(Array.from({ length: Math.max(1, Math.min(parallel, offer.files.length)) }, worker)); }
  finally { agent.destroy(); }
  const done = [], failed = [];
  for (const f of offer.files) { const r = results.get(f.id); if (r && r.done) done.push(r.done); else if (r && r.failed) failed.push(r.failed); }
  return { done, failed };
}

module.exports = { explain, ping, pickHost, pair, getOffer, getHash, downloadOne, downloadAll, PARALLEL };
