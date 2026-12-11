'use strict';
/* For test/browser_check.py: a real File Share sender with one file to share and phone uploads switched on.
   Prints one JSON line { port, token, code, dir, dest } and runs until killed. */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { ShareServer } = require('../lib/share-server');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-phone-src-')), dest = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-phone-dst-'));
  fs.writeFileSync(path.join(dir, 'holiday photo.jpg'), crypto.randomBytes(300 * 1024));
  const s = new ShareServer({ deviceName: 'Test laptop', uploadDir: dest });
  await s.addPaths([path.join(dir, 'holiday photo.jpg')]);
  const info = await s.start({ acceptUploads: true });
  console.log(JSON.stringify({ port: info.port, token: info.token, code: info.code, dir, dest }));
  const bye = () => { s.stop(); fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(dest, { recursive: true, force: true }); process.exit(0); };
  process.on('SIGTERM', bye); process.on('SIGINT', bye); process.stdin.on('end', bye); process.stdin.resume();
})();
