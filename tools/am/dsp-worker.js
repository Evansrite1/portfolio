/* Audio by Evans Large: heavy audio jobs that run in a Web Worker so the studio never freezes.
   Jobs: time stretch, pitch shift, loudness measure and the one-click master (trim, noise, EQ, compress, loudness, limit),
   and WAV encoding. Messages: { id, job, chs: Float32Array[], sr, opts } -> { id, ok, chs, report } and { id, progress }.
   The same file also works as a plain script on the page (AMDSP), used when workers are not available. */
(function (root) {
  'use strict';
  var nowMs = function () { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); };
  var DB = function (x) { return 20 * Math.log10(Math.max(1e-12, x)); };
  var LIN = function (d) { return Math.pow(10, d / 20); };

  /* ---------- time stretch (WSOLA, keeps the pitch) ---------- */
  function wsola(chs, factor, sr, progress) {
    var nCh = chs.length, inLen = chs[0].length, outLen = Math.max(1, Math.round(inLen * factor)), i, c;
    if (Math.abs(factor - 1) < 1e-4) return chs.map(function (x) { return new Float32Array(x); });
    if (inLen < 256) return chs.map(function (x) { var o = new Float32Array(outLen); for (var j = 0; j < outLen; j++) { var p = j / factor, a = Math.floor(p), f = p - a; o[j] = (x[a] || 0) * (1 - f) + (x[a + 1] || 0) * f; } return o; });
    var N = Math.round(sr * 0.03); N += N % 2;
    var Hs = N / 2, Ha = Hs / factor, tol = Math.round(sr * 0.01), win = new Float32Array(N);
    for (i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    var pad = tol + N, padLen = inLen + 2 * pad + N + Hs + 4;
    var pc = chs.map(function (x) { var p = new Float32Array(padLen); p.set(x, pad); return p; });
    var mono = new Float32Array(padLen);
    for (c = 0; c < nCh; c++) for (i = 0; i < padLen; i++) mono[i] += pc[c][i] / nCh;
    var outs = chs.map(function () { return new Float32Array(outLen + N); }), wsum = new Float32Array(outLen + N);
    var coarse = Math.max(2, Math.round(sr / 8000));
    function score(cc, nat, step) { var s = 0, bc = pad + cc, bn = pad + nat; for (var q = 0; q < N; q += step) s += mono[bc + q] * mono[bn + q]; return s; }
    var prev = 0, t = nowMs();
    for (var k = 0; ; k++) {
      var op = k * Hs; if (op >= outLen) break;
      var nominal = Math.round(k * Ha), best = nominal;
      if (k > 0) {
        var nat = prev + Hs, bs = score(nominal, nat, coarse);
        for (var d = -tol; d <= tol; d += coarse) { var s1 = score(nominal + d, nat, coarse); if (s1 > bs + 1e-12) { bs = s1; best = nominal + d; } }
        var c0 = best, fs = score(c0, nat, 2);
        for (var d2 = 1 - coarse; d2 < coarse; d2++) { var cc = c0 + d2; if (d2 === 0 || cc < nominal - tol || cc > nominal + tol) continue; var s2 = score(cc, nat, 2); if (s2 > fs + 1e-12) { fs = s2; best = cc; } }
      }
      var base = pad + best;
      for (c = 0; c < nCh; c++) { var src = pc[c], o = outs[c]; for (i = 0; i < N; i++) o[op + i] += win[i] * src[base + i]; }
      for (i = 0; i < N; i++) wsum[op + i] += win[i];
      prev = best;
      if (progress && nowMs() - t > 200) { t = nowMs(); progress(op / outLen); }
    }
    return outs.map(function (o) { var r = new Float32Array(outLen); for (var j = 0; j < outLen; j++) { var w = wsum[j]; r[j] = w > 1e-3 ? o[j] / w : 0; } return r; });
  }
  /* cubic resample to a new length */
  function resample(x, outLen) {
    var o = new Float32Array(outLen), n = x.length, r = (n - 1) / Math.max(1, outLen - 1);
    for (var i = 0; i < outLen; i++) {
      var p = i * r, a = Math.floor(p), f = p - a;
      var y0 = x[a > 0 ? a - 1 : 0], y1 = x[a], y2 = x[a + 1 < n ? a + 1 : n - 1], y3 = x[a + 2 < n ? a + 2 : n - 1];
      o[i] = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
    }
    return o;
  }
  /* pitch shift by semitones, same length: stretch by the ratio, then resample back */
  function pitch(chs, semis, sr, progress) {
    var f = Math.pow(2, semis / 12), len = chs[0].length;
    var st = wsola(chs, f, sr, progress && function (p) { progress(p * 0.9); });
    return st.map(function (x) { return resample(x, len); });
  }

  /* ---------- filters ---------- */
  function biquad(type, f0, q, gDb, sr) {
    var w = 2 * Math.PI * Math.min(f0, sr * 0.45) / sr, cw = Math.cos(w), sw = Math.sin(w), A = Math.pow(10, gDb / 40), al = sw / (2 * q), b0, b1, b2, a0, a1, a2;
    if (type === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
    else if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
    else { var sq = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * cw + sq); b1 = -2 * A * ((A - 1) + (A + 1) * cw); b2 = A * ((A + 1) + (A - 1) * cw - sq); a0 = (A + 1) - (A - 1) * cw + sq; a1 = 2 * ((A - 1) - (A + 1) * cw); a2 = (A + 1) - (A - 1) * cw - sq; }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  function runBiquad(x, k, out) {
    out = out || x; var x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = k[0], b1 = k[1], b2 = k[2], a1 = k[3], a2 = k[4];
    for (var i = 0; i < x.length; i++) { var v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; out[i] = y; }
    return out;
  }

  /* ---------- loudness (ITU-R BS.1770-4, integrated, gated) ---------- */
  function kCoefs(sr) {
    var K = Math.tan(Math.PI * 1681.974450955533 / sr), Q = 0.7071752369554196, Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
    var a0 = 1 + K / Q + K * K, s1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    var K2 = Math.tan(Math.PI * 38.13547087602444 / sr), Q2 = 0.5003270373238773, d = 1 + K2 / Q2 + K2 * K2;
    return [s1, [1, -2, 1, 2 * (K2 * K2 - 1) / d, (1 - K2 / Q2 + K2 * K2) / d]];
  }
  function lufs(chs, sr) {
    var k = kCoefs(sr), blk = Math.round(sr * 0.4), hop = Math.round(sr * 0.1), n = chs[0].length;
    if (n < blk) blk = hop = n;
    var sq = chs.slice(0, 2).map(function (x) { var y = runBiquad(x, k[0], new Float32Array(x.length)); runBiquad(y, k[1]); for (var i = 0; i < y.length; i++) y[i] *= y[i]; return y; });
    var zs = [];
    for (var a = 0; a + blk <= n; a += hop) { var z = 0; sq.forEach(function (y) { var s = 0; for (var i = a; i < a + blk; i++) s += y[i]; z += s / blk; }); zs.push(z); }
    var lk = function (z) { return -0.691 + 10 * Math.log10(Math.max(1e-20, z)); };
    var g1 = zs.filter(function (z) { return lk(z) > -70; });
    if (!g1.length) return -Infinity;
    var m = g1.reduce(function (s, z) { return s + z; }, 0) / g1.length, rel = lk(m) - 10;
    var g2 = g1.filter(function (z) { return lk(z) > rel; });
    if (!g2.length) return lk(m);
    return lk(g2.reduce(function (s, z) { return s + z; }, 0) / g2.length);
  }
  /* sample peak and an estimate of the true peak (3 points between samples) */
  function peaks(chs) {
    var sp = 0, tp = 0;
    chs.forEach(function (x) {
      for (var i = 0; i < x.length; i++) {
        var a = x[i] < 0 ? -x[i] : x[i]; if (a > sp) sp = a; if (a > tp) tp = a;
        if (i > 0 && i + 2 < x.length) { var t = ip(x, i); if (t > tp) tp = t; }
      }
    });
    return { peak: DB(sp), truePeak: DB(tp) };
  }
  function ip(x, i) {
    var y0 = x[i - 1], y1 = x[i], y2 = x[i + 1], y3 = x[i + 2], m = 0;
    for (var f = 0.25; f < 1; f += 0.25) { var v = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))); if (v < 0) v = -v; if (v > m) m = v; }
    return m;
  }

  /* ---------- dynamics ---------- */
  function compress(chs, sr, o) {
    var n = chs[0].length, thr = o.threshold, ratio = o.ratio, knee = o.knee || 6;
    var at = Math.exp(-1 / (sr * o.attack)), rt = Math.exp(-1 / (sr * o.release)), rms = Math.exp(-1 / (sr * 0.01)), env = 0, gr = 0, maxGr = 0;
    for (var i = 0; i < n; i++) {
      var m = 0; for (var c = 0; c < chs.length; c++) { var v = chs[c][i]; m += v * v; } m /= chs.length;
      env = rms * env + (1 - rms) * m;
      var lv = 10 * Math.log10(env + 1e-20), over = lv - thr, want;
      if (over <= -knee / 2) want = 0; else if (over >= knee / 2) want = over * (1 - 1 / ratio); else want = (1 - 1 / ratio) * Math.pow(over + knee / 2, 2) / (2 * knee);
      gr = want > gr ? at * gr + (1 - at) * want : rt * gr + (1 - rt) * want;
      if (gr > maxGr) maxGr = gr;
      var g = LIN(-gr); for (var c2 = 0; c2 < chs.length; c2++) chs[c2][i] *= g;
    }
    return maxGr;
  }
  /* look-ahead brickwall limiter with linked channels and a true peak estimate; no delay because it is offline */
  function limit(chs, sr, ceilDb) {
    var n = chs[0].length, ceil = LIN(ceilDb), la = Math.max(1, Math.round(sr * 0.003)), rel = 1 - Math.exp(-1 / (sr * 0.08));
    var req = new Float32Array(n), i, c;
    for (i = 0; i < n; i++) {
      var pk = 0;
      for (c = 0; c < chs.length; c++) { var x = chs[c], a = x[i] < 0 ? -x[i] : x[i]; if (a > pk) pk = a; if (i > 0 && i + 2 < n) { var t = ip(x, i); if (t > pk) pk = t; } }
      req[i] = pk > ceil ? ceil / pk : 1;
    }
    /* sliding minimum over [i - la, i + la], then a moving average over la, then release */
    var mn = new Float32Array(n), dq = new Int32Array(n), h = 0, tl = 0;
    for (i = 0; i < n + la; i++) {
      if (i < n) { while (tl > h && req[dq[tl - 1]] >= req[i]) tl--; dq[tl++] = i; }
      var ctr = i - la; if (ctr < 0) continue;
      while (dq[h] < ctr - la) h++;
      mn[ctr] = req[dq[h]];
    }
    var sum = 0, g = 1, minG = 1;
    for (i = 0; i < n; i++) {
      sum += mn[i]; if (i >= la) sum -= mn[i - la];
      var avg = sum / Math.min(i + 1, la), target = Math.min(avg, mn[i]);
      g = target < g ? target : g + (target - g) * rel;
      if (g < minG) minG = g;
      for (c = 0; c < chs.length; c++) { var v = chs[c][i] * g; chs[c][i] = v > ceil ? ceil : v < -ceil ? -ceil : v; }
    }
    return DB(minG);
  }

  /* ---------- noise reduction (spectral, profile from the quietest parts) ---------- */
  function fft(re, im, inverse) {
    var n = re.length, i, j, k, len, half, a, wr, wi, cr, ci, tr, sr2, si2;
    for (i = 1, j = 0; i < n; i++) { var bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { tr = re[i]; re[i] = re[j]; re[j] = tr; tr = im[i]; im[i] = im[j]; im[j] = tr; } }
    for (len = 2; len <= n; len <<= 1) {
      half = len >> 1; a = (inverse ? 2 : -2) * Math.PI / len; sr2 = Math.cos(a); si2 = Math.sin(a);
      for (i = 0; i < n; i += len) {
        wr = 1; wi = 0;
        for (k = 0; k < half; k++) {
          var p = i + k, q = p + half; cr = re[q] * wr - im[q] * wi; ci = re[q] * wi + im[q] * wr;
          re[q] = re[p] - cr; im[q] = im[p] - ci; re[p] += cr; im[p] += ci;
          tr = wr * sr2 - wi * si2; wi = wr * si2 + wi * sr2; wr = tr;
        }
      }
    }
    if (inverse) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  function frameDb(chs, sr) {
    var w = Math.round(sr * 0.05), n = Math.floor(chs[0].length / w), out = new Float32Array(n);
    for (var f = 0; f < n; f++) { var s = 0; for (var c = 0; c < chs.length; c++) for (var i = f * w; i < (f + 1) * w; i++) s += chs[c][i] * chs[c][i]; out[f] = 10 * Math.log10(s / (w * chs.length) + 1e-20); }
    return { db: out, w: w };
  }
  function pct(a, p) { var s = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -120; }
  function denoise(chs, sr, o, progress) {
    var fr = frameDb(chs, sr), floor = pct(fr.db, 0.1), loud = pct(fr.db, 0.95);
    if (!o.force && !(loud - floor > 18 && floor > -78 && floor < -28)) return { skipped: true, floor: floor };
    var N = 2048, H = 512, B = N / 2 + 1, win = new Float32Array(N), i, k, c;
    for (i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    var re = new Float32Array(N), im = new Float32Array(N), len = chs[0].length;
    /* profile: average spectrum of the frames near the noise floor */
    var prof = new Float64Array(B), cnt = 0;
    for (var f = 0; f < fr.db.length; f++) {
      if (fr.db[f] > floor + 3) continue;
      var a0 = f * fr.w; if (a0 + N > len) break;
      for (c = 0; c < chs.length; c++) { for (i = 0; i < N; i++) { re[i] = chs[c][a0 + i] * win[i]; im[i] = 0; } fft(re, im, false); for (k = 0; k < B; k++) prof[k] += re[k] * re[k] + im[k] * im[k]; cnt++; }
    }
    if (!cnt) return { skipped: true, floor: floor };
    for (k = 0; k < B; k++) prof[k] /= cnt;
    var minG = LIN(-(o.reduce || 12)), over = o.over || 1.6, t = nowMs(), total = chs.length * len;
    for (c = 0; c < chs.length; c++) {
      var x = chs[c], out = new Float32Array(len + N), gain = new Float32Array(B).fill(1);
      for (var a = -N + H; a < len; a += H) {
        for (i = 0; i < N; i++) { var idx = a + i; re[i] = (idx >= 0 && idx < len ? x[idx] : 0) * win[i]; im[i] = 0; }
        fft(re, im, false);
        for (k = 0; k < B; k++) {
          var p = re[k] * re[k] + im[k] * im[k], g = p > 1e-20 ? 1 - over * prof[k] / p : 0;
          if (g < minG) g = minG; if (g > 1) g = 1;
          g = g > gain[k] ? g : gain[k] * 0.5 + g * 0.5; gain[k] = g;
          re[k] *= g; im[k] *= g; if (k > 0 && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; }
        }
        fft(re, im, true);
        for (i = 0; i < N; i++) { var j2 = a + i; if (j2 >= 0 && j2 < len) out[j2] += re[i] * win[i] * 0.5; }
        if (progress && nowMs() - t > 200) { t = nowMs(); progress((c * len + Math.max(0, a)) / total); }
      }
      x.set(out.subarray(0, len));
    }
    return { skipped: false, floor: floor, reduced: o.reduce || 12 };
  }

  /* ---------- trim silence at the start and the end ---------- */
  function trim(chs, sr) {
    var n = chs[0].length, pk = 0, i, c;
    for (c = 0; c < chs.length; c++) for (i = 0; i < n; i++) { var a = Math.abs(chs[c][i]); if (a > pk) pk = a; }
    var thr = Math.max(LIN(-60), pk * LIN(-45)), first = n, last = -1;
    for (i = 0; i < n && first === n; i++) for (c = 0; c < chs.length; c++) if (Math.abs(chs[c][i]) > thr) { first = i; break; }
    for (i = n - 1; i >= 0 && last < 0; i--) for (c = 0; c < chs.length; c++) if (Math.abs(chs[c][i]) > thr) { last = i; break; }
    if (last < first) return { chs: chs, cut: 0 };
    var a0 = Math.max(0, first - Math.round(sr * 0.05)), a1 = Math.min(n, last + Math.round(sr * 0.4));
    var out = chs.map(function (x) { return x.slice(a0, a1); }), L = a1 - a0, fi = Math.min(L, Math.round(sr * 0.01)), fo = Math.min(L, Math.round(sr * 0.12));
    out.forEach(function (x) { for (var j = 0; j < fi; j++) x[j] *= j / fi; for (var q = 0; q < fo; q++) x[L - 1 - q] *= q / fo; });
    return { chs: out, cut: (n - L) / sr, start: a0 / sr };
  }

  /* ---------- one-click master ---------- */
  function master(chs, sr, o, progress) {
    o = o || {}; var rep = { steps: [] }, P = progress || function () {};
    var target = o.target == null ? -14 : +o.target, ceil = o.ceiling == null ? -1 : +o.ceiling;
    rep.inLufs = lufs(chs, sr); rep.inPeak = peaks(chs).truePeak;
    if (o.trim !== false) { var t = trim(chs, sr); chs = t.chs; rep.trimmed = t.cut; rep.steps.push('Trimmed ' + t.cut.toFixed(2) + ' s of silence at the start and the end'); }
    P(0.05, 'Reducing background noise');
    if (o.noise !== false) {
      var d = denoise(chs, sr, { reduce: 12 }, function (p) { P(0.05 + p * 0.45, 'Reducing background noise'); });
      rep.noise = d; rep.steps.push(d.skipped ? 'No steady background noise found, so the noise step was skipped' : 'Background noise turned down by up to ' + d.reduced + ' dB');
    }
    P(0.55, 'EQ');
    if (o.eq !== false) {
      var ks = [biquad('hp', 30, 0.707, 0, sr), biquad('peak', 250, 1, -1.5, sr), biquad('shelf', 10000, 0.707, 1.5, sr)];
      chs.forEach(function (x) { ks.forEach(function (k) { runBiquad(x, k); }); });
      rep.steps.push('EQ: rumble under 30 Hz removed, a little mud taken out at 250 Hz, a little air added above 10 kHz');
    }
    P(0.65, 'Compressing');
    if (o.comp !== false) {
      var pre = lufs(chs, sr), thr = isFinite(pre) ? pre + 2 : -24;
      rep.compression = compress(chs, sr, { threshold: thr, ratio: 2.5, knee: 6, attack: 0.015, release: 0.18 });
      rep.steps.push('Gentle compression (2.5 to 1), up to ' + rep.compression.toFixed(1) + ' dB of gain reduction');
    }
    P(0.75, 'Setting the loudness');
    var cur = lufs(chs, sr);
    if (!isFinite(cur)) { rep.outLufs = -Infinity; rep.steps.push('The audio is silent, so the loudness was not changed'); return { chs: chs, report: rep }; }
    var gain = target - cur, attempt, out;
    for (var it = 0; it < 3; it++) {
      out = chs.map(function (x) { return new Float32Array(x); });
      var g = LIN(gain); out.forEach(function (x) { for (var i = 0; i < x.length; i++) x[i] *= g; });
      rep.limiter = limit(out, sr, ceil);
      attempt = lufs(out, sr);
      P(0.8 + it * 0.06, 'Setting the loudness');
      if (Math.abs(attempt - target) < 0.3 || gain > 30) break;
      gain += target - attempt;
    }
    rep.outLufs = attempt; var pk = peaks(out); rep.outPeak = pk.truePeak; rep.gain = gain;
    rep.steps.push('Loudness set to ' + attempt.toFixed(1) + ' LUFS (target ' + target + '), peaks held under ' + ceil + ' dB');
    P(1, 'Done');
    return { chs: out, report: rep };
  }

  /* ---------- plain WAV ---------- */
  function wav(chs, sr, bits) {
    bits = bits === 24 ? 24 : bits === 32 ? 32 : 16;
    var nCh = chs.length, len = chs[0].length, bps = bits / 8, dataLen = len * nCh * bps, out = new Uint8Array(44 + dataLen + (dataLen & 1)), dv = new DataView(out.buffer);
    var str = function (o, s) { for (var i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
    str(0, 'RIFF'); dv.setUint32(4, out.length - 8, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, bits === 32 ? 3 : 1, true);
    dv.setUint16(22, nCh, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * nCh * bps, true); dv.setUint16(32, nCh * bps, true); dv.setUint16(34, bits, true);
    str(36, 'data'); dv.setUint32(40, dataLen, true);
    var o = 44;
    for (var i = 0; i < len; i++) for (var c = 0; c < nCh; c++) {
      var v = chs[c][i]; if (!(v === v)) v = 0;
      if (bits === 32) { dv.setFloat32(o, v, true); o += 4; continue; }
      v = v > 1 ? 1 : v < -1 ? -1 : v;
      if (bits === 16) { dv.setInt16(o, Math.round(v < 0 ? v * 32768 : v * 32767), true); o += 2; }
      else { var q = Math.round(v < 0 ? v * 8388608 : v * 8388607); out[o] = q & 255; out[o + 1] = (q >> 8) & 255; out[o + 2] = (q >> 16) & 255; o += 3; }
    }
    return out;
  }

  var API = {
    stretch: function (d, p) { return { chs: wsola(d.chs, d.opts.factor, d.sr, p) }; },
    pitch: function (d, p) { return { chs: pitch(d.chs, d.opts.semitones, d.sr, p) }; },
    master: function (d, p) { return master(d.chs, d.sr, d.opts, p); },
    measure: function (d) { var pk = peaks(d.chs); return { chs: [], report: { lufs: lufs(d.chs, d.sr), peak: pk.peak, truePeak: pk.truePeak } }; },
    denoise: function (d, p) { var r = denoise(d.chs, d.sr, Object.assign({ force: true }, d.opts), p); return { chs: d.chs, report: r }; },
    wav: function (d) { return { bytes: wav(d.chs, d.sr, d.opts.bits) }; }
  };
  root.AMDSP = API;

  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = function (e) {
      var d = e.data, id = d.id;
      try {
        var r = API[d.job](d, function (p, label) { root.postMessage({ id: id, progress: p, label: label }); });
        var tr = (r.chs || []).map(function (x) { return x.buffer; }); if (r.bytes) tr.push(r.bytes.buffer);
        root.postMessage({ id: id, ok: true, chs: r.chs, report: r.report, bytes: r.bytes }, tr);
      } catch (err) { root.postMessage({ id: id, ok: false, error: String(err && err.message || err) }); }
    };
  }
})(typeof self !== 'undefined' ? self : this);
