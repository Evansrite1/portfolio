/* Pitch correction plugin (basic): finds the pitch of a single voice or instrument and pulls it to the nearest note of a
   key. Detection uses a light YIN on a half rate copy; the shift is a two-head delay line, which suits small corrections. */
(function () {
  'use strict';
  var AM = window.AM; if (!AM || !AM.registerPlugin) return;
  var K = AM.pluginKit, P = K.P;
  var NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  AM.registerWorklet('am-pitchfix', [
    'class AmPitchFix extends AudioWorkletProcessor {',
    '  constructor() {',
    '    super(); this.key = 0; this.scale = 0; this.speed = 0.5; this.amount = 1; this.mix = 1;',
    '    this.D = 1024; this.det = new Float32Array(this.D); this.dpos = 0; this.half = 0; this.hcount = 0; this.ratio = 1; this.target = 1;',
    '    this.L = 8192; this.win = 2048; this.lines = [new Float32Array(this.L), new Float32Array(this.L)]; this.w = 0; this.ph = 0;',
    '    this.diff = new Float32Array(this.D / 2);',
    '    this.port.onmessage = (e) => { const d = e.data || {}; for (const k of ["key", "scale", "speed", "amount", "mix"]) if (d[k] != null) this[k] = +d[k]; };',
    '  }',
    '  allowed(n) { const pc = ((n % 12) - this.key + 12) % 12; if (this.scale === 1) return [0, 2, 4, 5, 7, 9, 11].includes(pc); if (this.scale === 2) return [0, 2, 3, 5, 7, 8, 10].includes(pc); return true; }',
    '  detect() {',
    '    const sr = sampleRate / 2, x = this.det, D = this.D, W = D / 2, d = this.diff, start = this.dpos;',
    '    const minT = Math.floor(sr / 1000), maxT = Math.min(W - 1, Math.ceil(sr / 70));',
    '    let energy = 0; for (let i = 0; i < D; i++) { const v = x[(start + i) % D]; energy += v * v; }',
    '    if (energy / D < 1e-6) return 0;',
    '    let run = 0; d[0] = 1;',
    '    for (let t = 1; t <= maxT; t++) {',
    '      let s = 0; for (let i = 0; i < W; i++) { const a = x[(start + i) % D] - x[(start + i + t) % D]; s += a * a; }',
    '      run += s; d[t] = run > 0 ? s * t / run : 1;',
    '    }',
    '    for (let t = minT; t < maxT; t++) {',
    '      if (d[t] < 0.15 && d[t] <= d[t + 1]) { const a = d[t - 1], b = d[t], c = d[t + 1], den = a - 2 * b + c, sh = den ? 0.5 * (a - c) / den : 0; return sr / (t + sh); }',
    '    }',
    '    return 0;',
    '  }',
    '  process(inputs, outputs) {',
    '    const inp = inputs[0], out = outputs[0]; if (!out || !out.length) return true;',
    '    const L = out[0].length, nIn = inp ? inp.length : 0;',
    '    const sp = Math.min(1, Math.max(0, this.speed)), k = sp * sp * 0.02 + 0.0004;',
    '    for (let i = 0; i < L; i++) {',
    '      let m = 0; for (let c = 0; c < nIn; c++) m += inp[c][i]; m = nIn ? m / nIn : 0;',
    '      if (this.half++ & 1) { this.det[this.dpos] = m; this.dpos = (this.dpos + 1) % this.D; if (++this.hcount >= 256) { this.hcount = 0;',
    '        const f = this.detect();',
    '        if (f > 0) { const midi = 69 + 12 * Math.log2(f / 440); let n = Math.round(midi), best = n, dist = 99;',
    '          for (let q = n - 2; q <= n + 2; q++) if (this.allowed(q) && Math.abs(q - midi) < dist) { dist = Math.abs(q - midi); best = q; }',
    '          this.target = Math.pow(2, (best - midi) * this.amount / 12); } else this.target = 1; } }',
    '      this.ratio += (this.target - this.ratio) * k;',
    '      const W = this.win; this.ph += (1 - this.ratio) / W; this.ph -= Math.floor(this.ph);',
    '      for (let c = 0; c < out.length; c++) {',
    '        const x = nIn ? inp[Math.min(c, nIn - 1)][i] : 0, ln = this.lines[c] || this.lines[0];',
    '        ln[this.w] = x;',
    '        let y = 0;',
    '        for (let h = 0; h < 2; h++) {',
    '          const p = (this.ph + h * 0.5) % 1, dl = 3 + p * W, pos = this.w - dl, ip = Math.floor(pos), fr = pos - ip;',
    '          const a = ln[(ip + this.L) % this.L], b = ln[(ip + 1 + this.L) % this.L], g = Math.sin(Math.PI * p);',
    '          y += (a + (b - a) * fr) * g * g;',
    '        }',
    '        out[c][i] = x * (1 - this.mix) + y * this.mix;',
    '      }',
    '      this.w = (this.w + 1) % this.L;',
    '    }',
    '    return true;',
    '  }',
    '}',
    'registerProcessor("am-pitchfix", AmPitchFix);'
  ].join('\n'));

  function msg(p) { p = K.defaults('pitchfix', p); return { key: p.key, scale: p.scale, speed: p.speed, amount: p.amount, mix: p.mix }; }
  AM.registerPlugin('pitchfix', {
    name: 'Pitch correction',
    params: [
      P('key', 'Key', 0, 11, 1, 0, '', { options: NOTES }),
      P('scale', 'Scale', 0, 2, 1, 0, '', { options: ['Chromatic', 'Major', 'Minor'] }),
      P('speed', 'Retune speed', 0, 1, 0.01, 0.5, '', { hint: '1 snaps hard to the note, 0 is slow and natural' }),
      P('amount', 'Correction', 0, 1, 0.01, 1, '', { hint: 'How much of the distance to the note is corrected' }),
      P('mix', 'Mix', 0, 1, 0.01, 1)
    ],
    create: function (ctx, p) { return K.worklet(ctx, 'am-pitchfix', p, msg); }
  });
})();
