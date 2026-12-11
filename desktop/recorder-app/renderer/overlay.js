/* The layer over the recorded screen: drawing with the mouse or a pen, and a ring that follows the cursor. */
(function () {
  const q = new URLSearchParams(location.search);
  const c = document.getElementById('c'), ctx = c.getContext('2d'), ring = document.getElementById('ring');
  let color = '#ff3b3b', strokes = [], cur = null, on = false;
  function fit() { const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); paint(); }
  function paint() {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of strokes.concat(cur ? [cur] : [])) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.w; ctx.beginPath();
      s.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
  }
  addEventListener('resize', fit); fit();
  c.addEventListener('pointerdown', (e) => { if (!on) return; c.setPointerCapture(e.pointerId); cur = { color, w: e.pointerType === 'pen' ? 3 + 5 * (e.pressure || 0.5) : 5, pts: [[e.clientX, e.clientY]] }; paint(); });
  c.addEventListener('pointermove', (e) => { if (cur) { cur.pts.push([e.clientX, e.clientY]); paint(); } });
  const end = () => { if (cur) { strokes.push(cur); cur = null; paint(); } };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  document.querySelectorAll('.pal button[data-c]').forEach((b) => b.addEventListener('click', () => {
    color = b.dataset.c; document.querySelectorAll('.pal button[data-c]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  document.getElementById('undo').onclick = () => { strokes.pop(); paint(); };
  document.getElementById('clr').onclick = () => { strokes = []; paint(); };
  document.getElementById('done').onclick = () => window.sr.overlayEsc();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') window.sr.overlayEsc(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { strokes.pop(); paint(); } });
  window.sr.onDraw((d) => { on = !!d.on; document.body.classList.toggle('drawing', on); });
  window.sr.onClear(() => { strokes = []; paint(); });
  if (q.get('hl')) {
    ring.hidden = false;
    window.sr.onCursor((p) => { ring.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'; });
  }
})();
