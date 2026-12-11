/* Auto edit: turns a pile of clips (and an optional song) into a finished first cut, on this device.

   The editor measures every clip first (movement, new shots, sharpness, light, colour, loudness and
   speech, see analyze.js) and finds the beats of the song. This file only decides: which moments to
   keep, how long each one stays, where the cuts land (on the beat when there is music), which
   transitions go where, and the title. The result is a normal timeline, so every choice can be
   changed afterwards. Nothing here touches the network. */
import { RAMPS, rampedDur } from './timemap.js';

export const STYLES = [
  { id: 'highlights', name: 'Highlights', note: 'The best moments, cut to the beat.' },
  { id: 'vlog', name: 'Vlog', note: 'Keeps the talking, removes the pauses, music sits under the voice.' },
  { id: 'promo', name: 'Promo', note: 'Fast and punchy, quick cuts, bold title and an end card.' },
  { id: 'cinematic', name: 'Cinematic', note: 'Slower shots, soft crossfades and a film look.' }
];

const STYLE = {
  highlights: { beats: [2, 2, 4, 2, 1, 1, 2, 4], secs: [2.2, 1.6, 2.8, 1.8, 2.4], w: { m: 0.35, s: 0.2, c: 0.12, l: 0.2, f: 0.13, sp: 0 }, look: 'vivid', lookAmt: 55, clipVol: 25, tr: ['none', 'none', 'cross', 'none', 'zoomx', 'none', 'none', 'white'], trd: 0.4, auto: 30, title: { font: 'Impact, "Arial Black", sans-serif', size: 11, outline: true, tin: 'pop', tout: 'fade' } },
  promo: { beats: [1, 1, 2, 1, 1, 2, 1, 1], secs: [1.2, 0.9, 1.5, 1.0], w: { m: 0.45, s: 0.2, c: 0.2, l: 0.15, f: 0.0, sp: 0 }, look: 'tealorange', lookAmt: 70, clipVol: 10, tr: ['white', 'slidel', 'none', 'zoomx', 'wipel', 'push', 'none', 'spin'], trd: 0.35, auto: 20, title: { font: '"Arial Black", Impact, sans-serif', size: 12, outline: false, bg: true, tin: 'zoom', tout: 'slideup', upper: true } },
  cinematic: { beats: [4, 4, 8, 4], secs: [4, 3.2, 5], w: { m: 0.15, s: 0.3, c: 0.2, l: 0.1, f: 0.25, sp: 0 }, look: 'film', lookAmt: 70, clipVol: 15, tr: ['cross', 'black', 'cross', 'blurx'], trd: 0.9, auto: 40, title: { font: 'Georgia, "Times New Roman", serif', size: 8, outline: false, tin: 'blur', tout: 'fade', spaced: true } },
  vlog: { w: { m: 0.1, s: 0.15, c: 0.05, l: 0.1, f: 0.2, sp: 0.4 }, look: 'golden', lookAmt: 35, clipVol: 100, tr: ['cross'], trd: 0.5, auto: 0, title: { font: 'Arial, Helvetica, sans-serif', size: 7, outline: false, bg: true, tin: 'slideup', tout: 'fade' } }
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function norm(arr) {
  if (!arr || !arr.length) return null;
  const s = Array.from(arr).sort((a, b) => a - b), hi = s[Math.floor(s.length * 0.95)] || s[s.length - 1] || 1;
  const out = new Float32Array(arr.length); for (let i = 0; i < arr.length; i++) out[i] = clamp(arr[i] / (hi || 1), 0, 1);
  return out;
}
/* loudness (50 per second) sampled onto the analysis grid */
function onGrid(rms, hz, step, n) {
  const out = new Float32Array(n); if (!rms) return out;
  for (let i = 0; i < n; i++) { const a = Math.floor(i * step * hz), b = Math.max(a + 1, Math.floor((i + 1) * step * hz)); let m = 0; for (let k = a; k < b && k < rms.length; k++) m = Math.max(m, rms[k]); out[i] = m; }
  return out;
}

/* one score per analysis step for each clip */
export function scoreClip(src, style) {
  const W = STYLE[style].w;
  if (src.type === 'image') return { step: 1, n: 5, score: new Float32Array(5).fill(0.35), scene: [], speech: null };
  const A = src.ana, step = A ? A.step : 0.5, n = A ? A.n : Math.max(1, Math.floor(src.dur / 0.5));
  const mo = A ? norm(A.motion) : null, sh = A ? norm(A.sharp) : null, co = A ? norm(A.color) : null, fa = A && A.faces ? norm(A.faces) : null;
  const loudRaw = src.stats ? onGrid(src.stats.rms, src.stats.hz, step, n) : null, loud = loudRaw ? norm(loudRaw) : null;
  let speech = null;
  if (src.stats) {
    const s = Array.from(src.stats.rms).sort((a, b) => a - b), floor = s[Math.floor(s.length * 0.1)] || 0;
    let thr = Math.max(floor * 3, 0.006); if (thr > src.stats.max * 0.25) thr = src.stats.max * 0.25;
    speech = new Float32Array(n); for (let i = 0; i < n; i++) speech[i] = loudRaw[i] > thr ? 1 : 0;
  }
  const score = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let v = (mo ? mo[i] : 0.4) * W.m + (sh ? sh[i] : 0.5) * W.s + (co ? co[i] : 0.4) * W.c + (loud ? loud[i] : 0.3) * W.l + (fa ? fa[i] : 0) * W.f + (speech ? speech[i] : 0) * W.sp;
    if (A) { const b = A.bright[i]; if (b < 0.1 || b > 0.94) v -= 0.35; else if (b < 0.18) v -= 0.12; }
    /* the first and last half second of a recording are often the camera being picked up or put down */
    const t = i * step; if (t < 0.4 || t > src.dur - 0.5) v -= 0.15;
    score[i] = v;
  }
  /* new shots: places where the picture changes all at once */
  const scene = [];
  if (A) {
    let mean = 0; for (const x of A.scene) mean += x; mean /= A.scene.length || 1;
    let sd = 0; for (const x of A.scene) sd += (x - mean) * (x - mean); sd = Math.sqrt(sd / (A.scene.length || 1));
    const thr = Math.max(0.3, mean + 3 * sd);
    for (let i = 1; i < A.scene.length; i++) if (A.scene[i] > thr && (!scene.length || (i * step - scene[scene.length - 1]) > 0.8)) scene.push(i * step);
  }
  return { step, n, score, scene, speech };
}

function bestWindow(src, sc, len, used) {
  const { step, score } = sc, maxStart = src.dur - len;
  if (maxStart < 0) return null;
  let best = null;
  const span = Math.max(1, Math.round(len / step));
  for (let a = 0; a <= maxStart + 1e-6; a += step) {
    const s0 = a, s1 = a + len;
    if (used.some((u) => s0 < u[1] + 0.3 && s1 > u[0] - 0.3)) continue;
    /* do not run across a new shot: a window should be one shot */
    if (sc.scene.some((x) => x > s0 + 0.15 && x < s1 - 0.15)) continue;
    const i0 = Math.floor(a / step); let m = 0;
    for (let k = i0; k < i0 + span && k < score.length; k++) m += score[k];
    m /= span;
    if (!best || m > best.v) best = { a: s0, b: s1, v: m };
  }
  return best;
}

/* the planner. srcs: [{ mid, type, dur, ana, stats, name }], music: { mid, dur, beats } or null
   opts: { style, target (seconds, 0 for automatic), title, endText } */
export function planEdit(srcs, music, opts) {
  const style = STYLE[opts.style] ? opts.style : 'highlights', S = STYLE[style];
  const scored = srcs.map((s) => ({ s, sc: scoreClip(s, style), used: [] }));
  const totalMaterial = srcs.reduce((a, s) => a + (s.type === 'image' ? 3 : s.dur), 0);
  const plan = { main: [], audio: [], text: [], look: S.look, lookAmt: S.lookAmt, style, notes: [] };
  if (!srcs.length) return plan;

  if (style === 'vlog') {
    /* keep where people talk, in the order it was filmed */
    let segs = [];
    scored.forEach((x, ci) => {
      const { s, sc } = x;
      if (s.type === 'image') { segs.push({ ci, a: 0, b: 3, v: 0.3, img: true }); return; }
      if (!sc.speech) { segs.push({ ci, a: Math.min(0.4, s.dur / 4), b: Math.max(0.5, s.dur - 0.4), v: 0.3 }); return; }
      const hz = 1 / sc.step, bridge = Math.round(0.4 * hz);
      let cur = null, gap = 0;
      for (let i = 0; i < sc.n; i++) {
        if (sc.speech[i]) { if (!cur) cur = { a: i, b: i }; cur.b = i; gap = 0; }
        else if (cur && ++gap > bridge) { segs.push(mk(ci, cur, sc, s)); cur = null; gap = 0; }
      }
      if (cur) segs.push(mk(ci, cur, sc, s));
    });
    function mk(ci, cur, sc, s) {
      const a = Math.max(0, cur.a * sc.step - 0.12), b = Math.min(s.dur, (cur.b + 1) * sc.step + 0.15);
      let v = 0; for (let k = cur.a; k <= cur.b; k++) v += sc.score[k]; v /= (cur.b - cur.a + 1);
      return { ci, a, b, v };
    }
    segs = segs.filter((g) => g.b - g.a >= 0.6);
    if (!segs.length) plan.notes.push('No talking was found, so the clips were kept whole with the quiet ends trimmed.');
    const target = opts.target || 0;
    if (target > 0) {
      let tot = segs.reduce((a, g) => a + g.b - g.a, 0);
      const byScore = segs.slice().sort((x, y) => x.v - y.v);
      while (tot > target && byScore.length > 1) { const g = byScore.shift(); segs.splice(segs.indexOf(g), 1); tot -= g.b - g.a; }
    }
    let jump = 0;
    segs.forEach((g, i) => {
      const prev = segs[i - 1], same = prev && prev.ci === g.ci;
      const c = { src: scored[g.ci].s, in: g.a, out: g.b, vol: S.clipVol };
      if (i > 0) { if (same) { c.tsc = (jump++ % 2) ? 100 : 112; } else { c.tr = 'cross'; c.trd = S.trd; } }
      if (g.img) { c.in = 0; c.out = 3; c.kf = { scale: [[0, 100, 'linear'], [3, 110, 'linear']] }; }
      plan.main.push(c);
    });
  } else {
    /* the rhythm: lengths of the shots, from the beats of the song or from a steady count */
    const beats = music && music.beats && music.beats.beats && music.beats.beats.length > 8 ? music.beats.beats : null;
    let target = opts.target || Math.min(S.auto, totalMaterial * 0.6);
    if (music) target = Math.min(target || music.dur, music.dur - (beats ? beats[0] : 0));
    target = Math.max(3, target);
    const slots = [];
    if (beats) {
      const b0 = beats[0], minLen = 0.45;
      let k = 0, j = 0;
      while (k < beats.length - 1) {
        let step = S.beats[j++ % S.beats.length];
        while (k + step < beats.length && beats[k + step] - beats[k] < minLen) step++;
        const end = Math.min(beats.length - 1, k + step);
        slots.push({ a: beats[k] - b0, b: beats[end] - b0 });
        k = end;
        if (beats[k] - b0 >= target - 0.2) break;
      }
      plan.musicStart = b0;
      plan.bpm = music.beats.bpm;
    } else {
      let x = 0, j = 0;
      while (x < target - 0.3) { const L = S.secs[j++ % S.secs.length]; slots.push({ a: x, b: Math.min(target, x + L) }); x += L; }
    }
    /* pick a moment for each slot */
    const picks = [];
    let lastCi = -1;
    for (const sl of slots) {
      const len = sl.b - sl.a;
      let best = null;
      scored.forEach((x, ci) => {
        if (x.s.type === 'image') {
          if (x.used.length) return;
          const v = 0.3 - (ci === lastCi ? 0.15 : 0);
          if (!best || v > best.v) best = { ci, a: 0, b: len, v, img: true };
          return;
        }
        const w = bestWindow(x.s, x.sc, len, x.used);
        if (!w) return;
        const v = w.v - (ci === lastCi ? 0.08 : 0) - x.used.length * 0.02;
        if (!best || v > best.v) best = Object.assign({ ci }, w, { v });
      });
      if (!best) break;
      scored[best.ci].used.push([best.a, best.b]);
      picks.push(Object.assign(best, { len }));
      lastCi = best.ci;
    }
    if (picks.length < slots.length) plan.notes.push('There was not enough footage for the full length, so the video is shorter.');
    /* tell it in the order it happened, but open a promo with its strongest moment */
    const ord = picks.slice().sort((x, y) => x.ci - y.ci || x.a - y.a);
    if (style === 'promo' && ord.length > 2) { const top = ord.reduce((m, x) => (x.v > m.v ? x : m), ord[0]); ord.splice(ord.indexOf(top), 1); ord.unshift(top); }
    const montage = RAMPS.find((r) => r.id === 'hero');
    ord.forEach((p, i) => {
      const slot = slots[i], len = slot.b - slot.a, src = scored[p.ci].s;
      const mid = (p.a + p.b) / 2;
      let a = clamp(mid - len / 2, 0, Math.max(0, src.dur - len)), c;
      if (p.img) c = { src, in: 0, out: len, vol: 0, kf: { scale: [[0, 100, 'linear'], [len, 112, 'linear']] } };
      else c = { src, in: a, out: Math.min(src.dur, a + len), vol: music ? S.clipVol : 100 };
      /* now and then a speed ramp on a long, busy shot */
      if (!p.img && style === 'highlights' && len >= 2.4 && i % 5 === 3) {
        const f = rampedDur({ in: 0, out: 1, speed: 1, ramp: montage.id });
        const need = len / f;
        if (need <= src.dur) { const a2 = clamp(mid - need / 2, 0, src.dur - need); c.in = a2; c.out = a2 + need; c.ramp = montage.id; }
      }
      if (i > 0) { const tr = S.tr[i % S.tr.length]; if (tr !== 'none') { c.tr = tr; c.trd = Math.min(S.trd, len * 0.6); } }
      plan.main.push(c);
    });
  }
  const total = plan.main.reduce((a, c) => a + (c.ramp ? rampedDur(c) : (c.out - c.in)), 0);
  plan.total = total;
  /* the last shot fades out */
  const last = plan.main[plan.main.length - 1];
  if (last) { const d = last.ramp ? rampedDur(last) : last.out - last.in, f = Math.min(0.8, d / 2); last.kf = Object.assign({}, last.kf, { opacity: [[Math.max(0, d - f), 100, 'linear'], [d, 0, 'linear']] }); last.fo = f; }
  /* music */
  if (music) {
    const start = plan.musicStart || 0, len = Math.min(total, music.dur - start);
    plan.audio.push({ src: music.src, in: start, out: start + len, s: 0, vol: style === 'vlog' ? 45 : 100, fi: 0.2, fo: Math.min(2, len / 3), duck: style === 'vlog' });
  }
  /* title and end card */
  const T = S.title, title = (opts.title || '').trim();
  if (title) plan.text.push({ s: 0, d: Math.min(3, Math.max(1.5, total * 0.25)), str: T.upper ? title.toUpperCase() : title, font: T.font, size: T.size, bold: true, color: '#ffffff', outline: !!T.outline, bg: !!T.bg, x: 50, y: style === 'vlog' ? 80 : 45, tin: { k: T.tin, d: 0.5 }, tout: { k: T.tout, d: 0.4 }, sp: T.spaced ? 0.2 : 0 });
  if (style === 'promo' && total > 6) plan.text.push({ s: Math.max(0, total - 2.2), d: 2.2, str: (opts.endText || 'Follow for more').trim(), font: T.font, size: 9, bold: true, color: '#ffffff', outline: false, bg: true, x: 50, y: 50, tin: { k: 'pop', d: 0.4 }, tout: { k: 'none', d: 0.3 } });
  return plan;
}
