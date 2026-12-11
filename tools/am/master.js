/* Audio by Evans Large: Auto edit and one-click master, song details (metadata) and tags in exported files.
   Auto edit first asks for the song details (with a Skip button), then cleans the mix up by itself: trims the silence at
   the start and the end, turns down steady background noise, a gentle EQ, gentle compression, and sets the loudness to a
   target such as -14 LUFS with the peaks held under -1 dB. The heavy part runs in the worker (dsp-worker.js).
   Exported WAV files get a LIST INFO chunk and an ID3 chunk; MP3 files get an ID3v2.3 tag, with the cover art. */
(function () {
  'use strict';
  var AM = window.AM; if (!AM || !AM.engine || !AM.ui || !AM.ui.view || !AM.pro) return;
  var E = AM.engine, V = AM.ui.view, pro = AM.pro;
  var $ = function (id) { return document.getElementById(id); };
  var esc = V.esc;
  var M = AM.master = {};
  var cover = null; /* { bytes: Uint8Array, mime, url } for this session */

  function meta() { var m = E.project.meta || {}; return { title: m.title || '', artist: m.artist || '', album: m.album || '', genre: m.genre || '', year: m.year || '' }; }
  function hasMeta(m) { return !!(m.title || m.artist || m.album || m.genre || m.year || cover); }
  function setMeta(m) { E.project.meta = { title: m.title || '', artist: m.artist || '', album: m.album || '', genre: m.genre || '', year: m.year || '' }; E._touch('meta'); }

  /* ---------------------------------------------------------------- tags */
  function ascii(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  function concat(parts) { var n = 0; parts.forEach(function (p) { n += p.length; }); var o = new Uint8Array(n), k = 0; parts.forEach(function (p) { o.set(p, k); k += p.length; }); return o; }
  function textBytes(str) {
    if (/^[\x20-\x7e]*$/.test(str)) return concat([new Uint8Array([0]), ascii(str)]);
    var u = new Uint8Array(3 + str.length * 2); u[0] = 1; u[1] = 0xff; u[2] = 0xfe;
    for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); u[3 + i * 2] = c & 255; u[4 + i * 2] = c >> 8; }
    return u;
  }
  function frame(id, data) { var h = new Uint8Array(10); h.set(ascii(id)); new DataView(h.buffer).setUint32(4, data.length); return concat([h, data]); }
  /* ID3v2.3 tag with title, artist, album, genre, year and the front cover */
  M.id3 = function (m, cov) {
    var fr = [];
    [['TIT2', m.title], ['TPE1', m.artist], ['TALB', m.album], ['TCON', m.genre], ['TYER', m.year], ['TSSE', 'Audio by Evans Large']].forEach(function (x) { if (x[1]) fr.push(frame(x[0], textBytes(String(x[1])))); });
    if (cov && cov.bytes) fr.push(frame('APIC', concat([new Uint8Array([0]), ascii(cov.mime), new Uint8Array([0, 3, 0]), cov.bytes])));
    var body = concat(fr), n = body.length, h = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127]);
    return concat([h, body]);
  };
  function chunk(id, data) { var h = new Uint8Array(8); h.set(ascii(id)); new DataView(h.buffer).setUint32(4, data.length, true); return concat([h, data, new Uint8Array(data.length & 1)]); }
  function infoChunk(m) {
    var enc = new TextEncoder(), subs = [];
    [['INAM', m.title], ['IART', m.artist], ['IPRD', m.album], ['IGNR', m.genre], ['ICRD', m.year], ['ISFT', 'Audio by Evans Large']].forEach(function (x) { if (x[1]) subs.push(chunk(x[0], concat([enc.encode(String(x[1])), new Uint8Array([0])]))); });
    return chunk('LIST', concat([ascii('INFO')].concat(subs)));
  }
  /* WAV bytes (any standard RIFF) -> Blob with LIST INFO and id3 chunks added after the audio */
  M.tagWav = function (bytes, m, cov) {
    var extra = concat([new Uint8Array(bytes.length & 1), infoChunk(m), chunk('id3 ', M.id3(m, cov))]);
    var head = bytes.slice(0, 12); new DataView(head.buffer).setUint32(4, bytes.length + extra.length - 8, true);
    return new Blob([head, bytes.subarray(12), extra], { type: 'audio/wav' });
  };
  /* MP3 Blob -> Blob with our ID3 tag in front (an older ID3v2 tag at the start is replaced) */
  M.tagMp3 = function (blob, m, cov) {
    return blob.slice(0, 10).arrayBuffer().then(function (ab) {
      var h = new Uint8Array(ab), skip = 0;
      if (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) skip = 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127)) + (h[5] & 0x10 ? 10 : 0);
      return new Blob([M.id3(m, cov), blob.slice(skip)], { type: 'audio/mpeg' });
    });
  };
  /* every export from the studio carries the song details when there are any */
  var origWav = E.toWav.bind(E), origMp3 = E.toMp3.bind(E);
  E.toWav = function (buf, bits) { var m = meta(); return hasMeta(m) ? M.tagWav(E.encodeWav(buf, bits || 16), m, cover) : origWav(buf, bits); };
  E.toMp3 = function (buf, kbps) { return origMp3(buf, kbps).then(function (b) { var m = meta(); return hasMeta(m) ? M.tagMp3(b, m, cover) : b; }); };

  /* ---------------------------------------------------------------- dialogs */
  var css = document.createElement('style');
  css.textContent = '#dlg-auto2{width:min(600px,94vw)}#dlg-auto2 .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px}#dlg-auto2 .cov{display:flex;gap:12px;align-items:center}' +
    '#dlg-auto2 .cov img{width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--line2);background:#0a0a0c}#dlg-auto2 .cov .ph{width:72px;height:72px;border-radius:8px;border:1px dashed var(--line2);display:grid;place-items:center;color:var(--faint);font-size:.7rem}' +
    '#dlg-auto2 .bar{height:8px;border-radius:4px;background:#2a2a30;overflow:hidden;margin:10px 0 6px}#dlg-auto2 .bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .2s}' +
    '#dlg-auto2 .steps{margin:8px 0 0;padding-left:18px;color:var(--soft)}#dlg-auto2 .nums{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}#dlg-auto2 .nums div{background:var(--p2);border:1px solid var(--line);border-radius:8px;padding:8px;text-align:center}#dlg-auto2 .nums b{display:block;font-size:1.05rem}#dlg-auto2 .nums small{color:var(--faint)}' +
    '#dlg-auto2 .frow{display:flex;gap:7px;align-items:center;margin:6px 0}#dlg-auto2 [data-step]{display:none}#dlg-auto2[data-at="meta"] [data-step="meta"],#dlg-auto2[data-at="opts"] [data-step="opts"],#dlg-auto2[data-at="run"] [data-step="run"],#dlg-auto2[data-at="done"] [data-step="done"]{display:block}';
  document.head.appendChild(css);
  var d = document.createElement('dialog'); d.id = 'dlg-auto2';
  d.innerHTML = '<div class="dlg">' +
    '<div class="dt"><span id="am-title">Auto edit and master</span><span class="sp"></span><button class="ib flat" type="button" data-close aria-label="Close">' + V.ic('x') + '</button></div>' +
    '<div class="dbody">' +
    '<div data-step="meta"><p class="help">Song details are written into the exported file, so players and phones show them. All of them are optional.</p>' +
    '<div class="g2"><div class="f"><label for="md-title">Title</label><input type="text" id="md-title" maxlength="120"></div><div class="f"><label for="md-artist">Artist</label><input type="text" id="md-artist" maxlength="120"></div>' +
    '<div class="f"><label for="md-album">Album</label><input type="text" id="md-album" maxlength="120"></div><div class="f"><label for="md-genre">Genre</label><input type="text" id="md-genre" maxlength="60" list="md-genres"></div>' +
    '<div class="f"><label for="md-year">Year</label><input type="text" id="md-year" maxlength="4" inputmode="numeric" pattern="[0-9]{4}"></div>' +
    '<div class="f"><label for="md-cover">Cover art (JPG or PNG)</label><div class="cov"><span class="ph" id="md-ph">No cover</span><img id="md-img" alt="Cover art" hidden><div><input type="file" id="md-cover" accept="image/jpeg,image/png"><button class="b sm" type="button" id="md-nocov" hidden>Remove cover</button></div></div></div></div>' +
    '<datalist id="md-genres"><option>Afrobeats</option><option>Hip hop</option><option>Pop</option><option>R&amp;B</option><option>Gospel</option><option>Rock</option><option>Electronic</option><option>Jazz</option><option>Podcast</option><option>Spoken word</option></datalist></div>' +
    '<div data-step="opts"><div class="f"><label for="ao-kind">What is it?</label><select id="ao-kind"><option value="song">A song or music</option><option value="voice">Voice: podcast, voice-over, talk</option></select></div>' +
    '<div class="f"><label for="ao-target">Loudness target</label><select id="ao-target"><option value="-14">-14 LUFS: streaming (Spotify, YouTube, Apple Music)</option><option value="-16">-16 LUFS: podcasts</option><option value="-11">-11 LUFS: loud, club and radio style</option><option value="-23">-23 LUFS: TV and broadcast</option></select></div>' +
    '<label class="frow"><input type="checkbox" id="ao-trim" checked> Trim silence at the start and the end</label>' +
    '<label class="frow" id="ao-pause-row"><input type="checkbox" id="ao-pause"> Shorten long pauses in speech (changes the project, Undo brings it back)</label>' +
    '<label class="frow"><input type="checkbox" id="ao-noise" checked> Reduce steady background noise (hiss, hum, room)</label>' +
    '<label class="frow"><input type="checkbox" id="ao-eq" checked> Gentle EQ (remove rumble and mud, add a little air)</label>' +
    '<label class="frow"><input type="checkbox" id="ao-comp" checked> Gentle compression (evens out the level)</label>' +
    '<div class="f"><label for="ao-fmt">Save as</label><select id="ao-fmt"><option value="wav24">WAV 24 bit (best quality)</option><option value="wav16">WAV 16 bit (CD)</option><option value="mp3320">MP3 320 kbps</option><option value="mp3192">MP3 192 kbps</option></select></div></div>' +
    '<div data-step="run"><p id="ar-label">Starting...</p><div class="bar"><i id="ar-bar"></i></div><p class="help">Everything happens on this computer. The studio stays usable while it works.</p></div>' +
    '<div data-step="done"><p id="ad-head"></p><div class="nums"><div><b id="ad-in">--</b><small>LUFS before</small></div><div><b id="ad-out">--</b><small>LUFS after</small></div><div><b id="ad-pk">--</b><small>Peak dB</small></div><div><b id="ad-cut">--</b><small>Seconds trimmed</small></div></div><ol class="steps" id="ad-steps"></ol>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="b" type="button" id="ad-play">Play the master</button><button class="b" type="button" id="ad-save">Save the file again</button><button class="b" type="button" id="ad-track">Put the master in the project as a new track</button></div></div>' +
    '</div>' +
    '<div class="dfoot"><button class="b" type="button" id="am-back" hidden>Back</button><span class="sp"></span><button class="b" type="button" id="am-skip">Skip</button><button class="b pri" type="button" id="am-next">Continue</button></div></div>';
  document.body.appendChild(d);
  var mode = 'auto', result = null, player = null, runId = 0;
  function at(step) {
    d.setAttribute('data-at', step);
    var meta1 = step === 'meta';
    $('am-skip').hidden = !meta1 || mode === 'edit';
    $('am-back').hidden = step !== 'opts';
    $('am-next').hidden = step === 'run';
    $('am-next').textContent = meta1 ? (mode === 'edit' ? 'Save' : 'Continue') : step === 'opts' ? 'Start' : 'Close';
    $('am-title').textContent = meta1 ? 'Song details' : step === 'opts' ? 'Auto edit and master' : step === 'run' ? 'Working' : 'Master ready';
  }
  function fillMeta() {
    var m = meta(); $('md-title').value = m.title || E.project.name && E.project.name !== 'Untitled' ? m.title || E.project.name : ''; $('md-artist').value = m.artist; $('md-album').value = m.album; $('md-genre').value = m.genre; $('md-year').value = m.year || '';
    showCover();
  }
  function readMeta() { return { title: $('md-title').value.trim(), artist: $('md-artist').value.trim(), album: $('md-album').value.trim(), genre: $('md-genre').value.trim(), year: $('md-year').value.replace(/[^0-9]/g, '').slice(0, 4) }; }
  function showCover() { $('md-img').hidden = !cover; $('md-ph').hidden = !!cover; $('md-nocov').hidden = !cover; if (cover) $('md-img').src = cover.url; }
  $('md-cover').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    if (!/^image\/(jpeg|png)$/.test(f.type)) { V.toast('Use a JPG or PNG picture for the cover', true); this.value = ''; return; }
    if (f.size > 8 * 1048576) { V.toast('The picture is too big. Use one under 8 MB.', true); this.value = ''; return; }
    f.arrayBuffer().then(function (ab) { if (cover) URL.revokeObjectURL(cover.url); cover = { bytes: new Uint8Array(ab), mime: f.type, url: URL.createObjectURL(f) }; showCover(); });
  });
  $('md-nocov').onclick = function () { if (cover) URL.revokeObjectURL(cover.url); cover = null; $('md-cover').value = ''; showCover(); };
  $('ao-kind').onchange = function () { var v = this.value === 'voice'; $('ao-target').value = v ? '-16' : '-14'; $('ao-pause').checked = v; $('ao-pause-row').style.opacity = v ? 1 : 0.6; };
  function stopPlay() { if (player) { try { player.stop(); } catch (e) { /* stopped */ } player = null; $('ad-play').textContent = 'Play the master'; } }
  d.addEventListener('close', function () { stopPlay(); runId++; });

  M.editMeta = function () { mode = 'edit'; fillMeta(); at('meta'); V.openDlg(d); };
  M.open = function () {
    if (!(E.duration() > 0)) { V.toast('Add or record some audio first, then press Auto edit.'); return; }
    mode = 'auto'; result = null; fillMeta(); at('meta'); V.openDlg(d);
  };
  $('am-skip').onclick = function () { at('opts'); };
  $('am-back').onclick = function () { at('meta'); };
  $('am-next').onclick = function () {
    var step = d.getAttribute('data-at');
    if (step === 'meta') { setMeta(readMeta()); if (mode === 'edit') { V.closeDlg(d); V.say('Song details saved. They are written into every file you export.'); return; } at('opts'); return; }
    if (step === 'opts') { run(); return; }
    V.closeDlg(d);
  };

  function progress(p, label) { $('ar-bar').style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; if (label) $('ar-label').textContent = label + '...'; }
  function fileName(fmt) { var m = meta(), base = (m.artist && m.title ? m.artist + ' - ' + m.title : m.title || V.fileBase() + ' master').replace(/[\\/:*?"<>|]+/g, '').trim() || 'Master'; return base + (/^mp3/.test(fmt) ? '.mp3' : '.wav'); }
  function encode(buf, fmt) {
    if (/^mp3/.test(fmt)) return E.toMp3(buf, fmt === 'mp3192' ? 192 : 320);
    var chs = pro.channelsOf(buf);
    return pro.run('wav', chs, buf.sampleRate, { bits: fmt === 'wav16' ? 16 : 24 }).then(function (r) { var m = meta(); return hasMeta(m) ? M.tagWav(r.bytes, m, cover) : new Blob([r.bytes], { type: 'audio/wav' }); });
  }
  function run() {
    var o = { kind: $('ao-kind').value, target: +$('ao-target').value, trim: $('ao-trim').checked, pause: $('ao-pause').checked, noise: $('ao-noise').checked, eq: $('ao-eq').checked, comp: $('ao-comp').checked, fmt: $('ao-fmt').value };
    var my = ++runId; at('run'); progress(0, 'Getting ready'); E.ensure();
    var t0 = performance.now();
    Promise.resolve().then(function () {
      if (o.pause && typeof AM.autoEdit === 'function') { progress(0.02, 'Shortening long pauses'); AM.autoEdit({ silence: true, level: true, clean: false, pause: 0.6 }); }
      progress(0.04, 'Mixing your tracks');
      return E.render({ start: 0, end: E.duration() });
    }).then(function (buf) {
      if (my !== runId) throw new Error('cancelled');
      return pro.run('master', pro.channelsOf(buf), buf.sampleRate, { target: o.target, ceiling: -1, trim: o.trim, noise: o.noise, eq: o.eq, comp: o.comp }, function (p, l) { if (my === runId) progress(0.08 + p * 0.82, l); })
        .then(function (r) { return { buf: pro.makeBuffer(r.chs, buf.sampleRate), report: r.report }; });
    }).then(function (r) {
      if (my !== runId) throw new Error('cancelled');
      progress(0.93, /^mp3/.test(o.fmt) ? 'Making the MP3 file' : 'Making the WAV file');
      return encode(r.buf, o.fmt).then(function (blob) { r.blob = blob; return r; });
    }).then(function (r) {
      if (my !== runId) return;
      result = { buf: r.buf, blob: r.blob, name: fileName(o.fmt), report: r.report, fmt: o.fmt };
      E.download(r.blob, result.name);
      var rp = r.report, f1 = function (v) { return isFinite(v) ? (+v).toFixed(1) : '-inf'; };
      $('ad-in').textContent = f1(rp.inLufs); $('ad-out').textContent = f1(rp.outLufs); $('ad-pk').textContent = f1(rp.outPeak); $('ad-cut').textContent = (rp.trimmed || 0).toFixed(1);
      $('ad-head').textContent = 'Done in ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s. "' + result.name + '" (' + (r.blob.size / 1048576).toFixed(1) + ' MB) is saved' + (hasMeta(meta()) ? ' with your song details.' : '.');
      $('ad-steps').innerHTML = rp.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
      M.last = result;
      at('done'); V.say('Auto edit finished: ' + f1(rp.outLufs) + ' LUFS.');
    }).catch(function (e) {
      if (my !== runId) return;
      console.error(e); at('done'); $('ad-head').textContent = 'The auto edit did not finish: ' + (e && e.message || e); $('ad-steps').innerHTML = '';
    });
  }
  $('ad-play').onclick = function () {
    if (player) { stopPlay(); return; }
    if (!result) return;
    var ctx = E.ensure(), s = ctx.createBufferSource(); s.buffer = result.buf; s.connect(ctx.destination); s.onended = function () { if (player === s) stopPlay(); }; s.start(); player = s; this.textContent = 'Stop';
  };
  $('ad-save').onclick = function () { if (result) E.download(result.blob, result.name); };
  $('ad-track').onclick = function () {
    if (!result) return;
    var buf = result.buf;
    E.batch('Add master track', function () {
      E.project.tracks.forEach(function (t) { t.mute = true; });
      var id = E.addSource(buf, 'Master'), t = E.addTrack({ type: 'audio', name: 'Master (auto edit)' });
      E.addClip(t.id, { kind: 'audio', srcId: id, name: result.name, start: 0, offset: 0, length: buf.duration });
      E._batchDirty = true;
    });
    V.closeDlg(d); V.say('The master is on a new track. The other tracks are muted so you hear only the master.');
  };

  /* the Auto edit button in the top bar */
  (function button() {
    var head = document.querySelector('header.top'); if (!head) return;
    var old = $('au-open'); if (old) old.remove();
    var b = document.createElement('button'); b.type = 'button'; b.id = 'au-open'; b.className = 'b sm pri'; b.textContent = 'Auto edit';
    b.title = 'Clean up and master the whole mix in one go, with song details, then save the file';
    b.style.marginLeft = '6px'; head.insertBefore(b, head.querySelector('.sp'));
    b.onclick = M.open;
  })();
})();
