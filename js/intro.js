/* Opening sequence on the home page. It starts on its own as the page loads:
   "It was never impossible." / "You just hadn't met me." / the photo with "I'm Evans Large, and I can build anything
   you can imagine." Then the page.
   The music is brass stabs over a string pad, made live with Web Audio (no audio file).
   Browsers block sound until the visitor first touches, clicks, scrolls or presses a key, so the music starts at that
   first gesture and joins the intro wherever it is. */
(function () {
  var el = document.getElementById('imp'), d = document.documentElement;
  if (!el) return;
  if (!d.classList.contains('imp-on')) { el.remove(); return; }

  var lines = [].slice.call(el.querySelectorAll('.imp-line')), me = el.querySelector('.imp-me');
  var skipBtn = el.querySelector('.imp-skip'), sndBtn = el.querySelector('.imp-snd');
  var timers = [], done = false, ac = null, master = null, verb = null, started = 0, playing = false;
  var START = performance.now();
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

  /* ------------------------------------------------------------ the music */
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  function setup() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.85;
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    verb = ac.createConvolver();
    var len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var ch = ir.getChannelData(c); for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir;
    var wet = ac.createGain(); wet.gain.value = 0.42; verb.connect(wet); wet.connect(master);
    return true;
  }

  function out(node, dry, send) {
    var g = ac.createGain(); g.gain.value = dry; node.connect(g); g.connect(master);
    var s = ac.createGain(); s.gain.value = send; node.connect(s); s.connect(verb);
  }

  // brass: bright saws whose filter opens fast and settles, the "blat" of a horn section
  function brass(notes, s, len, vel) {
    var g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 2.5;
    lp.frequency.setValueAtTime(350, s); lp.frequency.exponentialRampToValueAtTime(3400, s + 0.09); lp.frequency.exponentialRampToValueAtTime(1300, s + 0.6);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vel, s + 0.05); g.gain.setValueAtTime(vel * 0.8, s + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    notes.forEach(function (m) {
      [-7, 0, 7].forEach(function (cents) {
        var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = cents;
        o.frequency.setValueAtTime(hz(m) * 0.985, s); o.frequency.exponentialRampToValueAtTime(hz(m), s + 0.07); // horns scoop into the note
        o.connect(lp); o.start(s); o.stop(s + len + 0.1);
      });
    });
    lp.connect(g); out(g, 0.55, 0.5);
  }

  // strings: a slow, wide pad with vibrato
  function strings(notes, s, len, vel) {
    var g = ac.createGain(), lp = ac.createBiquadFilter(), vib = ac.createOscillator(), vg = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 2200; lp.Q.value = 0.7;
    vib.frequency.value = 5.4; vg.gain.value = 9; vib.connect(vg); vib.start(s); vib.stop(s + len + 0.2);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vel, s + 0.9); g.gain.setValueAtTime(vel, s + len - 1.2); g.gain.linearRampToValueAtTime(0.0001, s + len);
    notes.forEach(function (m) {
      [-11, -4, 4, 11].forEach(function (cents) {
        var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = cents; vg.connect(o.detune);
        o.connect(lp); o.start(s); o.stop(s + len + 0.1);
      });
    });
    lp.connect(g); out(g, 0.35, 0.8);
  }

  // a low hit under each brass stab
  function boom(s, vel) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(110, s); o.frequency.exponentialRampToValueAtTime(42, s + 0.5);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vel, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.2);
    o.connect(g); out(g, 0.9, 0.3); o.start(s); o.stop(s + 1.3);
  }

  // the score, in seconds from the moment the intro started: D minor, B flat, then F major opening up to C
  var SCORE = [
    [0.15, function (s) { boom(s, 0.7); brass([50, 57, 62, 65], s, 2.2, 0.16); strings([38, 50, 57, 62], s, 2.6, 0.07); }],
    [2.55, function (s) { boom(s, 0.6); brass([46, 53, 58, 62], s, 2.2, 0.16); strings([34, 46, 53, 62], s, 2.6, 0.07); }],
    [4.95, function (s) { boom(s, 0.75); brass([41, 53, 57, 60, 65], s, 2.4, 0.17); strings([29, 41, 57, 60, 69], s, 6.5, 0.08); }],
    [6.6, function (s) { brass([48, 55, 60, 64, 67], s, 3.2, 0.14); }],
  ];

  function schedule() {
    // the score starts once the audio is really running, wherever the intro has got to
    if (playing || done || !ac || ac.state !== 'running') return;
    playing = true;
    try {
      var now = (performance.now() - START) / 1000, t0 = ac.currentTime + 0.03;
      SCORE.forEach(function (ev) { var when = ev[0] - now; if (when > -0.3) ev[1](t0 + Math.max(0, when)); });
      master.gain.setValueAtTime(0.85, t0 + Math.max(0, 9 - now)); master.gain.linearRampToValueAtTime(0.0001, t0 + Math.max(0.5, 12.5 - now));
      if (sndBtn) sndBtn.hidden = true;
      stopListening();
    } catch (e) {}
  }

  function play() {
    if (playing || done) return;
    try {
      if (!ac && !setup()) return;
      if (ac.state === 'running') { schedule(); return; }
      var p = ac.resume();
      if (p && p.then) p.then(schedule, function () {}); else schedule();
    } catch (e) {}
  }

  /* Only these count as permission to play sound in browsers. Scrolling with the wheel and the first touch of a
     finger do not, so listening for them used up the one chance and left the intro silent. We keep listening
     until the sound is really running. */
  var GESTURES = ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchend', 'click'];
  function stopListening() { GESTURES.forEach(function (g) { window.removeEventListener(g, play, true); }); }
  GESTURES.forEach(function (g) { window.addEventListener(g, play, true); });

  function tryNow() {
    // a browser that already trusts the visitor lets the music start with no gesture
    try { if (setup() && ac.state === 'running') schedule(); } catch (e) {}
  }

  /* ------------------------------------------------------------ the words and the photo */
  function show(n) { lines.forEach(function (l, i) { if (i === n) l.classList.add('on'); else if (l.classList.contains('on')) { l.classList.remove('on'); l.classList.add('off'); } }); }

  function end(fast) {
    if (done) return; done = true;
    timers.forEach(clearTimeout);
    stopListening();
    try { sessionStorage.setItem('imp', '1'); } catch (e) {}
    if (fast && ac && master) { var n = ac.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value, n); master.gain.linearRampToValueAtTime(0.0001, n + 0.4); }
    el.classList.add('out');
    setTimeout(function () { d.classList.remove('imp-on'); el.remove(); }, 950);
  }

  tryNow();
  el.classList.add('go');
  at(150, function () { show(0); });
  at(2550, function () { show(1); });
  at(4950, function () { show(-1); me.classList.add('on'); });
  at(9200, function () { end(false); });
  skipBtn.addEventListener('click', function (e) { e.stopPropagation(); end(true); });
  if (sndBtn) sndBtn.addEventListener('click', function () { play(); });
  document.addEventListener('keydown', function (e) { if (!done && e.key === 'Escape') end(true); });
})();
