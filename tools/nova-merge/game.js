/* Nova Merge: slide the board, merge matching stars into brighter ones. An original merge puzzle on the games kit. */
(function () {
  'use strict';
  function boot() {
    var root = document.getElementById('gm-root'); if (!root || !window.GK || root.dataset.gk) return;
    root.dataset.gk = '1';
    var N = 4, GOAL = 11;   /* tier 11 = 2048 = Nova */
    var TIERS = [
      null,
      { n: 'Dust', c: '#94a3b8', p: 4 }, { n: 'Spark', c: '#eab308', p: 4 }, { n: 'Ember', c: '#f97316', p: 5 },
      { n: 'Flare', c: '#f43f5e', p: 5 }, { n: 'Comet', c: '#06b6d4', p: 6 }, { n: 'Pulsar', c: '#8b5cf6', p: 6 },
      { n: 'Sun', c: '#f59e0b', p: 7 }, { n: 'Giant', c: '#dc2626', p: 8 }, { n: 'Nebula', c: '#d946ef', p: 8 },
      { n: 'Quasar', c: '#3b82f6', p: 9 }, { n: 'Nova', c: '#fde68a', p: 10 }, { n: 'Singularity', c: '#111827', p: 12 },
      { n: 'Big Bang', c: '#ffffff', p: 14 }
    ];
    function tier(t) { return TIERS[Math.min(t, TIERS.length - 1)]; }

    var st = document.createElement('style');
    st.textContent = [
      '.nm-board{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:20px;background:color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 8%,transparent)}',
      '.nm-cell{position:absolute;border-radius:14px;background:color-mix(in srgb,var(--ink) 6%,transparent)}',
      '.nm-t{position:absolute;left:0;top:0;border-radius:14px;color:#fff;display:grid;place-items:center;transition:transform .11s ease-out;will-change:transform;overflow:hidden;',
      'background:radial-gradient(circle at 30% 22%,color-mix(in srgb,var(--c) 92%,#fff) 0%,var(--c) 45%,color-mix(in srgb,var(--c) 45%,#0b0a14) 100%);box-shadow:0 8px 22px -10px var(--c),inset 0 1px 0 rgba(255,255,255,.35)}',
      '.nm-t .in{position:absolute;inset:0;display:grid;place-items:center}',
      '.nm-t.new .in{animation:nm-in .2s .08s cubic-bezier(.2,1.4,.4,1) both}.nm-t.merged .in{animation:nm-pop .22s .09s cubic-bezier(.2,1.6,.4,1)}',
      '.nm-t svg{width:46%;height:46%;margin-top:-12%;overflow:visible;filter:drop-shadow(0 0 6px rgba(255,255,255,.55))}',
      '.nm-t .nm-n{position:absolute;left:0;right:0;bottom:9%;text-align:center;font:700 clamp(.55rem,calc(var(--ts) * .13),.95rem)/1 var(--sans);letter-spacing:.02em;text-shadow:0 1px 2px rgba(0,0,0,.35);white-space:nowrap}',
      '.nm-t .nm-v{position:absolute;left:9%;top:7%;font:700 clamp(.5rem,calc(var(--ts) * .11),.8rem)/1 var(--mono);opacity:.82}',
      '.nm-t.dark{color:#3a2a00}.nm-t.dark svg{filter:drop-shadow(0 0 6px rgba(255,200,0,.6))}',
      '.nm-t.void{box-shadow:0 0 0 2px #a78bfa,0 0 24px #a78bfa}',
      '@keyframes nm-in{from{transform:scale(0);opacity:0}}@keyframes nm-pop{50%{transform:scale(1.16)}}',
      '.nm-pad{display:flex;gap:8px;justify-content:center}',
      '.nm-pad button{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--line2);background:color-mix(in srgb,var(--raised) 86%,transparent);color:var(--ink);font:600 .9rem var(--sans);cursor:pointer;display:inline-flex;align-items:center;gap:6px;touch-action:manipulation}',
      '.nm-pad button svg{width:16px;height:16px}.nm-pad button:disabled{opacity:.4;cursor:default}',
      '.nm-ladder{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;margin:0;padding:0;list-style:none;font:600 .66rem/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--faint)}',
      '.nm-ladder li.got{color:var(--ink)}.nm-ladder i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;background:var(--c)}',
      '@media (prefers-reduced-motion:reduce){.nm-t{transition:none}.nm-t .in{animation:none!important}}'
    ].join('\n');
    document.head.appendChild(st);

    var g = GK.create({
      root: root, key: 'nova-merge', title: 'Nova Merge', ratio: 1,
      intro: { kicker: 'Merge puzzle', title: 'Nova Merge', text: 'Swipe to slide every star. Two of the same merge into a brighter one. Reach a Nova to win.', button: 'Play' },
      hint: 'Swipe on the board, or use the arrow keys or W A S D. U undoes your last move.',
      onStart: newGame, onResize: layout
    });
    var board = document.createElement('div'); board.className = 'nm-board'; g.layer.appendChild(board);
    g.pad.innerHTML = '<div class="nm-pad"><button type="button" class="nm-undo">' + GK.icons.again + 'Undo</button><button type="button" class="nm-new">New game</button></div><ul class="nm-ladder"></ul>';
    var undoBtn = g.pad.querySelector('.nm-undo'), ladder = g.pad.querySelector('.nm-ladder');
    g.pad.querySelector('.nm-new').addEventListener('click', function () { keepNext = null; g.start(); });
    undoBtn.addEventListener('click', undo);

    var keepNext = null, bestAtStart = 0, grid, tiles = [], uid = 0, score = 0, prev = null, won = false, cellPx = 80, gap = 10, top = 1, busy = false;

    function star(p) {
      var pts = [], R = 50, r = p >= 8 ? 24 : 21;
      for (var i = 0; i < p * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / p, rr = i % 2 ? r : R; pts.push((rr * Math.cos(a)).toFixed(1) + ',' + (rr * Math.sin(a)).toFixed(1)); }
      return '<svg viewBox="-55 -55 110 110" aria-hidden="true"><polygon points="' + pts.join(' ') + '" fill="currentColor"/><circle r="9" fill="' + (p >= 10 ? '#fff' : 'rgba(255,255,255,.65)') + '"/></svg>';
    }
    function pos(r, c) { return [gap + c * (cellPx + gap), gap + r * (cellPx + gap)]; }
    function layout() {
      if (!g || !board) return;
      var S = Math.floor(Math.min(g.W, g.H) * 0.94), gp = Math.max(6, Math.round(S * 0.025));
      gap = gp; cellPx = (S - gap * (N + 1)) / N;
      board.style.width = board.style.height = S + 'px';
      board.style.setProperty('--ts', cellPx + 'px');
      [].forEach.call(board.querySelectorAll('.nm-cell'), function (el) { el.remove(); });
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var ce = document.createElement('div'); ce.className = 'nm-cell'; var p = pos(r, c);
        ce.style.cssText = 'width:' + cellPx + 'px;height:' + cellPx + 'px;left:' + p[0] + 'px;top:' + p[1] + 'px'; board.insertBefore(ce, board.firstChild);
      }
      tiles.forEach(function (t) { place(t, true); });
    }
    function place(t, instant) {
      var p = pos(t.r, t.c);
      if (instant) t.el.style.transition = 'none';
      t.el.style.width = t.el.style.height = cellPx + 'px';
      t.el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      if (instant) { void t.el.offsetWidth; t.el.style.transition = ''; }
    }
    function paint(t) {
      var T = tier(t.t);
      t.el.style.setProperty('--c', T.c);
      t.el.className = 'nm-t' + (t.t === 11 || t.t >= 13 ? ' dark' : '') + (t.t === 12 ? ' void' : '');
      t.el.innerHTML = '<div class="in">' + star(T.p) + '<span class="nm-v">' + Math.pow(2, t.t) + '</span><span class="nm-n">' + T.n + '</span></div>';
      t.el.setAttribute('aria-label', T.n + ' ' + Math.pow(2, t.t));
    }
    function addTile(r, c, t, cls) {
      var o = { id: ++uid, r: r, c: c, t: t, el: document.createElement('div') };
      paint(o); if (cls) o.el.classList.add(cls); place(o, true); board.appendChild(o.el); tiles.push(o); grid[r][c] = o; return o;
    }
    function empty() { var out = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) out.push([r, c]); return out; }
    function spawn() { var e = empty(); if (!e.length) return; var p = e[Math.floor(Math.random() * e.length)]; addTile(p[0], p[1], Math.random() < 0.9 ? 1 : 2, 'new'); }
    function clear() { tiles.forEach(function (t) { t.el.remove(); }); tiles = []; grid = []; for (var r = 0; r < N; r++) grid.push([null, null, null, null]); }
    function snapshot() { return { s: score, top: top, cells: tiles.map(function (t) { return [t.r, t.c, t.t]; }) }; }
    function restore(sn) { clear(); sn.cells.forEach(function (x) { addTile(x[0], x[1], x[2]); }); score = sn.s; top = sn.top; g.setScore(score); paintLadder(); }
    function newGame() {
      bestAtStart = g.best;
      if (keepNext) { var k = keepNext; keepNext = null; restore(k.s); won = !!k.won; prev = null; busy = false; undoBtn.disabled = true; return; }
      clear(); score = 0; top = 1; won = false; prev = null; busy = false; undoBtn.disabled = true; spawn(); spawn(); g.setScore(0); paintLadder(); save(); }
    function paintLadder() {
      var h = ''; for (var i = 1; i <= Math.max(GOAL, top); i++) { var T = tier(i); h += '<li' + (i <= top ? ' class="got"' : '') + ' style="--c:' + T.c + '"><i></i>' + T.n + '</li>'; }
      ladder.innerHTML = h;
    }
    function save() { if (g.state === 'over') { GK.store.set('gk.nova-merge.game', ''); return; } GK.store.set('gk.nova-merge.game', JSON.stringify({ s: snapshot(), won: won })); }

    function move(dir) {
      if (g.state !== 'play' || busy || g.overlayEl.classList.contains('on')) return;
      var vr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0, vc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
      var rows = [0, 1, 2, 3], cols = [0, 1, 2, 3]; if (vr > 0) rows.reverse(); if (vc > 0) cols.reverse();
      var before = snapshot(), moved = false, gained = 0, merged = [], gone = [];
      tiles.forEach(function (t) { t.m = false; });
      rows.forEach(function (r) {
        cols.forEach(function (c) {
          var t = grid[r][c]; if (!t) return;
          var nr = r, nc = c;
          while (true) {
            var rr = nr + vr, cc = nc + vc;
            if (rr < 0 || rr >= N || cc < 0 || cc >= N) break;
            var o = grid[rr][cc];
            if (!o) { nr = rr; nc = cc; continue; }
            if (o.t === t.t && !o.m) { nr = rr; nc = cc; }
            break;
          }
          if (nr === r && nc === c) return;
          moved = true; grid[r][c] = null;
          var target = grid[nr][nc];
          if (target) {
            target.t++; target.m = true; gained += Math.pow(2, target.t); merged.push(target);
            t.r = nr; t.c = nc; place(t); t.el.style.zIndex = 0; gone.push(t);
            if (target.t > top) top = target.t;
          } else { t.r = nr; t.c = nc; grid[nr][nc] = t; place(t); }
        });
      });
      if (!moved) { GK.sfx.tone(140, 0.06, { type: 'sine', vol: 0.06 }); return; }
      prev = before; undoBtn.disabled = false; busy = true;
      GK.sfx.noise(0.08, { vol: 0.05, freq: 2400 });
      setTimeout(function () {
        gone.forEach(function (t) { t.el.remove(); tiles.splice(tiles.indexOf(t), 1); });
        merged.forEach(function (t) { paint(t); t.el.classList.add('merged'); });
        if (merged.length) {
          var hi = Math.max.apply(null, merged.map(function (t) { return t.t; }));
          GK.sfx.tone(180 * Math.pow(1.12, hi), 0.16, { type: 'triangle', vol: 0.13, to: 260 * Math.pow(1.12, hi) }); GK.sfx.buzz();
          score += gained; g.setScore(score); g.bump(); if (score > g.best) g.submit(score);
        }
        spawn(); paintLadder(); busy = false; save();
        if (!won && top >= GOAL) { won = true; win(); return; }
        if (!canMove()) setTimeout(function () { GK.store.set('gk.nova-merge.game', ''); g.over({ kicker: score > bestAtStart ? 'New best' : 'Game over', title: 'No moves left', text: 'Brightest star: ' + tier(top).n + '.' }); }, 300);
      }, 115);
    }
    function canMove() {
      if (empty().length) return true;
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var t = grid[r][c].t; if ((c < N - 1 && grid[r][c + 1].t === t) || (r < N - 1 && grid[r + 1][c].t === t)) return true; }
      return false;
    }
    function win() {
      GK.sfx.notes([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.12], [1319, 0.35]], { vol: 0.14 });
      g.show({ kicker: 'You made a Nova', title: 'The sky is yours', big: score, text: 'Keep going to find out what comes after a Nova.', buttons: [{ label: 'Keep going', icon: 'play', fn: function () { g.hide(); } }, { label: 'New game', icon: 'again', fn: g.start }] });
    }
    function undo() {
      if (!prev || g.state !== 'play' || busy) return;
      restore(prev); prev = null; undoBtn.disabled = true; GK.sfx.tone(440, 0.1, { type: 'triangle', vol: 0.1, to: 300 }); save();
    }

    GK.swipe(g.stage, move, { min: 24, mouse: true });
    document.addEventListener('keydown', function (e) {
      if (GK.typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      var d = GK.KEYDIR[e.key];
      if (d && g.state === 'play') { e.preventDefault(); move(d); }
      else if ((e.key === 'u' || e.key === 'U') && g.state === 'play') undo();
    });

    clear(); layout();
    /* a game left half way is offered back */
    var keep = null; try { keep = JSON.parse(GK.store.get('gk.nova-merge.game', '') || 'null'); } catch (e) { keep = null; }
    if (keep && keep.s && keep.s.cells && keep.s.cells.length) {
      restore(keep.s); won = !!keep.won;
      g.show({ kicker: 'Welcome back', title: 'Nova Merge', text: 'Your last game is waiting. Score ' + keep.s.s + '.', buttons: [
        { label: 'Continue', icon: 'play', fn: function () { keepNext = keep; g.start(); } },
        { label: 'New game', icon: 'again', fn: function () { keepNext = null; g.start(); } }] });
    } else { spawn(); spawn(); paintLadder(); g.intro(); }
  }
  if (window.GK) boot(); else { var s = document.createElement('script'); s.src = '/tools/games/kit.js'; s.onload = boot; document.head.appendChild(s); }
})();
