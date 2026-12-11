/* Noise reduction plugin: spectral noise reduction that runs in an AudioWorklet.
   With no noise sample it follows the quietest level of every frequency by itself. Press "Learn noise" with a stretch
   of pure noise selected (or the start of the selected clip) and it uses that sample instead, which is cleaner. */
(function () {
  'use strict';
  var AM = window.AM; if (!AM || !AM.registerPlugin) return;
  var K = AM.pluginKit, P = K.P, N = 1024, H = 256, BINS = N / 2 + 1;

  AM.registerWorklet('am-denoise', [
    'class AmDenoise extends AudioWorkletProcessor {',
    '  constructor() {',
    '    super(); this.N = ' + N + '; this.H = ' + H + '; this.B = this.N / 2 + 1; this.win = amSqrtHann(this.N);',
    '    this.amount = 12; this.sens = 1.5; this.profile = null; this.ch = [];',
    '    this.re = new Float32Array(this.N); this.im = new Float32Array(this.N);',
    '    this.port.onmessage = (e) => { const d = e.data || {}; if (d.amount != null) this.amount = d.amount; if (d.sens != null) this.sens = d.sens;',
    '      if (d.profile !== undefined) this.profile = d.profile && d.profile.length === this.B ? Float32Array.from(d.profile) : null; };',
    '  }',
    '  state(c) {',
    '    let s = this.ch[c];',
    '    if (!s) { s = this.ch[c] = { inp: new Float32Array(this.N), acc: new Float32Array(this.N), out: new Float32Array(this.H), fill: 0,',
    '      noise: new Float32Array(this.B).fill(1e9), pow: new Float32Array(this.B), gain: new Float32Array(this.B).fill(1), frames: 0 }; }',
    '    return s;',
    '  }',
    '  frame(s) {',
    '    const N = this.N, H = this.H, B = this.B, re = this.re, im = this.im, w = this.win;',
    '    for (let i = 0; i < N; i++) { re[i] = s.inp[i] * w[i]; im[i] = 0; }',
    '    amFFT(re, im, false);',
    '    const floor = Math.pow(10, -this.amount / 20), over = this.sens, prof = this.profile; s.frames++;',
    '    for (let k = 0; k < B; k++) {',
    '      const p = re[k] * re[k] + im[k] * im[k];',
    '      s.pow[k] = s.frames < 3 ? p : s.pow[k] * 0.7 + p * 0.3;',
    '      if (!prof) { const sp = s.pow[k]; s.noise[k] = sp < s.noise[k] ? sp : s.noise[k] * 1.0015; }',
    '      const nz = prof ? prof[k] : s.noise[k];',
    '      let g = p > 1e-20 ? 1 - over * nz / p : 0; if (g < floor) g = floor; if (g > 1) g = 1;',
    '      const prev = s.gain[k]; g = g > prev ? g : prev * 0.5 + g * 0.5; s.gain[k] = g;',
    '      re[k] *= g; im[k] *= g; if (k > 0 && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; }',
    '    }',
    '    amFFT(re, im, true);',
    '    for (let i = 0; i < N; i++) s.acc[i] += re[i] * w[i] * 0.5;',
    '    s.out.set(s.acc.subarray(0, H)); s.acc.copyWithin(0, H); s.acc.fill(0, N - H);',
    '    s.inp.copyWithin(0, H);',
    '  }',
    '  process(inputs, outputs) {',
    '    const inp = inputs[0], out = outputs[0]; if (!out || !out.length) return true;',
    '    const L = out[0].length;',
    '    for (let c = 0; c < out.length; c++) {',
    '      const x = inp && inp.length ? inp[Math.min(c, inp.length - 1)] : null, y = out[c], s = this.state(c);',
    '      for (let i = 0; i < L; i++) {',
    '        s.inp[this.N - this.H + s.fill] = x ? x[i] : 0; y[i] = s.out[s.fill]; s.fill++;',
    '        if (s.fill === this.H) { this.frame(s); s.fill = 0; }',
    '      }',
    '    }',
    '    return true;',
    '  }',
    '}',
    'registerProcessor("am-denoise", AmDenoise);'
  ].join('\n'));

  /* average power of every frequency in a stretch of audio, with the same window and FFT size as the worklet */
  AM.noiseSample = function (chs) {
    var w = K.sqrtHann(N), re = new Float32Array(N), im = new Float32Array(N), acc = new Float64Array(BINS), frames = 0;
    var len = chs[0].length;
    for (var a = 0; a + N <= len; a += H) {
      for (var c = 0; c < chs.length; c++) {
        for (var i = 0; i < N; i++) { re[i] = chs[c][a + i] * w[i]; im[i] = 0; }
        K.fft(re, im, false);
        for (var k = 0; k < BINS; k++) acc[k] += re[k] * re[k] + im[k] * im[k];
        frames++;
      }
    }
    if (!frames) return null;
    var out = []; for (var k2 = 0; k2 < BINS; k2++) out.push(+(acc[k2] / frames).toPrecision(4));
    return out;
  };

  function msg(p) { p = K.defaults('denoise', p); return { amount: +p.amount, sens: +p.sens, profile: Array.isArray(p.profile) ? p.profile : null }; }
  AM.registerPlugin('denoise', {
    name: 'Noise reduction',
    params: [
      P('amount', 'Reduction', 0, 40, 1, 12, 'dB', { hint: 'How far the noise is turned down' }),
      P('sens', 'Sensitivity', 0.5, 4, 0.1, 1.5, '', { hint: 'Higher removes more, but can make the sound watery' })
    ],
    create: function (ctx, p) { return K.worklet(ctx, 'am-denoise', p, msg); },
    ui: function (body, api) {
      var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px';
      row.innerHTML = '<button class="b sm" type="button" data-learn>Learn noise from selection</button><button class="b sm" type="button" data-clear>Use automatic</button><span class="help" data-st></span>';
      body.appendChild(row);
      var st = row.querySelector('[data-st]');
      function update(fx) { st.textContent = Array.isArray(fx.params && fx.params.profile) ? 'Using your noise sample.' : 'Automatic: follows the quietest sound.'; }
      row.querySelector('[data-learn]').onclick = function () {
        if (!AM.pro || typeof AM.pro.noiseRegion !== 'function') { api.toast('Select some noise on the timeline first', true); return; }
        AM.pro.noiseRegion(api.target).then(function (chs) {
          if (!chs) { api.toast('Select a stretch of pure noise (no voice or music) on this track first. Drag on the timeline with the Select tool.', true); return; }
          var prof = AM.noiseSample(chs);
          if (!prof) { api.toast('The selection is too short. Select at least a quarter of a second of noise.', true); return; }
          api.set({ profile: prof }); api.toast('Noise sample learned');
        }).catch(function (e) { api.toast(String(e && e.message || e), true); });
      };
      row.querySelector('[data-clear]').onclick = function () { api.set({ profile: null }); };
      update(api.fx);
      return { update: update };
    }
  });
})();
