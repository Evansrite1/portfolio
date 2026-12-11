/* The camera bubble: the front camera (or the one chosen) in a round window that floats over the screen being recorded. */
(function () {
  const q = new URLSearchParams(location.search);
  if (q.get('shape') === 'rounded') document.body.classList.add('rounded');
  const v = document.getElementById('v'), msg = document.getElementById('msg');
  const dev = q.get('dev');
  navigator.mediaDevices.getUserMedia({ video: { deviceId: dev ? { exact: dev } : undefined, facingMode: dev ? undefined : 'user', width: { ideal: 640 }, height: { ideal: 640 }, frameRate: { ideal: 30 } }, audio: false })
    .then((s) => { v.srcObject = s; v.play().catch(() => {}); })
    .catch(() => { msg.hidden = false; msg.textContent = 'The camera could not be opened.'; });
  document.getElementById('bigger').onclick = () => window.sr.ctl('cam-bigger');
  document.getElementById('smaller').onclick = () => window.sr.ctl('cam-smaller');
  window.addEventListener('wheel', (e) => window.sr.ctl(e.deltaY < 0 ? 'cam-bigger' : 'cam-smaller'), { passive: true });
})();
