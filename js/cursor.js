/* The mouse: a big white arrow with a shooting-star tail.
   Only on a real mouse (not touch) and not for reduced motion. The arrow is a normal CSS cursor, so it never lags;
   the tail is drawn on a canvas that never takes clicks. */
(function () {
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var d = document.documentElement;

  var ARROW = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><path d="M5 3l22 13.2-9.4 2.1 5.6 10.3-4 2.1-5.6-10.4L6.4 27z" fill="#fff" stroke="#141210" stroke-width="2" stroke-linejoin="round"/></svg>');
  var css = document.createElement('style');
  css.textContent = 'html.star-cursor, html.star-cursor body, html.star-cursor a, html.star-cursor button, html.star-cursor label, html.star-cursor [role=button] { cursor: url("' + ARROW + '") 5 3, auto !important; }'
    + 'html.star-cursor input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), html.star-cursor textarea, html.star-cursor [contenteditable] { cursor: text !important; }'
    + '#star-trail { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 2147483000; }';
  document.head.appendChild(css);
  d.classList.add('star-cursor');

  var cv = document.createElement('canvas'), x = cv.getContext('2d'), W = 0, H = 0, R = Math.min(devicePixelRatio || 1, 2);
  cv.id = 'star-trail'; cv.setAttribute('aria-hidden', 'true');
  function size() { W = innerWidth; H = innerHeight; cv.width = W * R; cv.height = H * R; x.setTransform(R, 0, 0, R, 0, 0); }
  function mount() { document.body.appendChild(cv); size(); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  addEventListener('resize', size);

  var pts = [], sparks = [], last = 0, dark = false, running = false;
  function readTheme() { var c = getComputedStyle(document.body || d).backgroundColor.match(/\d+/g) || [255, 255, 255]; dark = (+c[0] * 0.3 + +c[1] * 0.59 + +c[2] * 0.11) < 128; }
  setInterval(readTheme, 800); readTheme();

  addEventListener('mousemove', function (e) {
    var t = performance.now();
    pts.push({ x: e.clientX + 5, y: e.clientY + 3, t: t }); // the tail leaves from the arrow's tip
    if (Math.random() < 0.35) sparks.push({ x: e.clientX + 5, y: e.clientY + 3, vx: (Math.random() - .5) * .8, vy: (Math.random() - .5) * .8 + .2, life: 1, r: Math.random() * 1.6 + .6 });
    if (!running) { running = true; requestAnimationFrame(draw); }
  }, { passive: true });
  addEventListener('mouseout', function (e) { if (!e.relatedTarget) pts.length = 0; });

  function draw(t) {
    x.clearRect(0, 0, W, H);
    while (pts.length && t - pts[0].t > 320) pts.shift(); // the tail is the last third of a second of movement
    // white on dark pages; on light pages a white tail would vanish, so it burns orange like a meteor
    var core = dark ? '255,255,255' : '255,138,60', glow = dark ? 'rgba(160,190,255,0.9)' : 'rgba(209,39,47,0.75)';
    if (pts.length > 1) {
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], k = i / pts.length, age = 1 - (t - b.t) / 320;
        x.strokeStyle = 'rgba(' + core + ',' + (k * age).toFixed(3) + ')';
        x.shadowColor = glow; x.shadowBlur = 14 * k;
        x.lineWidth = 0.5 + 5.5 * k * k; // thin at the end, thick at the head, like a meteor
        x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
      }
      var h = pts[pts.length - 1];
      x.shadowBlur = 22; x.fillStyle = 'rgba(' + core + ',0.95)';
      x.beginPath(); x.arc(h.x, h.y, 2.6, 0, 6.283); x.fill();
    }
    x.shadowBlur = 6;
    for (var j = sparks.length - 1; j >= 0; j--) {
      var s = sparks[j]; s.x += s.vx; s.y += s.vy; s.life -= 0.035;
      if (s.life <= 0) { sparks.splice(j, 1); continue; }
      x.fillStyle = 'rgba(' + core + ',' + s.life.toFixed(3) + ')';
      x.beginPath(); x.arc(s.x, s.y, s.r * s.life, 0, 6.283); x.fill();
    }
    x.shadowBlur = 0;
    if (pts.length > 1 || sparks.length) requestAnimationFrame(draw); else { running = false; x.clearRect(0, 0, W, H); }
  }
})();
