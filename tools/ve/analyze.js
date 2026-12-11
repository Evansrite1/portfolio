/* Looks at a video on this device, a few pictures a second at a tiny size, and measures what an
   editor looks for: movement, new shots (scene changes), sharpness, light, colour and, when the
   browser has a face finder built in, faces. Also makes the strip of small pictures shown on the
   timeline. Runs inside a worker (see /tools/video-editor/app/w-analyze.js), so the editor does not
   stutter while it works. Nothing leaves the device. */
import { detectBeats } from './audiofx.js';

const MB = '/tools/vendor/mediabunny/mediabunny.min.mjs';
const AW = 64, AH = 36;

export async function analyzeVideo(file, post) {
  const mb = await import(MB);
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    const vt = await input.getPrimaryVideoTrack();
    if (!vt || !(await vt.canDecode())) return null;
    const dur = await input.computeDuration();
    const step = Math.max(0.25, dur / 1400), n = Math.max(1, Math.floor(dur / step));
    const times = []; for (let i = 0; i < n; i++) times.push(Math.min(dur - 0.01, i * step + step / 2));
    const sink = new mb.CanvasSink(vt, { width: AW, height: AH, fit: 'fill', poolSize: 1 });
    const off = new OffscreenCanvas(AW, AH), g = off.getContext('2d', { willReadFrequently: true });
    const motion = new Float32Array(n), scene = new Float32Array(n), sharp = new Float32Array(n), bright = new Float32Array(n), color = new Float32Array(n);
    let prevL = null, prevH = null, i = 0;
    const FD = typeof FaceDetector !== 'undefined' ? new FaceDetector({ fastMode: true, maxDetectedFaces: 4 }) : null;
    const faces = FD ? new Float32Array(n) : null;
    for await (const w of sink.canvasesAtTimestamps(times)) {
      if (i >= n) break;
      if (w && w.canvas) {
        g.drawImage(w.canvas, 0, 0, AW, AH);
        const d = g.getImageData(0, 0, AW, AH).data, L = new Float32Array(AW * AH), H = new Float32Array(16);
        let sum = 0, cs = 0;
        for (let p = 0, q = 0; p < d.length; p += 4, q++) {
          const r = d[p], gg = d[p + 1], b = d[p + 2], l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
          L[q] = l; sum += l; H[Math.min(15, l >> 4)]++;
          cs += Math.abs(r - gg) + Math.abs(0.5 * (r + gg) - b);
        }
        bright[i] = sum / (AW * AH) / 255; color[i] = cs / (AW * AH) / 255;
        let lap = 0;
        for (let y = 1; y < AH - 1; y++) for (let x = 1; x < AW - 1; x++) { const k = y * AW + x; lap += Math.abs(4 * L[k] - L[k - 1] - L[k + 1] - L[k - AW] - L[k + AW]); }
        sharp[i] = lap / ((AW - 2) * (AH - 2)) / 255;
        if (prevL) {
          let md = 0; for (let k = 0; k < L.length; k++) md += Math.abs(L[k] - prevL[k]);
          motion[i] = md / L.length / 255;
          let hd = 0; for (let k = 0; k < 16; k++) hd += Math.abs(H[k] - prevH[k]);
          scene[i] = hd / (2 * AW * AH);
        }
        prevL = L; prevH = H;
        if (FD && i % Math.max(1, Math.round(1 / step)) === 0) {
          try { const r = await FD.detect(off); faces[i] = r.length; } catch (e) { /* not available after all */ }
        }
      }
      i++;
      if (i % 40 === 0 && post) post({ type: 'progress', frac: i / n * 0.8 });
    }
    /* the small pictures for the timeline */
    let strip = null;
    try {
      const aspect = (vt.displayWidth || 16) / (vt.displayHeight || 9), th = 54, tw = Math.max(24, Math.round(th * aspect));
      const every = Math.max(1, dur / 60), k = Math.max(1, Math.ceil(dur / every)), ts = [];
      for (let j = 0; j < k; j++) ts.push(Math.min(dur - 0.01, j * every + 0.05));
      const s2 = new mb.CanvasSink(vt, { width: tw, height: th, fit: 'cover', poolSize: 1 });
      const sp = new OffscreenCanvas(tw * k, th), sg = sp.getContext('2d');
      let j = 0;
      for await (const w of s2.canvasesAtTimestamps(ts)) { if (w && w.canvas) sg.drawImage(w.canvas, j * tw, 0, tw, th); j++; }
      strip = { blob: await sp.convertToBlob({ type: 'image/jpeg', quality: 0.6 }), tw, th, n: k, every };
    } catch (e) { strip = null; }
    return { ana: { step, n, dur, motion, scene, sharp, bright, color, faces }, strip };
  } finally { input.dispose && input.dispose(); }
}

export function analyzeBeats(samples, sr) { return detectBeats(samples, sr); }
