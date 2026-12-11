/* Video editor. Everything runs in the browser; files are never uploaded.
   Preview and export share one renderer (renderFrame), so what you see is what you export. */
import { compose } from './ve/layers.js';
import { layoutText } from './ve/text.js';
import { EASINGS } from './ve/ease.js';
import { drawTextFx } from './ve/textfx.js';
import { SHAPES, makeFill, svgImage, drawSvg, shapeSize } from './ve/fx.js';
import { tornPath, layPaperTexture, drawFold, magazineLetters, paperPreset } from './ve/paper.js';
import { drawShatter, drawTuring, drawStreet, drawFlight } from './ve/physics.js';
import { loadBrand, saveBrand, addColor, addEase, saveFontFile, getFontFile, useFont } from './ve/brand.js';
import { allTemplates, saveTemplate, TEMPLATE_FILTERS } from './ve/templates.js';
import { animPanel, fxPanel, shapePanel, paperPanel, brandPanel, templatesPanel } from './ve/panels.js';
import { EXPORT_FORMATS, FPS_CHOICES, RES_CHOICES, sizeLabel, deviceCheck, buildGif, buildZip, frameName, formatNote, canMake } from './ve/export.js';
import { findSubject, paintMask, softenMask, applyMask, keyOut, pickColour } from './ve/cutout.js';
import { makeAction, presetActions, serializeActions, deserializeActions, ACTION_PRESETS } from './ve/anim.js';
import { applyTransform, BLEND_MODES } from './ve/layers.js';
import { STYLES as AUTO_STYLES, planEdit } from './ve/autoedit.js';
import { RAMPS, rampedDur, srcTime, speedAt, localOfForward, hasTimeChange } from './ve/timemap.js';
import { KF_PROPS, KF_EASES, valueAt, hasKeys, setKey, removeKey, keyIndexAt, setKeyEase, keyTimes, nearKey, splitKeys, transformAt } from './ve/keyframes.js';
import { TRANSITIONS, trId, isTwoSided, drawTransition, TR_DEFAULT } from './ve/transitions.js';
import { LOOKS, VFX, needsGrade, gradeImage, cssGrade, parseCube, registerLut, glAvailable } from './ve/grade.js';
import { voiceChain, denoise, duckGains, activity } from './ve/audiofx.js';
import { textAnimState, TEXT_IN, TEXT_OUT, TEXT_TEMPLATES } from './ve/textanim.js';
const MB = '/tools/vendor/mediabunny/mediabunny.min.mjs';
const APP_DIR = '/tools/video-editor/app/';
const DESKTOP_LATEST = '1.1.0';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ state */
const ADJ0 = { bri: 100, con: 100, sat: 100, temp: 0, vig: 0, zoom: 100 };
const today = new Date().toISOString().slice(0, 10);
const st = {
  name: 'My video', ratio: '16/9', fit: 'blur', clips: [], sel: null, cap: { style: 'mix', size: 6, y: 76, accent: '', anim: 'pop', emph: true, chunk: '3' },
  meta: { title: '', desc: '', author: '', copy: '', tags: '', date: today, place: '', strip: true, cover: 0 }
};
st.markers = []; st.inp = null; st.outp = null; st.tracks = {};
const media = new Map();
let uid = 1, DUR = 0, t = 0, pps = 30, playing = false, last = 0, tool = null, exporting = false;
let snapOn = true, shuttle = 1;
/* LUT files the user loaded: kept outside the undo history because they can be large */
const lutStore = {};
const undoStack = [], redoStack = [];
/* The brand kit, the background removal and the copied animation live outside the project,
   because they are about how the video looks rather than what is in it. */
let brand = loadBrand();
let cutoutState = null;
let animClipboard = null;

const RATIOS = { '16/9': [16, 9], '9/16': [9, 16], '1/1': [1, 1], '4/5': [4, 5] };
function dims(ratio, shortSide) {
  const [a, b] = RATIOS[ratio];
  const w = a >= b ? Math.round(shortSide * a / b) : shortSide;
  const h = a >= b ? shortSide : Math.round(shortSide * b / a);
  return [w - (w % 2), h - (h % 2)];
}

/* ------------------------------------------------------------------ helpers */
function toast(m) { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), 2400); }
function fmt(s) { s = Math.max(0, s); const m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + (x < 10 ? '0' : '') + x; }
function fmtp(s) { return fmt(s) + '.' + Math.floor((s % 1) * 10); }
function size(n) { const mb = n / 1048576; return mb >= 1000 ? (mb / 1024).toFixed(2) + ' GB' : mb >= 10 ? Math.round(mb) + ' MB' : mb.toFixed(1) + ' MB'; }
const get = (id) => st.clips.find((c) => c.id === id);
const mains = () => st.clips.filter((c) => c.lane === 'main');
const isVis = (c) => c.lane === 'main' || c.lane === 'ov';
const cdur = (c) => isVis(c) ? rampedDur(c) : c.lane === 'audio' ? c.out - c.in : c.d;
const rowOf = (c) => c.row || 0;
const trackKey = (c) => c.lane + ':' + rowOf(c);

function snapshot() { return JSON.stringify({ clips: st.clips, ratio: st.ratio, fit: st.fit, meta: st.meta, name: st.name, cap: st.cap, markers: st.markers, inp: st.inp, outp: st.outp, tracks: st.tracks, bg: st.bg }); }
function commit() {
  const s = snapshot();
  if (undoStack[undoStack.length - 1] !== s) { undoStack.push(s); if (undoStack.length > 80) undoStack.shift(); redoStack.length = 0; }
  updateActs(); scheduleAutosave();
}
function restore(s) {
  const o = typeof s === 'string' ? JSON.parse(s) : s;
  st.clips = o.clips; st.ratio = o.ratio; st.fit = o.fit; st.meta = o.meta; st.name = o.name; st.cap = o.cap || st.cap;
  st.markers = o.markers || []; st.inp = o.inp == null ? null : o.inp; st.outp = o.outp == null ? null : o.outp; st.tracks = o.tracks || {}; st.bg = o.bg;
  $('pname').value = st.name; applyRatio(); refresh(); if (tool) openTool(tool);
}
function undo() { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()); }
function redo() { if (!redoStack.length) return; undoStack.push(snapshot()); restore(redoStack.pop()); }

function layout() {
  let x = 0;
  for (const c of mains()) { c.s = x; x += cdur(c); }
  for (const c of st.clips) if (c.lane === 'ov' || c.lane === 'text' || c.lane === 'shape') x = Math.max(x, c.s + cdur(c));
  DUR = x;
  if (t > DUR) t = DUR;
}
function mainAt(tt) {
  const m = mains();
  for (const c of m) if (tt >= c.s && tt < c.s + cdur(c)) return c;
  return m.length && tt >= DUR ? m[m.length - 1] : null;
}

/* ------------------------------------------------------------------ rendering (shared by preview and export) */
const bgc = document.createElement('canvas');
function filterString(c) {
  const a = c.adj || ADJ0;
  let f = 'brightness(' + a.bri + '%) contrast(' + a.con + '%) saturate(' + a.sat + '%)';
  if (a.temp) f += ' sepia(' + Math.abs(a.temp) / 2 + '%) hue-rotate(' + (a.temp < 0 ? 180 : -10) + 'deg)';
  if (c.filter && c.filter !== 'none') f += ' ' + c.filter;
  return f;
}
const srcDims = (src) => [src.videoWidth || src.naturalWidth || src.width, src.videoHeight || src.naturalHeight || src.height];
const fxOf = (c, id) => { const f = (c.vfx || []).find((x) => x.id === id); return f ? (f.a == null ? 50 : f.a) / 100 : 0; };
/* the part of the source that is used after cropping */
function cropRect(c, sw0, sh0) {
  const k = c.crop; if (!k) return [0, 0, sw0, sh0];
  const l = clamp(k.l || 0, 0, 90), r = clamp(k.r || 0, 0, 90 - l), tp = clamp(k.t || 0, 0, 90), b = clamp(k.b || 0, 0, 90 - tp);
  return [sw0 * l / 100, sh0 * tp / 100, sw0 * (1 - (l + r) / 100), sh0 * (1 - (tp + b) / 100)];
}
/* the blurred copy of the picture behind it, for when the picture does not fill the frame */
function drawBlurBg(ctx, W, H, c, src) {
  const [sw0, sh0] = srcDims(src); if (!sw0 || !sh0) return;
  if (st.bg && st.bg !== 'blur') { ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H); return; }
  const bw = Math.max(16, Math.round(W / 24)), bh = Math.max(16, Math.round(H / 24));
  bgc.width = bw; bgc.height = bh;
  const b = bgc.getContext('2d'), s = Math.max(bw / sw0, bh / sh0);
  b.filter = 'none';
  b.drawImage(src, (bw - sw0 * s) / 2, (bh - sh0 * s) / 2, sw0 * s, sh0 * s);
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 0.85; ctx.drawImage(bgc, 0, 0, W, H); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 0, W, H);
}
/* draws the picture itself: crop, orientation, flip, colour and effects. The position, size, turn and opacity are applied around it. */
function drawCore(ctx, W, H, c, src, fx, opt) {
  const [sw0, sh0] = srcDims(src);
  if (!sw0 || !sh0) return;
  const a = c.adj || ADJ0, rot = (((c.rot || 0) % 360) + 360) % 360, turned = rot === 90 || rot === 270;
  const [cx0, cy0, cw, ch] = cropRect(c, sw0, sh0);
  const sw = turned ? ch : cw, sh = turned ? cw : ch;
  const fit = opt.fit || st.fit;
  const s = (fit === 'fill' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh)) * ((a.zoom || 100) / 100) * (fx.zoom || 1);
  const dw = cw * s, dh = ch * s;
  let img = src, ix = cx0, iy = cy0, iw = cw, ih = ch, graded = false;
  if (needsGrade(c)) {
    const g = gradeImage(src, cx0, cy0, cw, ch, Math.min(dw, cw, 3840), Math.min(dh, ch, 3840), c, opt.time || 0);
    if (g) { img = g; ix = 0; iy = 0; iw = g.width; ih = g.height; graded = true; }
  }
  const blur = (fx.blur || 0) + fxOf(c, 'blur') * 18 * (H / 720);
  let f = graded ? ((c.filter && c.filter !== 'none') ? c.filter : '') : (filterString(c) + ' ' + cssGrade(c));
  if (blur > 0.05) f += ' blur(' + blur.toFixed(1) + 'px)';
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.filter = f.trim() || 'none';
  ctx.translate(W / 2, H / 2);
  const shake = fxOf(c, 'shake');
  if (shake) { const tm = opt.time || 0; ctx.translate(Math.sin(tm * 37) * W * 0.012 * shake + Math.sin(tm * 91) * W * 0.006 * shake, Math.cos(tm * 29) * H * 0.012 * shake); ctx.rotate(Math.sin(tm * 23) * 0.012 * shake); }
  if (rot) ctx.rotate(rot * Math.PI / 180);
  if (c.fx || c.fy) ctx.scale(c.fx ? -1 : 1, c.fy ? -1 : 1);
  ctx.drawImage(img, ix, iy, iw, ih, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}
/* a rectangle or circle mask, with a soft edge */
const maskBuf = { c: null };
function maskPath(g, W, H, k) {
  const x = (k.x == null ? 50 : k.x) / 100 * W, y = (k.y == null ? 50 : k.y) / 100 * H, w = (k.w == null ? 60 : k.w) / 100 * W, h = (k.h == null ? 60 : k.h) / 100 * H;
  g.beginPath();
  if (k.type === 'circle') g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2 * (k.round || 0) / 100); else g.rect(x - w / 2, y - h / 2, w, h);
}
function tmpCanvas(slot, W, H) {
  let c = maskBuf[slot];
  if (!c) c = maskBuf[slot] = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, W, H);
  return { c, g };
}
/* draws a video or photo clip with its keyframed position, size, turn and opacity.
   opt.bg also draws the blurred background (main track), opt.vig the dark edges. */
function drawVisual(g, W, H, c, src, local, fx, opt) {
  fx = fx || {}; opt = opt || {};
  if (opt.bg && st.fit === 'blur') drawBlurBg(g, W, H, c, src);
  const op = clamp(valueAt(c, 'opacity', local) / 100, 0, 1) * (fx.alpha == null ? 1 : fx.alpha);
  if (op > 0) {
    const tr = transformAt(c, local, { x: 50, y: 50 });
    const mk = c.mask && c.mask.type && c.mask.type !== 'none' ? c.mask : null;
    g.save();
    if (tr) applyTransform(g, W, H, tr);
    g.globalAlpha *= op;
    const o2 = { fit: opt.fit, time: local };
    if (mk) {
      const L = tmpCanvas('l', W, H), M = tmpCanvas('m', W, H);
      drawCore(L.g, W, H, c, src, fx, o2);
      const fe = (mk.feather || 0) / 100 * Math.min(W, H) * 0.25;
      if (fe > 0.5) M.g.filter = 'blur(' + fe.toFixed(1) + 'px)';
      M.g.fillStyle = '#fff'; maskPath(M.g, W, H, mk); M.g.fill(); M.g.filter = 'none';
      L.g.globalCompositeOperation = mk.inv ? 'destination-out' : 'destination-in';
      L.g.drawImage(M.c, 0, 0);
      g.drawImage(L.c, 0, 0);
    } else drawCore(g, W, H, c, src, fx, o2);
    g.restore();
  }
  if (fx.over) { g.fillStyle = fx.over; g.fillRect(0, 0, W, H); }
  const a = c.adj || ADJ0;
  if (opt.vig && a.vig > 0) {
    const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + (a.vig / 100 * 0.9) + ')');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
}
/* kept for older code that draws a whole clip in one go */
function drawClip(ctx, W, H, c, src, fx) { drawVisual(ctx, W, H, c, src, 0, fx, { bg: true, vig: true }); }

/* transitions: the old one sided ones (punch in, blur in) work on the clip coming in; the others are drawn across the cut */
const TR_D = 0.5;
const easeOut = EASINGS.outCubic.fn;
function nextMain(c) { const m = mains(), i = m.indexOf(c); return i >= 0 ? m[i + 1] : null; }
function prevMain(c) { const m = mains(), i = m.indexOf(c); return i > 0 ? m[i - 1] : null; }
function transFx(c, tt, H) {
  const out = { zoom: 1, blur: 0, over: null }, id = trId(c.tr);
  if (id === 'zoom' || id === 'blur') {
    const into = (tt - c.s) / Math.min(c.trd || TR_D, cdur(c) / 2);
    if (into >= 0 && into < 1) {
      if (id === 'zoom') out.zoom = 1.4 - 0.4 * easeOut(into);
      else out.blur = (1 - easeOut(into)) * 16 * (H / 720);
    }
  }
  return out;
}
/* half the length of the transition into clip c, kept inside both clips */
function trHalf(c) {
  const p = prevMain(c); if (!p || !isTwoSided(c.tr)) return 0;
  return Math.max(0.05, Math.min((c.trd || TR_DEFAULT) / 2, cdur(p) / 2 - 0.02, cdur(c) / 2 - 0.02));
}
/* the transition running at a moment, if any: { out, inc, id, p } */
function transWindow(tt) {
  const m = mains();
  for (let i = 1; i < m.length; i++) {
    const c = m[i]; if (!isTwoSided(c.tr)) continue;
    const h = trHalf(c);
    if (tt >= c.s - h && tt < c.s + h) return { out: m[i - 1], inc: c, id: c.tr, p: (tt - (c.s - h)) / (2 * h) };
  }
  return null;
}
/* which moment of the file a clip shows at a timeline moment. The clip showing on the main track stays inside its own part;
   a clip seen only through a transition may run past its ends (into the rest of the file). */
function mtime(c, tt, free) {
  const m = media.get(c.mid), v = srcTime(c, tt - c.s), d = m ? m.dur : 1e9;
  return free ? clamp(v, 0, Math.max(0, d - 0.04)) : clamp(v, Math.min(c.in, c.out), Math.max(c.in, c.out - 0.001));
}
function fadeGain(c, tt) {
  const d = cdur(c); let g = 1;
  const fi = Math.min(c.fi || 0, d / 2), fo = Math.min(c.fo || 0, d / 2);
  if (fi > 0) g = Math.min(g, (tt - c.s) / fi);
  if (fo > 0) g = Math.min(g, (c.s + d - tt) / fo);
  return clamp(g, 0, 1);
}
/* the pictures that a frame needs from video files: [{ c, role, mt }]. role 'a' is the clip itself, 'b' the other side of a transition. */
function frameNeeds(tt) {
  const out = [], c = mainAt(tt);
  const isVid = (x) => { const m = media.get(x.mid); return m && m.type === 'video'; };
  if (c && isVid(c) && !st.tracks['main:0']?.hide) out.push({ c, role: 'a', mt: mtime(c, tt, false) });
  const tw = transWindow(tt);
  if (tw) { const o = tw.out === c ? tw.inc : tw.out; if (o && isVid(o)) out.push({ c: o, role: 'b', mt: mtime(o, tt, true) }); }
  for (const x of st.clips) if (x.lane === 'ov' && tt >= x.s && tt < x.s + cdur(x) && isVid(x) && !st.tracks[trackKey(x)]?.hide) out.push({ c: x, role: 'a', mt: mtime(x, tt, false) });
  return out;
}
function drawText(ctx, W, H, c) {
  const px = Math.round(c.size / 100 * H);
  ctx.save();
  ctx.font = (c.bold ? '800 ' : '500 ') + px + 'px ' + c.font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = c.sp ? Math.round(px * c.sp) + 'px' : '0px';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  /* The layout tells us how wide each line is. The line itself is still drawn in one go, the way
     it always was, so the picture does not change. */
  const lay = layoutText(ctx, c.str || '', { size: px, lineHeight: 1.2, align: 'center', origin: 'center' });
  const lh = px * 1.2;
  const cx = c.x / 100 * W;
  /* The lines are placed with the same arithmetic the editor has always used, so the letters land
     on exactly the same pixel they did before. */
  const cy = c.y / 100 * H - ((lay.lines.length - 1) * lh) / 2;
  if (c.bg) {
    const w = lay.width + px * 0.8, h = lay.lines.length * lh + px * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,.62)';
    const x = cx - w / 2, y = (c.y / 100 * H) - h / 2, r = px * 0.3;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  }
  lay.lines.forEach((line, i) => {
    const y = cy + i * lh;
    if (c.outline) { ctx.lineWidth = Math.max(2, px * 0.14); ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(line.text, cx, y); }
    else if (!c.bg) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = px * 0.25; ctx.shadowOffsetY = px * 0.06; }
    ctx.fillStyle = c.color; ctx.fillText(line.text, cx, y);
    ctx.shadowColor = 'transparent';
  });
  ctx.restore();
}
const CF = { arial: 'Arial, Helvetica, sans-serif', impact: 'Impact, "Arial Black", sans-serif', heavy: '"Arial Black", Impact, sans-serif', round: '"Trebuchet MS", "Segoe UI", sans-serif', mono: '"Courier New", monospace', serif: 'Georgia, "Times New Roman", serif', comic: '"Comic Sans MS", "Trebuchet MS", sans-serif' };
/* One entry per look. n name, f font, w weight, it italic, up/low upper or lower case, sp letter spacing, scale size multiplier,
   col main colour (mainAcc: the highlight colour replaces it), act colour of the word being spoken, dim opacity of words not yet spoken,
   line box behind each line, pill rounded white label, wbox box behind the spoken word, stroke outline, hs hard shadow, sh soft shadow,
   glow glow colour, grad gradient, hollow outline only, type words appear one by one, one only the spoken word. */
const CAP_DEFS = {
  classic: { n: 'Classic', f: 'arial', w: 700, line: 'rgba(0,0,0,.68)' },
  pop: { n: 'Bold pop', f: 'impact', w: 900, up: 1, col: '#ffd23f', mainAcc: 1, stroke: 0.2 },
  karaoke: { n: 'Karaoke', f: 'arial', w: 700, line: 'rgba(0,0,0,.68)', act: '#ffd23f', dim: 0.5 },
  minimal: { n: 'Minimal', f: 'arial', w: 700, sh: 0.3 },
  hormozi: { n: 'Viral green', f: 'heavy', w: 900, up: 1, stroke: 0.2, act: '#2ee06a' },
  highlight: { n: 'Highlighter', f: 'arial', w: 800, up: 1, stroke: 0.07, wbox: '#ffd23f', actCol: '#111111' },
  neon: { n: 'Neon glow', f: 'arial', w: 800, up: 1, glow: '#00f0ff' },
  soft: { n: 'Soft', f: 'round', w: 600, low: 1, sh: 0.35, act: '#ffffff', dim: 0.45 },
  bubble: { n: 'Bubble', f: 'round', w: 800, pill: '#ffffff', col: '#111111' },
  hollow: { n: 'Hollow', f: 'heavy', w: 900, up: 1, hollow: 1, act: '#ffd23f' },
  sunset: { n: 'Sunset', f: 'impact', w: 900, up: 1, grad: ['#ffe259', '#ff512f'], stroke: 0.16 },
  comic: { n: 'Comic', f: 'comic', w: 900, col: '#ffe600', mainAcc: 1, stroke: 0.18, hs: 0.07 },
  typewriter: { n: 'Typewriter', f: 'mono', w: 700, line: 'rgba(0,0,0,.75)', col: '#7cff9b', mainAcc: 1, type: 1 },
  spaced: { n: 'Spaced', f: 'arial', w: 700, up: 1, sp: 0.16, sh: 0.3, act: '#ffd23f', dim: 0.6 },
  news: { n: 'Breaking news', f: 'arial', w: 800, up: 1, line: '#d90f1d', act: '#ffe600' },
  aesthetic: { n: 'Aesthetic', f: 'serif', w: 700, it: 1, glow: '#ff7ad9', gl: 0.5 },
  single: { n: 'One word', f: 'impact', w: 900, up: 1, stroke: 0.2, one: 1, scale: 1.5 },
  trend: { n: 'Trending', f: 'impact', w: 900, up: 1, stroke: 0.2, cyc: 1 },
  boxes: { n: 'Colour boxes', f: 'heavy', w: 900, up: 1, allbox: 1 },
  underline: { n: 'Underline', f: 'round', w: 800, stroke: 0.1, ul: 1 },
  pill: { n: 'Dark pill', f: 'round', w: 800, pill: '#111111', col: '#ffffff', wbox: '#ffd23f', actCol: '#111111' },
  stack: { n: 'Stacked', f: 'impact', w: 900, up: 1, stroke: 0.2, stack: 1, act: '#ffd23f', scale: 1.1 },
  cinema: { n: 'Cinema', f: 'serif', w: 600, up: 1, sp: 0.14, sh: 0.3, scale: 0.85 },
  mix: { n: 'Smart mix', mix: 1 }
};
/* looks that Smart mix rotates through, one per caption */
const MIX = ['pop', 'highlight', 'trend', 'boxes', 'neon', 'hormozi', 'underline', 'pill', 'stack', 'comic'];
const CYC = ['#ffffff', '#ffd23f', '#2ee06a', '#35c6ff', '#ff4fb0'];
const BOXC = [['#ffd23f', '#111111'], ['#ffffff', '#111111'], ['#2ee06a', '#111111'], ['#ff4fb0', '#ffffff'], ['#35c6ff', '#111111']];
const CAP_ANIMS = [['none', 'None'], ['pop', 'Pop'], ['bounce', 'Bounce'], ['slide', 'Slide up'], ['fade', 'Fade']];
const CAP_CHUNKS = [['1', '1 word'], ['2', '2 words'], ['3', '3 words'], ['5', '5 words'], ['line', 'Sentence']];
const POWER = new Set('free new never best stop secret money win now only must hack easy fast big love hate truth why how proof results guaranteed everything nothing always million billion thousand percent sale profit growth viral mistake wrong'.split(' '));
const STOPW = /^(the|and|that|this|with|have|from|they|there|their|about|would|could|should|because|really|actually)$/i;
/* words worth emphasising: numbers, money, shouted words, power words, and the longest word when nothing else stands out */
function emphSet(toks) {
  const set = new Set(), allCaps = toks.every((t) => t === t.toUpperCase());
  let best = -1, bl = 0;
  toks.forEach((t, i) => {
    const w = t.replace(/[^A-Za-z0-9$%'\u00a3\u20ac]/g, ''); if (!w) return;
    if (/\d/.test(w) || /^[$\u00a3\u20ac]/.test(w) || (!allCaps && w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w)) || POWER.has(w.toLowerCase())) set.add(i);
    if (w.length > bl && !STOPW.test(w)) { bl = w.length; best = i; }
  });
  if (!set.size && toks.length >= 3 && bl >= 6) set.add(best);
  return set;
}
/* The elastic curve behind the popping captions. It lives in the easing library with the rest. */
const eob = EASINGS.outElasticCubic.fn;
function animFor(kind, p, px) {
  if (kind === 'pop') return { sc: 0.55 + 0.45 * eob(p), dy: 0, al: Math.min(1, p * 3) };
  if (kind === 'bounce') return { sc: 1, dy: -px * 0.38 * Math.sin(p * Math.PI), al: 1 };
  if (kind === 'slide') return { sc: 1, dy: (1 - easeOut(p)) * px * 0.55, al: Math.min(1, p * 2.5) };
  if (kind === 'fade') return { sc: 1, dy: 0, al: p };
  return { sc: 1, dy: 0, al: 1 };
}
const CAP_COLORS = ['#ffd23f', '#2ee06a', '#ff4fb0', '#35c6ff', '#ff8a2a', '#ff3b3b', '#ffffff'];
function capActive(c, n, tt) {
  if (c.words && c.words.length === n) { let k = 0; for (let i = 0; i < n; i++) if (tt >= c.words[i].s) k = i; return k; }
  return Math.min(n - 1, Math.max(0, Math.floor((tt - c.s) / Math.max(0.1, c.d) * n)));
}
function capRound(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
}
function drawCaption(ctx, W, H, c, tt, opt) {
  const S = Object.assign({}, st.cap, opt || {});
  const key = S.style === 'mix' ? MIX[(c.mi || 0) % MIX.length] : S.style, D = CAP_DEFS[key] || CAP_DEFS.classic;
  const orig = String(c.str).split(/\s+/).filter(Boolean); if (!orig.length) return;
  let text = String(c.str); if (D.up) text = text.toUpperCase(); else if (D.low) text = text.toLowerCase();
  let toks = text.split(/\s+/).filter(Boolean);
  const n = toks.length, idx = capActive(c, n, tt), acc = S.accent || D.act || '', base = D.mainAcc ? (S.accent || D.col) : (D.col || '#ffffff');
  const glowCol = S.accent || D.glow || '', hot = S.emph ? emphSet(orig) : new Set(), hotCol = S.accent || '#ffd23f';
  const wstart = (i) => (c.words && c.words.length === n) ? c.words[i].s : c.s + (i / n) * c.d;
  const px = Math.round(S.size / 100 * Math.min(W, H) * (D.scale || 1) * (S.style === 'mix' && n === 1 ? 1.3 : 1));
  const entries = D.one ? [{ t: toks[idx], i: idx }] : toks.map((t, i) => ({ t, i }));
  ctx.save();
  ctx.font = (D.it ? 'italic ' : '') + D.w + ' ' + px + 'px ' + CF[D.f];
  if ('letterSpacing' in ctx) ctx.letterSpacing = D.sp ? Math.round(px * D.sp) + 'px' : '0px';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const gap = D.allbox ? px * 0.42 : 0, sp = ctx.measureText(' ').width + gap, maxW = W * 0.86, lines = [[]]; let lw = 0;
  entries.forEach((en) => {
    const w = ctx.measureText(en.t).width, L = lines[lines.length - 1];
    if (L.length && (D.stack || lw + sp + w > maxW)) { lines.push([]); lw = 0; }
    const cur = lines[lines.length - 1]; cur.push({ t: en.t, w, i: en.i }); lw += (cur.length > 1 ? sp : 0) + w;
  });
  const lh = px * (D.stack ? 1.12 : 1.28), total = lines.length * lh, top = S.y / 100 * H - total / 2;
  lines.forEach((L, li) => {
    const width = L.reduce((a, x) => a + x.w, 0) + sp * (L.length - 1), y = top + li * lh + lh / 2;
    let x = (W - width) / 2;
    const bx = x - px * 0.4, bw = width + px * 0.8, bh = lh * 0.98, by = y - bh / 2;
    if (D.line) { ctx.fillStyle = D.line; capRound(ctx, bx, by, bw, bh, px * 0.3); }
    if (D.pill) { ctx.fillStyle = D.pill; capRound(ctx, bx - px * 0.1, by + bh * 0.04, bw + px * 0.2, bh * 0.92, bh * 0.46); }
    L.forEach((wd) => {
      const state = wd.i < idx ? 'past' : wd.i === idx ? 'act' : 'next';
      if (D.type && state === 'next') { x += wd.w + sp; return; }
      const isHot = hot.has(wd.i);
      let A = { sc: 1, dy: 0, al: 1 };
      if (S.anim && S.anim !== 'none' && (state === 'act' || D.one)) A = animFor(S.anim, clamp((tt - wstart(wd.i)) / 0.2, 0, 1), px);
      if (isHot) A.sc *= 1.14;
      let col = base;
      if (state === 'act' && acc && !D.wbox && !D.mainAcc) col = acc;
      if (isHot && !D.wbox && !D.allbox && !D.cyc) col = hotCol;
      if (D.cyc) col = CYC[(wd.i + (c.mi || 0)) % CYC.length];
      const cxw = x + wd.w / 2;
      ctx.save();
      ctx.translate(cxw, y + A.dy); ctx.scale(A.sc, A.sc); ctx.translate(-cxw, -y);
      if (D.allbox) { const bc = BOXC[(wd.i + (c.mi || 0)) % BOXC.length]; ctx.globalAlpha = A.al; ctx.fillStyle = S.accent && isHot ? S.accent : bc[0]; capRound(ctx, x - px * 0.2, y - lh * 0.46, wd.w + px * 0.4, lh * 0.92, px * 0.22); col = bc[1]; }
      if (D.wbox && state === 'act') { ctx.fillStyle = acc || D.wbox; capRound(ctx, x - px * 0.18, y - lh * 0.46, wd.w + px * 0.36, lh * 0.92, px * 0.22); col = D.actCol; }
      ctx.globalAlpha = (D.dim && state === 'next' ? D.dim : 1) * A.al;
      ctx.lineJoin = 'round';
      if (D.hs) { ctx.fillStyle = '#000'; ctx.fillText(wd.t, x + px * D.hs, y + px * D.hs); }
      if (D.stroke) { ctx.lineWidth = Math.max(2, px * D.stroke); ctx.strokeStyle = '#000'; ctx.strokeText(wd.t, x, y); }
      if (D.hollow) {
        ctx.lineWidth = Math.max(2, px * 0.07); ctx.strokeStyle = state === 'act' ? col : '#ffffff'; ctx.strokeText(wd.t, x, y);
        if (state === 'act') { ctx.fillStyle = col; ctx.fillText(wd.t, x, y); }
      } else if (D.glow) {
        ctx.fillStyle = col; ctx.shadowColor = glowCol;
        for (const k of [1, 0.55, 0.25]) { ctx.shadowBlur = px * k * 0.9 * (D.gl || 1); ctx.fillText(wd.t, x, y); }
        ctx.shadowColor = 'transparent'; ctx.fillText(wd.t, x, y);
      } else {
        if (D.grad) { const g = ctx.createLinearGradient(0, y - lh * 0.4, 0, y + lh * 0.4); g.addColorStop(0, D.grad[0]); g.addColorStop(1, D.grad[1]); ctx.fillStyle = g; } else ctx.fillStyle = col;
        if (D.sh) { ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = px * D.sh; ctx.shadowOffsetY = px * 0.05; }
        ctx.fillText(wd.t, x, y);
      }
      if (D.ul && state === 'act') { ctx.shadowColor = 'transparent'; ctx.fillStyle = S.accent || '#ffd23f'; capRound(ctx, x, y + px * 0.5, wd.w, Math.max(3, px * 0.11), px * 0.06); }
      ctx.restore();
      x += wd.w + sp;
    });
  });
  ctx.restore();
}
/* small previews for the Look list, drawn with the same code that renders the video */
function paintCapThumbs() {
  document.querySelectorAll('canvas[data-ct]').forEach((cv) => {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#34343c'); bg.addColorStop(1, '#15151a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    drawCaption(g, W, H, { str: 'Make it pop', words: null, s: 0, d: 2, mi: 0 }, 0.9, { style: cv.dataset.ct, size: 21, y: 52 });
  });
}
/* Draws a text layer, with whatever effect it carries. */
/* text and shapes can come in and go out (see textanim.js) */
function withAnim(ctx, W, H, c, tt, fn) {
  const A = textAnimState(c, tt - c.s, c.d);
  if (!A) { fn(c); return; }
  if (A.op <= 0) return;
  const px = (c.x == null ? 50 : c.x) / 100 * W, py = (c.y == null ? 50 : c.y) / 100 * H;
  ctx.save();
  ctx.globalAlpha *= clamp(A.op, 0, 1);
  ctx.translate(px + A.dx / 100 * W, py + A.dy / 100 * H); if (A.rot) ctx.rotate(A.rot * Math.PI / 180); ctx.scale(A.sc, A.sc); ctx.translate(-px, -py);
  if (A.blur > 0.1) ctx.filter = 'blur(' + (A.blur * H / 720).toFixed(1) + 'px)';
  if (A.reveal < 1) { ctx.beginPath(); ctx.rect(px - W * 0.5, 0, W * A.reveal, H); ctx.clip(); }
  fn(A.chars < 1 && c.str ? Object.assign({}, c, { str: String(c.str).slice(0, Math.round(String(c.str).length * A.chars)) }) : c);
  ctx.restore();
}
function drawTextLayer(ctx, W, H, c0, tt) { withAnim(ctx, W, H, c0, tt, (c) => drawTextLayer0(ctx, W, H, c, tt)); }
function drawTextLayer0(ctx, W, H, c, tt) {
  const local = tt - c.s;
  const tfx = c.txf;
  if (tfx && tfx.fx && tfx.fx !== 'none') {
    const px = Math.round(c.size / 100 * H);
    const font = (c.bold ? '800 ' : '500 ') + px + 'px ' + c.font;
    ctx.save();
    ctx.translate(c.x / 100 * W, c.y / 100 * H);
    drawTextFx(ctx, c.str || '', { fx: tfx.fx, unit: tfx.unit, opts: tfx.opts, font, size: px, color: c.color, lineHeight: 1.2, align: 'center' }, local);
    ctx.restore();
    return;
  }
  if (c.magazine) {
    const px = Math.round(c.size / 100 * H);
    const font = (c.bold ? '800 ' : '500 ') + px + 'px ' + c.font;
    const lay = layoutText(ctx, c.str || '', { font, size: px, lineHeight: 1.2, align: 'center', origin: 'center' });
    ctx.save();
    ctx.translate(c.x / 100 * W, c.y / 100 * H);
    magazineLetters(ctx, lay, { size: px, font, color: c.color, turn: c.magazine.turn, jitter: c.magazine.jitter, pad: 0.22 }, local);
    ctx.restore();
    return;
  }
  if (c.match) { drawMatchCut(ctx, W, H, c, tt); return; }
  drawText(ctx, W, H, c);
}

/* The match cut: the words sit behind pages that slide away and line up in place. */
function drawMatchCut(ctx, W, H, c, tt) {
  const m = c.match, local = tt - c.s;
  const p = clamp((local - (m.delay || 0)) / (m.dur || 1.1), 0, 1);
  const ease = 1 - Math.pow(1 - p, 3);
  ctx.save();
  if (m.blur) ctx.filter = 'blur(' + (m.blur * 16 * (1 - ease)).toFixed(2) + 'px)';
  drawText(ctx, W, H, c);
  ctx.restore();
  const n = 5, w = W / n;
  for (let i = 0; i < n; i++) {
    const e = clamp((ease - i * 0.05) * 1.5, 0, 1);
    if (e >= 1) continue;
    const dir = i % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(i * w + w / 2 + dir * e * w * 1.3, 0);
    ctx.fillStyle = m.dark ? '#101014' : (m.style === 'press' ? '#efe9dc' : '#f6f6f7');
    ctx.fillRect(-w / 2, 0, w, H);
    if (m.style === 'press') { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(-w / 2, 0, w, Math.max(2, H * 0.004)); }
    ctx.restore();
  }
  if (m.glitch && p > 0 && p < 1) {
    const slices = 6;
    for (let i = 0; i < slices; i++) {
      const sy = (i / slices) * H + Math.sin(tt * 21 + i) * H * 0.004;
      const sh = H / slices;
      const off = Math.sin(tt * 33 + i * 2.1) * W * 0.02 * m.glitch;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.5 * m.glitch;
      ctx.fillStyle = i % 2 ? '#ff0044' : '#00d0ff';
      ctx.fillRect(off, sy, W, sh * 0.35);
      ctx.restore();
    }
  }
}

/* Draws a shape layer. */
function drawShapeLayer(ctx, W, H, c) {
  const [w, h] = shapeSize(c, W, H);
  ctx.save();
  ctx.translate(c.x / 100 * W, c.y / 100 * H);
  if (c.rot) ctx.rotate((c.rot * Math.PI) / 180);
  if (c.svg) {
    const img = c.svgImg;
    if (img) drawSvg(ctx, img, w, h, c.color === '#ffffff' && c.recolour ? c.color : null);
    else {
      ctx.fillStyle = c.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
    return;
  }
  const shape = SHAPES[c.shape] || SHAPES.rect;
  const fill = makeFill(ctx, W, H, c.fill);
  ctx.fillStyle = fill || c.color || '#ffffff';
  shape.draw(ctx, w, h);
  ctx.restore();
}

/* Builds the list of layers for one moment in time.
   The order is the order the editor has always drawn in: the video, then the text, then the
   captions. A layer can be given its own number to move it in front of or behind the others. */
function layersAt(W, H, tt, srcFn) {
  const out = [];
  if (typeof srcFn !== 'function') { const one = srcFn; srcFn = (x, role) => (role === 'a' && x === mainAt(tt) ? one : null); }
  const pick = (x, role) => { const m = media.get(x.mid); if (!m) return null; if (m.type === 'image') return m.el; return srcFn(x, role); };
  const c = mainAt(tt);
  const tw = transWindow(tt);
  const mainHidden = !!(st.tracks['main:0'] && st.tracks['main:0'].hide);
  if (c && !mainHidden) {
    const src = pick(c, 'a');
    const fx = transFx(c, tt, H);
    const ph = c.physics;
    const layer = {
      z: c.z == null ? 0 : c.z, opacity: 1, blend: c.blend || 'source-over',
      transform: c.transform, actions: c.actions, time: tt - c.s,
    };
    if (ph && src && ph.kind === 'turing') {
      layer.draw = (g) => drawTuring(g, W, H, tt - c.s, ph.turing || {});
    } else if (ph && src && ph.kind === 'flight') {
      layer.draw = (g) => drawFlight(g, W, H, tt - c.s, ph.flight || {});
    } else if (ph && src && ph.kind === 'street') {
      layer.draw = (g) => drawStreet(g, (ph.street && ph.street.text) || '', W, H, tt - c.s, ph.street || {});
    } else if (ph && src && ph.kind === 'shatter') {
      layer.draw = (g) => drawShatter(g, src, W, H, tt - c.s, ph.shatter || {});
    } else if (c.fold && src) {
      layer.draw = (g) => drawFold(g, src, W, H, c.fold.panels || 4, (tt - c.s) / (c.fold.dur || 1.4), c.fold.angle);
    } else if (tw) {
      const sa = pick(tw.out, tw.out === c ? 'a' : 'b'), sb = pick(tw.inc, tw.inc === c ? 'a' : 'b');
      layer.draw = (g) => drawTransition(g, W, H, tw.id, tw.p,
        (ga) => { if (sa) drawVisual(ga, W, H, tw.out, sa, tt - tw.out.s, {}, { bg: true, vig: true }); },
        (gb) => { if (sb) drawVisual(gb, W, H, tw.inc, sb, tt - tw.inc.s, {}, { bg: true, vig: true }); });
    } else if (src) {
      layer.draw = (g) => drawVisual(g, W, H, c, src, tt - c.s, fx, { bg: true, vig: true });
    }
    if (c.paper && layer.draw) {
      const paper = c.paper;
      layer.mask = (m) => { if (paper.torn > 0) { tornPath(m, W, H, paper.torn, paper.seed || 1); m.fillStyle = '#fff'; m.fill(); } else { m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); } };
      if (paper.shadow > 0) layer.shadow = { color: 'rgba(0,0,0,.5)', blur: 6 + paper.shadow * 26, x: 4 + paper.shadow * 10, y: 6 + paper.shadow * 14 };
      if (paper.texture > 0) layer.overlay = (g) => layPaperTexture(g, W, H, paper.texture);
    }
    if (layer.draw) out.push(layer);
  }
  /* picture in picture: overlay tracks, higher rows on top */
  for (const x of st.clips) if (x.lane === 'ov' && tt >= x.s && tt < x.s + cdur(x) && !(st.tracks[trackKey(x)] && st.tracks[trackKey(x)].hide)) {
    const src = pick(x, 'a'); if (!src) continue;
    out.push({
      z: x.z == null ? 500 + rowOf(x) : x.z, opacity: 1, blend: x.blend || 'source-over',
      actions: x.actions, time: tt - x.s,
      draw: (g) => drawVisual(g, W, H, x, src, tt - x.s, { alpha: fadeGain(x, tt) }, { fit: 'contain' }),
    });
  }
  let z = 1000;
  for (const x of st.clips) if (x.lane === 'text' && tt >= x.s && tt < x.s + x.d && !(st.tracks[trackKey(x)] && st.tracks[trackKey(x)].hide)) {
    const lt = tt - x.s;
    out.push({
      z: x.z == null ? (z += 1) + rowOf(x) * 10 : x.z, opacity: clamp(valueAt(x, 'opacity', lt) / 100, 0, 1), blend: x.blend || 'source-over',
      pivot: { x: x.x, y: x.y },
      transform: transformAt(x, lt, { x: x.x, y: x.y }) || x.transform, actions: x.actions, time: lt,
      draw: (g) => drawTextLayer(g, W, H, x, tt),
    });
  }
  for (const x of st.clips) if (x.lane === 'shape' && tt >= x.s && tt < x.s + x.d && !(st.tracks[trackKey(x)] && st.tracks[trackKey(x)].hide)) {
    const lt = tt - x.s;
    out.push({
      z: x.z == null ? (z += 1) - 600 + rowOf(x) * 10 : x.z, opacity: (x.op == null ? 1 : x.op / 100) * (hasKeys(x, 'opacity') ? valueAt(x, 'opacity', lt) / 100 : 1), blend: x.blend || 'source-over',
      pivot: { x: x.x, y: x.y },
      transform: transformAt(Object.assign({}, x, { op: 100 }), lt, { x: x.x, y: x.y }) || x.transform, actions: x.actions, time: lt,
      draw: (g) => withAnim(g, W, H, x, tt, (y) => drawShapeLayer(g, W, H, y)),
    });
  }
  const cp = st.clips.find((x) => x.lane === 'cap' && tt >= x.s && tt < x.s + x.d);
  if (cp && !(st.tracks['cap:0'] && st.tracks['cap:0'].hide)) out.push({
    z: cp.z == null ? 2000 : cp.z, opacity: 1, blend: 'source-over',
    transform: cp.transform, actions: cp.actions, time: tt - cp.s,
    draw: (g) => drawCaption(g, W, H, cp, tt),
  });
  return out;
}
function renderFrame(ctx, W, H, tt, srcFn) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  compose(ctx, W, H, layersAt(W, H, tt, srcFn));
}
/* ------------------------------------------------------------------ preview and playback */
const cv = $('cv'), cx = cv.getContext('2d');
function previewSrc(c) { const m = media.get(c.mid); return m ? m.el : null; }
let drawQueued = false;
/* While the background is being fixed, the preview shows the picture with the part that will be
   kept picked out in green, so you can paint on it. */
let maskTint = null, maskTintFor = null;
function tintedMask() {
  if (!cutoutState || !cutoutState.mask) return null;
  if (maskTintFor === cutoutState.mask) return maskTint;
  const c = document.createElement('canvas');
  c.width = cutoutState.mask.width; c.height = cutoutState.mask.height;
  const g = c.getContext('2d');
  g.drawImage(cutoutState.mask, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#00e676';
  g.fillRect(0, 0, c.width, c.height);
  maskTint = c; maskTintFor = cutoutState.mask;
  return c;
}
function drawCutoutView() {
  const m = media.get(cutoutState.mid);
  if (!m) return;
  const g = cx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#141416';
  g.fillRect(0, 0, cv.width, cv.height);
  const s = Math.min(cv.width / m.w, cv.height / m.h);
  const dw = m.w * s, dh = m.h * s;
  const ox = (cv.width - dw) / 2, oy = (cv.height - dh) / 2;
  g.drawImage(m.el, ox, oy, dw, dh);
  const tint = tintedMask();
  if (tint) { g.save(); g.globalAlpha = 0.45; g.drawImage(tint, ox, oy, dw, dh); g.restore(); }
  $('time').textContent = cutoutState.picking ? 'Tap the colour to take away' : 'Paint to keep or take away';
}
/* Each video file has its own player for the main track. A clip seen through a transition uses a second player of the same file,
   and every overlay clip has a player of its own, so two moments of the same file can show at once. */
const ovEls = new Map();
function mkPlayer(m) {
  const el = document.createElement('video'); el.preload = 'auto'; el.playsInline = true; el.muted = false; el.src = m.url; el.preservesPitch = false;
  el.addEventListener('seeked', () => { if (!playing && !exporting) requestDraw(); });
  el.addEventListener('loadeddata', () => { if (!playing && !exporting) requestDraw(); });
  return el;
}
function el2(m) { if (!m.el2) m.el2 = mkPlayer(m); return m.el2; }
function ovEl(c) {
  const m = media.get(c.mid); if (!m) return null;
  let e = ovEls.get(c.id);
  if (!e || e.mid !== m.id) { if (e) { e.el.pause(); e.el.removeAttribute('src'); e.el.load(); } e = { mid: m.id, el: mkPlayer(m) }; ovEls.set(c.id, e); }
  return e.el;
}
function playerFor(c, role) {
  const m = media.get(c.mid); if (!m) return null;
  if (m.type === 'image') return m.el;
  if (c.lane === 'ov') return ovEl(c);
  return role === 'b' ? el2(m) : m.el;
}
function previewSource(c, role) {
  const el = playerFor(c, role);
  return el && (el.readyState === undefined || el.readyState >= 2 || el.naturalWidth) ? el : null;
}
function draw() {
  if (cutoutState && (cutoutState.mask || cutoutState.picking)) { drawCutoutView(); return; }
  renderFrame(cx, cv.width, cv.height, t, previewSource);
  $('time').textContent = fmtp(t) + ' / ' + fmt(DUR);
}
function requestDraw() { if (drawQueued) return; drawQueued = true; requestAnimationFrame(() => { drawQueued = false; draw(); }); }
function applyRatio() {
  const [w, h] = dims(st.ratio, 720);
  cv.width = w; cv.height = h;
  const stg = $('stage');
  stg.style.aspectRatio = st.ratio;
  stg.classList.toggle('tall', RATIOS[st.ratio][1] > RATIOS[st.ratio][0]);
  requestDraw();
}

/* ---------- sound in the preview: every player goes through a gain (so volume can go past 100%, follow keyframes and duck under speech),
   and through the voice clean up when it is switched on. The export uses the same settings. */
let actx = null;
const anodes = new WeakMap();
function audioCtx() {
  if (actx) return actx;
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
  return actx;
}
function setGain(el, v, enh) {
  const ac = audioCtx();
  if (!ac) { el.volume = clamp(v, 0, 1); return; }
  let n = anodes.get(el);
  if (!n) {
    try { const src = ac.createMediaElementSource(el), gain = ac.createGain(); src.connect(gain); gain.connect(ac.destination); n = { src, gain, chain: null }; anodes.set(el, n); }
    catch (e) { el.volume = clamp(v, 0, 1); return; }
  }
  if (!!enh !== !!n.chain) {
    try { n.src.disconnect(); if (n.chain) n.chain.output.disconnect(); } catch (e) { /* already apart */ }
    if (enh) { n.chain = voiceChain(ac, 1); n.src.connect(n.chain.input); n.chain.output.connect(n.gain); } else { n.chain = null; n.src.connect(n.gain); }
  }
  el.volume = 1;
  n.gain.gain.setTargetAtTime(Math.max(0, v), ac.currentTime, 0.015);
}
/* ducking: the music dips while someone talks. Worked out once per timeline change, at 50 steps a second. */
let duckCache = null;
function speechTimeline() {
  const hz = 50, n = Math.max(1, Math.ceil(DUR * hz)), sp = new Float32Array(n);
  for (const c of st.clips) {
    if (c.duck || !(c.lane === 'main' || c.lane === 'ov' || c.lane === 'audio')) continue;
    const m = media.get(c.mid); if (!m || !m.stats || c.vol <= 0 || st.tracks[trackKey(c)]?.mute) continue;
    if (!m.act) m.act = activity(m.stats.rms).act;
    const a = Math.max(0, Math.floor(c.s * hz)), b = Math.min(n, Math.ceil((c.s + cdur(c)) * hz));
    for (let k = a; k < b; k++) { const mt = srcTime(c, k / hz - c.s), j = Math.floor(mt * m.stats.hz); if (m.act[j]) sp[k] = 1; }
  }
  return { hz, sp };
}
function duckAt(tt, lvl) {
  if (!duckCache || duckCache.dur !== DUR || duckCache.lvl !== lvl) { const s = speechTimeline(); duckCache = { dur: DUR, lvl, hz: s.hz, g: duckGains(s.sp, s.hz, lvl) }; }
  const i = Math.floor(tt * duckCache.hz); return duckCache.g[clamp(i, 0, duckCache.g.length - 1)] || 1;
}
/* the volume of a clip at a moment, with its keyframes, fades, track mute and ducking */
function clipGain(c, tt) {
  if (st.tracks[trackKey(c)] && st.tracks[trackKey(c)].mute) return 0;
  let g = valueAt(c, 'volume', tt - c.s) / 100 * fadeGain(c, tt);
  if (c.duck) g *= duckAt(tt, (c.duckLvl == null ? 25 : c.duckLvl) / 100);
  return g;
}

function seekMedia(tt) {
  for (const n of frameNeeds(tt)) {
    const el = playerFor(n.c, n.role);
    if (el && el.readyState !== undefined && Math.abs(el.currentTime - n.mt) > 0.03) el.currentTime = n.mt;
  }
}
const live = new Set();
/* keeps one player in step with the timeline */
function drive(el, want, rate, vol, enh) {
  const back = rate < 0 || shuttle !== 1;
  if (back) {
    if (!el.paused) el.pause();
    if (!el.seeking && Math.abs(el.currentTime - want) > 0.04) el.currentTime = want;
  } else {
    el.playbackRate = clamp(Math.abs(rate), 0.0625, 16);
    if (el.paused) { el.currentTime = want; el.play().catch(() => {}); }
    else if (Math.abs(el.currentTime - want) > 0.25) el.currentTime = want;
  }
  if (vol != null) setGain(el, back ? 0 : vol, enh);
  live.add(el);
}
function syncMedia() {
  const now = new Set();
  const c = mainAt(t);
  for (const n of frameNeeds(t)) {
    const el = playerFor(n.c, n.role); if (!el) continue;
    const vol = n.role === 'a' ? clipGain(n.c, t) : 0;
    drive(el, n.mt, speedAt(n.c, t - n.c.s) * shuttle, vol, n.c.enh);
    now.add(el);
  }
  for (const a of st.clips) {
    if (a.lane !== 'audio') continue;
    const m = media.get(a.mid); if (!m) continue;
    if (t >= a.s && t < a.s + cdur(a)) { drive(m.el, a.in + (t - a.s), shuttle, clipGain(a, t), a.enh); now.add(m.el); }
  }
  for (const el of live) if (!now.has(el)) { if (!el.paused) el.pause(); live.delete(el); }
  void c;
}
function pauseAll() {
  for (const m of media.values()) { if (m.type !== 'image' && m.el && !m.el.paused) m.el.pause(); if (m.el2 && !m.el2.paused) m.el2.pause(); }
  for (const e of ovEls.values()) if (!e.el.paused) e.el.pause();
  live.clear();
}
function loop(now) {
  if (!playing) return;
  t += Math.min(0.25, (now - last) / 1000) * shuttle; last = now;
  const end = st.outp != null && st.loopIO ? st.outp : DUR;
  if (t >= end) { if (st.loopIO && st.inp != null) t = st.inp; else { t = DUR; setPlay(false); } }
  if (t <= 0 && shuttle < 0) { t = 0; setPlay(false); }
  syncMedia(); draw(); head(); follow();
  if (playing) requestAnimationFrame(loop);
}
function setPlay(p, rate) {
  if (!DUR) return;
  playing = p;
  shuttle = p ? (rate || 1) : 1;
  $('playIco').innerHTML = p ? '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>' : '<path d="M8 5v14l11-7z"/>';
  if (p) { const ac = audioCtx(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); if (t >= DUR - 0.05 && shuttle > 0) t = 0; last = performance.now(); requestAnimationFrame(loop); }
  else { pauseAll(); seekMedia(t); updateActs(); }
}
function seek(tt) { t = clamp(tt, 0, DUR); if (playing) { pauseAll(); } seekMedia(t); head(); requestDraw(); $('time').textContent = fmtp(t) + ' / ' + fmt(DUR); updateActs(); const sc = get(st.sel); if (sc && sc.kf && !playing) drawInsp(); }
function follow() { const sc = $('scroll'), x = t * pps; if (x > sc.scrollLeft + sc.clientWidth - 30 || x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 30); }

/* Painting on the preview to fix the background, and picking a colour to take out. */
let painting = false;
$('stage').addEventListener('pointerdown', (e) => {
  if (!cutoutState) return;
  const c = selClip();
  const m = cutoutState.mid && media.get(cutoutState.mid);
  if (!m) return;
  const p = stagePoint(e);
  if (cutoutState.picking) {
    const s = Math.min(cv.width / m.w, cv.height / m.h);
    const ox = (cv.width - m.w * s) / 2, oy = (cv.height - m.h * s) / 2;
    const ix = (p.x - ox) / s, iy = (p.y - oy) / s;
    if (ix < 0 || iy < 0 || ix >= m.w || iy >= m.h) return;
    const col = pickColour(m.el, ix, iy);
    if (c) c.keyColour = col;
    cutoutState = null;
    repaint();
    toast('Colour picked. Now take it out.');
    return;
  }
  painting = true;
  paintAt(e);
  e.preventDefault();
});
addEventListener('pointermove', (e) => { if (painting && cutoutState) paintAt(e); });
addEventListener('pointerup', () => { painting = false; });
addEventListener('pointercancel', () => { painting = false; });

/* ------------------------------------------------------------------ importing media */
function waitFor(el, ok, bad) {
  return new Promise((res, rej) => {
    const done = (f, v) => { el.removeEventListener(ok, onok); el.removeEventListener(bad, onbad); f(v); };
    const onok = () => done(res); const onbad = () => done(rej, new Error('decode'));
    el.addEventListener(ok, onok); el.addEventListener(bad, onbad);
  });
}
async function thumbFor(m) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 90;
  const g = c.getContext('2d');
  const draw1 = (src) => {
    const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
    const s = Math.max(160 / sw, 90 / sh);
    g.drawImage(src, (160 - sw * s) / 2, (90 - sh * s) / 2, sw * s, sh * s);
  };
  try {
    if (m.type === 'image') draw1(m.el);
    else if (m.type === 'video') {
      const el = m.el, was = el.currentTime;
      el.currentTime = Math.min(0.5, m.dur / 2);
      await waitFor(el, 'seeked', 'error');
      draw1(el); el.currentTime = was;
    } else { g.fillStyle = '#0b7a58'; g.fillRect(0, 0, 160, 90); }
    return c.toDataURL('image/jpeg', 0.7);
  } catch (e) { return ''; }
}
/* Some files do not say how long they are (recordings made in a browser are the usual case), so the browser reports
   "Infinity". Work the real length out instead of letting it break the timeline. */
async function realDuration(el, file) {
  if (isFinite(el.duration) && el.duration > 0) return el.duration;
  try {
    const mb = await import(MB), input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const d = await input.computeDuration(); input.dispose && input.dispose();
    if (isFinite(d) && d > 0) return d;
  } catch (e) { /* try the next way */ }
  try {
    await new Promise((res) => { const f = () => { el.removeEventListener('durationchange', f); el.removeEventListener('timeupdate', f); res(); }; el.addEventListener('durationchange', f); el.addEventListener('timeupdate', f); el.currentTime = 1e9; setTimeout(res, 4000); });
    el.currentTime = 0;
  } catch (e) { /* use what we have */ }
  return isFinite(el.duration) && el.duration > 0 ? el.duration : 5;
}
async function importFile(file, forceId) {
  const type = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : (/\.(mov|mkv|mp4|m4v|webm)$/i.test(file.name) ? 'video' : /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i.test(file.name) ? 'audio' : /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name) ? 'image' : null);
  if (!type) throw new Error(file.name + ' is not a video, photo or audio file.');
  const id = forceId || 'm' + uid++, url = URL.createObjectURL(file);
  const m = { id, file, url, type, name: file.name, dur: 5, w: 0, h: 0, thumb: '' };
  try {
    if (type === 'video') {
      const el = document.createElement('video'); el.preload = 'auto'; el.playsInline = true; el.preservesPitch = false; el.src = url;
      await waitFor(el, 'loadedmetadata', 'error');
      if (!el.videoWidth) throw new Error('decode');
      m.el = el; m.dur = await realDuration(el, file); m.w = el.videoWidth; m.h = el.videoHeight;
      el.addEventListener('seeked', () => { if (!playing && !exporting) requestDraw(); });
      await waitFor(el, 'loadeddata', 'error').catch(() => {});
    } else if (type === 'image') {
      const el = new Image(); el.src = url; await el.decode();
      m.el = el; m.w = el.naturalWidth; m.h = el.naturalHeight;
    } else {
      const el = new Audio(); el.preload = 'auto'; el.src = url;
      await waitFor(el, 'loadedmetadata', 'error');
      m.el = el; m.dur = await realDuration(el, file);
    }
  } catch (e) {
    URL.revokeObjectURL(url);
    throw new Error(file.name + ' could not be opened. Try an MP4 (H.264), WebM, JPG, PNG or MP3 file.');
  }
  m.thumb = await thumbFor(m);
  media.set(id, m);
  if (type !== 'image') ensureAudioStats(m).then(() => { if (m.stats) { duckCache = null; drawTL(); } });
  if (type === 'video') queueAnalysis(m);
  return m;
}
/* ---------- background measuring of clips (worker): the strip of pictures on the timeline, and what auto edit needs */
let anaWorker = null, anaSeq = 0;
const anaJobs = new Map(), anaQueue = [];
let anaBusy = false;
function worker() {
  if (anaWorker) return anaWorker;
  try { anaWorker = new Worker(APP_DIR + 'w-analyze.js', { type: 'module' }); } catch (e) { return null; }
  anaWorker.onmessage = (e) => { const j = anaJobs.get(e.data.id); if (!j) return; if (e.data.type === 'progress') { if (j.onp) j.onp(e.data.frac); return; } anaJobs.delete(e.data.id); if (e.data.type === 'done') j.res(e.data.result); else j.rej(new Error(e.data.error)); };
  anaWorker.onerror = () => { for (const j of anaJobs.values()) j.rej(new Error('The helper did not start.')); anaJobs.clear(); anaWorker = null; };
  return anaWorker;
}
function workerCall(msg, transfer, onp) {
  const w = worker(); if (!w) return Promise.reject(new Error('Workers are not available.'));
  const id = ++anaSeq;
  return new Promise((res, rej) => { anaJobs.set(id, { res, rej, onp }); w.postMessage(Object.assign({ id }, msg), transfer || []); });
}
function queueAnalysis(m) {
  if (m.anaP) return m.anaP;
  m.anaP = new Promise((res) => anaQueue.push({ m, res }));
  pumpAnalysis();
  return m.anaP;
}
async function pumpAnalysis() {
  if (anaBusy) return;
  const j = anaQueue.shift(); if (!j) return;
  anaBusy = true;
  try {
    const r = await workerCall({ type: 'video', file: j.m.file }, null, (f) => { j.m.anaFrac = f; });
    if (r) { j.m.ana = r.ana; if (r.strip) { j.m.strip = Object.assign({}, r.strip, { url: URL.createObjectURL(r.strip.blob) }); delete j.m.strip.blob; } }
    if (!exporting) drawTL();
  } catch (e) { j.m.ana = null; }
  anaBusy = false; j.res(j.m.ana);
  pumpAnalysis();
}
/* beats of a song, found on this device */
async function ensureBeats(m) {
  if (m.beats) return m.beats;
  const ac = new OfflineAudioContext(1, 1, 22050);
  const ab = await ac.decodeAudioData(await m.file.arrayBuffer());
  const n = ab.length, x = new Float32Array(n);
  for (let ch = 0; ch < ab.numberOfChannels; ch++) { const d = ab.getChannelData(ch); for (let i = 0; i < n; i++) x[i] += d[i] / ab.numberOfChannels; }
  const r = await workerCall({ type: 'beats', samples: x, sr: ab.sampleRate }, [x.buffer]);
  m.beats = r;
  return r;
}
function addToTimeline(m, lane, at, row) {
  commit();
  let c;
  if (lane === 'ov' && m.type !== 'audio') {
    const s = at == null ? Math.min(t, Math.max(0, DUR - 1)) : at;
    c = { id: 'c' + uid++, lane: 'ov', row: row || freeRow('ov', s, m.type === 'image' ? 4 : m.dur), mid: m.id, s, in: 0, out: m.type === 'image' ? 4 : Math.min(m.dur, Math.max(1, DUR - s || m.dur)), speed: 1, vol: 100, adj: { ...ADJ0 }, filter: 'none', tsc: 45, tx: 24, ty: -22 };
    st.clips.push(c); st.sel = c.id;
    return c;
  }
  if (m.type === 'audio') {
    const s = at == null ? Math.min(t, Math.max(0, DUR - 1)) : at;
    c = { id: 'c' + uid++, lane: 'audio', mid: m.id, s, in: 0, out: Math.min(m.dur, Math.max(DUR || m.dur, 1)), vol: 100, duck: !m.voice };
    if (!DUR) c.out = m.dur;
    c.row = row != null ? row : freeRow('audio', s, c.out - c.in);
  } else {
    c = { id: 'c' + uid++, lane: 'main', mid: m.id, in: 0, out: m.type === 'image' ? 5 : m.dur, speed: 1, vol: 100, adj: { ...ADJ0 }, filter: 'none' };
  }
  st.clips.push(c); st.sel = c.id;
  return c;
}
/* the first row of a lane with room for a clip from s lasting d */
function freeRow(lane, s, d) {
  for (let r = 0; r < 12; r++) if (!st.clips.some((x) => x.lane === lane && rowOf(x) === r && s < x.s + cdur(x) - 0.01 && s + d > x.s + 0.01)) return r;
  return 0;
}
async function handleFiles(files) {
  const list = [...files]; if (!list.length) return;
  const wasBlank = !mains().length;
  toast('Opening ' + list.length + (list.length > 1 ? ' files...' : ' file...'));
  const errors = [];
  let first = !mains().length;
  for (const f of list) {
    try {
      const m = await importFile(f);
      if (first && m.type !== 'audio' && m.w && m.h) {
        st.ratio = m.h > m.w ? '9/16' : '16/9';
        if (Math.abs(m.w / m.h - 1) < 0.05) st.ratio = '1/1';
        applyRatio(); first = false;
      }
      addToTimeline(m);
    } catch (e) { errors.push(e.message); }
  }
  refresh();
  if (errors.length) toast(errors[0]);
  else toast('Added. Your files stay on this device.');
  if (wasBlank && mains().length) setTimeout(fitZoom, 60);
  if (wasBlank && mains().length && !errors.length) setTimeout(offerTour, 1400);
  if (tool === 'add') openTool('add');
  if (mains().length && !playing) seek(t);
}

/* ------------------------------------------------------------------ audio statistics: waveform and silence */
const isDesk = () => matchMedia('(min-width:1100px) and (min-height:620px)').matches;
async function ensureAudioStats(m) {
  if (m.stats !== undefined) return m.stats;
  m.stats = null;
  try {
    if (m.type === 'image' || m.file.size > 220e6) return null;
    const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 8000);
    const ab = await ac.decodeAudioData(await m.file.arrayBuffer());
    const ch = ab.getChannelData(0), hop = 160, n = Math.floor(ch.length / hop), rms = new Float32Array(n);
    let max = 0;
    for (let i = 0; i < n; i++) { let q = 0; for (let j = i * hop; j < (i + 1) * hop; j++) q += ch[j] * ch[j]; rms[i] = Math.sqrt(q / hop); if (rms[i] > max) max = rms[i]; }
    m.stats = n > 2 && max > 0.0005 ? { rms, hz: 50, max } : null;
  } catch (e) { m.stats = null; }
  return m.stats;
}
function waveHtml(c, m, lane) {
  if (!m || m.type === 'image') return '';
  const S = m.stats;
  if (!S) return lane === 'audio' ? '<span class="wv"></span>' : '';
  const a = Math.floor(c.in * S.hz), b = Math.min(S.rms.length, Math.ceil(c.out * S.hz)), len = b - a;
  if (len < 2) return '';
  const N = Math.min(240, len), step = len / N; let top = '', bot = '';
  for (let i = 0; i < N; i++) {
    let mx = 0; const k1 = Math.floor(a + (i + 1) * step);
    for (let k = Math.floor(a + i * step); k < k1 && k < S.rms.length; k++) if (S.rms[k] > mx) mx = S.rms[k];
    const v = Math.min(48, Math.pow(mx / S.max, 0.6) * 48);
    top += (i ? 'L' : 'M') + i + ',' + (50 - v).toFixed(1) + ' '; bot = 'L' + i + ',' + (50 + v).toFixed(1) + ' ' + bot;
  }
  return '<svg class="wf ' + lane + '" viewBox="0 0 ' + N + ' 100" preserveAspectRatio="none"><path d="' + top + bot + 'Z"/></svg>';
}
/* cut out the pauses: keep the parts of a clip where someone is speaking or making sound */
async function removeSilences(c) {
  const m = media.get(c.mid); if (!m || m.type === 'image') return;
  toast('Listening for pauses...');
  const S = await ensureAudioStats(m);
  if (!S) { toast('This file has no sound that can be read, so there are no pauses to find.'); return; }
  const hz = S.hz, a0 = Math.floor(c.in * hz), b0 = Math.min(S.rms.length, Math.ceil(c.out * hz));
  const sorted = Array.from(S.rms.slice(a0, b0)).sort((x, y) => x - y);
  const floor = sorted[Math.floor(sorted.length * 0.1)] || 0;
  let thr = Math.max(floor * 3, 0.006); if (thr > S.max * 0.25) thr = S.max * 0.25;
  const bridge = Math.round(0.35 * hz), pad = 0.1;
  const segs = []; let cur = null, gapN = 0;
  for (let k = a0; k < b0; k++) {
    if (S.rms[k] > thr) { if (!cur) cur = { a: k, b: k }; cur.b = k; gapN = 0; }
    else if (cur && ++gapN > bridge) { segs.push(cur); cur = null; gapN = 0; }
  }
  if (cur) segs.push(cur);
  const keep = segs.map((q) => ({ a: Math.max(c.in, q.a / hz - pad), b: Math.min(c.out, (q.b + 1) / hz + pad) })).filter((q) => q.b - q.a >= 0.25);
  const total = keep.reduce((x, q) => x + (q.b - q.a), 0), removed = (c.out - c.in) - total;
  if (!keep.length || keep.length < 2 && removed < 0.6) { toast('No long pauses were found in this clip.'); return; }
  commit();
  const news = keep.map((q) => { const n = JSON.parse(JSON.stringify(c)); n.id = 'c' + uid++; n.in = q.a; n.out = q.b; n.kf = null; n.ramp = null; n.rev = false; return n; });
  if (c.lane !== 'main') { let x = c.s; for (const n of news) { n.s = x; x += cdur(n); } }
  const i = st.clips.indexOf(c); st.clips.splice(i, 1, ...news); st.sel = news[0].id;
  refresh(); seek(Math.min(t, DUR));
  toast('Removed ' + removed.toFixed(1) + ' seconds of pauses. Undo brings them back.');
}

/* ------------------------------------------------------------------ timeline UI */
/* tracks from top to bottom: text, shapes and overlays above the main video (higher rows on top), captions and sound below */
const COLORS = { main: 'v', ov: 'o', text: 't', cap: 'c', audio: 'a', shape: 's' };
const LANE_NAMES = { main: 'Video', ov: 'Overlay', text: 'Text', cap: 'Captions', shape: 'Shapes', audio: 'Audio' };
const LANE_ORDER = ['text', 'shape', 'ov', 'main', 'cap', 'audio'];
function trackRows() {
  const rows = [];
  for (const lane of LANE_ORDER) {
    if (lane === 'main') { rows.push({ lane, row: 0 }); continue; }
    if (lane === 'cap') { if (isDesk() || st.clips.some((c) => c.lane === 'cap')) rows.push({ lane, row: 0 }); continue; }
    let max = -1; for (const c of st.clips) if (c.lane === lane) max = Math.max(max, rowOf(c));
    if (max < 0 && !isDesk()) continue;
    const list = []; for (let r = 0; r < Math.max(1, max + 1); r++) list.push({ lane, row: r });
    rows.push(...(lane === 'audio' ? list : list.reverse()));
  }
  return rows;
}
function lanesInUse() { return [...new Set(trackRows().map((r) => r.lane))]; }
const RULER_STEPS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
const ICO_EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const ICO_SPK = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg>';
let dragView = null;
function clipStyle(c, m, lane) {
  const left = c.s * pps + (dragView && dragView.id === c.id ? dragView.dx : 0), w = Math.max(8, cdur(c) * pps);
  let st2 = 'left:' + left + 'px;width:' + w + 'px';
  if ((lane === 'main' || lane === 'ov') && m) {
    if (m.strip && m.strip.url) {
      const rate = (Math.abs(c.out - c.in) || 1) / Math.max(0.01, cdur(c)), tile = m.strip.tw * 38 / m.strip.th, full = m.strip.n * m.strip.every / rate * pps;
      st2 += ';background-image:linear-gradient(rgba(20,40,90,.35),rgba(20,40,90,.35)),url(' + m.strip.url + ');background-size:auto,' + full + 'px 100%;background-position:0 0,' + (-(Math.min(c.in, c.out) / rate) * pps) + 'px 0;background-repeat:no-repeat,no-repeat';
      void tile;
    } else if (m.thumb) st2 += ';background-image:linear-gradient(rgba(20,40,90,.55),rgba(20,40,90,.55)),url(' + m.thumb + ')';
  }
  return st2;
}
function drawTL() {
  $('canvas').style.width = (Math.max(DUR, 10) * pps + 160) + 'px';
  let r = ''; const step = RULER_STEPS.find((x) => x * pps >= 70) || 600, span = Math.max(DUR, 10);
  for (let k = 0; k * step <= span + step; k++) { const i = k * step; r += '<span style="left:' + i * pps + 'px">' + (step < 1 ? fmtp(i) : fmt(i)) + '</span>'; }
  if (st.inp != null || st.outp != null) { const a = st.inp == null ? 0 : st.inp, b = st.outp == null ? DUR : st.outp; r += '<i class="io" style="left:' + a * pps + 'px;width:' + Math.max(2, (b - a) * pps) + 'px"></i>'; }
  for (const mk of st.markers) r += '<i class="mk" data-mk="' + mk + '" style="left:' + mk * pps + 'px" title="Marker ' + fmtp(mk) + '"></i>';
  $('ruler').innerHTML = r;
  let h = '', labels = '<div class="sp"></div>';
  const rows = trackRows(), sel = get(st.sel);
  for (const { lane, row } of rows) {
    const key = lane + ':' + row, T = st.tracks[key] || {};
    h += '<div class="lane' + (T.hide ? ' hid' : '') + (T.mute ? ' mut' : '') + '" data-lane="' + lane + '" data-row="' + row + '">';
    for (const c of st.clips.filter((x) => x.lane === lane && (lane === 'main' || lane === 'cap' || rowOf(x) === row))) {
      const isSel = c.id === st.sel, k = COLORS[lane], m = media.get(c.mid);
      const name = (lane === 'text' || lane === 'cap') ? c.str : lane === 'shape' ? (SHAPES[c.shape] ? SHAPES[c.shape].name : 'Drawing') : (m ? m.name : 'Missing file');
      let badges = '';
      if (isVis(c) && (c.speed !== 1 || c.rev || (c.ramp && c.ramp !== 'none'))) badges += '<span class="bdg">' + (c.rev ? 'Reverse ' : '') + (c.ramp && c.ramp !== 'none' ? 'Curve' : (+c.speed).toFixed(2).replace(/\.?0+$/, '') + 'x') + '</span>';
      if (c.lane === 'main' && c.tr && trId(c.tr) !== 'none') badges += '<span class="trb" data-trb="' + c.id + '" title="Transition: ' + esc((TRANSITIONS.find((x) => x[0] === trId(c.tr)) || ['', ''])[1]) + '"></span>';
      let ticks = '';
      if (lane === 'audio' && m && m.beats && m.beats.beats) for (const b of m.beats.beats) if (b >= c.in && b <= c.out) ticks += '<i class="bt" style="left:' + ((b - c.in) * pps) + 'px"></i>';
      if (isSel) for (const kt of keyTimes(c)) if (kt <= cdur(c) + 0.01) ticks += '<i class="kd" style="left:' + (kt * pps) + 'px"></i>';
      h += '<div class="clip ' + k + (isSel ? ' sel' : '') + (lane !== 'main' ? ' free' : '') + (m || !c.mid ? '' : ' miss') + '" data-id="' + c.id + '" style="' + clipStyle(c, m, lane) + '">' +
        waveHtml(c, m, lane) + ticks + badges + (isSel ? '<span class="hd l" data-h="l"></span><span class="hd r" data-h="r"></span>' : '') +
        '<span class="lb">' + esc(name || '') + '</span></div>';
    }
    h += '</div>';
    const canMute = lane === 'main' || lane === 'ov' || lane === 'audio', canHide = lane !== 'audio';
    labels += '<div class="ll"><span>' + LANE_NAMES[lane] + (lane !== 'main' && lane !== 'cap' ? ' ' + (row + 1) : '') + '</span>' +
      (canHide ? '<button class="tk' + (T.hide ? ' on' : '') + '" data-thide="' + key + '" title="Hide this track" aria-label="Hide ' + LANE_NAMES[lane] + ' track">' + ICO_EYE + '</button>' : '') +
      (canMute ? '<button class="tk' + (T.mute ? ' on' : '') + '" data-tmute="' + key + '" title="Mute this track" aria-label="Mute ' + LANE_NAMES[lane] + ' track">' + ICO_SPK + '</button>' : '') + '</div>';
  }
  $('lanes').innerHTML = h; head();
  $('tllabels').innerHTML = labels;
  void sel;
  drawInsp();
}
function head() { $('ph').style.left = (t * pps) + 'px'; }
function updateActs() {
  const c = get(st.sel), on = !!c;
  $('split').disabled = !on || !(c && t > c.s + 0.05 && t < c.s + cdur(c) - 0.05);
  $('dup').disabled = !on; $('del').disabled = !on;
  if ($('rdel')) $('rdel').disabled = !on;
  const m = mains(), i = m.indexOf(c);
  $('left').disabled = !(c && c.lane === 'main' && i > 0);
  $('right').disabled = !(c && c.lane === 'main' && i >= 0 && i < m.length - 1);
  $('undo').disabled = !undoStack.length; $('redo').disabled = !redoStack.length;
  $('exportBtn').disabled = !DUR;
  if ($('snap')) $('snap').classList.toggle('on', snapOn);
}
function refresh() {
  layout();
  duckCache = null;
  const has = mains().length > 0 || st.clips.some((c) => c.lane === 'ov');
  $('app').classList.toggle('blank', !has);
  drawTL(); buildToolbar(); updateActs(); requestDraw();
  if (isDesk() && !tool) openTool('add');
}
/* snapping: to the red line, the ends of other clips, markers, beats and the in and out points */
function snapPoints(excl) {
  const p = [0, t];
  for (const c of st.clips) if (c !== excl) { p.push(c.s, c.s + cdur(c)); }
  p.push(...st.markers); if (st.inp != null) p.push(st.inp); if (st.outp != null) p.push(st.outp);
  for (const a of st.clips) { if (a.lane !== 'audio' || a === excl) continue; const m = media.get(a.mid); if (m && m.beats) for (const b of m.beats.beats) if (b >= a.in && b <= a.out) p.push(a.s + b - a.in); }
  return p;
}
function snapTo(x, pts) {
  if (!snapOn) return { x, at: null };
  let best = null; const thr = 9 / pps;
  for (const q of pts) { const d = Math.abs(q - x); if (d < thr && (!best || d < best.d)) best = { q, d }; }
  return best ? { x: best.q, at: best.q } : { x, at: null };
}
function showSnap(at) { const l = $('snapln'); if (!l) return; if (at == null) l.hidden = true; else { l.hidden = false; l.style.left = at * pps + 'px'; } }
function tlTime(e) { const r = $('scroll').getBoundingClientRect(); return ($('scroll').scrollLeft + e.clientX - r.left) / pps; }
$('lanes').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.clip');
  if (!el) {
    if (e.target.closest('.lane') && DUR) { st.sel = null; seek(tlTime(e)); drawTL(); updateActs(); if (tool && tool !== 'add' && tool !== 'auto') openTool(tool); }
    return;
  }
  const c = get(el.dataset.id); if (!c) return;
  const wasSel = st.sel === c.id;
  st.sel = c.id;
  if (e.target.closest('[data-trb]')) { drawTL(); updateActs(); openTool('trans'); return; }
  if (!wasSel) { drawTL(); updateActs(); if (tool && tool !== 'add' && tool !== 'auto') openTool(tool); }
  const h = wasSel ? e.target.closest('[data-h]') : null;
  const sx = e.clientX, sy = e.clientY;
  let started = false;
  const begin = () => { if (started) return; started = true; commit(); };
  if (h) {
    e.preventDefault();
    const side = h.dataset.h, m = media.get(c.mid);
    const s0 = c.s, in0 = c.in, out0 = c.out, d0 = c.d, pts = snapPoints(c);
    const move = (ev) => {
      begin();
      let dt = (ev.clientX - sx) / pps, at = null;
      if (c.lane !== 'main') {
        const edge = side === 'l' ? s0 + dt : s0 + (c.lane === 'text' || c.lane === 'cap' || c.lane === 'shape' ? d0 : (out0 - in0) / (c.speed || 1)) + dt;
        const sn = snapTo(edge, pts); dt += sn.x - edge; at = sn.at;
      } else if (side === 'r') {
        const edge = s0 + cdur(c) + dt; void edge;
      }
      if (c.lane === 'text' || c.lane === 'cap' || c.lane === 'shape') {
        if (side === 'l') { const nd = clamp(d0 - dt, 0.2, d0 + s0); c.s = s0 + (d0 - nd); c.d = nd; } else c.d = Math.max(0.2, d0 + dt);
      } else {
        const max = m && m.type !== 'image' ? m.dur : 3600, sp = (c.lane === 'main' || c.lane === 'ov') ? (c.speed || 1) : 1;
        const rev = !!c.rev;
        if ((side === 'l') !== rev) c.in = clamp(in0 + (rev ? -dt : dt) * sp, 0, out0 - 0.2); else c.out = clamp(out0 + (rev ? -dt : dt) * sp, in0 + 0.2, max);
        if (c.lane !== 'main' && side === 'l') c.s = Math.max(0, s0 + dt);
      }
      showSnap(at); layout(); drawTL(); updateActs(); requestDraw();
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); showSnap(null); if (started) refresh(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    return;
  }
  e.preventDefault();
  if (c.lane === 'main') {
    /* drag a main clip to a new place in the order; the track closes up around it */
    const move = (ev) => {
      if (!started && Math.abs(ev.clientX - sx) < 5) return;
      begin(); dragView = { id: c.id, dx: ev.clientX - sx }; drawTL();
    };
    const up = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      dragView = null;
      if (!started) { seek(tlTime(ev)); drawTL(); return; }
      const tp = tlTime(ev), others = mains().filter((x) => x !== c);
      const before = others.find((x) => x.s + cdur(x) / 2 > tp);
      st.clips.splice(st.clips.indexOf(c), 1);
      if (before) st.clips.splice(st.clips.indexOf(before), 0, c); else { const lastM = others[others.length - 1]; st.clips.splice(lastM ? st.clips.indexOf(lastM) + 1 : st.clips.length, 0, c); }
      refresh(); seek(c.s);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    return;
  }
  const s0 = c.s, r0 = rowOf(c), pts = snapPoints(c), d = cdur(c);
  const move = (ev) => {
    if (!started && Math.abs(ev.clientX - sx) < 4 && Math.abs(ev.clientY - sy) < 4) return;
    begin();
    let ns = Math.max(0, s0 + (ev.clientX - sx) / pps);
    const a = snapTo(ns, pts), b = snapTo(ns + d, pts);
    let at = null;
    if (a.at != null && (b.at == null || Math.abs(a.x - ns) <= Math.abs(b.x - ns - d))) { ns = a.x; at = a.at; } else if (b.at != null) { ns = b.x - d; at = b.at; }
    c.s = Math.max(0, ns);
    if (c.lane !== 'cap') {
      const over = document.elementFromPoint(ev.clientX, ev.clientY), ln = over && over.closest && over.closest('.lane');
      if (ln && ln.dataset.lane === c.lane) c.row = +ln.dataset.row;
      else if (ln || (over && over.closest && over.closest('.ruler'))) {
        const tops = [...document.querySelectorAll('.lane[data-lane="' + c.lane + '"]')];
        if (tops.length && c.lane !== 'audio' && ev.clientY < tops[0].getBoundingClientRect().top) c.row = tops.length;
        else if (tops.length && c.lane === 'audio' && ev.clientY > tops[tops.length - 1].getBoundingClientRect().bottom) c.row = tops.length;
      }
    }
    showSnap(at); drawTL();
  };
  const up = (ev) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); showSnap(null);
    if (!started) { seek(tlTime(ev)); drawTL(); updateActs(); return; }
    if (rowOf(c) !== r0) { /* tidy empty rows away */ compactRows(c.lane); }
    refresh();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
function compactRows(lane) {
  const used = [...new Set(st.clips.filter((x) => x.lane === lane).map(rowOf))].sort((a, b) => a - b);
  const map = new Map(used.map((r, i) => [r, i]));
  for (const x of st.clips) if (x.lane === lane) x.row = map.get(rowOf(x));
}
$('tllabels').addEventListener('click', (e) => {
  const b = e.target.closest('[data-thide],[data-tmute]'); if (!b) return;
  commit();
  const key = b.dataset.thide || b.dataset.tmute, k = b.dataset.thide ? 'hide' : 'mute';
  st.tracks[key] = Object.assign({}, st.tracks[key]); st.tracks[key][k] = !st.tracks[key][k];
  duckCache = null; drawTL(); requestDraw(); if (playing) syncMedia();
});
/* drop a file from the library onto a track */
$('scroll').addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('text/x-ve-media')) { e.preventDefault(); e.stopPropagation(); } });
$('scroll').addEventListener('drop', (e) => {
  const id = e.dataTransfer && e.dataTransfer.getData('text/x-ve-media'); if (!id) return;
  e.preventDefault(); e.stopPropagation(); stw.classList.remove('dropzone');
  const m = media.get(id); if (!m) return;
  const ln = e.target.closest && e.target.closest('.lane'), at = Math.max(0, tlTime(e));
  if (m.type === 'audio') addToTimeline(m, 'audio', at, ln && ln.dataset.lane === 'audio' ? +ln.dataset.row : undefined);
  else if (ln && ln.dataset.lane === 'ov') addToTimeline(m, 'ov', at, +ln.dataset.row);
  else if (ln && ln.dataset.lane === 'main') {
    const c = addToTimeline(m), others = mains().filter((x) => x !== c), before = others.find((x) => x.s + cdur(x) / 2 > at);
    st.clips.splice(st.clips.indexOf(c), 1);
    if (before) st.clips.splice(st.clips.indexOf(before), 0, c); else st.clips.push(c);
  } else addToTimeline(m, 'ov', at);
  refresh(); toast('Added');
});
function seekFromEvent(e) { seek(tlTime(e)); updateActs(); }
$('ruler').addEventListener('pointerdown', (e) => {
  if (!DUR) return;
  const mk = e.target.closest('[data-mk]'); if (mk) { seek(+mk.dataset.mk); return; }
  seekFromEvent(e);
  const mv = (ev) => seekFromEvent(ev); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
/* timeline zoom: the moment under the pointer (or the red line) stays where it is */
const PPS_MIN = 2, PPS_MAX = 400;
function syncZoomUI() {
  const z = $('zslider'); if (z) z.value = Math.round(100 * Math.log(pps / PPS_MIN) / Math.log(PPS_MAX / PPS_MIN));
  $('zin').disabled = pps >= PPS_MAX - 0.01; $('zout').disabled = pps <= PPS_MIN + 0.01;
}
function setZoom(next, anchorX) {
  const sc = $('scroll'); next = clamp(next, PPS_MIN, PPS_MAX);
  if (Math.abs(next - pps) < 0.001) { syncZoomUI(); return; }
  const head = t * pps, ax = anchorX != null ? anchorX : (head >= sc.scrollLeft && head <= sc.scrollLeft + sc.clientWidth ? head - sc.scrollLeft : sc.clientWidth / 2);
  const timeAt = (sc.scrollLeft + ax) / pps;
  pps = next; drawTL(); sc.scrollLeft = Math.max(0, timeAt * pps - ax); syncZoomUI();
}
function fitZoom() { const sc = $('scroll'); if (!DUR) return; setZoom((sc.clientWidth - 70) / DUR, 0); sc.scrollLeft = 0; }
$('zin').onclick = () => setZoom(pps * 1.4);
$('zout').onclick = () => setZoom(pps / 1.4);
$('zfit').onclick = fitZoom;
$('zslider').addEventListener('input', (e) => setZoom(PPS_MIN * Math.pow(PPS_MAX / PPS_MIN, +e.target.value / 100)));
$('scroll').addEventListener('wheel', (e) => {
  if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
  e.preventDefault(); setZoom(pps * Math.exp(-e.deltaY * 0.0022), e.clientX - $('scroll').getBoundingClientRect().left);
}, { passive: false });
$('undo').onclick = undo; $('redo').onclick = redo;
function splitAt(c, at) {
  if (!c || at <= c.s + 0.02 || at >= c.s + cdur(c) - 0.02) return null;
  const n = JSON.parse(JSON.stringify(c)); n.id = 'c' + uid++;
  const local = at - c.s;
  if (isVis(c)) {
    const mt = srcTime(c, local);
    if (c.rev) { c.in = mt; n.out = mt; } else { n.in = mt; c.out = mt; }
    if (c.lane === 'ov') n.s = at;
    n.tr = 'none';
    splitKeys(c, n, local);
  }
  else if (c.lane === 'audio') { const mt = c.in + local; n.in = mt; n.s = at; c.out = mt; splitKeys(c, n, local); }
  else if (c.lane === 'cap') {
    const toks = String(c.str).split(/\s+/).filter(Boolean), ok = c.words && c.words.length === toks.length;
    let k = ok ? c.words.filter((w) => w.s < at).length : Math.round(toks.length * local / c.d);
    k = clamp(k, 1, Math.max(1, toks.length - 1));
    n.s = at; n.d = c.s + c.d - at; c.d = local;
    c.str = toks.slice(0, k).join(' '); n.str = toks.slice(k).join(' ');
    if (ok) { c.words = c.words.slice(0, k); n.words = n.words.slice(k); } else { c.words = null; n.words = null; }
  }
  else { n.s = at; n.d = c.s + c.d - at; c.d = local; splitKeys(c, n, local); }
  if (c.fo) c.fo = 0; if (n.fi) n.fi = 0;
  st.clips.splice(st.clips.indexOf(c) + 1, 0, n);
  return n;
}
$('split').onclick = () => {
  const c = get(st.sel); if (!c || $('split').disabled) return;
  commit();
  const n = splitAt(c, t); if (!n) return;
  st.sel = n.id;
  refresh(); toast('Split at ' + fmtp(t));
};
function deleteSel(ripple) {
  const c = get(st.sel); if (!c) return;
  commit();
  const d = cdur(c), end = c.s + d;
  st.clips.splice(st.clips.indexOf(c), 1); st.sel = null;
  if (ripple) {
    /* pull everything after it to the left, so nothing is left out of step */
    for (const x of st.clips) if (x.lane !== 'main' && x.s >= end - 0.01 && (c.lane === 'main' || (x.lane === c.lane && rowOf(x) === rowOf(c)))) x.s = Math.max(0, x.s - d);
    st.markers = st.markers.map((m) => (m >= end ? m - d : m));
  }
  refresh(); seek(Math.min(t, DUR)); if (tool) openTool(tool); toast(ripple ? 'Deleted and closed the gap' : 'Deleted');
}
$('del').onclick = () => deleteSel(false);
if ($('rdel')) $('rdel').onclick = () => deleteSel(true);
$('dup').onclick = () => {
  const c = get(st.sel); if (!c) return; commit();
  const n = JSON.parse(JSON.stringify(c)); n.id = 'c' + uid++;
  if (c.lane !== 'main') n.s = c.s + cdur(c);
  st.clips.splice(st.clips.indexOf(c) + 1, 0, n); st.sel = n.id; refresh(); toast('Copied');
};
function moveMain(dir) {
  const c = get(st.sel); if (!c || c.lane !== 'main') return;
  const m = mains(), i = m.indexOf(c), o = m[i + dir]; if (!o) return;
  commit();
  const a = st.clips.indexOf(c), b = st.clips.indexOf(o);
  st.clips[a] = o; st.clips[b] = c; refresh(); seek(c.s);
}
$('left').onclick = () => moveMain(-1); $('right').onclick = () => moveMain(1);
if ($('snap')) $('snap').onclick = () => { snapOn = !snapOn; updateActs(); toast(snapOn ? 'Snapping on' : 'Snapping off'); };
function toggleMarker() {
  if (!DUR) return;
  commit();
  const i = st.markers.findIndex((m) => Math.abs(m - t) < 0.05);
  if (i >= 0) { st.markers.splice(i, 1); toast('Marker removed'); } else { st.markers.push(t); st.markers.sort((a, b) => a - b); toast('Marker added at ' + fmtp(t)); }
  drawTL();
}
if ($('mark')) $('mark').onclick = toggleMarker;
/* the cut points, for jumping from one to the next */
function editPoints() { const s = new Set([0, DUR]); for (const c of st.clips) { s.add(+c.s.toFixed(3)); s.add(+(c.s + cdur(c)).toFixed(3)); } return [...s].sort((a, b) => a - b); }
/* ripple trim: cut the start (or the end) of the main clip under the red line off, up to the red line */
function rippleTrim(side) {
  const c = mainAt(t); if (!c || t <= c.s + 0.05 || t >= c.s + cdur(c) - 0.05) return;
  commit();
  const mt = srcTime(c, t - c.s);
  if (side === 'start') { if (c.rev) c.out = mt; else c.in = mt; c.kf = null; refresh(); seek(c.s); }
  else { if (c.rev) c.in = mt; else c.out = mt; refresh(); seek(c.s + cdur(c) - 0.01); }
  toast(side === 'start' ? 'Trimmed the start' : 'Trimmed the end');
}
/* freeze frame: the picture at the red line held for two seconds */
async function freezeFrame() {
  const c = mainAt(t); if (!c) { toast('Move the red line over a video first'); return; }
  const m = media.get(c.mid); if (!m || m.type !== 'video') { toast('Freeze frame works on a video clip'); return; }
  setPlay(false);
  const mt = mtime(c, t, false);
  const el = m.el;
  if (Math.abs(el.currentTime - mt) > 0.02) { el.currentTime = mt; await waitFor(el, 'seeked', 'error').catch(() => {}); }
  const cvs = document.createElement('canvas'); cvs.width = m.w; cvs.height = m.h; cvs.getContext('2d').drawImage(el, 0, 0, m.w, m.h);
  commit();
  const id = 'm' + uid++;
  media.set(id, { id, file: null, url: '', type: 'image', name: m.name + ' (freeze ' + fmtp(mt) + ')', dur: 2, w: m.w, h: m.h, el: cvs, thumb: cvs.toDataURL('image/jpeg', 0.6) });
  const n = splitAt(c, t);
  const fz = { id: 'c' + uid++, lane: 'main', mid: id, in: 0, out: 2, speed: 1, vol: 0, adj: JSON.parse(JSON.stringify(c.adj || ADJ0)), filter: c.filter, look: c.look, lookAmt: c.lookAmt, rot: c.rot, fx: c.fx, fy: c.fy, crop: c.crop, tx: c.tx, ty: c.ty, tsc: c.tsc, tang: c.tang };
  const at = n ? st.clips.indexOf(n) : st.clips.indexOf(c) + 1;
  st.clips.splice(at, 0, fz); st.sel = fz.id;
  refresh(); seek(fz.s + 0.01); toast('Freeze frame added (2 seconds)');
}

/* ------------------------------------------------------------------ transport and keys */
$('play').onclick = () => setPlay(!playing);
$('toStart').onclick = () => { seek(0); $('scroll').scrollLeft = 0; updateActs(); };
$('toEnd').onclick = () => { seek(DUR); updateActs(); };
function shuttleKey(dir) {
  if (!DUR) return;
  if (dir === 0) { setPlay(false); return; }
  let r = playing ? shuttle : 0;
  r = (Math.sign(r) === dir) ? clamp(r * 2, -8, 8) : dir;
  setPlay(true, r);
  toast(r > 0 ? 'Playing ' + r + 'x' : 'Playing backwards ' + Math.abs(r) + 'x');
}
addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.target.isContentEditable || tourEl) return;
  const modal = $('modal');
  if (modal && modal.classList.contains('on')) { if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); if (!exporting) modal.classList.remove('on'); } return; }
  const onRange = e.target.type === 'range';
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (e.altKey) return;
    if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (k === 'y') { e.preventDefault(); redo(); }
    else if (k === 'd') { e.preventDefault(); $('dup').click(); }
    else if (k === 's') { e.preventDefault(); saveProject(); }
    else if (k === 'o') { e.preventDefault(); openProjectPicker(); }
    else if (k === 'e') { e.preventDefault(); openExport(); }
    else if (k === 'k') { e.preventDefault(); const c = get(st.sel) || mainAt(t); if (c) { st.sel = c.id; updateActs(); $('split').click(); } }
    return;
  }
  if (e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
  else if (k === 's') $('split').click();
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(e.shiftKey); }
  else if (e.key === 'Home') { e.preventDefault(); $('toStart').click(); }
  else if (e.key === 'End') { e.preventDefault(); $('toEnd').click(); }
  else if (e.key === '?') { e.preventDefault(); $('help').click(); }
  else if (k === 'g') $('guides').click();
  else if (e.key === '+' || e.key === '=') $('zin').click();
  else if (e.key === '-' || e.key === '_') $('zout').click();
  else if (e.key === '0') $('zfit').click();
  else if (k === 'j') shuttleKey(-1);
  else if (k === 'k') shuttleKey(0);
  else if (k === 'l') shuttleKey(1);
  else if (k === 'i') { commit(); st.inp = t; if (st.outp != null && st.outp <= t) st.outp = null; drawTL(); toast('In point at ' + fmtp(t)); }
  else if (k === 'o') { commit(); st.outp = t; if (st.inp != null && st.inp >= t) st.inp = null; drawTL(); toast('Out point at ' + fmtp(t)); }
  else if (k === 'x') { commit(); st.inp = null; st.outp = null; drawTL(); toast('In and out cleared'); }
  else if (k === 'm') toggleMarker();
  else if (k === 'n') $('snap') && $('snap').click();
  else if (k === 'q') rippleTrim('start');
  else if (k === 'w') rippleTrim('end');
  else if (k === 'f' && e.shiftKey) freezeFrame();
  else if (!onRange && e.key === 'ArrowUp') { e.preventDefault(); const p = editPoints().reverse().find((x) => x < t - 0.01); seek(p == null ? 0 : p); }
  else if (!onRange && e.key === 'ArrowDown') { e.preventDefault(); const p = editPoints().find((x) => x > t + 0.01); seek(p == null ? DUR : p); }
  else if (!onRange && e.key === 'ArrowLeft') { e.preventDefault(); seek(t - (e.shiftKey ? 1 : 1 / 30)); }
  else if (!onRange && e.key === 'ArrowRight') { e.preventDefault(); seek(t + (e.shiftKey ? 1 : 1 / 30)); }
});
/* Space is taken by the editor, so a focused button must not also click when the key is released */
addEventListener('keyup', (e) => {
  if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !e.target.isContentEditable && !tourEl) e.preventDefault();
});
addEventListener('beforeunload', (e) => { if (st.clips.length && !st.saved) { autosaveNow(); e.preventDefault(); e.returnValue = ''; } });
$('pname').addEventListener('input', (e) => { st.name = e.target.value; });

/* add files: button, drop */
$('addFirst').onclick = () => $('file').click();
$('file').onchange = (e) => { handleFiles(e.target.files); e.target.value = ''; };
const stw = $('stagewrap');
['dragenter', 'dragover'].forEach((ev) => addEventListener(ev, (e) => { e.preventDefault(); stw.classList.add('dropzone'); }));
['dragleave', 'drop'].forEach((ev) => addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'drop' || e.relatedTarget === null) stw.classList.remove('dropzone'); }));
addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); });

/* ------------------------------------------------------------------ toolbar and panels */
const I = {
  add: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', text: '<svg viewBox="0 0 24 24"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  filt: '<svg viewBox="0 0 24 24"><circle cx="9" cy="10" r="6"/><circle cx="15" cy="10" r="6"/><circle cx="12" cy="15" r="6"/></svg>',
  adj: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  speed: '<svg viewBox="0 0 24 24"><path d="M12 14l4-4"/><path d="M4 18a9 9 0 1 1 16 0"/></svg>',
  size: '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M3 8v8M21 8v8"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
  cap: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 11h4M13 11h4M7 15h7"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 6v12M16 6v12"/></svg>',
  anim: '<svg viewBox="0 0 24 24"><path d="m12 3 2.2 5.3L20 9.5l-4 3.8.9 5.7L12 16.5 7.1 19l.9-5.7-4-3.8 5.8-1.2z"/></svg>',
  fx: '<svg viewBox="0 0 24 24"><path d="m13 2-9 12h7l-1 8 9-12h-7z"/></svg>',
  shape: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1"/><circle cx="16.5" cy="16.5" r="5.5"/></svg>',
  paper: '<svg viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5z"/><path d="M14 3v5h5M8 13h8M8 17h5"/></svg>',
  brand: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.6-1.4-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11.5" r="1.2"/><circle cx="11" cy="7.5" r="1.2"/><circle cx="16" cy="8.5" r="1.2"/></svg>',
  tpl: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
  auto: '<svg viewBox="0 0 24 24"><path d="M5 19 19 5M15 5h4v4"/><path d="m6.5 4 .8 1.7L9 6.5l-1.7.8L6.5 9l-.8-1.7L4 6.5l1.7-.8zM17 14l.8 1.7 1.7.8-1.7.8L17 19l-.8-1.7-1.7-.8 1.7-.8z"/></svg>',
  trans: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="8" height="12" rx="1.5"/><rect x="13.5" y="6" width="8" height="12" rx="1.5"/><path d="m9 12 6 0M13 10l2 2-2 2"/></svg>',
  vfx: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/></svg>'
};
const TOOLS = [['add', 'Add', 'add'], ['auto', 'Auto edit', 'auto'], ['text', 'Text', 'text'], ['cap', 'Captions', 'cap'], ['music', 'Audio', 'music'], ['trans', 'Transitions', 'trans'], ['filt', 'Filters', 'filt'], ['adjust', 'Adjust', 'adj'], ['vfx', 'Effects', 'vfx'], ['speed', 'Speed', 'speed'], ['size', 'Canvas', 'size'], ['anim', 'Animate', 'anim'], ['shape', 'Shapes', 'shape'], ['fx', 'Motion FX', 'fx'], ['paper', 'Paper', 'paper'], ['brand', 'Brand', 'brand'], ['tpl', 'Looks', 'tpl'], ['clip', 'Clip', 'clip'], ['info', 'Details', 'info']];
function buildToolbar() {
  const has = mains().length > 0 || st.clips.length > 0;
  $('toolbar').innerHTML = TOOLS.map((x) => '<button class="tb" data-t="' + x[0] + '"' + (has || x[0] === 'add' || x[0] === 'auto' ? '' : ' disabled') + ' aria-pressed="' + (tool === x[0]) + '">' + I[x[2]] + x[1] + '</button>').join('');
}
$('toolbar').onclick = (e) => { const b = e.target.closest('.tb'); if (!b || b.disabled) return; if (b.dataset.t === 'add' && !media.size) { $('file').click(); return; } openTool(b.dataset.t); };
$('shDone').onclick = closeTool;
function closeTool() { if (isDesk()) { openTool('add'); return; } tool = null; $('app').classList.remove('open'); buildToolbar(); requestAnimationFrame(requestDraw); }

const FILTERS = [['None', 'none', '#555'], ['Warm', 'sepia(.35) saturate(1.3)', '#c1783c'], ['Cool', 'hue-rotate(160deg) saturate(1.1)', '#3c78c1'], ['Noir', 'grayscale(1) contrast(1.2)', '#222'], ['Vivid', 'saturate(1.8) contrast(1.1)', '#d6336c'], ['Fade', 'contrast(.8) brightness(1.15) saturate(.8)', '#9a9a9a'], ['Retro', 'sepia(.6) hue-rotate(-20deg) contrast(1.1)', '#8a5a2b'], ['Dreamy', 'brightness(1.1) saturate(1.2)', '#b48ead'], ['Cinema', 'contrast(1.25) saturate(.9) brightness(.9)', '#1d3f4a']];
const FONTS = [['Clean', 'Arial, Helvetica, sans-serif'], ['Impact', 'Impact, "Arial Black", sans-serif'], ['Serif', 'Georgia, "Times New Roman", serif'], ['Typewriter', '"Courier New", monospace'], ['Handwritten', '"Comic Sans MS", cursive']];
const TEXT_STYLES = { 'Bold title': { font: FONTS[1][1], bold: true, color: '#ffffff', bg: false, outline: false, size: 9 }, 'Outline': { font: FONTS[0][1], bold: true, color: '#ffffff', bg: false, outline: true, size: 8 }, 'Caption bar': { font: FONTS[0][1], bold: true, color: '#ffffff', bg: true, outline: false, size: 5 }, 'Typewriter': { font: FONTS[3][1], bold: false, color: '#ffffff', bg: false, outline: false, size: 6 }, 'Gold': { font: FONTS[2][1], bold: true, color: '#ffd23f', bg: false, outline: true, size: 8 }, 'Handwritten': { font: FONTS[4][1], bold: true, color: '#ffffff', bg: false, outline: false, size: 8 } };
function selIs(lane) { const c = get(st.sel); return c && c.lane === lane ? c : null; }
function selVis() { const c = get(st.sel); return c && isVis(c) ? c : null; }
function selAV() { const c = get(st.sel); if (!c) return null; const m = media.get(c.mid); return (c.lane === 'audio' || (isVis(c) && m && m.type === 'video')) ? c : null; }
function sl2(id, label, min, max, step, val, unit, attr) { return '<div class="row"><label>' + label + '<b>' + fmtNum(val, step) + (unit || '') + '</b></label><input type="range" ' + attr + '="' + id + '" data-u="' + (unit || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>'; }
function fmtNum(v, step) { return step < 1 ? (+v).toFixed(step < 0.1 ? 2 : 1) : Math.round(v); }
function slider(path, label, min, max, unit, val) {
  return '<div class="row"><label>' + label + '<b data-o="' + path + '">' + val + unit + '</b></label><input type="range" data-p="' + path + '" data-u="' + unit + '" min="' + min + '" max="' + max + '" value="' + val + '"></div>';
}
function tg(id, label, sub, on) { return '<div class="tog"><div>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</div><button class="sw" role="switch" id="' + id + '" aria-checked="' + (!!on) + '" aria-label="' + label + '"></button></div>'; }
function hint(msg) { return '<p class="hint">' + msg + '</p>'; }

/* ------------------------------------------------------------------ the panels added with version 1.1 */
const opt = (list, cur) => list.map((x) => '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
const pressed = (b) => ' aria-pressed="' + (!!b) + '"';
function textPanelHtml() {
  const tc = selIs('text');
  let h = '<h4>Your words</h4><div class="fld"><textarea id="txIn" placeholder="Type here" style="min-height:64px">' + (tc ? esc(tc.str) : '') + '</textarea></div>';
  h += '<button class="btn pri" id="txAdd">' + (tc ? 'Add another text at the red line' : 'Add text at the red line') + '</button><h4>Style</h4><div class="grid g2">' + Object.keys(TEXT_STYLES).map((x) => '<div class="card" data-style="' + x + '">' + x + '</div>').join('') + '</div>';
  if (tc) {
    h += '<h4>This text</h4>' + slider('size', 'Size', 2, 20, '', tc.size) + slider('x', 'Left and right', 0, 100, '%', tc.x) + slider('y', 'Up and down', 0, 100, '%', tc.y);
    h += '<div class="fld"><label for="txFont">Font</label><select id="txFont">' + FONTS.map((f) => '<option value="' + esc(f[1]) + '"' + (f[1] === tc.font ? ' selected' : '') + '>' + f[0] + '</option>').join('') + '</select></div>';
    h += '<div class="fld"><label for="txColor">Colour</label><input type="color" id="txColor" value="' + tc.color + '" style="height:44px;padding:3px"></div>' + tg('txBg', 'Dark box behind text', '', tc.bg) + tg('txOut', 'Outline', '', tc.outline) + tg('txBold', 'Bold', '', tc.bold);
    h += sl2('sp', 'Letter spacing', 0, 0.6, 0.02, tc.sp || 0, '', 'data-cp');
    h += '<h4>Coming in</h4><div class="fld"><select data-cp="tin.k" aria-label="Animation in">' + opt(TEXT_IN, (tc.tin && tc.tin.k) || 'none') + '</select></div>' + sl2('tin.d', 'Length', 0.1, 2, 0.1, (tc.tin && tc.tin.d) || 0.5, ' s', 'data-cp');
    h += '<h4>Going out</h4><div class="fld"><select data-cp="tout.k" aria-label="Animation out">' + opt(TEXT_OUT, (tc.tout && tc.tout.k) || 'none') + '</select></div>' + sl2('tout.d', 'Length', 0.1, 2, 0.1, (tc.tout && tc.tout.d) || 0.5, ' s', 'data-cp');
  } else h += hint('Tap a text bar on the timeline to change it.');
  h += '<h4>Title templates</h4><div class="grid g2">' + TEXT_TEMPLATES.map((x) => '<div class="card" data-act="ttpl:' + x.id + '">' + x.name + '</div>').join('') + '</div>' + hint('Added at the red line. Change the words in each text after.');
  return h;
}
function musicPanelHtml() {
  let h = '<button class="btn pri" id="pickAudio">' + I.music + 'Add music from this device</button><button class="btn" id="rec">Record voiceover</button><p class="hint" id="recMsg">Sound is added at the red line. Free music is not included, so use a track you have the rights to.</p>';
  const c = selAV();
  if (!c) return h + hint('Tap a clip with sound on the timeline to change its volume, fades and clean up.');
  const m = media.get(c.mid);
  h += '<h4>Volume</h4>' + slider('vol', 'Volume', 0, 200, '%', c.vol) + '<div class="chips"><span class="chip" data-vol="0">Mute</span><span class="chip" data-vol="100">Normal</span><span class="chip" data-vol="150">Louder</span></div>' + hint('To change the volume over time, use the keyframe button next to Volume in Properties.');
  h += sl2('fi', 'Fade in', 0, 5, 0.1, c.fi || 0, ' s', 'data-cp') + sl2('fo', 'Fade out', 0, 5, 0.1, c.fo || 0, ' s', 'data-cp');
  h += '<h4>Clean up</h4>' + tg('t_enh', 'Clear voice', 'Takes out rumble, lifts the voice and evens the level', c.enh);
  h += sl2('den', 'Reduce background noise', 0, 100, 1, c.den || 0, '%', 'data-cp') + hint('Noise reduction is applied when you export. Clear voice works in the preview too.');
  h += '<button class="btn" data-clipa="sil">Remove silent pauses</button>';
  if (c.lane === 'audio') {
    h += '<h4>Music under speech</h4>' + tg('t_duck', 'Lower the music when someone talks', 'Uses the speech in your videos and voiceovers', c.duck);
    if (c.duck) h += sl2('duckLvl', 'Music level while talking', 5, 80, 1, c.duckLvl == null ? 25 : c.duckLvl, '%', 'data-cp');
    h += '<h4>Beats</h4>';
    if (m && m.beats) h += hint('About ' + Math.round(m.beats.bpm) + ' beats a minute, ' + m.beats.beats.length + ' beats found. They show as ticks on the clip and the timeline snaps to them.') + '<button class="btn" data-act="beatmarks">Add a marker on every beat</button><button class="btn" data-act="beatcut">Cut the main video on the beats</button>';
    else h += '<button class="btn" data-act="beats">Find the beats</button>' + hint('Finds the rhythm of the song on this device, so cuts can land on the beat.');
  }
  return h;
}
function filtPanelHtml(v) {
  if (!v) return hint('Tap a video or photo on the timeline first.');
  let h = '<h4>Film looks</h4><div class="grid">' + LOOKS.map((L) => '<div class="card" data-act="look:' + L.id + '"' + pressed((v.look || 'none') === L.id) + ' style="background:linear-gradient(135deg,' + L.sw + ',#222);min-height:62px">' + L.name + '</div>').join('') + '</div>';
  if (v.look && v.look !== 'none') h += sl2('lookAmt', 'Strength', 0, 100, 1, v.lookAmt == null ? 100 : v.lookAmt, '%', 'data-cp');
  if (!glAvailable()) h += hint('This browser has no WebGL2, so looks are shown in a simpler way.');
  h += '<h4>Quick filters</h4><div class="grid">' + FILTERS.map((f, i) => '<div class="card" data-filter="' + i + '" aria-pressed="' + (v.filter === f[1]) + '" style="background:linear-gradient(135deg,' + f[2] + ',#222);min-height:56px">' + f[0] + '</div>').join('') + '</div>';
  h += '<h4>LUT file</h4>';
  if (v.lut && lutStore[v.lut]) h += '<p class="hint">Using ' + esc(lutStore[v.lut].name) + '</p>' + sl2('lutAmt', 'Strength', 0, 100, 1, v.lutAmt == null ? 100 : v.lutAmt, '%', 'data-cp') + '<button class="btn" data-act="lutoff">Remove the LUT</button>';
  h += '<button class="btn" data-act="lut">Load a .cube LUT</button>';
  h += '<button class="btn" data-act="lookall">Use this look on every clip</button>';
  return h;
}
function adjustPanelHtml(v) {
  if (!v) return hint('Tap a video or photo on the timeline first.');
  const a = v.adj || (v.adj = { ...ADJ0 });
  return '<h4>Light</h4>' + slider('adj.exp', 'Exposure', -100, 100, '', a.exp || 0) + slider('adj.bri', 'Brightness', 40, 200, '%', a.bri) + slider('adj.con', 'Contrast', 40, 200, '%', a.con) +
    slider('adj.hi', 'Highlights', -100, 100, '', a.hi || 0) + slider('adj.sh', 'Shadows', -100, 100, '', a.sh || 0) +
    '<h4>Colour</h4>' + slider('adj.sat', 'Saturation', 0, 250, '%', a.sat) + slider('adj.temp', 'Temperature', -100, 100, '', a.temp) + slider('adj.tint', 'Tint', -100, 100, '', a.tint || 0) +
    '<h4>Finish</h4>' + slider('adj.fade', 'Faded film', 0, 100, '%', a.fade || 0) + slider('adj.vig', 'Vignette', 0, 100, '%', a.vig) + slider('adj.zoom', 'Zoom', 100, 250, '%', a.zoom) +
    '<button class="btn" id="resetAdj">Reset</button><button class="btn" data-act="adjall">Copy these settings to every clip</button>';
}
function speedPanelHtml(v) {
  if (!v) return hint('Tap a video on the timeline first.');
  if (media.get(v.mid) && media.get(v.mid).type === 'image') return hint('Photos have no speed. Drag the ends of the clip to make it longer or shorter.') + '<button class="btn" data-act="freeze">Freeze frame at the red line</button>';
  let h = '<div class="row"><label>Speed<b id="spv">' + v.speed.toFixed(2).replace(/\.?0+$/, '') + 'x</b></label><input type="range" id="spd" min="0.1" max="8" step="0.05" value="' + v.speed + '"></div><div class="chips"><span class="chip" data-speed="0.5">Slow</span><span class="chip" data-speed="1">Normal</span><span class="chip" data-speed="2">Fast</span><span class="chip" data-speed="4">Very fast</span></div>';
  h += tg('t_rev', 'Play backwards', 'The picture and the sound run in reverse', v.rev);
  h += '<h4>Speed curve</h4><div class="grid g2">' + RAMPS.map((r) => '<div class="card" data-act="ramp:' + r.id + '"' + pressed((v.ramp || 'none') === r.id) + '>' + rampSvg(r) + '<span>' + r.name + '</span></div>').join('') + '</div>';
  h += hint('A curve speeds the clip up and slows it down over its length. The clip gets longer or shorter to fit.');
  h += '<h4>Hold a moment</h4><button class="btn" data-act="freeze">Freeze frame at the red line</button>' + hint('Shortcut: Shift and F.');
  return h;
}
function rampSvg(r) {
  if (!r.pts) return '<svg viewBox="0 0 60 22" class="rs"><path d="M2 11h56"/></svg>';
  const y = (k) => 20 - Math.min(18, Math.log2(k * 4) / Math.log2(20) * 18);
  return '<svg viewBox="0 0 60 22" class="rs"><path d="' + r.pts.map((p, i) => (i ? 'L' : 'M') + (2 + p[0] * 56).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ') + '"/></svg>';
}
function sizePanelHtml() {
  return hint('Pick where the video will be shown.') + '<div class="grid g2" id="sizes">' + [['16/9', 'YouTube', '16:9'], ['9/16', 'TikTok, Reels', '9:16'], ['1/1', 'Square', '1:1'], ['4/5', 'Instagram post', '4:5']].map((r) => '<div class="card" data-r="' + r[0] + '" aria-pressed="' + (st.ratio === r[0]) + '">' + r[1] + '<br><small>' + r[2] + '</small></div>').join('') + '</div><h4>When the video does not fill the screen</h4><div class="grid g2" id="fits">' + [['blur', 'Blurred sides'], ['black', 'Black bars'], ['fill', 'Fill and crop']].map((f) => '<div class="card" data-fit="' + f[0] + '" aria-pressed="' + (st.fit === f[0]) + '">' + f[1] + '</div>').join('') + '</div>' +
    (st.fit === 'blur' ? '<h4>Background</h4><div class="chips">' + [['blur', 'Blurred picture'], ['#000000', 'Black'], ['#ffffff', 'White'], ['#1d3557', 'Navy'], ['#ffd23f', 'Yellow']].map((b) => '<span class="chip" data-act="bg:' + b[0] + '"' + pressed((st.bg || 'blur') === b[0]) + '>' + b[1] + '</span>').join('') + '</div>' : '');
}
function transTarget() {
  const c = get(st.sel);
  if (c && c.lane === 'main') { const p = prevMain(c); return p ? c : nextMain(c); }
  const at = mainAt(t); if (!at) return null;
  const n = nextMain(at), mid = at.s + cdur(at) / 2;
  return t > mid && n ? n : (prevMain(at) ? at : n);
}
function transPanelHtml() {
  const c = transTarget();
  if (!c) return hint('Add at least two clips to the main track. A transition goes on the cut between them.');
  const p = prevMain(c), m = media.get(c.mid), pm = media.get(p.mid);
  let h = '<p class="hint">Between <b>' + esc(pm ? pm.name : 'clip') + '</b> and <b>' + esc(m ? m.name : 'clip') + '</b> at ' + fmtp(c.s) + '. Tap a cut on the timeline to choose another.</p>';
  h += '<div class="grid">' + TRANSITIONS.map((x) => '<div class="card trc" data-act="tr:' + x[0] + '"' + pressed(trId(c.tr) === x[0]) + '><i class="tri ' + x[0] + '"></i>' + x[1] + '</div>').join('') + '</div>';
  if (trId(c.tr) !== 'none') h += sl2('trd', 'Length', 0.1, 2, 0.05, c.trd || (isTwoSided(c.tr) ? TR_DEFAULT : TR_D), ' s', 'data-cpt');
  h += '<h4>Every cut</h4><div class="grid g2"><button class="btn" data-act="trall">Use this on every cut</button><button class="btn" data-act="trrand">Mix them up</button></div><button class="btn" data-act="trnone">Remove all transitions</button>';
  h += hint('A transition is centred on the cut, so the video keeps its length. Where a clip has no more picture past its end, its last picture is held.');
  return h;
}
function vfxPanelHtml(v) {
  if (!v) return hint('Tap a video or photo on the timeline (main track or picture in picture) first.');
  let h = '<h4>Effects</h4><div class="grid">' + VFX.map((f) => '<div class="card" data-act="vfx:' + f.id + '"' + pressed((v.vfx || []).some((x) => x.id === f.id)) + '>' + f.name + '</div>').join('') + '</div>';
  for (const f of v.vfx || []) { const d = VFX.find((x) => x.id === f.id); if (d && !['mirror', 'invert'].includes(f.id)) h += sl2(f.id, d.name, 0, 100, 1, f.a == null ? 50 : f.a, '%', 'data-vfxa'); }
  const k = v.key || {};
  h += '<h4>Green screen</h4>' + tg('t_key', 'Remove a background colour', 'For green or blue screen footage', k.on);
  if (k.on) {
    h += '<div class="fld"><label>Colour to remove</label><div style="display:flex;gap:8px"><input type="color" data-cp="key.col" value="' + (k.col || '#00ff00') + '" style="height:44px;padding:3px;flex:1"><button class="btn" data-act="keypick" style="width:auto;margin:0">Pick from the video</button></div></div>';
    h += sl2('key.sim', 'Strength', 1, 100, 1, k.sim == null ? 40 : k.sim, '', 'data-cp') + sl2('key.smooth', 'Soft edge', 0, 60, 1, k.smooth == null ? 10 : k.smooth, '', 'data-cp') + sl2('key.spill', 'Remove green glow', 0, 100, 1, k.spill == null ? 50 : k.spill, '%', 'data-cp');
    if (v.lane === 'main') h += hint('Put the footage on a picture in picture track over a background to see through it.');
  }
  const mk = v.mask || {};
  h += '<h4>Mask</h4><div class="chips">' + [['none', 'None'], ['rect', 'Rectangle'], ['circle', 'Circle']].map((x) => '<span class="chip" data-act="mask:' + x[0] + '"' + pressed((mk.type || 'none') === x[0]) + '>' + x[1] + '</span>').join('') + '</div>';
  if (mk.type && mk.type !== 'none') {
    h += sl2('mask.x', 'Left and right', 0, 100, 1, mk.x == null ? 50 : mk.x, '%', 'data-cp') + sl2('mask.y', 'Up and down', 0, 100, 1, mk.y == null ? 50 : mk.y, '%', 'data-cp') +
      sl2('mask.w', 'Width', 2, 150, 1, mk.w == null ? 60 : mk.w, '%', 'data-cp') + sl2('mask.h', 'Height', 2, 150, 1, mk.h == null ? 60 : mk.h, '%', 'data-cp') +
      sl2('mask.feather', 'Soft edge', 0, 100, 1, mk.feather || 0, '%', 'data-cp') + (mk.type === 'rect' ? sl2('mask.round', 'Round corners', 0, 100, 1, mk.round || 0, '%', 'data-cp') : '') + tg('t_minv', 'Invert the mask', 'Show the outside instead', mk.inv);
  }
  const cr = v.crop || {};
  h += '<h4>Crop</h4>' + sl2('crop.l', 'Left', 0, 45, 1, cr.l || 0, '%', 'data-cp') + sl2('crop.r', 'Right', 0, 45, 1, cr.r || 0, '%', 'data-cp') + sl2('crop.t', 'Top', 0, 45, 1, cr.t || 0, '%', 'data-cp') + sl2('crop.b', 'Bottom', 0, 45, 1, cr.b || 0, '%', 'data-cp');
  h += '<div class="chips"><span class="chip" data-clipa="rot">Rotate 90 degrees</span><span class="chip" data-clipa="fx"' + pressed(v.fx) + '>Flip left and right</span><span class="chip" data-clipa="fy"' + pressed(v.fy) + '>Flip up and down</span><span class="chip" data-act="cropreset">Reset crop</span></div>';
  h += '<h4>Blend</h4><div class="fld"><select data-cp="blend" aria-label="Blend mode">' + opt(BLEND_MODES.map((b) => [b.id, b.name]), v.blend || 'source-over') + '</select></div>';
  h += hint('Blend modes mix a picture in picture clip with what is under it.');
  return h;
}

/* ---------- auto edit panel */
const autoOpts = { style: 'highlights', target: 30, ratio: '', title: '', captions: true, music: '', skip: new Set() };
let autoJob = null;
function autoPanelHtml() {
  const vids = [...media.values()].filter((m) => m.type !== 'audio' && m.file);
  const songs = [...media.values()].filter((m) => m.type === 'audio');
  let h = hint('Give it your clips and a song. It picks the best moments, removes pauses, cuts on the beat, adds transitions, a title and captions. Everything happens on this device, with no internet needed.');
  h += '<h4>Clips (' + vids.filter((m) => !autoOpts.skip.has(m.id)).length + ' of ' + vids.length + ')</h4>';
  if (vids.length) h += '<div class="alist">' + vids.map((m) => '<label class="aitem"><input type="checkbox" data-act="ause:' + m.id + '"' + (autoOpts.skip.has(m.id) ? '' : ' checked') + '><span class="at" style="' + (m.thumb ? 'background-image:url(' + m.thumb + ')' : '') + '"></span><span>' + esc(m.name) + '<small>' + (m.type === 'image' ? 'photo' : fmt(m.dur) + (m.ana ? ', measured' : m.anaP ? ', measuring' : '')) + '</small></span></label>').join('') + '</div>';
  h += '<button class="btn" id="pick">' + I.add + 'Add clips</button>';
  h += '<h4>Music</h4><div class="fld"><select id="autoMusic" aria-label="Music"><option value="">No music</option>' + songs.map((m) => '<option value="' + m.id + '"' + (autoOpts.music === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select></div><button class="btn" id="pickAudio">' + I.music + 'Add a song</button>';
  h += '<h4>Style</h4><div class="grid g2">' + AUTO_STYLES.map((x) => '<div class="card ast" data-act="astyle:' + x.id + '"' + pressed(autoOpts.style === x.id) + '><b>' + x.name + '</b><small>' + x.note + '</small></div>').join('') + '</div>';
  h += '<h4>Length</h4><div class="chips">' + [[0, 'Automatic'], [15, '15 s'], [30, '30 s'], [60, '1 min'], [120, '2 min']].map((x) => '<span class="chip" data-act="alen:' + x[0] + '"' + pressed(autoOpts.target === x[0]) + '>' + x[1] + '</span>').join('') + '</div>';
  h += '<h4>Shape</h4><div class="chips">' + [['', 'Keep'], ['9/16', '9:16'], ['16/9', '16:9'], ['1/1', '1:1'], ['4/5', '4:5']].map((x) => '<span class="chip" data-act="aratio:' + x[0] + '"' + pressed(autoOpts.ratio === x[0]) + '>' + x[1] + '</span>').join('') + '</div>';
  h += '<div class="fld"><label for="autoTitle">Title (optional)</label><input id="autoTitle" value="' + esc(autoOpts.title) + '" placeholder="Summer in Lagos"></div>';
  h += tg('t_acap', 'Add captions', 'When there is speech. Uses the speech model on this device.', autoOpts.captions);
  h += autoJob ? '<div id="autoProg"><div class="bar"><span id="autoBar" style="width:' + Math.round((autoJob.frac || 0) * 100) + '%"></span></div><p class="hint" id="autoMsg">' + esc(autoJob.msg || 'Working...') + '</p><button class="btn" data-act="autostop">Stop</button></div>'
    : '<button class="btn pri" data-act="autorun"' + (vids.length ? '' : ' disabled') + '>' + I.auto + 'Make my video</button>';
  h += hint('Auto edit replaces what is on the timeline now. Undo brings it back.');
  h += '<h4>Offline</h4><p class="hint" id="offlineMsg">' + offlineStatus() + '</p><button class="btn" data-act="offline">Keep everything for offline use</button>';
  return h;
}
function openTool(k) {
  tool = k; $('app').classList.add('open'); buildToolbar();
  const T = { add: 'Media', auto: 'Auto edit', text: 'Text', cap: 'Captions', music: 'Audio', trans: 'Transitions', filt: 'Filters and looks', adjust: 'Adjust colour', vfx: 'Effects', speed: 'Speed', size: 'Canvas', anim: 'Animate', fx: 'Motion effects', shape: 'Shapes', paper: 'Paper', brand: 'Brand kit', tpl: 'Looks', clip: 'Clip', info: 'Video details' };
  $('shTitle').textContent = T[k];
  let h = '';
  const v = selVis();
  if (k === 'add') {
    h = '<button class="btn pri" id="pick">' + I.add + 'Add from this device</button><p class="hint">Videos, photos and music. They stay on this device.</p>';
    const list = [...media.values()];
    if (list.length) {
      h += '<h4>Your files</h4><div class="lib">' + list.map((m) => '<div class="thumb" draggable="true" data-use="' + m.id + '" title="Click to add to the end. Drag onto a track to place it." style="' + (m.thumb ? 'background-image:url(' + m.thumb + ')' : '') + '"><span class="k">' + m.type + '</span><span>' + esc(m.name.length > 14 ? m.name.slice(0, 12) + '..' : m.name) + '</span>' + (m.type !== 'audio' ? '<button class="ovb" data-useov="' + m.id + '" title="Add as picture in picture at the red line">PiP</button>' : '') + '</div>').join('') + '</div>' +
        hint('Click a file to add it to the end of the video. Drag it onto a track to place it, or press PiP to put it over the video at the red line.');
    }
    h += '<h4>Project</h4><div class="grid g2"><button class="btn" data-proj="open">Open project</button><button class="btn" data-proj="save"' + (st.clips.length ? '' : ' disabled') + '>Save project</button></div>' + hint('A project file keeps your timeline. Your videos stay where they are; when you open it, pick the same files again.');
    h += '<h4>Record</h4><a class="btn" href="/tools/screen-recorder/" target="_blank" rel="noopener">Record your screen first</a>';
  }
  if (k === 'text') h = textPanelHtml();
  if (k === 'cap') h = capPanelHtml();
  if (k === 'clip') h = clipPanelHtml();
  if (k === 'anim') h = animPanel({ clip: get(st.sel), presets: ACTION_PRESETS });
  if (k === 'fx') h = fxPanel({ clip: get(st.sel), cutout: cutoutState });
  if (k === 'shape') h = shapePanel({ clip: get(st.sel) });
  if (k === 'paper') h = paperPanel({ clip: get(st.sel) });
  if (k === 'brand') h = brandPanel({ brand });
  if (k === 'tpl') h = templatesPanel({});
  if (k === 'music') h = musicPanelHtml();
  if (k === 'filt') h = filtPanelHtml(v);
  if (k === 'adjust') h = adjustPanelHtml(v);
  if (k === 'speed') h = speedPanelHtml(v);
  if (k === 'size') h = sizePanelHtml();
  if (k === 'auto') h = autoPanelHtml();
  if (k === 'trans') h = transPanelHtml();
  if (k === 'vfx') h = vfxPanelHtml(v);
  if (k === 'info') {
    const M = st.meta;
    h = hint('Saved inside the video file, so players and websites can read it.') +
      fld('m_title', 'Title', 'title', 'Summer trip 2026') + '<div class="fld"><label for="m_desc">Description</label><textarea id="m_desc" data-m="desc" placeholder="What is this video about?">' + esc(M.desc) + '</textarea></div>' +
      fld('m_author', 'Made by', 'author', 'Your name') + fld('m_copy', 'Copyright', 'copy', '2026 Your name') + fld('m_tags', 'Tags', 'tags', 'travel, beach, vlog') + fld('m_date', 'Date', 'date', '', 'date') + fld('m_place', 'Place', 'place', 'Lagos, Nigeria') +
      '<h4>Cover picture</h4><div class="row"><label>Frame used as the cover<b id="o_cover">' + fmt(M.cover) + '</b></label><input type="range" id="cover" min="0" max="' + Math.max(1, Math.floor(DUR)) + '" value="' + M.cover + '"></div>' +
      tg('strip', 'Remove private details from the original', 'Camera model and GPS location are not copied', M.strip) +
      '<p class="hint" style="margin-top:10px">Title, description, made by and date are standard fields. Copyright, tags and place are saved together in the comment field, because MP4 has no separate field for them.</p>' +
      '<h4>Found in your first video</h4><div class="orig" id="orig">Reading...</div>';
    setTimeout(fillOrig, 0);
  }
  $('shBody').innerHTML = h;
  if (k === 'cap') paintCapThumbs();
  requestAnimationFrame(requestDraw);
}
function fld(id, label, key, ph, type) { return '<div class="fld"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" data-m="' + key + '" value="' + esc(st.meta[key]) + '" placeholder="' + esc(ph) + '"></div>'; }
async function fillOrig() {
  const box = $('orig'); if (!box) return;
  const m = mains().map((c) => media.get(c.mid)).find((x) => x && x.type === 'video') || mains().map((c) => media.get(c.mid))[0];
  if (!m) { box.textContent = 'Nothing added yet.'; return; }
  const rows = [['File', m.name], ['Size', size(m.file.size)], ['Picture', m.w + ' x ' + m.h], ['Length', fmt(m.dur)], ['Last changed', new Date(m.file.lastModified).toLocaleDateString()]];
  try {
    const mb = await import(MB); const input = new mb.Input({ source: new mb.BlobSource(m.file), formats: mb.ALL_FORMATS });
    const tags = await input.getMetadataTags();
    if (tags.title) rows.push(['Title', tags.title]); if (tags.date) rows.push(['Recorded', tags.date.toLocaleDateString()]);
    const raw = tags.raw || {}; const loc = raw['com.apple.quicktime.location.ISO6709'] || raw['©xyz'];
    if (loc) rows.push(['Place (GPS)', 'Found, ' + (st.meta.strip ? 'will be removed' : 'will be kept')]);
    const mk = raw['com.apple.quicktime.make'] || raw['©mak'], md = raw['com.apple.quicktime.model'] || raw['©mod'];
    if (mk || md) rows.push(['Camera', [mk, md].filter(Boolean).join(' ')]);
    input.dispose && input.dispose();
  } catch (e) { /* no readable tags */ }
  box.innerHTML = rows.map((r) => '<div><span>' + esc(r[0]) + '</span>' + esc(String(r[1])) + '</div>').join('');
}
function setPath(c, path, val) { const p = path.split('.'); let o = c; while (p.length > 1) o = o[p.shift()]; o[p[0]] = val; }
function getTarget() { return get(st.sel); }

$('shBody').addEventListener('pointerdown', (e) => { if (e.target.matches('input[type=range],input[type=color]')) commit(); });
$('shBody').addEventListener('input', (e) => {
  const el = e.target;
  /* the new tools */
  if (el.dataset.actdur || el.dataset.actdelay || el.dataset.actfrom || el.dataset.actto) {
    const c = selClip(); if (!c) return;
    const id = el.dataset.actdur || el.dataset.actdelay || el.dataset.actfrom || el.dataset.actto;
    const a = actOf(c, id); if (!a) return;
    const v = +el.value;
    if (el.dataset.actdur) a.dur = v;
    else if (el.dataset.actdelay) a.delay = v;
    else if (el.dataset.actfrom) actSet(a, 'from', el.dataset.part || 'x', v);
    else actSet(a, 'to', el.dataset.part || 'x', v);
    const lab = el.parentNode.querySelector('b');
    if (lab) lab.textContent = el.dataset.part === 'num' ? v.toFixed(2) : v;
    requestDraw();
    return;
  }
  if (el.dataset.txopt) {
    const c = selClip(); if (!c) return;
    if (!c.txf) c.txf = { fx: 'none', unit: 'letter', opts: {} };
    if (!c.txf.opts) c.txf.opts = {};
    c.txf.opts[el.dataset.txopt] = el.type === 'checkbox' ? el.checked : (el.type === 'range' ? +el.value : el.value);
    const lab = el.parentNode && el.parentNode.querySelector('b');
    if (lab) lab.textContent = el.value;
    requestDraw();
    return;
  }
  if (el.dataset.shapep || el.dataset.paperp || el.dataset.magp || el.dataset.matchp || el.dataset.foldp) {
    const c = selClip(); if (!c) return;
    const v = +el.value;
    if (el.dataset.shapep) { c[el.dataset.shapep] = v; }
    else if (el.dataset.paperp) { if (c.paper) c.paper[el.dataset.paperp] = v; }
    else if (el.dataset.magp) { if (c.magazine) c.magazine[el.dataset.magp] = v; }
    else if (el.dataset.matchp) { if (c.match) c.match[el.dataset.matchp] = v; }
    else if (el.dataset.foldp) { if (c.fold) c.fold[el.dataset.foldp] = v; }
    const lab = el.parentNode.querySelector('b');
    if (lab) {
      const pct = (el.dataset.paperp || el.dataset.matchp) ? Math.round(v * 100) + '%' : v;
      lab.textContent = pct;
    }
    requestDraw();
    return;
  }
  if (el.dataset.cutsize) { if (cutoutState) cutoutState.size = +el.value; const b = el.parentNode.querySelector('b'); if (b) b.textContent = el.value + ' px'; return; }
  if (el.dataset.cutsoften) { if (cutoutState) cutoutState.soften = +el.value; const b = el.parentNode.querySelector('b'); if (b) b.textContent = el.value + ' px'; return; }
  if (el.dataset.shapecolor) { const c = selClip(); if (c) { c.color = el.value; requestDraw(); } return; }
  if (el.dataset.cstr) { const c = get(el.dataset.cstr); if (c) { c.str = el.value; if (c.words && c.words.length !== c.str.split(/\s+/).filter(Boolean).length) c.words = null; clearTimeout(drawTL.h); drawTL.h = setTimeout(drawTL, 250); requestDraw(); } return; }
  if (el.dataset.cs) { st.cap[el.dataset.cs] = +el.value; const b = el.parentNode.querySelector('b'); if (b) b.textContent = el.value + (el.dataset.u || ''); requestDraw(); return; }
  if (el.dataset.p) {
    const c = getTarget(); if (!c) return; const val = +el.value; setPath(c, el.dataset.p, val);
    const o = $('shBody').querySelector('[data-o="' + el.dataset.p + '"]'); if (o) o.textContent = val + (el.dataset.u || '');
    if (c.lane === 'text' || c.lane === 'cap') drawTL(); requestDraw(); return;
  }
  if (el.id === 'spd') { const c = selVis(); if (!c) return; c.speed = +el.value; $('spv').textContent = (+el.value).toFixed(2).replace(/\.?0+$/, '') + 'x'; layout(); drawTL(); requestDraw(); updateActs(); return; }
  if (el.dataset.m) { st.meta[el.dataset.m] = el.value; return; }
  if (el.id === 'cover') { st.meta.cover = +el.value; $('o_cover').textContent = fmt(+el.value); seek(+el.value); return; }
  if (el.id === 'txIn') { const c = selIs('text'); if (c) { c.str = el.value; drawTL(); requestDraw(); } return; }
  if (el.id === 'txColor') { const c = selIs('text'); if (c) { c.color = el.value; requestDraw(); } }
});
$('shBody').addEventListener('change', (e) => {
  /* the new tools */
  if (e.target.dataset.actease) {
    const c = selClip(); const a = actOf(c, e.target.dataset.actease);
    if (a) {
      commit();
      const v = e.target.value;
      a.ease = v === 'custom' ? (a.ease && typeof a.ease === 'object' ? a.ease : { bezier: [0.25, 0.1, 0.25, 1] }) : (v === 'spring' ? { spring: { stiffness: 170, damping: 16 } } : v);
      repaint();
    }
    return;
  }
  if (e.target.dataset.txfx || e.target.dataset.txunit) {
    const c = selClip(); if (!c) return;
    commit();
    if (!c.txf) c.txf = { fx: 'none', unit: 'letter', opts: {} };
    if (e.target.dataset.txfx) c.txf.fx = e.target.value;
    if (e.target.dataset.txunit) c.txf.unit = e.target.value;
    repaint();
    return;
  }
  if (e.target.dataset.fxsel || e.target.dataset.fxunit) {
    const c = selClip(); if (!c) return;
    commit();
    if (!c.txf) c.txf = { fx: 'none', unit: 'letter', opts: {} };
    if (e.target.dataset.fxsel) c.txf.fx = e.target.value;
    if (e.target.dataset.fxunit) c.txf.unit = e.target.value;
    repaint();
    return;
  }
  if (e.target.dataset.shapefill || e.target.dataset.blend || e.target.dataset.matchstyle) {
    const c = selClip(); if (!c) return;
    commit();
    if (e.target.dataset.shapefill) {
      const type = e.target.value;
      c.fill = type === 'solid' ? null : { type, stops: type === 'radial' ? [[0, '#ffffff'], [1, '#ff5b52']] : [[0, '#ffffff'], [1, '#ff5b52']], angle: 45 };
    }
    if (e.target.dataset.blend) c.blend = e.target.value;
    if (e.target.dataset.matchstyle) { if (!c.match) c.match = { style: 'classic', blur: 0, glitch: 0, dark: false }; c.match.style = e.target.value; }
    repaint();
    return;
  }
  if (e.target.id === 'foldon' || e.target.id === 'mag' || e.target.id === 'matchdark') {
    const c = selClip(); if (!c) return;
    commit();
    const on = e.target.getAttribute('aria-checked') !== 'true';
    e.target.setAttribute('aria-checked', on);
    if (e.target.id === 'foldon') c.fold = on ? { panels: 4, angle: 34 } : null;
    if (e.target.id === 'mag') c.magazine = on ? { turn: 7, jitter: 5 } : null;
    if (e.target.id === 'matchdark') { if (!c.match) c.match = { style: 'classic', blur: 0, glitch: 0, dark: false }; c.match.dark = on; }
    repaint();
    return;
  }
  if (e.target.id === 'capLang') capLang = e.target.value;
  if (e.target.id === 'txFont') { const c = selIs('text'); if (c) { commit(); c.font = e.target.value; requestDraw(); } }
});
$('shBody').addEventListener('focusin', (e) => { if (e.target.id === 'txIn' || e.target.dataset.m || e.target.dataset.cstr) commit(); });
$('shBody').addEventListener('click', (e) => {
  let el;
  if (capClick(e)) return;
  /* the new tools */
  if ((el = e.target.closest('[data-addact]'))) { addAction(el.dataset.addact); return; }
  if ((el = e.target.closest('[data-actdel]'))) {
    const c = selClip(); const a = actOf(c, el.dataset.actdel);
    if (c && a) { commit(); c.actions = c.actions.filter((x) => x.id !== a.id); repaint(); }
    return;
  }
  if ((el = e.target.closest('[data-preset]'))) { applyPreset(el.dataset.preset); return; }
  if (e.target.closest('[data-animcopy]')) { copyAnimation(); return; }
  if (e.target.closest('[data-animpaste]')) { pasteAnimation(); return; }
  if ((el = e.target.closest('[data-pathclear]'))) {
    const c = selClip(); const a = actOf(c, el.dataset.pathclear);
    if (a) { commit(); a.points = [[0, 0], [0, 0]]; repaint(); }
    return;
  }
  if ((el = e.target.closest('[data-shape]'))) {
    const c = selClip();
    if (c && c.lane === 'shape') { commit(); c.shape = el.dataset.shape; repaint(); }
    else addShapeClip(el.dataset.shape);
    return;
  }
  if (e.target.closest('[data-uploadsvg]')) {
    pickFile('.svg,image/svg+xml').then((f) => {
      if (!f) return;
      f.text().then((txt) => {
        const c = addShapeClip('svg', { svg: txt, svgName: f.name });
        svgImage(txt).then((img) => { c.svgImg = img; repaint(); toast('Drawing added'); });
      });
    });
    return;
  }
  if ((el = e.target.closest('[data-paper]'))) {
    const c = selClip();
    if (!c) { toast('Choose a picture or a text first'); return; }
    commit();
    const p = paperPreset(el.dataset.paper);
    c.paper = p ? Object.assign({ preset: el.dataset.paper }, p) : null;
    repaint();
    return;
  }
  if ((el = e.target.closest('[data-physics]'))) {
    const c = selClip();
    const kind = el.dataset.physics;
    commit();
    if (kind === 'turing') c.physics = { kind: 'turing', turing: { seed: 3 } };
    else if (kind === 'street') c.physics = { kind: 'street', street: { text: (c && c.str) || 'your words here', speed: 6 } };
    else if (kind === 'flight') c.physics = { kind: 'flight', flight: { seed: 5, duration: 6, trail: true } };
    else c.physics = { kind: 'shatter', shatter: { seed: 1, cells: 7, duration: 1.4 } };
    repaint();
    toast('Effect added');
    return;
  }
  if (e.target.closest('[data-cutout]')) { runCutout(); return; }
  if ((el = e.target.closest('[data-cutmode]'))) { cutoutState.mode = el.dataset.cutmode; repaint(); return; }
  if (e.target.closest('[data-cutredo]')) { runCutout(); return; }
  if (e.target.closest('[data-cutapply]')) { applyCutout(); return; }
  if (e.target.closest('[data-keypick]')) { pickKeyColour(); return; }
  if (e.target.closest('[data-keyapply]')) {
    const c = selClip();
    if (c && c.keyColour) applyKeyOut(c.keyColour);
    return;
  }
  if (e.target.closest('[data-brandadd]')) { saveBrandNow(); return; }
  if (e.target.closest('[data-brandfontup]')) { uploadFont(); return; }
  if ((el = e.target.closest('[data-brandcolor]'))) {
    const c = selClip();
    if (c && c.lane === 'text') { commit(); c.color = el.dataset.brandcolor; repaint(); }
    else if (c && c.lane === 'shape') { commit(); c.color = el.dataset.brandcolor; repaint(); }
    else toast('Choose a text or a shape to use this colour');
    return;
  }
  if ((el = e.target.closest('[data-brandfont]'))) { useBrandFont(el.dataset.brandfont); return; }
  if (e.target.closest('[data-brandcurve]')) {
    const c = selClip();
    const a = c && c.actions && c.actions[c.actions.length - 1];
    if (!a) { toast('Add an animation first'); return; }
    addEase(brand, a.ease && typeof a.ease === 'object' ? a.ease : { bezier: [0.25, 0.1, 0.25, 1] }, 'Curve ' + (brand.easings.length + 1));
    saveBrand(brand); repaint(); toast('Curve saved');
    return;
  }
  if ((el = e.target.closest('[data-template]'))) { applyTemplate(el.dataset.template); return; }
  if (e.target.closest('[data-templatesave]')) { saveCurrentTemplate(); return; }
  if (e.target.closest('#pick')) { $('file').click(); return; }
  if (e.target.closest('#pickAudio')) { $('file').click(); return; }
  if (e.target.closest('#rec')) { recordVoice(); return; }
  if ((el = e.target.closest('[data-use]'))) { const m = media.get(el.dataset.use); if (m) { addToTimeline(m); refresh(); toast('Added'); } return; }
  if (e.target.closest('#txAdd')) {
    commit(); const str = $('txIn').value.trim() || 'Your text';
    const c = { id: 'c' + uid++, lane: 'text', s: Math.min(t, Math.max(0, DUR - 1)), d: Math.min(4, Math.max(1, DUR - t || 4)), str, font: FONTS[0][1], bold: true, color: '#ffffff', bg: false, outline: false, size: 8, x: 50, y: 50 };
    st.clips.push(c); st.sel = c.id; refresh(); openTool('text'); return;
  }
  if ((el = e.target.closest('[data-style]'))) {
    let c = selIs('text'); if (!c) { toast('Add a text first, then pick a style'); return; }
    commit(); Object.assign(c, TEXT_STYLES[el.dataset.style]); openTool('text'); requestDraw(); return;
  }
  if ((el = e.target.closest('[data-filter]'))) { const c = selVis(); if (!c) return; commit(); c.filter = FILTERS[+el.dataset.filter][1]; openTool('filt'); requestDraw(); return; }
  if ((el = e.target.closest('[data-speed]'))) { const c = selVis(); if (!c) return; commit(); c.speed = +el.dataset.speed; layout(); drawTL(); openTool('speed'); requestDraw(); return; }
  if ((el = e.target.closest('[data-vol]'))) { const c = get(st.sel); if (!c) return; commit(); c.vol = +el.dataset.vol; openTool('music'); return; }
  if (e.target.closest('#resetAdj')) { const c = selVis(); if (!c) return; commit(); c.adj = { ...ADJ0 }; openTool('adjust'); requestDraw(); return; }
  if ((el = e.target.closest('[data-r]'))) { commit(); st.ratio = el.dataset.r; applyRatio(); openTool('size'); return; }
  if ((el = e.target.closest('[data-fit]'))) { commit(); st.fit = el.dataset.fit; openTool('size'); requestDraw(); return; }
  if ((el = e.target.closest('.sw'))) {
    const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on);
    if (el.id === 'strip') { st.meta.strip = on; fillOrig(); return; }
    const c = selIs('text'); if (c) { commit(); if (el.id === 'txBg') c.bg = on; if (el.id === 'txOut') c.outline = on; if (el.id === 'txBold') c.bold = on; requestDraw(); }
    return;
  }
  if ((el = e.target.closest('.chip')) && el.parentNode) { /* handled above */ }
});

/* ------------------------------------------------------------------ handlers for the version 1.1 panels */
function setPathC(c, path, val) {
  const p = path.split('.'); let o = c;
  while (p.length > 1) { const k = p.shift(); if (o[k] == null || typeof o[k] !== 'object') o[k] = (k === 'tin' || k === 'tout') ? { k: 'none', d: 0.5 } : {}; o = o[k]; }
  o[p[0]] = val;
}
function labelOf(el, txt) { const row = el.closest('.row'); const b = row && row.querySelector('label b'); if (b) b.textContent = txt; }
$('shBody').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.cp || el.dataset.cpt) {
    const c = el.dataset.cpt ? transTarget() : get(st.sel); if (!c) return;
    const num = el.type === 'range' || el.type === 'number';
    if (el.tagName === 'SELECT') return;           /* selects are handled on change */
    const v = num ? +el.value : el.value;
    setPathC(c, el.dataset.cp || el.dataset.cpt, v);
    if (num) labelOf(el, fmtNum(v, +el.step || 1) + (el.dataset.u || ''));
    if (el.dataset.cp === 'fi' || el.dataset.cp === 'fo' || el.dataset.cp === 'duckLvl') duckCache = null;
    requestDraw(); return;
  }
  if (el.dataset.vfxa) {
    const c = get(st.sel); if (!c || !c.vfx) return;
    const f = c.vfx.find((x) => x.id === el.dataset.vfxa); if (f) { f.a = +el.value; labelOf(el, el.value + '%'); requestDraw(); }
    return;
  }
  if (el.id === 'autoTitle') autoOpts.title = el.value;
});
$('shBody').addEventListener('change', (e) => {
  const el = e.target;
  if (el.tagName === 'SELECT' && el.dataset.cp) { const c = get(st.sel); if (!c) return; commit(); setPathC(c, el.dataset.cp, el.value); requestDraw(); return; }
  if (el.id === 'autoMusic') autoOpts.music = el.value;
});
$('shBody').addEventListener('dragstart', (e) => {
  const th = e.target.closest && e.target.closest('[data-use]'); if (!th) return;
  e.dataTransfer.setData('text/x-ve-media', th.dataset.use); e.dataTransfer.effectAllowed = 'copy';
});
$('shBody').addEventListener('click', (e) => {
  let el;
  if ((el = e.target.closest('[data-useov]'))) { e.stopPropagation(); const m = media.get(el.dataset.useov); if (m) { addToTimeline(m, 'ov'); refresh(); toast('Added as picture in picture'); } return; }
  if ((el = e.target.closest('[data-proj]'))) { if (el.dataset.proj === 'open') openProjectPicker(); else saveProject(); return; }
  if ((el = e.target.closest('.sw[id^="t_"]'))) { toggleOpt(el.id); return; }
  if ((el = e.target.closest('[data-act]'))) { const [a, ...r] = el.dataset.act.split(':'); doAct(a, r.join(':'), el); }
}, true);
function toggleOpt(id) {
  if (id === 't_acap') { autoOpts.captions = !autoOpts.captions; repaint(); return; }
  const c = get(st.sel); if (!c) return;
  commit();
  if (id === 't_enh') c.enh = !c.enh;
  else if (id === 't_duck') { c.duck = !c.duck; duckCache = null; }
  else if (id === 't_rev') { c.rev = !c.rev; layout(); drawTL(); seekMedia(t); }
  else if (id === 't_key') { c.key = Object.assign({ col: '#00ff00', sim: 40, smooth: 10, spill: 50 }, c.key); c.key.on = !c.key.on; }
  else if (id === 't_minv') { if (c.mask) c.mask.inv = !c.mask.inv; }
  repaint(); if (playing) syncMedia();
}
let pickingKey = false;
$('stage').addEventListener('pointerdown', (e) => {
  if (!pickingKey) return;
  pickingKey = false;
  const c = get(st.sel); if (!c) return;
  const was = c.key && c.key.on; if (c.key) c.key.on = false;
  draw();
  const p = stagePoint(e), d = cx.getImageData(clamp(Math.round(p.x), 0, cv.width - 1), clamp(Math.round(p.y), 0, cv.height - 1), 1, 1).data;
  commit();
  c.key = Object.assign({ sim: 40, smooth: 10, spill: 50 }, c.key, { on: true, col: '#' + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, '0')).join('') });
  void was;
  repaint(); toast('Colour picked');
});
async function doAct(a, arg, el) {
  const c = get(st.sel);
  switch (a) {
    case 'ttpl': {
      const T = TEXT_TEMPLATES.find((x) => x.id === arg); if (!T) return;
      commit();
      const s = Math.min(t, Math.max(0, DUR - 1)), d = Math.min(4, Math.max(1.5, DUR - s || 4));
      let last = null;
      for (const L of T.layers) {
        if (L.shape) last = { id: 'c' + uid++, lane: 'shape', s, d, shape: L.shapeId, w: L.w, h: L.h, x: L.x, y: L.y, color: L.color, op: L.op, rot: 0, blend: 'source-over', fill: null, tin: L.tin, tout: L.tout };
        else last = { id: 'c' + uid++, lane: 'text', s, d, str: L.str, font: L.font, bold: L.bold, color: L.color, bg: !!L.bg, outline: !!L.outline, size: L.size, x: L.x == null ? 50 : L.x, y: L.y == null ? 50 : L.y, sp: L.sp || 0, tin: L.tin, tout: L.tout };
        last.row = freeRow(last.lane, s, d);
        st.clips.push(last);
      }
      st.sel = last.id; refresh(); seek(s + 0.8); openTool('text'); toast(T.name + ' added');
      return;
    }
    case 'beats': {
      if (!c || c.lane !== 'audio') return;
      const m = media.get(c.mid); toast('Listening for the beat...');
      try { await ensureBeats(m); drawTL(); repaint(); toast('Found ' + m.beats.beats.length + ' beats'); } catch (er) { toast('The beats could not be found in this file.'); }
      return;
    }
    case 'beatmarks': {
      if (!c) return; const m = media.get(c.mid); if (!m || !m.beats) return;
      commit();
      const s = new Set(st.markers.map((x) => x.toFixed(3)));
      for (const b of m.beats.beats) if (b >= c.in && b <= c.out) { const tt = c.s + b - c.in; if (!s.has(tt.toFixed(3))) st.markers.push(tt); }
      st.markers.sort((x, y) => x - y); drawTL(); toast('Markers added on the beats');
      return;
    }
    case 'beatcut': {
      if (!c) return; const m = media.get(c.mid); if (!m || !m.beats) return;
      commit();
      let n = 0;
      for (const b of m.beats.beats) {
        if (b < c.in || b > c.out) continue;
        const tt = c.s + b - c.in, mc = mainAt(tt);
        if (mc && tt > mc.s + 0.25 && tt < mc.s + cdur(mc) - 0.25) { splitAt(mc, tt); n++; }
        if (n > 400) break;
      }
      refresh(); toast(n ? 'Cut the main video in ' + n + ' places, on the beat' : 'No beats fell inside the main video');
      return;
    }
    case 'look': if (!c) return; commit(); c.look = arg === 'none' ? null : arg; if (c.lookAmt == null) c.lookAmt = 100; repaint(); return;
    case 'lut': {
      if (!c) return;
      const f = await pickFile('.cube,text/plain'); if (!f) return;
      try {
        const cube = parseCube(await f.text()), id = 'lut' + Date.now().toString(36);
        lutStore[id] = { name: f.name, n: cube.n, data: cube.data }; registerLut(id, cube);
        commit(); c.lut = id; c.lutAmt = 100; repaint(); toast('LUT loaded');
        if (!glAvailable()) toast('This browser cannot show LUTs (no WebGL2).');
      } catch (er) { toast(er.message || 'That LUT could not be read.'); }
      return;
    }
    case 'lutoff': if (!c) return; commit(); c.lut = null; repaint(); return;
    case 'lookall': {
      if (!c) return; commit();
      for (const x of st.clips) if (isVis(x) && x !== c) { x.look = c.look; x.lookAmt = c.lookAmt; x.lut = c.lut; x.lutAmt = c.lutAmt; x.filter = c.filter; }
      repaint(); toast('Look copied to every clip'); return;
    }
    case 'adjall': {
      if (!c) return; commit();
      for (const x of st.clips) if (isVis(x) && x !== c) x.adj = Object.assign({}, c.adj, { zoom: (x.adj && x.adj.zoom) || 100 });
      repaint(); toast('Colour copied to every clip'); return;
    }
    case 'ramp': if (!c) return; commit(); c.ramp = arg === 'none' ? null : arg; refresh(); repaint(); seekMedia(t); return;
    case 'freeze': freezeFrame(); return;
    case 'bg': commit(); st.bg = arg === 'blur' ? undefined : arg; repaint(); return;
    case 'tr': {
      const x = transTarget(); if (!x) return;
      commit(); x.tr = arg; if (!x.trd) x.trd = isTwoSided(arg) ? TR_DEFAULT : TR_D;
      repaint(); drawTL();
      if (arg !== 'none') seek(Math.max(0, x.s - trHalf(x) - 0.15));
      return;
    }
    case 'trall': case 'trrand': case 'trnone': {
      const x = transTarget(); commit();
      const pool = TRANSITIONS.map((q) => q[0]).filter((q) => q !== 'none' && q !== 'blur');
      mains().forEach((m, i) => {
        if (!i) return;
        if (a === 'trnone') m.tr = 'none';
        else if (a === 'trall') { m.tr = x ? x.tr : 'cross'; m.trd = x ? x.trd : TR_DEFAULT; }
        else { m.tr = pool[(i * 7 + 3) % pool.length]; m.trd = TR_DEFAULT; }
      });
      repaint(); drawTL(); toast(a === 'trnone' ? 'Transitions removed' : 'Transitions added to every cut'); return;
    }
    case 'vfx': {
      if (!c) return; commit();
      c.vfx = c.vfx || [];
      const i = c.vfx.findIndex((x) => x.id === arg);
      if (i >= 0) c.vfx.splice(i, 1); else c.vfx.push({ id: arg, a: (VFX.find((x) => x.id === arg) || {}).def || 50 });
      repaint(); return;
    }
    case 'keypick': pickingKey = true; toast('Click the colour to remove in the preview'); return;
    case 'mask': if (!c) return; commit(); c.mask = arg === 'none' ? null : Object.assign({ x: 50, y: 50, w: 60, h: 60, feather: 10 }, c.mask, { type: arg }); repaint(); return;
    case 'cropreset': if (!c) return; commit(); c.crop = null; repaint(); return;
    case 'astyle': autoOpts.style = arg; repaint(); return;
    case 'alen': autoOpts.target = +arg; repaint(); return;
    case 'aratio': autoOpts.ratio = arg; repaint(); return;
    case 'ause': { if (autoOpts.skip.has(arg)) autoOpts.skip.delete(arg); else autoOpts.skip.add(arg); repaint(); return; }
    case 'autorun': runAutoEdit(); return;
    case 'autostop': if (autoJob) autoJob.stop = true; return;
    case 'offline': makeOffline(); return;
    default: void el;
  }
}

/* ------------------------------------------------------------------ auto edit */
async function runAutoEdit() {
  if (autoJob || exporting) return;
  const srcM = [...media.values()].filter((m) => m.type !== 'audio' && m.file && !autoOpts.skip.has(m.id));
  if (!srcM.length) { toast('Add some clips first'); return; }
  const tIn = $('autoTitle'); if (tIn) autoOpts.title = tIn.value;
  const sel = $('autoMusic'); if (sel) autoOpts.music = sel.value;
  setPlay(false);
  const job = autoJob = { msg: 'Measuring your clips...', frac: 0.02, stop: false };
  if (tool === 'auto') openTool('auto');
  const prog = (msg, f) => { job.msg = msg; job.frac = f; const b = $('autoBar'), m = $('autoMsg'); if (b) b.style.width = Math.round(f * 100) + '%'; if (m) m.textContent = msg; };
  const stopCheck = () => { if (job.stop) throw new Error('stopped'); };
  try {
    const srcs = [];
    for (let i = 0; i < srcM.length; i++) {
      const m = srcM[i];
      prog('Measuring clip ' + (i + 1) + ' of ' + srcM.length + ': movement, shots, sound...', 0.04 + 0.6 * i / srcM.length);
      if (m.type === 'video') {
        const tick = setInterval(() => prog('Measuring clip ' + (i + 1) + ' of ' + srcM.length + ' (' + Math.round((m.anaFrac || 0) * 100) + '%)', 0.04 + 0.6 * (i + (m.anaFrac || 0)) / srcM.length), 300);
        try { await Promise.all([queueAnalysis(m), ensureAudioStats(m)]); } finally { clearInterval(tick); }
      }
      stopCheck();
      srcs.push({ mid: m.id, src: m, type: m.type, dur: m.type === 'image' ? 3 : m.dur, ana: m.ana, stats: m.stats, name: m.name });
    }
    let music = null;
    const mm = autoOpts.music && media.get(autoOpts.music);
    if (mm) { prog('Finding the beats of the song...', 0.68); const b = await ensureBeats(mm).catch(() => null); music = { src: mm, mid: mm.id, dur: mm.dur, beats: b }; }
    stopCheck();
    prog('Choosing the best moments...', 0.76);
    const plan = planEdit(srcs, music, { style: autoOpts.style, target: autoOpts.target, title: autoOpts.title });
    if (!plan.main.length) throw new Error('The clips were too short to make a video from.');
    commit();
    if (autoOpts.ratio) { st.ratio = autoOpts.ratio; applyRatio(); }
    st.clips = []; st.markers = []; st.inp = null; st.outp = null;
    const take = (p) => { const o = Object.assign({}, p); delete o.src; return o; };
    const midOf = (x) => x.mid || x.id;
    for (const p of plan.main) st.clips.push(Object.assign({ id: 'c' + uid++, lane: 'main', mid: midOf(p.src), speed: 1, vol: 100, adj: { ...ADJ0 }, filter: 'none', look: plan.look, lookAmt: plan.lookAmt }, take(p)));
    for (const p of plan.audio) st.clips.push(Object.assign({ id: 'c' + uid++, lane: 'audio', mid: midOf(p.src), row: 0 }, take(p)));
    for (const p of plan.text) st.clips.push(Object.assign({ id: 'c' + uid++, lane: 'text', row: 0 }, p));
    st.sel = null;
    refresh(); seek(0); setTimeout(fitZoom, 30);
    const speech = srcs.some((s) => s.stats && activity(s.stats.rms).act.some((x) => x));
    if (autoOpts.captions && speech) {
      prog('Writing captions from the speech...', 0.86);
      const look = { highlights: ['pop', '2'], vlog: ['karaoke', '3'], promo: ['hormozi', '1'], cinematic: ['cinema', 'line'] }[plan.style] || ['mix', '2'];
      Object.assign(st.cap, { style: look[0], chunk: look[1], anim: plan.style === 'cinematic' ? 'fade' : 'pop', emph: plan.style !== 'cinematic' });
      autoJob = null;
      await autoCaptions();
    }
    autoJob = null;
    if (tool === 'auto') openTool('auto');
    toast('Your video is ready: ' + fmt(DUR) + ', ' + mains().length + ' shots' + (plan.bpm ? ', cut to ' + Math.round(plan.bpm) + ' beats a minute' : '') + '. ' + (plan.notes[0] || 'Change anything you like.'));
  } catch (er) {
    autoJob = null;
    if (tool === 'auto') openTool('auto');
    toast(er.message === 'stopped' ? 'Stopped.' : 'Auto edit did not finish: ' + er.message);
  }
}

/* ------------------------------------------------------------------ working offline */
function offlineStatus() {
  if (location.protocol === 'file:' || /[?&]bundled=1/.test(location.search)) return 'Ready: the app has everything on this computer.';
  const done = flagGet('ve_offline');
  if (!('serviceWorker' in navigator)) return 'This browser cannot keep the editor for offline use.';
  return done ? 'Ready: the editor, auto edit and the speech model are kept on this device.' : 'The editor and auto edit work offline once this page has loaded. Captions need the speech model (about 40 MB) kept too.';
}
function flagGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function flagSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be blocked */ } }
async function makeOffline() {
  const msg = $('offlineMsg');
  const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(APP_DIR).catch(() => null);
  const sw = reg && (reg.active || reg.waiting || reg.installing);
  if (!sw) { if (msg) msg.textContent = 'The offline helper is not running yet. Reload the page once, then try again.'; return; }
  const ch = new MessageChannel();
  ch.port1.onmessage = (e) => {
    const d = e.data || {};
    if (d.type === 'progress' && msg) msg.textContent = 'Keeping files for offline use... ' + Math.round(d.frac * 100) + '%';
    if (d.type === 'done') { flagSet('ve_offline', '1'); if (msg) msg.textContent = d.failed ? 'Kept, but ' + d.failed + ' files could not be fetched. Try again when online.' : offlineStatus(); toast('Ready to work offline'); }
  };
  sw.postMessage({ type: 'precache-all' }, [ch.port2]);
}

/* ------------------------------------------------------------------ projects: save, open, automatic save */
let Pmod = null;
const proj = () => Pmod || (Pmod = import('./ve/project.js'));
async function saveProject() {
  if (!st.clips.length) { toast('There is nothing to save yet'); return; }
  const P = await proj();
  saveFile(baseName() + P.PROJECT_EXT, P.serializeProject(snapshot(), media, lutStore), 'application/json');
  st.saved = true;
  toast('Project saved. Keep your video files where they are.');
}
async function openProjectPicker() {
  const f = await pickFile('.veproj,application/json');
  if (!f) return;
  let p;
  try { const P = await proj(); p = P.parseProject(await f.text()); } catch (er) { toast(er.message || 'That file could not be opened.'); return; }
  askForFiles(p, new Map());
}
function askForFiles(p, have) {
  const need = p.media.filter((m) => !m.gen && !have.has(m.id));
  if (!need.length) { loadProject(p, have); return; }
  const box = $('mbox');
  box.innerHTML = '<h2>Find your files</h2><p>This project uses ' + need.length + ' file' + (need.length > 1 ? 's' : '') + ' from your device. Pick them (you can select them all at once) and they are matched by name and size.</p>' +
    '<div class="orig">' + need.map((m) => '<div><span>' + esc(m.type) + '</span>' + esc(m.name) + '</div>').join('') + '</div><div style="height:12px"></div>' +
    '<button class="opt" id="pfFind" style="justify-content:center;background:var(--acc);border-color:var(--acc);color:#1a0b0a;font-weight:700">Find the files</button>' +
    '<button class="opt" id="pfSkip" style="justify-content:center">Open without them</button><button class="opt" id="pfCancel" style="justify-content:center;margin:0">Cancel</button>';
  $('modal').classList.add('on');
  $('pfCancel').onclick = () => $('modal').classList.remove('on');
  $('pfSkip').onclick = () => { $('modal').classList.remove('on'); loadProject(p, have); };
  $('pfFind').onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'video/*,image/*,audio/*,.mkv,.mov';
    inp.onchange = async () => { const P = await proj(); const got = P.matchFiles({ media: need }, [...inp.files]); for (const [k, v] of got) have.set(k, v); $('modal').classList.remove('on'); askForFiles(p, have); };
    inp.click();
  };
}
async function loadProject(p, files) {
  setPlay(false); pauseAll();
  for (const e of ovEls.values()) { e.el.removeAttribute('src'); }
  ovEls.clear(); media.clear();
  toast('Opening the project...');
  let maxId = 0;
  const num = (id) => { const n = parseInt(String(id).replace(/\D+/g, ''), 10); if (n > maxId) maxId = n; };
  for (const e of p.media) {
    num(e.id);
    if (e.gen) {
      try {
        const img = new Image(); img.src = e.gen; await img.decode();
        const c2 = document.createElement('canvas'); c2.width = img.naturalWidth; c2.height = img.naturalHeight; c2.getContext('2d').drawImage(img, 0, 0);
        media.set(e.id, { id: e.id, file: null, url: '', type: 'image', name: e.name, dur: e.dur, w: c2.width, h: c2.height, el: c2, thumb: e.gen });
      } catch (er) { /* a broken picture is skipped */ }
      continue;
    }
    const f = files.get(e.id); if (!f) continue;
    try { const m = await importFile(f, e.id); m.voice = !!e.voice; if (e.beats) m.beats = e.beats; } catch (er) { /* skipped, listed as missing */ }
  }
  for (const id in (p.luts || {})) { const L = p.luts[id]; lutStore[id] = L; registerLut(id, { n: L.n, data: L.data }); }
  for (const c of p.state.clips || []) num(c.id);
  uid = Math.max(uid, maxId + 1);
  undoStack.length = 0; redoStack.length = 0;
  restore(p.state);
  st.saved = true;
  seek(0); setTimeout(fitZoom, 60);
  const missing = p.media.filter((m) => !media.has(m.id)).length;
  toast(missing ? 'Opened. ' + missing + ' file' + (missing > 1 ? 's are' : ' is') + ' missing; those clips show as empty.' : 'Project opened');
}
let autosaveT = null;
function scheduleAutosave() { st.saved = false; clearTimeout(autosaveT); autosaveT = setTimeout(autosaveNow, 2500); }
async function autosaveNow() {
  clearTimeout(autosaveT);
  if (!st.clips.length || exporting) return;
  try { const P = await proj(); await P.autosave(P.serializeProject(snapshot(), media, lutStore), media); } catch (e) { /* storage full or blocked: nothing to do */ }
}
async function offerRestore() {
  if (st.clips.length) return;
  let P, saved;
  try { P = await proj(); saved = await P.loadAutosave(); } catch (e) { return; }
  if (!saved || st.clips.length) return;
  let p; try { p = P.parseProject(saved.json); } catch (e) { return; }
  if (!p.state.clips || !p.state.clips.length) return;
  const el = document.createElement('div'); el.className = 'welcome restore';
  el.innerHTML = '<b>Pick up where you left off?</b><span>' + esc(p.state.name || 'Your last project') + ', saved ' + new Date(saved.time || Date.now()).toLocaleString() + '.</span><div><button data-w="no">Start new</button><button data-w="yes" class="pri">Restore</button></div>';
  document.body.appendChild(el);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    el.remove();
    if (b.dataset.w === 'no') { P.clearAutosave(); return; }
    const files = await P.autosavedFiles(p);
    askForFiles(p, files);
  });
}

/* ------------------------------------------------------------------ keyframes in the properties panel */
const KF_SVG = '<svg viewBox="0 0 24 24"><path d="M12 3 21 12 12 21 3 12z"/></svg>';
const NAV_L = '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>', NAV_R = '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';
function kfRow(c, p) {
  const d = KF_PROPS[p], local = t - c.s, v = valueAt(c, p, local), on = keyIndexAt(c, p, local) >= 0, has = hasKeys(c, p);
  let h = '<div class="kfrow"><div class="kfh"><label>' + d.name + '<b>' + fmtNum(v, d.step) + d.unit + '</b></label><span class="kfc">' +
    (has ? '<button data-kfnav="' + p + ':-1" aria-label="Previous keyframe">' + NAV_L + '</button>' : '') +
    '<button class="kfd' + (on ? ' on' : '') + (has ? ' has' : '') + '" data-kf="' + p + '" title="' + (on ? 'Remove the keyframe at the red line' : 'Add a keyframe at the red line') + '" aria-label="Keyframe for ' + d.name + '">' + KF_SVG + '</button>' +
    (has ? '<button data-kfnav="' + p + ':1" aria-label="Next keyframe">' + NAV_R + '</button>' : '') + '</span></div>' +
    '<input type="range" data-kfp="' + p + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + d.name + '">';
  if (on) h += '<div class="kfe"><span>Into the next key</span><select data-kfe="' + p + '">' + opt(KF_EASES, c.kf[p][keyIndexAt(c, p, local)][2] || 'linear') + '</select></div>';
  return h + '</div>';
}
function kfSection(c) {
  const m = media.get(c.mid), visual = c.lane !== 'audio' && c.lane !== 'cap', av = c.lane === 'audio' || (isVis(c) && m && m.type === 'video');
  if (!visual && !av) return '';
  let h = '<h4>Position and keyframes</h4>';
  if (visual) for (const p of ['x', 'y', 'scale', 'rotate', 'opacity']) h += kfRow(c, p);
  if (av) h += kfRow(c, 'volume');
  h += '<p class="hint">Press the diamond to keep a value at the red line. With two or more, the value moves between them. Changing a slider where there is a key changes that key.</p>';
  return h;
}
function bindKf(root) {
  root.addEventListener('pointerdown', (e) => { if (e.target.matches && e.target.matches('input[data-kfp]')) { inspBusy = true; commit(); } });
  root.addEventListener('input', (e) => {
    const el = e.target; if (!el.dataset || !el.dataset.kfp) return;
    const c = get(st.sel); if (!c) return;
    const p = el.dataset.kfp, v = +el.value, local = t - c.s, d = KF_PROPS[p];
    if (hasKeys(c, p)) { const before = keyIndexAt(c, p, local); setKey(c, p, local, v); if (before < 0) drawTL(); }
    else c[d.field] = v;
    if (p === 'volume') duckCache = null;
    const b = el.parentNode.querySelector('label b'); if (b) b.textContent = fmtNum(v, d.step) + d.unit;
    requestDraw();
  });
  root.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kf]'), n = e.target.closest('[data-kfnav]');
    const c = get(st.sel); if (!c || (!k && !n)) return;
    if (k) {
      const p = k.dataset.kf, local = clamp(t - c.s, 0, cdur(c));
      commit();
      if (!removeKey(c, p, local)) setKey(c, p, local, valueAt(c, p, local));
      drawTL(); refreshClipPanels(); requestDraw();
    } else {
      const [, dir] = n.dataset.kfnav.split(':'); const at = nearKey(c, t - c.s, +dir);
      if (at != null) { seek(c.s + at); refreshClipPanels(); }
    }
  });
  root.addEventListener('change', (e) => {
    const el = e.target; if (!el.dataset || !el.dataset.kfe) return;
    const c = get(st.sel); if (!c) return; commit(); setKeyEase(c, el.dataset.kfe, t - c.s, el.value); requestDraw();
  });
}

/* ------------------------------------------------------------------ clip properties */
let inspBusy = false;
function clipSlider(k, label, min, max, step, val) {
  return '<div class="row"><label>' + label + '<b>' + fmtClip(k, val) + '</b></label><input type="range" data-clipp="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
}
function fmtClip(k, v) { return k === 'speed' ? (+v).toFixed(2).replace(/\.?0+$/, '') + 'x' : (k === 'fi' || k === 'fo') ? (+v).toFixed(1) + ' s' : Math.round(v) + '%'; }
function clipPanelHtml() {
  const c = get(st.sel);
  if (!c) return hint('Select a clip on the timeline and its properties appear here.') + shortcutsHtml();
  const m = media.get(c.mid), lane = c.lane;
  const kind = { main: 'Video clip', ov: 'Picture in picture', audio: 'Sound clip', text: 'Text', cap: 'Caption', shape: 'Shape' }[lane];
  let h = '<h4>' + kind + '</h4><p class="hint" style="word-break:break-all">' + esc(m ? m.name : (c.str || (c.mid ? 'Missing file' : ''))) + '<br>Starts ' + fmtp(c.s) + ', lasts ' + fmtp(cdur(c)) + '</p>';
  if (lane === 'main') {
    const tn = (TRANSITIONS.find((x) => x[0] === trId(c.tr)) || TRANSITIONS[0])[1];
    if (prevMain(c)) h += '<div class="chips"><span class="chip" data-clipa="opentr">Transition in: ' + tn + '</span></div>';
  }
  if (isVis(c)) {
    h += '<div class="chips"><span class="chip" data-clipa="rot">Rotate 90 degrees</span><span class="chip" data-clipa="fx" aria-pressed="' + !!c.fx + '">Flip left and right</span><span class="chip" data-clipa="fy" aria-pressed="' + !!c.fy + '">Flip up and down</span></div>';
    if (m && m.type !== 'image') h += clipSlider('speed', 'Speed', 0.1, 8, 0.05, c.speed) + '<div class="chips"><span class="chip" data-clipa="openspeed">Reverse and speed curves</span><span class="chip" data-clipa="freeze">Freeze frame</span></div>';
  }
  h += kfSection(c);
  if (isVis(c) && m && m.type === 'video' || lane === 'audio') {
    h += '<h4>Sound</h4>' + clipSlider('fi', 'Fade in', 0, 3, 0.1, c.fi || 0) + clipSlider('fo', 'Fade out', 0, 3, 0.1, c.fo || 0);
    h += '<button class="btn" data-clipa="sil">Remove silent pauses</button>' + hint('Cuts out the quiet gaps in this clip. Make captions after this, not before.');
  }
  if (lane === 'text' || lane === 'cap') h += hint('Change the words and the look in the ' + (lane === 'text' ? 'Text' : 'Captions') + ' tool. Drag the white ends on the timeline to change how long it shows.');
  return h;
}
function shortcutsHtml() {
  const k = [['Space', 'Play or pause'], ['J K L', 'Back, stop, forward (press again for faster)'], ['S or Ctrl K', 'Split at the red line'], ['Delete', 'Delete'], ['Shift Delete', 'Delete and close the gap'], ['I and O', 'Mark in and out, X clears'], ['Q and W', 'Trim the start or end to the red line'], ['M', 'Marker'], ['N', 'Snapping on or off'], ['Up and Down', 'Jump to the previous or next cut'], ['+ and -', 'Zoom the timeline'], ['Ctrl Z and Ctrl Y', 'Undo and redo'], ['Ctrl S and Ctrl O', 'Save and open a project'], ['Ctrl E', 'Export'], ['Shift F', 'Freeze frame']];
  return touch ? '' : '<h4>Shortcuts</h4><div class="keys">' + k.map((x) => '<div><kbd>' + x[0] + '</kbd><span>' + x[1] + '</span></div>').join('') + '</div>';
}
function drawInsp(force) { const b = $('inspBody'); if (!b || (inspBusy && !force)) return; b.innerHTML = clipPanelHtml(); }
function refreshClipPanels() { drawInsp(true); if (tool === 'clip') openTool('clip'); }
function onClipInput(e) {
  const el = e.target.closest && e.target.closest('[data-clipp]'); if (!el) return;
  const c = get(st.sel); if (!c) return;
  const k = el.dataset.clipp, v = +el.value;
  c[k] = v;
  if (k === 'speed') { layout(); drawTL(); updateActs(); }
  if (k === 'fi' || k === 'fo') duckCache = null;
  const b = el.parentNode.querySelector('b'); if (b) b.textContent = fmtClip(k, v);
  requestDraw();
}
function onClipClick(e) {
  const el = e.target.closest && e.target.closest('[data-clipa]'); if (!el) return;
  const c = get(st.sel); if (!c) return;
  const [a, arg] = el.dataset.clipa.split(':');
  if (a === 'sil') { removeSilences(c).then(refreshClipPanels); return; }
  if (a === 'opentr') { openTool('trans'); return; }
  if (a === 'openspeed') { openTool('speed'); return; }
  if (a === 'freeze') { freezeFrame(); return; }
  commit();
  if (a === 'tr') { c.tr = arg; if (arg !== 'none') seek(c.s + 0.04); }
  else if (a === 'rot') c.rot = (((c.rot || 0) + 90) % 360);
  else if (a === 'fx') c.fx = !c.fx;
  else if (a === 'fy') c.fy = !c.fy;
  requestDraw(); refreshClipPanels();
}
function bindClipPanel(root) {
  root.addEventListener('pointerdown', (e) => { if (e.target.matches && e.target.matches('input[type=range][data-clipp]')) { inspBusy = true; commit(); } });
  root.addEventListener('input', onClipInput);
  root.addEventListener('click', onClipClick);
}
addEventListener('pointerup', () => { inspBusy = false; });
addEventListener('pointercancel', () => { inspBusy = false; });
bindClipPanel($('inspBody')); bindClipPanel($('shBody')); bindKf($('inspBody')); bindKf($('shBody'));

/* ------------------------------------------------------------------ the new tools */
function selClip() { return get(st.sel); }
function actOf(c, id) { return c && c.actions ? c.actions.find((a) => a.id === id) : null; }
/* Sets one end of an animation. A move has two numbers, a scale is kept as a fraction of normal. */
function actSet(a, kind, part, val) {
  if (kind === 'from') {
    if (a.type === 'move') { a.from = Object.assign({ x: 0, y: 0 }, a.from); a.from[part] = val; }
    else if (a.type === 'scale') a.from = val / 100;
    else a.from = val;
  } else {
    if (a.type === 'move') { a.to = Object.assign({ x: 0, y: 0 }, a.to); a.to[part] = val; }
    else if (a.type === 'scale') a.to = val / 100;
    else if (a.type === 'path') a.to = (a.from || 0) + val;
    else a.to = val;
  }
}
function repaint() { if (tool) openTool(tool); requestDraw(); }
function pickFile(accept) {
  return new Promise((res) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => res(inp.files && inp.files[0] ? inp.files[0] : null);
    inp.click();
  });
}
/* The shape and the picture are made into a layer of their own, on their own line of the timeline. */
function addShapeClip(shape, extra) {
  commit();
  const c = Object.assign({
    id: 'c' + uid++, lane: 'shape', s: Math.min(t, Math.max(0, DUR - 1)), d: Math.min(4, Math.max(1, DUR - t || 4)),
    shape, w: 30, h: 30, x: 50, y: 50, color: '#ffffff', rot: 0, blend: 'source-over', fill: null,
  }, extra || {});
  st.clips.push(c); st.sel = c.id;
  layout(); refresh(); openTool('shape');
  return c;
}

/* Adds an animation to whatever is chosen. */
function addAction(type) {
  const c = selClip();
  if (!c) { toast('Choose a clip first'); return; }
  commit();
  if (!c.actions) c.actions = [];
  const a = makeAction(type);
  if (type === 'move') { a.from = { x: 0, y: 8 }; a.to = { x: 0, y: 0 }; }
  if (type === 'fade') { a.from = 0; a.to = 1; }
  if (type === 'scale') { a.from = 0.6; a.to = 1; }
  if (type === 'mask') { a.from = 0; a.to = 1; }
  if (type === 'path') { a.from = 0; a.to = 1; a.points = [[0, 0], [0, 0]]; }
  c.actions.push(a);
  repaint();
}
/* Puts a ready made set of animations on the chosen layer. */
function applyPreset(id) {
  const c = selClip();
  if (!c) { toast('Choose a clip first'); return; }
  commit();
  c.actions = presetActions(id);
  repaint();
}
/* The animation on the chosen layer, ready to be put on another one. */
function copyAnimation() {
  const c = selClip();
  if (!c || !c.actions || !c.actions.length) { toast('There is no animation to copy'); return; }
  animClipboard = serializeActions(c.actions);
  toast('Animation copied');
}
function pasteAnimation() {
  const c = selClip();
  if (!c) { toast('Choose a clip first'); return; }
  if (!animClipboard) { toast('Nothing was copied yet'); return; }
  const list = deserializeActions(animClipboard);
  if (!list.length) { toast('Nothing was copied yet'); return; }
  commit();
  c.actions = (c.actions || []).concat(list);
  repaint();
}

/* The curve being looked at, so a custom one can be drawn and kept. */
let curveEdit = null;
function customEaseSpec(points) { return { bezier: points || [0.25, 0.1, 0.25, 1] }; }

/* ------------------------------------------------------------------ background removal */
function stagePoint(e) {
  const r = $('cv').getBoundingClientRect();
  return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) };
}
async function runCutout() {
  const c = selClip();
  if (!c || c.lane !== 'main') { toast('Tap a photo first'); return; }
  const m = media.get(c.mid);
  if (!m || m.type !== 'image') { toast('Only a photo can have the background taken away'); return; }
  const msg = $('cutoutMsg');
  try {
    const mask = await findSubject(m.el, (s) => { if (msg) msg.textContent = s; });
    cutoutState = { mask, size: 40, mode: 'add', soften: 1, mid: c.mid, w: m.w, h: m.h };
    repaint();
    toast('Paint on the picture to fix the edges');
  } catch (e) {
    if (msg) msg.textContent = 'The AI engine did not start: ' + (e && e.message ? e.message : e);
  }
}
function paintAt(e) {
  if (!cutoutState) return;
  const p = stagePoint(e);
  const k = cutoutState.w / cv.width;
  paintMask(cutoutState.mask, p.x * k, p.y * k, cutoutState.size * k, cutoutState.mode, 0.85);
  requestDraw();
}
function applyCutout() {
  const c = selClip();
  if (!c || !cutoutState) return;
  commit();
  const m = media.get(c.mid);
  if (!m) return;
  const soft = softenMask(cutoutState.mask, cutoutState.soften);
  const cut = applyMask(m.el, soft);
  const id = 'm' + uid++;
  media.set(id, { id, file: m.file, url: '', type: 'image', name: m.name + ' (cut out)', dur: m.dur, w: cut.width, h: cut.height, el: cut, thumb: m.thumb });
  const nc = { id: 'c' + uid++, lane: 'main', mid: id, in: 0, out: m.dur, speed: 1, vol: 0, adj: { ...ADJ0 }, filter: 'none', s: c.s, d: (c.out - c.in) / (c.speed || 1) };
  st.clips.push(nc);
  cutoutState = null;
  layout(); refresh();
  toast('Background taken away');
}
/* Takes one flat colour out of the picture. */
async function pickKeyColour() {
  const c = selClip();
  if (!c || c.lane !== 'main') { toast('Tap a photo first'); return; }
  const m = media.get(c.mid);
  if (!m || m.type !== 'image') { toast('Only a photo can have a colour taken out'); return; }
  const msg = $('cutoutMsg');
  if (msg) msg.textContent = 'Tap the picture to pick the colour.';
  cutoutState = { picking: true, mid: c.mid, w: m.w, h: m.h };
  repaint();
}
function applyKeyOut(colour) {
  const c = selClip();
  if (!c) return;
  const m = media.get(c.mid);
  if (!m) return;
  commit();
  const cut = keyOut(m.el, colour, 60);
  const id = 'm' + uid++;
  media.set(id, { id, file: m.file, url: '', type: 'image', name: m.name + ' (cut out)', dur: m.dur, w: cut.width, h: cut.height, el: cut, thumb: m.thumb });
  st.clips.push({ id: 'c' + uid++, lane: 'main', mid: id, in: 0, out: m.dur, speed: 1, vol: 0, adj: { ...ADJ0 }, filter: 'none', s: c.s, d: (c.out - c.in) / (c.speed || 1) });
  cutoutState = null;
  layout(); refresh();
  toast('Colour taken away');
}

/* ------------------------------------------------------------------ templates and brand */
function applyTemplate(id) {
  const t = allTemplates().find((x) => x.id === id);
  if (!t) return;
  commit();
  if (t.cap) Object.assign(st.cap, t.cap);
  let touched = 0;
  for (const c of st.clips) {
    if (c.lane === 'text' && t.text) { Object.assign(c, t.text); touched++; }
    if (c.lane === 'main' && t.filter && TEMPLATE_FILTERS[t.filter]) { c.filter = TEMPLATE_FILTERS[t.filter]; touched++; }
  }
  repaint();
  toast(touched ? t.name + ' applied' : t.name + ' applied to the captions');
}
function saveCurrentTemplate() {
  const name = ($('tplname') && $('tplname').value.trim()) || 'My look';
  commit();
  const t = saveTemplate({ name, cap: Object.assign({}, st.cap) });
  const first = st.clips.find((c) => c.lane === 'text');
  if (first) t.text = { font: first.font, bold: first.bold, color: first.color, bg: first.bg, outline: first.outline, size: first.size };
  const main = st.clips.find((c) => c.lane === 'main');
  if (main) t.filter = main.filter;
  repaint();
  toast('Saved as ' + name);
}
function saveBrandNow() {
  const hex = ($('brandnew') && $('brandnew').value) || '#ff5b52';
  const nm = ($('brandname') && $('brandname').value.trim()) || hex;
  addColor(brand, hex, nm);
  saveBrand(brand);
  repaint();
  toast('Colour saved');
}
async function uploadFont() {
  const f = await pickFile('.ttf,.otf,.woff,.woff2,font/*');
  if (!f) return;
  const id = 'f' + Date.now().toString(36);
  const family = 'Brand' + (brand.fonts.length + 1);
  const ok = await useFont(id, family, f);
  if (!ok) { toast('The browser would not take that font'); return; }
  await saveFontFile(id, f);
  brand.fonts.push({ id, name: f.name.replace(/\.[^.]+$/, ''), family });
  saveBrand(brand);
  repaint();
  toast('Font added');
}
async function useBrandFont(id) {
  const f = brand.fonts.find((x) => x.id === id);
  if (!f) return;
  const file = await getFontFile(id);
  if (file) await useFont(id, f.family, file);
  const c = selClip();
  if (c && c.lane === 'text') { commit(); c.font = f.family; repaint(); toast('Font applied'); }
  else toast('Font ready. Choose a text to use it.');
}

/* ------------------------------------------------------------------ captions */
const capClips = () => st.clips.filter((c) => c.lane === 'cap').sort((a, b) => a.s - b.s);
const LANGS = [['', 'Detect automatically'], ['english', 'English'], ['french', 'French'], ['spanish', 'Spanish'], ['portuguese', 'Portuguese'], ['german', 'German'], ['arabic', 'Arabic'], ['yoruba', 'Yoruba'], ['hausa', 'Hausa'], ['swahili', 'Swahili']];
const CAP_STYLES = Object.keys(CAP_DEFS).map((k) => [k, CAP_DEFS[k].n]);
let capJob = null, capLang = 'english';

function whisperWords(chunks) {
  const raw = chunks.map((ch) => ({ w: String(ch.text || '').trim(), s: ch.timestamp[0], e: ch.timestamp[1] == null ? ch.timestamp[0] + 0.4 : ch.timestamp[1] }))
    .filter((x) => x.w && x.s != null && !/^[\[(].*[\])]$/.test(x.w));
  /* the speech model sometimes splits "$5,000" or "don't" into pieces: put them back together */
  const out = [];
  for (const x of raw) {
    const prev = out[out.length - 1];
    if (prev && (/^[,.]\d/.test(x.w) || /^['’%]/.test(x.w) || (/\d$/.test(prev.w) && /^\d/.test(x.w) && x.s - prev.e < 0.2))) { prev.w += x.w; prev.e = x.e; }
    else out.push(x);
  }
  return out;
}
/* mode: '1', '2', '3', '5' words per caption, or 'line' for whole sentences */
function groupWords(words, mode) {
  const lines = []; let cur = [];
  const flush = () => { if (cur.length) { lines.push(cur); cur = []; } };
  const max = mode === 'line' ? 8 : Math.max(1, +mode || 3);
  for (const w of words) {
    const prev = cur[cur.length - 1];
    if (prev && w.s - prev.e > (mode === 'line' ? 0.7 : 0.45)) flush();
    cur.push(w);
    const chars = cur.map((x) => x.w).join(' ').length, endS = /[.?!]$/.test(w.w), endC = /[,;:]$/.test(w.w);
    if (mode === 'line') { if (chars >= 38 || cur.length >= max || (endS && cur.length >= 3) || (endC && chars > 24)) flush(); }
    else if (cur.length >= max || endS || (endC && cur.length >= Math.max(1, max - 1))) flush();
  }
  flush();
  return lines.map((ws, i) => {
    const s = ws[0].s, nxt = lines[i + 1];
    let e = ws[ws.length - 1].e + 0.25; if (nxt) e = Math.min(e, nxt[0].s);
    return { s, d: Math.max(0.3, e - s), str: ws.map((x) => x.w).join(' '), words: ws.map((x) => ({ s: x.s, e: x.e })) };
  });
}
/* every spoken word with its time, taken from the captions as they are now (so edits and regrouping keep working) */
function flattenCaps() {
  const out = [];
  for (const c of capClips()) {
    const toks = String(c.str).split(/\s+/).filter(Boolean), ok = c.words && c.words.length === toks.length;
    toks.forEach((w, i) => out.push({ w, s: ok ? c.words[i].s : c.s + (i / toks.length) * c.d, e: ok ? c.words[i].e : c.s + ((i + 1) / toks.length) * c.d }));
  }
  return out;
}
function putCaptions(lines) {
  st.clips = st.clips.filter((c) => c.lane !== 'cap');
  lines.forEach((l, i) => st.clips.push({ id: 'c' + uid++, lane: 'cap', s: l.s, d: l.d, str: l.str, words: l.words, mi: i }));
}
function srtTime(sec) {
  const ms = Math.round(sec * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, r = ms % 1000;
  const p = (n, w) => String(n).padStart(w, '0'); return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + ',' + p(r, 3);
}
function makeSrt() { return capClips().map((c, i) => (i + 1) + '\n' + srtTime(c.s) + ' --> ' + srtTime(c.s + c.d) + '\n' + c.str + '\n').join('\n'); }
function parseSrt(txt) {
  const out = [], tm = (a, b, c, d) => (+a) * 3600 + (+b) * 60 + (+c) + (+String(d).padEnd(3, '0')) / 1000;
  for (const block of String(txt).replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    const i = lines.findIndex((l) => l.includes('-->')); if (i < 0) continue;
    const m = lines[i].match(/(\d+):(\d\d):(\d\d)[,.](\d{1,3})\s*-->\s*(\d+):(\d\d):(\d\d)[,.](\d{1,3})/); if (!m) continue;
    const s = tm(m[1], m[2], m[3], m[4]), e = tm(m[5], m[6], m[7], m[8]);
    const str = lines.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (str && e > s) out.push({ s, d: e - s, str, words: null });
  }
  return out;
}
function saveFile(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const baseName = () => (st.name || 'video').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'video';

function capProgHtml(msg, frac) {
  return '<div id="capProg"><div class="bar"><span id="capBar"' + (frac == null ? ' class="ind"' : ' style="width:' + Math.round(frac * 100) + '%"') + '></span></div><p class="hint" id="capMsg">' + esc(msg) + '</p><button class="btn" id="capCancel">Stop</button></div>';
}
function setCapProg(msg, frac) {
  if (capJob) { capJob.msg = msg; capJob.frac = frac; }
  const bar = $('capBar'), m = $('capMsg'); if (!bar || !m) return;
  m.textContent = msg;
  if (frac == null) { bar.className = 'ind'; bar.style.width = ''; } else { bar.className = ''; bar.style.width = Math.round(frac * 100) + '%'; }
}
function capSlider(key, label, min, max, unit, val) {
  return '<div class="row"><label>' + label + '<b>' + val + unit + '</b></label><input type="range" data-cs="' + key + '" data-u="' + unit + '" min="' + min + '" max="' + max + '" value="' + val + '"></div>';
}
function capPanelHtml() {
  const caps = capClips(), S = st.cap;
  let h = '<div class="fld"><label for="capLang">Language of the speech</label><select id="capLang">' + LANGS.map((l) => '<option value="' + l[0] + '"' + (l[0] === capLang ? ' selected' : '') + '>' + l[1] + '</option>').join('') + '</select></div>';
  if (!capJob && mains().length) h += '<button class="btn pri" id="autoEdit" style="margin-bottom:6px">Auto edit the whole video</button><p class="hint" style="margin-top:0">Removes pauses, adds transitions at the cuts, and makes big captions that pop. You can change everything after.</p>';
  h += capJob ? capProgHtml(capJob.msg || 'Working...', capJob.frac == null ? null : capJob.frac) : '<button class="btn pri" id="capGen">' + (caps.length ? 'Make captions again' : 'Make captions automatically') + '</button>';
  if (!caps.length) h += '<h4>Words on screen at once</h4><div class="chips">' + CAP_CHUNKS.map((x) => '<span class="chip" data-capchunk="' + x[0] + '" aria-pressed="' + (S.chunk === x[0]) + '">' + x[1] + '</span>').join('') + '</div>';
  h += '<p class="hint">It listens to the speech in your video and voiceover, not the music. It runs on this device. The first time, it loads a 40 MB speech model from this site and keeps it, so after that it works offline too. Clear speech works best, so check the words afterwards. Make captions after you finish cutting, because they do not move when you cut the video.</p>';
  if (caps.length) {
    h += '<h4>Look</h4><div class="grid g2">' + CAP_STYLES.map((x) => '<div class="card cs" data-capstyle="' + x[0] + '" aria-pressed="' + (S.style === x[0]) + '"><canvas width="240" height="100" data-ct="' + x[0] + '"></canvas><span>' + x[1] + '</span></div>').join('') + '</div>';
    h += '<h4>Movement</h4><div class="chips">' + CAP_ANIMS.map((x) => '<span class="chip" data-capanim="' + x[0] + '" aria-pressed="' + ((S.anim || 'none') === x[0]) + '">' + x[1] + '</span>').join('') + '</div>';
    h += '<h4>Words on screen at once</h4><div class="chips">' + CAP_CHUNKS.map((x) => '<span class="chip" data-capchunk="' + x[0] + '" aria-pressed="' + (S.chunk === x[0]) + '">' + x[1] + '</span>').join('') + '</div>';
    h += tg('capEmph', 'Highlight key words', 'Numbers, money and power words get a bigger, brighter look', S.emph);
    h += '<h4>Highlight colour</h4><div class="swatches"><button type="button" class="sw auto" data-capacc="" aria-pressed="' + !S.accent + '" aria-label="Use the look\'s own colour">Auto</button>' + CAP_COLORS.map((x) => '<button type="button" class="sw" data-capacc="' + x + '" aria-pressed="' + (S.accent === x) + '" aria-label="Colour ' + x + '" style="background:' + x + '"></button>').join('') + '</div>';
    h += '<div style="height:12px"></div>' + capSlider('size', 'Size', 3, 12, '', S.size) + capSlider('y', 'Up and down', 15, 95, '%', S.y);
  }
  h += '<h4>Your captions' + (caps.length ? ' (' + caps.length + ')' : '') + '</h4>';
  if (caps.length) {
    h += '<div class="caplist">' + caps.map((c) => '<div class="capline' + (c.id === st.sel ? ' on' : '') + '"><button class="cptime" data-seek="' + c.s + '" data-cid="' + c.id + '">' + fmtp(c.s) + '</button><textarea rows="2" data-cstr="' + c.id + '" aria-label="Caption text">' + esc(c.str) + '</textarea><button class="cpdel" data-cdel="' + c.id + '" aria-label="Delete this caption"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>').join('') + '</div>';
  } else h += '<p class="hint">No captions yet. Make them automatically, add them by hand, or import an .srt file.</p>';
  h += '<button class="btn" id="capAdd">Add a caption at the red line</button><button class="btn" id="capImport">Import an .srt file</button>';
  if (caps.length) h += '<button class="btn" id="capSrt">Download subtitles (.srt)</button><button class="btn" id="capClear">Remove all captions</button>';
  return h;
}
function runWhisper(job, audio, language) {
  return new Promise((resolve, reject) => {
    let w;
    try { w = new Worker(APP_DIR + 'w-whisper.js', { type: 'module' }); } catch (e) { reject(new Error('This browser cannot run the speech model.')); return; }
    job.worker = w;
    const files = {}; let chunks = 0; const windows = Math.max(1, Math.ceil(audio.length / 16000 / 25));
    w.onmessage = (e) => {
      const { type, data } = e.data;
      if (type === 'load') {
        if (data && data.status === 'progress' && data.total) {
          files[data.file] = { l: data.loaded, t: data.total };
          let L = 0, T = 0; for (const k in files) { L += files[k].l; T += files[k].t; }
          setCapProg('Loading the speech model (first time only) ' + Math.round(L / T * 100) + '%', L / T);
        }
      } else if (type === 'listening') setCapProg('Listening to your video...', windows > 1 ? 0.02 : null);
      else if (type === 'chunk') { chunks++; if (windows > 1) setCapProg('Listening to your video... ' + Math.min(99, Math.round(chunks / windows * 100)) + '%', Math.min(0.99, chunks / windows)); }
      else if (type === 'done') resolve(data);
      else if (type === 'error') reject(new Error(data));
    };
    w.onerror = () => reject(new Error('The speech model could not start. If this is the first time, connect to the internet once so it can be kept on this device.'));
    w.postMessage({ type: 'run', audio, language: language || null }, [audio.buffer]);
  });
}
async function autoCaptions() {
  if (capJob || !mains().length) return;
  const lang = $('capLang') ? $('capLang').value : capLang; capLang = lang;
  const job = capJob = { worker: null, cancelled: false, msg: 'Getting the sound ready...', frac: null };
  if (tool === 'cap') openTool('cap');
  const finish = () => { if (job.worker) job.worker.terminate(); if (capJob === job) capJob = null; };
  try {
    setPlay(false);
    const mb = await import(MB);
    const clips = st.clips.filter((c) => (isVis(c) && media.get(c.mid) && media.get(c.mid).type === 'video') || (c.lane === 'audio' && media.get(c.mid) && (media.get(c.mid).voice || !c.duck)));
    const mix = await buildMix(mb, clips, 16000, 1, () => job.cancelled);
    if (job.cancelled) throw new Error('cancelled');
    if (!mix) throw new Error('nosound');
    const audio = new Float32Array(mix.getChannelData(0));
    let peak = 0; for (let i = 0; i < audio.length; i += 61) peak = Math.max(peak, Math.abs(audio[i]));
    if (peak < 0.01) throw new Error('nosound');
    const result = await runWhisper(job, audio, lang);
    if (job.cancelled) throw new Error('cancelled');
    const lines = groupWords(whisperWords(result.chunks || []), st.cap.chunk);
    if (!lines.length) throw new Error('nospeech');
    commit();
    putCaptions(lines);
    finish(); refresh();
    if (tool === 'cap') openTool('cap');
    toast(lines.length + ' captions made. Check the words, then export.');
  } catch (e) {
    finish();
    const m = e && e.message;
    if (m === 'cancelled') return;
    toast(m === 'nosound' ? 'No clear sound was found in your video, so there is nothing to caption.' : m === 'nospeech' ? 'No speech was found. Captions work for spoken words, not music.' : 'Captions could not be made: ' + m);
    if (tool === 'cap') openTool('cap');
  }
}
/* Auto edit: one button that does the cutting for you. It removes the pauses, puts a transition at every cut, then listens to the
   speech and makes big captions that pop. Every step is one the editor already has; this only runs them in the right order. */
async function autoEdit() {
  if (capJob || !mains().length) return;
  setPlay(false);
  toast('Auto edit: finding the pauses...');
  const vids = st.clips.filter((c) => c.lane === 'main' && media.get(c.mid) && media.get(c.mid).type === 'video');
  for (const c of vids) { try { await removeSilences(c); } catch (e) { /* a clip with no readable sound is left as it is */ } }
  const order = ['fade', 'flash', 'blur', 'zoom'];
  let k = 0, jump = 0;
  const ms = mains();
  ms.forEach((c, i) => {
    if (i === 0) return;
    if (c.mid === ms[i - 1].mid) { c.tr = (jump++ % 2) ? 'none' : 'zoom'; }        // a cut inside one shot: a quick punch-in on every other cut
    else c.tr = order[k++ % order.length];                                            // a new shot: a transition
  });
  commit();
  Object.assign(st.cap, { style: 'mix', anim: 'pop', chunk: '2', emph: true });
  refresh();
  toast('Auto edit: making captions...');
  await autoCaptions();
  if (tool === 'cap') openTool('cap');
  toast('Auto edit finished. Press play, then change anything you like. Undo steps back.');
}
const srtInput = document.createElement('input'); srtInput.type = 'file'; srtInput.accept = '.srt,.vtt,text/plain'; srtInput.hidden = true; document.body.appendChild(srtInput);
srtInput.onchange = async () => {
  const f = srtInput.files[0]; srtInput.value = ''; if (!f) return;
  const list = parseSrt(await f.text());
  if (!list.length) { toast('No captions were found in that file.'); return; }
  commit(); putCaptions(list);
  refresh(); if (tool === 'cap') openTool('cap'); toast(list.length + ' captions imported.');
};
function capClick(e) {
  let el;
  if (e.target.closest('#capGen')) { autoCaptions(); return true; }
  if (e.target.closest('#autoEdit')) { autoEdit(); return true; }
  if (e.target.closest('#capCancel')) {
    if (capJob) { const j = capJob; j.cancelled = true; if (j.worker) j.worker.terminate(); capJob = null; toast('Stopped.'); if (tool === 'cap') openTool('cap'); }
    return true;
  }
  if ((el = e.target.closest('[data-capacc]'))) { commit(); st.cap.accent = el.dataset.capacc; openTool('cap'); requestDraw(); return true; }
  if ((el = e.target.closest('[data-capanim]'))) { commit(); st.cap.anim = el.dataset.capanim; openTool('cap'); requestDraw(); return true; }
  if ((el = e.target.closest('[data-capchunk]'))) {
    commit(); st.cap.chunk = el.dataset.capchunk;
    if (capClips().length) { putCaptions(groupWords(flattenCaps(), st.cap.chunk)); refresh(); }
    openTool('cap'); requestDraw(); return true;
  }
  if (e.target.closest('#capEmph')) { commit(); st.cap.emph = !st.cap.emph; openTool('cap'); requestDraw(); return true; }
  if ((el = e.target.closest('[data-capstyle]'))) { commit(); st.cap.style = el.dataset.capstyle; openTool('cap'); requestDraw(); return true; }
  if ((el = e.target.closest('[data-seek]'))) { st.sel = el.dataset.cid; seek(+el.dataset.seek + 0.01); drawTL(); updateActs(); $('shBody').querySelectorAll('.capline').forEach((n) => n.classList.toggle('on', n.contains(el))); return true; }
  if ((el = e.target.closest('[data-cdel]'))) { commit(); const c = get(el.dataset.cdel); if (c) st.clips.splice(st.clips.indexOf(c), 1); if (st.sel === el.dataset.cdel) st.sel = null; refresh(); openTool('cap'); return true; }
  if (e.target.closest('#capAdd')) {
    commit(); const c = { id: 'c' + uid++, lane: 'cap', s: Math.min(t, Math.max(0, DUR - 0.5)), d: Math.min(2.5, Math.max(0.5, DUR - t)), str: 'New caption', words: null, mi: capClips().length };
    st.clips.push(c); st.sel = c.id; refresh(); openTool('cap');
    const ta = $('shBody').querySelector('[data-cstr="' + c.id + '"]'); if (ta) { ta.focus(); ta.select(); }
    return true;
  }
  if (e.target.closest('#capImport')) { srtInput.click(); return true; }
  if (e.target.closest('#capSrt')) { saveFile(baseName() + '.srt', makeSrt(), 'text/plain'); return true; }
  if (e.target.closest('#capClear')) { commit(); st.clips = st.clips.filter((c) => c.lane !== 'cap'); refresh(); openTool('cap'); toast('Captions removed. Undo brings them back.'); return true; }
  return false;
}

/* voiceover recording */
let recState = null;
async function recordVoice() {
  const msg = $('recMsg'), btn = $('rec');
  if (recState) { recState.rec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
    const rec = new MediaRecorder(stream), chunks = [];
    recState = { rec, stream }; btn.textContent = 'Stop recording'; msg.textContent = 'Recording from your microphone. Use headphones so the video sound is not picked up.';
    rec.ondataavailable = (ev) => chunks.push(ev.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((x) => x.stop()); recState = null;
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const file = new File([blob], 'voiceover-' + (uid) + '.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'), { type: blob.type });
      try { const m = await importFile(file); m.voice = true; addToTimeline(m); refresh(); toast('Voiceover added'); } catch (er) { toast(er.message); }
      if (tool === 'music') openTool('music');
    };
    rec.start();
  } catch (e) { msg.textContent = 'The microphone could not be used. Allow microphone access in your browser and try again.'; }
}

/* ------------------------------------------------------------------ export */
function qualityOpts(W, H, durS, fps) {
  const px = W * H * (fps || 30);
  return [['small', 'Small file', 0.045], ['rec', 'Recommended', 0.08], ['best', 'Best quality', 0.14]].map(([id, name, bpp]) => {
    const vb = Math.round(px * bpp); return { id, name, vb, bytes: (vb + 128000) * durS / 8 };
  });
}
function metaSummary() {
  const M = st.meta, p = [];
  if (M.title) p.push('title'); if (M.desc) p.push('description'); if (M.author) p.push('made by'); if (M.date) p.push('date'); if (M.copy || M.tags || M.place) p.push('comment');
  return p.length ? p.join(', ') : 'none';
}
async function openExport() {
  if (!DUR || exporting) return;
  setPlay(false);
  let fmt = 'mp4', res = 1080, fps = '30', alpha = false, loop = true, q = 'rec', part = false;
  const hasRange = st.inp != null || st.outp != null;
  const box = $('mbox');
  let mb = null;
  try { mb = await import(MB); } catch (e) { /* checked when the export starts */ }
  const view = async () => {
    const [W, H] = dims(st.ratio, res);
    const fpsNum = parseFloat(fps);
    const range = part && hasRange ? [st.inp == null ? 0 : st.inp, st.outp == null ? DUR : st.outp] : null;
    const opts = qualityOpts(W, H, range ? range[1] - range[0] : DUR, fpsNum);
    const isVideo = fmt === 'mp4' || fmt === 'webm' || fmt === 'prores';
    const can = mb ? await canMake(mb, fmt, alpha) : false;
    const notes = deviceCheck(W, H, fpsNum);
    if (fmt === 'gif' && W > 640) notes.push('A GIF this size will be a very big file. 480p or 720p keeps it smaller.');
    if (fmt === 'prores' && !can) notes.push('This browser cannot make a ProRes file. Choose MP4 or WebM instead.');
    if (fmt === 'webm' && alpha) notes.push('A WebM with a see-through background plays in Chrome and Firefox. Other programs may not play it.');
    box.innerHTML = '<h2>Save your video</h2><p>Made on your device, then saved as a file. Nothing is uploaded.</p>' +
      '<div class="chips">' + EXPORT_FORMATS.map((f) => '<span class="chip" data-fmt="' + f.id + '" aria-pressed="' + (fmt === f.id) + '">' + f.name + '</span>').join('') + '</div>' +
      '<p class="hint">' + formatNote(fmt, alpha) + '</p>' +
      '<div class="chips">' + RES_CHOICES.map((r) => '<span class="chip" data-res="' + r.id + '" aria-pressed="' + (+res === +r.id) + '">' + r.short + '</span>').join('') + '</div>' +
      '<div class="chips">' + FPS_CHOICES.map((f) => '<span class="chip" data-fps="' + f.id + '" aria-pressed="' + (fps === f.id) + '">' + f.name + '</span>').join('') + '</div>' +
      (isVideo ? opts.map((o) => '<button class="opt" data-q="' + o.id + '" aria-pressed="' + (q === o.id) + '"><span>' + o.name + '<small>About ' + sizeLabel(o.bytes) + '</small></span></button>').join('') : '') +
      '<div class="tog"><div>Keep the background see-through<small>For putting your video over something else</small></div><button class="sw" role="switch" id="xalpha" aria-checked="' + alpha + '" aria-label="Keep the background see-through"></button></div>' +
      (hasRange ? '<div class="tog"><div>Only the marked part<small>From the in point to the out point (' + fmtp(st.inp || 0) + ' to ' + fmtp(st.outp == null ? DUR : st.outp) + ')</small></div><button class="sw" role="switch" id="xpart" aria-checked="' + part + '" aria-label="Only the marked part"></button></div>' : '') +
      (fmt === 'gif' ? '<div class="tog"><div>Loop it forever<small>Most places that show a GIF will loop it anyway</small></div><button class="sw" role="switch" id="xloop" aria-checked="' + loop + '" aria-label="Loop it forever"></button></div>' : '') +
      '<p style="margin:6px 0 14px;font-size:.82rem">' + W + ' x ' + H + ', ' + fps + ' frames a second' + (isVideo ? ', ' + (fmt === 'webm' ? 'WebM' : fmt === 'prores' ? 'ProRes' : 'MP4') : fmt === 'gif' ? ', animated GIF' : ', a zip of pictures') + '. Details inside the file: ' + metaSummary() + '.</p>' +
      (notes.length ? '<div class="tips"><ul>' + notes.map((n) => '<li>' + n + '</li>').join('') + '</ul></div>' : '') +
      '<div id="xp" hidden><div class="bar"><span id="xb"></span></div><p id="xl">Starting...</p></div><div id="xe" class="err" hidden></div>' +
      '<div style="display:flex;gap:8px"><button class="opt" id="xc" style="justify-content:center;margin:0">Cancel</button><button class="opt" id="xg" style="justify-content:center;margin:0;background:var(--acc);border-color:var(--acc);color:#1a0b0a;font-weight:700"' + (can ? '' : ' disabled') + '>Save</button></div>';
    box.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { q = b.dataset.q; view(); }; });
    box.querySelectorAll('[data-res]').forEach((b) => { b.onclick = () => { res = +b.dataset.res; view(); }; });
    box.querySelectorAll('[data-fps]').forEach((b) => { b.onclick = () => { fps = b.dataset.fps; view(); }; });
    box.querySelectorAll('[data-fmt]').forEach((b) => { b.onclick = () => { fmt = b.dataset.fmt; view(); }; });
    if ($('xalpha')) $('xalpha').onclick = () => { alpha = !alpha; view(); };
    if ($('xloop')) $('xloop').onclick = () => { loop = !loop; view(); };
    if ($('xpart')) $('xpart').onclick = () => { part = !part; view(); };
    $('xc').onclick = () => { if (exporting) cancelExport = true; else $('modal').classList.remove('on'); };
    $('xg').onclick = async () => {
      $('xp').hidden = false; $('xg').disabled = true; $('xe').hidden = true;
      box.querySelectorAll('[data-q],[data-res],[data-fps],[data-fmt]').forEach((b) => { b.disabled = true; });
      try {
        const blob = await runExport(W, H, (opts.find((o) => o.id === q) || opts[1]).vb, (p, label) => { $('xb').style.width = (p * 100) + '%'; $('xl').textContent = label + ' ' + Math.floor(p * 100) + '%'; }, { format: fmt, fps: fpsNum, alpha, loop, range });
        showDone(blob);
      } catch (e) {
        exporting = false; $('xp').hidden = true; $('xg').disabled = false; box.querySelectorAll('[data-q],[data-res],[data-fps],[data-fmt]').forEach((b) => { b.disabled = false; });
        if (e && e.message === 'cancelled') { $('xe').textContent = 'Stopped.'; } else { $('xe').textContent = 'The save did not finish: ' + (e && e.message ? e.message : e) + ' Try a smaller size or another format.'; }
        $('xe').hidden = false;
      }
    };
  };
  const showDone = (blob) => {
    const url = URL.createObjectURL(blob);
    const fn = (st.name || 'video').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'video';
    const ext = EXPORT_FORMATS.find((f) => f.id === fmt).ext;
    const isVideo = fmt === 'mp4' || fmt === 'webm' || fmt === 'prores';
    box.innerHTML = '<h2>Your file is ready</h2><p>' + sizeLabel(blob.size) + ', ' + EXPORT_FORMATS.find((f) => f.id === fmt).name + '. Saved with: ' + metaSummary() + '.</p>' +
      (isVideo ? '<video src="' + url + '" controls playsinline style="width:100%;border-radius:12px;background:#000;margin-bottom:12px;max-height:40vh"></video>' : '') +
      '<a class="dl" href="' + url + '" download="' + fn + '.' + ext + '">' + I.add.replace('M12 5v14M5 12h14', 'M12 3v12m0 0 4-4m-4 4-4-4M4 20h16') + 'Download the file</a>' +
      (capClips().length && isVideo ? '<button class="opt" id="xsrt" style="justify-content:center">Download subtitles (.srt)</button>' : '') +
      '<button class="opt" id="xc" style="justify-content:center;margin:0">Close</button>';
    $('xc').onclick = () => $('modal').classList.remove('on');
    if ($('xsrt')) $('xsrt').onclick = () => saveFile(fn + '.srt', makeSrt(), 'text/plain');
  };
  view(); $('modal').classList.add('on');
}
let cancelExport = false, currentOutput = null;
/* Mix sound from timeline clips into one AudioBuffer (null when nothing can be decoded). Used by export and by captions.
   Follows speed, speed curves, reverse, volume keyframes, fades, track mute, ducking, clear voice and noise reduction.
   range: [start, end] on the timeline, or null for all of it. */
async function buildMix(mb, clips, sr, channels, isCancelled, onProgress, range) {
  const t0 = range ? range[0] : 0, T = range ? range[1] - range[0] : DUR;
  const usable = clips.filter((c) => (c.vol > 0 || hasKeys(c, 'volume')) && media.get(c.mid) && media.get(c.mid).type !== 'image' && !(st.tracks[trackKey(c)] && st.tracks[trackKey(c)].mute) && c.s < t0 + T && c.s + cdur(c) > t0);
  if (!usable.length || T <= 0) return null;
  const inputs = [], sinks = new Map();
  try {
    for (const id of new Set(usable.map((c) => c.mid))) {
      const m = media.get(id);
      const input = new mb.Input({ source: new mb.BlobSource(m.file), formats: mb.ALL_FORMATS }); inputs.push(input);
      const at = await input.getPrimaryAudioTrack();
      if (at && (await at.canDecode())) sinks.set(id, new mb.AudioBufferSink(at));
    }
    const list = usable.filter((c) => sinks.has(c.mid));
    if (!list.length) return null;
    const off = new OfflineAudioContext(channels, Math.max(1, Math.ceil(T * sr)), sr);
    let n = 0;
    for (const c of list) {
      if (isCancelled && isCancelled()) throw new Error('cancelled');
      const cd = cdur(c), a0 = Math.max(c.s, t0), a1 = Math.min(c.s + cd, t0 + T);
      if (a1 <= a0) continue;
      /* the volume over time, 50 steps a second */
      const gain = off.createGain(); gain.connect(off.destination);
      const steps = Math.max(2, Math.ceil((a1 - a0) * 50)), curve = new Float32Array(steps);
      for (let i = 0; i < steps; i++) curve[i] = Math.max(0, clipGain(c, a0 + (a1 - a0) * i / (steps - 1)));
      gain.gain.setValueAtTime(curve[0], a0 - t0);
      gain.gain.setValueCurveAtTime(curve, a0 - t0, Math.max(0.01, a1 - a0));
      let dest = gain;
      if (c.enh) { const ch = voiceChain(off, 1); ch.output.connect(gain); dest = ch.input; }
      const lo = Math.min(c.in, c.out), hi = Math.max(c.in, c.out);
      if (c.rev || c.den > 0) {
        /* the whole part is decoded first, then cleaned and/or turned round */
        const parts = []; let len = 0, rate = 0, chs = 1;
        for await (const wb of sinks.get(c.mid).buffers(lo, hi)) {
          const bs = wb.timestamp, be = bs + wb.buffer.duration, a = Math.max(bs, lo), b = Math.min(be, hi); if (b <= a) continue;
          rate = wb.buffer.sampleRate; chs = Math.max(chs, wb.buffer.numberOfChannels);
          const s0 = Math.floor((a - bs) * rate), s1 = Math.min(wb.buffer.length, Math.ceil((b - bs) * rate));
          parts.push({ buf: wb.buffer, s0, s1 }); len += s1 - s0;
        }
        if (!len) continue;
        const whole = off.createBuffer(chs, len, rate);
        for (let ch = 0; ch < chs; ch++) {
          let data = new Float32Array(len), o = 0;
          for (const p of parts) { const src = p.buf.getChannelData(Math.min(ch, p.buf.numberOfChannels - 1)); data.set(src.subarray(p.s0, p.s1), o); o += p.s1 - p.s0; }
          if (c.den > 0) data = denoise(data, c.den / 100);
          if (c.rev) data.reverse();
          whole.copyToChannel(data, ch);
        }
        const srcN = off.createBufferSource(); srcN.buffer = whole;
        const r = isVis(c) ? (hi - lo) / cd : 1; srcN.playbackRate.value = r; srcN.connect(dest);
        const when = c.s - t0;
        if (when >= 0) srcN.start(when); else srcN.start(0, -when * r);
      } else {
        for await (const wb of sinks.get(c.mid).buffers(lo, hi)) {
          const bs = wb.timestamp, be = bs + wb.buffer.duration, a = Math.max(bs, lo), b = Math.min(be, hi);
          if (b <= a) continue;
          const local = isVis(c) ? localOfForward(c, a - c.in) : a - c.in;
          const rate = isVis(c) ? Math.abs(speedAt(c, local)) : 1;
          let when = c.s + local - t0, off0 = a - bs, dur = b - a;
          if (when + dur / rate <= 0) continue;
          if (when < 0) { const skip = -when * rate; off0 += skip; dur -= skip; when = 0; if (dur <= 0) continue; }
          if (when >= T) break;
          const src = off.createBufferSource(); src.buffer = wb.buffer; src.playbackRate.value = rate; src.connect(dest);
          src.start(when, off0, dur);
        }
      }
      n++; if (onProgress) onProgress(n / list.length);
    }
    return await off.startRendering();
  } finally { for (const i of inputs) i.dispose && i.dispose(); }
}
const exportAudioClips = () => st.clips.filter((c) => (isVis(c) && media.get(c.mid) && media.get(c.mid).type === 'video') || c.lane === 'audio');
/* Give the page a breath between frames. A message is not slowed down when the tab is in the background, a timer is. */
function yieldNow() { return new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); }); }
/* Gets the pictures out of the clips, ready to be drawn one after another.
   Every clip (and the other side of each transition) gets its own reader. A reader that moves forward
   decodes the file in one pass; one that runs backwards (reverse) decodes a small block forwards at a
   time and hands it out back to front; anything else asks for each picture on its own. */
async function prepareFrames(mb, inputs, fps, N, t0) {
  t0 = t0 || 0;
  const tracks = new Map();
  const trackOf = async (m) => {
    if (tracks.has(m.id)) return tracks.get(m.id);
    const input = new mb.Input({ source: new mb.BlobSource(m.file), formats: mb.ALL_FORMATS }); inputs.push(input);
    const vt = await input.getPrimaryVideoTrack();
    if (!vt) throw new Error(m.name + ' has no video track.');
    if (!(await vt.canDecode())) throw new Error(m.name + ' uses a video format this browser cannot decode.');
    tracks.set(m.id, vt); return vt;
  };
  const needs = new Array(N), keys = new Map();
  for (let i = 0; i < N; i++) {
    const nd = frameNeeds(t0 + i / fps); needs[i] = nd;
    for (const x of nd) { const k = x.c.id + ':' + x.role; let e = keys.get(k); if (!e) keys.set(k, e = { c: x.c, times: [] }); e.times.push(x.mt); }
  }
  const readers = new Map();
  for (const [k, e] of keys) {
    const m = media.get(e.c.mid), vt = await trackOf(m), ts = e.times;
    let up = true, down = true;
    for (let i = 1; i < ts.length; i++) { if (ts[i] < ts[i - 1] - 1e-6) up = false; if (ts[i] > ts[i - 1] + 1e-6) down = false; }
    if (up) {
      const sink = new mb.CanvasSink(vt, { poolSize: 2 }), it = sink.canvasesAtTimestamps(ts)[Symbol.asyncIterator]();
      readers.set(k, async () => { const r = await it.next(); return r.done || !r.value ? null : r.value.canvas; });
    } else if (down) {
      const sink = new mb.CanvasSink(vt, { poolSize: 0 }), K = m.w * m.h > 2.5e6 ? 6 : 12;
      let pos = 0, block = [];
      readers.set(k, async () => {
        if (!block.length) {
          const chunk = ts.slice(pos, pos + K); pos += chunk.length;
          const asc = chunk.slice().reverse(), got = [];
          for await (const w of sink.canvasesAtTimestamps(asc)) got.push(w ? w.canvas : null);
          block = got.reverse();
        }
        return block.shift() || null;
      });
    } else {
      const sink = new mb.CanvasSink(vt, { poolSize: 2 }); let j = 0;
      readers.set(k, async () => { const w = await sink.getCanvas(ts[j++]); return w ? w.canvas : null; });
    }
  }
  /* the pictures for frame i, as a function the renderer can ask */
  const frame = async (i) => {
    const got = new Map();
    for (const x of needs[i]) { const k = x.c.id + ':' + x.role; got.set(k, await readers.get(k)()); }
    return (c, role) => { const m = media.get(c.mid); if (m && m.type === 'image') return m.el; return got.get(c.id + ':' + role) || null; };
  };
  /* one picture at any moment, for the cover */
  const single = async (tt) => {
    const got = new Map();
    for (const x of frameNeeds(tt)) { const vt = await trackOf(media.get(x.c.mid)); const w = await new mb.CanvasSink(vt, { poolSize: 0 }).getCanvas(x.mt); got.set(x.c.id + ':' + x.role, w ? w.canvas : null); }
    return (c, role) => { const m = media.get(c.mid); if (m && m.type === 'image') return m.el; return got.get(c.id + ':' + role) || null; };
  };
  return { frame, single };
}

/* Saves the video as a set of pictures, either as an animated GIF or as a zip of PNG files. */
async function runFrameExport(W, H, fps, progress, kind, opts) {
  exporting = true; cancelExport = false;
  const inputs = [];
  try {
    const t0 = opts.range ? opts.range[0] : 0, span = opts.range ? opts.range[1] - opts.range[0] : DUR;
    const N = Math.max(1, Math.round(span * fps));
    progress(0.02, 'Getting the pictures ready...');
    const mb = await import(MB);
    const { frame } = await prepareFrames(mb, inputs, fps, N, t0);
    const canvas = new OffscreenCanvas(W, H), ctx = canvas.getContext('2d', { willReadFrequently: true });
    const frames = [], files = [];
    for (let i = 0; i < N; i++) {
      if (cancelExport) throw new Error('cancelled');
      renderFrame(ctx, W, H, t0 + i / fps, await frame(i));
      if (kind === 'gif') {
        frames.push({ data: ctx.getImageData(0, 0, W, H).data, delay: 100 / fps });
      } else {
        const blob = await canvas.convertToBlob({ type: 'image/png' });
        files.push({ name: frameName(i, N), data: new Uint8Array(await blob.arrayBuffer()) });
      }
      if (i % 2 === 0) { progress(0.05 + 0.85 * i / N, kind === 'gif' ? 'Making the GIF...' : 'Making the pictures...'); await yieldNow(); }
    }
    if (kind === 'gif') {
      progress(0.95, 'Saving the GIF...');
      return await buildGif(frames, W, H, opts.loop === false ? 1 : 0);
    }
    progress(0.95, 'Building the zip...');
    return await buildZip(files);
  } finally {
    for (const i of inputs) i.dispose && i.dispose();
    exporting = false; currentOutput = null;
  }
}

async function runExport(W, H, vbitrate, progress, opts) {
  opts = opts || {};
  const fmt = opts.format || 'mp4';
  const fps = opts.fps || 30;
  const alpha = !!opts.alpha;
  if (fmt === 'gif' || fmt === 'png') return runFrameExport(W, H, fps, progress, fmt, opts);
  const mb = await import(MB);
  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, canEncodeAudio } = mb;
  exporting = true; cancelExport = false;
  const inputs = [];
  const t0 = opts.range ? opts.range[0] : 0, span = opts.range ? opts.range[1] - opts.range[0] : DUR;
  try {
    const N = Math.max(1, Math.round(span * fps));
    progress(0.01, 'Preparing sound...');
    const mix = await buildMix(mb, exportAudioClips(), 48000, 2, () => cancelExport, (f) => progress(0.01 + f * 0.04, 'Preparing sound...'), opts.range || null);
    const canvas = new OffscreenCanvas(W, H), ctx = canvas.getContext('2d');
    const target = new BufferTarget();
    const outFormat = fmt === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: 'in-memory' });
    const codec = fmt === 'webm' ? 'vp9' : fmt === 'prores' ? 'prores' : 'avc';
    const output = new Output({ format: outFormat, target, video: alpha ? { alpha: 'keep' } : undefined });
    currentOutput = output;
    const vsrc = new CanvasSource(canvas, { codec, bitrate: vbitrate, alpha: alpha ? 'keep' : 'discard', latencyMode: 'quality' });
    output.addVideoTrack(vsrc, { frameRate: fps });
    let asrc = null;
    if (mix) { asrc = new AudioBufferSource({ codec: fmt === 'webm' ? 'opus' : (await canEncodeAudio('aac')) ? 'aac' : 'opus', bitrate: 128000 }); output.addAudioTrack(asrc); }

    const { frame, single } = await prepareFrames(mb, inputs, fps, N, t0);
    const M = st.meta, tags = {};
    if (M.title) tags.title = M.title; if (M.desc) tags.description = M.desc; if (M.author) tags.artist = M.author;
    if (M.date) { const d = new Date(M.date + 'T12:00:00'); if (!isNaN(d)) tags.date = d; }
    const cm = []; if (M.copy) cm.push('Copyright: ' + M.copy); if (M.tags) cm.push('Tags: ' + M.tags); if (M.place) cm.push('Place: ' + M.place);
    if (cm.length) tags.comment = cm.join(' | ');
    try {
      const ct = clamp(M.cover, 0, Math.max(0, DUR - 0.05));
      const full = new OffscreenCanvas(W, H), fg = full.getContext('2d'), small = new OffscreenCanvas(Math.round(W / 2), Math.round(H / 2));
      renderFrame(fg, W, H, ct, await single(ct)); small.getContext('2d').drawImage(full, 0, 0, small.width, small.height);
      const b = await small.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
      tags.images = [{ data: new Uint8Array(await b.arrayBuffer()), mimeType: 'image/jpeg', kind: 'coverFront' }];
    } catch (e) { /* the cover is optional */ }
    output.setMetadataTags(tags);
    await output.start();
    const started = performance.now();
    for (let i = 0; i < N; i++) {
      if (cancelExport) { await output.cancel(); throw new Error('cancelled'); }
      const tt = t0 + i / fps;
      renderFrame(ctx, W, H, tt, await frame(i));
      await vsrc.add(i / fps, 1 / fps);
      if (i % 3 === 0) {
        const el = (performance.now() - started) / 1000, left = i > 10 ? el / i * (N - i) : 0;
        progress(0.05 + 0.88 * i / N, 'Making your video' + (left > 2 ? ', about ' + (left > 90 ? Math.round(left / 60) + ' min' : Math.round(left) + ' s') + ' left' : '') + '...');
        await yieldNow();
      }
    }
    if (asrc) { progress(0.95, 'Saving sound...'); await asrc.add(mix); }
    progress(0.98, 'Finishing...');
    await output.finalize();
    progress(1, 'Done');
    return new Blob([target.buffer], { type: fmt === 'webm' ? 'video/webm' : 'video/mp4' });
  } finally {
    for (const i of inputs) i.dispose && i.dispose();
    exporting = false; currentOutput = null;
  }
}
$('exportBtn').onclick = openExport;
$('modal').onclick = (e) => { if (e.target === $('modal') && !exporting) $('modal').classList.remove('on'); };

/* ------------------------------------------------------------------ how to use: help sheet, guided tour, welcome */
const touch = matchMedia('(pointer: coarse)').matches;
const flag = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be blocked */ } }
};
const TOUR = [
  { sel: '#stagewrap', title: 'This is your video', text: 'Press play to watch it. Every change you make shows up here straight away.' },
  { sel: '#scroll', title: 'Your timeline', text: (touch ? 'Tap' : 'Click') + ' a clip to select it. Then drag the white ends to trim it, or hold and drag a text or caption clip to move it.' },
  { sel: '#acts', title: 'Cut and rearrange', text: 'With a clip selected, Split cuts it at the red line, Delete removes it, Copy duplicates it, and Earlier and Later change the order. Made a mistake? Undo.' },
  { sel: '#ruler', title: 'Move the red line', text: (touch ? 'Tap or drag' : 'Click or drag') + ' along the numbers to move the red line. Split cuts wherever the line is.' },
  { sel: '#toolbar', title: 'Everything else is here', text: 'Text, Captions, Sound, Filters, Adjust, Speed, Size and Details. ' + (touch ? 'Tap' : 'Click') + ' one to open its options, and Done to close it.' },
  { sel: '.tb[data-t="cap"]', title: 'Captions in one tap', text: 'Open Captions and press Make captions automatically. It writes the words from your speech, and you can fix any of them or pick a style like Karaoke.' },
  { sel: '#exportBtn', title: 'Export when you are happy', text: 'Pick a quality and your video is made on this device and saved as an MP4. Nothing is uploaded.' }
];
let tourEl = null, tourStep = 0, tourOnResize = null;
function endTour(done) {
  if (tourEl) { tourEl.remove(); tourEl = null; }
  if (tourOnResize) { removeEventListener('resize', tourOnResize); tourOnResize = null; }
  if (done) flag.set('ve_tour', '1');
}
function placeTour() {
  if (!tourEl) return;
  const step = TOUR[tourStep], target = document.querySelector(step.sel);
  const spot = tourEl.querySelector('.tr-spot'), tip = tourEl.querySelector('.tr-tip');
  const r = target ? target.getBoundingClientRect() : null;
  if (!r || !r.width || !r.height) { spot.style.opacity = 0; tip.style.top = '30%'; tip.style.left = '50%'; tip.style.transform = 'translateX(-50%)'; return; }
  const pad = 6;
  spot.style.opacity = 1;
  spot.style.left = (r.left - pad) + 'px'; spot.style.top = (r.top - pad) + 'px'; spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
  const tw = Math.min(330, innerWidth - 24); tip.style.width = tw + 'px'; tip.style.transform = 'none';
  const th = tip.offsetHeight, below = innerHeight - r.bottom, above = r.top;
  let top = below >= th + 24 ? r.bottom + pad + 12 : above >= th + 24 ? r.top - pad - 12 - th : Math.max(12, innerHeight - th - 12);
  let left = clamp(r.left + r.width / 2 - tw / 2, 12, innerWidth - tw - 12);
  tip.style.top = top + 'px'; tip.style.left = left + 'px';
}
function showTourStep() {
  const step = TOUR[tourStep], last = tourStep === TOUR.length - 1;
  const tip = tourEl.querySelector('.tr-tip');
  tip.innerHTML = '<div class="tr-n">' + (tourStep + 1) + ' of ' + TOUR.length + '</div><h3>' + esc(step.title) + '</h3><p>' + esc(step.text) + '</p>' +
    '<div class="tr-dots">' + TOUR.map((x, i) => '<i' + (i === tourStep ? ' class="on"' : '') + '></i>').join('') + '</div>' +
    '<div class="tr-btns"><button class="tr-skip" data-a="skip">' + (last ? '' : 'Skip') + '</button>' + (tourStep ? '<button class="tr-back" data-a="back">Back</button>' : '') + '<button class="tr-next" data-a="next">' + (last ? 'Got it' : 'Next') + '</button></div>';
  placeTour(); requestAnimationFrame(placeTour);
}
function startTour() {
  if (!mains().length) { toast('Add a video first, then take the tour.'); return false; }
  closeTool(); setPlay(false);
  $('modal').classList.remove('on'); hideWelcome(); endTour(false);
  tourStep = 0;
  tourEl = document.createElement('div'); tourEl.className = 'tour'; tourEl.innerHTML = '<div class="tr-spot"></div><div class="tr-tip" role="dialog" aria-label="Quick tour"></div>';
  document.body.appendChild(tourEl);
  tourEl.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'skip') endTour(true);
    else if (a.dataset.a === 'back') { tourStep = Math.max(0, tourStep - 1); showTourStep(); }
    else if (tourStep >= TOUR.length - 1) { endTour(true); toast('You are ready. Have fun!'); }
    else { tourStep++; showTourStep(); }
  });
  tourOnResize = () => placeTour(); addEventListener('resize', tourOnResize);
  showTourStep(); return true;
}
addEventListener('keydown', (e) => { if (tourEl) { if (e.key === 'Escape') endTour(true); else if (e.key === 'ArrowRight' || e.key === 'Enter') { const n = tourEl.querySelector('[data-a="next"]'); if (n) n.click(); } else if (e.key === 'ArrowLeft') { const b = tourEl.querySelector('[data-a="back"]'); if (b) b.click(); } } }, true);

function openHelp() {
  const box = $('mbox');
  const steps = [
    ['Add', 'Tap <b>Add your video</b> and pick videos, photos or music from your device. They never leave it.'],
    ['Cut', 'Tap a clip, move the red line, and tap <b>Split</b>. <b>Delete</b> what you do not want, or drag the white ends to trim.'],
    ['Style', '<b>Text</b>, <b>Filters</b>, <b>Adjust</b>, <b>Speed</b> and <b>Size</b> make it yours. Pick 9:16 for TikTok and Reels.'],
    ['Captions', 'Open <b>Captions</b> and press <b>Make captions automatically</b>. Fix any words and pick a style like Karaoke.'],
    ['Sound', 'Add your own music or record a voiceover in <b>Sound</b>, and set the volume of each clip.'],
    ['Export', 'Fill in <b>Details</b> if you like, then tap <b>Export</b> and save your MP4.']
  ];
  box.innerHTML = '<h2>How to make a video</h2><p>Six quick steps. It is easier than it looks.</p><div class="howlist">' +
    steps.map((s, i) => '<div class="how"><span class="hn">' + (i + 1) + '</span><div><b>' + s[0] + '</b><br>' + s[1] + '</div></div>').join('') + '</div>' +
    '<div class="tips"><b>Good to know</b><ul><li>Make captions last, after you finish cutting.</li><li>Keep this tab open while exporting. 720p is quicker.</li><li>' + (touch ? 'Everything happens on your phone and nothing is uploaded.' : 'Space plays, S splits, Delete removes, Ctrl+Z undoes and Ctrl+Y redoes. The arrow keys step one frame, and Shift with an arrow steps one second. Home and End jump to the start and the end. Press ? to open this help.') + '</li></ul></div>' +
    '<div style="display:flex;gap:8px;margin-top:14px"><button class="opt" id="hClose" style="justify-content:center;margin:0">Close</button><button class="opt" id="hTour" style="justify-content:center;margin:0;background:var(--acc);border-color:var(--acc);color:#1a0b0a;font-weight:700">Take the tour</button></div>';
  $('modal').classList.add('on');
  $('hClose').onclick = () => $('modal').classList.remove('on');
  $('hTour').onclick = () => { if (!startTour()) $('modal').classList.remove('on'); };
}
let welcomeEl = null;
function hideWelcome() { if (welcomeEl) { welcomeEl.remove(); welcomeEl = null; } }
function offerTour() {
  if (flag.get('ve_tour') || welcomeEl || tourEl) return;
  welcomeEl = document.createElement('div'); welcomeEl.className = 'welcome';
  welcomeEl.innerHTML = '<b>Nice, your first video is in.</b><span>Want a quick 30 second tour?</span><div><button data-w="no">Not now</button><button data-w="yes" class="pri">Show me</button></div>';
  document.body.appendChild(welcomeEl);
  welcomeEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    flag.set('ve_tour', '1'); hideWelcome(); if (b.dataset.w === 'yes') startTour();
  });
  /* never stand in the way: it goes as soon as the person clicks anything else, or after 10 seconds */
  const away = (e) => { if (welcomeEl && !welcomeEl.contains(e.target)) { hideWelcome(); document.removeEventListener('pointerdown', away, true); } };
  document.addEventListener('pointerdown', away, true);
  setTimeout(() => { hideWelcome(); document.removeEventListener('pointerdown', away, true); }, 10000);
}
$('help').onclick = openHelp;
$('howlink').onclick = openHelp;

/* ------------------------------------------------------------------ start */
if (!('VideoEncoder' in window) || !('OffscreenCanvas' in window)) {
  $('empty').querySelector('p').textContent = 'This browser cannot export video. Please use Chrome or Edge on a computer or Android phone.';
}
$('guides').onclick = () => { const on = $('stage').classList.toggle('guides'); $('guides').setAttribute('aria-pressed', on); };
if (/[?&]desktop=1/.test(location.search)) { const bk = document.querySelector('.top .back'); if (bk) bk.hidden = true; desktopUpdateNote(); }
/* the desktop app passes its version; an older app is told a new one is ready (the app itself also asks, see update-gate.js) */
function verLess(a, b) { const p = (v) => String(v || '0').split('.').map((x) => parseInt(x, 10) || 0); const x = p(a), y = p(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; }
function desktopUpdateNote() {
  const v = (location.search.match(/[?&]v=([\d.]+)/) || [])[1];
  if (v && !verLess(v, DESKTOP_LATEST)) return;
  if (flagGet('ve_upd_hide') === DESKTOP_LATEST) return;
  const n = document.createElement('div'); n.className = 'updnote';
  n.innerHTML = '<span>A new version of the Video Editor app (' + DESKTOP_LATEST + ') is ready, with auto edit, keyframes, transitions and offline use.</span><a href="https://evansademilua.vercel.app/tools/video-editor/" target="_blank" rel="noopener">Get the update</a><button aria-label="Hide this note">Later</button>';
  n.querySelector('button').onclick = () => { flagSet('ve_upd_hide', DESKTOP_LATEST); n.remove(); };
  $('app').prepend(n);
}
/* offline: a small helper keeps the editor's files on this device, so it opens and works with no internet */
if ('serviceWorker' in navigator && location.pathname.startsWith(APP_DIR) && location.protocol !== 'file:') {
  addEventListener('load', () => { navigator.serviceWorker.register(APP_DIR + 'sw.js', { scope: APP_DIR }).catch(() => { /* works online without it */ }); });
}
setTimeout(offerRestore, 900);
applyRatio(); buildToolbar(); updateActs(); draw(); syncZoomUI();
if (isDesk()) openTool('add');
matchMedia('(min-width:1100px) and (min-height:620px)').addEventListener('change', () => { drawTL(); if (isDesk() && !tool) openTool('add'); });
window.__ve = { get uid() { return uid; }, autoOpts, runAutoEdit, planEdit, frameNeeds, transWindow, splitAt, freezeFrame, saveProject, loadProject, autosaveNow, buildMix, exportAudioClips, ensureBeats, queueAnalysis, setZoom, toggleMarker, deleteSel, get snapOn() { return snapOn; }, lutStore, openExport, st, media, importFile, handleFiles, addToTimeline, refresh, layout, renderFrame, runExport, seek, setPlay, get DUR() { return DUR; }, get t() { return t; }, undo, redo, dims, layersAt, drawTextLayer, compose, layoutText, EASINGS, openTool, addAction, applyPreset, addShapeClip, applyTemplate, saveBrandNow, get brand() { return brand; }, get cutout() { return cutoutState; } };
