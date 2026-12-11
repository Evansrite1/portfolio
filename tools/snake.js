/* Snake page, made for phones: swipe on the board, an on-screen joystick or d-pad, or arrow keys and WASD.
   Smooth movement between steps, full screen play on phones, crisp on any screen, pause, sound and a saved best score.
   The rules live in snake-core.js; this file draws the game inside the shared games kit (/tools/games/kit.js). */
(function () {
  'use strict';
  var root = document.getElementById('snake'); if (!root || !window.SnakeCore) return;
  if (window.GK) boot();
  else { var s = document.createElement('script'); s.src = '/tools/games/kit.js'; s.onload = boot; document.head.appendChild(s); }

  function boot() {
    var GK = window.GK, SC = window.SnakeCore;
    root.innerHTML = ''; root.className = 'tool gk-tool'; root.removeAttribute('style');
    var css = document.createElement('style');
    css.textContent = '.sn-ctl{display:flex;justify-content:center;align-items:center;padding:4px 0 2px;touch-action:none;user-select:none;-webkit-user-select:none}'
      + '.sn-dpad{display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,60px);gap:6px}'
      + '.sn-dpad button{border-radius:18px;border:1px solid color-mix(in srgb,var(--line) 60%,var(--a));background:color-mix(in srgb,var(--raised) 90%,var(--a));color:var(--ink);display:grid;place-items:center;padding:0;cursor:pointer;touch-action:none}'
      + '.sn-dpad button svg{width:26px;height:26px}.sn-dpad button.hit{background:var(--a);color:var(--on-a,#17130f);transform:scale(.94)}'
      + '.sn-dpad .u{grid-column:2;grid-row:1}.sn-dpad .l{grid-column:1;grid-row:2}.sn-dpad .r{grid-column:3;grid-row:2}.sn-dpad .d{grid-column:2;grid-row:3}'
      + '.sn-joy{position:relative;width:150px;height:150px;border-radius:50%;border:1px solid color-mix(in srgb,var(--line) 50%,var(--a));background:radial-gradient(circle,color-mix(in srgb,var(--a) 14%,var(--raised)),var(--raised) 70%);box-shadow:inset 0 0 0 10px color-mix(in srgb,var(--a) 6%,transparent);touch-action:none;cursor:grab}'
      + '.sn-joy i{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:var(--a);box-shadow:0 10px 24px -8px color-mix(in srgb,var(--a) 90%,transparent);transition:transform .12s}'
      + '.sn-joy.drag i{transition:none}'
      + '@media (max-height:700px){.gk.gk-on .sn-dpad{grid-template-columns:repeat(3,54px);grid-template-rows:repeat(3,48px)}.gk.gk-on .sn-joy{width:124px;height:124px}}';
    document.head.appendChild(css);

    var SPEEDS = { chill: 150, normal: 112, fast: 80 };
    var st, prev, queue = [], acc = 0, cell = 20, ox = 0, oy = 0, parts = [], col = {}, flash = 0, t0 = 0;

    var g = GK.create({
      root: root, key: 'snake', title: 'Snake', canvas: true, ratio: 1,
      best: { key: 'snake.best' },
      intro: { title: 'Snake', text: 'Eat the glowing food to grow. Do not hit the walls or your own tail.', button: 'Play' },
      settings: [
        { key: 'control', label: 'Controls', options: [['swipe', 'Swipe'], ['joy', 'Joystick'], ['pad', 'D-pad']], def: 'swipe' },
        { key: 'speed', label: 'Speed', options: [['chill', 'Chill'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
        { key: 'walls', label: 'Walls', options: [['solid', 'Solid'], ['wrap', 'Wrap around']], def: 'solid' }
      ],
      hint: 'Swipe on the board, use the joystick or d-pad, or the arrow keys and W A S D. P pauses.',
      onStart: newGame,
      onResize: function () { if (!g) return; if (g.state === 'play' && st && st.score === 0 && performance.now() - t0 < 900) { var q = queue.slice(); fresh(); queue = q; } layout(); draw(0); },
      onSetting: function (k) { if (!g) return; if (k === 'control') controls(); if (g.state !== 'play') { fresh(); draw(0); } },
      onTheme: function () { if (!g) return; colors(); draw(0); }
    });

    function colors() {
      var c = GK.colors();
      col = c.dark
        ? { bg: '#15120f', alt: '#1b1713', wall: '#ff5b52', snake: '#3ddc84', snake2: '#1f9d5c', head: '#5cf0a0', food: '#ff5b52', glow: 'rgba(255,91,82,.55)', eye: '#0e0c0a' }
        : { bg: '#fbf8f3', alt: '#f2ece3', wall: '#d1272f', snake: '#16a34a', snake2: '#0f7a37', head: '#22c55e', food: '#e23a3a', glow: 'rgba(226,58,58,.4)', eye: '#ffffff' };
    }

    /* the grid comes from the stage size when a game starts, so a phone held upright gets a tall board */
    function dims() {
      var W = g.W || 400, H = g.H || 400, c = GK.clamp(Math.floor(Math.min(W, H) / 16), 16, 34);
      return { cols: GK.clamp(Math.floor(W / c), 10, 40), rows: GK.clamp(Math.floor(H / c), 10, 40) };
    }
    function fresh() { var n = dims(); st = SC.create(n.cols, n.rows, g.opt('walls') === 'wrap'); prev = st.snake.map(function (p) { return { x: p.x, y: p.y }; }); queue = []; acc = 0; parts = []; layout(); }
    function layout() { if (!st) return; cell = Math.min(g.W / st.w, g.H / st.h); ox = (g.W - cell * st.w) / 2; oy = (g.H - cell * st.h) / 2; }
    function newGame() { fresh(); g.setScore(0); t0 = performance.now(); }
    function interval() { return SPEEDS[g.opt('speed')] * Math.max(0.68, 1 - st.score * 0.006); }

    function want(dir) {
      if (g.state !== 'play' || !st.alive) return;
      var last = queue.length ? queue[queue.length - 1] : st.dir;
      if (dir === last || SC.opposite(dir, last) || queue.length >= 2) return;
      queue.push(dir);
    }

    function tick() {
      prev = st.snake.map(function (p) { return { x: p.x, y: p.y }; });
      var before = st.score, d = queue.shift();
      SC.step(st, d);
      if (st.score > before) {
        g.setScore(st.score); g.bump(); flash = 1;
        var h = st.snake[0]; burst(h.x + 0.5, h.y + 0.5);
        GK.sfx.tone(520 + Math.min(st.score, 30) * 14, 0.09, { type: 'triangle', vol: 0.14 }); GK.sfx.tone(880 + Math.min(st.score, 30) * 14, 0.08, { type: 'sine', vol: 0.08, delay: 0.05 });
      }
      if (!st.alive) {
        var full = st.food === null;
        GK.sfx.noise(0.35, { vol: 0.25, freq: 300 }); GK.sfx.tone(220, 0.4, { type: 'sawtooth', vol: 0.08, to: 70 }); GK.sfx.buzz();
        var h2 = st.snake[0]; burst(h2.x + 0.5, h2.y + 0.5, true);
        setTimeout(function () { g.over({ title: full ? 'You filled the board' : 'Crash', text: 'Length ' + st.snake.length + '. Swipe, joystick or keys, your choice.' }); }, 380);
        return false;
      }
      return true;
    }
    function burst(x, y, big) {
      for (var i = 0; i < (big ? 26 : 14); i++) { var a = Math.random() * 6.283, v = GK.rnd(2, big ? 9 : 6); parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: big ? col.snake : col.food }); }
    }

    GK.raf(function (dt, now) {
      if (!st) return;
      if (g.state === 'play' && st.alive) {
        acc += dt * 1000; var iv = interval();
        while (acc >= iv) { acc -= iv; if (!tick()) { acc = 0; break; } }
      }
      parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt * 1.6; });
      parts = parts.filter(function (p) { return p.life > 0; });
      flash = Math.max(0, flash - dt * 3);
      draw(st.alive && g.state === 'play' ? Math.min(1, acc / interval()) : 1, now);
    });

    function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

    function draw(alpha, now) {
      var ctx = g.ctx; if (!ctx || !st) return;
      now = now || performance.now();
      ctx.clearRect(0, 0, g.W, g.H);
      var bw = cell * st.w, bh = cell * st.h;
      ctx.save(); rr(ctx, ox, oy, bw, bh, Math.min(18, cell * 0.8)); ctx.fillStyle = col.bg; ctx.fill(); ctx.clip();
      ctx.fillStyle = col.alt;
      for (var y = 0; y < st.h; y++) for (var x = (y % 2); x < st.w; x += 2) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      if (flash > 0) { ctx.fillStyle = col.glow; ctx.globalAlpha = flash * 0.15; ctx.fillRect(ox, oy, bw, bh); ctx.globalAlpha = 1; }
      /* food: a pulsing orb */
      if (st.food) {
        var fx = ox + (st.food.x + 0.5) * cell, fy = oy + (st.food.y + 0.5) * cell, pr = cell * (0.3 + Math.sin(now / 180) * 0.04);
        var gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, cell * 0.9); gr.addColorStop(0, col.glow); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(fx - cell, fy - cell, cell * 2, cell * 2);
        ctx.fillStyle = col.food; ctx.beginPath(); ctx.arc(fx, fy, pr, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(fx - pr * 0.35, fy - pr * 0.35, pr * 0.28, 0, 6.283); ctx.fill();
      }
      /* the body: one smooth rounded line through each segment, slid between steps */
      var pts = st.snake.map(function (p, i) {
        var f = prev[Math.min(i, prev.length - 1)] || p, k = alpha;
        if (Math.abs(f.x - p.x) > 1 || Math.abs(f.y - p.y) > 1) k = 1;      /* wrapped across the edge: no slide */
        return { x: ox + (f.x + (p.x - f.x) * k + 0.5) * cell, y: oy + (f.y + (p.y - f.y) * k + 0.5) * cell };
      });
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (!st.alive) ctx.globalAlpha = 0.55;
      [[col.snake2, 0.78], [col.snake, 0.62]].forEach(function (layer) {
        ctx.strokeStyle = layer[0]; ctx.lineWidth = cell * layer[1]; ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          if (i === 0 || Math.abs(pts[i].x - pts[i - 1].x) > cell * 1.5 || Math.abs(pts[i].y - pts[i - 1].y) > cell * 1.5) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
        }
        if (pts.length === 1) ctx.lineTo(pts[0].x + 0.1, pts[0].y);
        ctx.stroke();
      });
      /* head and eyes */
      var hp = pts[0], dv = SC.DIRS[st.dir];
      ctx.fillStyle = col.head; ctx.beginPath(); ctx.arc(hp.x, hp.y, cell * 0.42, 0, 6.283); ctx.fill();
      var ex = -dv.y, ey = dv.x;
      [1, -1].forEach(function (sgn) {
        var cx = hp.x + dv.x * cell * 0.14 + ex * sgn * cell * 0.19, cy = hp.y + dv.y * cell * 0.14 + ey * sgn * cell * 0.19;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.12, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cx + dv.x * cell * 0.04, cy + dv.y * cell * 0.04, cell * 0.06, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(ox + p.x * cell, oy + p.y * cell, cell * 0.12 * p.life + 1, 0, 6.283); ctx.fill(); });
      ctx.globalAlpha = 1;
      ctx.restore();
      if (g.opt('walls') === 'solid') { ctx.strokeStyle = col.wall; ctx.lineWidth = 2.5; rr(ctx, ox + 1.25, oy + 1.25, bw - 2.5, bh - 2.5, Math.min(18, cell * 0.8)); ctx.stroke(); }
      else { ctx.setLineDash([6, 8]); ctx.strokeStyle = col.snake; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; rr(ctx, ox + 1, oy + 1, bw - 2, bh - 2, Math.min(18, cell * 0.8)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    }

    /* on-screen controls under the board */
    var ARROW = { up: 'M12 6l-6 8h12z', down: 'M12 18l-6-8h12z', left: 'M6 12l8-6v12z', right: 'M18 12l-8-6v12z' };
    function controls() {
      var mode = g.opt('control'); g.pad.innerHTML = '';
      if (mode === 'pad') {
        var dp = document.createElement('div'); dp.className = 'sn-ctl';
        dp.innerHTML = '<div class="sn-dpad">' + ['up', 'left', 'right', 'down'].map(function (k) { return '<button type="button" class="' + k[0] + '" data-d="' + k + '" aria-label="' + k + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ARROW[k] + '" fill="currentColor"/></svg></button>'; }).join('') + '</div>';
        [].forEach.call(dp.querySelectorAll('button'), function (b) {
          b.addEventListener('pointerdown', function (e) { e.preventDefault(); want(b.dataset.d); b.classList.add('hit'); GK.sfx.tone(300, 0.03, { type: 'square', vol: 0.03 }); });
          ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { b.classList.remove('hit'); }); });
        });
        g.pad.appendChild(dp);
      } else if (mode === 'joy') {
        var wrap = document.createElement('div'); wrap.className = 'sn-ctl';
        wrap.innerHTML = '<div class="sn-joy" role="application" aria-label="Joystick"><i></i></div>';
        var j = wrap.querySelector('.sn-joy'), knob = j.querySelector('i'), pid = null, lastD = null;
        var move = function (e) {
          var r = j.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy), lim = r.width * 0.32;
          var k = m > lim ? lim / m : 1; knob.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)';
          if (m < 14) return;
          var d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          if (d !== lastD) { lastD = d; want(d); }
        };
        j.addEventListener('pointerdown', function (e) { e.preventDefault(); pid = e.pointerId; lastD = null; j.classList.add('drag'); try { j.setPointerCapture(pid); } catch (x) { /* ignore */ } move(e); });
        j.addEventListener('pointermove', function (e) { if (e.pointerId === pid) move(e); });
        var up = function (e) { if (e.pointerId !== pid) return; pid = null; lastD = null; j.classList.remove('drag'); knob.style.transform = ''; };
        j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
        g.pad.appendChild(wrap);
      }
      setTimeout(g.resize, 30);
    }

    GK.swipe(g.stage, function (d) { want(d); }, { repeat: true, min: 18, mouse: false });
    document.addEventListener('keydown', function (e) {
      if (GK.typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      var d = GK.KEYDIR[e.key]; if (!d) return;
      if (g.state === 'idle') { e.preventDefault(); g.start(); want(d); return; }
      if (g.state === 'play') { e.preventDefault(); want(d); }
    });

    colors(); controls(); fresh(); g.intro(); draw(1);
  }
})();
