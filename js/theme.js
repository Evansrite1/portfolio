/* Light and dark mode for every page of the portfolio and the tools.
   Loaded in <head> without defer, so a saved choice is applied before the page paints (no flash).
   With no saved choice the page follows the phone or computer setting. The sun and moon button saves a choice. */
(function () {
  var KEY = 'evans-theme', d = document.documentElement, mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function saved() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : ''; } catch (e) { return ''; } }
  function current() { return d.getAttribute('data-theme') || (mq && mq.matches ? 'dark' : 'light'); }
  function paintBar() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; (document.head || d).appendChild(m); }
    m.content = current() === 'dark' ? '#16130f' : '#f7f4ef';
  }
  var s = saved(); if (s) d.setAttribute('data-theme', s);
  paintBar();
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (!saved()) { paintBar(); sync(); } });

  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8z"/></svg>';
  var btn;
  function sync() {
    if (!btn) return;
    var dark = current() === 'dark';
    btn.innerHTML = dark ? SUN : MOON;
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = btn.getAttribute('aria-label');
  }
  function mount() {
    if (document.getElementById('theme-btn')) return;
    var css = document.createElement('style');
    css.textContent = '.theme-btn{flex:none;width:38px;height:38px;border-radius:50%;display:inline-grid;place-items:center;padding:0;cursor:pointer;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 22%,transparent);transition:transform .3s,border-color .3s,background .3s}'
      + '.theme-btn:hover{transform:rotate(-18deg);border-color:currentColor}'
      + '.theme-btn svg{width:18px;height:18px}'
      + '.theme-btn.float{position:fixed;left:16px;bottom:16px;z-index:90;background:color-mix(in srgb,Canvas 85%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}'
      + 'header.site .theme-btn{margin-left:auto;margin-right:10px}'
      + 'header.th nav .theme-btn{width:32px;height:32px;margin-left:4px;vertical-align:middle}header.th nav .theme-btn svg{width:16px;height:16px}'
      + '@media (min-width:861px){header.site .theme-btn{order:3;margin:0 0 0 14px}}';
    document.head.appendChild(css);
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'theme-btn'; btn.className = 'theme-btn';
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paintBar(); sync();
    });
    var site = document.querySelector('header.site'), th = document.querySelector('header.th .top, header.th');
    if (site) { var tog = site.querySelector('.nav-toggle'); site.insertBefore(btn, tog || null); }
    else if (th) { var nav = th.querySelector('nav'); if (nav) nav.appendChild(btn); else th.appendChild(btn); }
    else { btn.classList.add('float'); document.body.appendChild(btn); }
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
