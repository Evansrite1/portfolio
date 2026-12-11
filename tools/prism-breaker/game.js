/* Prism Breaker: an original brick breaker. Bounce the orb, shatter the prisms, catch the power-ups.
   Power-ups: Split (two more orbs), Wide (a longer paddle), Pierce (the orb passes through prisms), Magnet (the paddle catches the orb), Slow (a calmer orb).
   Drag anywhere on a phone (the paddle follows your finger sideways, so your finger never hides it), move the mouse, or use the arrow keys. Tap or Space launches. */
(function () {
  'use strict';
  var root = document.getElementById('gm-root'); if (!root || !window.GK) return;
  var LW = 360, LH = 560, sc = 1, ox = 0, oy = 0, col = GK.colors();
  var PADY = 0, COLS = 8, BW = (LW - 24 - (COLS - 1) * 4) / COLS, BH = 18, TOP = 64;
  var POW = {
    split: { label: 'SPLIT', c: '#38bdf8' }, wide: { label: 'WIDE', c: '#34d399' }, pierce: { label: 'PIERCE', c: '#f472b6' },
    magnet: { label: 'MAGNET', c: '#a78bfa' }, slow: { label: 'SLOW', c: '#fbbf24' }
  };
  var HUES = [330, 285, 250, 200, 165, 40, 15];
  var S = null, keys = { l: false, r: false }, shake = 0, parts = [];

  var g = GK.create({
    root: root, key: 'prism-breaker', title: 'Prism Breaker', canvas: true, ratio: 0.72,
    stats: [{ id: 'lv', label: 'Level', value: 1 }, { id: 'lives', label: 'Lives', value: 3 }],
    intro: { title: 'Prism Breaker', text: 'Drag or move the mouse to steer the paddle. Tap or press Space to launch the orb. Catch the falling capsules for power-ups.', button: 'Play' },
    settings: [{ key: 'pace', label: 'Pace', options: [['calm', 'Calm'], ['normal', 'Normal'], ['rapid', 'Rapid']], def: 'normal' }],
    hint: 'Drag, mouse or arrow keys to move. Tap, click or Space to launch. P pauses.',
    onStart: newGame, onResize: layout, onTheme: function (c) { col = c; }
  });

  function layout(w, h) {
    sc = Math.min(w / LW, h / 520);
    LH = GK.clamp(h / sc, 520, 760);
    sc = Math.min(w / LW, h / LH);
    ox = (w - LW * sc) / 2; oy = (h - LH * sc) / 2;
    PADY = LH - 46;
    if (S) { S.pad.y = PADY; S.balls.forEach(function (b) { if (b.held) b.y = PADY - b.r - 1; }); }
  }

  /* ---------- levels ---------- */
  function seeded(n) { var x = Math.sin(n * 9301 + 49297) * 233280; return function () { x = (x * 9301 + 49297) % 233280; return Math.abs(x) / 233280; }; }
  function buildLevel(lv) {
    var r = seeded(lv * 7 + 3), rows = Math.min(5 + Math.floor(lv / 2), 9), bricks = [], kind = (lv - 1) % 6;
    for (var y = 0; y < rows; y++) for (var x = 0; x < COLS; x++) {
      var on = true, mid = (COLS - 1) / 2;
      if (kind === 1) on = Math.abs(x - mid) + Math.abs(y - rows / 2) <= rows / 2 + 1.2;     /* diamond */
      else if (kind === 2) on = (x + y) % 2 === 0;                                        /* checks */
      else if (kind === 3) on = Math.abs(x - mid) <= y * 0.75 + 0.5;                       /* pyramid */
      else if (kind === 4) on = y % 3 !== 1 || x % 3 === 0;                                /* bands */
      else if (kind === 5) on = r() > 0.22;                                                /* scatter */
      if (!on) continue;
      var hp = 1; if (lv > 1 && r() < 0.18 + lv * 0.04) hp = 2; if (lv > 3 && r() < 0.06 + lv * 0.02) hp = 3;
      bricks.push({ x: 12 + x * (BW + 4), y: TOP + y * (BH + 5), w: BW, h: BH, hp: hp, max: hp, hue: HUES[(y + Math.floor(lv / 2)) % HUES.length], flash: 0 });
    }
    return bricks;
  }
  function baseSpeed() { var p = g.opt('pace'); return (p === 'calm' ? 250 : p === 'rapid' ? 360 : 300) + Math.min(S.level - 1, 8) * 12; }

  function newBall() { return { x: S.pad.x, y: PADY - 7, vx: 0, vy: 0, r: 6, held: true, hold: 0, off: 0 }; }
  function newGame() {
    S = { level: 1, lives: 3, score: 0, pad: { x: LW / 2, y: PADY, w: 72, base: 72 }, balls: [], caps: [], fx: { wide: 0, pierce: 0, magnet: 0, slow: 0 }, bricks: buildLevel(1), clear: 0 };
    S.balls.push(newBall()); parts = [];
    g.setScore(0); g.stat('lv', 1); g.stat('lives', 3);
  }
  function launch() {
    if (!S || g.state !== 'play') return;
    S.balls.forEach(function (b) {
      if (!b.held) return;
      var sp = baseSpeed(), a = (b.off / (S.pad.w / 2)) * 0.6 + (Math.random() - 0.5) * 0.25;
      b.held = false; b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp;
      GK.sfx.tone(440, 0.08, { type: 'triangle', vol: 0.12, to: 660 });
    });
  }

  /* ---------- input ---------- */
  var drag = null;
  g.stage.addEventListener('pointerdown', function (e) {
    if (g.state !== 'play' || !S) return;
    var r = g.stage.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, px: S.pad.x, moved: 0, t: performance.now(), type: e.pointerType };
    if (e.pointerType === 'mouse') { S.pad.x = (e.clientX - r.left - ox) / sc; launch(); drag = null; }
    try { g.stage.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
  });
  g.stage.addEventListener('pointermove', function (e) {
    if (g.state !== 'play' || !S) return;
    var r = g.stage.getBoundingClientRect();
    if (e.pointerType === 'mouse') { S.pad.x = (e.clientX - r.left - ox) / sc; return; }
    if (!drag || drag.id !== e.pointerId) return;
    var dx = e.clientX - drag.sx; drag.moved = Math.max(drag.moved, Math.abs(dx));
    S.pad.x = drag.px + dx / sc * 1.15;
  });
  function up(e) {
    if (drag && drag.id === e.pointerId) { if (drag.moved < 10 && performance.now() - drag.t < 450) launch(); drag = null; }
  }
  g.stage.addEventListener('pointerup', up); g.stage.addEventListener('pointercancel', function () { drag = null; });
  document.addEventListener('keydown', function (e) {
    if (GK.typing()) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.l = true; if (g.state === 'play') e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.r = true; if (g.state === 'play') e.preventDefault(); }
    else if ((k === ' ' || k === 'ArrowUp') && g.state === 'play') { e.preventDefault(); launch(); }
  });
  document.addEventListener('keyup', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = false;
  });

  /* ---------- physics ---------- */
  function burst(x, y, hue, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = 40 + Math.random() * 160; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.4, t: 0, hue: hue, s: 2 + Math.random() * 3 }); } }
  function hitBrick(b, br) {
    br.hp--; br.flash = 0.12; S.score += 10; g.setScore(S.score);
    if (br.hp <= 0) {
      S.score += 5 * S.level; g.setScore(S.score); g.bump();
      burst(br.x + br.w / 2, br.y + br.h / 2, br.hue, 12); shake = Math.min(6, shake + 2.5);
      GK.sfx.tone(520 + Math.random() * 380, 0.12, { type: 'triangle', vol: 0.12, to: 1200 });
      if (Math.random() < 0.15) { var ks = Object.keys(POW), k = ks[Math.floor(Math.random() * ks.length)]; S.caps.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, k: k }); }
      return true;
    }
    GK.sfx.tone(300, 0.06, { type: 'square', vol: 0.06 });
    return false;
  }
  function power(k) {
    GK.sfx.notes([[660, 0.07], [880, 0.07], [1180, 0.1]], { vol: 0.1 }); S.score += 20; g.setScore(S.score);
    if (k === 'split') {
      var add = [];
      S.balls.forEach(function (b) {
        if (b.held) return;
        var sp = Math.hypot(b.vx, b.vy) || baseSpeed();
        [-0.45, 0.45].forEach(function (d) { var a = Math.atan2(b.vx, -b.vy) + d; add.push({ x: b.x, y: b.y, vx: Math.sin(a) * sp, vy: -Math.abs(Math.cos(a) * sp), r: 6, held: false, hold: 0, off: 0 }); });
      });
      S.balls = S.balls.concat(add.slice(0, Math.max(0, 9 - S.balls.length)));
    } else S.fx[k] = k === 'pierce' ? 8 : 12;
  }
  function loseLife() {
    S.lives--; g.stat('lives', Math.max(0, S.lives)); shake = 8;
    GK.sfx.tone(220, 0.35, { type: 'sawtooth', vol: 0.1, to: 70 }); GK.sfx.buzz();
    if (S.lives <= 0) { g.over({ title: 'Out of orbs', text: 'You reached level ' + S.level + '.', score: S.score }); return; }
    S.fx = { wide: 0, pierce: 0, magnet: 0, slow: 0 }; S.caps = []; S.balls = [newBall()];
  }
  function step(dt) {
    var p = S.pad;
    p.w += ((S.fx.wide > 0 ? 116 : p.base) - p.w) * Math.min(1, dt * 10);
    if (keys.l) p.x -= 460 * dt; if (keys.r) p.x += 460 * dt;
    p.x = GK.clamp(p.x, p.w / 2 + 2, LW - p.w / 2 - 2); p.y = PADY;
    for (var k in S.fx) if (S.fx[k] > 0) S.fx[k] = Math.max(0, S.fx[k] - dt);
    var slow = S.fx.slow > 0 ? 0.68 : 1;
    for (var i = S.balls.length - 1; i >= 0; i--) {
      var b = S.balls[i];
      if (b.held) { b.x = p.x + b.off; b.y = p.y - b.r - 1; if (S.fx.magnet > 0 || b.hold > 0) { b.hold -= dt; if (b.hold < -2.5) launch(); } continue; }
      b.x += b.vx * dt * slow; b.y += b.vy * dt * slow;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); GK.sfx.tone(820, 0.03, { vol: 0.04 }); }
      if (b.x > LW - b.r) { b.x = LW - b.r; b.vx = -Math.abs(b.vx); GK.sfx.tone(820, 0.03, { vol: 0.04 }); }
      if (b.y < b.r + 30) { b.y = b.r + 30; b.vy = Math.abs(b.vy); GK.sfx.tone(820, 0.03, { vol: 0.04 }); }
      /* paddle */
      if (b.vy > 0 && b.y + b.r >= p.y - 6 && b.y - b.r <= p.y + 6 && b.x >= p.x - p.w / 2 - b.r && b.x <= p.x + p.w / 2 + b.r) {
        var off = GK.clamp((b.x - p.x) / (p.w / 2), -1, 1), sp = baseSpeed(), a = off * 1.05;
        b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; b.y = p.y - 6 - b.r;
        if (S.fx.magnet > 0) { b.held = true; b.off = b.x - p.x; b.hold = 0; b.vx = b.vy = 0; }
        GK.sfx.tone(360, 0.07, { type: 'triangle', vol: 0.1, to: 480 });
      }
      /* prisms */
      for (var j = S.bricks.length - 1; j >= 0; j--) {
        var br = S.bricks[j];
        var cx = GK.clamp(b.x, br.x, br.x + br.w), cy = GK.clamp(b.y, br.y, br.y + br.h), dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy > b.r * b.r) continue;
        var dead = hitBrick(b, br); if (dead) S.bricks.splice(j, 1);
        if (S.fx.pierce > 0) continue;
        var penX = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r)), penY = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
        if (penX < penY) { b.vx = b.x < br.x + br.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); }
        else { b.vy = b.y < br.y + br.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); }
        break;
      }
      if (b.y - b.r > LH) S.balls.splice(i, 1);
    }
    if (!S.balls.length) { loseLife(); return; }
    /* capsules */
    for (var c = S.caps.length - 1; c >= 0; c--) {
      var cp = S.caps[c]; cp.y += 120 * dt;
      if (cp.y + 8 >= p.y - 6 && cp.y - 8 <= p.y + 6 && Math.abs(cp.x - p.x) <= p.w / 2 + 22) { power(cp.k); S.caps.splice(c, 1); }
      else if (cp.y > LH + 20) S.caps.splice(c, 1);
    }
    if (!S.bricks.length) nextLevel();
  }
  function nextLevel() {
    S.level++; S.score += 100 * (S.level - 1); g.setScore(S.score); g.bump(); g.stat('lv', S.level);
    GK.sfx.notes([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.2]], { vol: 0.12 });
    S.bricks = buildLevel(S.level); S.caps = []; S.balls = [newBall()]; S.fx.pierce = 0; S.clear = 1.4;
  }

  /* ---------- drawing ---------- */
  function hsl(h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }
  function prism(br) {
    var c = g.ctx, x = br.x, y = br.y, w = br.w, h = br.h, l = col.dark ? 58 : 52, cut = 5;
    var gr = c.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, hsl(br.hue, 90, l + 16)); gr.addColorStop(0.5, hsl(br.hue + 25, 85, l)); gr.addColorStop(1, hsl(br.hue + 50, 80, l - 14));
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(x + cut, y); c.lineTo(x + w - cut, y); c.lineTo(x + w, y + h / 2); c.lineTo(x + w - cut, y + h); c.lineTo(x + cut, y + h); c.lineTo(x, y + h / 2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x + cut, y); c.lineTo(x + w - cut, y); c.lineTo(x + w * 0.62, y + h / 2); c.lineTo(x + w * 0.3, y + h / 2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(x + w * 0.3, y + h / 2); c.lineTo(x + w * 0.62, y + h / 2); c.lineTo(x + w - cut, y + h); c.lineTo(x + cut, y + h); c.closePath(); c.fill();
    if (br.max > 1) { c.fillStyle = 'rgba(255,255,255,.9)'; for (var i = 0; i < br.hp; i++) { c.beginPath(); c.arc(x + w / 2 + (i - (br.hp - 1) / 2) * 7, y + h / 2, 2.2, 0, 7); c.fill(); } }
    if (br.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + br.flash * 5 + ')'; c.fillRect(x, y, w, h); }
  }
  function draw(dt, t) {
    var c = g.ctx, W = g.W, H = g.H; if (!W) return;
    var bg = c.createLinearGradient(0, 0, 0, H);
    if (col.dark) { bg.addColorStop(0, '#120f22'); bg.addColorStop(1, '#1d1433'); } else { bg.addColorStop(0, '#fdf8ff'); bg.addColorStop(1, '#f1e6fb'); }
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save();
    var sx = shake > 0 ? (Math.random() - 0.5) * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    c.translate(ox + sx, oy + sy); c.scale(sc, sc);
    /* playfield */
    c.strokeStyle = col.dark ? 'rgba(244,114,182,.28)' : 'rgba(190,60,140,.22)'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect ? c.roundRect(1, 29, LW - 2, LH - 30, 14) : c.rect(1, 29, LW - 2, LH - 30); c.stroke();
    c.fillStyle = col.dark ? 'rgba(255,255,255,.04)' : 'rgba(120,60,160,.05)';
    for (var gx = 30; gx < LW; gx += 30) c.fillRect(gx, 30, 1, LH - 30);
    if (!S) { c.restore(); return; }
    S.bricks.forEach(function (br) { if (br.flash > 0) br.flash -= dt; prism(br); });
    /* capsules */
    S.caps.forEach(function (cp) {
      var P = POW[cp.k]; c.fillStyle = P.c; c.beginPath();
      if (c.roundRect) c.roundRect(cp.x - 24, cp.y - 8, 48, 16, 8); else c.rect(cp.x - 24, cp.y - 8, 48, 16);
      c.fill(); c.fillStyle = '#17130f'; c.font = '800 8.5px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(P.label, cp.x, cp.y + 0.5);
    });
    /* paddle */
    var p = S.pad, pg = c.createLinearGradient(p.x - p.w / 2, 0, p.x + p.w / 2, 0);
    pg.addColorStop(0, '#f472b6'); pg.addColorStop(0.5, S.fx.magnet > 0 ? '#a78bfa' : '#fb7185'); pg.addColorStop(1, '#38bdf8');
    c.shadowColor = 'rgba(244,114,182,.6)'; c.shadowBlur = 14; c.fillStyle = pg; c.beginPath();
    if (c.roundRect) c.roundRect(p.x - p.w / 2, p.y - 6, p.w, 12, 6); else c.rect(p.x - p.w / 2, p.y - 6, p.w, 12);
    c.fill(); c.shadowBlur = 0;
    /* orbs */
    S.balls.forEach(function (b) {
      c.fillStyle = S.fx.pierce > 0 ? '#f472b6' : (col.dark ? '#ffffff' : '#2a1640');
      c.shadowColor = S.fx.pierce > 0 ? '#f472b6' : (col.dark ? '#c4b5fd' : 'rgba(80,40,120,.5)'); c.shadowBlur = 12;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.shadowBlur = 0;
    });
    /* particles */
    parts.forEach(function (q) { c.fillStyle = hsl(q.hue, 90, 62, 1 - q.t / q.life); c.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); });
    /* active power-ups along the top */
    var fx = Object.keys(S.fx).filter(function (k) { return S.fx[k] > 0; }), px = 8;
    c.font = '700 10px system-ui,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
    fx.forEach(function (k) { var P = POW[k], w = 64; c.fillStyle = P.c; c.globalAlpha = 0.9; c.fillRect(px, 8, w * (S.fx[k] / 12), 14); c.globalAlpha = 1; c.strokeStyle = P.c; c.strokeRect(px, 8, w, 14); c.fillStyle = col.ink; c.fillText(P.label, px + 4, 15.5); px += w + 6; });
    if (S.balls.some(function (b) { return b.held; }) && g.state === 'play') {
      c.fillStyle = col.dark ? 'rgba(255,255,255,.75)' : 'rgba(40,20,60,.7)'; c.font = '600 13px system-ui,sans-serif'; c.textAlign = 'center';
      c.fillText(GK.isPhone() ? 'Tap to launch' : 'Click or press Space to launch', LW / 2, PADY - 60);
    }
    if (S.clear > 0) { c.globalAlpha = Math.min(1, S.clear); c.fillStyle = col.ink; c.font = '800 30px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('Level ' + S.level, LW / 2, LH * 0.62); c.globalAlpha = 1; }
    c.restore();
  }

  var acc = 0, FIX = 1 / 240;
  GK.raf(function (dt, t) {
    if (S && g.state === 'play') {
      acc += dt; while (acc >= FIX) { step(FIX); acc -= FIX; if (g.state !== 'play') { acc = 0; break; } }
      if (S.clear > 0) S.clear -= dt;
    } else acc = 0;
    if (g.state !== 'pause') {
      shake = Math.max(0, shake - dt * 20);
      for (var i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; if (q.t > q.life) parts.splice(i, 1); }
    }
    draw(dt, t);
  });

  layout(g.W || 360, g.H || 500);
  newGame();
  g.intro();
  window.__pb = function () { return S; };
})();
