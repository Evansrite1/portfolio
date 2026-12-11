/* Lantern Glide: an original one-tap flyer. A paper glider drifts through gaps between strings of lanterns.
   Tap, click or press Space to lift. Each gate you pass is a point, each spark you catch is a bonus point. */
(function () {
  'use strict';
  var root = document.getElementById('gm-root'); if (!root || !window.GK) return;
  var LH = 640, LW = 360, sc = 1, GROUND = 580, col = GK.colors();
  var GRAV = 1250, LIFT = -420, MAXFALL = 640, GAP0 = 215, GAPMIN = 150, SPACING = 250;
  var S = null, stars = [];

  var g = GK.create({
    root: root, key: 'lantern-glide', title: 'Lantern Glide', canvas: true, ratio: 0.75,
    stats: [{ id: 'sparks', label: 'Sparks', value: 0 }],
    intro: { title: 'Lantern Glide', text: 'Tap, click or press Space to lift your glider. Slip through the gaps between the lantern strings and catch the sparks.', button: 'Fly' },
    hint: 'Tap, click, Space or Up to lift. P pauses.',
    onStart: newGame, onResize: layout, onTheme: function (c) { col = c; }
  });

  function layout(w, h) {
    sc = h / LH; LW = Math.max(300, w / sc);
    if (stars.length === 0) for (var i = 0; i < 60; i++) stars.push({ x: Math.random(), y: Math.random() * 0.55, r: Math.random() * 1.4 + 0.3, p: Math.random() * 6 });
  }
  function gliderX() { return Math.min(LW * 0.3, 200); }
  function newGame() {
    S = { y: LH * 0.42, vy: 0, rot: 0, ready: true, t: 0, dist: 0, gates: [], next: LW + 60, passed: 0, sparks: 0, score: 0, dead: false, deadT: 0, trail: [], bits: [] };
    g.setScore(0); g.stat('sparks', 0);
  }
  function speed() { return 150 + Math.min(S.passed, 40) * 1.4; }
  function gapSize() { return Math.max(GAPMIN, GAP0 - S.passed * 2.2); }
  function addGate(x) {
    var gap = gapSize(), mid = GK.clamp(GK.rnd(130 + gap / 2, GROUND - 40 - gap / 2), gap / 2 + 60, GROUND - gap / 2 - 30);
    if (S.gates.length) { var last = S.gates[S.gates.length - 1].mid; mid = GK.clamp(mid, last - 190, last + 190); }
    var gate = { x: x, mid: mid, gap: gap, done: false, hue: Math.floor(GK.rnd(0, 3)), sway: Math.random() * 6 };
    if (Math.random() < 0.55) gate.spark = { x: x + SPACING / 2, y: GK.clamp(mid + GK.rnd(-60, 60), 80, GROUND - 60), got: false };
    S.gates.push(gate);
  }
  function lift() {
    if (!S || g.state !== 'play' || S.dead) return;
    S.ready = false; S.vy = LIFT;
    GK.sfx.tone(380, 0.12, { type: 'triangle', vol: 0.08, to: 560 }); GK.sfx.noise(0.08, { vol: 0.05, freq: 2400 });
  }
  g.stage.addEventListener('pointerdown', function (e) { if (g.state === 'play') { e.preventDefault(); lift(); } });
  document.addEventListener('keydown', function (e) {
    if (GK.typing() || g.state !== 'play') return;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (!e.repeat) lift(); }
  });

  function crash() {
    if (S.dead) return; S.dead = true; S.deadT = 0; GK.sfx.noise(0.4, { vol: 0.3, freq: 500 }); GK.sfx.tone(200, 0.4, { type: 'sawtooth', vol: 0.08, to: 60 }); GK.sfx.buzz();
    for (var i = 0; i < 18; i++) { var a = Math.random() * 6.28, v = GK.rnd(60, 220); S.bits.push({ x: gliderX(), y: S.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, r: Math.random() * 6.28 }); }
  }
  function update(dt) {
    S.t += dt; S.gx = gliderX();
    S.bits.forEach(function (b) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 600 * dt; b.r += dt * 6; });
    if (S.dead) {
      S.deadT += dt; S.vy = Math.min(MAXFALL, S.vy + GRAV * dt); S.y = Math.min(GROUND - 8, S.y + S.vy * dt); S.rot = Math.min(1.3, S.rot + dt * 4);
      if (S.deadT > 0.9) g.over({ title: 'The glider landed', text: 'You passed ' + S.passed + ' gates and caught ' + S.sparks + ' sparks.', score: S.score });
      return;
    }
    if (S.ready) { S.y = LH * 0.42 + Math.sin(S.t * 3) * 10; S.rot = Math.sin(S.t * 3) * 0.08; return; }
    var v = speed();
    S.vy = Math.min(MAXFALL, S.vy + GRAV * dt); S.y += S.vy * dt;
    S.rot += (GK.clamp(S.vy / 700, -0.55, 0.9) - S.rot) * Math.min(1, dt * 10);
    if (S.y < 14) { S.y = 14; S.vy = Math.max(0, S.vy); }
    S.dist += v * dt;
    S.trail.push({ x: gliderX(), y: S.y, a: 1 }); if (S.trail.length > 22) S.trail.shift();
    S.trail.forEach(function (p) { p.x -= v * dt; });
    while (!S.gates.length || S.gates[S.gates.length - 1].x < LW + 40) addGate(S.gates.length ? S.gates[S.gates.length - 1].x + SPACING : Math.max(LW + 80, 460));
    var gx = gliderX(), R = 11;
    for (var i = S.gates.length - 1; i >= 0; i--) {
      var gt = S.gates[i]; gt.x -= v * dt; if (gt.spark) gt.spark.x -= v * dt;
      if (gt.x < -80 && (!gt.spark || gt.spark.x < -40)) { S.gates.splice(i, 1); continue; }
      var top = gt.mid - gt.gap / 2, bot = gt.mid + gt.gap / 2;
      if (gx + R > gt.x - 15 && gx - R < gt.x + 15 && (S.y - R < top || S.y + R > bot)) { crash(); return; }
      if (!gt.done && gt.x + 15 < gx - R) {
        gt.done = true; S.passed++; S.score++; g.setScore(S.score); g.bump();
        GK.sfx.tone(660 + (S.passed % 5) * 60, 0.09, { type: 'triangle', vol: 0.08 });
      }
      var sp = gt.spark;
      if (sp && !sp.got && Math.hypot(sp.x - gx, sp.y - S.y) < 22) {
        sp.got = true; S.sparks++; S.score++; g.setScore(S.score); g.stat('sparks', S.sparks); g.bump();
        GK.sfx.notes([[988, 0.06], [1319, 0.1]], { type: 'sine', vol: 0.08 });
      }
    }
    if (S.y + 8 > GROUND) { S.y = GROUND - 8; crash(); }
  }

  /* ---------- drawing ---------- */
  var HUE = [['#ff6b4a', '#ffb347'], ['#f43f5e', '#fb7185'], ['#f59e0b', '#fde047']];
  function hills(c, off, h, color, amp, per) {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, LH);
    for (var x = 0; x <= LW + 20; x += 20) c.lineTo(x, GROUND - h - Math.sin((x + off) / per) * amp - Math.sin((x + off) / (per * 0.43)) * amp * 0.4);
    c.lineTo(LW + 20, LH); c.closePath(); c.fill();
  }
  function lantern(c, x, y, k, t) {
    var cl = HUE[k], gr = c.createRadialGradient(x, y, 2, x, y, 30);
    gr.addColorStop(0, cl[1] + 'aa'); gr.addColorStop(1, cl[1] + '00'); c.fillStyle = gr; c.fillRect(x - 30, y - 30, 60, 60);
    c.fillStyle = cl[0]; c.beginPath(); c.ellipse(x, y, 13, 11, 0, 0, 7); c.fill();
    c.fillStyle = cl[1]; c.beginPath(); c.ellipse(x, y, 7, 9, 0, 0, 7); c.fill();
    c.fillStyle = '#3a2418'; c.fillRect(x - 6, y - 13, 12, 3); c.fillRect(x - 6, y + 10, 12, 3);
  }
  function gate(c, gt) {
    var top = gt.mid - gt.gap / 2, bot = gt.mid + gt.gap / 2, sw = Math.sin(S.t * 1.6 + gt.sway) * 2, y;
    c.strokeStyle = col.dark ? 'rgba(255,230,200,.45)' : 'rgba(80,40,30,.55)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(gt.x, 0); c.lineTo(gt.x + sw, top); c.moveTo(gt.x + sw, bot); c.lineTo(gt.x, GROUND); c.stroke();
    for (y = top - 16; y > -14; y -= 30) lantern(c, gt.x + sw * (y / top), y, gt.hue, S.t);
    for (y = bot + 16; y < GROUND - 6; y += 30) lantern(c, gt.x + sw, y, (gt.hue + 1) % 3, S.t);
    if (gt.spark && !gt.spark.got) {
      var s = gt.spark, r = 7 + Math.sin(S.t * 8) * 1.5;
      c.save(); c.translate(s.x, s.y); c.rotate(S.t * 2); c.fillStyle = '#fff7c2'; c.shadowColor = '#ffd23f'; c.shadowBlur = 16;
      c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, rr = i % 2 ? r * 0.4 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.restore();
    }
  }
  function glider(c, x, y, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = col.dark ? '#f4efe6' : '#fffdf8'; c.strokeStyle = '#3a2a22'; c.lineWidth = 1.4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(20, 0); c.lineTo(-16, -12); c.lineTo(-8, 0); c.lineTo(-16, 10); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d9cfc0'; c.beginPath(); c.moveTo(20, 0); c.lineTo(-8, 0); c.lineTo(-12, 6); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#ff6b4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -6); c.lineTo(6, -3); c.stroke();
    c.restore();
  }
  function draw() {
    var c = g.ctx; if (!g.W) return;
    c.save(); c.scale(sc, sc);
    var sky = c.createLinearGradient(0, 0, 0, GROUND);
    if (col.dark) { sky.addColorStop(0, '#0d1030'); sky.addColorStop(0.6, '#2b1d4d'); sky.addColorStop(1, '#6b3058'); }
    else { sky.addColorStop(0, '#3d4f9e'); sky.addColorStop(0.5, '#c86a8a'); sky.addColorStop(1, '#ffbf7a'); }
    c.fillStyle = sky; c.fillRect(0, 0, LW + 2, LH);
    var t = S ? S.t : performance.now() / 1000, d = S ? S.dist : t * 60;
    stars.forEach(function (s) { c.globalAlpha = (col.dark ? 0.8 : 0.45) * (0.5 + 0.5 * Math.sin(t * 2 + s.p)); c.fillStyle = '#fff'; c.beginPath(); c.arc(((s.x * LW - d * 0.02) % LW + LW) % LW, s.y * LH, s.r, 0, 7); c.fill(); });
    c.globalAlpha = 1;
    c.fillStyle = col.dark ? '#fff3d6' : '#fff1c9'; c.shadowColor = '#ffd9a0'; c.shadowBlur = 40; c.beginPath(); c.arc(LW * 0.78, 120, 34, 0, 7); c.fill(); c.shadowBlur = 0;
    hills(c, d * 0.15, 110, col.dark ? '#2a1f45' : '#8e5a8a', 40, 140);
    hills(c, d * 0.35, 55, col.dark ? '#1c1533' : '#5e3b6a', 28, 90);
    if (S) S.gates.forEach(function (gt) { gate(c, gt); });
    c.fillStyle = col.dark ? '#120d22' : '#3a2448'; c.fillRect(0, GROUND, LW + 2, LH - GROUND);
    c.fillStyle = col.dark ? '#2c2050' : '#6d4a7a'; for (var x = -((d) % 40); x < LW + 40; x += 40) c.fillRect(x, GROUND + 10, 20, 3);
    if (S) {
      S.trail.forEach(function (p, i) { c.globalAlpha = i / S.trail.length * 0.35; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x - 14, p.y, 2, 0, 7); c.fill(); });
      c.globalAlpha = 1;
      S.bits.forEach(function (b) { c.save(); c.globalAlpha = Math.max(0, 1 - b.t); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = '#f4efe6'; c.fillRect(-4, -2, 8, 4); c.restore(); });
      if (!S.dead || S.deadT < 0.15) glider(c, gliderX(), S.y, S.rot);
      if (S.ready && g.state === 'play') {
        c.fillStyle = 'rgba(255,255,255,.92)'; c.font = '700 20px system-ui,sans-serif'; c.textAlign = 'center';
        c.fillText(GK.isPhone() ? 'Tap to lift' : 'Tap, click or press Space', LW / 2, LH * 0.66);
      }
    }
    c.restore();
  }
  GK.raf(function (dt) { if (S && g.state === 'play') update(dt); draw(); });

  layout(g.W || 360, g.H || 480);
  newGame();
  g.intro();
  window.__lg = function () { return S; };
})();
