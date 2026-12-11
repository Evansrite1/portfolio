/* Keyframes: a value that changes over the length of a clip.

   c.kf = { x: [[t, v, ease], ...], y, scale, rotate, opacity, volume }
   t is seconds since the clip started on the timeline. The ease on a key shapes the move from that
   key to the next one. When a property has no keys, the clip's own setting is used. */

export const KF_PROPS = {
  x: { name: 'Left and right', min: -100, max: 100, step: 0.5, def: 0, unit: '%', field: 'tx' },
  y: { name: 'Up and down', min: -100, max: 100, step: 0.5, def: 0, unit: '%', field: 'ty' },
  scale: { name: 'Size', min: 5, max: 400, step: 1, def: 100, unit: '%', field: 'tsc' },
  rotate: { name: 'Turn', min: -180, max: 180, step: 1, def: 0, unit: ' deg', field: 'tang' },
  opacity: { name: 'Opacity', min: 0, max: 100, step: 1, def: 100, unit: '%', field: 'op' },
  volume: { name: 'Volume', min: 0, max: 200, step: 1, def: 100, unit: '%', field: 'vol' }
};
export const KF_EASES = [['linear', 'Even'], ['inout', 'Smooth'], ['in', 'Speed up'], ['out', 'Slow down'], ['back', 'Overshoot'], ['hold', 'Jump']];

const EASE = {
  linear: (p) => p,
  inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  in: (p) => p * p * p,
  out: (p) => 1 - Math.pow(1 - p, 3),
  back: (p) => { const s = 1.70158; return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); },
  hold: () => 0
};

export function baseValue(c, p) {
  const d = KF_PROPS[p], v = c[d.field];
  return v == null ? d.def : +v;
}
export function hasKeys(c, p) { return !!(c.kf && c.kf[p] && c.kf[p].length); }
export function anyKeys(c) { return !!(c.kf && Object.keys(c.kf).some((p) => c.kf[p] && c.kf[p].length)); }

export function valueAt(c, p, local) {
  if (!hasKeys(c, p)) return baseValue(c, p);
  const k = c.kf[p];
  if (local <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (local < k[i][0]) {
      const a = k[i - 1], b = k[i], q = (local - a[0]) / Math.max(1e-6, b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * (EASE[a[2]] || EASE.linear)(q);
    }
  }
  return k[k.length - 1][1];
}
export function keyIndexAt(c, p, local, eps) {
  if (!hasKeys(c, p)) return -1;
  eps = eps == null ? 0.04 : eps;
  return c.kf[p].findIndex((k) => Math.abs(k[0] - local) <= eps);
}
/* adds a key, or changes the one already at this moment */
export function setKey(c, p, local, v, ease) {
  if (!c.kf) c.kf = {};
  if (!c.kf[p]) c.kf[p] = [];
  const i = keyIndexAt(c, p, local);
  if (i >= 0) { c.kf[p][i][1] = v; if (ease) c.kf[p][i][2] = ease; return; }
  c.kf[p].push([Math.max(0, local), v, ease || 'inout']);
  c.kf[p].sort((a, b) => a[0] - b[0]);
}
export function removeKey(c, p, local) {
  const i = keyIndexAt(c, p, local);
  if (i < 0) return false;
  c.kf[p].splice(i, 1);
  if (!c.kf[p].length) delete c.kf[p];
  return true;
}
export function setKeyEase(c, p, local, ease) {
  const i = keyIndexAt(c, p, local);
  if (i >= 0) c.kf[p][i][2] = ease;
}
/* every moment that has a key on it, for the diamonds on the timeline */
export function keyTimes(c) {
  if (!c.kf) return [];
  const s = new Set();
  for (const p in c.kf) for (const k of c.kf[p] || []) s.add(Math.round(k[0] * 100) / 100);
  return [...s].sort((a, b) => a - b);
}
/* the next or previous key from here (dir 1 or -1), or null */
export function nearKey(c, local, dir) {
  const ts = keyTimes(c);
  if (dir > 0) return ts.find((x) => x > local + 0.02) ?? null;
  for (let i = ts.length - 1; i >= 0; i--) if (ts[i] < local - 0.02) return ts[i];
  return null;
}
/* keep the keys of the part that is kept when a clip is cut in two */
export function splitKeys(c, n, at) {
  if (!c.kf) return;
  const a = {}, b = {};
  for (const p in c.kf) {
    const k = c.kf[p]; if (!k || !k.length) continue;
    const mid = valueAt(c, p, at);
    a[p] = k.filter((x) => x[0] < at).concat([[at, mid, 'linear']]);
    b[p] = [[0, mid, 'linear']].concat(k.filter((x) => x[0] > at).map((x) => [x[0] - at, x[1], x[2]]));
  }
  c.kf = a; n.kf = b;
}
/* the transform the layer compositor wants for a visual clip at a moment */
export function transformAt(c, local, pivot) {
  const x = valueAt(c, 'x', local), y = valueAt(c, 'y', local), s = valueAt(c, 'scale', local) / 100, r = valueAt(c, 'rotate', local);
  if (!x && !y && s === 1 && !r) return null;
  return { x, y, scale: s, rotate: r, pivot };
}
