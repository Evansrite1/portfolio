'use strict';
/* Screen Recorder by Evans Large, the main window.
   Pick a screen or a window (any app, also games and apps outside the browser), then record.
   Video comes from Electron's desktopCapturer; computer sound (Windows) and the microphone are mixed through
   volume controls, so each can be muted while recording, and their levels are shown in the small bar.
   The video is written to the disk second by second while recording, as MP4 where this computer can, else WebM.
   After stopping, the file can be trimmed or turned into an MP4 copy (mediabunny, in pieces, not in memory). */
(function () {
  const $ = (id) => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  const E2E = Q.get('e2e') === '1';
  const isMac = /Mac/.test(navigator.platform), isWin = /Win/.test(navigator.platform);
  let kind = 'screen', sources = [], chosen = null;
  const dbg = [], pending = [];
  let dbgTrack = null;
  let recorder = null, streams = [], ctx = null, gains = {}, levelTimer = null, drawTimer = null, timer = null;
  let startedAt = 0, pausedAt = 0, pausedTotal = 0, saved = null, savedExt = 'mp4', busy = false, micMuted = false, sysMuted = false;

  $('key').textContent = (isMac ? 'Cmd' : 'Ctrl') + '+Shift+R';
  if (!isWin) { $('sys').disabled = true; $('sys-note').textContent = 'Recording the computer sound is available on Windows only. The microphone works everywhere.'; }

  function notice(t) { const n = $('notice'); n.textContent = t; n.classList.toggle('hide', !t); }

  async function loadSources() {
    const p = await window.sr.perm();
    if (p.screen === 'denied') notice('Allow Screen Recording for this app in System Settings, Privacy and Security, then open the app again.');
    sources = await window.sr.sources();
    if (chosen && !sources.some((s) => s.id === chosen.id)) chosen = null;
    draw(); updateRec();
  }

  function draw() {
    const g = $('grid'); g.textContent = '';
    const list = sources.filter((s) => s.kind === kind);
    $('empty').hidden = list.length > 0;
    list.forEach((s) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'src' + (chosen && chosen.id === s.id ? ' on' : ''); b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', chosen && chosen.id === s.id ? 'true' : 'false');
      const im = document.createElement('img'); im.alt = ''; if (s.thumb) im.src = s.thumb;
      const sp = document.createElement('span'); sp.textContent = s.name;
      b.append(im, sp); b.onclick = () => { chosen = s; draw(); updateRec(); };
      g.appendChild(b);
    });
    $('cam-note').textContent = kind === 'window'
      ? 'In a window recording the camera is placed in the bottom right corner of the video.'
      : 'The bubble floats on your screen and is part of the video. Drag it anywhere. Point at it for the bigger and smaller buttons, or use the mouse wheel.';
  }

  function updateRec() {
    const b = $('rec');
    if (recorder) { b.textContent = 'Stop recording'; b.disabled = false; return; }
    b.disabled = !chosen || busy;
    b.textContent = chosen ? 'Record ' + (chosen.kind === 'screen' ? 'this screen' : 'this window') : 'Choose what to record';
  }

  document.querySelectorAll('.tabs button').forEach((t) => t.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === t));
    kind = t.dataset.k; if (chosen && chosen.kind !== kind) chosen = null; draw(); updateRec();
  }));
  $('refresh').onclick = loadSources;
  $('folder').onclick = () => window.sr.folder();
  $('open-file').onclick = () => saved && window.sr.open(saved);
  $('show-file').onclick = () => saved && window.sr.show(saved);

  /* ---------------------------------------------------------------- devices and the microphone meter */
  async function loadDevices(kindName, sel, label) {
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === kindName);
      const s = $(sel); const keep = s.value; s.textContent = '';
      devs.forEach((d, i) => { const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || (label + ' ' + (i + 1)); s.appendChild(o); });
      if (keep) s.value = keep;
      if (kindName === 'videoinput' && !keep) { const front = devs.find((d) => /front|user|facetime|integrated|webcam/i.test(d.label)); if (front) s.value = front.deviceId; }
    } catch (e) { /* ignore */ }
  }
  let testMic = null, testCtx = null, testTimer = null;
  function stopMicTest() { clearInterval(testTimer); if (testMic) testMic.getTracks().forEach((t) => t.stop()); if (testCtx) testCtx.close(); testMic = testCtx = null; $('mic-meter-i').style.width = '0'; }
  async function startMicTest() {
    stopMicTest();
    if (!$('mic').checked || recorder) return;
    try {
      testMic = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: $('mic-dev').value ? { exact: $('mic-dev').value } : undefined } });
      testCtx = new AudioContext(); const an = testCtx.createAnalyser(); an.fftSize = 512;
      testCtx.createMediaStreamSource(testMic).connect(an);
      const buf = new Float32Array(an.fftSize);
      testTimer = setInterval(() => { $('mic-meter-i').style.width = Math.round(level(an, buf) * 100) + '%'; }, 80);
    } catch (e) { /* no meter */ }
  }
  $('mic').onchange = async () => {
    const on = $('mic').checked;
    ['mic-dev', 'mic-l', 'mic-meter'].forEach((i) => $(i).classList.toggle('hide', !on));
    if (on) { await window.sr.askMic(); await loadDevices('audioinput', 'mic-dev', 'Microphone'); startMicTest(); } else stopMicTest();
  };
  $('mic-dev').onchange = startMicTest;
  $('cam').onchange = async () => {
    const on = $('cam').checked;
    $('cam-opts').classList.toggle('hide', !on);
    if (on) { await window.sr.askCam(); try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach((t) => t.stop()); } catch (e) { notice('The camera could not be opened. Check that no other app is using it.'); } await loadDevices('videoinput', 'cam-dev', 'Camera'); }
  };

  function level(an, buf) {
    an.getFloatTimeDomainData(buf);
    let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    return Math.max(0, Math.min(1, (20 * Math.log10(rms + 1e-9) + 60) / 60));     /* -60 dB .. 0 dB */
  }

  function pickMime(fmt) {
    const list = fmt === 'mp4'
      ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4']
      : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (const m of list) if (MediaRecorder.isTypeSupported(m)) return { mime: m, ext: fmt };
    const f = ['video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    return { mime: f, ext: 'webm' };
  }

  /* ---------------------------------------------------------------- building what is recorded */
  async function buildStream(o) {
    const q = Number(o.q), maxW = q === 720 ? 1280 : q === 1080 ? 1920 : 7680, maxH = q === 720 ? 720 : q === 1080 ? 1080 : 4320;
    const video = { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: chosen.id, maxWidth: maxW, maxHeight: maxH, maxFrameRate: Number(o.fps), minFrameRate: Math.min(15, Number(o.fps)) } };
    let screenStream;
    if (E2E && Q.get('fake') === '1') screenStream = fakeScreen(Number(o.fps));       /* build checks on a computer whose screen is off */
    else if (o.sys && isWin) {
      try { screenStream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'desktop' } }, video }); }
      catch (e) { screenStream = await navigator.mediaDevices.getUserMedia({ audio: false, video }); notice('Computer sound could not be recorded here, so the video has no computer sound.'); }
    } else screenStream = await navigator.mediaDevices.getUserMedia({ audio: false, video });
    streams.push(screenStream);
    let vtrack = screenStream.getVideoTracks()[0];

    /* A window recording cannot see the floating bubble, so the camera is drawn into the corner of the video instead. */
    if (o.cam && o.kind === 'window') {
      try {
        const cs = await navigator.mediaDevices.getUserMedia({ video: { deviceId: o.camDev ? { exact: o.camDev } : undefined, width: { ideal: 640 }, height: { ideal: 480 } } });
        streams.push(cs);
        vtrack = await composite(vtrack, cs.getVideoTracks()[0], Number(o.fps), o.camShape);
      } catch (e) { notice('The camera could not be opened, so the video has no camera.'); }
    }

    const tracks = [vtrack];
    let micTrack = null;
    if (o.mic) {
      try {
        const ms = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: o.micDev ? { exact: o.micDev } : undefined, echoCancellation: true, noiseSuppression: true }, video: false });
        streams.push(ms); micTrack = ms.getAudioTracks()[0];
      } catch (e) { notice('The microphone could not be opened, so it is not recorded.'); }
    }
    /* Every sound goes through its own volume control (for mute) and a meter, then into one track. */
    const sysTrack = screenStream.getAudioTracks()[0] || null;
    if (sysTrack || micTrack) {
      ctx = new AudioContext(); const dest = ctx.createMediaStreamDestination();
      const meters = {};
      for (const [name, tr] of [['sys', sysTrack], ['mic', micTrack]]) {
        if (!tr) continue;
        const src = ctx.createMediaStreamSource(new MediaStream([tr]));
        const g = ctx.createGain(); g.gain.value = 1; const an = ctx.createAnalyser(); an.fftSize = 512;
        src.connect(g); g.connect(dest); g.connect(an);
        gains[name] = g; meters[name] = an;
      }
      const buf = new Float32Array(512);
      levelTimer = setInterval(() => { const l = {}; for (const k in meters) l[k] = level(meters[k], buf); window.sr.levels(l); }, 100);
      tracks.push(dest.stream.getAudioTracks()[0]);
    }
    return new MediaStream(tracks);
  }

  /* Build checks only: a moving picture and a tone made in code, not taken from the screen. */
  function fakeScreen(fps) {
    const gen = new MediaStreamTrackGenerator({ kind: 'video' }), w = gen.writable.getWriter();
    const c = new OffscreenCanvas(1280, 720), g = c.getContext('2d'); let n = 0;
    drawTimer = setInterval(() => {
      g.fillStyle = 'hsl(' + (n * 3 % 360) + ',70%,45%)'; g.fillRect(0, 0, 1280, 720); g.fillStyle = '#fff'; g.font = '80px sans-serif'; g.fillText('frame ' + n, 60, 380);
      const f = new VideoFrame(c, { timestamp: Math.round(n * 1e6 / fps) }); n++; w.write(f).finally(() => f.close());
    }, 1000 / fps);
    const ac = new AudioContext(), osc = ac.createOscillator(), d = ac.createMediaStreamDestination(); osc.connect(d); osc.start();
    return new MediaStream([gen, d.stream.getAudioTracks()[0]]);
  }

  function videoOf(track) { const v = document.createElement('video'); v.muted = true; v.srcObject = new MediaStream([track]); return v.play().then(() => v, () => v); }
  async function composite(screenTrack, camTrack, fps, shape) {
    const sv = await videoOf(screenTrack), cv = await videoOf(camTrack);
    const w = (sv.videoWidth || 1280) & ~1, h = (sv.videoHeight || 720) & ~1;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const d = Math.round(Math.min(w, h) * 0.26), m = Math.round(Math.min(w, h) * 0.03), x = w - d - m, y = h - d - m;
    const paint = () => {
      g.drawImage(sv, 0, 0, w, h);
      if (!cv.videoWidth) return;
      const s = Math.min(cv.videoWidth, cv.videoHeight);
      g.save(); g.beginPath();
      if (shape === 'rounded' && g.roundRect) g.roundRect(x, y, d, d, d * 0.14); else g.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
      g.clip(); g.translate(x + d, y); g.scale(-1, 1);
      g.drawImage(cv, (cv.videoWidth - s) / 2, (cv.videoHeight - s) / 2, s, s, 0, 0, d, d);
      g.restore();
      g.lineWidth = Math.max(3, d * 0.035); g.strokeStyle = '#fff'; g.beginPath();
      if (shape === 'rounded' && g.roundRect) g.roundRect(x, y, d, d, d * 0.14); else g.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
      g.stroke();
    };
    paint(); drawTimer = setInterval(paint, Math.round(1000 / fps));         /* timers keep running while this window is minimised */
    return c.captureStream(fps).getVideoTracks()[0];
  }

  function fmtTime(ms) { const s = Math.floor(ms / 1000), p = (n) => String(n).padStart(2, '0'); return (s >= 3600 ? p(Math.floor(s / 3600)) + ':' : '') + p(Math.floor((s % 3600) / 60)) + ':' + p(s % 60); }
  function elapsed() { return Date.now() - startedAt - pausedTotal - (pausedAt ? Date.now() - pausedAt : 0); }

  async function start() {
    if (busy || recorder || !chosen) return;
    busy = true; notice(''); $('saved-card').hidden = true; stopMicTest(); updateRec();
    const o = { q: $('q').value, fps: $('fps').value, fmt: $('fmt').value, sys: $('sys').checked, mic: $('mic').checked, micDev: $('mic-dev').value,
      cam: $('cam').checked || Q.get('cam') === '1', camDev: $('cam-dev').value, camShape: $('cam-shape').value, kind: chosen.kind, hl: $('hl').checked };
    try {
      if ($('cd').checked && !E2E) {
        for (let n = 3; n > 0; n--) { $('rec').textContent = 'Starting in ' + n + '...'; $('rec').disabled = true; await new Promise((r) => setTimeout(r, 1000)); }
      }
      const stream = await buildStream(o);
      const pm = pickMime(o.fmt);
      if (o.fmt === 'mp4' && pm.ext !== 'mp4') notice('MP4 recording is not available on this computer, so the video is saved as WebM. You can make an MP4 copy after stopping.');
      savedExt = pm.ext;
      await window.sr.start({ ext: pm.ext, kind: o.kind, display: chosen.display, camera: o.cam, camDev: o.camDev, camShape: o.camShape, highlight: o.hl, mic: o.mic, sys: o.sys && isWin });
      const bpp = Number(o.q) === 720 ? 4e6 : Number(o.q) === 1080 ? 8e6 : 14e6;
      recorder = new MediaRecorder(stream, { mimeType: pm.mime, videoBitsPerSecond: Number(o.fps) >= 60 ? bpp * 1.5 : bpp, audioBitsPerSecond: 160000 });
      recorder.ondataavailable = (e) => { dbg.push(e.data ? e.data.size : -1); if (e.data && e.data.size) pending.push(e.data.arrayBuffer().then((b) => window.sr.chunk(b))); };
      recorder.onstop = finish;
      /* the window was closed or the screen went away: save what there is */
      streams[0].getVideoTracks()[0].addEventListener('ended', () => { if (recorder && recorder.state !== 'inactive') recorder.stop(); });
      recorder.start(1000);
      if (E2E) { const fv = document.createElement('video'); fv.muted = true; fv.srcObject = new MediaStream([stream.getVideoTracks()[0]]); fv.play().catch(() => {}); let frames = 0; const cnt = () => { frames++; window.__frames = frames; fv.requestVideoFrameCallback(cnt); }; fv.requestVideoFrameCallback(cnt); }
      if (E2E) { const t = stream.getVideoTracks()[0]; dbgTrack = { mime: pm.mime, state: t.readyState, muted: t.muted, settings: t.getSettings(), tracks: stream.getTracks().map((x) => x.kind) }; }
      micMuted = sysMuted = false;
      startedAt = Date.now(); pausedTotal = 0; pausedAt = 0;
      timer = setInterval(() => window.sr.tick({ text: fmtTime(elapsed()), paused: !!pausedAt }), 500);
      window.sr.tick({ text: '00:00', paused: false });
    } catch (e) {
      cleanup();
      notice('Could not start: ' + (e && e.message ? e.message : e) + (isMac ? ' Check that Screen Recording is allowed for this app in System Settings.' : ''));
    }
    busy = false; updateRec();
  }

  function cleanup() {
    clearInterval(timer); clearInterval(levelTimer); clearInterval(drawTimer); timer = levelTimer = drawTimer = null;
    streams.forEach((s) => s.getTracks().forEach((t) => t.stop())); streams = [];
    if (ctx) { ctx.close(); ctx = null; }
    gains = {};
    recorder = null;
  }

  async function finish() {
    const secs = Math.round(elapsed() / 1000);
    cleanup();
    await Promise.all(pending.splice(0));   // every piece must be handed over before the file is closed
    const r = await window.sr.stop();
    saved = r.path;
    showSaved(r, secs);
    updateRec();
    if (E2E) e2eAfter(r, secs);
  }

  function stop() { if (recorder && recorder.state !== 'inactive') recorder.stop(); }
  function pause() {
    if (!recorder) return;
    if (recorder.state === 'recording') { recorder.pause(); pausedAt = Date.now(); }
    else if (recorder.state === 'paused') { recorder.resume(); pausedTotal += Date.now() - pausedAt; pausedAt = 0; }
    window.sr.tick({ text: fmtTime(elapsed()), paused: !!pausedAt });
  }
  function mute(which) {
    const g = gains[which]; if (!g) return;
    if (which === 'mic') micMuted = !micMuted; else sysMuted = !sysMuted;
    g.gain.setTargetAtTime(which === 'mic' ? (micMuted ? 0 : 1) : (sysMuted ? 0 : 1), ctx.currentTime, 0.02);
    window.sr.state({ micMuted, sysMuted });
  }

  $('rec').onclick = () => (recorder ? stop() : start());
  window.sr.onCmd((c) => {
    if (c === 'stop') stop(); else if (c === 'pause') pause(); else if (c === 'toggle') (recorder ? stop() : start());
    else if (c === 'mute-mic') mute('mic'); else if (c === 'mute-sys') mute('sys');
  });

  /* ---------------------------------------------------------------- after recording: review, trim, MP4 */
  let duration = 0;
  function fmtPrecise(s) { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
  function fileUrl(p) { return 'file:///' + p.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^\/+/, '').replace(/^([A-Za-z])%3A/, '$1:'); }
  function showSaved(r, secs) {
    $('saved-path').textContent = r.path + '  (' + (r.bytes / 1048576).toFixed(1) + ' MB, ' + fmtTime(secs * 1000) + ')';
    $('saved-card').hidden = false;
    $('to-mp4').hidden = !/\.webm$/i.test(r.path);
    $('t-start').value = 0; $('t-end').value = 1000; $('save-trim').disabled = true;
    duration = secs;
    const v = $('review'); v.src = fileUrl(r.path);
    v.onloadedmetadata = () => {
      if (v.duration === Infinity) { v.currentTime = 1e9; v.ontimeupdate = () => { v.ontimeupdate = null; duration = v.duration || secs; v.currentTime = 0; trimLabels(); }; }
      else { duration = v.duration || secs; trimLabels(); }
    };
    trimLabels();
  }
  function trimRange() { const a = +$('t-start').value / 1000 * duration, b = +$('t-end').value / 1000 * duration; return { start: Math.min(a, b), end: Math.max(a, b) }; }
  function trimLabels() {
    const t = trimRange();
    $('t-start-l').textContent = fmtPrecise(t.start); $('t-end-l').textContent = fmtPrecise(t.end);
    $('save-trim').disabled = !(t.start > 0.05 || t.end < duration - 0.05) || t.end - t.start < 0.5;
  }
  ['t-start', 't-end'].forEach((id) => $(id).addEventListener('input', () => { trimLabels(); const v = $('review'); v.currentTime = id === 't-start' ? trimRange().start : Math.max(0, trimRange().end - 0.1); }));

  let conv = null;
  /* Writes a new file next to the recording: trimmed (same format where possible) or an MP4 copy. */
  async function rewrite({ trim, toMp4 }) {
    const mb = await import('./vendor/mediabunny.min.mjs');
    const src = saved, size = await window.sr.fileSize(src);
    const input = new mb.Input({ source: new mb.StreamSource({ getSize: () => size, read: (s, e) => window.sr.fileRead(src, s, e).then((b) => new Uint8Array(b.buffer || b, b.byteOffset || 0, b.byteLength)) }), formats: mb.ALL_FORMATS });
    const mp4 = toMp4 || /\.mp4$/i.test(src);
    const base = src.split(/[\\/]/).pop().replace(/\.(mp4|webm)$/i, '');
    const out = await window.sr.outOpen(base + (trim ? ' (trimmed)' : '') + (mp4 ? '.mp4' : '.webm'));
    let ok = false, res = null;
    try {
      const writable = new WritableStream({ write: (chunk) => window.sr.outWrite(out.id, chunk.data, chunk.position) });
      const output = new mb.Output({ format: mp4 ? new mb.Mp4OutputFormat({ fastStart: false }) : new mb.WebMOutputFormat(), target: new mb.StreamTarget(writable, { chunked: true, chunkSize: 8 * 1024 * 1024 }) });
      const options = { input, output, showWarnings: false };
      if (trim) options.trim = trim;
      if (toMp4) {
        const vt = await input.getPrimaryVideoTrack();
        const w = vt ? vt.displayWidth : 1280, h = vt ? vt.displayHeight : 720;
        options.video = { codec: 'avc', bitrate: mb.QUALITY_HIGH };
        if (w % 2 || h % 2) { options.video.width = w - (w % 2); options.video.height = h - (h % 2); options.video.fit = 'fill'; }
        if (await mb.canEncodeAudio('aac')) options.audio = { codec: 'aac', bitrate: 160000 };
      }
      conv = await mb.Conversion.init(options);
      if (!conv.isValid) throw new Error('This recording cannot be changed here.');
      conv.onProgress = (p) => { $('work-b').style.width = (p * 100) + '%'; $('work-l').textContent = (toMp4 ? 'Making the MP4... ' : 'Trimming... ') + Math.floor(p * 100) + '%'; };
      await conv.execute();
      ok = true;
    } finally {
      conv = null;
      if (input.dispose) input.dispose();
      res = await window.sr.outClose(out.id, ok);
    }
    return res;
  }
  async function runWork(job) {
    $('work').hidden = false; $('save-trim').disabled = true; $('to-mp4').disabled = true; $('work-b').style.width = '0';
    try {
      const r = await rewrite(job);
      if (!r) return null;
      if (job.trim && !$('keep-full').checked) await window.sr.trash(saved);
      saved = r.path; savedExt = /\.mp4$/i.test(r.path) ? 'mp4' : 'webm';
      showSaved(r, job.trim ? job.trim.end - job.trim.start : duration);
      notice('');
      return r;
    } catch (e) {
      const stopped = e && /cancel/i.test(e.name || e.message || '');
      notice(stopped ? 'Stopped. The recording was not changed.' : 'That did not work: ' + (e && e.message ? e.message : e) + ' The recording was not changed.');
      return null;
    } finally { $('work').hidden = true; $('to-mp4').disabled = false; trimLabels(); }
  }
  $('save-trim').onclick = () => runWork({ trim: trimRange() });
  $('to-mp4').onclick = () => runWork({ toMp4: true });
  $('work-stop').onclick = () => { if (conv) conv.cancel(); };

  /* ---------------------------------------------------------------- build checks (REC_E2E) */
  async function e2eAfter(r, secs) {
    const res = { ok: false, path: r.path, secs, chunks: dbg, ext: savedExt, track: dbgTrack, frames: window.__frames || 0 };
    res.size = await window.sr.e2eSize(r.path);
    res.ok = res.size > 1000;
    try {
      const mb = await import('./vendor/mediabunny.min.mjs');
      res.mediabunny = true;
      const dur = async (p) => { const size = await window.sr.fileSize(p); const inp = new mb.Input({ source: new mb.StreamSource({ getSize: () => size, read: (s, e) => window.sr.fileRead(p, s, e).then((b) => new Uint8Array(b.buffer || b, b.byteOffset || 0, b.byteLength)) }), formats: mb.ALL_FORMATS }); const d = await inp.computeDuration(); const vt = await inp.getPrimaryVideoTrack(); const at = await inp.getPrimaryAudioTrack(); return { d, w: vt && vt.displayWidth, h: vt && vt.displayHeight, vcodec: vt && vt.codec, acodec: at && at.codec }; };
      res.info = await dur(r.path);
      if (Q.get('trim') === '1') {
        $('keep-full').checked = true;
        const t = await rewrite({ trim: { start: 0.5, end: Math.min(2.5, res.info.d - 0.2) } });
        res.trim = t && Object.assign({ path: t.path, size: t.bytes }, await dur(t.path));
        if (savedExt === 'webm' || Q.get('fmt') === 'webm') { const m = await rewrite({ toMp4: true }); res.mp4 = m && Object.assign({ path: m.path, size: m.bytes }, await dur(m.path)); }
      }
    } catch (e) { res.error = String(e && e.message || e); }
    window.sr.e2eResult(res);
  }

  loadSources().then(async () => {
    if (E2E) {
      /* something moving on the screen, so the screen capture always has new frames to deliver */
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;right:10px;bottom:10px;width:160px;height:90px;z-index:9';
      document.body.appendChild(box); setInterval(() => { box.style.background = 'hsl(' + (Date.now() / 4 % 360) + ',80%,50%)'; }, 33);
      chosen = sources.find((s) => s.kind === 'screen') || sources[0];
      $('fmt').value = Q.get('fmt') === 'webm' ? 'webm' : 'mp4';
      await start();
      setTimeout(stop, 3500);
    }
  });
})();
