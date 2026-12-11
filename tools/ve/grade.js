/* Colour grading, looks, LUTs, green screen and picture effects, done on the graphics card.

   One small WebGL2 canvas is shared. A picture (a video element, a decoded frame or a photo) is
   uploaded, run through one shader with all the settings of the clip, and the result is drawn
   onto the frame like any other picture. The same code runs for the preview and for the export,
   so what you see is what you get. Without WebGL2 the editor falls back to the browser's own
   filters, which cover brightness, contrast, colour and warmth. */

export const LOOKS = [
  { id: 'none', name: 'None', sw: '#555' },
  { id: 'tealorange', name: 'Teal and orange', sw: '#1f7a80', lift: [0, 0.015, 0.035], gain: [1.06, 1.0, 0.93], sh: [-0.04, 0.02, 0.07], hi: [0.07, 0.03, -0.05], sat: 1.12 },
  { id: 'film', name: 'Warm film', sw: '#b0743c', lift: [0.04, 0.03, 0.02], gain: [1.05, 1.0, 0.9], gamma: [1.02, 1, 0.97], sat: 0.92, fade: 0.25 },
  { id: 'golden', name: 'Golden hour', sw: '#d79a2b', gain: [1.1, 1.02, 0.85], hi: [0.06, 0.03, -0.04], sat: 1.08 },
  { id: 'cool', name: 'Cool night', sw: '#2e4a7d', gain: [0.9, 0.98, 1.12], sh: [-0.02, 0.0, 0.06], sat: 0.95 },
  { id: 'moody', name: 'Moody', sw: '#2d3b3a', lift: [0, 0.01, 0.02], gain: [0.95, 0.97, 0.97], gamma: [0.92, 0.92, 0.92], sh: [-0.02, 0.03, 0.05], sat: 0.72 },
  { id: 'bleach', name: 'Bleach bypass', sw: '#8a8f8a', gamma: [0.9, 0.9, 0.9], sat: 0.45, con: 1.25 },
  { id: 'vivid', name: 'Vivid', sw: '#d6336c', sat: 1.4, con: 1.08 },
  { id: 'pastel', name: 'Pastel', sw: '#e7b9c9', lift: [0.08, 0.07, 0.08], sat: 0.8, fade: 0.3 },
  { id: 'vintage', name: 'Vintage', sw: '#8a5a2b', lift: [0.06, 0.04, 0.0], gain: [1.0, 0.95, 0.8], sat: 0.7, fade: 0.35, sh: [0.03, 0.01, -0.02] },
  { id: 'cyber', name: 'Neon city', sw: '#a03bd6', sh: [0.02, -0.02, 0.09], hi: [0.08, -0.03, 0.06], sat: 1.25, con: 1.1 },
  { id: 'mono', name: 'Black and white', sw: '#777', mono: 1, con: 1.1 },
  { id: 'noir', name: 'Noir', sw: '#111', mono: 1, con: 1.45, gamma: [0.85, 0.85, 0.85] },
  { id: 'sepia', name: 'Sepia', sw: '#7a5a3a', mono: 1, hi: [0.08, 0.04, -0.03], sh: [0.04, 0.01, -0.03] }
];
export const VFX = [
  { id: 'pix', name: 'Pixelate', def: 40 }, { id: 'rgb', name: 'Colour split', def: 40 }, { id: 'grain', name: 'Film grain', def: 40 },
  { id: 'sharp', name: 'Sharpen', def: 40 }, { id: 'vhs', name: 'Old tape', def: 60 }, { id: 'glow', name: 'Glow', def: 40 },
  { id: 'shake', name: 'Camera shake', def: 40 }, { id: 'blur', name: 'Blur', def: 30 }, { id: 'mirror', name: 'Mirror', def: 100 },
  { id: 'invert', name: 'Invert', def: 100 }
];

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler2D tex; uniform sampler3D lut; uniform float lutAmt, lutN; uniform int hasLut;
uniform vec4 crop; uniform vec2 texSize;
uniform float exposure, bright, contrast, saturation, temp, tint, highs, shads, fade;
uniform vec3 lift, gamma3, gain3, shTone, hiTone; uniform float lookAmt, lookSat, lookCon, mono;
uniform vec3 keyCol; uniform float keyOn, keySim, keySmooth, keySpill;
uniform float pix, rgbs, grain, sharp, invert, vhs, mirror, glow, time;
in vec2 uv; out vec4 o;
const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
vec2 cbcr(vec3 c){ return vec2(-0.1146*c.r - 0.3854*c.g + 0.5*c.b, 0.5*c.r - 0.4542*c.g - 0.0458*c.b); }
float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 tap(vec2 q){ return texture(tex, crop.xy + clamp(q, 0.0, 1.0) * crop.zw); }
void main(){
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  if (mirror > 0.5) q.x = q.x < 0.5 ? q.x : 1.0 - q.x;
  if (vhs > 0.0) q.x += sin(q.y * 60.0 + time * 7.0) * 0.0025 * vhs + (hash(vec2(floor(q.y * 90.0), floor(time * 12.0))) - 0.5) * 0.004 * vhs;
  vec2 tsz = texSize * crop.zw;
  if (pix > 0.0) { vec2 n = max(vec2(2.0), tsz / pix); q = (floor(q * n) + 0.5) / n; }
  vec4 c = tap(q);
  if (rgbs > 0.0) { float d = rgbs / tsz.x; c.r = tap(q + vec2(d, 0.0)).r; c.b = tap(q - vec2(d, 0.0)).b; }
  if (sharp > 0.0) { vec2 px = 1.0 / tsz; vec3 b = (tap(q + vec2(px.x, 0.0)).rgb + tap(q - vec2(px.x, 0.0)).rgb + tap(q + vec2(0.0, px.y)).rgb + tap(q - vec2(0.0, px.y)).rgb) * 0.25; c.rgb += (c.rgb - b) * sharp * 2.5; }
  if (glow > 0.0) { vec2 px = 4.0 / tsz; vec3 b = (tap(q + px).rgb + tap(q - px).rgb + tap(q + vec2(px.x, -px.y)).rgb + tap(q + vec2(-px.x, px.y)).rgb) * 0.25; c.rgb += max(b - 0.55, 0.0) * glow * 1.6; }
  float a = c.a;
  vec3 col = c.rgb / max(a, 1e-4);
  if (keyOn > 0.5) {
    float d = distance(cbcr(col), cbcr(keyCol));
    float k = smoothstep(keySim, keySim + keySmooth, d);
    a *= k;
    float sp = clamp(1.0 - d / max(0.001, keySim + keySmooth * 2.0), 0.0, 1.0) * keySpill;
    vec3 gry = vec3(dot(col, LW));
    col = mix(col, gry, sp);
  }
  col *= exp2(exposure);
  col += bright;
  col.r *= 1.0 + temp * 0.18; col.b *= 1.0 - temp * 0.18; col.g *= 1.0 - tint * 0.12;
  float L = dot(col, LW);
  col += shads * 0.35 * (1.0 - smoothstep(0.0, 0.55, L)) * (1.0 - col * 0.5);
  col += highs * 0.3 * smoothstep(0.45, 1.0, L);
  col = (col - 0.5) * contrast + 0.5;
  L = dot(col, LW); col = mix(vec3(L), col, saturation);
  vec3 lk = clamp(col, 0.0, 1.0);
  lk = gain3 * (lk + lift * (1.0 - lk));
  lk = pow(max(lk, vec3(0.0)), 1.0 / gamma3);
  float L2 = dot(lk, LW);
  lk += shTone * (1.0 - L2) + hiTone * L2;
  lk = (lk - 0.5) * lookCon + 0.5;
  lk = mix(vec3(dot(lk, LW)), lk, lookSat);
  lk = mix(lk, vec3(dot(lk, LW)), mono);
  col = mix(col, lk, lookAmt);
  col = col * (1.0 - fade * 0.22) + fade * 0.1;
  if (hasLut == 1) { vec3 lc = clamp(col, 0.0, 1.0) * ((lutN - 1.0) / lutN) + 0.5 / lutN; col = mix(col, texture(lut, lc).rgb, lutAmt); }
  if (vhs > 0.0) { col *= 1.0 - vhs * 0.12 * (0.5 + 0.5 * sin(q.y * tsz.y * 1.4)); col = mix(col, col * vec3(1.05, 0.98, 1.08), vhs * 0.4); }
  if (invert > 0.5) col = 1.0 - col;
  if (grain > 0.0) col += (hash(q * tsz + fract(time) * 97.0) - 0.5) * grain * 0.22;
  col = clamp(col, 0.0, 1.0);
  o = vec4(col * a, a);
}`;

let G = null, failed = false;
function init() {
  if (G || failed) return G;
  try {
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(16, 16) : document.createElement('canvas');
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
    if (!gl) { failed = true; return null; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const lut = gl.createTexture();
    const U = {}; for (const n of ['tex', 'lut', 'lutAmt', 'lutN', 'hasLut', 'crop', 'texSize', 'exposure', 'bright', 'contrast', 'saturation', 'temp', 'tint', 'highs', 'shads', 'fade', 'lift', 'gamma3', 'gain3', 'shTone', 'hiTone', 'lookAmt', 'lookSat', 'lookCon', 'mono', 'keyCol', 'keyOn', 'keySim', 'keySmooth', 'keySpill', 'pix', 'rgbs', 'grain', 'sharp', 'invert', 'vhs', 'mirror', 'glow', 'time']) U[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(U.tex, 0); gl.uniform1i(U.lut, 1);
    G = { cv, gl, U, tex, lut, lutKey: null };
    if (cv.addEventListener) cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; });
  } catch (e) { failed = true; G = null; }
  return G;
}
export function glAvailable() { return !!init(); }

/* .cube files (the usual LUT format) */
export function parseCube(txt) {
  let n = 0; const vals = [];
  for (const line of String(txt).split(/\r?\n/)) {
    const s = line.trim(); if (!s || s[0] === '#') continue;
    if (/^LUT_3D_SIZE/i.test(s)) { n = parseInt(s.split(/\s+/)[1], 10); continue; }
    if (/^[A-Z_]/i.test(s)) continue;
    const p = s.split(/\s+/).map(Number); if (p.length >= 3 && p.every((x) => isFinite(x))) vals.push(p[0], p[1], p[2]);
  }
  if (!n || vals.length < n * n * n * 3) throw new Error('This is not a 3D .cube file.');
  return { n, data: vals.slice(0, n * n * n * 3) };
}
const luts = new Map();
export function registerLut(id, cube) { luts.set(id, cube); }
export function hasLutData(id) { return luts.has(id); }

const hexRgb = (h) => { h = String(h || '#00ff00').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const fxAmt = (c, id) => { const f = (c.vfx || []).find((x) => x.id === id); return f ? (f.a == null ? 50 : f.a) / 100 : 0; };

/* true when the clip needs the graphics card path */
export function needsGrade(c) {
  const a = c.adj || {};
  return !!(a.exp || a.tint || a.hi || a.sh || a.fade || (c.look && c.look !== 'none') || c.lut || (c.key && c.key.on) || (c.vfx && c.vfx.some((f) => ['pix', 'rgb', 'grain', 'sharp', 'vhs', 'glow', 'mirror', 'invert'].includes(f.id))));
}

/* Runs a picture through the grade. Returns a canvas to draw, or null when it cannot (the caller draws the plain picture).
   sx, sy, sw, sh: the part of the source to use (the crop). ow, oh: the size to make it. */
export function gradeImage(src, sx, sy, sw, sh, ow, oh, c, time) {
  const g = init(); if (!g) return null;
  if (src.readyState !== undefined && src.readyState < 2) return null;
  const { gl, U, cv } = g;
  const W0 = src.videoWidth || src.naturalWidth || src.width, H0 = src.videoHeight || src.naturalHeight || src.height;
  if (!W0 || !H0) return null;
  ow = Math.max(2, Math.round(ow)); oh = Math.max(2, Math.round(oh));
  if (cv.width !== ow || cv.height !== oh) { cv.width = ow; cv.height = oh; }
  gl.viewport(0, 0, ow, oh);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) { return null; }
  const a = c.adj || {}, L = LOOKS.find((x) => x.id === c.look) || LOOKS[0], la = L.id === 'none' ? 0 : (c.lookAmt == null ? 100 : c.lookAmt) / 100;
  gl.uniform4f(U.crop, sx / W0, sy / H0, sw / W0, sh / H0);
  gl.uniform2f(U.texSize, W0, H0);
  /* brightness, contrast, saturation and warmth keep the meaning of the older sliders */
  gl.uniform1f(U.exposure, (a.exp || 0) / 50);
  gl.uniform1f(U.bright, ((a.bri == null ? 100 : a.bri) - 100) / 250);
  gl.uniform1f(U.contrast, (a.con == null ? 100 : a.con) / 100);
  gl.uniform1f(U.saturation, (a.sat == null ? 100 : a.sat) / 100);
  gl.uniform1f(U.temp, (a.temp || 0) / 100);
  gl.uniform1f(U.tint, (a.tint || 0) / 100);
  gl.uniform1f(U.highs, (a.hi || 0) / 100);
  gl.uniform1f(U.shads, (a.sh || 0) / 100);
  gl.uniform1f(U.fade, (a.fade || 0) / 100 + (L.fade || 0) * la);
  gl.uniform3fv(U.lift, L.lift || [0, 0, 0]); gl.uniform3fv(U.gamma3, L.gamma || [1, 1, 1]); gl.uniform3fv(U.gain3, L.gain || [1, 1, 1]);
  gl.uniform3fv(U.shTone, L.sh || [0, 0, 0]); gl.uniform3fv(U.hiTone, L.hi || [0, 0, 0]);
  gl.uniform1f(U.lookAmt, la); gl.uniform1f(U.lookSat, L.sat == null ? 1 : L.sat); gl.uniform1f(U.lookCon, L.con == null ? 1 : L.con); gl.uniform1f(U.mono, L.mono || 0);
  const k = c.key || {};
  gl.uniform1f(U.keyOn, k.on ? 1 : 0); gl.uniform3fv(U.keyCol, hexRgb(k.col || '#00ff00'));
  gl.uniform1f(U.keySim, (k.sim == null ? 40 : k.sim) / 250); gl.uniform1f(U.keySmooth, (k.smooth == null ? 10 : k.smooth) / 250 + 0.001); gl.uniform1f(U.keySpill, (k.spill == null ? 50 : k.spill) / 100);
  gl.uniform1f(U.pix, fxAmt(c, 'pix') * 40); gl.uniform1f(U.rgbs, fxAmt(c, 'rgb') * 14); gl.uniform1f(U.grain, fxAmt(c, 'grain'));
  gl.uniform1f(U.sharp, fxAmt(c, 'sharp')); gl.uniform1f(U.invert, fxAmt(c, 'invert') > 0 ? 1 : 0); gl.uniform1f(U.vhs, fxAmt(c, 'vhs'));
  gl.uniform1f(U.mirror, fxAmt(c, 'mirror') > 0 ? 1 : 0); gl.uniform1f(U.glow, fxAmt(c, 'glow')); gl.uniform1f(U.time, time || 0);
  const cube = c.lut && luts.get(c.lut);
  if (cube) {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, g.lut);
    if (g.lutKey !== c.lut) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const n = cube.n, d = new Uint8Array(n * n * n * 4);
      for (let i = 0, j = 0; i < n * n * n; i++, j += 3) { d[i * 4] = Math.round(Math.min(1, Math.max(0, cube.data[j])) * 255); d[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, cube.data[j + 1])) * 255); d[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, cube.data[j + 2])) * 255); d[i * 4 + 3] = 255; }
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.CLAMP_TO_EDGE);
      g.lutKey = c.lut;
    }
    gl.uniform1i(U.hasLut, 1); gl.uniform1f(U.lutN, cube.n); gl.uniform1f(U.lutAmt, (c.lutAmt == null ? 100 : c.lutAmt) / 100);
    gl.activeTexture(gl.TEXTURE0);
  } else gl.uniform1i(U.hasLut, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return cv;
}

/* the browser filter version, used when there is no WebGL2 and for the parts the shader does not do */
export function cssGrade(c) {
  const a = c.adj || {};
  let f = '';
  if (a.exp) f += ' brightness(' + Math.round(Math.pow(2, a.exp / 50) * 100) + '%)';
  if (a.hi || a.sh) f += ' contrast(' + Math.round(100 + (a.hi || 0) * 0.15 - (a.sh || 0) * 0.15) + '%)';
  if (a.tint) f += ' hue-rotate(' + Math.round(a.tint * 0.2) + 'deg)';
  const L = LOOKS.find((x) => x.id === c.look);
  if (L && L.id !== 'none') { if (L.mono) f += ' grayscale(1)'; if (L.sat && L.sat !== 1) f += ' saturate(' + Math.round(L.sat * 100) + '%)'; if (L.con) f += ' contrast(' + Math.round(L.con * 100) + '%)'; }
  if (c.vfx && c.vfx.some((x) => x.id === 'invert')) f += ' invert(1)';
  return f.trim();
}
