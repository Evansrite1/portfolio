/* Glyph Pairs: a memory game. Flip two tiles at a time and match every pair of glyphs in as few moves as you can.
   The glyphs are drawn here as SVG. Best result (fewest moves) is kept for each board size. */
(function () {
  'use strict';
  function boot() {
    var root = document.getElementById('gm-root'); if (!root || !window.GK || root.dataset.gk) return;
    root.dataset.gk = '1';
    var SIZES = { s: [4, 3], m: [4, 4], l: [4, 5] };   /* columns, rows */
    var G = [
      ['#f43f5e', '<circle cx="50" cy="50" r="28"/><circle cx="50" cy="50" r="12" fill="currentColor"/>'],
      ['#f59e0b', '<path d="M50 18L84 78H16z"/><path d="M50 46L62 68H38z" fill="currentColor"/>'],
      ['#10b981', '<path d="M50 14L86 50L50 86L14 50z"/><path d="M50 34L66 50L50 66L34 50z"/>'],
      ['#3b82f6', '<path d="M50 14L81 32V68L50 86L19 68V32z"/><circle cx="50" cy="50" r="8" fill="currentColor"/>'],
      ['#a855f7', '<path d="M50 12L60 38L88 40L66 57L74 85L50 69L26 85L34 57L12 40L40 38z"/>'],
      ['#06b6d4', '<path d="M50 16V84M16 50H84"/><circle cx="50" cy="50" r="14"/>'],
      ['#eab308', '<path d="M64 16A36 36 0 1 0 84 62A28 28 0 1 1 64 16z" fill="currentColor" fill-opacity=".25"/>'],
      ['#ec4899', '<path d="M12 40Q24 24 36 40T60 40T84 40"/><path d="M12 62Q24 46 36 62T60 62T84 62"/>'],
      ['#22c55e', '<path d="M58 10L26 54H50L40 90L76 42H52z" fill="currentColor" fill-opacity=".25"/>'],
      ['#f97316', '<rect x="18" y="18" width="64" height="64" rx="8"/><rect x="34" y="34" width="32" height="32" rx="4" fill="currentColor"/>'],
      ['#6366f1', '<circle cx="30" cy="30" r="9" fill="currentColor"/><circle cx="70" cy="30" r="9"/><circle cx="30" cy="70" r="9"/><circle cx="70" cy="70" r="9" fill="currentColor"/>'],
      ['#14b8a6', '<path d="M22 70L50 26L78 70"/><path d="M34 70L50 46L66 70"/>']
    ];
    var st = document.createElement('style');
    st.textContent = [
      '.gp-grid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:var(--gap,10px)}',
      '.gp-card{position:relative;width:var(--cw);height:var(--ch);border:0;padding:0;background:none;cursor:pointer;perspective:700px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;animation:gp-deal .4s cubic-bezier(.2,1.2,.4,1) both;animation-delay:calc(var(--i) * 28ms)}',
      '.gp-card:focus-visible{outline:2px solid var(--a);outline-offset:3px;border-radius:16px}',
      '.gp-in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .42s cubic-bezier(.3,1.3,.5,1)}',
      '.gp-card.up .gp-in,.gp-card.done .gp-in{transform:rotateY(180deg)}',
      '.gp-f,.gp-b{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center}',
      '.gp-b{background:linear-gradient(145deg,color-mix(in srgb,var(--a) 75%,#0b1220),color-mix(in srgb,var(--a) 35%,#0b1220));box-shadow:0 10px 24px -14px color-mix(in srgb,var(--a) 80%,#000),inset 0 1px 0 rgba(255,255,255,.25)}',
      '.gp-b::before{content:"";position:absolute;inset:12%;border-radius:10px;border:1.5px solid rgba(255,255,255,.28);background:radial-gradient(circle,rgba(255,255,255,.22) 1.2px,transparent 1.6px) 0 0/12px 12px}',
      '.gp-b::after{content:"";width:22%;aspect-ratio:1;transform:rotate(45deg);border:2px solid rgba(255,255,255,.7);border-radius:3px}',
      '.gp-f{transform:rotateY(180deg);background:var(--raised);border:1.5px solid color-mix(in srgb,var(--gc) 45%,var(--line));color:var(--gc)}',
      '.gp-f svg{width:66%;height:66%;fill:none;stroke:currentColor;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--gc) 50%,transparent))}',
      '.gp-card.done .gp-f{background:color-mix(in srgb,var(--gc) 14%,var(--raised));border-color:var(--gc);animation:gp-match .5s .1s ease}',
      '.gp-card.miss .gp-f{animation:gp-shake .35s ease}',
      '.gp-card.done{cursor:default}',
      '@keyframes gp-deal{from{opacity:0;transform:translateY(16px) scale(.85)}}@keyframes gp-match{40%{transform:rotateY(180deg) scale(1.1);box-shadow:0 0 0 6px color-mix(in srgb,var(--gc) 30%,transparent)}}',
      '@keyframes gp-shake{25%{transform:rotateY(180deg) translateX(-5px)}75%{transform:rotateY(180deg) translateX(5px)}}',
      '@media (prefers-reduced-motion:reduce){.gp-in{transition:none}.gp-card,.gp-card .gp-f{animation:none!important}}'
    ].join('\n');
    document.head.appendChild(st);

    function bestKey(sz) { return 'gk.glyph-pairs.best.' + sz; }
    function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    var g = GK.create({
      root: root, key: 'glyph-pairs', title: 'Glyph Pairs', ratio: 0.9,
      score: 'Moves', best: { key: 'gk.glyph-pairs.best.ignore', label: 'Best', lower: true }, stats: [{ id: 'time', label: 'Time', value: '0:00' }],
      intro: { kicker: 'Memory game', title: 'Glyph Pairs', text: 'Flip two tiles at a time. Match every pair in as few moves as you can.', button: 'Play' },
      settings: [{ key: 'size', label: 'Board', options: [['s', '12 tiles'], ['m', '16 tiles'], ['l', '20 tiles']], def: 'm' }],
      hint: 'Tap or click two tiles. A move is one pair of flips. Your best is saved for each board size.',
      onStart: deal, onResize: layout, onSetting: function () { showBest(); if (g.state !== 'play') preview(); },
      onPause: function () { tick(); }, onResume: function () { lastT = performance.now(); }
    });
    var gridEl = document.createElement('div'); gridEl.className = 'gp-grid'; g.layer.appendChild(gridEl);
    var cards = [], open = [], moves = 0, found = 0, elapsed = 0, lastT = 0, timing = false, lock = false, cols = 4, rows = 4;

    function showBest() { var b = Number(GK.store.get(bestKey(g.opt('size')), '0')) || 0; g.best = b; g.box.querySelector('.gk-best').textContent = b ? b : '-'; }
    function layout() {
      if (!g || !g.W || !gridEl) return;
      var gap = Math.max(6, Math.round(Math.min(g.W, g.H) * 0.022)), pad = gap * 2;
      var cw = Math.min((g.W - pad - gap * (cols - 1)) / cols, ((g.H - pad - gap * (rows - 1)) / rows) * 0.82);
      gridEl.style.setProperty('--gap', gap + 'px'); gridEl.style.setProperty('--cw', Math.floor(cw) + 'px'); gridEl.style.setProperty('--ch', Math.floor(cw / 0.82) + 'px');
      gridEl.style.gridTemplateColumns = 'repeat(' + cols + ', auto)';
    }
    function build(list) {
      var sz = SIZES[g.opt('size')] || SIZES.m; cols = sz[0]; rows = sz[1];
      gridEl.innerHTML = ''; cards = [];
      list.forEach(function (k, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'gp-card'; b.style.setProperty('--i', i); b.style.setProperty('--gc', G[k][0]);
        b.setAttribute('aria-label', 'Hidden tile ' + (i + 1));
        b.innerHTML = '<span class="gp-in"><span class="gp-b"></span><span class="gp-f"><svg viewBox="0 0 100 100" aria-hidden="true">' + G[k][1] + '</svg></span></span>';
        b.addEventListener('click', function () { flip(i); });
        gridEl.appendChild(b); cards.push({ k: k, el: b, up: false, done: false });
      });
      layout();
    }
    function shuffled() {
      var sz = SIZES[g.opt('size')] || SIZES.m, pairs = sz[0] * sz[1] / 2, kinds = G.map(function (_, i) { return i; });
      for (var i = kinds.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
      var list = kinds.slice(0, pairs).concat(kinds.slice(0, pairs));
      for (var a = list.length - 1; a > 0; a--) { var b = Math.floor(Math.random() * (a + 1)), u = list[a]; list[a] = list[b]; list[b] = u; }
      return list;
    }
    function preview() { var sz = SIZES[g.opt('size')] || SIZES.m; build(Array.apply(null, Array(sz[0] * sz[1])).map(function (_, i) { return i % G.length; })); }
    function deal() {
      open = []; moves = 0; found = 0; elapsed = 0; timing = false; lock = false;
      g.setScore(0); g.stat('time', '0:00'); showBest(); build(shuffled());
      GK.sfx.noise(0.25, { vol: 0.05, freq: 3000 });
    }
    function tick() { if (timing && g.state === 'play') { var n = performance.now(); elapsed += (n - lastT) / 1000; lastT = n; } }
    function flip(i) {
      var c = cards[i]; if (!c || g.state !== 'play' || lock || c.up || c.done) return;
      if (!timing) { timing = true; lastT = performance.now(); }
      c.up = true; c.el.classList.add('up'); c.el.setAttribute('aria-label', 'Tile ' + (i + 1) + ', glyph ' + (c.k + 1));
      GK.sfx.tone(600 + open.length * 160, 0.07, { type: 'triangle', vol: 0.09 });
      open.push(i);
      if (open.length < 2) return;
      moves++; g.setScore(moves);
      var a = cards[open[0]], b = cards[open[1]];
      if (a.k === b.k) {
        a.done = b.done = true; found++; open = [];
        setTimeout(function () { a.el.classList.add('done'); b.el.classList.add('done'); a.el.setAttribute('aria-label', 'Matched'); b.el.setAttribute('aria-label', 'Matched'); }, 220);
        GK.sfx.notes([[660, 0.08], [880, 0.08], [1175, 0.16]], { vol: 0.11 }); GK.sfx.buzz(); g.bump();
        if (found === cards.length / 2) finish();
      } else {
        lock = true;
        setTimeout(function () { a.el.classList.add('miss'); b.el.classList.add('miss'); GK.sfx.tone(220, 0.14, { type: 'sine', vol: 0.08, to: 170 }); }, 380);
        setTimeout(function () { [a, b].forEach(function (x) { x.up = false; x.el.classList.remove('up', 'miss'); x.el.setAttribute('aria-label', 'Hidden tile'); }); open = []; lock = false; }, 900);
      }
    }
    function finish() {
      tick(); timing = false;
      var sz = g.opt('size'), prev = Number(GK.store.get(bestKey(sz), '0')) || 0, isBest = !prev || moves < prev;
      if (isBest) { GK.store.set(bestKey(sz), String(moves)); }
      showBest();
      setTimeout(function () {
        g.over({ kicker: isBest ? 'New best' : 'All pairs found', title: '', big: moves + ' moves', text: 'Time ' + fmtTime(elapsed) + '. ' + (isBest ? 'Your best for this board.' : 'Your best for this board is ' + prev + ' moves.'), noBest: true });
        if (isBest) g.box.classList.add('gk-newbest');
      }, 650);
    }
    GK.raf(function () { if (timing && g.state === 'play') { tick(); g.stat('time', fmtTime(elapsed)); } });
    showBest(); preview(); g.intro();
  }
  if (window.GK) boot(); else { var s = document.createElement('script'); s.src = '/tools/games/kit.js'; s.onload = boot; document.head.appendChild(s); }
})();
