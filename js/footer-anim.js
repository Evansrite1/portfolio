/* The contact area at the bottom of the page ("Tell me what you want built" down to the name line):
   flowing strands of light and slow drifting sparks behind everything, in the site colours for light and dark mode.
   Move the mouse across a strand and it gets plucked: it wobbles around that spot and settles, like a string.
   Draws only while the area is on screen; a still frame for reduced motion. */
(function () {
  var host = document.querySelector('footer.foot-contact');
  if (!host) return;
  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.className = 'fc-canvas'; cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, host.firstChild);
  var W = 0, H = 0, R = Math.min(devicePixelRatio || 1, 2), on = false, t0 = performance.now();
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sparks = [], strands = [];
  function size() {
    var r = host.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * R; cv.height = H * R; x.setTransform(R, 0, 0, R, 0, 0);
    sparks = []; for (var i = 0; i < Math.round(W * H / 14000); i++) sparks.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + .4, s: Math.random() * .25 + .05, p: Math.random() * 6.28 });
  }
  function colours() {
    var cs = getComputedStyle(document.documentElement);
    var bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [255, 255, 255];
    var dark = (+bg[0] * .3 + +bg[1] * .59 + +bg[2] * .11) < 128;
    return { a: (cs.getPropertyValue('--accent') || '#d1272f').trim(), dark: dark };
  }
  var C = colours(); setInterval(function () { C = colours(); }, 1000);
  var HUES = function () { return [C.a, '#7a6cff', '#ffb15c', C.a, '#3f9fd1', '#7a6cff']; };
  for (var k = 0; k < 6; k++) strands.push({ k: k, plucks: [], last: 0 });

  // where strand k sits at x, time t, before any pluck
  function baseY(k, px, t) {
    // swing is tied to the width too, so a tall narrow phone footer gets gentle waves, not zigzags
    var amp = Math.min(H, W * .55) * (.06 + k * .018), base = H * (.28 + k * .1), sp = .18 + k * .05, fq = (1.1 + k * .3) / Math.max(W, 700) * 6.283;
    return base + Math.sin(px * fq + t * sp * 2 + k) * amp + Math.sin(px * fq * .37 - t * sp + k * 2) * amp * .6;
  }
  // the wobble a pluck adds: a bump around where it was touched that rings and fades
  function pluckY(s, px, t) {
    var y = 0;
    for (var i = s.plucks.length - 1; i >= 0; i--) {
      var p = s.plucks[i], age = t - p.t;
      if (age > 2.2) { s.plucks.splice(i, 1); continue; }
      var d = (px - p.x) / 140;
      y += p.a * Math.exp(-d * d) * Math.sin(age * 26) * Math.exp(-age * 2.6);
    }
    return y;
  }

  var mouse = null;
  host.addEventListener('pointermove', function (e) {
    var r = host.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, t = (performance.now() - t0) / 1000;
    if (mouse) {
      strands.forEach(function (s) {
        var y0 = baseY(s.k, mouse.x, t), y1 = baseY(s.k, mx, t);
        // crossed the strand between the last mouse position and this one
        if ((mouse.y - y0) * (my - y1) < 0 && t - s.last > .12) {
          s.last = t;
          s.plucks.push({ x: mx, t: t, a: Math.max(-26, Math.min(26, (my - mouse.y) * 1.6)) || 14 });
          if (s.plucks.length > 6) s.plucks.shift();
        }
      });
    }
    mouse = { x: mx, y: my };
  });
  host.addEventListener('pointerleave', function () { mouse = null; });

  function frame(now) {
    if (!on && !still) return;
    var t = (now - t0) / 1000, hues = HUES();
    x.clearRect(0, 0, W, H);
    for (var k = 0; k < strands.length; k++) {
      var s = strands[k], hot = s.plucks.length > 0;
      x.beginPath();
      for (var px = -20; px <= W + 20; px += hot ? 6 : 12) {
        var y = baseY(k, px, t) + (hot ? pluckY(s, px, t) : 0);
        if (px === -20) x.moveTo(px, y); else x.lineTo(px, y);
      }
      x.strokeStyle = hues[k]; x.globalAlpha = (C.dark ? .34 : .22) + (hot ? .25 : 0); x.lineWidth = 1.4 + (k % 3) * .7 + (hot ? .6 : 0);
      x.shadowColor = hues[k]; x.shadowBlur = hot ? 26 : 18; x.stroke();
    }
    // sparks rising slowly
    x.shadowBlur = 8;
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      if (!still) { sp.y -= sp.s; if (sp.y < -4) { sp.y = H + 4; sp.x = Math.random() * W; } }
      x.globalAlpha = (C.dark ? .55 : .4) * (.5 + .5 * Math.sin(t * 1.6 + sp.p));
      x.fillStyle = C.dark ? '#fff' : C.a; x.shadowColor = x.fillStyle;
      x.beginPath(); x.arc(sp.x, sp.y, sp.r, 0, 6.283); x.fill();
    }
    x.globalAlpha = 1; x.shadowBlur = 0;
    if (!still) requestAnimationFrame(frame);
  }
  size(); addEventListener('resize', size);
  if (still) { frame(performance.now()); return; }
  new IntersectionObserver(function (es) {
    var was = on; on = es[0].isIntersecting;
    if (on && !was) requestAnimationFrame(frame);
  }).observe(host);
})();
