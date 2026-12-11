/* srtool.js : browser screen recorder. Nothing is uploaded.
   Screen (getDisplayMedia) + optional mic + optional webcam bubble -> MediaRecorder -> WebM/MP4,
   with a remux to MP4 through mediabunny so the file has a correct duration.
   Since December 2026: camera only mode (phones: front, back, or both together where the phone allows),
   a camera bubble that can be dragged and resized on the preview, sound meters and mute buttons,
   keyboard shortcuts, saving straight to a file while recording (Chrome and Edge), and trimming. */
import {
  Input, Output, Conversion, ALL_FORMATS, BlobSource, BufferTarget, Mp4OutputFormat, WebMOutputFormat, canEncodeVideo
} from '/tools/vendor/mediabunny/mediabunny.min.mjs';

/* extra layout for the new controls, kept next to this tool */
(() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/tools/screen-recorder/sr-extra.css'; document.head.appendChild(l); })();

const $ = (id) => document.getElementById(id);
const show = (id, on) => { $(id).hidden = !on; };

const MP4_TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'];
const WEBM_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

/* Test hook: a test page can set window.srTest = { stream, mime } before pressing Start.
   The stream then replaces the screen picker and runs through the same record, pause, stop,
   preview, download and MP4 conversion code. Results are mirrored to window.srTest.out. */
const hook = () => (window.srTest && typeof window.srTest === 'object' ? window.srTest : null);

const S = {
  phase: 'idle', // idle | countdown | recording | paused | busy
  streams: [], rec: null, chunks: [], mime: '', ac: null, worker: null, srcVideo: null, camVideo: null,
  t0: 0, acc: 0, timer: 0, cancelled: false,
  blob: null, mp4: null, url: null, urlMp4: null, duration: 0, mp4Duration: 0,
  bubble: { x: 0.85, y: 0.8, d: 0.26 }, gains: {}, meters: {}, levelTimer: 0, file: null, fileWrites: null
};

function fmtTime(s) {
  s = Math.max(0, s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
}
function fmtSize(b) {
  const mb = b / 1048576;
  return mb >= 1000 ? (mb / 1024).toFixed(2) + ' GB' : (mb >= 10 ? Math.round(mb) : mb.toFixed(1)) + ' MB';
}
function status(msg, bad) {
  const el = $('sr-status');
  el.textContent = msg || '';
  el.style.color = bad ? 'var(--accent)' : '';
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/* ---------- support check ---------- */
const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canCapture = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !!window.MediaRecorder && !isPhone;
const canCamera = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !!window.MediaRecorder;
const testing = () => !!(hook() && hook().stream);

/* ---------- the new controls, added to the page by this script ---------- */
function el(tag, attrs, text) { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
(function addControls() {
  const setup = $('sr-setup');
  const modeF = el('div', { class: 'field', id: 'sr-mode-f' });
  modeF.append(el('label', { for: 'sr-mode' }, 'What to record'));
  const mode = el('select', { id: 'sr-mode' });
  if (canCapture) { mode.append(el('option', { value: 'screen' }, 'My screen')); mode.append(el('option', { value: 'screencam' }, 'My screen and my camera')); }
  mode.append(el('option', { value: 'cam' }, 'My camera only'));
  modeF.append(mode);
  const facingF = el('div', { class: 'field', id: 'sr-facing-f', hidden: '' });
  facingF.append(el('label', { for: 'sr-facing' }, 'Which camera'));
  const facing = el('select', { id: 'sr-facing' });
  facing.append(el('option', { value: 'user' }, 'Front (selfie)'));
  facing.append(el('option', { value: 'environment' }, 'Back'));
  facing.append(el('option', { value: 'both' }, 'Front and back together'));
  facingF.append(facing);
  const phoneNote = el('p', { class: 'sr-note', id: 'sr-phone-note', hidden: '' }, 'Phones and tablets cannot record their own screen from a web page (iPhone, iPad and most Android browsers do not allow it). To record the phone screen, use its built-in screen recorder: on iPhone and iPad, add Screen Recording in Control Centre; on Android, swipe down and tap Screen record. Here you can record with the camera.');
  setup.insertBefore(phoneNote, setup.firstChild);
  setup.insertBefore(facingF, setup.children[2] || null);
  setup.insertBefore(modeF, facingF);
  const disk = el('label', { class: 'check', id: 'sr-disk-l', hidden: '' }); const diskBox = el('input', { type: 'checkbox', id: 'sr-disk' }); disk.append(diskBox, document.createTextNode(' Save straight to a file on my computer while recording'));
  const btns = setup.querySelector('.btns'); setup.insertBefore(disk, btns);
  if (window.showSaveFilePicker && !isPhone) disk.hidden = false;
  const keys = el('p', { class: 'help sr-keys' }, isPhone ? '' : 'Shortcuts while this page is open: Alt+Shift+R start and stop, Alt+Shift+P pause, Alt+Shift+M mute the microphone.');
  setup.appendChild(keys);
  /* during recording: meters and mute buttons */
  const ctl = $('sr-controls');
  const mix = el('div', { class: 'sr-mix', id: 'sr-mix' });
  for (const [k, label] of [['mic', 'Microphone'], ['sys', 'Computer sound']]) {
    const b = el('button', { type: 'button', class: 'btn sr-mute', id: 'sr-mute-' + k, hidden: '' });
    const m = el('span', { class: 'sr-meter' }); m.append(el('i', { id: 'sr-lv-' + k }));
    b.append(m, el('span', { id: 'sr-mute-' + k + '-t' }, label));
    mix.append(b);
  }
  ctl.insertBefore(mix, ctl.querySelector('.btns'));
  $('sr-stage').append(el('div', { class: 'sr-bubble', id: 'sr-bubble', hidden: '', title: 'Drag to move, use the corner to resize' }));
  $('sr-bubble').append(el('span', { class: 'sr-grip', id: 'sr-grip', 'aria-hidden': 'true' }));
  /* after recording: trim */
  const res = $('sr-result');
  const trim = el('div', { class: 'sr-trim', id: 'sr-trim' });
  trim.append(el('label', { for: 'sr-ts' }, 'Start'), el('input', { type: 'range', id: 'sr-ts', min: '0', max: '1000', value: '0' }), el('span', { id: 'sr-ts-l' }, '0:00'));
  trim.append(el('label', { for: 'sr-te' }, 'End'), el('input', { type: 'range', id: 'sr-te', min: '0', max: '1000', value: '1000' }), el('span', { id: 'sr-te-l' }, '0:00'));
  res.insertBefore(trim, res.querySelector('.btns'));
  const tb = el('button', { type: 'button', class: 'btn', id: 'sr-trim-go', disabled: '' }, 'Save trimmed copy');
  res.querySelector('.btns').insertBefore(tb, $('sr-again'));
})();

function mode() { return $('sr-mode').value; }
function syncMode() {
  const m = mode();
  show('sr-facing-f', m === 'cam');
  $('sr-sys').closest('label').hidden = m === 'cam';
  $('sr-cam').closest('label').hidden = m !== 'screen';
  if (m === 'screencam') $('sr-cam').checked = true;
  if (m === 'cam') $('sr-mic').checked = true;
  show('sr-corner-f', m === 'screencam' || (m === 'screen' && $('sr-cam').checked) || (m === 'cam' && $('sr-facing').value === 'both'));
  $('sr-start').textContent = m === 'cam' ? 'Start camera recording' : 'Start recording';
}
$('sr-mode').addEventListener('change', syncMode);
$('sr-facing').addEventListener('change', syncMode);
if (isPhone) { show('sr-phone-note', true); $('sr-mode').value = 'cam'; }
syncMode();

function gate() {
  if (testing()) return true;
  const m = mode();
  if (m === 'cam' ? !canCamera : !canCapture) {
    show('sr-unsupported', true);
    $('sr-unsupported').textContent = m === 'cam'
      ? 'This browser cannot record from the camera. Please use an up to date Safari, Chrome, Edge or Firefox.'
      : 'This browser cannot record the screen. Please use an up to date Chrome, Edge or Firefox on a laptop or desktop computer.';
    return false;
  }
  show('sr-unsupported', false);
  return true;
}
if (!gate()) $('sr-start').disabled = true;

/* ---------- settings ---------- */
$('sr-cam').addEventListener('change', syncMode);
$('sr-corner').addEventListener('change', () => { const c = $('sr-corner').value; S.bubble.x = c.indexOf('l') >= 0 ? 0.15 : 0.85; S.bubble.y = c.indexOf('t') >= 0 ? 0.2 : 0.8; });

function pickMime(force) {
  if (!window.MediaRecorder) return '';
  const list = force === 'webm' ? WEBM_TYPES : force === 'mp4' ? MP4_TYPES : MP4_TYPES.concat(WEBM_TYPES);
  for (const m of list) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { /* ignore */ } }
  return '';
}
const extOf = (mime) => (/mp4/.test(mime) ? 'mp4' : 'webm');
const labelOf = (ext) => (ext === 'mp4' ? 'MP4' : 'WebM');

/* ---------- capture helpers ---------- */
function stopStream(s) { if (s) s.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* ignore */ } }); }

function cleanupCapture() {
  S.streams.forEach(stopStream);
  S.streams = [];
  if (S.worker) { try { S.worker.postMessage('stop'); S.worker.terminate(); } catch (e) { /* ignore */ } S.worker = null; }
  if (S.ac) { try { S.ac.close(); } catch (e) { /* ignore */ } S.ac = null; }
  [S.srcVideo, S.camVideo].forEach((v) => { if (v) { v.pause(); v.srcObject = null; } });
  S.srcVideo = S.camVideo = null;
  clearInterval(S.timer); clearInterval(S.levelTimer);
  S.gains = {}; S.meters = {};
  show('sr-bubble', false); show('sr-mute-mic', false); show('sr-mute-sys', false);
  const live = $('sr-live');
  live.pause(); live.srcObject = null;
}

function makeTicker(ms, fn) {
  /* A worker timer keeps ticking while this tab is in the background, which is where
     the tab sits when you record another window. */
  try {
    const src = 'let id=0;onmessage=e=>{if(e.data==="stop"){clearInterval(id);return}clearInterval(id);id=setInterval(()=>postMessage(1),e.data)}';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = fn; w.postMessage(ms);
    S.worker = w;
  } catch (e) {
    S.worker = { postMessage() {}, terminate() { clearInterval(iv); } };
    const iv = setInterval(fn, ms);
  }
}

function videoFrom(track) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true;
  v.srcObject = new MediaStream([track]);
  return v.play().then(() => v, () => v);
}

/* ---------- start ---------- */
async function start() {
  if (S.phase !== 'idle' || !gate()) return;
  clearResult();
  status('');
  S.cancelled = false;
  const wantSys = $('sr-sys').checked, wantMic = $('sr-mic').checked, wantCam = $('sr-cam').checked;
  const fps = +$('sr-fps').value, resH = +$('sr-res').value;
  S.phase = 'countdown';
  $('sr-start').disabled = true;

  let screen, mic = null, cam = null;
  const m = mode(), facing = $('sr-facing').value;
  const notes = [];
  try {
    if (testing()) screen = hook().stream;
    else if (m === 'cam') {
      /* camera only: the main picture is the back camera when both are wanted, the bubble is the front one */
      const h = resH || 1080;
      const want = (f) => ({ facingMode: { ideal: f }, height: { ideal: h }, width: { ideal: Math.round(h * 16 / 9) }, frameRate: { ideal: fps } });
      screen = await navigator.mediaDevices.getUserMedia({ video: want(facing === 'both' ? 'environment' : facing), audio: false });
      if (facing === 'both') {
        try {
          cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
          await sleep(400);
          if (screen.getVideoTracks()[0].readyState === 'ended' || screen.getVideoTracks()[0].muted) throw new Error('one camera at a time');
          S.streams.push(cam);
        } catch (e) {
          if (cam) stopStream(cam); cam = null;
          if (screen.getVideoTracks()[0].readyState === 'ended') screen = await navigator.mediaDevices.getUserMedia({ video: want('environment'), audio: false });
          notes.push('This phone or browser can only use one camera at a time, so only the back camera is recorded.');
        }
      }
    } else {
      const v = { frameRate: { ideal: fps } };
      if (resH) { v.height = { ideal: resH }; v.width = { ideal: Math.round(resH * 16 / 9) }; }
      screen = await navigator.mediaDevices.getDisplayMedia({ video: v, audio: wantSys, selfBrowserSurface: 'include', systemAudio: 'include' });
    }
  } catch (e) {
    S.phase = 'idle'; $('sr-start').disabled = false;
    status(m === 'cam'
      ? 'The camera could not be opened. Allow the camera for this page and try again.'
      : e && e.name === 'NotAllowedError'
        ? 'Recording was cancelled or the browser blocked screen sharing. Press Start recording and pick a screen, window or tab.'
        : 'Could not start the screen capture: ' + (e && e.message ? e.message : e), true);
    return;
  }
  S.streams.push(screen);
  const vtrack = screen.getVideoTracks()[0];
  if (!vtrack) { cleanupCapture(); S.phase = 'idle'; $('sr-start').disabled = false; status('No video was shared. Try again.', true); return; }

  if (wantMic || m === 'cam') {
    try { mic = (hook() && hook().mic) || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); S.streams.push(mic); }
    catch (e) { notes.push('The microphone was blocked, so it is not recorded.'); }
  }
  if ((wantCam || m === 'screencam') && m !== 'cam') {
    try { cam = (hook() && hook().cam) || await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } } }); S.streams.push(cam); }
    catch (e) { notes.push('The webcam was blocked, so no camera circle is added.'); }
  }
  if (wantSys && m !== 'cam' && !testing() && !screen.getAudioTracks().length) {
    notes.push('No computer or tab audio was shared. To record sound, tick Share audio in the browser box (available for tabs, and for the whole screen on Windows and ChromeOS).');
  }

  vtrack.addEventListener('ended', () => {
    if (S.phase === 'countdown') S.cancelled = true;
    else if (S.phase === 'recording' || S.phase === 'paused') stop();
  });

  try {
    S.srcVideo = await videoFrom(vtrack);
    let srcW = S.srcVideo.videoWidth || vtrack.getSettings().width || 1280;
    let srcH = S.srcVideo.videoHeight || vtrack.getSettings().height || 720;
    let outTrack = vtrack, outW = srcW, outH = srcH;

    if (cam) {
      /* Draw the screen and a circular camera into a canvas and record the canvas. */
      S.camVideo = await videoFrom(cam.getVideoTracks()[0]);
      outH = resH && resH < srcH ? resH : srcH;
      outW = Math.round(srcW * outH / srcH);
      outW -= outW % 2; outH -= outH % 2;
      const canvas = document.createElement('canvas');
      canvas.width = outW; canvas.height = outH;
      const ctx = canvas.getContext('2d');
      const draw = () => {
        ctx.drawImage(S.srcVideo, 0, 0, outW, outH);
        const cv = S.camVideo; if (!cv || !cv.videoWidth) return;
        /* the bubble can be moved and resized on the preview while recording */
        const d = Math.round(outH * S.bubble.d);
        const cx = Math.max(d / 2, Math.min(outW - d / 2, S.bubble.x * outW)), cy = Math.max(d / 2, Math.min(outH - d / 2, S.bubble.y * outH));
        const s = Math.min(cv.videoWidth, cv.videoHeight);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
        ctx.drawImage(cv, (cv.videoWidth - s) / 2, (cv.videoHeight - s) / 2, s, s, cx - d / 2, cy - d / 2, d, d);
        ctx.restore();
        ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(3, d * 0.04); ctx.strokeStyle = '#ffffff'; ctx.stroke();
      };
      draw();
      makeTicker(Math.round(1000 / fps), draw);
      outTrack = canvas.captureStream(fps).getVideoTracks()[0];
      show('sr-bubble', true); S.bubbleOut = { w: outW, h: outH }; placeBubble();
    }

    /* Mix system or tab audio and microphone into one track. */
    const audioStreams = [screen, mic].filter((s) => s && s.getAudioTracks().length);
    const tracks = [outTrack];
    if (audioStreams.length) {
      const AC = window.AudioContext || window.webkitAudioContext;
      S.ac = new AC();
      const dest = S.ac.createMediaStreamDestination();
      audioStreams.forEach((s) => {
        const k = s === mic ? 'mic' : 'sys';
        const g = S.ac.createGain(), an = S.ac.createAnalyser(); an.fftSize = 512;
        S.ac.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(g); g.connect(dest); g.connect(an);
        S.gains[k] = g; S.meters[k] = an; show('sr-mute-' + k, true);
      });
      const buf = new Float32Array(512);
      S.levelTimer = setInterval(() => { for (const k in S.meters) { S.meters[k].getFloatTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]; const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9); $('sr-lv-' + k).style.width = Math.max(0, Math.min(100, (db + 60) / 60 * 100)) + '%'; } }, 90);
      if (S.ac.state === 'suspended') await S.ac.resume();
      tracks.push(dest.stream.getAudioTracks()[0]);
    }
    const recStream = new MediaStream(tracks);

    S.mime = pickMime(hook() && hook().mime);
    if (!S.mime) throw new Error('This browser has no supported recording format.');
    const bps = Math.max(2.5e6, Math.min(14e6, Math.round(outW * outH * fps * 0.07)));
    S.rec = new MediaRecorder(recStream, { mimeType: S.mime, videoBitsPerSecond: bps, audioBitsPerSecond: 128000 });
    S.chunks = [];
    S.file = null; S.fileWrites = Promise.resolve();
    if ($('sr-disk').checked && window.showSaveFilePicker && !testing()) {
      try {
        const ext = extOf(S.mime);
        const h = await window.showSaveFilePicker({ suggestedName: baseName() + '.' + ext, types: [{ description: labelOf(ext) + ' video', accept: { [ext === 'mp4' ? 'video/mp4' : 'video/webm']: ['.' + ext] } }] });
        S.file = { handle: h, w: await h.createWritable() };
      } catch (e) { notes.push('No file was chosen, so the recording stays in this tab until you download it.'); }
    }
    S.rec.ondataavailable = (e) => {
      if (!e.data || !e.data.size) return;
      S.chunks.push(e.data);
      if (S.file) { const d = e.data; S.fileWrites = S.fileWrites.then(() => S.file && S.file.w.write(d)).catch(() => { status('Writing to the file failed. The recording is still kept in this tab.', true); }); }
    };
    S.rec.onerror = (e) => { status('Recording error: ' + (e.error && e.error.message ? e.error.message : 'unknown'), true); };
    S.rec.onstop = finish;

    $('sr-live').srcObject = new MediaStream([outTrack]);
    $('sr-live').play().catch(() => {});
    show('sr-empty', false); show('sr-stage', true);
    show('sr-setup', false); show('sr-controls', true);
    $('sr-pause').disabled = true; $('sr-stop').disabled = false;
    $('sr-stop').textContent = 'Cancel';
    $('sr-time').textContent = '0:00';
    if (notes.length) status(notes.join(' '));

    /* 3 second countdown */
    const cd = $('sr-count');
    show('sr-count', true);
    for (let n = 3; n >= 1; n--) {
      cd.textContent = n; cd.setAttribute('aria-label', 'Recording starts in ' + n);
      await sleep(1000);
      if (S.cancelled) break;
    }
    show('sr-count', false);
    if (S.cancelled) { abort('Recording stopped before it started.'); return; }

    S.rec.start(1000);
    S.phase = 'recording';
    S.t0 = performance.now(); S.acc = 0;
    $('sr-pause').disabled = false; $('sr-stop').textContent = 'Stop recording';
    show('sr-rec', true);
    S.timer = setInterval(tick, 250);
  } catch (e) {
    abort('Could not start recording: ' + (e && e.message ? e.message : e), true);
  }
}

function elapsed() { return (S.acc + (S.phase === 'recording' ? performance.now() - S.t0 : 0)) / 1000; }
function tick() { $('sr-time').textContent = fmtTime(elapsed()); }

function abort(msg, bad) {
  try { if (S.rec && S.rec.state !== 'inactive') { S.rec.onstop = null; S.rec.stop(); } } catch (e) { /* ignore */ }
  cleanupCapture();
  S.rec = null; S.chunks = [];
  S.phase = 'idle';
  show('sr-count', false); show('sr-rec', false); show('sr-controls', false); show('sr-setup', true);
  show('sr-stage', false); show('sr-empty', true);
  $('sr-start').disabled = false;
  status(msg, bad);
}

function pauseResume() {
  if (S.phase === 'recording') {
    S.rec.pause(); S.acc += performance.now() - S.t0; S.phase = 'paused';
    $('sr-pause').textContent = 'Resume'; show('sr-rec', false); tick();
    status('Paused. Nothing is being recorded.');
  } else if (S.phase === 'paused') {
    S.rec.resume(); S.t0 = performance.now(); S.phase = 'recording';
    $('sr-pause').textContent = 'Pause'; show('sr-rec', true); status('');
  }
}

function stop() {
  if (S.phase === 'countdown') { S.cancelled = true; return; }
  if (S.phase !== 'recording' && S.phase !== 'paused') return;
  if (S.phase === 'recording') S.acc += performance.now() - S.t0;
  S.phase = 'busy';
  clearInterval(S.timer);
  show('sr-rec', false);
  try { S.rec.requestData(); } catch (e) { /* ignore */ }
  S.rec.stop();
}

/* ---------- finish and preview ---------- */
async function finish() {
  const type = (S.rec && S.rec.mimeType) || S.mime;
  const secs = S.acc / 1000;
  cleanupCapture();
  S.rec = null;
  S.phase = 'idle';
  show('sr-controls', false); show('sr-setup', true); $('sr-start').disabled = false;
  $('sr-pause').textContent = 'Pause';
  if (!S.chunks.length) { show('sr-stage', false); show('sr-empty', true); status('Nothing was recorded. Try again and let it run for a second or two.', true); return; }
  S.blob = new Blob(S.chunks, { type: type.split(';')[0] });
  S.chunks = [];
  let savedNote = '';
  if (S.file) { try { await S.fileWrites; await S.file.w.close(); savedNote = ' It is also saved as ' + S.file.handle.name + ' on your computer.'; } catch (e) { savedNote = ' Saving to the file failed; download it below.'; } S.file = null; }
  S.duration = secs;
  S.url = URL.createObjectURL(S.blob);
  show('sr-stage', false);
  showResult();
  status('Recording saved in this tab. Nothing was uploaded.' + savedNote);
  if (hook()) { hook().out = hook().out || {}; hook().out.blob = S.blob; hook().out.mime = type; hook().out.wallSeconds = secs; }
  /* Measure the real duration of the file with mediabunny. */
  try {
    const d = await readDuration(S.blob);
    if (S.blob) { S.duration = d || secs; $('sr-meta').textContent = metaText(S.blob, S.duration); }
    if (hook()) hook().out.duration = d;
  } catch (e) { /* keep wall clock estimate */ }
}

function metaText(blob, dur) { return labelOf(extOf(blob.type)) + ' | ' + fmtTime(dur) + ' | ' + fmtSize(blob.size); }

async function readDuration(blob) {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try { return await input.computeDuration(); } finally { if (input.dispose) input.dispose(); }
}

function fixInfinity(v) {
  v.addEventListener('loadedmetadata', function f() {
    v.removeEventListener('loadedmetadata', f);
    if (v.duration === Infinity) {
      v.currentTime = 1e101;
      v.addEventListener('timeupdate', function g() { v.removeEventListener('timeupdate', g); v.currentTime = 0; });
    }
  });
}

function showResult() {
  const v = $('sr-result-video');
  v.pause(); v.removeAttribute('src');
  const useMp4 = !!S.mp4;
  v.src = useMp4 ? S.urlMp4 : S.url;
  fixInfinity(v);
  v.load();
  show('sr-result', true);
  const native = extOf(S.blob.type);
  $('sr-meta').textContent = metaText(useMp4 ? S.mp4 : S.blob, useMp4 ? S.mp4Duration : S.duration);
  $('sr-dl').textContent = 'Download ' + labelOf(native);
  $('sr-convert').textContent = native === 'mp4' ? 'Fix duration and save as MP4' : 'Convert to MP4';
  show('sr-dl-mp4', useMp4);
  show('sr-dl', !(useMp4 && native === 'mp4'));
  $('sr-convert').hidden = useMp4;
}

function clearResult() {
  const v = $('sr-result-video');
  v.pause(); v.removeAttribute('src'); v.load();
  if (S.url) URL.revokeObjectURL(S.url);
  if (S.urlMp4) URL.revokeObjectURL(S.urlMp4);
  S.url = S.urlMp4 = null; S.blob = S.mp4 = null;
  show('sr-result', false); show('sr-convprog', false);
  if (hook() && hook().out) hook().out = {};
}

/* ---------- download and convert ---------- */
function save(blob, name) {
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}
function baseName() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return 'screen-recording-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}
$('sr-dl').addEventListener('click', () => {
  if (!S.blob) return;
  if (hook()) { hook().out = hook().out || {}; hook().out.downloaded = (hook().out.downloaded || 0) + 1; }
  save(S.blob, baseName() + '.' + extOf(S.blob.type));
});
$('sr-dl-mp4').addEventListener('click', () => {
  if (!S.mp4) return;
  if (hook()) { hook().out = hook().out || {}; hook().out.downloadedMp4 = (hook().out.downloadedMp4 || 0) + 1; }
  save(S.mp4, baseName() + '.mp4');
});

let conv = null;
async function convert() {
  if (!S.blob || conv) return;
  const hasVT = typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined';
  if (!hasVT) { status('This browser cannot convert video to MP4. Use Chrome or Edge, or download the WebM.', true); return; }
  $('sr-convert').disabled = true; $('sr-dl').disabled = true;
  show('sr-convprog', true);
  $('sr-cpl').textContent = 'Converting to MP4... 0%'; $('sr-cpb').style.width = '0%';
  status('');
  let input;
  try {
    input = new Input({ source: new BlobSource(S.blob), formats: ALL_FORMATS });
    const vt = await input.getPrimaryVideoTrack();
    const w = vt ? vt.displayWidth : 0, h = vt ? vt.displayHeight : 0;
    const video = { codec: 'avc' };
    if (w && h && (w % 2 || h % 2)) { video.width = w - (w % 2); video.height = h - (h % 2); video.fit = 'fill'; }
    if (!(await canEncodeVideo('avc', { width: video.width || w || 1280, height: video.height || h || 720, bitrate: 6e6 }))) delete video.codec;
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat(), target });
    conv = await Conversion.init({ input, output, video, audio: { codec: 'aac', bitrate: 128000 }, showWarnings: false });
    if (!conv.isValid) throw new Error('This recording cannot be converted in your browser.');
    conv.onProgress = (p) => {
      $('sr-cpb').style.width = (p * 100) + '%';
      $('sr-cpl').textContent = 'Converting to MP4... ' + Math.floor(p * 100) + '%';
    };
    await conv.execute();
    const mp4 = new Blob([target.buffer], { type: 'video/mp4' });
    const dur = await readDuration(mp4);
    if (S.urlMp4) URL.revokeObjectURL(S.urlMp4);
    S.mp4 = mp4; S.urlMp4 = URL.createObjectURL(mp4); S.mp4Duration = dur || S.duration;
    if (hook()) { hook().out = hook().out || {}; hook().out.mp4 = mp4; hook().out.mp4Duration = dur; }
    showResult();
    status('Done. The MP4 plays on almost every phone, computer and editor.');
  } catch (e) {
    const cancelled = e && /cancel/i.test(e.name || e.message || '');
    status(cancelled ? 'Conversion stopped.' : 'The MP4 conversion failed: ' + (e && e.message ? e.message : e) + ' You can still download the WebM.', !cancelled);
  } finally {
    conv = null;
    if (input && input.dispose) input.dispose();
    show('sr-convprog', false);
    $('sr-convert').disabled = false; $('sr-dl').disabled = false;
  }
}
$('sr-convert').addEventListener('click', convert);
$('sr-cstop').addEventListener('click', () => { if (conv) conv.cancel(); });

$('sr-start').addEventListener('click', start);
$('sr-pause').addEventListener('click', pauseResume);
$('sr-stop').addEventListener('click', stop);
$('sr-again').addEventListener('click', () => { clearResult(); show('sr-empty', true); status(''); });
window.addEventListener('pagehide', () => { cleanupCapture(); });

/* ---------- camera bubble: drag to move, drag the corner to resize (on the live preview) ---------- */
function videoRect() {
  const v = $('sr-live'), st = $('sr-stage').getBoundingClientRect();
  const o = S.bubbleOut || { w: 16, h: 9 }, k = Math.min(st.width / o.w, st.height / o.h);
  const w = o.w * k, h = o.h * k;
  return { left: (st.width - w) / 2, top: (st.height - h) / 2, w, h, st };
}
function placeBubble() {
  const r = videoRect(), b = $('sr-bubble'), d = S.bubble.d * r.h;
  b.style.width = b.style.height = d + 'px';
  b.style.left = (r.left + S.bubble.x * r.w - d / 2) + 'px';
  b.style.top = (r.top + S.bubble.y * r.h - d / 2) + 'px';
}
(function bubbleDrag() {
  const b = $('sr-bubble');
  let drag = null;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); b.setPointerCapture(e.pointerId);
    drag = { resize: e.target.id === 'sr-grip', x: e.clientX, y: e.clientY, start: Object.assign({}, S.bubble) };
  });
  b.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = videoRect(), dx = (e.clientX - drag.x), dy = (e.clientY - drag.y);
    if (drag.resize) S.bubble.d = Math.max(0.12, Math.min(0.6, drag.start.d + (dx + dy) / 2 / r.h));
    else { S.bubble.x = Math.max(0, Math.min(1, drag.start.x + dx / r.w)); S.bubble.y = Math.max(0, Math.min(1, drag.start.y + dy / r.h)); }
    placeBubble();
  });
  const end = () => { drag = null; };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  b.addEventListener('wheel', (e) => { e.preventDefault(); S.bubble.d = Math.max(0.12, Math.min(0.6, S.bubble.d * (e.deltaY < 0 ? 1.08 : 0.92))); placeBubble(); }, { passive: false });
  window.addEventListener('resize', () => { if (!$('sr-bubble').hidden) placeBubble(); });
})();

/* ---------- mute buttons ---------- */
function toggleMute(k) {
  const g = S.gains[k]; if (!g) return;
  const muted = g.gain.value > 0.5;
  g.gain.value = muted ? 0 : 1;
  $('sr-mute-' + k).classList.toggle('muted', muted);
  $('sr-mute-' + k).setAttribute('aria-pressed', muted ? 'true' : 'false');
  $('sr-mute-' + k + '-t').textContent = (k === 'mic' ? 'Microphone' : 'Computer sound') + (muted ? ' (muted)' : '');
}
$('sr-mute-mic').addEventListener('click', () => toggleMute('mic'));
$('sr-mute-sys').addEventListener('click', () => toggleMute('sys'));

/* ---------- keyboard shortcuts (while this page has focus) ---------- */
window.addEventListener('keydown', (e) => {
  if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'r') { e.preventDefault(); if (S.phase === 'idle') start(); else stop(); }
  else if (k === 'p') { e.preventDefault(); pauseResume(); }
  else if (k === 'm') { e.preventDefault(); toggleMute('mic'); }
});

/* ---------- trim ---------- */
function trimRange() { const d = S.duration || 0, a = +$('sr-ts').value / 1000 * d, b = +$('sr-te').value / 1000 * d; return { start: Math.min(a, b), end: Math.max(a, b) }; }
function trimLabels() {
  const t = trimRange();
  $('sr-ts-l').textContent = fmtTime(t.start); $('sr-te-l').textContent = fmtTime(t.end);
  $('sr-trim-go').disabled = !S.blob || !(t.start > 0.05 || t.end < S.duration - 0.05) || t.end - t.start < 0.5 || !!conv;
}
['sr-ts', 'sr-te'].forEach((id) => $(id).addEventListener('input', () => { trimLabels(); const v = $('sr-result-video'); const t = trimRange(); try { v.currentTime = id === 'sr-ts' ? t.start : Math.max(0, t.end - 0.1); } catch (e) { /* not ready */ } }));
new MutationObserver(() => { if (!$('sr-result').hidden) { $('sr-ts').value = 0; $('sr-te').value = 1000; trimLabels(); } }).observe($('sr-result'), { attributes: true, attributeFilter: ['hidden'] });
setInterval(() => { if (!$('sr-result').hidden) trimLabels(); }, 1000);      /* the real length arrives a moment after stopping */

$('sr-trim-go').addEventListener('click', async () => {
  if (!S.blob || conv) return;
  const t = trimRange();
  $('sr-trim-go').disabled = true; show('sr-convprog', true); $('sr-cpl').textContent = 'Trimming... 0%'; $('sr-cpb').style.width = '0%';
  let input;
  try {
    input = new Input({ source: new BlobSource(S.mp4 || S.blob), formats: ALL_FORMATS });
    const isMp4 = !!S.mp4 || extOf(S.blob.type) === 'mp4';
    const target = new BufferTarget();
    const output = new Output({ format: isMp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
    conv = await Conversion.init({ input, output, trim: t, showWarnings: false });
    if (!conv.isValid) throw new Error('This recording cannot be trimmed in your browser.');
    conv.onProgress = (p) => { $('sr-cpb').style.width = (p * 100) + '%'; $('sr-cpl').textContent = 'Trimming... ' + Math.floor(p * 100) + '%'; };
    await conv.execute();
    const out = new Blob([target.buffer], { type: isMp4 ? 'video/mp4' : 'video/webm' });
    if (hook()) { hook().out = hook().out || {}; hook().out.trimmed = out; hook().out.trimmedDuration = await readDuration(out); }
    save(out, baseName() + '-trimmed.' + (isMp4 ? 'mp4' : 'webm'));
    status('The trimmed copy (' + fmtTime(t.end - t.start) + ') was downloaded.');
  } catch (e) {
    const cancelled = e && /cancel/i.test(e.name || e.message || '');
    status(cancelled ? 'Trimming stopped.' : 'Trimming failed: ' + (e && e.message ? e.message : e), !cancelled);
  } finally { conv = null; if (input && input.dispose) input.dispose(); show('sr-convprog', false); trimLabels(); }
});
