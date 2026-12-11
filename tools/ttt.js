/* Tic-tac-toe: play the computer (Easy, Hard or Unbeatable) or a friend on the same screen.
   Built on the games kit (/tools/games/kit.js). Works with the original page markup: it replaces the #ttt box with the game frame. */
(function () {
  'use strict';
  function boot() {
    var root = document.getElementById('ttt'); if (!root || !window.TTT || !window.GK || root.dataset.gk) return;
    root.dataset.gk = '1';
    var KEY = 'ttt.v1', LINES = TTT.LINES;
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
    var score = Object.assign({ win: 0, draw: 0, lose: 0, p1: 0, p2: 0 }, saved.score || {});
    var streak = Number(saved.streak || 0), games = Number(saved.games || 0);
    /* carry the old settings over to the new settings screen once */
    if (!GK.store.get('gk.ttt.opt', '')) GK.store.set('gk.ttt.opt', JSON.stringify({ mode: saved.mode === 'two' ? 'two' : 'cpu', level: ['easy', 'hard', 'veryhard'].indexOf(saved.level) >= 0 ? saved.level : 'hard' }));
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ mode: g.opt('mode'), level: g.opt('level'), score: score, streak: streak, games: games })); } catch (e) { /* ignore */ } }

    if (!document.getElementById('ttt-css')) {
      var st = document.createElement('style'); st.id = 'ttt-css';
      st.textContent = [
        '#ttt.gk-tool{display:block}',
        '.tt-o{--tx:var(--a,#fb923c);--to:#3b82f6}',
        ':root[data-theme="dark"] .tt-o{--to:#5fb4ff}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .tt-o{--to:#5fb4ff}}',
        '.tt-board{position:absolute;left:50%;top:50%;width:var(--s,300px);height:var(--s,300px);transform:translate(-50%,-50%)}',
        '.tt-grid,.tt-win{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}',
        '.tt-grid line{stroke:color-mix(in srgb,var(--tx) 60%,var(--ink));stroke-width:3.2;stroke-linecap:round;stroke-dasharray:300;stroke-dashoffset:300;animation:tt-draw .5s cubic-bezier(.3,.8,.3,1) forwards;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--tx) 70%,transparent))}',
        '.tt-grid line:nth-child(2){animation-delay:.06s}.tt-grid line:nth-child(3){animation-delay:.12s}.tt-grid line:nth-child(4){animation-delay:.18s}',
        '.tt-cells{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}',
        '.tt-c{position:relative;margin:7%;border:0;border-radius:18px;background:transparent;cursor:pointer;padding:0;transition:background .2s,transform .15s;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
        '.tt-c:not(:disabled):hover{background:color-mix(in srgb,var(--tx) 9%,transparent)}.tt-c:not(:disabled):active{transform:scale(.94)}',
        '.tt-c:focus-visible{outline:2px solid var(--tx);outline-offset:-2px}.tt-c:disabled{cursor:default}',
        '.tt-c svg{position:absolute;inset:14%;width:72%;height:72%;overflow:visible}',
        '.tt-c path,.tt-c circle{fill:none;stroke-width:11;stroke-linecap:round;stroke-dasharray:160;stroke-dashoffset:160;animation:tt-draw .32s cubic-bezier(.4,.1,.3,1) forwards}',
        '.tt-c .x path{stroke:var(--tx);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--tx) 70%,transparent))}.tt-c .x path+path{animation-delay:.14s}',
        '.tt-c .o circle{stroke:var(--to);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--to) 70%,transparent));transform:rotate(-90deg);transform-origin:50% 50%;stroke-dasharray:240;stroke-dashoffset:240;animation-duration:.42s}',
        '.tt-c.win{background:color-mix(in srgb,var(--tx) 12%,transparent);animation:tt-pulse .9s ease-in-out .3s 2}',
        '.tt-c.dim svg{opacity:.28;transition:opacity .4s}',
        '.tt-win line{stroke:var(--ink);stroke-width:7;stroke-linecap:round;stroke-dasharray:420;stroke-dashoffset:420;animation:tt-draw .45s .15s cubic-bezier(.3,.8,.3,1) forwards;filter:drop-shadow(0 0 8px color-mix(in srgb,var(--tx) 90%,transparent))}',
        '.tt-turn{position:absolute;left:0;right:0;top:10px;text-align:center;font:700 .7rem/1 var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--faint);pointer-events:none}',
        '.tt-turn i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;vertical-align:0;background:var(--tx);box-shadow:0 0 10px var(--tx)}.tt-turn.o i{background:var(--to);box-shadow:0 0 10px var(--to)}',
        '.tt-turn.think i{animation:tt-blink .6s ease-in-out infinite alternate}',
        '.tt-score{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}',
        '.tt-score div{padding:10px 8px;border-radius:16px;text-align:center;border:1px solid var(--line);background:color-mix(in srgb,var(--raised) 86%,transparent)}',
        '.tt-score small{display:block;font:600 .62rem/1.3 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--faint)}',
        '.tt-score b{display:block;font:800 1.5rem/1.1 var(--sans);font-variant-numeric:tabular-nums}',
        '.tt-score .sx b{color:var(--tx)}.tt-score .so b{color:var(--to)}',
        '.tt-reset{display:block;margin:8px auto 0;border:0;background:none;color:var(--faint);font:600 .8rem var(--sans);cursor:pointer;padding:8px 12px;text-decoration:underline;text-underline-offset:3px}',
        '@keyframes tt-draw{to{stroke-dashoffset:0}}@keyframes tt-pulse{50%{transform:scale(1.06)}}@keyframes tt-blink{to{opacity:.25}}',
        '@media (prefers-reduced-motion:reduce){.tt-grid line,.tt-c path,.tt-c circle,.tt-win line{animation-duration:.01s!important}.tt-c.win{animation:none}}'
      ].join('\n');
      document.head.appendChild(st);
    }

    root.innerHTML = ''; root.classList.add('gk-tool', 'tt-o'); root.style.gridTemplateColumns = '1fr';
    var g = GK.create({
      root: root, key: 'ttt', title: 'Tic-tac-toe', ratio: 1, pause: false, autoFull: false, pauseOnBlur: false,
      score: 'Streak', best: { key: 'ttt.beststreak', label: 'Best streak' },
      intro: { kicker: 'Three in a row', title: 'Tic-tac-toe', text: 'You are X. Pick who to play and how smart the computer is.', button: 'Play' },
      settings: [
        { key: 'mode', label: 'Opponent', options: [['cpu', 'Computer'], ['two', 'Friend']], def: 'cpu' },
        { key: 'level', label: 'Computer level', options: [['easy', 'Easy'], ['hard', 'Hard'], ['veryhard', 'Unbeatable']], def: 'hard' }
      ],
      hint: 'Tap a square, or press 1 to 9. Who goes first takes turns each game.',
      onStart: newRound,
      onSetting: function () { save(); paintScore(); if (g.state === 'play') newRound(); }
    });
    var SVGNS = 'http://www.w3.org/2000/svg';
    var board = document.createElement('div'); board.className = 'tt-board';
    board.innerHTML = '<svg class="tt-grid" viewBox="0 0 300 300" aria-hidden="true"></svg><div class="tt-cells" role="group" aria-label="Tic-tac-toe board"></div><svg class="tt-win" viewBox="0 0 300 300" aria-hidden="true"></svg>';
    var turnEl = document.createElement('p'); turnEl.className = 'tt-turn'; turnEl.setAttribute('aria-live', 'polite');
    g.layer.appendChild(turnEl); g.layer.appendChild(board);
    var gridSvg = board.querySelector('.tt-grid'), winSvg = board.querySelector('.tt-win'), cellBox = board.querySelector('.tt-cells');
    var cells = [];
    for (var i = 0; i < 9; i++) (function (i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-c'; b.setAttribute('aria-label', 'Square ' + (i + 1) + ', empty');
      b.addEventListener('click', function () { human(i); }); cellBox.appendChild(b); cells.push(b);
    })(i);
    g.pad.innerHTML = '<div class="tt-score"><div class="sx"><small id="tt-l1">You</small><b id="tt-s1">0</b></div><div><small>Draws</small><b id="tt-sd">0</b></div><div class="so"><small id="tt-l2">Computer</small><b id="tt-s2">0</b></div></div><button type="button" class="tt-reset">Reset the score</button>';
    var $ = function (id) { return document.getElementById(id); };

    function fit() { var s = Math.floor(Math.min(g.W, g.H - 30) * 0.9); board.style.setProperty('--s', Math.max(120, s) + 'px'); board.style.marginTop = '12px'; }
    g.resize(); fit();
    new (window.ResizeObserver || function () { return { observe: function () {} }; })(fit).observe(g.stage);

    var S = { b: Array(9).fill(null), turn: 'X', over: true, lock: false };
    var cpuMode = function () { return g.opt('mode') !== 'two'; };

    function drawGrid() {
      gridSvg.innerHTML = '<line x1="100" y1="12" x2="100" y2="288"/><line x1="200" y1="12" x2="200" y2="288"/><line x1="12" y1="100" x2="288" y2="100"/><line x1="12" y1="200" x2="288" y2="200"/>';
    }
    function mark(p) {
      return p === 'X' ? '<svg class="x" viewBox="0 0 100 100" aria-hidden="true"><path d="M22 22L78 78"/><path d="M78 22L22 78"/></svg>'
        : '<svg class="o" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="31"/></svg>';
    }
    function paintScore() {
      var cpu = cpuMode();
      $('tt-l1').textContent = cpu ? 'You (X)' : 'Player X'; $('tt-l2').textContent = cpu ? 'Computer (O)' : 'Player O';
      $('tt-s1').textContent = cpu ? score.win : score.p1; $('tt-s2').textContent = cpu ? score.lose : score.p2; $('tt-sd').textContent = score.draw;
      g.setScore(cpu ? streak : 0);
    }
    function setTurn(think) {
      var cpu = cpuMode(), t = S.turn;
      turnEl.className = 'tt-turn' + (t === 'O' ? ' o' : '') + (think ? ' think' : '');
      turnEl.innerHTML = '<i></i>' + (cpu ? (t === 'X' ? 'Your move' : 'Computer is thinking') : 'Player ' + t + ' to move');
    }
    function lockCells() { cells.forEach(function (c, i) { c.disabled = !!S.b[i] || S.over || S.lock || g.state !== 'play'; }); }
    function newRound() {
      S.b = Array(9).fill(null); S.over = false; S.lock = false; winSvg.innerHTML = '';
      cells.forEach(function (c, i) { c.innerHTML = ''; c.className = 'tt-c'; c.setAttribute('aria-label', 'Square ' + (i + 1) + ', empty'); });
      drawGrid(); paintScore();
      S.turn = games % 2 ? 'O' : 'X';
      setTurn(false); lockCells();
      if (cpuMode() && S.turn === 'O') cpuMove();
    }
    function cpuMove() {
      S.lock = true; lockCells(); setTurn(true);
      setTimeout(function () {
        if (S.over || g.state !== 'play') return;
        var m = TTT.move(S.b, 'O', g.opt('level'));
        S.lock = false; if (m >= 0) place(m);
      }, 420 + Math.random() * 200);
    }
    function human(i) {
      if (S.over || S.lock || S.b[i] || g.state !== 'play') return;
      if (cpuMode() && S.turn !== 'X') return;
      place(i);
    }
    function place(i) {
      S.b[i] = S.turn; cells[i].innerHTML = mark(S.turn); cells[i].setAttribute('aria-label', 'Square ' + (i + 1) + ', ' + S.turn);
      GK.sfx.tone(S.turn === 'X' ? 520 : 390, 0.12, { type: 'triangle', vol: 0.14, to: S.turn === 'X' ? 620 : 330 }); GK.sfx.buzz();
      var w = TTT.winner(S.b);
      if (w) return finish(w);
      S.turn = S.turn === 'X' ? 'O' : 'X';
      lockCells(); setTurn(false);
      if (cpuMode() && S.turn === 'O') cpuMove();
    }
    function finish(w) {
      S.over = true; lockCells(); games++;
      var cpu = cpuMode(), big, kick, txt = '', newBest = false;
      if (w.p === 'draw') {
        score.draw++; big = 'Draw'; kick = 'Nobody wins'; GK.sfx.notes([[440, 0.12], [392, 0.18]], { vol: 0.1 });
        cells.forEach(function (c) { c.classList.add('dim'); });
        if (cpu) txt = g.opt('level') === 'veryhard' ? 'A draw is the best anyone can do against Unbeatable.' : 'Your streak is ' + streak + '.';
      } else {
        var a = LINES.filter(function (l) { return l.join() === w.line.join(); })[0] || w.line;
        a.forEach(function (k) { cells[k].classList.add('win'); });
        cells.forEach(function (c, k) { if (a.indexOf(k) < 0) c.classList.add('dim'); });
        var p = function (k) { return [50 + (k % 3) * 100, 50 + Math.floor(k / 3) * 100]; }, s0 = p(a[0]), s1 = p(a[2]);
        var dx = s1[0] - s0[0], dy = s1[1] - s0[1], L = Math.sqrt(dx * dx + dy * dy), ex = dx / L * 34, ey = dy / L * 34;
        winSvg.innerHTML = '<line x1="' + (s0[0] - ex) + '" y1="' + (s0[1] - ey) + '" x2="' + (s1[0] + ex) + '" y2="' + (s1[1] + ey) + '"/>';
        if (cpu) {
          if (w.p === 'X') { score.win++; streak++; newBest = g.submit(streak); big = 'You win'; kick = newBest ? 'New best streak' : 'Three in a row'; txt = 'Win streak: ' + streak + '.'; GK.sfx.notes([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]], { vol: 0.12 }); }
          else { score.lose++; streak = 0; big = 'Computer wins'; kick = 'Try again'; txt = 'Your streak is back to 0.'; GK.sfx.notes([[330, 0.14], [262, 0.14], [196, 0.3]], { vol: 0.12, type: 'sawtooth' }); }
        } else {
          if (w.p === 'X') score.p1++; else score.p2++; big = 'Player ' + w.p + ' wins'; kick = 'Three in a row'; GK.sfx.notes([[523, 0.1], [659, 0.1], [784, 0.22]], { vol: 0.12 });
        }
      }
      turnEl.innerHTML = ''; paintScore(); save();
      setTimeout(function () {
        var next = cpu ? (games % 2 ? 'The computer goes first next.' : 'You go first next.') : (games % 2 ? 'Player O goes first next.' : 'Player X goes first next.');
        g.over({ kicker: kick, big: big, text: (txt ? txt + ' ' : '') + next, noBest: true, settings: false, again: 'Next game' });
        var row = g.overlayEl.querySelector('.gk-row');
        if (row) { var sb = document.createElement('button'); sb.type = 'button'; sb.className = 'gk-btn'; sb.innerHTML = '<span>Settings</span>'; sb.addEventListener('click', function (e) { e.stopPropagation(); g.intro(); }); row.appendChild(sb); }
        if (newBest) g.box.classList.add('gk-newbest');
      }, w.p === 'draw' ? 650 : 1000);
    }
    g.pad.querySelector('.tt-reset').addEventListener('click', function () { score = { win: 0, draw: 0, lose: 0, p1: 0, p2: 0 }; streak = 0; games = 0; save(); paintScore(); if (g.state === 'play' && !S.over) newRound(); });
    document.addEventListener('keydown', function (e) {
      if (GK.typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      var n = parseInt(e.key, 10); if (n >= 1 && n <= 9) { e.preventDefault(); human(n - 1); }
    });
    drawGrid(); paintScore(); setTurn(false); turnEl.innerHTML = ''; lockCells();
    g.intro();
  }
  if (window.GK) boot();
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
  function load() {
    if (window.GK) return boot();
    var s = document.createElement('script'); s.src = '/tools/games/kit.js'; s.onload = boot; document.head.appendChild(s);
  }
})();
