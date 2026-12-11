/* Transitions between two clips on the main track.

   A transition sits on the cut and is centred on it: half of it is drawn over the end of the
   clip going out and half over the start of the clip coming in, so the video keeps its length.
   Two sided transitions (crossfade, slides, wipes) need a picture from both clips at once; the
   clip going out keeps playing past its end, and the clip coming in starts a little early. When a
   clip has no more picture there, its first or last picture is held.

   drawTransition gets two painters, one for each side, and blends them for a progress p (0 to 1). */

export const TRANSITIONS = [
  ['none', 'None'], ['cross', 'Crossfade'], ['black', 'Dip to black'], ['white', 'Dip to white'],
  ['slidel', 'Slide left'], ['slider', 'Slide right'], ['slideu', 'Slide up'], ['slided', 'Slide down'],
  ['push', 'Push'], ['zoomx', 'Zoom through'], ['wipel', 'Wipe left'], ['wiper', 'Wipe right'],
  ['iris', 'Circle'], ['blurx', 'Blur dissolve'], ['spin', 'Spin'], ['zoom', 'Punch in'], ['blur', 'Blur in']
];
/* older projects used these names */
const LEGACY = { fade: 'black', flash: 'white' };
export function trId(id) { return LEGACY[id] || id || 'none'; }
/* the two old one sided ones stay as they were: they only change the start of the clip coming in */
export function isTwoSided(id) { id = trId(id); return id !== 'none' && id !== 'zoom' && id !== 'blur'; }
export const TR_DEFAULT = 0.6;

const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const bufs = [];
function buf(i, W, H) {
  let c = bufs[i];
  if (!c) c = bufs[i] = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  return { c, g };
}

export function drawTransition(ctx, W, H, id, p, drawA, drawB) {
  id = trId(id); p = clamp(p, 0, 1);
  const e = ease(p);
  const A = buf(0, W, H); drawA(A.g);
  const B = buf(1, W, H); drawB(B.g);
  ctx.save();
  switch (id) {
    case 'black': case 'white': {
      ctx.drawImage(p < 0.5 ? A.c : B.c, 0, 0);
      ctx.fillStyle = id === 'black' ? '#000' : '#fff';
      ctx.globalAlpha = p < 0.5 ? p * 2 : (1 - p) * 2;
      ctx.fillRect(0, 0, W, H);
      break;
    }
    case 'slidel': case 'slider': case 'slideu': case 'slided': {
      ctx.drawImage(A.c, 0, 0);
      const dx = id === 'slidel' ? W * (1 - e) : id === 'slider' ? -W * (1 - e) : 0;
      const dy = id === 'slideu' ? H * (1 - e) : id === 'slided' ? -H * (1 - e) : 0;
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = W * 0.03;
      ctx.drawImage(B.c, dx, dy);
      break;
    }
    case 'push': {
      ctx.drawImage(A.c, -W * e, 0);
      ctx.drawImage(B.c, W * (1 - e), 0);
      break;
    }
    case 'zoomx': {
      if (p < 0.5) {
        const s = 1 + e * 1.2;
        ctx.filter = 'blur(' + (e * W / 160).toFixed(1) + 'px)';
        ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.drawImage(A.c, -W / 2, -H / 2);
      } else {
        const s = 1 + (1 - e) * 1.2;
        ctx.filter = 'blur(' + ((1 - e) * W / 160).toFixed(1) + 'px)';
        ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.drawImage(B.c, -W / 2, -H / 2);
      }
      break;
    }
    case 'wipel': case 'wiper': {
      ctx.drawImage(A.c, 0, 0);
      ctx.beginPath();
      if (id === 'wipel') ctx.rect(0, 0, W * e, H); else ctx.rect(W * (1 - e), 0, W * e, H);
      ctx.clip(); ctx.drawImage(B.c, 0, 0);
      break;
    }
    case 'iris': {
      ctx.drawImage(A.c, 0, 0);
      ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * e, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(B.c, 0, 0);
      break;
    }
    case 'blurx': {
      const b = Math.sin(p * Math.PI) * W / 90;
      ctx.filter = 'blur(' + b.toFixed(1) + 'px)';
      ctx.drawImage(A.c, 0, 0); ctx.globalAlpha = e; ctx.drawImage(B.c, 0, 0);
      break;
    }
    case 'spin': {
      const src = p < 0.5 ? A.c : B.c, a = (p < 0.5 ? e : e - 1) * Math.PI, s = 1 - Math.sin(p * Math.PI) * 0.35;
      ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.scale(s, s); ctx.drawImage(src, -W / 2, -H / 2);
      break;
    }
    default: { /* cross */
      ctx.drawImage(A.c, 0, 0); ctx.globalAlpha = e; ctx.drawImage(B.c, 0, 0);
    }
  }
  ctx.restore();
}
