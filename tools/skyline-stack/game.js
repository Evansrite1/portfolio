/* Skyline Stack: tap to drop each floor onto the tower. What hangs over the edge is sliced off and falls away.
   A perfect drop keeps the full width, and a run of perfect drops makes the floor wider again. Drawn in code, sounds made with Web Audio. */
(function () {
  'use strict';
  var root = document.getElementById('gm-root'); if (!root || !window.GK) return;
  var LW = 360, FH = 26, BASEW = 200;          /* logical world width, floor height, starting floor width */
  var g, C, sc = 1, LH = 640, ox = 0;
  var startedAt = 0, S = null, pieces = [], sparks = [], cam = 0, camT = 0, flash = 0, t = 0;

  function fresh() {
    S = { floors: [{ x: (LW - BASEW) / 2, w: BASEW, hue: 200 }], cur: null, dir: 1, speed: 150, combo: 0, falling: null, done: false };
    pieces = []; sparks = []; cam = camT = 0; next();
  }
  function hue(n) { return (200 + n * 9) % 360; }
  function next() {
    var top = S.floors[S.floors.length - 1], n = S.floors.length;
    S.dir = n % 2 ? 1 : -1;
    S.speed = Math.min(420, 150 + n * 7);
    S.cur = { x: S.dir > 0 ? -top.w : LW, w: top.w, hue: hue(n) };
    camT = Math.max(0, (n + 1) * FH - (LH - 90) * 0.55);
  }
  function drop() {
    if (!S || S.done || !S.cur || performance.now() - startedAt < 250) return;
    var top = S.floors[S.floors.length - 1], c = S.cur, n = S.floors.length;
    var left = Math.max(c.x, top.x), right = Math.min(c.x + c.w, top.x + top.w), over = right - left;
    if (over <= 0) {                                       /* missed the tower completely */
      pieces.push({ x: c.x, y: n * FH, w: c.w, vy: 0, vx: S.dir * 40, r: 0, vr: S.dir * 1.5, hue: c.hue });
      S.cur = null; S.done = true; g.sfx.noise(0.5, { freq: 300, vol: 0.3 }); g.sfx.tone(180, 0.5, { type: 'sawtooth', vol: 0.08, to: 60 }); g.sfx.buzz();
      setTimeout(function () { g.over({ title: 'The tower is done', text: (n - 1) + (n - 1 === 1 ? ' floor' : ' floors') + ' high.' }); }, 700);
      return;
    }
    var off = c.x - top.x, perfect = Math.abs(off) < 4;
    if (perfect) {
      S.combo++;
      var w = top.w, x = top.x;
      if (S.combo >= 3 && w < BASEW) { w = Math.min(BASEW, w + 10); x = Math.max(0, x - 5); }
      S.floors.push({ x: x, w: w, hue: c.hue });
      flash = 1; for (var i = 0; i < 18; i++) sparks.push({ x: x + Math.random() * w, y: n * FH + FH, vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 140, life: 0.7, hue: c.hue });
      var semis = [0, 2, 4, 7, 9, 12, 14, 16]; g.sfx.tone(440 * Math.pow(2, semis[Math.min(S.combo - 1, 7)] / 12), 0.22, { type: 'triangle', vol: 0.16 });
      g.sfx.tone(880 * Math.pow(2, semis[Math.min(S.combo - 1, 7)] / 12), 0.18, { type: 'sine', vol: 0.06, delay: 0.04 });
      g.setScore(g.score + (S.combo >= 2 ? 2 : 1));
    } else {
      S.combo = 0;
      S.floors.push({ x: left, w: over, hue: c.hue });
      var cutX = off > 0 ? right : c.x, cutW = c.w - over;
      pieces.push({ x: cutX, y: n * FH, w: cutW, vy: 0, vx: (off > 0 ? 1 : -1) * 30, r: 0, vr: (off > 0 ? 1 : -1) * (1 + Math.random()), hue: c.hue });
      g.sfx.tone(300 + Math.min(n, 40) * 6, 0.08, { type: 'square', vol: 0.05 }); g.sfx.noise(0.12, { freq: 2200, vol: 0.12 });
      g.setScore(g.score + 1);
    }
    g.bump(); g.stat('floors', S.floors.length - 1);
    next();
  }

  function update(dt) {
    t += dt;
    if (g.state === 'play' && S && S.cur && !S.done) {
      var c = S.cur;
      c.x += S.dir * S.speed * dt;
      var minX = -c.w - 8, maxX = LW + 8;             /* bounce just past the edges, so a full miss is possible */
      if (c.x > maxX && S.dir > 0) { c.x = maxX; S.dir = -1; } else if (c.x < minX && S.dir < 0) { c.x = minX; S.dir = 1; }
    }
    if (g.state !== 'pause') {
      cam += (camT - cam) * Math.min(1, dt * 5);
      pieces.forEach(function (p) { p.vy -= 900 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.r += p.vr * dt; });
      pieces = pieces.filter(function (p) { return p.y > cam - LH; });
      sparks.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 300 * dt; s.life -= dt; });
      sparks = sparks.filter(function (s) { return s.life > 0; });
      flash = Math.max(0, flash - dt * 2.5);
    }
  }

  /* world y (up from the ground) to screen y */
  function sy(y) { return LH - 90 - (y - cam); }
  function slab(x, y, w, h, hu, dark, alpha) {
    var top = sy(y + h);
    C.globalAlpha = alpha == null ? 1 : alpha;
    var gr = C.createLinearGradient(x, top, x + w, top);
    gr.addColorStop(0, 'hsl(' + hu + ',70%,' + (dark ? 52 : 58) + '%)'); gr.addColorStop(1, 'hsl(' + ((hu + 25) % 360) + ',75%,' + (dark ? 44 : 50) + '%)');
    C.fillStyle = gr; C.fillRect(x, top, w, h);
    C.fillStyle = 'rgba(255,255,255,.35)'; C.fillRect(x, top, w, 3);
    C.fillStyle = dark ? 'rgba(255,240,190,.75)' : 'rgba(255,255,255,.55)';       /* little windows */
    for (var wx = x + 7; wx + 6 < x + w - 4; wx += 13) C.fillRect(wx, top + 9, 6, 9);
    C.globalAlpha = 1;
  }
  function draw() {
    var col = GK.colors(), dark = col.dark, n = S ? S.floors.length : 1;
    C.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    var sky = C.createLinearGradient(0, 0, 0, g.H), k = Math.min(1, n / 60);
    if (dark) { sky.addColorStop(0, 'hsl(' + (235 + k * 30) + ',45%,' + (10 - k * 4) + '%)'); sky.addColorStop(1, 'hsl(' + (260 - k * 20) + ',40%,' + (20 - k * 8) + '%)'); }
    else { sky.addColorStop(0, 'hsl(' + (205 + k * 40) + ',75%,' + (82 - k * 30) + '%)'); sky.addColorStop(1, 'hsl(' + (30 + k * 200) + ',85%,' + (88 - k * 20) + '%)'); }
    C.fillStyle = sky; C.fillRect(0, 0, g.W, g.H);
    C.setTransform(g.dpr * sc, 0, 0, g.dpr * sc, g.dpr * ox, 0);
    /* stars appear as the tower climbs, and always at night */
    var starA = dark ? 0.8 : Math.max(0, (n - 30) / 40);
    if (starA > 0) { C.fillStyle = 'rgba(255,255,255,' + starA + ')'; for (var i = 0; i < 40; i++) { var px = (i * 97.3) % LW, py = ((i * 53.7 + cam * 0.2) % LH); C.fillRect(px, py, 1.6, 1.6); } }
    /* far skyline */
    C.fillStyle = dark ? 'rgba(120,130,200,.16)' : 'rgba(80,90,140,.13)';
    for (var b = 0; b < 9; b++) { var bh = 60 + ((b * 47) % 90), bx = b * 44 - 10; C.fillRect(bx, sy(0) + cam * 0.5 - bh + 40, 36, bh + 200); }
    /* ground */
    C.fillStyle = dark ? '#1c1a2a' : '#d9cdbd'; C.fillRect(-ox / sc, sy(0), LW + 2 * ox / sc + 2, 400);
    if (!S) return;
    var fl = S.floors, from = Math.max(0, Math.floor(cam / FH) - 2);
    for (var j = from; j < fl.length; j++) slab(fl[j].x, j * FH, fl[j].w, FH, fl[j].hue, dark);
    if (flash > 0) { var tf = fl[fl.length - 1]; C.strokeStyle = 'rgba(255,255,255,' + flash + ')'; C.lineWidth = 3; C.strokeRect(tf.x - 3 * (1 - flash), sy((fl.length) * FH) - 3 * (1 - flash), tf.w + 6 * (1 - flash), FH + 6 * (1 - flash)); }
    if (S.cur) {
      slab(S.cur.x, fl.length * FH, S.cur.w, FH, S.cur.hue, dark);
      var top = fl[fl.length - 1];                                   /* a faint guide of where the floor below is */
      C.strokeStyle = dark ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.15)'; C.setLineDash([4, 5]); C.lineWidth = 1;
      C.strokeRect(top.x + 0.5, sy((fl.length + 1) * FH) + 0.5, top.w - 1, FH - 1); C.setLineDash([]);
    }
    pieces.forEach(function (p) {
      C.save(); var cx = p.x + p.w / 2, cy = sy(p.y + FH / 2); C.translate(cx, cy); C.rotate(p.r * 0.3); C.translate(-cx, -cy);
      slab(p.x, p.y, p.w, FH, p.hue, dark, 0.9); C.restore();
    });
    sparks.forEach(function (s) { C.fillStyle = 'hsla(' + s.hue + ',90%,70%,' + Math.max(0, s.life / 0.7) + ')'; C.fillRect(s.x, sy(s.y), 3, 3); });
    if (S.combo >= 2 && g.state === 'play') {
      C.font = '800 18px system-ui, sans-serif'; C.textAlign = 'center'; C.fillStyle = dark ? '#fff' : '#1b1714';
      C.fillText('Perfect x' + S.combo, LW / 2, Math.max(28, sy((fl.length + 2) * FH) - 10));
    }
  }

  g = GK.create({
    root: root, key: 'skyline-stack', title: 'Skyline Stack', canvas: true, ratio: 0.62,
    score: 'Score', stats: [{ id: 'floors', label: 'Floors', value: 0 }],
    intro: { kicker: 'One tap game', title: 'Skyline Stack', text: 'Tap anywhere, or press Space, to drop the moving floor. Overhangs are sliced off. Three perfect drops in a row make the floor wider again.' },
    hint: 'Tap, click or press Space to drop a floor. P pauses.',
    onStart: function () { startedAt = performance.now(); fresh(); g.stat('floors', 0); },
    onResize: function (w, h) { sc = Math.min(w / LW, h / 520); if (w / sc > LW * 1.6) sc = w / (LW * 1.6); LH = h / sc; ox = (w - LW * sc) / 2; },
  });
  C = g.ctx;
  g.stage.addEventListener('pointerdown', function (e) { if (g.state === 'play') { e.preventDefault(); drop(); } });
  document.addEventListener('keydown', function (e) {
    if (GK.typing()) return;
    if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') && g.state === 'play') { e.preventDefault(); if (!e.repeat) drop(); }
  });
  fresh(); S.cur = null; g.intro();
  GK.raf(function (dt) { update(dt); draw(); });
  window.__ss = { get S() { return S; }, g: g, drop: drop };
})();
