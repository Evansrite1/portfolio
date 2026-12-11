/* Lumen Maze: guide a small light through a maze to the glowing exit before the time runs out.
   Only the space near the light is visible; the paths you have seen stay faintly drawn. Swipe or press an arrow and the light
   glides along the corridor until the next turn. Collect the shards for bonus points. Every level is a new, bigger maze. */
(function () {
  'use strict';
  var root = document.getElementById('gm-root'); if (!root || !window.GK) return;
  var g, C, fog, F;
  var M = null, P = null, level = 1, cell = 20, offX = 0, offY = 0, t = 0, queue = [], trail = [];

  /* a maze with a randomised depth-first search. walls[i] bits: 1 top, 2 right, 4 bottom, 8 left */
  function makeMaze(cols, rows) {
    var walls = new Array(cols * rows).fill(15), seen = new Array(cols * rows).fill(false), stack = [0];
    seen[0] = true;
    var D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
    while (stack.length) {
      var c = stack[stack.length - 1], x = c % cols, y = (c / cols) | 0, opts = [];
      for (var k = 0; k < 4; k++) { var nx = x + D[k][0], ny = y + D[k][1]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx]) opts.push(k); }
      if (!opts.length) { stack.pop(); continue; }
      var o = opts[Math.floor(Math.random() * opts.length)], n = (y + D[o][1]) * cols + x + D[o][0];
      walls[c] &= ~D[o][2]; walls[n] &= ~D[o][3]; seen[n] = true; stack.push(n);
    }
    for (var extra = 0; extra < Math.floor(cols * rows / 14); extra++) {            /* a few loops so there is more than one way */
      var r = Math.floor(Math.random() * cols * rows), rx = r % cols, ry = (r / cols) | 0;
      if (rx < cols - 1 && Math.random() < 0.5) { walls[r] &= ~2; walls[r + 1] &= ~8; } else if (ry < rows - 1) { walls[r] &= ~4; walls[r + cols] &= ~1; }
    }
    return walls;
  }
  /* the cell furthest from the start, by walking distance, is the exit */
  function far(walls, cols, rows, from) {
    var dist = new Array(cols * rows).fill(-1), q = [from], best = from; dist[from] = 0;
    while (q.length) {
      var c = q.shift(), x = c % cols;
      [[1, -cols], [2, 1], [4, cols], [8, -1]].forEach(function (s) { if (!(walls[c] & s[0])) { var n = c + s[1]; if (s[0] === 2 && x === cols - 1) return; if (dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); if (dist[n] > dist[best]) best = n; } } });
    }
    return { cell: best, dist: dist };
  }

  function newLevel() {
    var aspect = g.W / Math.max(1, g.H), base = 6 + level;                /* the maze shape follows the screen shape */
    var cols = aspect >= 1 ? Math.round(base * Math.min(1.8, aspect)) : base, rows = aspect >= 1 ? base : Math.round(base / Math.max(0.5, aspect));
    cols = Math.min(cols, 30); rows = Math.min(rows, 36);
    var walls = makeMaze(cols, rows), start = 0, f = far(walls, cols, rows, start);
    var shards = [], tries = 0;
    while (shards.length < 3 && tries++ < 200) { var s = Math.floor(Math.random() * cols * rows); if (s !== start && s !== f.cell && shards.indexOf(s) < 0 && f.dist[s] > 3) shards.push(s); }
    M = { cols: cols, rows: rows, walls: walls, exit: f.cell, shards: shards, seen: new Uint8Array(cols * rows), time: 20 + f.dist[f.cell] * 0.55 + level * 2, got: 0, born: performance.now() };
    P = { c: start, x: 0, y: 0, tx: 0, ty: 0, moving: false };
    queue = []; trail = [];
    layout(); reveal();
    g.stat('level', level); g.stat('time', Math.ceil(M.time));
  }
  function layout() {
    if (!M) return;
    var pad = 10; cell = Math.max(6, Math.floor(Math.min((g.W - pad * 2) / M.cols, (g.H - pad * 2) / M.rows)));
    offX = Math.round((g.W - cell * M.cols) / 2); offY = Math.round((g.H - cell * M.rows) / 2);
  }
  function reveal() {
    var x = P.c % M.cols, y = (P.c / M.cols) | 0, r = 2;
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < M.cols && ny < M.rows && dx * dx + dy * dy <= r * r + 1) M.seen[ny * M.cols + nx] = 1; }
  }
  var BIT = { up: 1, right: 2, down: 4, left: 8 }, STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  function open(c, d) { return !(M.walls[c] & BIT[d]); }
  /* glide: keep moving in one direction until a wall or a side opening */
  function path(c, d) {
    var cells = [], cur = c, guard = 0;
    while (open(cur, d) && guard++ < 60) {
      cur = cur + STEP[d][0] + STEP[d][1] * M.cols; cells.push(cur);
      if (cur === M.exit || M.shards.indexOf(cur) >= 0) break;
      var sides = d === 'up' || d === 'down' ? ['left', 'right'] : ['up', 'down'];
      if (open(cur, sides[0]) || open(cur, sides[1])) break;
    }
    return cells;
  }
  function go(d) {
    if (g.state !== 'play' || !M) return;
    if (P.moving) { if (queue.length < 2) queue.push(d); return; }
    var cells = path(P.c, d);
    if (!cells.length) { g.sfx.tone(140, 0.05, { type: 'square', vol: 0.04 }); return; }
    P.route = cells; P.moving = true; g.sfx.tone(380, 0.05, { type: 'sine', vol: 0.05, to: 520 });
  }
  function arrive() {
    reveal(); trail.push({ c: P.c, life: 1 });
    var si = M.shards.indexOf(P.c);
    if (si >= 0) { M.shards.splice(si, 1); M.got++; g.setScore(g.score + 25); g.bump(); g.sfx.notes([[880, 0.08], [1175, 0.1], [1568, 0.14]], { vol: 0.1 }); }
    if (P.c === M.exit) {
      P.route = null; P.moving = false; queue = [];
      var bonus = 100 + Math.ceil(M.time) * 3;
      g.setScore(g.score + bonus); g.bump(); g.sfx.notes([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]], { vol: 0.13 });
      level++; setTimeout(function () { if (g.state === 'play') newLevel(); }, 350);
      return true;
    }
  }

  function update(dt) {
    t += dt;
    if (g.state !== 'play' || !M) return;
    M.time -= dt; g.stat('time', Math.max(0, Math.ceil(M.time)));
    if (M.time <= 0) { g.sfx.tone(220, 0.5, { type: 'sawtooth', vol: 0.08, to: 70 }); g.over({ title: 'The light went out', text: 'You reached level ' + level + '.' }); return; }
    if (P.moving && P.route) {
      var speed = 14 * dt, target = P.route[0], tx = target % M.cols, ty = (target / M.cols) | 0;
      var dx = tx - P.x, dy = ty - P.y, dist = Math.abs(dx) + Math.abs(dy);
      if (dist <= speed) {
        P.x = tx; P.y = ty; P.c = target; P.route.shift();
        if (arrive()) return;
        if (!P.route.length) { P.moving = false; P.route = null; if (queue.length) go(queue.shift()); }
      } else { P.x += Math.sign(dx) * speed; P.y += Math.sign(dy) * speed; }
    }
    trail.forEach(function (p) { p.life -= dt * 0.8; }); trail = trail.filter(function (p) { return p.life > 0; });
  }

  function draw() {
    var col = GK.colors(), dark = col.dark;
    C.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    C.fillStyle = dark ? '#0c0b12' : '#efe9df'; C.fillRect(0, 0, g.W, g.H);
    if (!M) return;
    var wallC = dark ? '#8f88c9' : '#3d3550', lightC = '#facc15';
    var px = offX + (P.x + 0.5) * cell, py = offY + (P.y + 0.5) * cell;
    /* floor glow */
    var glow = C.createRadialGradient(px, py, 0, px, py, cell * 3.4);
    glow.addColorStop(0, dark ? 'rgba(250,204,21,.25)' : 'rgba(250,180,20,.22)'); glow.addColorStop(1, 'rgba(250,204,21,0)');
    C.fillStyle = glow; C.fillRect(0, 0, g.W, g.H);
    trail.forEach(function (p) { var x = p.c % M.cols, y = (p.c / M.cols) | 0; C.fillStyle = 'rgba(250,204,21,' + (p.life * 0.25) + ')'; C.beginPath(); C.arc(offX + (x + 0.5) * cell, offY + (y + 0.5) * cell, cell * 0.12, 0, 7); C.fill(); });
    /* walls */
    C.strokeStyle = wallC; C.lineWidth = Math.max(1.5, cell * 0.12); C.lineCap = 'round'; C.beginPath();
    for (var i = 0; i < M.walls.length; i++) {
      var w = M.walls[i], x = offX + (i % M.cols) * cell, y = offY + ((i / M.cols) | 0) * cell;
      if (w & 1) { C.moveTo(x, y); C.lineTo(x + cell, y); }
      if (w & 8) { C.moveTo(x, y); C.lineTo(x, y + cell); }
      if ((i % M.cols) === M.cols - 1 && (w & 2)) { C.moveTo(x + cell, y); C.lineTo(x + cell, y + cell); }
      if (((i / M.cols) | 0) === M.rows - 1 && (w & 4)) { C.moveTo(x, y + cell); C.lineTo(x + cell, y + cell); }
    }
    C.stroke();
    /* exit and shards */
    var ex = offX + (M.exit % M.cols + 0.5) * cell, ey = offY + (((M.exit / M.cols) | 0) + 0.5) * cell, pulse = 0.5 + 0.5 * Math.sin(t * 4);
    var eg = C.createRadialGradient(ex, ey, 0, ex, ey, cell * (0.9 + pulse * 0.3)); eg.addColorStop(0, 'rgba(45,212,191,.95)'); eg.addColorStop(1, 'rgba(45,212,191,0)');
    C.fillStyle = eg; C.beginPath(); C.arc(ex, ey, cell * 1.2, 0, 7); C.fill();
    C.strokeStyle = '#2dd4bf'; C.lineWidth = 2; C.beginPath(); C.arc(ex, ey, cell * 0.3, 0, 7); C.stroke();
    M.shards.forEach(function (s, k) {
      var sx = offX + (s % M.cols + 0.5) * cell, sy = offY + (((s / M.cols) | 0) + 0.5) * cell, r = cell * 0.22;
      C.save(); C.translate(sx, sy); C.rotate(t * 1.5 + k); C.fillStyle = '#f472b6';
      C.beginPath(); C.moveTo(0, -r * 1.3); C.lineTo(r, 0); C.lineTo(0, r * 1.3); C.lineTo(-r, 0); C.closePath(); C.fill(); C.restore();
    });
    /* fog: hides what has not been seen, and dims what was seen but is far from the light */
    F.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    F.globalCompositeOperation = 'source-over'; F.clearRect(0, 0, g.W, g.H);
    F.fillStyle = dark ? 'rgba(8,7,14,1)' : 'rgba(239,233,223,1)'; F.fillRect(0, 0, g.W, g.H);
    F.globalCompositeOperation = 'destination-out';
    F.fillStyle = 'rgba(0,0,0,.55)';
    for (var j = 0; j < M.seen.length; j++) if (M.seen[j]) F.fillRect(offX + (j % M.cols) * cell - 1, offY + ((j / M.cols) | 0) * cell - 1, cell + 2, cell + 2);
    var lr = cell * 2.9, lg = F.createRadialGradient(px, py, cell * 0.6, px, py, lr); lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    F.fillStyle = lg; F.beginPath(); F.arc(px, py, lr, 0, 7); F.fill();
    var eg2 = F.createRadialGradient(ex, ey, 0, ex, ey, cell * 1.3); eg2.addColorStop(0, 'rgba(0,0,0,.9)'); eg2.addColorStop(1, 'rgba(0,0,0,0)');   /* the exit always glows through */
    F.fillStyle = eg2; F.beginPath(); F.arc(ex, ey, cell * 1.3, 0, 7); F.fill();
    C.setTransform(1, 0, 0, 1, 0, 0); C.drawImage(fog, 0, 0); C.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    /* the light itself */
    var core = C.createRadialGradient(px, py, 0, px, py, cell * 0.45); core.addColorStop(0, '#fffbe6'); core.addColorStop(0.5, lightC); core.addColorStop(1, 'rgba(250,204,21,0)');
    C.fillStyle = core; C.beginPath(); C.arc(px, py, cell * 0.45, 0, 7); C.fill();
  }

  g = GK.create({
    root: root, key: 'lumen-maze', title: 'Lumen Maze', canvas: true, ratio: 0.8,
    stats: [{ id: 'level', label: 'Level', value: 1 }, { id: 'time', label: 'Time', value: 0 }],
    intro: { kicker: 'Maze escape', title: 'Lumen Maze', text: 'Swipe, or use the arrow keys, to send your light gliding along the paths. Reach the glowing exit before the time runs out. Shards give bonus points.' },
    hint: 'Swipe on the maze or use the arrow keys or W A S D. P pauses.',
    onStart: function () { level = 1; newLevel(); },
    onResize: function (w, h) { if (fog) { fog.width = Math.round(w * g.dpr); fog.height = Math.round(h * g.dpr); } layout();
      /* the phone just went full screen: rebuild the first maze so it fits the new shape */
      if (g.state === 'play' && M && level === 1 && P.c === 0 && !P.moving && performance.now() - M.born < 1500) newLevel(); }
  });
  C = g.ctx; fog = document.createElement('canvas'); F = fog.getContext('2d');
  fog.width = Math.round(g.W * g.dpr); fog.height = Math.round(g.H * g.dpr);
  GK.swipe(g.stage, go, { min: 18, repeat: true, mouse: true });
  document.addEventListener('keydown', function (e) {
    if (GK.typing() || g.state !== 'play') return;
    var d = GK.KEYDIR[e.key]; if (d) { e.preventDefault(); go(d); }
  });
  g.intro(); newLevel();
  GK.raf(function (dt) { update(dt); draw(); });
  window.__lm = { get M() { return M; }, get P() { return P; }, g: g, go: go };
})();
