/* Sound tools that run on this device: beat finding, noise reduction, voice clean up and ducking.
   Plain JavaScript on sample arrays, so the same code runs in a worker, on the page and in the export. */

/* ------------------------------------------------------------------ a small FFT (radix 2, in place) */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
const hann = (n) => { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)); return w; };

/* ------------------------------------------------------------------ beats */
/* Returns { bpm, beats: [seconds], strong: [true when the beat is louder than most] }. */
export function detectBeats(x, sr) {
  const N = 1024, hop = 512, win = hann(N), frames = Math.floor((x.length - N) / hop);
  if (frames < 32) return { bpm: 0, beats: [], strong: [] };
  const re = new Float32Array(N), im = new Float32Array(N), prev = new Float32Array(N / 2), env = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const o = f * hop;
    for (let i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let flux = 0;
    for (let k = 1; k < N / 2; k++) {
      const m = Math.log1p(10 * Math.hypot(re[k], im[k])), d = m - prev[k];
      if (d > 0) flux += k < 40 ? d * 1.5 : d;   /* low end (kick drums) counts a little more */
      prev[k] = m;
    }
    env[f] = flux;
  }
  /* remove the slow trend so only the hits stand out */
  const fps = sr / hop, w = Math.round(fps * 0.5), on = new Float32Array(frames);
  let sum = 0;
  for (let i = 0; i < frames; i++) {
    sum += env[i]; if (i >= w) sum -= env[i - w];
    on[i] = Math.max(0, env[i] - sum / Math.min(i + 1, w));
  }
  /* tempo: the lag with the strongest self similarity, weighted towards 120 per minute */
  const minL = Math.round(fps * 60 / 190), maxL = Math.round(fps * 60 / 60);
  let bestL = 0, bestS = -1;
  for (let L = minL; L <= maxL; L++) {
    let s = 0; for (let i = L; i < frames; i++) s += on[i] * on[i - L];
    const bpm = 60 * fps / L, wgt = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2));
    s *= wgt;
    if (s > bestS) { bestS = s; bestL = L; }
  }
  if (!bestL) return { bpm: 0, beats: [], strong: [] };
  /* phase: where a comb at that spacing lines up with the most onset strength */
  let bestP = 0, bestPS = -1;
  for (let p = 0; p < bestL; p++) { let s = 0; for (let i = p; i < frames; i += bestL) s += on[i]; if (s > bestPS) { bestPS = s; bestP = p; } }
  /* walk the grid, letting each beat move a little to the nearest real hit */
  const beats = [], amps = [], tol = Math.max(1, Math.round(bestL * 0.12));
  let pos = bestP;
  while (pos < frames) {
    let bi = pos, bv = -1;
    for (let j = Math.max(0, pos - tol); j <= Math.min(frames - 1, pos + tol); j++) if (on[j] > bv) { bv = on[j]; bi = j; }
    beats.push((bi * hop + N / 2) / sr); amps.push(bv);
    pos = bi + bestL;
  }
  const sorted = amps.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0;
  /* the tempo from the beats actually found is finer than the frame grid */
  const g = beats.length > 2 ? (beats[beats.length - 1] - beats[0]) / (beats.length - 1) : bestL / fps;
  return { bpm: Math.round(600 / g) / 10, beats, strong: amps.map((a) => a > med * 1.3) };
}

/* ------------------------------------------------------------------ noise reduction */
/* Spectral subtraction. The quietest tenth of the sound is taken as the noise, and that much is
   taken away from every moment, gently, so voices stay natural. amount: 0 to 1. */
export function denoise(x, amount) {
  amount = Math.max(0, Math.min(1, amount));
  if (!amount || x.length < 4096) return x;
  const N = 1024, hop = 256, win = hann(N), frames = Math.floor((x.length - N) / hop) + 1, B = N / 2 + 1;
  const mags = new Float32Array(frames * B), re = new Float32Array(N), im = new Float32Array(N), energy = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const o = f * hop; let e = 0;
    for (let i = 0; i < N; i++) { const v = (x[o + i] || 0) * win[i]; re[i] = v; im[i] = 0; e += v * v; }
    energy[f] = e;
    fft(re, im);
    for (let k = 0; k < B; k++) mags[f * B + k] = Math.hypot(re[k], im[k]);
  }
  const order = Array.from(energy.keys()).sort((a, b) => energy[a] - energy[b]), quiet = order.slice(0, Math.max(4, Math.floor(frames * 0.1)));
  const noise = new Float32Array(B);
  for (const f of quiet) for (let k = 0; k < B; k++) noise[k] += mags[f * B + k] / quiet.length;
  const over = 1 + amount * 1.6, floor = 0.08 + (1 - amount) * 0.25;
  const out = new Float32Array(x.length), norm = new Float32Array(x.length);
  let prevG = new Float32Array(B).fill(1);
  for (let f = 0; f < frames; f++) {
    const o = f * hop;
    for (let i = 0; i < N; i++) { re[i] = (x[o + i] || 0) * win[i]; im[i] = 0; }
    fft(re, im);
    const g = new Float32Array(B);
    for (let k = 0; k < B; k++) {
      const m = mags[f * B + k], clean = Math.max(m - over * noise[k], floor * m);
      g[k] = 0.6 * (m > 1e-9 ? clean / m : 0) + 0.4 * prevG[k];   /* smoothing over time stops the warbly sound */
    }
    prevG = g;
    for (let k = 0; k < N; k++) { const kk = k < B ? k : N - k; re[k] *= g[kk]; im[k] *= g[kk]; }
    for (let k = 0; k < N; k++) im[k] = -im[k];
    fft(re, im);
    for (let i = 0; i < N; i++) { const idx = o + i; if (idx >= out.length) break; out[idx] += (re[i] / N) * win[i]; norm[idx] += win[i] * win[i]; }
  }
  for (let i = 0; i < out.length; i++) out[i] = norm[i] > 1e-3 ? out[i] / norm[i] : x[i] * (1 - amount);
  return out;
}

/* ------------------------------------------------------------------ voice clean up */
/* A chain of filters for spoken voice: rumble out, mud down, presence up, then gentle levelling.
   Works in an AudioContext and in an OfflineAudioContext. Returns { input, output }. */
export function voiceChain(ac, strength) {
  const s = strength == null ? 1 : strength;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85; hp.Q.value = 0.7;
  const mud = ac.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 250; mud.Q.value = 1; mud.gain.value = -3 * s;
  const pres = ac.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3200; pres.Q.value = 0.9; pres.gain.value = 4 * s;
  const air = ac.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 9000; air.gain.value = 2 * s;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -26; comp.knee.value = 10; comp.ratio.value = 3.2; comp.attack.value = 0.004; comp.release.value = 0.2;
  const make = ac.createGain(); make.gain.value = 1 + 0.35 * s;
  hp.connect(mud); mud.connect(pres); pres.connect(air); air.connect(comp); comp.connect(make);
  return { input: hp, output: make };
}

/* ------------------------------------------------------------------ ducking */
/* speech: Float32Array of 0..1 speech activity at `hz` per second along the timeline.
   Returns gains (same rate) that dip to `level` while someone talks, with a soft attack and release. */
export function duckGains(speech, hz, level, attack, release) {
  level = level == null ? 0.25 : level;
  const a = Math.exp(-1 / (hz * (attack || 0.08))), r = Math.exp(-1 / (hz * (release || 0.45)));
  const out = new Float32Array(speech.length);
  /* hold the dip a little after each word so it does not pump between words */
  const hold = Math.round(hz * 0.35); let held = 0, g = 1;
  for (let i = 0; i < speech.length; i++) {
    if (speech[i] > 0.5) held = hold; else if (held > 0) held--;
    const want = held > 0 ? level : 1, k = want < g ? a : r;
    g = want + (g - want) * k;
    out[i] = g;
  }
  return out;
}
/* simple voice activity from loudness at 50 per second: louder than the quiet floor counts as talking */
export function activity(rms, thrMul) {
  const sorted = Array.from(rms).sort((a, b) => a - b), floor = sorted[Math.floor(sorted.length * 0.1)] || 0, max = sorted[sorted.length - 1] || 0;
  let thr = Math.max(floor * (thrMul || 3), 0.006); if (thr > max * 0.25) thr = max * 0.25;
  const out = new Uint8Array(rms.length);
  for (let i = 0; i < rms.length; i++) out[i] = rms[i] > thr ? 1 : 0;
  return { act: out, thr };
}
