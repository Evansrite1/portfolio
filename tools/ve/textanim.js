/* Text that comes in and goes out: the in and out animations for text and title templates. */

export const TEXT_IN = [['none', 'None'], ['fade', 'Fade'], ['slideup', 'Rise'], ['slidedown', 'Drop'], ['slideleft', 'Slide in'], ['pop', 'Pop'], ['zoom', 'Zoom'], ['blur', 'Focus'], ['type', 'Typewriter'], ['wipe', 'Wipe'], ['spin', 'Spin']];
export const TEXT_OUT = TEXT_IN.filter((x) => x[0] !== 'type');

const outC = (p) => 1 - Math.pow(1 - p, 3);
const back = (p) => { const s = 1.70158; return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function one(k, p) {
  /* p goes 0 (hidden) to 1 (in place) */
  const e = outC(p), r = { op: 1, dx: 0, dy: 0, sc: 1, blur: 0, rot: 0, reveal: 1, chars: 1 };
  switch (k) {
    case 'fade': r.op = p; break;
    case 'slideup': r.op = Math.min(1, p * 2); r.dy = (1 - e) * 8; break;
    case 'slidedown': r.op = Math.min(1, p * 2); r.dy = -(1 - e) * 8; break;
    case 'slideleft': r.op = Math.min(1, p * 2); r.dx = (1 - e) * 14; break;
    case 'pop': r.op = Math.min(1, p * 3); r.sc = 0.4 + 0.6 * back(p); break;
    case 'zoom': r.op = p; r.sc = 1.8 - 0.8 * e; break;
    case 'blur': r.op = p; r.blur = (1 - e) * 14; break;
    case 'type': r.chars = p; break;
    case 'wipe': r.reveal = e; break;
    case 'spin': r.op = p; r.rot = (1 - e) * -90; r.sc = 0.5 + 0.5 * e; break;
    default: break;
  }
  return r;
}
/* the state of the text at `local` seconds into a clip that lasts `d` */
export function textAnimState(c, local, d) {
  const i = c.tin && c.tin.k && c.tin.k !== 'none' ? c.tin : null, o = c.tout && c.tout.k && c.tout.k !== 'none' ? c.tout : null;
  if (!i && !o) return null;
  let r = { op: 1, dx: 0, dy: 0, sc: 1, blur: 0, rot: 0, reveal: 1, chars: 1 };
  if (i) { const di = Math.min(i.d || 0.5, d / 2); if (local < di) r = one(i.k, clamp(local / di, 0, 1)); }
  if (o) { const dd = Math.min(o.d || 0.5, d / 2); if (local > d - dd) r = one(o.k, clamp((d - local) / dd, 0, 1)); }
  return r;
}

/* ready made titles: each adds one or more text layers (and a shape behind when it needs one) */
export const TEXT_TEMPLATES = [
  { id: 'bigtitle', name: 'Big title', layers: [{ str: 'YOUR TITLE', font: 'Impact, "Arial Black", sans-serif', size: 13, bold: true, color: '#ffffff', outline: true, y: 46, tin: { k: 'pop', d: 0.5 }, tout: { k: 'fade', d: 0.4 } }] },
  { id: 'lower', name: 'Name and role', layers: [
    { shape: true, shapeId: 'rect', w: 44, h: 12, x: 28, y: 82, color: '#111111', op: 80, tin: { k: 'wipe', d: 0.4 }, tout: { k: 'wipe', d: 0.3 } },
    { str: 'Your Name', font: 'Arial, Helvetica, sans-serif', size: 5, bold: true, color: '#ffffff', x: 28, y: 80, tin: { k: 'slideleft', d: 0.5 }, tout: { k: 'fade', d: 0.3 } },
    { str: 'What you do', font: 'Arial, Helvetica, sans-serif', size: 3.4, bold: false, color: '#ffd23f', x: 28, y: 85.5, tin: { k: 'slideleft', d: 0.6 }, tout: { k: 'fade', d: 0.3 } }] },
  { id: 'quote', name: 'Quote', layers: [{ str: '"Say something worth hearing"', font: 'Georgia, "Times New Roman", serif', size: 7, bold: false, color: '#ffffff', y: 50, tin: { k: 'type', d: 1.4 }, tout: { k: 'fade', d: 0.5 } }] },
  { id: 'chapter', name: 'Chapter', layers: [
    { str: 'PART ONE', font: 'Arial, Helvetica, sans-serif', size: 3.5, bold: true, color: '#ffd23f', y: 42, sp: 0.3, tin: { k: 'fade', d: 0.6 }, tout: { k: 'fade', d: 0.4 } },
    { str: 'The beginning', font: 'Georgia, "Times New Roman", serif', size: 9, bold: true, color: '#ffffff', y: 52, tin: { k: 'blur', d: 0.8 }, tout: { k: 'fade', d: 0.4 } }] },
  { id: 'sale', name: 'Offer', layers: [
    { shape: true, shapeId: 'ellipse', w: 34, h: 34, x: 50, y: 48, color: '#ff5b52', op: 100, tin: { k: 'pop', d: 0.5 }, tout: { k: 'zoom', d: 0.3 } },
    { str: '50% OFF', font: '"Arial Black", Impact, sans-serif', size: 9, bold: true, color: '#ffffff', y: 48, tin: { k: 'zoom', d: 0.5 }, tout: { k: 'zoom', d: 0.3 } }] },
  { id: 'endcard', name: 'End card', layers: [
    { str: 'Thanks for watching', font: 'Arial, Helvetica, sans-serif', size: 8, bold: true, color: '#ffffff', y: 44, tin: { k: 'slideup', d: 0.5 }, tout: { k: 'fade', d: 0.4 } },
    { str: 'Follow for more', font: 'Arial, Helvetica, sans-serif', size: 4.5, bold: false, color: '#cfcfd6', y: 56, tin: { k: 'slideup', d: 0.7 }, tout: { k: 'fade', d: 0.4 } }] },
  { id: 'news', name: 'Breaking line', layers: [
    { shape: true, shapeId: 'rect', w: 100, h: 10, x: 50, y: 88, color: '#d90f1d', op: 100, tin: { k: 'wipe', d: 0.5 }, tout: { k: 'wipe', d: 0.3 } },
    { str: 'BREAKING: your headline here', font: 'Arial, Helvetica, sans-serif', size: 4.2, bold: true, color: '#ffffff', y: 88, tin: { k: 'slideleft', d: 0.6 }, tout: { k: 'fade', d: 0.3 } }] }
];
