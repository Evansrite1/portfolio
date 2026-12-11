/* Parametric EQ plugin: high pass, low shelf, three bell bands, high shelf and low pass, with a response curve. */
(function () {
  'use strict';
  var AM = window.AM; if (!AM || !AM.registerPlugin) return;
  var K = AM.pluginKit, P = K.P;
  var params = [
    P('hpf', 'High pass (20 is off)', 20, 500, 1, 20, 'Hz', { scale: 'log' }),
    P('lsF', 'Low shelf freq', 30, 500, 1, 100, 'Hz', { scale: 'log' }), P('lsG', 'Low shelf gain', -18, 18, 0.5, 0, 'dB'),
    P('b1F', 'Band 1 freq', 40, 2000, 1, 250, 'Hz', { scale: 'log' }), P('b1G', 'Band 1 gain', -18, 18, 0.5, 0, 'dB'), P('b1Q', 'Band 1 Q', 0.2, 10, 0.1, 1),
    P('b2F', 'Band 2 freq', 200, 8000, 1, 1000, 'Hz', { scale: 'log' }), P('b2G', 'Band 2 gain', -18, 18, 0.5, 0, 'dB'), P('b2Q', 'Band 2 Q', 0.2, 10, 0.1, 1),
    P('b3F', 'Band 3 freq', 1000, 16000, 10, 4000, 'Hz', { scale: 'log' }), P('b3G', 'Band 3 gain', -18, 18, 0.5, 0, 'dB'), P('b3Q', 'Band 3 Q', 0.2, 10, 0.1, 1),
    P('hsF', 'High shelf freq', 2000, 18000, 10, 10000, 'Hz', { scale: 'log' }), P('hsG', 'High shelf gain', -18, 18, 0.5, 0, 'dB'),
    P('lpf', 'Low pass (20000 is off)', 1000, 20000, 10, 20000, 'Hz', { scale: 'log' })
  ];
  function bands(p) {
    return [
      { type: 'highpass', f: p.hpf, q: 0.707, g: 0, on: p.hpf > 20.5 },
      { type: 'lowshelf', f: p.lsF, q: 0.707, g: p.lsG, on: true },
      { type: 'peaking', f: p.b1F, q: p.b1Q, g: p.b1G, on: true },
      { type: 'peaking', f: p.b2F, q: p.b2Q, g: p.b2G, on: true },
      { type: 'peaking', f: p.b3F, q: p.b3Q, g: p.b3G, on: true },
      { type: 'highshelf', f: p.hsF, q: 0.707, g: p.hsG, on: true },
      { type: 'lowpass', f: p.lpf, q: 0.707, g: 0, on: p.lpf < 19990 }
    ];
  }
  /* magnitude in dB of one RBJ biquad (the same formulas Web Audio uses) at frequency f */
  function magDb(b, f, sr) {
    var w0 = 2 * Math.PI * b.f / sr, cw = Math.cos(w0), sw = Math.sin(w0), A = Math.pow(10, b.g / 40), al = sw / (2 * b.q), b0, b1, b2, a0, a1, a2, sq;
    if (b.type === 'peaking') { b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
    else if (b.type === 'lowshelf') { sq = 2 * Math.sqrt(A) * sw / 2 * Math.SQRT2; b0 = A * ((A + 1) - (A - 1) * cw + sq); b1 = 2 * A * ((A - 1) - (A + 1) * cw); b2 = A * ((A + 1) - (A - 1) * cw - sq); a0 = (A + 1) + (A - 1) * cw + sq; a1 = -2 * ((A - 1) + (A + 1) * cw); a2 = (A + 1) + (A - 1) * cw - sq; }
    else if (b.type === 'highshelf') { sq = 2 * Math.sqrt(A) * sw / 2 * Math.SQRT2; b0 = A * ((A + 1) + (A - 1) * cw + sq); b1 = -2 * A * ((A - 1) + (A + 1) * cw); b2 = A * ((A + 1) + (A - 1) * cw - sq); a0 = (A + 1) - (A - 1) * cw + sq; a1 = 2 * ((A - 1) - (A + 1) * cw); a2 = (A + 1) - (A - 1) * cw - sq; }
    else if (b.type === 'highpass') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
    else { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
    var w = 2 * Math.PI * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    var nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = a0 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
    return 10 * Math.log10((nr * nr + ni * ni) / Math.max(1e-30, dr * dr + di * di));
  }
  AM.registerPlugin('peq', {
    name: 'Parametric EQ',
    params: params,
    create: function (ctx, p0) {
      var input = K.stereoIn(ctx), output = ctx.createGain(), nodes = [], live = false;
      bands(K.defaults('peq', p0)).forEach(function () { nodes.push(ctx.createBiquadFilter()); });
      var api = {
        input: input, output: output,
        set: function (p) {
          var bs = bands(K.defaults('peq', p));
          K.off(input); nodes.forEach(function (n) { K.off(n); });
          var cur = input;
          bs.forEach(function (b, i) {
            var n = nodes[i]; n.type = b.type;
            K.smooth(ctx, n.frequency, Math.min(b.f, ctx.sampleRate * 0.45), live); K.smooth(ctx, n.Q, b.q, live); K.smooth(ctx, n.gain, b.g, live);
            if (b.on) { cur.connect(n); cur = n; }
          });
          cur.connect(output);
          live = true;
        },
        dispose: function () { K.off.apply(null, [input, output].concat(nodes)); }
      };
      api.set(p0 || {});
      return api;
    },
    ui: function (body, api) {
      var cv = document.createElement('canvas'); cv.className = 'peq-curve';
      cv.style.cssText = 'grid-column:1 / -1;width:100%;height:110px;display:block;background:#0e0e10;border:1px solid #2b2b30;border-radius:7px;margin:0 0 8px';
      body.insertBefore(cv, body.firstChild);
      function draw(fx) {
        var w = cv.clientWidth || 360, h = 110, dpr = window.devicePixelRatio || 1;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
        var bs = bands(K.defaults('peq', fx.params)), sr = 48000, xf = function (x) { return 20 * Math.pow(1000, x / w); }, yd = function (d) { return h / 2 - d * (h / 2 - 6) / 18; };
        c.strokeStyle = '#26262b'; c.lineWidth = 1;
        [100, 1000, 10000].forEach(function (f) { var x = Math.log(f / 20) / Math.log(1000) * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); });
        [-12, 0, 12].forEach(function (d) { c.beginPath(); c.moveTo(0, yd(d)); c.lineTo(w, yd(d)); c.stroke(); });
        c.strokeStyle = '#ff5b52'; c.lineWidth = 2; c.beginPath();
        for (var x = 0; x <= w; x += 2) {
          var f = xf(x), d = 0;
          bs.forEach(function (b) { if (b.on) d += magDb(b, f, sr); });
          d = Math.max(-24, Math.min(24, d));
          if (x === 0) c.moveTo(x, yd(d)); else c.lineTo(x, yd(d));
        }
        c.stroke();
        c.fillStyle = '#7c7c85'; c.font = '10px system-ui,sans-serif'; c.fillText('100 Hz', 4 + Math.log(5) / Math.log(1000) * w, h - 4); c.fillText('1 kHz', 4 + Math.log(50) / Math.log(1000) * w, h - 4); c.fillText('10 kHz', 4 + Math.log(500) / Math.log(1000) * w, h - 4);
      }
      setTimeout(function () { draw(api.fx); }, 0);
      return { update: draw };
    }
  });
  AM.peqResponse = function (p, f, sr) { var d = 0; bands(K.defaults('peq', p)).forEach(function (b) { if (b.on) d += magDb(b, f, sr || 48000); }); return d; };
})();
