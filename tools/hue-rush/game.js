/* Hue Rush: a colour shows in the ring, tap the tile with the same colour before the ring runs out.
   Every round is a little faster. From round 10 the ring shows a colour word painted in another colour: tap the colour of the ink, not the word. */
(function () {
  'use strict';
  var root = document.getElementById('gm-root'); if (!root || !window.GK) return;
  var COLORS = [
    { n: 'Red', c: '#ef4444' }, { n: 'Orange', c: '#f97316' }, { n: 'Yellow', c: '#facc15' }, { n: 'Green', c: '#22c55e' },
    { n: 'Blue', c: '#3b82f6' }, { n: 'Purple', c: '#a855f7' }, { n: 'Pink', c: '#ec4899' }, { n: 'Teal', c: '#14b8a6' }, { n: 'Brown', c: '#92400e' }
  ];
  var R = 2 * Math.PI * 46;                            /* ring circumference for an r=46 circle */
  var S = null, g, el = {}, timer = 0, raf = 0;

  g = GK.create({
    root: root, key: 'hue-rush', title: 'Hue Rush', canvas: false, ratio: 0.75,
    stats: [{ id: 'round', label: 'Round', value: 0 }, { id: 'lives', label: 'Lives', value: 3 }],
    intro: { kicker: 'Reaction game', title: 'Hue Rush', text: 'Tap the tile that matches the colour in the ring before it runs out. From round 10 the ring shows a word: tap the colour of its ink, not what it says.' },
    settings: [{ key: 'pace', label: 'Pace', options: [['calm', 'Calm'], ['quick', 'Quick'], ['frantic', 'Frantic']], def: 'quick' }],
    hint: 'Tap a tile, or press the number key shown on it. P pauses.',
    onStart: function () { S = { round: 0, lives: 3, streak: 0, busy: false, left: 0, total: 1, paused: false }; g.stat('lives', 3); nextRound(); },
    onPause: function () { if (S) S.paused = true; },
    onResume: function () { if (S) { S.paused = false; last = performance.now(); } }
  });

  g.layer.innerHTML = '<div class="hr"><div class="hr-top"><svg class="hr-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46" class="hr-track"/><circle cx="60" cy="60" r="46" class="hr-left"/></svg>' +
    '<div class="hr-target"><span class="hr-word"></span></div></div><p class="hr-rule" aria-live="polite"></p><div class="hr-tiles" role="group" aria-label="Colour tiles"></div></div>';
  el.ring = g.layer.querySelector('.hr-left'); el.target = g.layer.querySelector('.hr-target'); el.word = g.layer.querySelector('.hr-word');
  el.rule = g.layer.querySelector('.hr-rule'); el.tiles = g.layer.querySelector('.hr-tiles');
  el.ring.style.strokeDasharray = R; el.ring.style.strokeDashoffset = 0;

  var css = document.createElement('style');
  css.textContent = '.hr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.5vh,22px);padding:16px}' +
    '.hr-top{position:relative;width:min(44vw,34vh,210px);aspect-ratio:1}' +
    '.hr-ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}' +
    '.hr-track{fill:none;stroke:color-mix(in srgb,var(--ink) 10%,transparent);stroke-width:7}' +
    '.hr-left{fill:none;stroke:var(--a);stroke-width:7;stroke-linecap:round}' +
    '.hr-target{position:absolute;inset:17%;border-radius:50%;display:grid;place-items:center;background:var(--paper);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--ink) 8%,transparent)}' +
    '.hr-target.pop{animation:hr-pop .28s cubic-bezier(.2,1.6,.4,1)}@keyframes hr-pop{from{transform:scale(.7)}}' +
    '.hr-word{font:900 clamp(1.1rem,6vw,1.8rem)/1 var(--sans);letter-spacing:-.02em;text-transform:uppercase}' +
    '.hr-rule{margin:0;min-height:1.3em;font:700 .74rem/1.3 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--soft);text-align:center}' +
    '.hr-tiles{display:grid;gap:12px;width:min(100%,440px)}' +
    '.hr-tiles button{position:relative;aspect-ratio:1.25;min-height:64px;border-radius:20px;border:0;cursor:pointer;touch-action:manipulation;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 10px 24px -14px rgba(0,0,0,.6);transition:transform .12s,filter .2s;animation:hr-in .3s cubic-bezier(.2,1.4,.4,1) both}' +
    '.hr-tiles button:active{transform:scale(.94)}.hr-tiles button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}' +
    '.hr-tiles button i{position:absolute;left:10px;top:8px;font:700 .72rem var(--mono);font-style:normal;color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.4)}' +
    '.hr-tiles button.ok{animation:hr-ok .35s ease}.hr-tiles button.bad{animation:hr-bad .35s ease}' +
    '@keyframes hr-in{from{opacity:0;transform:scale(.6)}}@keyframes hr-ok{50%{transform:scale(1.08);filter:brightness(1.3)}}@keyframes hr-bad{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}' +
    '.gk[data-state="idle"] .hr,.gk[data-state="over"] .hr{opacity:.35}';
  document.head.appendChild(css);

  function pace() { return { calm: 1.35, quick: 1, frantic: 0.75 }[g.opt('pace')] || 1; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function nextRound() {
    S.round++; S.busy = false; g.stat('round', S.round);
    var count = S.round < 6 ? 4 : S.round < 14 ? 6 : 9, cols = count === 4 ? 2 : 3;
    var pick = shuffle(COLORS.slice()).slice(0, count), target = pick[Math.floor(Math.random() * count)];
    S.target = target; S.trick = S.round >= 10 && Math.random() < 0.7;
    el.target.classList.remove('pop'); void el.target.offsetWidth; el.target.classList.add('pop');
    if (S.trick) {
      var other = pick.filter(function (p) { return p !== target; }); var w = other[Math.floor(Math.random() * other.length)];
      el.target.style.background = 'var(--paper)'; el.word.textContent = w.n; el.word.style.color = target.c; el.rule.textContent = 'Tap the ink colour';
    } else { el.target.style.background = target.c; el.word.textContent = ''; el.rule.textContent = S.round === 10 ? 'Words are coming' : 'Tap the match'; }
    el.tiles.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    el.tiles.innerHTML = '';
    pick.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button'; b.style.background = p.c; b.style.animationDelay = (i * 0.025) + 's';
      b.setAttribute('aria-label', p.n); b.innerHTML = '<i>' + (i + 1) + '</i>';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); choose(p, b); });
      b.addEventListener('click', function (e) { if (e.detail === 0) choose(p, b); });   /* keyboard activation */
      el.tiles.appendChild(b);
    });
    S.total = Math.max(0.85, 2.8 - S.round * 0.07) * pace() * (S.trick ? 1.25 : 1); S.left = S.total;
    g.sfx.tone(520 + Math.min(S.round, 30) * 12, 0.06, { type: 'triangle', vol: 0.07 });
  }
  function choose(p, b) {
    if (!S || S.busy || g.state !== 'play') return;
    S.busy = true;
    if (p === S.target) {
      b.classList.add('ok'); S.streak++;
      var pts = 10 + Math.round(40 * S.left / S.total) + Math.min(S.streak, 20);
      g.setScore(g.score + pts); g.bump();
      g.sfx.tone(660, 0.09, { type: 'triangle', vol: 0.14 }); g.sfx.tone(990, 0.12, { type: 'sine', vol: 0.08, delay: 0.05 });
      setTimeout(function () { if (g.state === 'play') nextRound(); }, 180);
    } else { b.classList.add('bad'); miss(); }
  }
  function miss() {
    S.busy = true; S.streak = 0; S.lives--; g.stat('lives', S.lives);
    g.sfx.tone(180, 0.28, { type: 'sawtooth', vol: 0.08, to: 90 }); g.sfx.buzz();
    [].forEach.call(el.tiles.children, function (b) { if (b.getAttribute('aria-label') === S.target.n) b.classList.add('ok'); });
    if (S.lives <= 0) { setTimeout(function () { g.over({ title: 'Out of lives', text: 'You reached round ' + S.round + '.' }); }, 450); return; }
    setTimeout(function () { if (g.state === 'play') nextRound(); }, 650);
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S && g.state === 'play' && !S.busy) {
      S.left -= dt;
      if (S.left <= 0) { S.left = 0; el.rule.textContent = 'Too slow'; miss(); }
      if (S.left < S.total * 0.3 && Math.floor(S.left * 6) !== Math.floor((S.left + dt) * 6)) g.sfx.tone(1200, 0.025, { type: 'square', vol: 0.025 });
    }
    if (S) el.ring.style.strokeDashoffset = (R * (1 - S.left / S.total)).toFixed(1);
    el.ring.style.stroke = S && S.left < S.total * 0.3 ? '#ef4444' : '';
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener('keydown', function (e) {
    if (GK.typing() || g.state !== 'play' || !S) return;
    var n = parseInt(e.key, 10); if (!n) return;
    var b = el.tiles.children[n - 1]; if (b) { e.preventDefault(); b.dispatchEvent(new Event('pointerdown')); }
  });
  g.intro();
  /* show a sample board behind the start screen */
  S = { round: 0, lives: 3, busy: true, left: 1, total: 1 }; nextRound(); S.busy = true; S.round = 0; g.stat('round', 0);
})();
