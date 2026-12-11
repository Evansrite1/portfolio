/* Games kit: the shared frame for every game on /tools/games/.
   It gives each game a score bar, a stage (canvas or plain HTML), start, pause and game over screens,
   full screen play on phones (Fullscreen API, with a fixed full-page fallback), sound effects made with Web Audio,
   a mute button, a best score kept in localStorage, swipe and keyboard helpers, light and dark colours, and offline play. */
(function () {
  'use strict';
  if (window.GK) return;
  var d = document, html = d.documentElement;

  if (!d.querySelector('link[href*="games/kit.css"]')) {
    var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = '/tools/games/kit.css'; d.head.appendChild(l);
  }

  /* ---------- storage ---------- */
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  /* ---------- sound ---------- */
  var ac = null, master = null, muted = lsGet('gk.mute', '0') === '1', noiseBuf = null;
  function audio() {
    if (muted) return null;
    if (!ac) {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      try { ac = new A(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
    return ac;
  }
  /* tone(frequency, seconds, { type, vol, to (slide to this frequency), delay }) */
  function tone(f, dur, o) {
    o = o || {}; var c = audio(); if (!c) return;
    var t = c.currentTime + (o.delay || 0), osc = c.createOscillator(), g = c.createGain(), v = o.vol == null ? 0.18 : o.vol;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  /* noise(seconds, { vol, freq (band centre), q, delay }) for hits, whooshes and crashes */
  function noise(dur, o) {
    o = o || {}; var c = audio(); if (!c) return;
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var ch = noiseBuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (o.delay || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = o.freq || 1200; f.Q.value = o.q || 0.8;
    g.gain.setValueAtTime(o.vol == null ? 0.25 : o.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + dur + 0.05);
  }
  /* notes([[freq, seconds], ...], { type, vol, gap }) plays them one after another */
  function notes(list, o) { o = o || {}; var at = 0; list.forEach(function (n) { tone(n[0], n[1], { type: o.type || 'triangle', vol: o.vol, delay: at }); at += n[1] * (o.gap || 0.8); }); }
  var sfx = { tone: tone, noise: noise, notes: notes, buzz: function () { if (navigator.vibrate && !muted) { try { navigator.vibrate(18); } catch (e) { /* ignore */ } } } };
  ['pointerdown', 'keydown'].forEach(function (ev) { d.addEventListener(ev, function () { if (!muted && ac && ac.state === 'suspended') ac.resume(); }, { passive: true }); });

  /* ---------- icons ---------- */
  var I = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var ICON = {
    pause: I('<path d="M9 5v14M15 5v14"/>'),
    play: I('<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>'),
    on: I('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
    off: I('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    full: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    again: I('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>')
  };

  /* ---------- theme colours ---------- */
  function isDark() { var t = html.getAttribute('data-theme'); if (t) return t === 'dark'; return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function themeColors() {
    var cs = getComputedStyle(d.body), g = function (n, f) { return (cs.getPropertyValue(n) || '').trim() || f; };
    return { dark: isDark(), paper: g('--paper', '#f7f4ef'), raised: g('--raised', '#fff'), ink: g('--ink', '#1b1714'), soft: g('--soft', '#4b443d'), faint: g('--faint', '#7b7269'), line: g('--line', '#e7e0d6'), line2: g('--line2', '#d2c8bb'), a: g('--a', '#ff5b52') };
  }
  var themeSubs = [];
  function onTheme(fn) { themeSubs.push(fn); }
  function fireTheme() { themeSubs.forEach(function (fn) { try { fn(themeColors()); } catch (e) { /* ignore */ } }); }
  new MutationObserver(fireTheme).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.matchMedia) { var mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', fireTheme); }

  /* ---------- full screen ---------- */
  function fsEl() { return d.fullscreenElement || d.webkitFullscreenElement || null; }
  function fsReq(el) {
    var f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return Promise.reject(new Error('no fullscreen'));
    try { var r = f.call(el, { navigationUI: 'hide' }); return r && r.then ? r : Promise.resolve(); } catch (e) { return Promise.reject(e); }
  }
  function fsExit() { var f = d.exitFullscreen || d.webkitExitFullscreen; if (f && fsEl()) { try { var r = f.call(d); if (r && r.catch) r.catch(function () {}); } catch (e) { /* ignore */ } } }
  function isPhone() {
    var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    return coarse && Math.min(screen.width || innerWidth, screen.height || innerHeight) < 820;
  }

  /* ---------- swipe ---------- */
  /* swipe(el, cb(dir), { min: pixels, repeat: true lets one finger turn many times in one drag }) */
  function swipe(el, cb, o) {
    o = o || {}; var min = o.min || 22, sx = 0, sy = 0, id = null, fired = false;
    el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && !o.mouse) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; fired = false; }, { passive: true });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
      if (fired && !o.repeat) return;
      cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), e);
      fired = true; sx = e.clientX; sy = e.clientY;
    }, { passive: true });
    var end = function (e) { if (e.pointerId === id) id = null; };
    el.addEventListener('pointerup', end, { passive: true }); el.addEventListener('pointercancel', end, { passive: true });
  }
  var KEYDIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  function typing() { var t = d.activeElement; return !!t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable); }

  /* ---------- offline ---------- */
  function offline() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* offline play is a bonus */ }); });
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- the game frame ----------
     opts: root (element), key (storage name), title, canvas (true for a canvas stage), ratio (stage width / height when not full screen),
     score ('Score'), best { key, label, lower (true when a smaller number is better), format(n) }, stats [{ id, label }],
     intro { title, text, button }, settings [{ key, label, options [[value, text]], def }], hint (one line under the stage),
     pause (false hides the pause button), autoFull (false: do not go full screen on phones when play starts), offline (false to skip),
     onStart(), onPause(), onResume(), onResize(w, h, dpr), onSetting(key, value), onExit() */
  function create(opts) {
    var root = opts.root, key = opts.key, bestCfg = opts.best || {}, bestKey = bestCfg.key || ('gk.' + key + '.best');
    var lower = !!bestCfg.lower, fmt = bestCfg.format || function (n) { return String(n); };
    var best = Number(lsGet(bestKey, lower ? '0' : '0')) || 0;
    var setVals = {}; try { setVals = JSON.parse(lsGet('gk.' + key + '.opt', '{}')) || {}; } catch (e) { setVals = {}; }
    (opts.settings || []).forEach(function (s) { if (!s.options.some(function (o) { return String(o[0]) === String(setVals[s.key]); })) setVals[s.key] = s.def; });

    var g = { state: 'idle', score: 0, best: best, sfx: sfx, W: 0, H: 0, dpr: 1, ctx: null, canvas: null, full: false };
    var box = d.createElement('section'); box.className = 'gk'; box.setAttribute('data-state', 'idle'); box.setAttribute('aria-label', opts.title || 'Game');
    if (opts.ratio) box.style.setProperty('--gk-ratio', String(opts.ratio));
    var stats = '<div class="gk-stat"><small>' + esc(opts.score || 'Score') + '</small><b class="gk-score">0</b></div>' +
      '<div class="gk-stat"><small>' + esc(bestCfg.label || 'Best') + '</small><b class="gk-best">' + (best ? esc(fmt(best)) : (lower ? '-' : '0')) + '</b></div>' +
      (opts.stats || []).map(function (s) { return '<div class="gk-stat"><small>' + esc(s.label) + '</small><b data-stat="' + esc(s.id) + '">' + esc(s.value == null ? '' : s.value) + '</b></div>'; }).join('');
    box.innerHTML = '<div class="gk-bar">' + stats + '<div class="gk-tools">' +
      (opts.pause === false ? '' : '<button type="button" class="gk-ib gk-b-pause" aria-label="Pause" title="Pause (P)">' + ICON.pause + '</button>') +
      '<button type="button" class="gk-ib gk-b-mute" aria-label="' + (muted ? 'Turn sound on' : 'Mute') + '" aria-pressed="' + muted + '" title="Sound">' + (muted ? ICON.off : ICON.on) + '</button>' +
      '<button type="button" class="gk-ib gk-b-full" aria-label="Full screen" title="Full screen">' + ICON.full + '</button>' +
      '<button type="button" class="gk-ib gk-b-exit" aria-label="Leave full screen" title="Leave full screen">' + ICON.close + '</button></div></div>' +
      '<div class="gk-stage"' + (opts.canvas ? '' : ' data-dom') + '><div class="gk-ov" role="dialog" aria-live="polite"></div></div>' +
      '<div class="gk-pad"></div>' + (opts.hint ? '<p class="gk-hint">' + opts.hint + '</p>' : '');
    root.appendChild(box);
    var $ = function (s) { return box.querySelector(s); };
    var stage = $('.gk-stage'), ov = $('.gk-ov'), pad = $('.gk-pad');
    g.box = box; g.stage = stage; g.pad = pad; g.overlayEl = ov;
    if (opts.canvas) { var cv = d.createElement('canvas'); cv.className = 'gk-cv'; cv.setAttribute('aria-label', (opts.title || 'Game') + ' board'); stage.insertBefore(cv, ov); g.canvas = cv; g.ctx = cv.getContext('2d'); }
    else { var layer = d.createElement('div'); layer.className = 'gk-layer'; stage.insertBefore(layer, ov); g.layer = layer; }

    function resize() {
      var r = stage.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)), dpr = Math.min(3, window.devicePixelRatio || 1);
      if (w === g.W && h === g.H && dpr === g.dpr) return;
      g.W = w; g.H = h; g.dpr = dpr;
      if (g.canvas) { g.canvas.width = Math.round(w * dpr); g.canvas.height = Math.round(h * dpr); g.canvas.style.width = w + 'px'; g.canvas.style.height = h + 'px'; g.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      if (opts.onResize && g.ready) opts.onResize(w, h, dpr);
    }
    g.resize = function () { g.W = 0; resize(); };
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(g.resize, 250); });

    /* overlay screens */
    function settingsHtml() {
      if (!opts.settings || !opts.settings.length) return '';
      return '<div class="gk-sets">' + opts.settings.map(function (s) {
        return '<div class="gk-set"><span>' + esc(s.label) + '</span><div class="gk-seg" role="group" aria-label="' + esc(s.label) + '">' + s.options.map(function (o) {
          var on = String(setVals[s.key]) === String(o[0]);
          return '<button type="button" data-k="' + esc(s.key) + '" data-v="' + esc(o[0]) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>';
        }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
    function show(o) {
      var btns = (o.buttons || []).map(function (b, i) { return '<button type="button" class="gk-btn' + (i === 0 ? ' pri' : '') + '" data-i="' + i + '">' + (b.icon ? ICON[b.icon] : '') + '<span>' + esc(b.label) + '</span></button>'; }).join('');
      ov.innerHTML = '<div class="gk-card">' + (o.kicker ? '<p class="gk-kick">' + esc(o.kicker) + '</p>' : '') + (o.title ? '<h2>' + esc(o.title) + '</h2>' : '') +
        (o.big != null ? '<p class="gk-big">' + esc(o.big) + '</p>' : '') + (o.text ? '<p class="gk-txt">' + o.text + '</p>' : '') +
        (o.settings ? settingsHtml() : '') + '<div class="gk-row">' + btns + '</div></div>';
      ov.classList.add('on');
      [].forEach.call(ov.querySelectorAll('.gk-btn'), function (el) { el.addEventListener('click', function (e) { e.stopPropagation(); o.buttons[+el.dataset.i].fn(); }); });
      [].forEach.call(ov.querySelectorAll('.gk-seg button'), function (el) {
        el.addEventListener('click', function (e) {
          e.stopPropagation(); var k = el.dataset.k, v = el.dataset.v; setVals[k] = v; lsSet('gk.' + key + '.opt', JSON.stringify(setVals));
          [].forEach.call(el.parentNode.children, function (x) { var on = x === el; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
          sfx.tone(660, 0.05, { type: 'triangle', vol: 0.08 }); if (opts.onSetting) opts.onSetting(k, v);
        });
      });
      var first = ov.querySelector('.gk-btn.pri'); if (first && !isPhone()) { try { first.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    }
    function hide() { ov.classList.remove('on'); ov.innerHTML = ''; }
    g.show = show; g.hide = hide;
    function setState(s) { g.state = s; box.setAttribute('data-state', s); var pb = $('.gk-b-pause'); if (pb) { pb.innerHTML = s === 'pause' ? ICON.play : ICON.pause; pb.setAttribute('aria-label', s === 'pause' ? 'Resume' : 'Pause'); pb.disabled = !(s === 'play' || s === 'pause'); }
      if (s === 'play' && !g.full) fitView(); }
    /* while playing, the page does not scroll: the whole game is brought into view and wheel and touch scrolling are held */
    function fitView() {
      var r = box.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) { try { box.scrollIntoView({ block: r.height <= innerHeight ? 'center' : 'start', behavior: 'instant' }); } catch (e) { box.scrollIntoView(); } }
    }
    var hold = function (e) { if (g.state === 'play') e.preventDefault(); };
    window.addEventListener('wheel', hold, { passive: false });
    box.addEventListener('touchmove', hold, { passive: false });

    g.opt = function (k) { return setVals[k]; };
    g.intro = function () {
      setState('idle'); var it = opts.intro || {};
      show({ kicker: it.kicker, title: it.title || opts.title, text: it.text, settings: true, buttons: [{ label: it.button || 'Play', icon: 'play', fn: g.start }] });
    };
    g.start = function () {
      hide(); g.score = 0; g.setScore(0); setState('play');
      if (opts.autoFull !== false && isPhone() && !g.full) g.enterFull();
      sfx.tone(520, 0.08, { type: 'triangle', vol: 0.1 }); sfx.tone(780, 0.1, { type: 'triangle', vol: 0.1, delay: 0.07 });
      if (opts.onStart) opts.onStart();
    };
    g.pause = function () {
      if (g.state !== 'play') return; setState('pause'); if (opts.onPause) opts.onPause();
      show({ kicker: 'Paused', title: opts.title, buttons: [{ label: 'Resume', icon: 'play', fn: g.resume }, { label: 'Restart', icon: 'again', fn: g.start }] });
    };
    g.resume = function () { if (g.state !== 'pause') return; hide(); setState('play'); if (opts.onResume) opts.onResume(); };
    g.toggle = function () { if (g.state === 'play') g.pause(); else if (g.state === 'pause') g.resume(); };
    /* over({ title, text, score }) ends the round, saves a new best and shows the game over screen */
    g.over = function (o) {
      o = o || {}; if (g.state === 'over') return; setState('over');
      var sc = o.score == null ? g.score : o.score, isBest = o.noBest ? false : g.submit(sc);
      show({ kicker: isBest ? 'New best' : (o.kicker || 'Game over'), title: o.title || '', big: o.big != null ? o.big : fmt(sc), text: o.text || '', settings: o.settings !== false,
        buttons: [{ label: o.again || 'Play again', icon: 'again', fn: g.start }] });
      if (isBest) box.classList.add('gk-newbest'); else box.classList.remove('gk-newbest');
    };
    g.submit = function (sc) {
      if (sc == null || isNaN(sc)) return false;
      var better = lower ? (sc > 0 && (!g.best || sc < g.best)) : sc > g.best;
      if (better) { g.best = sc; lsSet(bestKey, String(sc)); $('.gk-best').textContent = fmt(sc); }
      return better;
    };
    g.setScore = function (n) { g.score = n; var el = $('.gk-score'); el.textContent = fmt(n); };
    g.bump = function () { var el = $('.gk-score'); el.classList.remove('gk-pop'); void el.offsetWidth; el.classList.add('gk-pop'); };
    g.stat = function (id, v) { var el = box.querySelector('[data-stat="' + id + '"]'); if (el) el.textContent = v; };
    g.playing = function () { return g.state === 'play'; };

    /* full screen */
    g.enterFull = function () {
      if (g.full) return; g.full = true; box.classList.add('gk-on'); html.classList.add('gk-lock');
      fsReq(box).catch(function () { /* the fixed full-page layout is the fallback */ });
      setTimeout(g.resize, 60); setTimeout(g.resize, 400);
    };
    g.exitFull = function () {
      if (!g.full) return; g.full = false; box.classList.remove('gk-on'); html.classList.remove('gk-lock'); fsExit();
      if (g.state === 'play') g.pause();
      setTimeout(g.resize, 60); setTimeout(g.resize, 400); if (opts.onExit) opts.onExit();
      try { box.scrollIntoView({ block: 'center' }); } catch (e) { /* ignore */ }
    };
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { d.addEventListener(ev, function () { if (!fsEl() && g.full && g._native) g.exitFull(); g._native = fsEl() === box; setTimeout(g.resize, 80); }); });

    /* buttons and keys */
    var pb = $('.gk-b-pause'); if (pb) pb.addEventListener('click', function () { g.toggle(); });
    $('.gk-b-mute').addEventListener('click', function () { GK.setMuted(!muted); });
    $('.gk-b-full').addEventListener('click', function () { if (g.full) g.exitFull(); else g.enterFull(); });
    $('.gk-b-exit').addEventListener('click', function () { g.exitFull(); });
    muteBtns.push($('.gk-b-mute'));
    d.addEventListener('keydown', function (e) {
      if (typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && g.state === 'play')) { if (g.state === 'play' || g.state === 'pause') { e.preventDefault(); g.toggle(); } }
      else if ((e.key === 'Enter' || e.key === ' ') && (g.state === 'idle' || g.state === 'over' || g.state === 'pause') && ov.classList.contains('on')) {
        var t = d.activeElement; if (t && t.tagName === 'BUTTON' && ov.contains(t)) return;
        e.preventDefault(); if (g.state === 'pause') g.resume(); else g.start();
      }
      else if ((e.key === 'm' || e.key === 'M')) GK.setMuted(!muted);
    });
    d.addEventListener('visibilitychange', function () { if (d.hidden) g.pause(); });
    window.addEventListener('blur', function () { if (opts.pauseOnBlur !== false) g.pause(); });
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    onTheme(function (c) { if (opts.onTheme) opts.onTheme(c); });

    if (opts.offline !== false) offline();
    resize();
    g.ready = false;
    Promise.resolve().then(function () { g.ready = true; if (opts.onResize) opts.onResize(g.W, g.H, g.dpr); });
    return g;
  }

  var muteBtns = [];
  var GK = {
    create: create, sfx: sfx, swipe: swipe, KEYDIR: KEYDIR, typing: typing, colors: themeColors, onTheme: onTheme, isDark: isDark, isPhone: isPhone, icons: ICON, esc: esc,
    get muted() { return muted; },
    setMuted: function (m) {
      muted = !!m; lsSet('gk.mute', muted ? '1' : '0');
      muteBtns.forEach(function (b) { b.innerHTML = muted ? ICON.off : ICON.on; b.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute'); b.setAttribute('aria-pressed', String(muted)); });
      if (!muted) tone(660, 0.08, { type: 'triangle', vol: 0.1 });
    },
    store: { get: lsGet, set: lsSet },
    /* raf(fn(dt seconds, now ms)) runs every frame; dt is capped so a slow frame never teleports things */
    raf: function (fn) { var last = 0; function f(t) { var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; fn(dt, t); requestAnimationFrame(f); } requestAnimationFrame(f); },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; }
  };
  window.GK = GK;
})();
