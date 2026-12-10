/* Work mockups: each scene flies in when it scrolls into view, and tilts toward the mouse while you hover it. */
(function () {
  var stages = [].slice.call(document.querySelectorAll('.mk-stage'));
  if (!stages.length) return;
  if (!('IntersectionObserver' in window)) { stages.forEach(function (s) { s.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.25 });
  stages.forEach(function (s) { io.observe(s); });
  // a hidden tab panel has no size, so its scenes come in when the tab opens
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.mk-tab')) return;
    setTimeout(function () { stages.forEach(function (s) { if (s.offsetParent) s.classList.add('in'); }); }, 30);
  });
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  stages.forEach(function (s) {
    var card = s.closest('.mk') || s;
    card.addEventListener('pointermove', function (e) {
      var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      s.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      s.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', function () { s.style.setProperty('--ry', '0deg'); s.style.setProperty('--rx', '0deg'); });
  });
})();
