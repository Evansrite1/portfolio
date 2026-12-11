/* Presenter designs: one drawing routine shared by the control window, the designer and the TV screen, so a design looks the same everywhere.
   A design is drawn at its own size (for example 1920 x 1080 pixels) and then scaled to fit the box it is shown in.
   design = { id, name, w, h, pages: [ { bg, els: [ element ] } ] }
   element = { id, type: 'text' | 'rect' | 'ellipse' | 'line' | 'image', x, y, w, h, rot, op, ... } */
(function () {
  'use strict';
  var CSS = '.pd{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:#000;contain:layout paint}' +
    '.pd .pdb{position:absolute;inset:0}.pd .pdb img,.pd .pdb video{width:100%;height:100%;object-fit:cover;display:block}' +
    '.pd .pdd{position:absolute;inset:0;background:#000;pointer-events:none}' +
    '.pd .pe{position:absolute;box-sizing:border-box}' +
    '.pd .pe.t{display:flex;flex-direction:column}' +
    '.pd .pe.t>div{white-space:pre-wrap;overflow-wrap:break-word;width:100%;paint-order:stroke fill}' +
    '.pd .pe.i img{width:100%;height:100%;display:block}' +
    '.pdw{position:absolute;inset:0;overflow:hidden}';
  function injectCss() {
    if (document.getElementById('pd-css')) return;
    var s = document.createElement('style'); s.id = 'pd-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s);
  }
  if (document.readyState !== 'loading') injectCss(); else document.addEventListener('DOMContentLoaded', injectCss);
  injectCss();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var urls = typeof WeakMap === 'function' ? new WeakMap() : null;
  function blobUrl(b) {
    if (!b) return '';
    if (typeof b === 'string') return b;
    if (urls) { var u = urls.get(b); if (u) return u; u = URL.createObjectURL(b); urls.set(b, u); return u; }
    return URL.createObjectURL(b);
  }
  var FONTS = [
    ['System', 'system-ui, "Segoe UI", Roboto, Arial, sans-serif'],
    ['Arial', 'Arial, Helvetica, sans-serif'],
    ['Arial Black', '"Arial Black", "Arial Bold", Gadget, sans-serif'],
    ['Segoe UI', '"Segoe UI", "Helvetica Neue", Arial, sans-serif'],
    ['Calibri', 'Calibri, Carlito, "Segoe UI", sans-serif'],
    ['Verdana', 'Verdana, Geneva, sans-serif'],
    ['Tahoma', 'Tahoma, Verdana, sans-serif'],
    ['Trebuchet', '"Trebuchet MS", "Lucida Grande", sans-serif'],
    ['Impact', 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif'],
    ['Georgia', 'Georgia, "Times New Roman", serif'],
    ['Times', '"Times New Roman", Times, serif'],
    ['Palatino', '"Palatino Linotype", Palatino, "Book Antiqua", serif'],
    ['Cambria', 'Cambria, Georgia, serif'],
    ['Garamond', 'Garamond, "EB Garamond", Georgia, serif'],
    ['Courier', '"Courier New", Courier, monospace'],
    ['Script', '"Segoe Script", "Brush Script MT", "Apple Chancery", cursive'],
    ['Handwriting', '"Segoe Print", "Comic Sans MS", "Marker Felt", cursive'],
    ['Comic', '"Comic Sans MS", "Comic Neue", cursive']
  ];
  function fontOf(name) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i][0] === name) return FONTS[i][1]; return name || FONTS[0][1]; }

  function bgCss(bg) {
    bg = bg || { type: 'color', color: '#000000' };
    if (bg.type === 'gradient') return 'background:linear-gradient(' + (+bg.angle || 0) + 'deg,' + (bg.g1 || '#14213d') + ',' + (bg.g2 || '#e8453c') + ')';
    if (bg.type === 'radial') return 'background:radial-gradient(circle at 50% 45%,' + (bg.g1 || '#2c2c54') + ',' + (bg.g2 || '#000') + ')';
    return 'background:' + (bg.color || '#000');
  }
  function shadowCss(e) {
    if (!e.shadow || !e.shadow.on) return '';
    var s = e.shadow; return 'text-shadow:' + (+s.x || 0) + 'px ' + (s.y == null ? 4 : +s.y) + 'px ' + (s.blur == null ? 12 : +s.blur) + 'px ' + (s.color || 'rgba(0,0,0,.8)') + ';';
  }
  function outlineCss(e) {
    if (!e.outline || !e.outline.on || !(+e.outline.width)) return '';
    return '-webkit-text-stroke:' + (+e.outline.width * 2) + 'px ' + (e.outline.color || '#000') + ';';
  }
  function boxCss(e) {
    return 'left:' + (+e.x || 0) + 'px;top:' + (+e.y || 0) + 'px;width:' + Math.max(1, +e.w || 1) + 'px;height:' + Math.max(1, +e.h || 1) + 'px;' +
      (e.rot ? 'transform:rotate(' + (+e.rot) + 'deg);' : '') + (e.op != null && e.op < 1 ? 'opacity:' + Math.max(0, +e.op) + ';' : '');
  }
  function hasTok(t) { return /\{(countdown|clock|date)\}/.test(t || ''); }
  function fmt(s) { s = Math.max(0, s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60); return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function fillTok(t, end, endText) {
    return String(t || '').replace(/\{countdown\}/g, function () { if (!end) return '5:00'; var left = Math.ceil((end - Date.now()) / 1000); return left > 0 ? fmt(left) : (endText || '0:00'); })
      .replace(/\{clock\}/g, function () { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })
      .replace(/\{date\}/g, function () { return new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }); });
  }
  function elHtml(e, o) {
    var css = boxCss(e), u = o.urlFor || blobUrl;
    if (e.type === 'text') {
      var J = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };
      css += 'justify-content:' + (J[e.valign] || 'center') + ';' + (e.fill ? 'background:' + e.fill + ';' : '') + (e.radius ? 'border-radius:' + e.radius + 'px;' : '') + (e.pad ? 'padding:' + e.pad + 'px;' : '');
      var t = e.text == null ? '' : String(e.text), tok = hasTok(t);
      var ts = 'font-family:' + fontOf(e.font).replace(/"/g, "'") + ';font-size:' + (+e.size || 60) + 'px;font-weight:' + (e.weight || 700) + ';' + (e.italic ? 'font-style:italic;' : '') +
        'color:' + (e.color || '#fff') + ';text-align:' + (e.align || 'center') + ';line-height:' + (e.lh || 1.2) + ';' + (e.ls ? 'letter-spacing:' + e.ls + 'px;' : '') +
        (e.upper ? 'text-transform:uppercase;' : '') + shadowCss(e) + outlineCss(e);
      return '<div class="pe t" data-eid="' + esc(e.id || '') + '"' + (e.role ? ' data-role="' + esc(e.role) + '"' : '') + ' style="' + css + '"><div' + (e.fit !== false ? ' data-fit="' + (+e.size || 60) + '"' : '') + (tok ? ' data-tpl="' + esc(t) + '"' : '') + ' style="' + ts + '">' + esc(tok ? fillTok(t, o.end, o.endText) : t) + '</div></div>';
    }
    if (e.type === 'image') {
      var src = e.blob ? u(e.blob) : (e.src || '');
      return '<div class="pe i" data-eid="' + esc(e.id || '') + '" style="' + css + (e.radius ? 'border-radius:' + e.radius + 'px;overflow:hidden;' : '') + '">' + (src ? '<img alt="" draggable="false" src="' + esc(src) + '" style="object-fit:' + (e.fitMode || 'contain') + '">' : '') + '</div>';
    }
    var stroke = e.strokeW ? 'border:' + e.strokeW + 'px solid ' + (e.stroke || '#fff') + ';' : '';
    if (e.type === 'ellipse') return '<div class="pe s" data-eid="' + esc(e.id || '') + '" style="' + css + 'border-radius:50%;background:' + (e.fill || '#fff') + ';' + stroke + '"></div>';
    if (e.type === 'line') return '<div class="pe s" data-eid="' + esc(e.id || '') + '" style="' + css + 'background:' + (e.fill || '#fff') + ';border-radius:' + (e.radius || 0) + 'px"></div>';
    return '<div class="pe s" data-eid="' + esc(e.id || '') + '" style="' + css + 'background:' + (e.fill || '#fff') + ';' + stroke + (e.radius ? 'border-radius:' + e.radius + 'px;' : '') + '"></div>';
  }
  /* page: { bg, els }; o: { w, h, thumb, urlFor, end, endText } */
  function pageHtml(page, o) {
    o = o || {}; page = page || {};
    var W = o.w || 1920, H = o.h || 1080, bg = page.bg || {}, u = o.urlFor || blobUrl, h = '';
    h += '<div class="pd" data-w="' + W + '" data-h="' + H + '"' + (o.end ? ' data-end="' + o.end + '"' : '') + (o.endText ? ' data-endtext="' + esc(o.endText) + '"' : '') + ' style="width:' + W + 'px;height:' + H + 'px;' + bgCss(bg) + '">';
    if (bg.type === 'image' && (bg.blob || bg.src)) h += '<div class="pdb"><img alt="" draggable="false" src="' + esc(bg.blob ? u(bg.blob) : bg.src) + '" style="object-fit:' + (bg.fit || 'cover') + '"></div>';
    else if (bg.type === 'video' && (bg.blob || bg.src)) {
      if (o.thumb) h += bg.thumb ? '<div class="pdb"><img alt="" src="' + esc(bg.thumb) + '"></div>' : '';
      else h += '<div class="pdb"><video muted loop autoplay playsinline src="' + esc(bg.blob ? u(bg.blob) : bg.src) + '"></video></div>';
    }
    if (bg.dim) h += '<div class="pdd" style="opacity:' + Math.max(0, Math.min(0.9, +bg.dim)) + '"></div>';
    (page.els || []).forEach(function (e) { if (!e.hidden) h += elHtml(e, o); });
    return h + '</div>';
  }
  function html(d, o) { o = o || {}; var p = o.page || (d.pages ? d.pages[o.n || 0] : d.page) || {}; return '<div class="pdw">' + pageHtml(p, { w: d.w, h: d.h, thumb: o.thumb, urlFor: o.urlFor, end: o.end || d.end, endText: o.endText || d.endText }) + '</div>'; }

  /* scale every design inside root to its box, then shrink long words until they fit */
  function layout(root) {
    root = root || document;
    var list = root.querySelectorAll ? root.querySelectorAll('.pd') : [];
    [].forEach.call(list, function (pd) {
      var box = pd.parentNode; if (!box) return;
      var cw = box.clientWidth, ch = box.clientHeight; if (!cw || !ch) return;
      var W = +pd.dataset.w || 1920, H = +pd.dataset.h || 1080, s = Math.min(cw / W, ch / H);
      pd.style.transform = 'translate(' + ((cw - W * s) / 2) + 'px,' + ((ch - H * s) / 2) + 'px) scale(' + s + ')';
      fit(pd);
      [].forEach.call(pd.querySelectorAll('video'), function (v) { if (v.paused && v.autoplay) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } });
    });
  }
  function fit(pd) {
    [].forEach.call(pd.querySelectorAll('[data-fit]'), function (t) {
      var box = t.parentNode, max = +t.dataset.fit || 60;
      var availH = box.clientHeight - (parseFloat(box.style.paddingTop) || 0) * 2, availW = box.clientWidth;
      if (!availH || !availW) return;
      var key = max + ':' + availW + 'x' + availH + ':' + t.textContent.length + ':' + t.textContent.slice(0, 40);
      if (t.dataset.fk === key) return; t.dataset.fk = key;
      t.style.fontSize = max + 'px';
      if (t.scrollHeight <= availH + 1 && t.scrollWidth <= availW + 1) return;
      var lo = 6, hi = max;
      for (var i = 0; i < 11; i++) { var mid = (lo + hi) / 2; t.style.fontSize = mid + 'px'; if (t.scrollHeight <= availH + 1 && t.scrollWidth <= availW + 1) lo = mid; else hi = mid; }
      t.style.fontSize = Math.floor(lo * 10) / 10 + 'px';
    });
  }
  /* live words: {countdown}, {clock} and {date} keep changing on every screen */
  setInterval(function () {
    var list = document.querySelectorAll('.pd [data-tpl]');
    [].forEach.call(list, function (t) { var pd = t.closest('.pd'); var v = fillTok(t.dataset.tpl, pd && +pd.dataset.end, pd && pd.dataset.endtext); if (t.textContent !== v) t.textContent = v; });
  }, 500);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function (ents) { ents.forEach(function (en) { layout(en.target); }); });
    window.__pdObserve = function (box) { try { ro.observe(box); } catch (e) { /* not observable */ } };
  } else window.__pdObserve = function () {};
  function mount(box, d, o) {
    box.innerHTML = html(d, o); window.__pdObserve(box); layout(box);
    setTimeout(function () { layout(box); }, 60);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { [].forEach.call(box.querySelectorAll('[data-fk]'), function (t) { t.dataset.fk = ''; }); layout(box); });
    return box.firstChild;
  }

  /* themes: a design with a "main" text box (and maybe a "ref" box) holds the words of a song or a verse */
  function clone(o) { var c = {}; for (var k in o) c[k] = o[k]; return c; }
  function applyTheme(d, s) {
    var src = (d.pages && d.pages[0]) || { bg: { type: 'color', color: '#000' }, els: [] }, W = d.w || 1920, H = d.h || 1080;
    var page = { bg: src.bg, els: (src.els || []).map(clone) }, find = function (r) { for (var i = 0; i < page.els.length; i++) if (page.els[i].role === r) return page.els[i]; return null; };
    var main = find('main'), ref = find('ref');
    if (!main) { main = { id: 'main', type: 'text', role: 'main', x: W * 0.07, y: H * 0.1, w: W * 0.86, h: H * 0.72, size: Math.round(H * 0.085), weight: 800, color: '#ffffff', align: 'center', valign: 'middle', lh: 1.2, shadow: { on: true, color: 'rgba(0,0,0,.75)', blur: 14, y: 4 } }; page.els.push(main); }
    main.text = s.text || '';
    if (s.ref) {
      if (!ref) { ref = clone(main); ref.id = 'ref'; ref.role = 'ref'; ref.y = main.y + main.h + H * 0.01; ref.h = H * 0.08; ref.size = Math.round(main.size * 0.45); ref.weight = 600; ref.valign = 'top'; page.els.push(ref); }
      ref.text = s.ref;
    } else if (ref) ref.text = '';
    if (s.text2) {
      var gap = W * 0.03, half = (main.w - gap) / 2, m2 = clone(main), r2 = ref ? clone(ref) : null;
      main.w = half; m2.id = 'main2'; m2.role = 'main2'; m2.x = main.x + half + gap; m2.w = half; m2.text = s.text2; page.els.push(m2);
      if (ref) { ref.w = half; r2.id = 'ref2'; r2.role = 'ref2'; r2.x = m2.x; r2.w = half; r2.text = s.ref2 || ''; page.els.push(r2); }
    }
    return { w: W, h: H, page: page };
  }
  function textOf(page) { return (page && page.els || []).filter(function (e) { return e.type === 'text' && e.text; }).map(function (e) { return e.text; }).join('\n'); }

  window.PDesign = { html: html, pageHtml: pageHtml, layout: layout, mount: mount, applyTheme: applyTheme, textOf: textOf, FONTS: FONTS, fontOf: fontOf, blobUrl: blobUrl, fillTok: fillTok, hasTok: hasTok, bgCss: bgCss };
})();
