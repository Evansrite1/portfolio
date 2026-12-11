'use strict';
/* Speed test: the 1.2.0 transfer path (kept in test/baseline/) against the current one, on the same files,
   on the same computer, over the loopback. It prints MB/s for both. Each case runs twice, alternating, and
   the best run counts, because a laptop's disk and antivirus make single runs noisy.
   Sizes: FILESHARE_SPEED_MB (default 200) for the big file; 400 small files of 256 KB for the many-files case.
   Loopback numbers show the cost of the software (hashing, disk writes, connections). On Wi-Fi the network is
   usually the limit, so real transfers are slower than these numbers. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const NEW = { name: '1.3.0', Share: require('../lib/share-server').ShareServer, rx: require('../lib/receiver') };
const OLD = { name: '1.2.0', Share: require('./baseline/share-server-1.2.0').ShareServer, rx: require('./baseline/receiver-1.2.0') };
const BIG_MB = Number(process.env.FILESHARE_SPEED_MB) || 200;
const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), n));
const rm = (p) => { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) {} };

function makeBig(dir) {
  const f = path.join(dir, 'big.bin'); const chunk = crypto.randomBytes(1024 * 1024);
  const fd = fs.openSync(f, 'w'); for (let i = 0; i < BIG_MB; i++) fs.writeSync(fd, chunk); fs.closeSync(fd);
  return [f];
}
function makeSmall(dir) {
  const d = path.join(dir, 'photos'); fs.mkdirSync(d); const chunk = crypto.randomBytes(256 * 1024);
  for (let i = 0; i < 400; i++) { chunk[0] = i & 255; chunk[1] = i >> 8; fs.writeFileSync(path.join(d, 'IMG_' + String(i).padStart(4, '0') + '.jpg'), chunk); }
  return [d];
}

async function run(impl, paths, mb) {
  const s = new impl.Share(); await s.addPaths(paths); const info = await s.start();
  const out = tmp('fs-speed-out-');
  try {
    const t0 = process.hrtime.bigint();
    const offer = await impl.rx.getOffer('127.0.0.1', info.port, info.token);
    const res = await impl.rx.downloadAll({ host: '127.0.0.1', port: info.port, token: info.token, offer, destDir: out });
    const secs = Number(process.hrtime.bigint() - t0) / 1e9;
    assert.strictEqual(res.failed.length, 0, JSON.stringify(res.failed.slice(0, 3)));
    assert.strictEqual(res.done.length, offer.files.length);
    return mb / secs;
  } finally { s.stop(); rm(out); }
}

async function compare(label, make, mb) {
  const src = tmp('fs-speed-src-');
  try {
    const paths = make(src);
    const best = { [OLD.name]: 0, [NEW.name]: 0 };
    for (let round = 0; round < 2; round++) {
      for (const impl of round % 2 ? [NEW, OLD] : [OLD, NEW]) best[impl.name] = Math.max(best[impl.name], await run(impl, paths, mb));
    }
    console.log('# ' + label + ': before (1.2.0) ' + best['1.2.0'].toFixed(1) + ' MB/s, after (1.3.0) ' + best['1.3.0'].toFixed(1) + ' MB/s, x' + (best['1.3.0'] / best['1.2.0']).toFixed(2));
    return best;
  } finally { rm(src); }
}

test('speed: one big file, before and after', { timeout: 10 * 60 * 1000 }, async () => {
  await compare(BIG_MB + ' MB file with checksum', makeBig, BIG_MB);
});

test('speed: 400 small files, before and after', { timeout: 10 * 60 * 1000 }, async () => {
  await compare('400 files of 256 KB (100 MB) with checksums', makeSmall, 100);
});

test('speed: a phone sending one big file to this computer (upload path)', { timeout: 5 * 60 * 1000 }, async () => {
  const dest = tmp('fs-speed-up-');
  const s = new NEW.Share({ uploadDir: dest }); const info = await s.start({ acceptUploads: true });
  const size = BIG_MB * 1024 * 1024, chunk = crypto.randomBytes(1024 * 1024);
  try {
    const t0 = process.hrtime.bigint();
    const status = await new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port: info.port, method: 'PUT', agent: false,
        path: '/api/upload/' + crypto.randomBytes(16).toString('hex') + '?t=' + info.token + '&name=video.mp4&size=' + size + '&offset=0',
        headers: { 'Content-Length': size, 'Content-Type': 'application/octet-stream' } }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
      req.on('error', reject);
      let sent = 0;
      const pump = () => { while (sent < size) { sent += chunk.length; if (!req.write(chunk)) return req.once('drain', pump); } req.end(); };
      pump();
    });
    const secs = Number(process.hrtime.bigint() - t0) / 1e9;
    assert.strictEqual(status, 200);
    assert.strictEqual(fs.statSync(path.join(dest, 'video.mp4')).size, size);
    console.log('# upload (phone to computer) ' + BIG_MB + ' MB: ' + (BIG_MB / secs).toFixed(1) + ' MB/s (new in 1.3.0, no before)');
  } finally { s.stop(); rm(dest); }
});
