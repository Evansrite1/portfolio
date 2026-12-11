/* Audio by Evans Large: pro editing layer on top of the engine and the arrange view.
   Time selection (Select tool), cut, copy, paste, ripple delete, silence, crop, effects applied to a selection,
   clip gain, pitch shift, automatic crossfades, takes, punch in, count-in, input meter, monitoring, project files,
   extra keyboard shortcuts, pinch zoom, waveforms drawn from precomputed peaks, and a worker for heavy jobs. */
(function () {
  'use strict';
  var AM = window.AM; if (!AM || !AM.engine || !AM.ui || !AM.ui.view) return;
  var E = AM.engine, UI = AM.ui, V = UI.view, S = UI.state, cmd = UI.cmd;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var esc = V.esc, toast = V.toast, say = V.say;
  var DESKTOP = location.protocol === 'studio:';
  var pro = AM.pro = {};

  /* ================================================================== worker for heavy jobs */
  var worker = null, jobs = new Map(), jobN = 0, workerFailed = false;
  function getWorker() {
    if (worker || workerFailed) return worker;
    try {
      worker = new Worker('/tools/am/dsp-worker.js');
      worker.onmessage = function (e) {
        var d = e.data, j = jobs.get(d.id); if (!j) return;
        if (d.progress != null) { if (j.onProgress) j.onProgress(d.progress, d.label); return; }
        jobs.delete(d.id);
        if (d.ok) j.res(d); else j.rej(new Error(d.error || 'The job failed'));
      };
      worker.onerror = function (e) { workerFailed = true; worker = null; jobs.forEach(function (j) { j.retry(); }); jobs.clear(); if (e && e.preventDefault) e.preventDefault(); };
    } catch (e) { workerFailed = true; worker = null; }
    return worker;
  }
  var mainDsp = null;
  function loadMainDsp() {
    if (mainDsp) return mainDsp;
    mainDsp = new Promise(function (res, rej) {
      if (window.AMDSP) { res(window.AMDSP); return; }
      var s = document.createElement('script'); s.src = '/tools/am/dsp-worker.js';
      s.onload = function () { res(window.AMDSP); }; s.onerror = function () { rej(new Error('The audio jobs file did not load')); };
      document.head.appendChild(s);
    });
    return mainDsp;
  }
  /* run(job, channels, sampleRate, opts, onProgress) -> { chs, report, bytes } ; channels are handed over (do not reuse them) */
  pro.run = function (job, chs, sr, opts, onProgress) {
    return new Promise(function (res, rej) {
      var id = ++jobN;
      var inMain = function () {
        loadMainDsp().then(function (api) { setTimeout(function () { try { res(api[job]({ chs: chs, sr: sr, opts: opts || {} }, onProgress)); } catch (e) { rej(e); } }, 0); }, rej);
      };
      var w = getWorker();
      if (!w) { inMain(); return; }
      jobs.set(id, { res: res, rej: rej, onProgress: onProgress, retry: inMain });
      try { w.postMessage({ id: id, job: job, chs: chs, sr: sr, opts: opts || {} }, chs.map(function (x) { return x.buffer; }).filter(function (b, i, a) { return a.indexOf(b) === i; })); }
      catch (e) { jobs.delete(id); inMain(); }
    });
  };
  function channelsOf(buf, a, b) {
    a = a || 0; b = b == null ? buf.length : b;
    var out = []; for (var c = 0; c < buf.numberOfChannels; c++) out.push(buf.getChannelData(c).slice(a, b));
    return out;
  }
  function makeBuffer(chs, sr) {
    var len = Math.max(1, chs[0].length), b;
    try { b = new AudioBuffer({ numberOfChannels: chs.length, length: len, sampleRate: sr }); } catch (e) { b = E.ensure().createBuffer(chs.length, len, sr); }
    chs.forEach(function (d, c) { if (b.copyToChannel) b.copyToChannel(d, c); else b.getChannelData(c).set(d); });
    return b;
  }
  pro.channelsOf = channelsOf; pro.makeBuffer = makeBuffer;

  /* ================================================================== waveform peaks: precomputed in slices */
  var BASE = 256, base = new Map(), pending = new Map();
  function computeBase(srcId) {
    if (base.has(srcId) || pending.has(srcId)) return;
    var s = E.sources.get(srcId); if (!s || !s.buffer) return;
    var b = s.buffer, n = b.length, cnt = Math.ceil(n / BASE), mn = new Float32Array(cnt), mx = new Float32Array(cnt), chs = [];
    for (var c = 0; c < b.numberOfChannels; c++) chs.push(b.getChannelData(c));
    var i = 0, job = { cancel: false };
    pending.set(srcId, job);
    (function step() {
      if (job.cancel) return;
      var t = performance.now();
      while (i < cnt && performance.now() - t < 8) {
        for (var e = Math.min(cnt, i + 512); i < e; i++) {
          var a = i * BASE, z = Math.min(n, a + BASE), lo = Infinity, hi = -Infinity, inv = 1 / chs.length;
          for (var j = a; j < z; j++) { var v = 0; for (var k = 0; k < chs.length; k++) v += chs[k][j]; v *= inv; if (v < lo) lo = v; if (v > hi) hi = v; }
          if (lo === Infinity) lo = hi = 0;
          mn[i] = lo; mx[i] = hi;
        }
      }
      if (i < cnt) { setTimeout(step, 0); return; }
      pending.delete(srcId); base.set(srcId, { min: mn, max: mx }); V.redraw();
    })();
  }
  var origPeaks = E.getPeaks.bind(E);
  E.getPeaks = function (srcId, spp) {
    spp = Math.max(1, Math.round(+spp || 1));
    var s = E.sources.get(srcId);
    if (!s || !s.buffer || spp < BASE || spp % BASE) return origPeaks(srcId, spp);
    var bp = base.get(srcId);
    if (!bp) {
      if (s.buffer.length < 2e6) return origPeaks(srcId, spp);
      computeBase(srcId); return { min: new Float32Array(0), max: new Float32Array(0) };
    }
    var cache = E._peaks.get(srcId); if (!cache) { cache = new Map(); E._peaks.set(srcId, cache); }
    var hit = cache.get(spp); if (hit) return hit;
    var r = spp / BASE, bl = bp.min.length, cnt = Math.ceil(bl / r), mn = new Float32Array(cnt), mx = new Float32Array(cnt);
    for (var i = 0; i < cnt; i++) {
      var lo = Infinity, hi = -Infinity;
      for (var j = i * r, e = Math.min(bl, (i + 1) * r); j < e; j++) { if (bp.min[j] < lo) lo = bp.min[j]; if (bp.max[j] > hi) hi = bp.max[j]; }
      if (lo === Infinity) lo = hi = 0; mn[i] = lo; mx[i] = hi;
    }
    var res = { min: mn, max: mx };
    cache.set(spp, res); while (cache.size > 12) cache.delete(cache.keys().next().value);
    return res;
  };
  var origAddSource = E.addSource.bind(E);
  E.addSource = function (buffer, name) { var id = origAddSource(buffer, name); if (buffer && buffer.length >= 2e6) setTimeout(function () { computeBase(id); }, 0); return id; };

  /* time stretch in the worker instead of on the page */
  E._stretchRegion = function (c, factor, onProgress) {
    var s = E.sources.get(c.srcId); if (!s || !s.buffer) return Promise.resolve(null);
    var b = s.buffer, sr = b.sampleRate, a = clamp(Math.round(c.offset * sr), 0, b.length - 1), e = clamp(Math.round((c.offset + c.length * c.rate) * sr), a + 1, b.length);
    var key = c.srcId + '|' + c.offset + '|' + c.length + '|' + c.rate;
    return pro.run('stretch', channelsOf(b, a, e), sr, { factor: factor }, onProgress).then(function (r) {
      return { srcId: E.addSource(makeBuffer(r.chs, sr), s.name + ' stretched'), key: key };
    });
  };

  /* ================================================================== tools: Move and Select */
  var tool = 'move', R = null, rdrag = null;
  pro.getRange = function () { return R ? { t0: R.t0, t1: R.t1, tracks: R.tracks.slice() } : null; };
  pro.setRange = function (t0, t1, trackIds) { R = t1 > t0 ? { t0: t0, t1: t1, tracks: trackIds || E.project.tracks.map(function (t) { return t.id; }) } : null; V.redraw(); syncTools(); };
  function setTool(t) { tool = t; syncTools(); say(t === 'select' ? 'Select tool: drag across the waveform to select a stretch of time.' : 'Move tool: drag clips to move them, drag on empty space to select time.'); }
  pro.setTool = setTool;
  UI.onDrawLanes = function (c, W, LH) {
    if (!R) return;
    var x0 = V.xOf(R.t0), x1 = V.xOf(R.t1), TH = V.TH;
    E.project.tracks.forEach(function (t, i) {
      if (R.tracks.indexOf(t.id) < 0) return;
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x0, i * TH, x1 - x0, TH - 1);
    });
    c.fillStyle = '#ffffff'; c.fillRect(Math.round(x0), 0, 1, LH); c.fillRect(Math.round(x1), 0, 1, LH);
  };
  function laneIndexAt(y) { var n = E.project.tracks.length; return clamp(Math.floor(y / V.TH), 0, Math.max(0, n - 1)); }
  var lanesW = $('lanesw'), lanes = V.lanes;
  lanesW.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0 || ev.pointerType === 'touch') return;
    var p = V.localXY(ev, lanes), h = V.hit(p.x, p.y);
    if (!h) { if (R) { R = null; V.redraw(); syncTools(); } return; }
    var edge = h.clip && /^(fadeIn|fadeOut|trimL|trimR)$/.test(h.zone);
    if (tool === 'select' && !edge) {
      ev.stopPropagation(); ev.preventDefault();
      rdrag = { x: ev.clientX, y: ev.clientY, t: V.snapT(V.tOf(p.x), ev), li: h.index, moved: false, clip: h.clip, track: h.track };
      try { lanes.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      return;
    }
    if (tool === 'move' && !h.clip) rdrag = { x: ev.clientX, y: ev.clientY, t: V.snapT(V.tOf(p.x), ev), li: h.index, moved: false, passive: true, track: h.track };
    else if (R && !(ev.shiftKey || ev.ctrlKey)) { R = null; syncTools(); }
  }, true);
  window.addEventListener('pointermove', function (ev) {
    if (!rdrag) return;
    if (!rdrag.moved && Math.abs(ev.clientX - rdrag.x) < 4 && Math.abs(ev.clientY - rdrag.y) < 4) return;
    rdrag.moved = true;
    var p = V.localXY(ev, lanes), t = V.snapT(V.tOf(p.x), ev), li = laneIndexAt(p.y), a = Math.min(li, rdrag.li), b = Math.max(li, rdrag.li);
    var ids = E.project.tracks.slice(a, b + 1).map(function (x) { return x.id; });
    R = { t0: Math.max(0, Math.min(t, rdrag.t)), t1: Math.max(t, rdrag.t), tracks: ids };
    say('Selected ' + V.fmtSecs(R.t0) + ' to ' + V.fmtSecs(R.t1) + ' (' + (R.t1 - R.t0).toFixed(3) + ' s)');
    V.redraw();
  });
  window.addEventListener('pointerup', function (ev) {
    if (!rdrag) return;
    var d = rdrag; rdrag = null;
    try { lanes.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    if (d.moved && R && R.t1 - R.t0 < 0.002) R = null;
    if (!d.moved) {
      R = null;
      if (!d.passive) {
        E.seek(d.t); V.updPlayhead(); V.updClock(); V.selectTrack(d.track.id);
        if (d.clip) S.sel = new Set([d.clip.id]); else S.sel.clear();
      }
    } else if (R) { E.seek(R.t0); V.updPlayhead(); V.updClock(); }
    syncTools(); V.redraw();
  });

  /* touch: one finger scrolls, two fingers pinch to zoom */
  var touches = new Map(), pinch = null;
  lanesW.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType !== 'touch') return;
    ev.stopPropagation();
    touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (touches.size === 2) { var pts = Array.from(touches.values()); pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1 }; }
  }, true);
  lanesW.addEventListener('pointermove', function (ev) {
    if (ev.pointerType !== 'touch' || !touches.has(ev.pointerId)) return;
    var prev = touches.get(ev.pointerId); touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (touches.size === 2 && pinch) {
      var pts = Array.from(touches.values()), d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1, r = lanes.getBoundingClientRect();
      V.zoomAt(d / pinch.d, (pts[0].x + pts[1].x) / 2 - r.left); pinch.d = d;
    } else if (touches.size === 1) { var hsEl = $('hs'); hsEl.scrollLeft -= ev.clientX - prev.x; $('vs').scrollTop -= ev.clientY - prev.y; }
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) { lanesW.addEventListener(n, function (ev) { if (ev.pointerType !== 'touch') return; touches.delete(ev.pointerId); if (touches.size < 2) pinch = null; }, true); });
  lanesW.style.touchAction = 'none';

  /* ================================================================== edit helpers */
  function trackOf(id) { return E.findTrack(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* the part of a clip between timeline times a and b, as a new clip object (not added) */
  function cutPiece(c, a, b) {
    var s = Math.max(a, c.start), e = Math.min(b, c.start + c.length);
    if (e - s < 0.0005) return null;
    var n = clone(c), dl = s - c.start, dr = (c.start + c.length) - e;
    n.start = s; n.length = e - s;
    if (c.kind === 'midi') n.notes = (c.notes || []).filter(function (x) { return x.t + x.d > dl && x.t < dl + n.length; }).map(function (x) { var t = Math.max(0, x.t - dl); return { t: t, d: Math.min(x.d - Math.max(0, dl - x.t), n.length - t), n: x.n, v: x.v }; });
    else { var rate = c.rate || 1; n.offset = c.reverse ? c.offset + dr * rate : c.offset + dl * rate; n.fadeIn = dl > 0 ? 0 : Math.min(c.fadeIn || 0, n.length); n.fadeOut = dr > 0 ? 0 : Math.min(c.fadeOut || 0, n.length); }
    return n;
  }
  /* removes everything in [a, b) on a track, keeping the parts outside (no commit, call inside a batch) */
  function clearSpan(t, a, b) {
    var keep = [];
    t.clips.forEach(function (c) {
      var ce = c.start + c.length;
      if (ce <= a + 1e-9 || c.start >= b - 1e-9) { keep.push(c); return; }
      var left = c.start < a - 0.0005 ? cutPiece(c, c.start, a) : null, right = ce > b + 0.0005 ? cutPiece(c, b, ce) : null;
      if (left) { left.id = c.id; keep.push(left); }
      if (right) { right.id = AM.uid('c'); keep.push(right); }
    });
    t.clips = keep;
  }
  function shiftAfter(t, from, d) { t.clips.forEach(function (c) { if (c.start >= from - 1e-9) c.start = Math.max(0, c.start + d); }); }
  function splitAtTime(t, at) {
    var out = [];
    t.clips.forEach(function (c) {
      if (at > c.start + 0.0005 && at < c.start + c.length - 0.0005) { var l = cutPiece(c, c.start, at), r = cutPiece(c, at, c.start + c.length); l.id = c.id; r.id = AM.uid('c'); out.push(l, r); }
      else out.push(c);
    });
    t.clips = out;
  }
  function edit(label, fn) { var r; E.batch(label, function () { r = fn(); E._batchDirty = true; }); V.redraw(); return r; }
  /* the parts to work on: the time selection, or else the selected clips */
  function regions(audioOnly) {
    var out = [];
    if (R) R.tracks.forEach(function (id) { var t = trackOf(id); if (t && (!audioOnly || t.type === 'audio')) out.push({ track: t, t0: R.t0, t1: R.t1 }); });
    else S.sel.forEach(function (id) { var f = E.findClip(id); if (f && (!audioOnly || f.clip.kind === 'audio')) out.push({ track: f.track, t0: f.clip.start, t1: f.clip.start + f.clip.length, clip: f.clip }); });
    return out;
  }

  /* ================================================================== clipboard */
  var clip = null;
  pro.copy = function () {
    if (!R) {
      if (!S.sel.size) { toast('Select a stretch of time or a clip first'); return false; }
      var cs = []; S.sel.forEach(function (id) { var f = E.findClip(id); if (f) cs.push(f); });
      var t0 = Math.min.apply(null, cs.map(function (f) { return f.clip.start; })), t1 = Math.max.apply(null, cs.map(function (f) { return f.clip.start + f.clip.length; }));
      var order = E.project.tracks.map(function (t) { return t.id; }), by = {};
      cs.forEach(function (f) { (by[f.track.id] = by[f.track.id] || []).push(f.clip); });
      var ids = order.filter(function (id) { return by[id]; });
      clip = { len: t1 - t0, tracks: ids.map(function (id) { var t = trackOf(id); return { type: t.type, name: t.name, clips: by[id].map(function (c) { var n = clone(c); n.start -= t0; return n; }) }; }) };
    } else {
      clip = { len: R.t1 - R.t0, tracks: R.tracks.map(trackOf).filter(Boolean).map(function (t) {
        return { type: t.type, name: t.name, clips: t.clips.filter(function (c) { return !c.mute; }).map(function (c) { var n = cutPiece(c, R.t0, R.t1); if (n) n.start -= R.t0; return n; }).filter(Boolean) };
      }) };
    }
    say('Copied ' + clip.len.toFixed(2) + ' s.');
    return true;
  };
  pro.del = function (ripple) {
    if (!R) { cmd.del(); return; }
    var r = R, len = r.t1 - r.t0;
    edit(ripple ? 'Delete' : 'Silence', function () { r.tracks.forEach(function (id) { var t = trackOf(id); if (!t) return; clearSpan(t, r.t0, r.t1); if (ripple) shiftAfter(t, r.t1, -len); }); });
    if (ripple) { R = null; syncTools(); }
    say(ripple ? 'Deleted ' + len.toFixed(2) + ' s and closed the gap.' : 'Silenced ' + len.toFixed(2) + ' s.');
  };
  pro.cut = function () { if (pro.copy()) { if (R) pro.del(true); else cmd.del(); } };
  pro.paste = function () {
    if (!clip || !clip.tracks.length) { toast('Nothing to paste. Copy something first.'); return; }
    var at = R ? R.t0 : E.time, ts = E.project.tracks, sel = trackOf(S.selTrack);
    var first = R ? Math.max(0, ts.findIndex(function (t) { return t.id === R.tracks[0]; })) : sel ? ts.indexOf(sel) : 0;
    var made = [];
    edit('Paste', function () {
      if (R) { var r = R; r.tracks.forEach(function (id) { var t = trackOf(id); if (t) { clearSpan(t, r.t0, r.t1); shiftAfter(t, r.t1, -(r.t1 - r.t0)); } }); }
      clip.tracks.forEach(function (ct, i) {
        var t = E.project.tracks[first + i];
        if (!t || t.type !== ct.type) t = E.addTrack({ type: ct.type, name: ct.name + ' copy', index: first + i });
        splitAtTime(t, at); shiftAfter(t, at, clip.len);
        ct.clips.forEach(function (c) { var n = clone(c); n.id = AM.uid('c'); n.start = at + c.start; t.clips.push(n); made.push(n.id); });
      });
    });
    R = { t0: at, t1: at + clip.len, tracks: E.project.tracks.slice(first, first + clip.tracks.length).map(function (t) { return t.id; }) };
    S.sel = new Set(made); syncTools(); V.redraw();
    say('Pasted ' + clip.len.toFixed(2) + ' s at ' + V.fmtSecs(at) + '.');
  };
  pro.crop = function () {
    if (!R) { toast('Select a stretch of time first'); return; }
    var r = R;
    edit('Trim to selection', function () { r.tracks.forEach(function (id) { var t = trackOf(id); if (!t) return; clearSpan(t, 0, r.t0); clearSpan(t, r.t1, 1e9); }); });
    say('Kept only the selection.');
  };
  pro.splitRange = function () {
    if (!R) { cmd.split(); return; }
    var r = R;
    edit('Split', function () { r.tracks.forEach(function (id) { var t = trackOf(id); if (t) { splitAtTime(t, r.t0); splitAtTime(t, r.t1); } }); });
    say('Split at both edges of the selection.');
  };
  pro.selectAll = function () {
    cmd.selectAll();
    var d = E.duration(); if (d > 0) { R = { t0: 0, t1: d, tracks: E.project.tracks.map(function (t) { return t.id; }) }; syncTools(); V.redraw(); }
  };

  /* ================================================================== automatic crossfades */
  function crossfade(t) {
    var cs = t.clips.filter(function (c) { return c.kind === 'audio' && !c.mute; }).sort(function (a, b) { return a.start - b.start; });
    cs.forEach(function (c) {
      if (c.autoXf) { if (c.autoXf.i && Math.abs(c.fadeIn - c.autoXf.i) < 1e-6) c.fadeIn = 0; if (c.autoXf.o && Math.abs(c.fadeOut - c.autoXf.o) < 1e-6) c.fadeOut = 0; delete c.autoXf; }
    });
    for (var i = 0; i < cs.length; i++) for (var j = i + 1; j < cs.length; j++) {
      var a = cs[i], b = cs[j], ov = a.start + a.length - b.start;
      if (ov <= 0.002 || b.start + b.length <= a.start + a.length) continue;
      ov = Math.min(ov, a.length, b.length);
      if (ov > a.fadeOut) { a.fadeOut = ov; a.autoXf = Object.assign(a.autoXf || {}, { o: ov }); }
      if (ov > b.fadeIn) { b.fadeIn = ov; b.autoXf = Object.assign(b.autoXf || {}, { i: ov }); }
    }
  }
  pro.crossfade = crossfade;
  var origMove = E.moveClip.bind(E);
  E.moveClip = function (clipId, trackId, start) {
    var before = E.findClip(clipId), r;
    E.batch('Move clip', function () {
      r = origMove(clipId, trackId, start);
      var after = E.findClip(clipId);
      if (after) crossfade(after.track);
      if (before && after && before.track !== after.track) crossfade(before.track);
      E._batchDirty = true;
    });
    return r;
  };

  /* ================================================================== offline processing of a selection */
  /* renders one track between t0 and t1 with only the given plugins (no other plugins, unity volume and pan) */
  function renderDry(trackId, t0, t1, fx) {
    var p = E.project, t = trackOf(trackId);
    var save = { mfx: p.master.fx, mg: p.master.gain, fx: t.fx, g: t.gain, pan: t.pan, mute: t.mute, solo: p.tracks.map(function (x) { return x.solo; }) };
    p.master.fx = []; p.master.gain = 1; t.fx = fx || []; t.gain = 1; t.pan = 0; t.mute = false; p.tracks.forEach(function (x) { x.solo = false; });
    var restore = function () { p.master.fx = save.mfx; p.master.gain = save.mg; t.fx = save.fx; t.gain = save.g; t.pan = save.pan; t.mute = save.mute; p.tracks.forEach(function (x, i) { x.solo = save.solo[i]; }); };
    /* the render reads the project while it builds its graph, so the settings are put back when it has finished */
    return Promise.resolve().then(function () { return E.render({ start: t0, end: t1, tracks: [trackId] }); })
      .then(function (b) { restore(); return b; }, function (e) { restore(); throw e; });
  }
  pro.renderDry = renderDry;
  var working = false;
  /* opts: { label, fx: [fx], fn(chs, sr, region) -> Promise<chs>, note } */
  pro.process = function (opts) {
    if (working) return Promise.resolve(false);
    var regs = regions(true);
    if (!regs.length) { toast('Select a stretch of time (Select tool) or an audio clip first'); return Promise.resolve(false); }
    working = true; E.ensure();
    V.busyDlg(opts.label, 'Working...', 'This runs in the background. Undo brings the original back.');
    var results = [];
    return regs.reduce(function (pr, g, i) {
      return pr.then(function () {
        V.busyDlg(opts.label, 'Working on ' + (regs.length > 1 ? 'part ' + (i + 1) + ' of ' + regs.length : g.track.name) + '...', '');
        return renderDry(g.track.id, g.t0, g.t1, opts.fx).then(function (buf) {
          var chs = channelsOf(buf), sr = buf.sampleRate;
          return Promise.resolve(opts.fn ? opts.fn(chs, sr, g) : chs).then(function (out) { results.push({ g: g, chs: out, sr: sr }); });
        });
      });
    }, Promise.resolve()).then(function () {
      edit(opts.label, function () {
        results.forEach(function (r) {
          var t = r.g.track, len = r.chs[0].length / r.sr, nm = (r.g.clip && r.g.clip.name) || t.name;
          var srcId = E.addSource(makeBuffer(r.chs, r.sr), nm + ' ' + opts.label.toLowerCase());
          clearSpan(t, r.g.t0, r.g.t1);
          var c = { id: AM.uid('c'), kind: 'audio', srcId: srcId, name: nm, start: r.g.t0, offset: 0, length: len, gain: 1, fadeIn: 0, fadeOut: 0, reverse: false, rate: 1 };
          t.clips.push(c);
          if (r.g.clip && S.sel.has(r.g.clip.id)) { S.sel.delete(r.g.clip.id); S.sel.add(c.id); }
        });
      });
      V.closeDlg($('dlg-busy')); working = false;
      say(opts.note || (opts.label + ' done. Undo (Ctrl+Z) brings the original back.'));
      return true;
    }).catch(function (e) { working = false; console.error(e); V.busyDlg(opts.label, 'This did not work.', String(e && e.message || e), true); return false; });
  };
  function peakOf(chs) { var p = 0; chs.forEach(function (x) { for (var i = 0; i < x.length; i++) { var a = x[i] < 0 ? -x[i] : x[i]; if (a > p) p = a; } }); return p; }
  pro.fx = {
    gain: function (db) { var g = Math.pow(10, db / 20); return pro.process({ label: 'Gain', fn: function (chs) { chs.forEach(function (x) { for (var i = 0; i < x.length; i++) x[i] *= g; }); return chs; } }); },
    normalize: function (db) { db = db == null ? -1 : db; return pro.process({ label: 'Normalize', fn: function (chs) { var p = peakOf(chs); if (p < 1e-6) return chs; var g = Math.pow(10, db / 20) / p; chs.forEach(function (x) { for (var i = 0; i < x.length; i++) x[i] *= g; }); return chs; } }); },
    fadeIn: function () { return pro.process({ label: 'Fade in', fn: function (chs) { chs.forEach(function (x) { var n = x.length; for (var i = 0; i < n; i++) x[i] *= i / n; }); return chs; } }); },
    fadeOut: function () { return pro.process({ label: 'Fade out', fn: function (chs) { chs.forEach(function (x) { var n = x.length; for (var i = 0; i < n; i++) x[i] *= (n - i) / n; }); return chs; } }); },
    reverse: function () { return pro.process({ label: 'Reverse', fn: function (chs) { chs.forEach(function (x) { x.reverse(); }); return chs; } }); },
    pitch: function (semis) { return pro.process({ label: 'Pitch shift', fn: function (chs, sr) { return pro.run('pitch', chs, sr, { semitones: semis }, function (p) { V.busyDlg('Pitch shift', 'Shifting the pitch... ' + Math.round(p * 100) + '%', ''); }).then(function (r) { return r.chs; }); } }); },
    noise: function () { return pro.process({ label: 'Noise reduction', fn: function (chs, sr) { return pro.run('denoise', chs, sr, { reduce: 14 }, function (p) { V.busyDlg('Noise reduction', 'Reducing noise... ' + Math.round(p * 100) + '%', ''); }).then(function (r) { return r.chs; }); } }); },
    plugin: function (type, params) { var d = AM.FX[type]; return pro.process({ label: d ? d.name : 'Effect', fx: [{ id: AM.uid('f'), type: type, on: true, params: params || {} }] }); }
  };
  /* noise sample for the Noise reduction plugin: the selection on that track, or the first half second of the selected clip */
  pro.noiseRegion = function (trackId) {
    var t = trackOf(trackId) || trackOf(S.selTrack); if (!t) return Promise.resolve(null);
    var a, b;
    if (R && R.tracks.indexOf(t.id) >= 0) { a = R.t0; b = R.t1; }
    else { var c = t.clips.filter(function (x) { return S.sel.has(x.id); })[0]; if (!c) return Promise.resolve(null); a = c.start; b = c.start + Math.min(0.5, c.length); }
    return renderDry(t.id, a, b, []).then(function (buf) { return channelsOf(buf); });
  };

  /* ================================================================== small dialogs */
  function dialog(id, title, bodyHtml, okLabel) {
    var d = $(id);
    if (!d) {
      d = document.createElement('dialog'); d.id = id;
      d.innerHTML = '<div class="dlg"><div class="dt"><span class="ttl"></span><span class="sp"></span><button class="ib flat" type="button" data-close aria-label="Close">' + V.ic('x') + '</button></div><div class="dbody"></div><div class="dfoot"><button class="b" type="button" data-close>Cancel</button><button class="b pri" type="button" data-ok></button></div></div>';
      document.body.appendChild(d);
    }
    d.querySelector('.ttl').textContent = title; d.querySelector('.dbody').innerHTML = bodyHtml; d.querySelector('[data-ok]').textContent = okLabel || 'Apply';
    return d;
  }
  function askNumber(title, label, value, min, max, step, help, okLabel) {
    return new Promise(function (res) {
      var d = dialog('dlg-pro-num', title, '<div class="f"><label for="pn-v">' + esc(label) + '</label><input type="number" id="pn-v" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"></div><p class="help">' + esc(help || '') + '</p>', okLabel);
      var inp = d.querySelector('#pn-v'), done = false;
      var ok = function () { var v = parseFloat(inp.value); if (!isFinite(v)) return; done = true; V.closeDlg(d); res(clamp(v, min, max)); };
      d.querySelector('[data-ok]').onclick = ok;
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
      d.onclose = function () { if (!done) res(null); };
      V.openDlg(d); inp.focus(); inp.select();
    });
  }
  pro.askGain = function () { askNumber('Gain', 'Change the volume by (dB)', 3, -48, 48, 0.5, 'Positive makes it louder, negative quieter.').then(function (v) { if (v != null && v !== 0) pro.fx.gain(v); }); };
  pro.askPitch = function () { askNumber('Pitch shift', 'Semitones (12 is one octave)', 2, -12, 12, 0.5, 'The length stays the same. Small shifts sound the most natural.').then(function (v) { if (v) pro.fx.pitch(v); }); };
  pro.askClipGain = function (c) {
    var cur = c.gain > 0 ? 20 * Math.log10(c.gain) : -60;
    askNumber('Clip gain', 'Clip volume (dB)', cur.toFixed(1), -60, 24, 0.5, 'Changes only this clip. The waveform shows the new level.', 'Set').then(function (v) { if (v != null) { E.updateClip(c.id, { gain: v <= -60 ? 0 : Math.pow(10, v / 20) }); say('Clip gain set to ' + V.fmtDb(v) + '.'); } });
  };

  /* effect window: any plugin applied to the selection, with a preview of the first seconds */
  var prevSrc = null;
  function stopPreview() { if (prevSrc) { try { prevSrc.stop(); } catch (e) { /* stopped */ } prevSrc = null; } }
  pro.openEffect = function (type) {
    var def = AM.FX[type]; if (!def) return;
    if (!regions(true).length) { toast('Select a stretch of time (Select tool) or an audio clip first'); return; }
    var params = AM.pluginKit ? AM.pluginKit.defaults(type) : {};
    var d = dialog('dlg-pro-fx', def.name, '<p class="help">Set it up, press Preview to hear the first seconds, then Apply. The plugin is baked into the selected audio.</p><div class="unit"><div class="ub"></div></div><div class="row" style="display:flex;gap:8px;margin-top:10px"><button class="b" type="button" data-prev>Preview</button><button class="b" type="button" data-stop>Stop</button></div>', 'Apply');
    d.classList.add('wide');
    var body = d.querySelector('.ub');
    def.params.forEach(function (p) { body.appendChild(V.paramRow(p, params[p.key], function (k, v) { params[k] = v; })); });
    if (typeof def.ui === 'function') { var fake = { id: 'preview', type: type, params: params }; try { def.ui(body, { fx: fake, target: S.selTrack, engine: E, set: function (o) { Object.assign(params, o); }, toast: toast }); } catch (e) { console.error(e); } }
    d.querySelector('[data-prev]').onclick = function () {
      var g = regions(true)[0]; stopPreview();
      renderDry(g.track.id, g.t0, Math.min(g.t1, g.t0 + 8), [{ id: 'pv', type: type, on: true, params: params }]).then(function (buf) {
        var ctx = E.ensure(), s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start(); prevSrc = s;
      }).catch(function (e) { toast(String(e && e.message || e), true); });
    };
    d.querySelector('[data-stop]').onclick = stopPreview;
    d.querySelector('[data-ok]').onclick = function () { stopPreview(); V.closeDlg(d); pro.fx.plugin(type, Object.assign({}, params)); };
    d.onclose = stopPreview;
    V.openDlg(d);
  };

  /* bake a track's plugins into its audio (render the track) */
  pro.bakeTrack = function (trackId) {
    var t = trackOf(trackId); if (!t || t.type !== 'audio') { toast('Pick an audio track first'); return; }
    var cs = t.clips.filter(function (c) { return !c.mute; }); if (!cs.length) { toast('This track has no audio'); return; }
    var a = Math.min.apply(null, cs.map(function (c) { return c.start; })), b = Math.max.apply(null, cs.map(function (c) { return c.start + c.length; })) + 2;
    V.busyDlg('Apply plugins', 'Rendering "' + t.name + '" with its plugins...', '');
    renderDry(t.id, a, b, t.fx).then(function (buf) {
      edit('Apply plugins', function () {
        var srcId = E.addSource(buf, t.name + ' rendered');
        t.clips = [{ id: AM.uid('c'), kind: 'audio', srcId: srcId, name: t.name + ' (with plugins)', start: a, offset: 0, length: buf.duration, gain: 1, fadeIn: 0, fadeOut: 0, reverse: false, rate: 1 }];
        t.fx = [];
      });
      V.closeDlg($('dlg-busy')); say('Plugins applied to "' + t.name + '". The plugin list is now empty. Undo brings it back.');
    }).catch(function (e) { V.busyDlg('Apply plugins', 'This did not work.', String(e && e.message || e), true); });
  };

  /* ================================================================== takes */
  function overlapping(t, c) { return t.clips.filter(function (x) { return x !== c && x.kind === 'audio' && x.start < c.start + c.length - 0.05 && x.start + x.length > c.start + 0.05; }); }
  pro.useTake = function (clipId) {
    var f = E.findClip(clipId); if (!f) return;
    edit('Choose take', function () { overlapping(f.track, f.clip).forEach(function (x) { x.mute = true; }); f.clip.mute = false; crossfade(f.track); });
    say('Using "' + f.clip.name + '".');
  };
  pro.toggleClipMute = function (clipId) { var f = E.findClip(clipId); if (!f) return; edit(f.clip.mute ? 'Activate clip' : 'Deactivate clip', function () { f.clip.mute = !f.clip.mute; }); };

  /* ================================================================== recording: count-in, punch, input meter, monitoring */
  var countIn = !!store('am_countin'), punch = false, punchSpan = null, inMeter = null;
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  E.monitor = !!store('am_monitor');
  function barSec() { var p = E.project; return 60 / p.bpm * (p.sig[0] || 4); }
  function clicks(n) {
    var ctx = E.ensure(); if (!ctx) return Promise.resolve();
    var spb = 60 / E.project.bpm, t0 = ctx.currentTime + 0.08;
    for (var i = 0; i < n; i++) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * spb;
      o.frequency.value = i === 0 ? 1600 : 1000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.08);
    }
    return new Promise(function (r) { setTimeout(r, (0.08 + n * spb) * 1000 - 40); });
  }
  var origRecord = E.record.bind(E);
  E.record = function (opts) {
    opts = opts || {};
    if (E._rec) return origRecord(opts);
    var span = null;
    if (punch) {
      var l = E.project.loop;
      span = R ? { a: R.t0, b: R.t1 } : (l && l.on ? { a: l.start, b: l.end } : null);
      if (!span) { toast('Punch in needs a time selection or the loop region. Recording normally.'); }
      else { E.seek(Math.max(0, span.a - barSec())); if (R && !opts.trackId) { var t = trackOf(R.tracks[0]); if (t && t.type === 'audio') opts = Object.assign({}, opts, { trackId: t.id }); } }
    }
    var pre = countIn && !span ? (say('Count in...'), clicks(E.project.sig[0] || 4)) : Promise.resolve();
    return pre.then(function () { return origRecord(opts); }).then(function (r) {
      punchSpan = span;
      startInMeter();
      if (span) watchPunch(span);
      return r;
    });
  };
  function watchPunch(span) {
    (function w() { if (!E._rec) return; if (E.time >= span.b + 0.05) { E.stop(); return; } setTimeout(w, 30); })();
  }
  E.on('record', function (a) {
    if (a && a.on) return;
    stopInMeter();
    var c = a && a.clip, span = punchSpan; punchSpan = null;
    if (!c) return;
    var f = E.findClip(c.id); if (!f) return;
    var before = E._undo.length;
    edit('Record', function () {
      var cl = f.clip;
      if (span) {
        var piece = cutPiece(cl, span.a, span.b);
        if (piece) { piece.id = cl.id; piece.fadeIn = Math.min(0.01, piece.length / 4); piece.fadeOut = Math.min(0.01, piece.length / 4); Object.assign(cl, piece); }
      }
      var ov = overlapping(f.track, cl);
      if (ov.length) {
        var n = f.track.clips.filter(function (x) { return x.kind === 'audio'; }).length;
        cl.name = f.track.name + ' take ' + n;
        /* punch: the old audio under the new part is cut out; a normal take mutes the older ones */
        if (span) { clearSpanExcept(f.track, span.a, span.b, cl); } else ov.forEach(function (x) { x.mute = true; });
      }
      crossfade(f.track);
    });
    if (E._undo.length === before + 1 && before > 0) E._undo.splice(before, 1); /* one undo step for the whole recording */
    if (span) say('Punched in from ' + V.fmtSecs(span.a) + ' to ' + V.fmtSecs(span.b) + '.');
    else if (overlapping(f.track, f.clip).length) say('New take recorded. Older takes are kept, right click the clip and choose a take.');
  });
  function clearSpanExcept(t, a, b, keep) {
    var others = t.clips.filter(function (x) { return x !== keep; });
    var tmp = { clips: others }; clearSpan(tmp, a, b);
    t.clips = tmp.clips.concat([keep]);
  }
  function startInMeter() {
    stopInMeter();
    var rec = E._rec; if (!rec || !rec.srcNode) return;
    try {
      var an = E.ctx.createAnalyser(); an.fftSize = 1024; rec.srcNode.connect(an);
      var me = inMeter = { an: an, buf: new Float32Array(1024), on: true, hold: -Infinity };
      (function loop() { if (!me.on) return; var db = levelOf(me.an, me.buf); me.hold = Math.max(db, me.hold - 0.4); showIn(me.hold); requestAnimationFrame(loop); })();
    } catch (e) { inMeter = null; }
  }
  function stopInMeter() { if (inMeter) { inMeter.on = false; try { inMeter.an.disconnect(); } catch (e) { /* ignore */ } inMeter = null; } showIn(-Infinity); }
  function levelOf(an, buf) { an.getFloatTimeDomainData(buf); var m = 0; for (var i = 0; i < buf.length; i++) { var a = Math.abs(buf[i]); if (a > m) m = a; } return m > 0 ? 20 * Math.log10(m) : -Infinity; }
  function pctOf(db) { return !isFinite(db) ? 0 : clamp((db + 60) / 60 * 100, 0, 100); }
  function showIn(db) {
    var el = $('in-meter'); if (!el) return;
    el.querySelector('i').style.width = pctOf(db) + '%';
    el.classList.toggle('clip', db > -1);
    el.title = 'Input level' + (isFinite(db) ? ' ' + db.toFixed(1) + ' dB' : '');
  }
  pro.inputLevel = function () { return inMeter ? inMeter.hold : -Infinity; };

  /* the record window: live input meter, monitoring, count-in and punch */
  var preview = null;
  function stopPreviewIn() { if (preview) { preview.on = false; try { preview.stream.getTracks().forEach(function (t) { t.stop(); }); preview.src.disconnect(); } catch (e) { /* ignore */ } preview = null; } }
  function startPreviewIn() {
    stopPreviewIn();
    var md = navigator.mediaDevices; if (!md || !md.getUserMedia) return;
    var dev = $('rec-dev').value, audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (dev) audio.deviceId = { exact: dev };
    var me = preview = { on: true };
    md.getUserMedia({ audio: audio }).then(function (stream) {
      if (!me.on) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var ctx = E.ensure(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
      me.stream = stream; me.src = src; me.hold = -Infinity; var buf = new Float32Array(1024), bar = $('rec-meter');
      (function loop() { if (!me.on) return; var db = me.hold = Math.max(levelOf(an, buf), me.hold - 0.4); if (bar) { bar.querySelector('i').style.width = pctOf(db) + '%'; bar.classList.toggle('clip', db > -1); bar.querySelector('b').textContent = isFinite(db) ? db.toFixed(1) + ' dB' : '-inf'; } requestAnimationFrame(loop); })();
    }).catch(function () { var bar = $('rec-meter'); if (bar) bar.querySelector('b').textContent = 'no access'; });
  }
  (function recDialog() {
    var d = $('dlg-rec'); if (!d) return;
    var body = d.querySelector('.dbody');
    var x = document.createElement('div');
    x.innerHTML = '<div class="f"><label>Input level</label><div class="lvl" id="rec-meter"><i></i><b>-inf</b></div><p class="help">Aim for peaks around -12 dB. Red means it is too loud: turn the input down.</p></div>' +
      '<label class="frow"><input type="checkbox" id="rec-mon"> Hear the input while recording (monitoring, use headphones)</label>' +
      '<label class="frow"><input type="checkbox" id="rec-count"> Count in one bar of clicks before recording</label>' +
      '<label class="frow"><input type="checkbox" id="rec-punch"> Punch in: record only inside the time selection or loop, starting one bar early</label>';
    body.insertBefore(x, body.querySelector('#rec-info'));
    $('rec-mon').checked = !!E.monitor; $('rec-count').checked = countIn;
    $('rec-mon').onchange = function () { E.monitor = this.checked; store('am_monitor', E.monitor); };
    $('rec-count').onchange = function () { countIn = this.checked; store('am_countin', countIn); syncTools(); };
    $('rec-punch').onchange = function () { punch = this.checked; syncTools(); };
    $('rec-dev').addEventListener('change', startPreviewIn);
    new MutationObserver(function () { if (d.open) { $('rec-punch').checked = punch; $('rec-count').checked = countIn; setTimeout(startPreviewIn, 300); } else stopPreviewIn(); }).observe(d, { attributes: true, attributeFilter: ['open'] });
  })();

  /* ================================================================== transport additions */
  (function transport() {
    var css = document.createElement('style');
    css.textContent = '.seg{display:inline-flex;border:1px solid var(--line2);border-radius:7px;overflow:hidden}.seg button{border:0;background:var(--p2);color:var(--soft);padding:4px 9px;font-weight:600;font-size:.74rem}.seg button[aria-pressed=true]{background:var(--ink);color:#111}' +
      '.tg2{border:1px solid var(--line2);background:var(--p2);color:var(--soft);border-radius:7px;padding:4px 8px;font-weight:700;font-size:.7rem}.tg2[aria-pressed=true]{background:var(--amber);border-color:var(--amber);color:#1a1200}' +
      '.inm{position:relative;width:70px;height:8px;border-radius:3px;background:#2a2a30;overflow:hidden}.inm i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,var(--ok) 0 60px,var(--amber) 60px 66px,var(--acc) 66px);background-size:70px 100%}.inm.clip{outline:1px solid var(--acc)}' +
      '.lvl{position:relative;height:16px;border-radius:5px;background:#2a2a30;overflow:hidden}.lvl i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,var(--ok) 0 75%,var(--amber) 75% 90%,var(--acc) 90%);background-size:100% 100%}.lvl b{position:absolute;right:6px;top:0;font:600 .7rem/16px ui-monospace,Consolas,monospace;color:var(--ink)}.lvl.clip{outline:1px solid var(--acc)}' +
      '.tlab{font-size:.66rem;color:var(--faint);font-weight:700;letter-spacing:.04em}';
    document.head.appendChild(css);
    var tp = $('transport'), metro = $('t-metro'), snap = $('t-snap');
    var a = document.createElement('span'); a.style.cssText = 'display:inline-flex;gap:4px;align-items:center';
    a.innerHTML = '<button class="tg2" id="t-count" type="button" title="Count in one bar before recording (C)" aria-pressed="false">COUNT</button><button class="tg2" id="t-punch" type="button" title="Punch in: record only inside the time selection or loop (P)" aria-pressed="false">PUNCH</button>';
    metro.parentNode.insertBefore(a, metro.nextSibling);
    var b = document.createElement('span'); b.className = 'seg'; b.id = 't-tool';
    b.innerHTML = '<button type="button" data-tool="move" title="Move tool: drag clips (T switches tools)">Move</button><button type="button" data-tool="select" title="Select tool: drag to select time, like Audacity (T switches tools)">Select</button>';
    snap.parentNode.insertBefore(b, snap);
    var dv = document.createElement('span'); dv.className = 'dv'; snap.parentNode.insertBefore(dv, snap);
    var m = document.createElement('span'); m.style.cssText = 'display:inline-flex;gap:5px;align-items:center';
    m.innerHTML = '<span class="tlab">IN</span><div class="inm" id="in-meter" title="Input level"><i></i></div>';
    var tm = tp.querySelector('.tmeter'); tp.insertBefore(m, tm);
    $('t-count').onclick = function () { countIn = !countIn; store('am_countin', countIn); syncTools(); say(countIn ? 'Count-in on.' : 'Count-in off.'); };
    $('t-punch').onclick = function () { punch = !punch; syncTools(); say(punch ? 'Punch in on: select a stretch of time (or set the loop), then press R.' : 'Punch in off.'); };
    b.querySelectorAll('button').forEach(function (x) { x.onclick = function () { setTool(x.dataset.tool); }; });
  })();
  function syncTools() {
    var tb = $('t-tool'); if (tb) tb.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.tool === tool)); });
    var c = $('t-count'); if (c) c.setAttribute('aria-pressed', String(countIn));
    var p = $('t-punch'); if (p) p.setAttribute('aria-pressed', String(punch));
    lanes.style.cursor = tool === 'select' ? 'text' : '';
  }
  syncTools();

  /* ================================================================== project files */
  var MAGIC = 'AEPROJ01';
  pro.saveProjectFile = function () {
    var p = E.project, used = new Set();
    p.tracks.forEach(function (t) { t.clips.forEach(function (c) { if (c.kind === 'audio' && c.srcId) used.add(c.srcId); }); });
    var srcs = [], parts = [];
    used.forEach(function (id) {
      var s = E.sources.get(id); if (!s || !s.buffer) return;
      var b = s.buffer; srcs.push({ id: id, name: s.name, sampleRate: b.sampleRate, length: b.length, channels: b.numberOfChannels });
      for (var c = 0; c < b.numberOfChannels; c++) parts.push(new Float32Array(b.getChannelData(c)));
    });
    var json = new TextEncoder().encode(JSON.stringify({ app: 'Audio by Evans Large', version: 1, project: p, sources: srcs }));
    var head = new Uint8Array(16); for (var i = 0; i < 8; i++) head[i] = MAGIC.charCodeAt(i);
    var dv = new DataView(head.buffer); dv.setUint32(8, json.length, true);
    var pad = new Uint8Array((4 - ((16 + json.length) % 4)) % 4);
    var blob = new Blob([head, json, pad].concat(parts), { type: 'application/octet-stream' });
    E.download(blob, V.fileBase() + '.aeproj');
    say('Project file saved (' + (blob.size / 1048576).toFixed(1) + ' MB). Open it later with File, Open project file.');
  };
  pro.openProjectFile = function (file) {
    say('Opening "' + file.name + '"...');
    return file.arrayBuffer().then(function (ab) {
      var u8 = new Uint8Array(ab), m = String.fromCharCode.apply(null, u8.subarray(0, 8));
      if (m !== MAGIC) throw new Error('This is not an Audio by Evans Large project file');
      var len = new DataView(ab).getUint32(8, true), meta = JSON.parse(new TextDecoder().decode(u8.subarray(16, 16 + len)));
      var off = 16 + len; off += (4 - (off % 4)) % 4;
      if (E._rec) E.stop();
      if (E.playing) E.pause();
      E.sources.clear(); E._peaks.clear(); E._rev.clear(); base.clear();
      E.ensure();
      meta.sources.forEach(function (s) {
        var chs = []; for (var c = 0; c < s.channels; c++) { chs.push(new Float32Array(ab, off, s.length)); off += s.length * 4; }
        E.sources.set(s.id, { id: s.id, name: s.name, buffer: makeBuffer(chs, s.sampleRate) });
        if (s.length >= 2e6) computeBase(s.id);
      });
      var proj = AM.Engine.normProject(meta.project);
      E.project = proj; E._snap = JSON.stringify(proj); E._undo = []; E._redo = []; E._lastKey = null; E._pos = 0;
      R = null; S.sel.clear(); S.selTrack = null;
      E.emit('change', { reason: 'load' }); E.emit('time', 0);
      setTimeout(function () { cmd.fit(); }, 0);
      say('Opened "' + file.name + '".');
      return true;
    }).catch(function (e) { toast('Could not open the project. ' + (e && e.message || e), true); say('Could not open the project.', true); return false; });
  };
  var fp = document.createElement('input'); fp.type = 'file'; fp.accept = '.aeproj'; fp.hidden = true; fp.id = 'f-proj'; document.body.appendChild(fp);
  fp.addEventListener('change', function () { if (fp.files[0]) pro.openProjectFile(fp.files[0]); fp.value = ''; });
  pro.pickProjectFile = function () { fp.value = ''; fp.click(); };
  window.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f && /\.aeproj$/i.test(f.name)) { e.preventDefault(); e.stopImmediatePropagation(); $('drop').hidden = true; pro.openProjectFile(f); }
  }, true);

  /* ================================================================== menus */
  var fxMenuList = function () {
    var regs = !!(R || S.sel.size), list = [
      { hdr: 'Change the selection' },
      { label: 'Gain...', off: !regs, fn: pro.askGain },
      { label: 'Normalize to -1 dB', off: !regs, fn: function () { pro.fx.normalize(-1); } },
      { label: 'Fade in', off: !regs, fn: pro.fx.fadeIn },
      { label: 'Fade out', off: !regs, fn: pro.fx.fadeOut },
      { label: 'Reverse', off: !regs, fn: pro.fx.reverse },
      { label: 'Silence', key: 'Ctrl+L', off: !R, fn: function () { pro.del(false); } },
      { label: 'Pitch shift...', off: !regs, fn: pro.askPitch },
      { label: 'Reduce noise (automatic)', off: !regs, fn: pro.fx.noise },
      { sep: 1 }, { hdr: 'Apply a plugin to the selection' }
    ];
    Object.keys(AM.FX).forEach(function (k) { list.push({ label: AM.FX[k].name + '...', off: !regs, fn: function () { pro.openEffect(k); } }); });
    list.push({ sep: 1 }, { label: 'Auto edit and master...', fn: function () { var b = $('au-open'); if (b) b.click(); } });
    return list;
  };
  (function effectsButton() {
    var view = document.querySelector('[data-menu="view"]'); if (!view) return;
    var b = document.createElement('button'); b.className = 'mb'; b.type = 'button'; b.id = 'mb-fx'; b.textContent = 'Effects'; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
    view.parentNode.insertBefore(b, view.nextSibling);
    b.addEventListener('click', function () { if (b.getAttribute('aria-expanded') === 'true') { V.closeMenu(); return; } V.menuAt(b, fxMenuList()); });
  })();
  UI.menuExtra = {
    file: function () {
      return [
        { label: 'Open project file...', key: 'Ctrl+O', fn: pro.pickProjectFile },
        { label: 'Save project file...', key: 'Ctrl+Shift+S', fn: pro.saveProjectFile },
        { sep: 1 },
        { label: 'Song details (title, artist, cover)...', fn: function () { if (AM.master) AM.master.editMeta(); } },
        { label: 'Export WAV 24 bit', key: 'Ctrl+Shift+E', fn: function () { V.exportMix('wav24'); } }
      ];
    },
    edit: function () {
      var any = !!(R || S.sel.size);
      return [
        { label: 'Cut', key: 'Ctrl+X', off: !any, fn: pro.cut },
        { label: 'Copy', key: 'Ctrl+C', off: !any, fn: pro.copy },
        { label: 'Paste', key: 'Ctrl+V', off: !clip, fn: pro.paste },
        { label: 'Delete selection and close the gap', key: 'Del', off: !R, fn: function () { pro.del(true); } },
        { label: 'Silence selection', key: 'Ctrl+L', off: !R, fn: function () { pro.del(false); } },
        { label: 'Trim to selection', key: 'Ctrl+T', off: !R, fn: pro.crop },
        { label: 'Split at the selection edges', key: 'S', off: !R, fn: pro.splitRange },
        { label: 'Clear the time selection', key: 'Esc', off: !R, fn: function () { R = null; syncTools(); V.redraw(); } },
        { sep: 1 },
        { label: 'Move tool', key: 'T', check: tool === 'move', fn: function () { setTool('move'); } },
        { label: 'Select tool', key: 'T', check: tool === 'select', fn: function () { setTool('select'); } }
      ];
    },
    track: function () {
      var t = trackOf(S.selTrack);
      return [{ label: 'Apply plugins to this track (render)', off: !t || t.type !== 'audio' || !t.fx.length, fn: function () { pro.bakeTrack(t.id); } }];
    },
    clip: function (t, c) {
      if (c.kind !== 'audio') return [];
      var ov = overlapping(t, c), out = [
        { label: 'Clip gain...', fn: function () { pro.askClipGain(c); } },
        { label: 'Pitch shift...', fn: function () { S.sel = new Set([c.id]); R = null; pro.askPitch(); } },
        { label: 'Reduce noise (automatic)', fn: function () { S.sel = new Set([c.id]); R = null; pro.fx.noise(); } },
        { label: c.mute ? 'Make this clip active' : 'Make this clip inactive (mute)', fn: function () { pro.toggleClipMute(c.id); } }
      ];
      if (ov.length) {
        out.push({ sep: 1 }, { hdr: 'Takes here' });
        [c].concat(ov).sort(function (a, b) { return a.start - b.start; }).forEach(function (x) { out.push({ label: 'Use ' + (x.name || 'take'), check: !x.mute && ov.concat([c]).filter(function (y) { return !y.mute; }).length === 1, fn: function () { pro.useTake(x.id); } }); });
      }
      return out;
    },
    view: function () { return [{ label: 'Effects menu', fn: function () { V.menuAt($('mb-fx'), fxMenuList()); } }]; }
  };

  /* ================================================================== keyboard (runs before the main shortcuts) */
  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    if (V.anyDialogOpen() || !$('gate').hidden) return;
    var k = e.key || '', lower = k.toLowerCase(), ctrl = e.ctrlKey || e.metaKey, done = true;
    if (V.isTyping(e.target)) return;
    if (S.area === 'piano' || S.area === 'spectral') { if (!(ctrl && (lower === 'o' || (lower === 's' && e.shiftKey)))) return; }
    if (ctrl && e.shiftKey && lower === 's') pro.saveProjectFile();
    else if (ctrl && e.shiftKey && lower === 'e') V.exportMix('wav24');
    else if (ctrl && lower === 'o') pro.pickProjectFile();
    else if (ctrl && lower === 'x') pro.cut();
    else if (ctrl && lower === 'c') pro.copy();
    else if (ctrl && lower === 'v') pro.paste();
    else if (ctrl && lower === 't') pro.crop();
    else if (ctrl && lower === 'l') { if (R) pro.del(false); else done = false; }
    else if (ctrl && lower === 'a') pro.selectAll();
    else if (ctrl || e.altKey) done = false;
    else if ((k === 'Delete' || k === 'Backspace') && R) pro.del(true);
    else if (lower === 's' && R) pro.splitRange();
    else if (k === 'Escape' && R) { R = null; syncTools(); V.redraw(); }
    else if (lower === 't') setTool(tool === 'move' ? 'select' : 'move');
    else if (lower === 'f') cmd.fit();
    else if (lower === 'c') $('t-count').click();
    else if (lower === 'p') $('t-punch').click();
    else done = false;
    if (done) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  /* plain mouse wheel over the ruler zooms, like Audacity's ruler */
  $('ruler').addEventListener('wheel', function (ev) { if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.deltaX) return; ev.preventDefault(); ev.stopImmediatePropagation(); var r = this.getBoundingClientRect(); V.zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, ev.clientX - r.left); }, { passive: false, capture: true });

  /* the shortcut list gets the new keys */
  (function keysTable() {
    var tb = document.querySelector('#dlg-keys tbody'); if (!tb) return;
    [['Ctrl + X, C, V', 'Cut, copy and paste (time selection or clips)'], ['Delete', 'With a time selection: delete it and close the gap'], ['Ctrl + L', 'Silence the time selection'],
      ['Ctrl + T', 'Trim to the time selection'], ['S', 'Split at the playhead, or at both edges of a time selection'], ['T', 'Switch between the Move and Select tools'],
      ['Esc', 'Clear the time selection'], ['F', 'Fit the whole project'], ['C', 'Count-in on or off'], ['P', 'Punch in on or off'], ['Ctrl + O', 'Open a project file'],
      ['Ctrl + Shift + S', 'Save the project as one file'], ['Ctrl + Shift + E', 'Export WAV 24 bit'], ['Mouse wheel on the ruler', 'Zoom'], ['Two fingers (touch)', 'Pinch to zoom, drag to scroll']]
      .forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td>'; tb.appendChild(tr); });
  })();

  /* ================================================================== desktop app and website differences */
  (function where() {
    var back = document.querySelector('header.top .back'), contact = $('contact');
    if (DESKTOP) {
      if (back) back.hidden = true;
      if (contact) { contact.href = 'https://evansademilua.vercel.app/tools/second-screen-presenter/contact/'; }
      var h1 = document.querySelector('header.top h1'); if (h1) h1.textContent = 'Audio by Evans Large';
      document.title = 'Audio by Evans Large';
    } else {
      var head = document.querySelector('header.top'), sp = head && head.querySelector('.sp');
      if (head) { var a = document.createElement('a'); a.className = 'b sm'; a.href = '/tools/audio-mastering/#ga-audio'; a.textContent = 'Get the desktop app'; a.title = 'The full studio as an app for Windows and Mac: faster, works offline'; a.style.marginRight = '6px'; head.insertBefore(a, sp ? sp.nextSibling : null); }
    }
  })();

  pro.ready = true;
})();
