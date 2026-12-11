'use strict';
/* File Share in a phone or tablet browser (Safari on iPhone and iPad, Chrome on Android, any browser).
   The page comes from File Share on the computer, on the same Wi-Fi. It pairs with the 6 digit code (or the
   secret inside the QR code), downloads the files the computer shares, and sends files to the computer when
   the computer allows it. Uploads stream the file from the phone's storage (no copy in memory, no base64)
   and carry on from the last byte that arrived if the connection drops. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PARALLEL = 2;                 /* two files at a time keeps Wi-Fi busy without starving either */
  var state = { token: null, offer: null, uploads: [], busy: 0, wake: null };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function size(n) { var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return (i === 0 ? n : n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : 2)) + ' ' + u[i]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  var alertTimer = null;
  function showError(msg) { var a = $('alert'); a.textContent = msg; a.hidden = false; clearTimeout(alertTimer); alertTimer = setTimeout(function () { a.hidden = true; }, 12000); }
  function clearError() { $('alert').hidden = true; }
  function q(t) { return '?t=' + encodeURIComponent(t || state.token); }
  function api(method, path, body) {
    return fetch(path, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  function randomId() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  /* ------------------------------------------------------------ pairing */
  var fromUrl = new URLSearchParams(location.search).get('t');
  if (fromUrl && /^[0-9a-f]{32}$/.test(fromUrl)) { try { sessionStorage.setItem('fs-token', fromUrl); } catch (e) {} }
  if (location.search) history.replaceState(null, '', '/');          /* the secret is not kept in the address (or on the Home Screen) */
  try { state.token = sessionStorage.getItem('fs-token'); } catch (e) {}

  function cleanCode(v) { return String(v || '').replace(/\D+/g, '').slice(0, 6); }
  $('code').addEventListener('input', function () { var c = cleanCode(this.value); this.value = c.length > 3 ? c.slice(0, 3) + ' ' + c.slice(3) : c; if (c.length === 6) $('pair-go').focus(); });
  $('pair-form').addEventListener('submit', function (e) {
    e.preventDefault(); clearError();
    var code = cleanCode($('code').value);
    if (code.length !== 6) return showError('Type the 6 digit code shown on the computer.');
    $('pair-go').disabled = true;
    api('POST', '/api/pair', { code: code }).then(function (r) {
      $('pair-go').disabled = false;
      if (r.status === 200 && r.body.token) { state.token = r.body.token; try { sessionStorage.setItem('fs-token', state.token); } catch (e2) {} return loadOffer(); }
      if (r.status === 403) return showError('That code is not right.' + (typeof r.body.left === 'number' ? ' ' + plural(r.body.left, 'try', 'tries') + ' left.' : ''));
      if (r.status === 423) return showError(r.body.message || 'Too many wrong codes. Ask for a new code on the computer.');
      if (r.status === 410) return showError('The computer stopped sharing. Start it again on the computer.');
      showError('Could not connect (' + r.status + ').');
    }).catch(function () { $('pair-go').disabled = false; showError('The computer did not answer. Check that this phone is on the same Wi-Fi as the computer.'); });
  });

  function showPair() { state.token = null; try { sessionStorage.removeItem('fs-token'); } catch (e) {} $('v-pair').hidden = false; $('v-main').hidden = true; }

  function loadOffer() {
    return api('GET', '/api/offer' + q()).then(function (r) {
      if (r.status === 401 || r.status === 410) { showPair(); if (r.status === 410) showError('The computer stopped sharing.'); return; }
      if (r.status !== 200) return showError('Could not read the list of files (' + r.status + ').');
      state.offer = r.body;
      $('v-pair').hidden = true; $('v-main').hidden = false; clearError();
      var w = $('who'); w.textContent = 'Connected to ';
      w.appendChild(el('b', null, r.body.name || 'the computer'));
      renderOffer();
      $('send-off').hidden = !!r.body.uploads; $('send-on').hidden = !r.body.uploads;
      if (r.body.uploads && !(r.body.files || []).length) tab('send');
    }).catch(function () { showError('The computer did not answer. Check the Wi-Fi.'); });
  }

  /* ------------------------------------------------------------ getting files from the computer */
  function fileUrl(f) { return '/api/file/' + f.id + q(); }
  function renderOffer() {
    var files = (state.offer && state.offer.files) || [];
    var ul = $('get-list'); ul.textContent = '';
    files.forEach(function (f) {
      var li = el('li'); var n = el('span', 'name', f.name.split('/').pop()); n.title = f.name;
      li.appendChild(n);
      var a = el('a', 'btn small', 'Save'); a.href = fileUrl(f); a.setAttribute('download', f.name.split('/').pop()); a.dataset.id = f.id;
      li.appendChild(a);
      li.appendChild(el('span', 'meta', size(f.size)));
      ul.appendChild(li);
    });
    $('get-title').textContent = files.length ? plural(files.length, 'file', 'files') + ', ' + size(files.reduce(function (s, f) { return s + f.size; }, 0)) : 'Files on the computer';
    $('get-empty').hidden = files.length > 0;
    $('save-all').hidden = files.length < 2;
    $('save-tip').textContent = files.length ? (isIOS() ? 'Files are saved in the Files app, in Downloads. For photos and videos, open the file there and press Share, then Save.' : 'Files are saved in your Downloads.') : '';
  }
  $('refresh').onclick = function () { loadOffer(); };
  $('save-all').onclick = function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('#get-list a'));
    var i = 0;
    (function next() { if (i >= links.length) return; links[i++].click(); setTimeout(next, 1500); })();
    if (isIOS()) $('save-tip').textContent = 'If Safari saved only the first file, press Save on each file.';
  };

  /* ------------------------------------------------------------ sending files to the computer */
  function tab(which) {
    $('t-get').classList.toggle('on', which === 'get'); $('t-get').setAttribute('aria-selected', which === 'get');
    $('t-send').classList.toggle('on', which === 'send'); $('t-send').setAttribute('aria-selected', which === 'send');
    $('p-get').hidden = which !== 'get'; $('p-send').hidden = which !== 'send';
  }
  $('t-get').onclick = function () { tab('get'); };
  $('t-send').onclick = function () { tab('send'); };

  $('pick').addEventListener('change', function () {
    var list = Array.prototype.slice.call(this.files || []);
    this.value = '';
    list.forEach(function (file) {
      var u = { id: randomId(), file: file, sent: 0, state: 'waiting', tries: 0, li: el('li') };
      u.li.appendChild(el('span', 'name', file.name)); u.li.appendChild(el('span', 'meta', size(file.size)));
      var b = el('div', 'bar'); b.appendChild(el('div', 'fill')); u.li.appendChild(b);
      $('up-list').appendChild(u.li);
      state.uploads.push(u);
    });
    pump();
  });

  function paintUploads() {
    var total = 0, sent = 0, done = 0, failed = 0;
    state.uploads.forEach(function (u) {
      total += u.file.size; sent += Math.min(u.sent, u.file.size);
      if (u.state === 'done') done++; if (u.state === 'failed') failed++;
      var p = u.file.size ? u.sent / u.file.size * 100 : (u.state === 'done' ? 100 : 0);
      var fill = u.li.querySelector('.fill'); fill.style.width = Math.min(100, p) + '%'; fill.className = 'fill' + (u.state === 'done' ? ' ok' : '');
      var label = u.state === 'done' ? 'Sent' : u.state === 'failed' ? 'Failed' : u.state === 'retry' ? 'Reconnecting...' : u.state === 'sending' ? Math.floor(p) + '%' : 'Waiting';
      u.li.querySelector('.meta').textContent = size(u.file.size) + '  ' + label;
    });
    $('up-bar').hidden = !state.uploads.length;
    $('up-fill').style.width = (total ? sent / total * 100 : 0) + '%';
    var s = $('up-status'), all = state.uploads.length;
    if (!all) { s.textContent = ''; return; }
    if (done + failed === all) {
      s.textContent = failed ? plural(done, 'file', 'files') + ' sent, ' + failed + ' failed. Choose them again to retry.' : 'Done. ' + plural(done, 'file', 'files') + ' sent to the computer.';
      s.className = 'status ' + (failed ? 'bad' : 'ok'); $('up-fill').className = 'fill' + (failed ? '' : ' ok');
    } else {
      var secs = (performance.now() - (state.t0 || performance.now())) / 1000;
      var rate = secs > 1 ? (sent - (state.sent0 || 0)) / secs : 0;
      s.textContent = 'Sending ' + (done + 1) + ' of ' + all + (rate ? ', ' + size(rate) + '/s' : '') + '...'; s.className = 'status'; $('up-fill').className = 'fill';
    }
  }

  function pump() {
    if (!state.busy) { state.t0 = performance.now(); state.sent0 = state.uploads.reduce(function (a, u) { return a + Math.min(u.sent, u.file.size); }, 0); }
    while (state.busy < PARALLEL) {
      var u = state.uploads.find(function (x) { return x.state === 'waiting'; });
      if (!u) break;
      state.busy++; u.state = 'sending'; keepAwake(true);
      sendOne(u).then(function () {}, function () {}).then(function () { state.busy--; paintUploads(); if (!state.busy && !state.uploads.some(function (x) { return x.state === 'waiting'; })) keepAwake(false); pump(); });
    }
    paintUploads();
  }

  function uploadPath(u) { return '/api/upload/' + u.id + q() + '&name=' + encodeURIComponent(u.file.name) + '&size=' + u.file.size; }

  /* One file. XMLHttpRequest because it reports upload progress in every browser, including Safari. */
  function sendOne(u) {
    return new Promise(function (resolve) {
      function attempt() {
        var xhr = new XMLHttpRequest();
        var from = u.sent;
        xhr.open('PUT', uploadPath(u) + '&offset=' + from);
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');
        xhr.upload.onprogress = function (e) { u.sent = from + e.loaded; paintUploads(); };
        xhr.onload = function () {
          var j = {}; try { j = JSON.parse(xhr.responseText); } catch (e) {}
          if (xhr.status === 200 && j.done) { u.sent = u.file.size; u.state = 'done'; return resolve(); }
          if (xhr.status === 401) { u.state = 'failed'; showPair(); showError('The computer stopped sharing. Connect again.'); return resolve(); }
          if (xhr.status === 403) { u.state = 'failed'; showError(j.error || 'The computer is not taking files right now.'); return resolve(); }
          if (xhr.status === 507) { u.state = 'failed'; showError('The computer is out of space.'); return resolve(); }
          retry(typeof j.received === 'number' ? j.received : null);
        };
        xhr.onerror = xhr.ontimeout = function () { retry(null); };
        xhr.send(from ? u.file.slice(from) : u.file);
      }
      /* The connection dropped or the computer was busy: ask it how much arrived and go on from there. */
      function retry(received) {
        if (++u.tries > 12) { u.state = 'failed'; return resolve(); }
        u.state = 'retry'; paintUploads();
        setTimeout(function () {
          if (received != null) { u.sent = received; u.state = 'sending'; return attempt(); }
          fetch(uploadPath(u), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
            if (j.done) { u.sent = u.file.size; u.state = 'done'; return resolve(); }
            u.sent = j.received || 0; u.state = 'sending'; attempt();
          }).catch(function () { retry(null); });
        }, Math.min(5000, 500 * u.tries));
      }
      attempt();
    });
  }

  /* The phone must not sleep in the middle of a transfer (Safari 16.4 and newer, Chrome on Android). */
  function keepAwake(on) {
    if (!('wakeLock' in navigator)) return;
    if (on && !state.wake) navigator.wakeLock.request('screen').then(function (w) { state.wake = w; w.addEventListener('release', function () { state.wake = null; }); }).catch(function () {});
    else if (!on && state.wake) { state.wake.release().catch(function () {}); state.wake = null; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && state.busy) keepAwake(true); });

  /* ------------------------------------------------------------ Home Screen */
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  $('a2hs').textContent = isIOS()
    ? 'In Safari, press the Share button (the square with an arrow), then Add to Home Screen, then Add. Next time, open File Share from the Home Screen while File Share is running on the computer.'
    : /Android/.test(navigator.userAgent)
      ? 'In Chrome, press the menu (three dots), then Add to Home screen or Install app. Next time, open it from the Home screen while File Share is running on the computer.'
      : 'Use your browser menu to add this page to your Home Screen or to install it.';

  $('disconnect').onclick = function () { showPair(); };

  if (state.token) loadOffer(); else showPair();
  window.__phone = { state: state, loadOffer: loadOffer };          /* handy for tests */
})();
