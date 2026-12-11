(function () {
  const $ = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const t = $('t'), bar = $('bar'), p = $('p');
  $('mic').hidden = !q.get('mic'); $('sys').hidden = !q.get('sys');
  $('draw').hidden = $('clear').hidden = !q.get('draw');
  window.sr.onTick((s) => { t.textContent = s.text; bar.classList.toggle('paused', !!s.paused); p.textContent = s.paused ? 'Resume' : 'Pause'; });
  window.sr.onLevels((l) => {
    $('lv-mic').style.height = Math.round((l.mic || 0) * 100) + '%';
    $('lv-sys').style.height = Math.round((l.sys || 0) * 100) + '%';
  });
  window.sr.onState((s) => {
    if ('micMuted' in s) $('mic').classList.toggle('muted', !!s.micMuted);
    if ('sysMuted' in s) $('sys').classList.toggle('muted', !!s.sysMuted);
    if ('drawing' in s) $('draw').classList.toggle('on', !!s.drawing);
  });
  p.onclick = () => window.sr.ctl('pause');
  $('s').onclick = () => window.sr.ctl('stop');
  $('mic').onclick = () => window.sr.ctl('mute-mic');
  $('sys').onclick = () => window.sr.ctl('mute-sys');
  $('draw').onclick = () => window.sr.ctl('draw');
  $('clear').onclick = () => window.sr.ctl('clear');
})();
