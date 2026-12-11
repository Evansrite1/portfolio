/* Offline runner: jump over the pillars, duck under the flyers. Tap the left side of the game to jump and hold the right side to duck,
   or use Space, Up and Down. Full screen on phones, smooth at 60 frames a second, sharp on any screen.
   Everything about it can be changed in the design panel: the runner (shape, colour, name), the world, the speed, the jump and the obstacles.
   An original game, drawn with shapes. The frame (score bar, pause, sound, full screen) is the shared games kit (/tools/games/kit.js). */
(function () {
  'use strict';
  var root = document.getElementById('runner'); if (!root) return;
  if (window.GK) boot();
  else { var s = document.createElement('script'); s.src = '/tools/games/kit.js'; s.onload = boot; document.head.appendChild(s); }

  function boot() {
    var GK = window.GK, $ = function (id) { return document.getElementById(id); };
    var OPT = { shape: 'block', color: '#ff5b52', name: 'Runner', theme: 'day', start: 'normal', accel: 'gentle', jump: 55, gravity: 50, pillars: true, flyers: true, coins: true, sound: true };
    try { Object.assign(OPT, JSON.parse(localStorage.getItem('runner.opt') || '{}')); } catch (e) { /* ignore */ }
    var THEMES = { day: { sky: '#cfe8ff', sky2: '#eef7ff', far: '#b7d3ee', ground: '#8a6d3b', dirt: '#6f562c', line: '#5b4724', ink: '#223', obs: '#3a3a3a' },
      night: { sky: '#0b1020', sky2: '#1a2340', far: '#16203a', ground: '#232a3b', dirt: '#1a2030', line: '#394258', ink: '#eaf0ff', obs: '#8ea0c8' },
      desert: { sky: '#ffd99a', sky2: '#fff1d2', far: '#f3c987', ground: '#d9a45a', dirt: '#b9843f', line: '#a8742f', ink: '#4a2f10', obs: '#5a3a1a' },
      neon: { sky: '#12002b', sky2: '#300060', far: '#2a0a52', ground: '#1b0040', dirt: '#120030', line: '#00f0ff', ink: '#ffffff', obs: '#00f0ff' },
      forest: { sky: '#cfeed6', sky2: '#f0fbf2', far: '#9fd3ac', ground: '#5c8a4a', dirt: '#46703a', line: '#3b5f2d', ink: '#123', obs: '#2d3b2a' } };
    var SPEED0 = { easy: 300, normal: 380, fast: 470, crazy: 560 }, ACCEL = { none: 0, gentle: 6, steady: 11, wild: 18 };
    var S, LW = 800, LH = 260, GROUND = 205, SC = 1, keyDuck = false, duckers = {}, jumpBuf = 0, taps = [], tlast = -1;

    function save() { try { localStorage.setItem('runner.opt', JSON.stringify(OPT)); } catch (e) { /* ignore */ } }

    /* the frame replaces the old game card; the design panel stays */
    var oldCard = root.querySelector('.card:not(.gm-card)'), holder = document.createElement('div');
    holder.className = 'rn-frame';
    if (oldCard) root.replaceChild(holder, oldCard); else root.insertBefore(holder, root.firstChild);
    root.classList.add('gk-tool'); root.style.display = 'grid'; root.style.gap = '18px';
    var snd = $('rn-sound'); if (snd && snd.closest('label')) snd.closest('label').style.display = 'none';
    var help = root.querySelector('.gm-card .help');
    if (help) help.textContent = 'Space or Up to jump, Down to duck (in the air Down drops you faster). On a phone, tap the left side to jump and hold the right side to duck. Your design and best distance are saved in your browser.';

    var g = GK.create({
      root: holder, key: 'runner', title: 'Offline runner', canvas: true, ratio: 800 / 300,
      score: 'Distance', best: { key: 'runner.best' }, stats: [{ id: 'coins', label: 'Coins', value: 0 }],
      intro: { title: 'Offline runner', text: 'Left side: jump. Right side: duck.<br>Space or Up to jump, Down to duck on a keyboard.', button: 'Run' },
      hint: 'Left side: jump. Right side: duck. Space or Up to jump, Down to duck.',
      onStart: function () { reset(); S.running = true; },
      onResize: function (w, h) { world(w, h); if (g) draw(); }
    });

    function world(w, h) {
      SC = Math.min(h / 260, w / 520); LW = w / SC; LH = h / SC;
      GROUND = Math.min(LH - 55, Math.max(205, LH * 0.7));
    }
    function reset() {
      S = { y: 0, vy: 0, duck: false, over: false, running: false, speed: SPEED0[OPT.start] || 380, dist: 0, coins: 0, obs: [], nextObs: 1.1, t: 0, run: 0,
        clouds: [0.15, 0.5, 0.82].map(function (f, i) { return { x: f * LW, y: 30 + i * 18 }; }) };
      tlast = -1; g.setScore(0); g.stat('coins', 0); draw();
    }
    function sound(f, d, o) { GK.sfx.tone(f, d, o); }
    function jump() {
      if (g.state !== 'play' || !S.running) return;
      if (S.y === 0) { S.vy = 380 + OPT.jump * 6.2; sound(520, 0.09, { type: 'square', vol: 0.06, to: 820 }); }
      else jumpBuf = 0.14;                         /* pressed just before landing: jump as soon as the feet touch down */
    }
    function spawn() {
      var kinds = []; if (OPT.pillars) kinds.push('pillar', 'tall', 'double'); if (OPT.flyers) kinds.push('flyer'); if (!kinds.length) kinds.push('pillar');
      var k = kinds[Math.floor(Math.random() * kinds.length)], o = { x: LW + 30, k: k };
      if (k === 'pillar') { o.w = 26; o.h = 44; } else if (k === 'tall') { o.w = 30; o.h = 66; } else if (k === 'double') { o.w = 58; o.h = 40; } else { o.w = 44; o.h = 24; o.y = Math.random() < 0.5 ? 40 : 14; }
      S.obs.push(o);
      if (OPT.coins && Math.random() < 0.55) S.obs.push({ x: LW + 30 + 130 + Math.random() * 120, k: 'coin', w: 14, h: 14, y: 60 + Math.random() * 60 });
      S.nextObs = (0.75 + Math.random() * 0.95) * Math.max(0.55, 380 / S.speed) + 0.25;
    }
    function box() { var low = S.duck && S.y === 0, h = low ? 24 : 42, w = low ? 50 : 38; return { x: 70, y: GROUND - S.y - h, w: w, h: h }; }
    function hit(o) {
      var b = box(), oy = o.k === 'flyer' || o.k === 'coin' ? GROUND - o.y - o.h : GROUND - o.h, pad = o.k === 'coin' ? 0 : 5;
      return b.x + pad < o.x + o.w - pad && b.x + b.w - pad > o.x + pad && b.y + pad < oy + o.h - pad && b.y + b.h - pad > oy + pad;
    }
    function ducking() { return keyDuck || Object.keys(duckers).length > 0; }
    function update(dt) {
      if (!S.running || S.over) return;
      S.t += dt; S.run += dt; S.speed += ACCEL[OPT.accel] * dt; S.dist += S.speed * dt / 12;
      var gr = 1100 + OPT.gravity * 14;
      if (S.y > 0 || S.vy > 0) { S.vy -= gr * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; if (jumpBuf > 0) { jumpBuf = 0; jump(); } } }
      jumpBuf = Math.max(0, jumpBuf - dt);
      S.duck = ducking() && S.y === 0;
      if (ducking() && S.y > 0) S.vy -= gr * 0.9 * dt;              /* ducking in the air drops faster */
      S.nextObs -= dt; if (S.nextObs <= 0) spawn();
      for (var i = S.obs.length - 1; i >= 0; i--) {
        var o = S.obs[i]; o.x -= S.speed * dt;
        if (o.x + o.w < -10) { S.obs.splice(i, 1); continue; }
        if (hit(o)) {
          if (o.k === 'coin') { S.coins++; S.dist += 25; S.obs.splice(i, 1); g.stat('coins', S.coins); sound(988, 0.06, { type: 'square', vol: 0.05 }); sound(1319, 0.1, { type: 'square', vol: 0.05, delay: 0.06 }); }
          else { gameOver(); return; }
        }
      }
      var sc = Math.floor(S.dist); if (sc !== tlast) { tlast = sc; g.setScore(sc); if (sc > 0 && sc % 100 === 0) { g.bump(); sound(1046, 0.08, { type: 'triangle', vol: 0.06 }); } }
      S.clouds.forEach(function (c) { c.x -= S.speed * dt * 0.15; if (c.x < -60) c.x = LW + 40; });
    }
    function gameOver() {
      S.over = true; S.running = false; g.setScore(Math.floor(S.dist)); GK.sfx.noise(0.3, { vol: 0.25, freq: 400 }); sound(180, 0.4, { type: 'sawtooth', vol: 0.07, to: 60 }); GK.sfx.buzz();
      draw();
      setTimeout(function () { g.over({ score: Math.floor(S.dist), title: (OPT.name || 'Runner') + ' crashed', text: 'Picked up ' + S.coins + ' coin' + (S.coins === 1 ? '' : 's') + '. Left side: jump. Right side: duck.' }); }, 300);
    }

    function body(ctx, x, y, w, h) {
      ctx.fillStyle = OPT.color;
      if (OPT.shape === 'round') { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill(); }
      else if (OPT.shape === 'triangle') { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); }
      else if (OPT.shape === 'rocket') { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.2, y + h * 0.2); ctx.quadraticCurveTo(x + w / 2, y - h * 0.15, x + w * 0.8, y + h * 0.2); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); }
      else { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 6); else ctx.rect(x, y, w, h); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.fillRect(x + w * 0.62, y + h * 0.22, 7, 7); ctx.fillStyle = '#111'; ctx.fillRect(x + w * 0.62 + 3, y + h * 0.22 + 2, 4, 4);
      if (S.running && S.y === 0 && !S.duck) { var k = Math.sin(S.t * 24) * 4; ctx.fillStyle = OPT.color; ctx.fillRect(x + 8 + k, y + h, 7, 4); ctx.fillRect(x + w - 15 - k, y + h, 7, 4); }
    }
    function draw() {
      var ctx = g.ctx; if (!ctx || !S) return;
      var T = THEMES[OPT.theme] || THEMES.day, d = g.dpr * SC;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      var sky = ctx.createLinearGradient(0, 0, 0, GROUND); sky.addColorStop(0, T.sky); sky.addColorStop(1, T.sky2);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, LW + 1, GROUND + 1);
      if (OPT.theme === 'night' || OPT.theme === 'neon') { ctx.fillStyle = 'rgba(255,255,255,.7)'; for (var st = 0; st < 40; st++) { var sx = (st * 137) % Math.max(1, LW), sy = (st * 53) % Math.max(1, GROUND - 60); ctx.fillRect(sx, sy, 1.6, 1.6); } }
      ctx.fillStyle = T.far; var off = (S.t * 20) % 200;
      for (var i = -1; i < LW / 200 + 2; i++) { ctx.beginPath(); ctx.moveTo(i * 200 - off, GROUND); ctx.lineTo(i * 200 + 90 - off, GROUND - 70); ctx.lineTo(i * 200 + 190 - off, GROUND); ctx.fill(); }
      ctx.fillStyle = OPT.theme === 'night' || OPT.theme === 'neon' ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.8)';
      S.clouds.forEach(function (c) { ctx.beginPath(); ctx.ellipse(c.x, c.y, 34, 12, 0, 0, 7); ctx.ellipse(c.x + 22, c.y - 6, 22, 10, 0, 0, 7); ctx.fill(); });
      ctx.fillStyle = T.ground; ctx.fillRect(0, GROUND, LW + 1, 40); ctx.fillStyle = T.dirt; ctx.fillRect(0, GROUND + 40, LW + 1, LH - GROUND);
      ctx.fillStyle = T.line; ctx.fillRect(0, GROUND, LW + 1, 3);
      var gx = (S.t * S.speed) % 40; for (var j = 0; j < LW / 40 + 1; j++) ctx.fillRect(j * 40 - gx, GROUND + 14 + (j % 3) * 9, 14, 2);
      S.obs.forEach(function (o) {
        if (o.k === 'coin') { var cy = GROUND - o.y - o.h; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(o.x + 7, cy + 7, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke(); return; }
        ctx.fillStyle = T.obs;
        if (o.k === 'flyer') { var fy = GROUND - o.y - o.h; ctx.beginPath(); ctx.ellipse(o.x + 22, fy + 12, 22, 9, 0, 0, 7); ctx.fill(); var f = Math.sin(S.t * 18) * 9; ctx.beginPath(); ctx.moveTo(o.x + 14, fy + 8); ctx.lineTo(o.x + 4, fy - 6 - f); ctx.lineTo(o.x + 30, fy + 6); ctx.fill(); }
        else if (o.k === 'double') { ctx.fillRect(o.x, GROUND - o.h, 24, o.h); ctx.fillRect(o.x + 34, GROUND - o.h + 6, 24, o.h - 6); }
        else ctx.fillRect(o.x, GROUND - o.h, o.w, o.h);
      });
      var b = box(); body(ctx, b.x, b.y, b.w, b.h);
      ctx.fillStyle = T.ink; ctx.font = '700 13px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(OPT.name || 'Runner', b.x - 4, Math.max(14, b.y - 8));
      /* the two touch zones, shown for the first seconds of a run */
      if (S.running && S.run < 3) {
        var a = Math.min(1, (3 - S.run) / 0.8) * 0.9, top = GROUND + 8;
        ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '700 15px system-ui,sans-serif'; ctx.fillStyle = '#fff';
        ctx.fillText('Tap here: JUMP', LW / 4, top + 26); ctx.fillText('Hold here: DUCK', LW * 3 / 4, top + 26);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(LW / 2 - 1, 10, 2, GROUND - 20);
        ctx.globalAlpha = 1;
      }
      taps.forEach(function (t) { ctx.globalAlpha = Math.max(0, t.life) * 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, 16 + (1 - t.life) * 40, 0, 7); ctx.stroke(); });
      ctx.globalAlpha = 1;
      if (S.over) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, LW + 1, LH + 1); }
    }
    GK.raf(function (dt) {
      if (!S) return;
      if (g.state === 'play') update(dt);
      taps.forEach(function (t) { t.life -= dt * 2.5; }); taps = taps.filter(function (t) { return t.life > 0; });
      draw();
    });

    /* touch and mouse: left half jumps, right half ducks while held */
    g.stage.addEventListener('pointerdown', function (e) {
      if (g.state !== 'play' || e.target !== g.canvas) return;
      e.preventDefault();
      var r = g.canvas.getBoundingClientRect(), x = e.clientX - r.left;
      taps.push({ x: x / SC, y: (e.clientY - r.top) / SC, life: 1 });
      if (x < r.width / 2) jump(); else { duckers[e.pointerId] = 1; sound(240, 0.05, { type: 'square', vol: 0.03 }); }
    });
    var lift = function (e) { delete duckers[e.pointerId]; };
    ['pointerup', 'pointercancel'].forEach(function (ev) { window.addEventListener(ev, lift); });
    document.addEventListener('keydown', function (e) {
      if (GK.typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (g.state === 'play') { e.preventDefault(); if (!e.repeat) jump(); } }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { if (g.state === 'play') { e.preventDefault(); keyDuck = true; } }
    });
    document.addEventListener('keyup', function (e) { if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keyDuck = false; });
    window.addEventListener('blur', function () { keyDuck = false; duckers = {}; });

    /* the design panel */
    function bind(id, key, num) {
      var el = $(id); if (!el) return;
      if (el.type === 'checkbox') el.checked = !!OPT[key]; else el.value = OPT[key];
      el.addEventListener('input', function () { OPT[key] = el.type === 'checkbox' ? el.checked : (num ? Number(el.value) : el.value); save(); if (key === 'start' && g.state !== 'play') reset(); else draw(); });
    }
    bind('rn-shape', 'shape'); bind('rn-color', 'color'); bind('rn-name', 'name'); bind('rn-theme', 'theme'); bind('rn-start', 'start'); bind('rn-accel', 'accel');
    bind('rn-jumph', 'jump', true); bind('rn-grav', 'gravity', true); bind('rn-pillars', 'pillars'); bind('rn-flyers', 'flyers'); bind('rn-coins', 'coins');
    var rs = $('rn-reset'); if (rs) rs.addEventListener('click', function () { try { localStorage.removeItem('runner.opt'); } catch (e) { /* ignore */ } location.reload(); });

    world(g.W || 800, g.H || 300); reset(); g.intro();
  }
})();
