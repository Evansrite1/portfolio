/* Speed, speed ramps and reverse.

   A clip on the timeline shows part of a file, from c.in to c.out (seconds in the file).
   c.speed is the base speed. c.ramp, when set, is a curve of speed multipliers over the clip:
   a list of [u, k] points where u runs from 0 (the start of the part used) to 1 (its end).
   c.rev plays the part backwards.

   Everything here is worked out from a small table that is built once per clip setting and kept,
   so asking "which frame of the file belongs to this moment" is cheap enough to do every frame. */

export const RAMPS = [
  { id: 'none', name: 'None', pts: null },
  { id: 'montage', name: 'Montage', pts: [[0, 1], [0.28, 1], [0.4, 3.5], [0.6, 3.5], [0.72, 1], [1, 1]] },
  { id: 'hero', name: 'Hero moment', pts: [[0, 2.5], [0.35, 2.5], [0.45, 0.35], [0.6, 0.35], [0.7, 2.5], [1, 2.5]] },
  { id: 'bullet', name: 'Bullet time', pts: [[0, 1.5], [0.3, 1.5], [0.4, 0.25], [0.7, 0.25], [0.8, 1.5], [1, 1.5]] },
  { id: 'jumpcut', name: 'Speed burst', pts: [[0, 1], [0.45, 1], [0.5, 5], [0.55, 1], [1, 1]] },
  { id: 'flashin', name: 'Flash in', pts: [[0, 5], [0.25, 1], [1, 1]] },
  { id: 'flashout', name: 'Flash out', pts: [[0, 1], [0.75, 1], [1, 5]] },
  { id: 'slowend', name: 'Slow finish', pts: [[0, 1], [0.6, 1], [1, 0.3]] }
];

const N = 96;
const cache = new WeakMap();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function rampPoints(c) {
  if (!c.ramp || c.ramp === 'none') return null;
  if (Array.isArray(c.ramp)) return c.ramp.length > 1 ? c.ramp : null;
  const r = RAMPS.find((x) => x.id === c.ramp);
  return r ? r.pts : null;
}
function curveAt(pts, u) {
  if (!pts) return 1;
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i][0]) {
      const a = pts[i - 1], b = pts[i], k = (u - a[0]) / Math.max(1e-9, b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * k;
    }
  }
  return pts[pts.length - 1][1];
}
/* the table: cum[i] is the timeline time when the file has moved i/N of the way through */
function table(c) {
  const key = c.in + '|' + c.out + '|' + c.speed + '|' + JSON.stringify(c.ramp || null);
  let T = cache.get(c);
  if (T && T.key === key) return T;
  const pts = rampPoints(c), L = Math.max(1e-6, c.out - c.in), base = Math.max(0.01, c.speed || 1);
  const cum = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const u = (i - 0.5) / N, sp = base * Math.max(0.05, curveAt(pts, u));
    cum[i] = cum[i - 1] + (L / N) / sp;
  }
  T = { key, cum, L, pts, base, total: cum[N] };
  cache.set(c, T);
  return T;
}
/* how long the clip lasts on the timeline */
export function rampedDur(c) {
  if (!rampPoints(c)) return (c.out - c.in) / Math.max(0.01, c.speed || 1);
  return table(c).total;
}
/* how far through the file (forwards, 0..L) a moment on the timeline is; local can go past the ends (for transitions) */
function forward(c, local) {
  const pts = rampPoints(c), base = Math.max(0.01, c.speed || 1);
  if (!pts) return local * base;
  const T = table(c);
  if (local <= 0) return local * base * curveAt(pts, 0);
  if (local >= T.total) return T.L + (local - T.total) * base * curveAt(pts, 1);
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.cum[m] <= local) lo = m; else hi = m; }
  const k = (local - T.cum[lo]) / Math.max(1e-9, T.cum[hi] - T.cum[lo]);
  return (lo + k) / N * T.L;
}
/* the moment in the file for a moment in the clip (local = seconds since the clip started on the timeline) */
export function srcTime(c, local) {
  const f = forward(c, local);
  return c.rev ? c.out - f : c.in + f;
}
/* the speed at a moment (negative when playing backwards) */
export function speedAt(c, local) {
  const pts = rampPoints(c), base = Math.max(0.01, c.speed || 1);
  let s = base;
  if (pts) { const T = table(c); s = base * Math.max(0.05, curveAt(pts, clamp(forward(c, local) / T.L, 0, 1))); }
  return c.rev ? -s : s;
}
/* the reverse question: when does the file reach this moment (forward offset in seconds from c.in) */
export function localOfForward(c, f) {
  const pts = rampPoints(c), base = Math.max(0.01, c.speed || 1);
  if (!pts) return f / base;
  const T = table(c), u = clamp(f / T.L, 0, 1) * N, i = Math.min(N - 1, Math.floor(u));
  return T.cum[i] + (T.cum[i + 1] - T.cum[i]) * (u - i);
}
export function hasTimeChange(c) { return !!(c.rev || rampPoints(c)); }
