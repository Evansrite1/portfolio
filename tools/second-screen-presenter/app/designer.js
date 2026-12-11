/* Design mode: make slides, announcements and song or scripture looks, Canva style, inside the Presenter.
   Designs are kept in this browser (IndexedDB, "designs"). They are drawn by design-render.js, the same code the TV screen uses,
   so what you make here is what the audience sees. */
(function () {
  'use strict';
  var S = window.__ss, PD = window.PDesign;
  if (!S || !PD) return;
  var $ = function (id) { return document.getElementById(id); }, esc = S.esc, ic = S.ic;

  /* ------------------------------------------------------------------ the saved designs */
  var designs = [], loaded = null;
  function uid(p) { return (p || 'd') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function deep(o) {
    if (o == null || typeof o !== 'object' || (typeof Blob !== 'undefined' && o instanceof Blob)) return o;
    if (Array.isArray(o)) return o.map(deep);
    var c = {}; for (var k in o) c[k] = deep(o[k]); return c;
  }
  function hasCountdown(d) { return (d.pages || []).some(function (p) { return (p.els || []).some(function (e) { return e.type === 'text' && /\{countdown\}/.test(e.text || ''); }); }); }
  function makeItem(d) {
    var many = d.pages.length > 1, it = {
      kind: 'design', name: d.name || 'Design', designId: d.id, dver: d.updated || 0,
      slides: d.pages.map(function (p, i) { return { label: many ? 'Page ' + (i + 1) : 'Design', text: PD.textOf(p) || d.name || 'Design', design: { w: d.w, h: d.h, page: p } }; })
    };
    if (hasCountdown(d)) { it.cdSecs = Math.max(1, Math.round((+d.countdownMins || 5) * 60)); it.endText = d.endText || ''; }
    return it;
  }
  var Lib = {
    load: function () {
      if (loaded) return loaded;
      loaded = S.idb.all('designs').then(function (rows) {
        designs = rows.filter(function (r) { return r && r.id && Array.isArray(r.pages); }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
        renderLib(); return designs;
      });
      return loaded;
    },
    get: function (id) { for (var i = 0; i < designs.length; i++) if (designs[i].id === id) return designs[i]; return null; },
    all: function () { return designs; },
    itemFor: function (id) { var d = Lib.get(id); return d ? makeItem(d) : null; },
    save: function (d) {
      d.updated = Date.now();
      var i = designs.map(function (x) { return x.id; }).indexOf(d.id);
      if (i >= 0) designs[i] = d; else designs.unshift(d);
      designs.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
      renderLib(); afterSave(d);
      return S.idb.put(d.id, d, 'designs');
    },
    remove: function (id) {
      designs = designs.filter(function (x) { return x.id !== id; });
      var t = S.dtheme; if (t.song === id) S.setDesignTheme('song', null); if (t.verse === id) S.setDesignTheme('verse', null);
      renderLib(); return S.idb.del(id, 'designs');
    }
  };
  window.PDesignLib = Lib;
  function afterSave(d) {
    S.items.forEach(function (it) { if (it.kind === 'design' && it.designId === d.id) { var n = makeItem(d); it.slides = n.slides; it.dver = d.updated; it.name = d.name || it.name; if (n.cdSecs) it.cdSecs = n.cdSecs; } });
    S.themesChanged();
  }

  /* ------------------------------------------------------------------ templates */
  function T(o) { var e = { id: uid('e'), op: 1, rot: 0 }; for (var k in o) e[k] = o[k]; return e; }
  function txt(o) {
    return T(Object.assign({ type: 'text', font: 'System', weight: 700, color: '#ffffff', align: 'center', valign: 'middle', lh: 1.2, shadow: { on: false, color: '#000000', blur: 12, x: 0, y: 4 }, outline: { on: false, color: '#000000', width: 2 } }, o));
  }
  var TEMPLATES = [
    { id: 'blank', n: 'Blank', make: function (W, H) { return { pages: [{ bg: { type: 'color', color: '#000000' }, els: [] }] }; } },
    { id: 'lyrics', n: 'Song words', make: function (W, H) {
      return { name: 'Song words', pages: [{ bg: { type: 'gradient', g1: '#1b2a6b', g2: '#5b1f6e', angle: 135 }, els: [
        txt({ role: 'main', text: 'Amazing grace, how sweet the sound\nThat saved a wretch like me', x: W * 0.07, y: H * 0.12, w: W * 0.86, h: H * 0.66, size: Math.round(H * 0.08), weight: 800, shadow: { on: true, color: '#000000', blur: 18, x: 0, y: 4 } }),
        txt({ role: 'ref', text: 'Song title | Writer', x: W * 0.1, y: H * 0.85, w: W * 0.8, h: H * 0.07, size: Math.round(H * 0.03), weight: 500, color: '#d7d9f5' })
      ] }] };
    } },
    { id: 'scripture', n: 'Bible verse', make: function (W, H) {
      return { name: 'Bible verse', pages: [{ bg: { type: 'radial', g1: '#26324f', g2: '#05070d' }, els: [
        T({ type: 'line', x: W * 0.08, y: H * 0.13, w: W * 0.12, h: Math.max(4, H * 0.006), fill: '#f2c14e' }),
        txt({ role: 'main', text: 'For God so loved the world, that he gave his only begotten Son', font: 'Georgia', x: W * 0.08, y: H * 0.18, w: W * 0.84, h: H * 0.6, size: Math.round(H * 0.075), weight: 600, align: 'left', lh: 1.25 }),
        txt({ role: 'ref', text: 'John 3:16 (KJV)', x: W * 0.08, y: H * 0.81, w: W * 0.84, h: H * 0.08, size: Math.round(H * 0.04), weight: 700, align: 'right', color: '#f2c14e' })
      ] }] };
    } },
    { id: 'announce', n: 'Announcement', make: function (W, H) {
      return { name: 'Announcement', pages: [{ bg: { type: 'color', color: '#0f3b50' }, els: [
        T({ type: 'rect', x: 0, y: 0, w: W * 0.36, h: H, fill: '#2ec4d6' }),
        T({ type: 'ellipse', x: W * 0.06, y: H * 0.26, w: W * 0.24, h: W * 0.24, fill: '#0f3b50', op: 0.25 }),
        txt({ text: 'THIS WEEK', x: W * 0.42, y: H * 0.16, w: W * 0.5, h: H * 0.08, size: Math.round(H * 0.04), weight: 800, align: 'left', color: '#2ec4d6', ls: 6 }),
        txt({ text: 'Church picnic', x: W * 0.42, y: H * 0.25, w: W * 0.52, h: H * 0.2, size: Math.round(H * 0.11), weight: 900, align: 'left' }),
        txt({ text: 'Saturday at 2 pm\nCity park, by the lake', x: W * 0.42, y: H * 0.5, w: W * 0.52, h: H * 0.2, size: Math.round(H * 0.05), weight: 500, align: 'left', valign: 'top', color: '#d9f3f7' }),
        txt({ text: 'Bring a friend and something to share', x: W * 0.42, y: H * 0.78, w: W * 0.52, h: H * 0.08, size: Math.round(H * 0.035), weight: 600, align: 'left', color: '#2ec4d6' })
      ] }] };
    } },
    { id: 'sermon', n: 'Sermon title', make: function (W, H) {
      return { name: 'Sermon title', pages: [{ bg: { type: 'gradient', g1: '#111111', g2: '#3a1a0a', angle: 160 }, els: [
        txt({ text: 'SUNDAY MESSAGE', x: W * 0.1, y: H * 0.24, w: W * 0.8, h: H * 0.07, size: Math.round(H * 0.035), weight: 700, color: '#ff9f5a', ls: 8 }),
        txt({ text: 'Walking in faith', x: W * 0.06, y: H * 0.32, w: W * 0.88, h: H * 0.22, size: Math.round(H * 0.13), weight: 900, upper: false, shadow: { on: true, color: '#000000', blur: 24, x: 0, y: 6 } }),
        T({ type: 'line', x: W * 0.44, y: H * 0.58, w: W * 0.12, h: Math.max(4, H * 0.005), fill: '#ff9f5a' }),
        txt({ text: 'Pastor name', x: W * 0.1, y: H * 0.62, w: W * 0.8, h: H * 0.08, size: Math.round(H * 0.045), weight: 500, color: '#e9e2da' })
      ] }] };
    } },
    { id: 'countdown', n: 'Countdown', make: function (W, H) {
      return { name: 'Countdown', countdownMins: 5, endText: 'Welcome', pages: [{ bg: { type: 'gradient', g1: '#0b1d12', g2: '#1f5130', angle: 135 }, els: [
        txt({ text: 'Service starts in', x: W * 0.1, y: H * 0.2, w: W * 0.8, h: H * 0.1, size: Math.round(H * 0.055), weight: 600, color: '#cfe3d3' }),
        txt({ text: '{countdown}', x: W * 0.1, y: H * 0.32, w: W * 0.8, h: H * 0.34, size: Math.round(H * 0.26), weight: 800, fit: false }),
        txt({ text: 'Welcome home. Find a seat and say hello.', x: W * 0.1, y: H * 0.72, w: W * 0.8, h: H * 0.08, size: Math.round(H * 0.035), weight: 500, color: '#f2c14e' }),
        txt({ text: '{clock}', x: W * 0.78, y: H * 0.05, w: W * 0.18, h: H * 0.07, size: Math.round(H * 0.035), weight: 600, align: 'right', color: '#cfe3d3' })
      ] }] };
    } },
    { id: 'welcome', n: 'Welcome', make: function (W, H) {
      return { name: 'Welcome', pages: [{ bg: { type: 'gradient', g1: '#ffd9b0', g2: '#e4572e', angle: 200 }, els: [
        txt({ text: 'Welcome', font: 'Script', x: W * 0.1, y: H * 0.26, w: W * 0.8, h: H * 0.3, size: Math.round(H * 0.2), weight: 700, color: '#ffffff', shadow: { on: true, color: '#7a2a10', blur: 20, x: 0, y: 6 } }),
        txt({ text: 'We are glad you are here', x: W * 0.1, y: H * 0.6, w: W * 0.8, h: H * 0.09, size: Math.round(H * 0.05), weight: 600, color: '#fff4e6' })
      ] }] };
    } }
  ];
  function outRatio() { var o = S.outputSize && S.outputSize(); return o && o.w && o.h ? Math.max(1, Math.min(2.4, o.w / o.h)) : 16 / 9; }
  function newDesign(tplId, ratio) {
    var W = 1920, H = Math.round(1920 / (ratio || outRatio())), t = TEMPLATES.filter(function (x) { return x.id === tplId; })[0] || TEMPLATES[0], r = t.make(W, H);
    return { id: uid('d'), name: r.name || 'My design', w: W, h: H, pages: r.pages, countdownMins: r.countdownMins, endText: r.endText, created: Date.now() };
  }

  /* ------------------------------------------------------------------ styles */
  var css = document.createElement('style');
  css.textContent = '.dzlib{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}' +
    '.dzc{border:1px solid var(--line2);border-radius:10px;background:var(--p2);overflow:hidden;display:grid}' +
    '.dzc .th{position:relative;aspect-ratio:16/9;background:#000;cursor:pointer;overflow:hidden}' +
    '.dzc .nm{padding:5px 8px 0;font-size:.76rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dzc .tg{padding:0 8px;font-size:.64rem;color:var(--ok);font-weight:700;min-height:.9em}' +
    '.dzc .ac{display:flex;gap:4px;padding:5px 6px 6px}.dzc .ac .b{flex:1;padding:4px 6px}' +
    '.dztpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
    '.dztpl button{padding:0;border:2px solid var(--line2);border-radius:10px;overflow:hidden;background:var(--p2);text-align:left;color:var(--ink)}' +
    '.dztpl button:hover,.dztpl button:focus-visible{border-color:var(--acc)}.dztpl .th{position:relative;aspect-ratio:16/9;background:#000}.dztpl span{display:block;padding:5px 8px;font-size:.76rem;font-weight:700}' +
    '.dz-ed{position:fixed;inset:0;z-index:120;background:var(--bg);display:grid;grid-template-rows:auto minmax(0,1fr) auto;color:var(--ink)}' +
    '.dz-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;background:var(--h);border-bottom:1px solid var(--line)}' +
    '.dz-top .inp{width:200px;max-width:40vw;background:var(--p2);border:1px solid var(--line2);border-radius:7px;padding:5px 8px}' +
    '.dz-top .sep{width:1px;height:22px;background:var(--line2);margin:0 2px}' +
    '.dz-mid{display:grid;grid-template-columns:minmax(0,1fr) 300px;min-height:0}' +
    '.dz-area{position:relative;overflow:hidden;background:repeating-conic-gradient(var(--p) 0 25%,var(--p2) 0 50%) 0 0/24px 24px;touch-action:none}' +
    '.dz-stage{position:absolute;box-shadow:0 10px 40px rgba(0,0,0,.5);overflow:hidden;background:#000}' +
    '.dz-stage .pe{cursor:move}.dz-stage [contenteditable]{cursor:text;outline:2px dashed rgba(255,255,255,.6);outline-offset:4px;-webkit-user-modify:read-write-plaintext-only}' +
    '.dz-ov{position:absolute;pointer-events:none}' +
    '.dz-box{position:absolute;border:2px solid #4c8dff;box-sizing:border-box;pointer-events:auto;cursor:move;touch-action:none}' +
    '.dz-box.edit{pointer-events:none;border-style:dashed}' +
    '.dz-h{position:absolute;width:14px;height:14px;background:#fff;border:2px solid #4c8dff;border-radius:3px;pointer-events:auto;touch-action:none;box-sizing:border-box}' +
    '.dz-h.r{border-radius:50%;cursor:grab;background:#4c8dff;border-color:#fff}' +
    '.dz-h.r::after{content:"";position:absolute;left:5px;top:12px;width:2px;height:16px;background:#4c8dff}' +
    '.dz-g{position:absolute;background:#ff4fa3;pointer-events:none}' +
    '.dz-props{background:var(--p);border-left:1px solid var(--line);overflow:auto;padding:10px;display:flex;flex-direction:column;gap:10px;min-height:0}.dz-props>*{flex:none}.dz-props .seg button{padding:6px 2px;font-size:.72rem}' +
    '.dz-props h3{margin:0;font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}' +
    '.dz-props .r3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.dz-props .r4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}' +
    '.dz-props input[type=number],.dz-props input[type=text],.dz-props select,.dz-props textarea{width:100%;background:var(--p2);border:1px solid var(--line2);border-radius:7px;padding:5px 7px;min-width:0}' +
    '.dz-props input[type=color]{width:100%;height:30px;padding:0 2px;border:1px solid var(--line2);border-radius:7px;background:var(--p2)}' +
    '.dz-props input[type=range]{width:100%;accent-color:var(--acc)}.dz-props textarea{min-height:70px;resize:vertical}' +
    '.dz-props label{font-size:.7rem;color:var(--soft);font-weight:600;display:grid;gap:3px}' +
    '.dz-props .ck{display:flex;align-items:center;gap:6px;font-size:.76rem}.dz-props .ck input{width:auto}' +
    '.dz-props .grp{display:grid;gap:7px;border-top:1px solid var(--line);padding-top:9px}' +
    '.dz-layers{display:grid;gap:3px}.dz-layers button{display:flex;gap:6px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--p2);border-radius:6px;padding:4px 7px;font-size:.74rem;color:var(--soft);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
    '.dz-layers button[aria-pressed=true]{border-color:#4c8dff;color:var(--ink)}' +
    '.dz-pages{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;padding:6px 10px;background:var(--h);border-top:1px solid var(--line);overflow-x:hidden;overflow-y:auto;max-height:30vh}.dz-top{min-width:0}.dz-tplbox{overflow-x:hidden}' +
    '.dz-pages .pg2{position:relative;flex:none;width:min(120px,22vw);aspect-ratio:16/9;border:2px solid var(--line2);border-radius:6px;overflow:hidden;background:#000;padding:0;cursor:pointer}' +
    '.dz-pages .pg2[aria-pressed=true]{border-color:var(--acc)}.dz-pages .pg2 i{position:absolute;left:4px;bottom:2px;z-index:2;font:700 .62rem ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.6);padding:0 4px;border-radius:4px;font-style:normal}' +
    '.dz-tplbox{position:absolute;inset:48px 20px 70px;z-index:5;background:var(--h);border:1px solid var(--line2);border-radius:14px;padding:16px;overflow:auto;display:grid;gap:12px;align-content:start;box-shadow:0 20px 60px rgba(0,0,0,.6)}' +
    '@media (max-width:900px){.dz-mid{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) 40%}.dz-props{border-left:0;border-top:1px solid var(--line)}}';
  document.head.appendChild(css);

  /* ------------------------------------------------------------------ the Designs tab in the Library */
  var pane = $('pane-designs');
  function themeName(k) { var d = Lib.get(S.dtheme[k]); return d ? d.name : 'the plain look'; }
  function renderLib() {
    if (!pane) return;
    var h = '<div class="row wrap"><button class="b pri" type="button" data-dz="new" style="flex:1">' + ic('plus', 'sm') + 'New design</button></div>' +
      '<p class="help">Make slides, announcements, countdowns and backgrounds. Add pictures from your computer, words, shapes and colours. A design with a "words go here" box can be the look of every song or every Bible verse.</p>' +
      '<p class="help">Songs use <b>' + esc(themeName('song')) + '</b>. Scripture uses <b>' + esc(themeName('verse')) + '</b>.</p>';
    h += designs.length ? '<div class="dzlib">' + designs.map(function (d) {
      var tags = []; if (S.dtheme.song === d.id) tags.push('Songs'); if (S.dtheme.verse === d.id) tags.push('Scripture');
      return '<div class="dzc" data-id="' + esc(d.id) + '"><div class="th" data-dz="show" title="Double click to show it on the screen">' + PD.html(d, { thumb: true }) + '</div><div class="nm">' + esc(d.name || 'Design') + (d.pages.length > 1 ? ' (' + d.pages.length + ' pages)' : '') + '</div><div class="tg">' + (tags.length ? 'Look of ' + tags.join(' and ') : '') + '</div>' +
        '<div class="ac"><button class="b sm" type="button" data-dz="add" title="Add to the service">Add</button><button class="b sm" type="button" data-dz="edit">Edit</button><button class="ib flat" type="button" data-dz="more" aria-label="More for ' + esc(d.name) + '">' + ic('more', 'sm') + '</button></div></div>';
    }).join('') + '</div>' : '<p class="help">No designs yet. Press New design and start from a template.</p>';
    pane.innerHTML = h;
    requestAnimationFrame(function () { PD.layout(pane); });
  }
  if (pane) {
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dz]'); if (!b) return;
      var card = b.closest('.dzc'), d = card && Lib.get(card.dataset.id), a = b.dataset.dz;
      if (a === 'new') { Ed.open(null); return; }
      if (!d) return;
      if (a === 'show') { if (S.isDouble('dz:' + d.id)) S.addItem(makeItem(d), true, true); else S.toast('Double click a design to show it on the screen.'); }
      else if (a === 'add') S.addItem(makeItem(d), false);
      else if (a === 'edit') Ed.open(d.id);
      else if (a === 'more') S.menuAt(b, [
        { label: S.dtheme.song === d.id ? 'Stop using it for songs' : 'Use it as the look of every song', icon: 'music', fn: function () { S.setDesignTheme('song', S.dtheme.song === d.id ? null : d.id); renderLib(); S.say(S.dtheme.song === d.id ? 'Every song now uses "' + d.name + '". Its "words go here" box holds the words.' : 'Songs use the plain look again.'); } },
        { label: S.dtheme.verse === d.id ? 'Stop using it for scripture' : 'Use it as the look of every Bible verse', icon: 'book', fn: function () { S.setDesignTheme('verse', S.dtheme.verse === d.id ? null : d.id); renderLib(); S.say(S.dtheme.verse === d.id ? 'Bible verses now use "' + d.name + '".' : 'Scripture uses the plain look again.'); } },
        { label: 'Show it now', icon: 'monitor', fn: function () { S.addItem(makeItem(d), true, true); } },
        { label: 'Make a copy', icon: 'copy', fn: function () { var c = deep(d); c.id = uid('d'); c.name = (d.name || 'Design') + ' copy'; Lib.save(c); } },
        { sep: true },
        { label: 'Delete', icon: 'trash', fn: function () { if (window.confirm('Delete the design "' + d.name + '"? Anything already in the service stays there until you remove it.')) Lib.remove(d.id); } }
      ]);
    });
    pane.addEventListener('dblclick', function (e) { var t = e.target.closest('.th'), card = t && t.closest('.dzc'), d = card && Lib.get(card.dataset.id); if (d) { e.preventDefault(); } });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-tab="designs"]')) setTimeout(function () { PD.layout(pane); }, 30); });

  /* ------------------------------------------------------------------ the editor */
  var Ed = { open: open, isOpen: function () { return !!root && !root.hidden; } };
  var root = null, stage, ov, area, props, pagesBar, tplBox, cur = null, pg = 0, selId = null, hist = [], redo = [], mergeKey = null, dirty = false, editing = null, scale = 1, clip = null, onDone = null;
  function page() { return cur.pages[pg]; }
  function sel() { if (!selId) return null; var els = page().els; for (var i = 0; i < els.length; i++) if (els[i].id === selId) return els[i]; return null; }
  function snapshot() { return { pages: deep(cur.pages), w: cur.w, h: cur.h, pg: pg }; }
  function pushHist() { hist.push(snapshot()); if (hist.length > 100) hist.shift(); redo = []; }
  function mutate(fn, merge) {
    if (!merge || merge !== mergeKey) pushHist();
    mergeKey = merge || null; fn(); dirty = true; renderStage(); syncButtons();
  }
  function restore(st) { cur.pages = st.pages; cur.w = st.w; cur.h = st.h; pg = Math.min(st.pg || 0, cur.pages.length - 1); if (!sel()) selId = null; dirty = true; mergeKey = null; renderAll(); }
  function undo() { if (!hist.length) return; redo.push(snapshot()); restore(hist.pop()); }
  function redoFn() { if (!redo.length) return; hist.push(snapshot()); restore(redo.pop()); }

  function build() {
    root = document.createElement('div'); root.className = 'dz-ed'; root.id = 'dz-ed'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Design');
    var B = function (id, label, icon, title, cls) { return '<button class="b sm' + (cls ? ' ' + cls : '') + '" type="button" id="' + id + '"' + (title ? ' title="' + title + '"' : '') + '>' + (icon ? ic(icon, 'sm') : '') + label + '</button>'; };
    root.innerHTML = '<div class="dz-top">' +
      '<input id="dz-name" class="inp" type="text" aria-label="Design name" autocomplete="off">' +
      B('dz-undo', 'Undo', '', 'Undo (Ctrl+Z)') + B('dz-redo', 'Redo', '', 'Redo (Ctrl+Y)') + '<span class="sep"></span>' +
      B('dz-add-text', 'Text', 'plus', 'Add words') + B('dz-add-rect', 'Box', '', 'Add a box') + B('dz-add-ellipse', 'Circle', '', 'Add a circle') + B('dz-add-line', 'Line', '', 'Add a line') + B('dz-add-image', 'Picture', 'image', 'Add a picture from this computer') +
      '<span class="sep"></span>' + B('dz-tpl', 'Templates', 'palette', 'Start again from a template') +
      '<span class="sp" style="flex:1"></span>' + B('dz-show', 'Show now', 'monitor', 'Save and show it on the screen') + B('dz-addsvc', 'Add to service', 'plus', 'Save and add it to the service') + B('dz-save', 'Save', '', 'Save (Ctrl+S)', 'pri') + B('dz-close', 'Close', 'x', 'Save and close (Esc)') +
      '</div><div class="dz-mid"><div class="dz-area" id="dz-area"><div class="dz-stage" id="dz-stage"></div><div class="dz-ov" id="dz-ov"></div><div class="dz-tplbox" id="dz-tplbox" hidden></div></div><aside class="dz-props" id="dz-props" aria-label="Settings for the selected part"></aside></div>' +
      '<div class="dz-pages" id="dz-pages" aria-label="Pages"></div>' +
      '<input type="file" id="dz-imgfile" accept="image/*" hidden><input type="file" id="dz-bgfile" hidden>';
    document.body.appendChild(root);
    stage = $('dz-stage'); ov = $('dz-ov'); area = $('dz-area'); props = $('dz-props'); pagesBar = $('dz-pages'); tplBox = $('dz-tplbox');
    $('dz-undo').onclick = undo; $('dz-redo').onclick = redoFn;
    $('dz-add-text').onclick = function () { addEl('text'); }; $('dz-add-rect').onclick = function () { addEl('rect'); }; $('dz-add-ellipse').onclick = function () { addEl('ellipse'); }; $('dz-add-line').onclick = function () { addEl('line'); };
    $('dz-add-image').onclick = function () { $('dz-imgfile').click(); };
    $('dz-imgfile').onchange = function () { var f = this.files[0]; this.value = ''; if (f) addImage(f); };
    $('dz-tpl').onclick = function () { showTemplates(false); };
    $('dz-save').onclick = function () { save(true); };
    $('dz-close').onclick = close;
    $('dz-show').onclick = function () { save(false).then(function () { S.addItem(makeItem(Lib.get(cur.id)), true, true); S.toast('"' + cur.name + '" is on the screen.'); }); };
    $('dz-addsvc').onclick = function () { save(false).then(function () { S.addItem(makeItem(Lib.get(cur.id)), false); }); };
    $('dz-name').addEventListener('input', function () { cur.name = this.value; dirty = true; });
    stage.addEventListener('pointerdown', stageDown);
    stage.addEventListener('dblclick', function (e) { var n = e.target.closest('[data-eid]'); if (n) { var el = findEl(n.dataset.eid); if (el && el.type === 'text') startEdit(el.id); } });
    ov.addEventListener('pointerdown', ovDown);
    area.addEventListener('pointerdown', function (e) { if (e.target === area) { endEdit(); select(null); } }); /* a tap beside the page lets go of the part */
    ov.addEventListener('dblclick', function () { var el = sel(); if (el && el.type === 'text') startEdit(el.id); });
    pagesBar.addEventListener('click', pagesClick);
    props.addEventListener('input', propInput); props.addEventListener('change', propInput); props.addEventListener('click', propClick);
    window.addEventListener('resize', function () { if (Ed.isOpen()) fitStage(); });
    document.addEventListener('keydown', keys, true);
    document.addEventListener('paste', function (e) {
      if (!Ed.isOpen() || editing || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
      var f = [].slice.call((e.clipboardData && e.clipboardData.files) || []).filter(function (x) { return /^image\//.test(x.type); })[0];
      if (f) { e.preventDefault(); addImage(f); }
    });
    if (window.ResizeObserver) new ResizeObserver(function () { if (Ed.isOpen()) fitStage(); }).observe(area);
  }
  function findEl(id) { var els = page().els; for (var i = 0; i < els.length; i++) if (els[i].id === id) return els[i]; return null; }

  function open(id, opt) {
    if (!root) build();
    var d = id ? Lib.get(id) : null;
    cur = d ? deep(d) : null; pg = 0; selId = null; hist = []; redo = []; dirty = false; editing = null; onDone = opt && opt.done;
    root.hidden = false; document.body.style.overflow = 'hidden';
    if (!cur) { cur = newDesign('lyrics'); showTemplates(true); }
    else tplBox.hidden = true;
    renderAll();
  }
  function close() {
    endEdit();
    var p = dirty ? save(false) : Promise.resolve();
    p.then(function () { root.hidden = true; tplBox.hidden = true; document.body.style.overflow = ''; if (onDone) { var f = onDone; onDone = null; f(cur && cur.id); } renderLib(); });
  }
  function save(say) {
    endEdit();
    cur.name = ($('dz-name').value || '').trim() || cur.name || 'My design';
    var copy = deep(cur);
    return Lib.save(copy).then(function () { dirty = false; if (say) S.toast('Design saved.'); });
  }
  function showTemplates(fresh) {
    var W = 1920, H = Math.round(1920 / outRatio());
    tplBox.hidden = false;
    tplBox.innerHTML = '<div class="row"><b style="flex:1">' + (fresh ? 'Start from a template' : 'Templates') + '</b><button class="ib flat" type="button" data-tp="x" aria-label="Close">' + ic('x') + '</button></div>' +
      '<p class="help">' + (fresh ? 'Pick one to start. You can change everything on it.' : 'Pick one to replace this page. Undo brings your page back.') + ' The screen shape is ' + (Math.abs(W / H - 16 / 9) < 0.02 ? '16:9 (wide)' : Math.abs(W / H - 4 / 3) < 0.02 ? '4:3' : W + ' x ' + H) + ', the same as your TV screen when it is open.</p>' +
      '<div class="dztpl">' + TEMPLATES.map(function (t) { var d = newDesign(t.id); return '<button type="button" data-tp="' + t.id + '"><div class="th">' + PD.html(d, { thumb: true }) + '</div><span>' + esc(t.n) + '</span></button>'; }).join('') + '</div>';
    requestAnimationFrame(function () { PD.layout(tplBox); });
    tplBox.onclick = function (e) {
      var b = e.target.closest('[data-tp]'); if (!b) return;
      if (b.dataset.tp === 'x') { tplBox.hidden = true; return; }
      var d = newDesign(b.dataset.tp);
      if (fresh) { var keep = cur.id; cur = d; cur.id = keep; hist = []; redo = []; dirty = true; pg = 0; selId = null; renderAll(); }
      else mutate(function () { cur.pages[pg] = d.pages[0]; if (d.countdownMins && !cur.countdownMins) { cur.countdownMins = d.countdownMins; cur.endText = d.endText; } selId = null; });
      tplBox.hidden = true; renderAll();
    };
  }

  /* drawing */
  function fitStage() {
    var aw = area.clientWidth - 40, ah = area.clientHeight - 40; if (aw < 10 || ah < 10) return;
    scale = Math.min(aw / cur.w, ah / cur.h);
    var w = cur.w * scale, h = cur.h * scale, l = (area.clientWidth - w) / 2, t = (area.clientHeight - h) / 2;
    [stage, ov].forEach(function (x) { x.style.left = l + 'px'; x.style.top = t + 'px'; x.style.width = w + 'px'; x.style.height = h + 'px'; });
    PD.layout(stage); drawSel();
  }
  function renderStage() {
    if (editing) return;
    stage.innerHTML = PD.pageHtml(page(), { w: cur.w, h: cur.h, end: Date.now() + (+cur.countdownMins || 5) * 60000 });
    fitStage(); thumbSoon();
  }
  function renderAll() { $('dz-name').value = cur.name || ''; renderStage(); renderPages(); renderProps(); syncButtons(); }
  function syncButtons() { $('dz-undo').disabled = !hist.length; $('dz-redo').disabled = !redo.length; }
  var thumbT;
  function thumbSoon() { clearTimeout(thumbT); thumbT = setTimeout(renderPages, 300); }
  function renderPages() {
    pagesBar.innerHTML = cur.pages.map(function (p, i) { return '<button type="button" class="pg2" data-pg="' + i + '" aria-pressed="' + (i === pg) + '" aria-label="Page ' + (i + 1) + '"><i>' + (i + 1) + '</i>' + PD.html({ w: cur.w, h: cur.h, pages: [p] }, { thumb: true }) + '</button>'; }).join('') +
      '<button class="b sm" type="button" data-pa="add">' + ic('plus', 'sm') + 'Page</button><button class="b sm" type="button" data-pa="dup">Copy page</button>' +
      '<button class="b sm" type="button" data-pa="left"' + (pg === 0 ? ' disabled' : '') + '>Move left</button><button class="b sm" type="button" data-pa="right"' + (pg >= cur.pages.length - 1 ? ' disabled' : '') + '>Move right</button>' +
      '<button class="b sm" type="button" data-pa="del"' + (cur.pages.length < 2 ? ' disabled' : '') + '>Delete page</button>';
    requestAnimationFrame(function () { PD.layout(pagesBar); });
  }
  function pagesClick(e) {
    var p = e.target.closest('[data-pg]'); if (p) { endEdit(); pg = +p.dataset.pg; selId = null; renderAll(); return; }
    var a = e.target.closest('[data-pa]'); if (!a) return;
    var k = a.dataset.pa;
    mutate(function () {
      if (k === 'add') { cur.pages.splice(pg + 1, 0, { bg: deep(page().bg), els: [] }); pg++; }
      else if (k === 'dup') { var c = deep(page()); c.els.forEach(function (x) { x.id = uid('e'); }); cur.pages.splice(pg + 1, 0, c); pg++; }
      else if (k === 'del' && cur.pages.length > 1) { cur.pages.splice(pg, 1); pg = Math.max(0, pg - 1); }
      else if (k === 'left' && pg > 0) { cur.pages.splice(pg - 1, 0, cur.pages.splice(pg, 1)[0]); pg--; }
      else if (k === 'right' && pg < cur.pages.length - 1) { cur.pages.splice(pg + 1, 0, cur.pages.splice(pg, 1)[0]); pg++; }
      selId = null;
    });
    renderPages(); renderProps();
  }

  /* selection box, handles and guides (screen pixels over the scaled page) */
  var HANDLES = [['nw', -1, -1], ['n', 0, -1], ['ne', 1, -1], ['e', 1, 0], ['se', 1, 1], ['s', 0, 1], ['sw', -1, 1], ['w', -1, 0]];
  function drawSel(guides) {
    var el = sel(); ov.innerHTML = '';
    (guides || []).forEach(function (g) { var d = document.createElement('div'); d.className = 'dz-g'; if (g.x != null) d.style.cssText = 'left:' + (g.x * scale - 1) + 'px;top:0;width:2px;height:100%'; else d.style.cssText = 'top:' + (g.y * scale - 1) + 'px;left:0;height:2px;width:100%'; ov.appendChild(d); });
    if (!el) return;
    var b = document.createElement('div'); b.className = 'dz-box' + (editing ? ' edit' : ''); b.dataset.act = 'move';
    b.style.cssText += 'left:' + el.x * scale + 'px;top:' + el.y * scale + 'px;width:' + Math.max(2, el.w * scale) + 'px;height:' + Math.max(2, el.h * scale) + 'px;transform:rotate(' + (el.rot || 0) + 'deg)';
    if (!editing) {
      HANDLES.forEach(function (h) {
        if (el.type === 'line' && (h[0] === 'n' || h[0] === 's')) return;
        var d = document.createElement('div'); d.className = 'dz-h'; d.dataset.act = 'size'; d.dataset.h = h[0]; d.dataset.sx = h[1]; d.dataset.sy = h[2];
        d.style.left = 'calc(' + ((h[1] + 1) * 50) + '% - 7px)'; d.style.top = 'calc(' + ((h[2] + 1) * 50) + '% - 7px)'; d.style.cursor = h[0] + '-resize'; b.appendChild(d);
      });
      var r = document.createElement('div'); r.className = 'dz-h r'; r.dataset.act = 'rot'; r.title = 'Turn'; r.style.left = 'calc(50% - 7px)'; r.style.top = '-36px'; b.appendChild(r);
    }
    ov.appendChild(b);
  }
  function toDesign(e) { var r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; }
  function stageDown(e) {
    var n = e.target.closest('[data-eid]');
    if (editing) { if (n && n.dataset.eid === editing) return; endEdit(); }
    if (!n) { select(null); return; }
    select(n.dataset.eid); startDrag(e, 'move');
  }
  function ovDown(e) {
    var t = e.target.closest('[data-act]'); if (!t || editing) return;
    startDrag(e, t.dataset.act, t);
  }
  function select(id) { if (selId === id) { drawSel(); return; } selId = id; mergeKey = null; drawSel(); renderProps(); }
  function snapLines(el) {
    var xs = [0, cur.w / 2, cur.w], ys = [0, cur.h / 2, cur.h];
    page().els.forEach(function (o) { if (o.id === el.id || o.hidden) return; xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
    return { xs: xs, ys: ys };
  }
  function snap1(vals, lines, tol) { var best = null; vals.forEach(function (v, i) { lines.forEach(function (l) { var d = l - v; if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d: d, l: l, i: i }; }); }); return best; }
  function startDrag(e, act, handle) {
    var el = sel(); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    var p0 = toDesign(e), s0 = { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot || 0 }, moved = false, lines = snapLines(el), tol = 7 / scale;
    var cx = s0.x + s0.w / 2, cy = s0.y + s0.h / 2, sx = handle ? +handle.dataset.sx : 0, sy = handle ? +handle.dataset.sy : 0, ar = s0.w / Math.max(1, s0.h);
    var pid = e.pointerId; /* the box and handles are redrawn while dragging, so the moves are followed on the whole window */
    function mv(ev) {
      if (ev.pointerId !== pid) return;
      var p = toDesign(ev), dx = p.x - p0.x, dy = p.y - p0.y, guides = [];
      if (!moved && Math.abs(dx) * scale < 2 && Math.abs(dy) * scale < 2) return;
      if (!moved) { moved = true; pushHist(); mergeKey = null; }
      if (act === 'move') {
        var nx = s0.x + dx, ny = s0.y + dy;
        if (!ev.altKey) {
          var bx = snap1([nx, nx + s0.w / 2, nx + s0.w], lines.xs, tol), by = snap1([ny, ny + s0.h / 2, ny + s0.h], lines.ys, tol);
          if (bx) { nx += bx.d; guides.push({ x: bx.l }); } if (by) { ny += by.d; guides.push({ y: by.l }); }
        }
        el.x = nx; el.y = ny;
      } else if (act === 'size') {
        var a = -(s0.rot * Math.PI / 180), ldx = dx * Math.cos(a) - dy * Math.sin(a), ldy = dx * Math.sin(a) + dy * Math.cos(a);
        var w = Math.max(8, s0.w + sx * ldx), h = Math.max(el.type === 'line' ? 2 : 8, s0.h + sy * ldy);
        var keep = (sx && sy) && (ev.shiftKey || el.type === 'image');
        if (keep) { if (w / ar > h) h = w / ar; else w = h * ar; }
        if (!s0.rot && !ev.altKey) {
          if (sx) { var ex = sx > 0 ? s0.x + w : s0.x + s0.w - w, bx2 = snap1([ex], lines.xs, tol); if (bx2) { w += sx > 0 ? bx2.d : -bx2.d; guides.push({ x: bx2.l }); } }
          if (sy) { var ey = sy > 0 ? s0.y + h : s0.y + s0.h - h, by2 = snap1([ey], lines.ys, tol); if (by2) { h += sy > 0 ? by2.d : -by2.d; guides.push({ y: by2.l }); } }
        }
        var r = s0.rot * Math.PI / 180, ox = sx * (w - s0.w) / 2, oy = sy * (h - s0.h) / 2;
        var ncx = cx + ox * Math.cos(r) - oy * Math.sin(r), ncy = cy + ox * Math.sin(r) + oy * Math.cos(r);
        el.w = w; el.h = h; el.x = ncx - w / 2; el.y = ncy - h / 2;
      } else if (act === 'rot') {
        var ang = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
        if (ev.shiftKey) ang = Math.round(ang / 15) * 15; else { var nr = Math.round(ang / 90) * 90; if (Math.abs(ang - nr) < 4) ang = nr; }
        ang = ((ang % 360) + 360) % 360; if (ang > 180) ang -= 360; el.rot = Math.round(ang * 10) / 10;
      }
      liveEl(el); drawSel(guides);
    }
    function up(ev) {
      if (ev && ev.pointerId !== pid) return;
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (moved) { el.x = Math.round(el.x); el.y = Math.round(el.y); el.w = Math.round(el.w); el.h = Math.round(el.h); dirty = true; renderStage(); renderProps(); syncButtons(); } else drawSel();
    }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function liveEl(el) {
    var n = stage.querySelector('[data-eid="' + el.id + '"]'); if (!n) return;
    n.style.left = el.x + 'px'; n.style.top = el.y + 'px'; n.style.width = el.w + 'px'; n.style.height = el.h + 'px'; n.style.transform = el.rot ? 'rotate(' + el.rot + 'deg)' : '';
  }

  /* typing words straight on the page */
  function startEdit(id) {
    var n = stage.querySelector('[data-eid="' + id + '"] > div'); if (!n) return;
    selId = id; editing = id; drawSel(); renderProps();
    var el = findEl(id); if (n.dataset.tpl) n.textContent = el.text || '';
    try { n.contentEditable = 'plaintext-only'; } catch (x) { n.contentEditable = 'true'; }
    if (n.contentEditable !== 'plaintext-only') n.contentEditable = 'true';
    n.focus();
    var r = document.createRange(); r.selectNodeContents(n); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    n.oninput = function () { if (mergeKey !== 'type:' + id) { pushHist(); mergeKey = 'type:' + id; } el.text = n.innerText.replace(/\n$/, ''); dirty = true; var ta = $('dzp-text'); if (ta) ta.value = el.text; syncButtons(); };
    n.onblur = function () { setTimeout(function () { if (editing === id && document.activeElement !== n) endEdit(); }, 0); };
  }
  function endEdit() {
    if (!editing) return;
    var n = stage.querySelector('[data-eid="' + editing + '"] > div'); if (n) { n.contentEditable = 'false'; n.oninput = n.onblur = null; }
    editing = null; mergeKey = null; renderStage(); drawSel();
  }

  /* adding parts */
  function addEl(type) {
    var W = cur.w, H = cur.h, e;
    if (type === 'text') e = txt({ text: 'Your words here', x: W * 0.2, y: H * 0.4, w: W * 0.6, h: H * 0.16, size: Math.round(H * 0.07), shadow: { on: true, color: '#000000', blur: 12, x: 0, y: 4 } });
    else if (type === 'rect') e = T({ type: 'rect', x: W * 0.35, y: H * 0.35, w: W * 0.3, h: H * 0.3, fill: '#ff5b52', radius: 0 });
    else if (type === 'ellipse') e = T({ type: 'ellipse', x: W * 0.4, y: H * 0.3, w: H * 0.4, h: H * 0.4, fill: '#4c8dff' });
    else e = T({ type: 'line', x: W * 0.3, y: H * 0.5, w: W * 0.4, h: Math.max(4, Math.round(H * 0.006)), fill: '#ffffff' });
    mutate(function () { page().els.push(e); selId = e.id; });
    renderProps();
    if (type === 'text') setTimeout(function () { startEdit(e.id); }, 30);
  }
  function addImage(f) {
    if (!/^image\//.test(f.type)) { S.say('Choose a picture file (JPG, PNG, GIF or WebP).', true); return; }
    var im = new Image(), u = URL.createObjectURL(f);
    im.onload = function () {
      var W = cur.w, H = cur.h, r = im.naturalWidth / Math.max(1, im.naturalHeight), w = W * 0.5, h = w / r; if (h > H * 0.7) { h = H * 0.7; w = h * r; }
      var e = T({ type: 'image', blob: f, x: (W - w) / 2, y: (H - h) / 2, w: Math.round(w), h: Math.round(h), fitMode: 'contain', name: f.name });
      mutate(function () { page().els.push(e); selId = e.id; }); renderProps(); URL.revokeObjectURL(u);
    };
    im.onerror = function () { URL.revokeObjectURL(u); S.say('That picture could not be opened.', true); };
    im.src = u;
  }

  /* the settings panel */
  function opt(v, l, cur2) { return '<option value="' + esc(v) + '"' + (String(v) === String(cur2) ? ' selected' : '') + '>' + esc(l) + '</option>'; }
  function num(id, label, v, min, max, step) { return '<label>' + label + '<input type="number" data-p="' + id + '" value="' + (v == null ? '' : Math.round(v * 100) / 100) + '"' + (min != null ? ' min="' + min + '"' : '') + (max != null ? ' max="' + max + '"' : '') + (step ? ' step="' + step + '"' : '') + '></label>'; }
  function col(id, label, v) { return '<label>' + label + '<input type="color" data-p="' + id + '" value="' + esc(hex(v)) + '"></label>'; }
  function hex(v) { v = String(v || '#000000'); if (/^#[0-9a-f]{6}$/i.test(v)) return v; if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]; var m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (m) return '#' + [m[1], m[2], m[3]].map(function (x) { return (+x).toString(16).padStart(2, '0'); }).join(''); return '#000000'; }
  function segBtns(p, list, v) { return '<div class="seg">' + list.map(function (x) { return '<button type="button" data-set="' + p + '" data-v="' + x[0] + '" aria-pressed="' + (String(v) === String(x[0])) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function renderProps() {
    if (!props) return;
    var el = sel(), h = '';
    if (!el) {
      var bg = page().bg || {}, bt = bg.type || 'color';
      h += '<h3>Page ' + (pg + 1) + ' background</h3>' + segBtns('bgtype', [['color', 'Colour'], ['gradient', 'Blend'], ['radial', 'Glow'], ['image', 'Picture'], ['video', 'Video']], bt);
      if (bt === 'color') h += col('bg.color', 'Colour', bg.color || '#000000');
      else if (bt === 'gradient' || bt === 'radial') h += '<div class="r3">' + col('bg.g1', 'From', bg.g1 || '#14213d') + col('bg.g2', 'To', bg.g2 || '#e8453c') + (bt === 'gradient' ? num('bg.angle', 'Angle', bg.angle || 0, 0, 360, 5) : '<span></span>') + '</div>';
      else {
        h += '<div class="row wrap"><button class="b sm" type="button" data-do="bgfile">' + (bg.blob ? 'Change the ' : 'Choose a ') + (bt === 'image' ? 'picture' : 'video') + '</button><button class="b sm" type="button" data-do="bgmedia">From Media</button></div>';
        if (bg.name) h += '<p class="help">' + esc(bg.name) + '</p>';
        if (bt === 'image') h += '<label>Fit<select data-p="bg.fit">' + opt('cover', 'Fill the page', bg.fit || 'cover') + opt('contain', 'Show all of it', bg.fit || 'cover') + '</select></label>';
      }
      h += '<label>Darken the background <input type="range" data-p="bg.dim" min="0" max="0.8" step="0.05" value="' + (bg.dim || 0) + '"></label>';
      h += '<div class="grp"><h3>Layers (top first)</h3><div class="dz-layers">' + page().els.slice().reverse().map(function (x) { return '<button type="button" data-layer="' + x.id + '" aria-pressed="' + (x.id === selId) + '">' + esc(x.type === 'text' ? (x.role === 'main' ? 'Words box: ' : x.role === 'ref' ? 'Reference box: ' : 'Text: ') + String(x.text || '').slice(0, 30) : x.type === 'image' ? 'Picture' + (x.name ? ': ' + x.name : '') : x.type === 'ellipse' ? 'Circle' : x.type === 'line' ? 'Line' : 'Box') + '</button>'; }).join('') + '</div>' + (page().els.length ? '' : '<p class="help">Nothing on this page yet. Use Text, Box, Circle, Line or Picture at the top.</p>') + '</div>';
      h += '<div class="grp"><h3>Use this design</h3><label class="ck"><input type="checkbox" data-do="th-song"' + (S.dtheme.song === cur.id ? ' checked' : '') + '> As the look of every song</label><label class="ck"><input type="checkbox" data-do="th-verse"' + (S.dtheme.verse === cur.id ? ' checked' : '') + '> As the look of every Bible verse</label>' +
        '<p class="help">The words of the song or verse go in the text box marked "Song or verse words go here" (pick a text box, then choose it under "This box holds"). Without one, the words go in the middle. Only the first page is used as a look.</p></div>';
      if (hasCountdown(cur)) h += '<div class="grp"><h3>Countdown</h3><div class="r2">' + num('d.countdownMins', 'Minutes', cur.countdownMins || 5, 0.1, 600, 0.5) + '<label>When it reaches zero<input type="text" data-p="d.endText" value="' + esc(cur.endText || '') + '"></label></div><p class="help">It starts counting when the design goes on the screen.</p></div>';
      h += '<div class="grp"><h3>Screen shape</h3><select data-do="ratio">' + [['16:9', 16 / 9], ['16:10', 1.6], ['4:3', 4 / 3], ['21:9', 21 / 9]].map(function (r) { return opt(r[0], r[0] + (r[0] === '16:9' ? ' (most TVs)' : r[0] === '4:3' ? ' (older projectors)' : ''), Math.abs(cur.w / cur.h - r[1]) < 0.02 ? r[0] : ''); }).join('') + '</select></div>';
      h += '<p class="help">Tips: double click words to type on the page. Drag to move, use the round handle to turn. Hold Shift to keep the shape, hold Alt to turn off the guides. Put {countdown}, {clock} or {date} in a text box for live words. Ctrl+Z undoes, Ctrl+D copies, Delete removes.</p>';
      props.innerHTML = h; return;
    }
    var kind = { text: 'Text', rect: 'Box', ellipse: 'Circle', line: 'Line', image: 'Picture' }[el.type];
    h += '<div class="row"><h3 style="flex:1">' + kind + '</h3><button class="ib flat" type="button" data-do="deselect" aria-label="Done" title="Done">' + ic('x', 'sm') + '</button></div>';
    if (el.type === 'text') {
      h += '<label>Words<textarea id="dzp-text" data-p="text" rows="3">' + esc(el.text || '') + '</textarea></label>';
      h += '<label>This box holds<select data-p="role">' + opt('', 'Its own words', el.role || '') + opt('main', 'Song or verse words go here', el.role || '') + opt('ref', 'The reference or copyright goes here', el.role || '') + '</select></label>';
      h += '<div class="r2"><label>Font<select data-p="font">' + PD.FONTS.map(function (f) { return opt(f[0], f[0], el.font || 'System'); }).join('') + '</select></label>' + num('size', 'Size', el.size, 6, 600, 1) + '</div>';
      h += '<div class="r2"><label>Weight<select data-p="weight">' + [[300, 'Light'], [400, 'Normal'], [500, 'Medium'], [600, 'Semi bold'], [700, 'Bold'], [800, 'Extra bold'], [900, 'Black']].map(function (w) { return opt(w[0], w[1], el.weight || 700); }).join('') + '</select></label>' + col('color', 'Colour', el.color || '#ffffff') + '</div>';
      h += '<span class="lbl">Align</span>' + segBtns('align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], el.align || 'center') + segBtns('valign', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']], el.valign || 'middle');
      h += '<div class="r2">' + num('lh', 'Line height', el.lh || 1.2, 0.6, 3, 0.05) + num('ls', 'Letter spacing', el.ls || 0, -10, 60, 1) + '</div>';
      h += '<div class="row wrap" style="gap:12px"><label class="ck"><input type="checkbox" data-p="italic"' + (el.italic ? ' checked' : '') + '> Italic</label><label class="ck"><input type="checkbox" data-p="upper"' + (el.upper ? ' checked' : '') + '> CAPITALS</label><label class="ck"><input type="checkbox" data-p="fitoff"' + (el.fit === false ? '' : ' checked') + '> Shrink long words to fit</label></div>';
      var sh = el.shadow || {}, ol = el.outline || {};
      h += '<div class="grp"><label class="ck"><input type="checkbox" data-p="shadow.on"' + (sh.on ? ' checked' : '') + '> Shadow</label>' + (sh.on ? '<div class="r3">' + col('shadow.color', 'Colour', sh.color || '#000000') + num('shadow.blur', 'Softness', sh.blur == null ? 12 : sh.blur, 0, 100, 1) + num('shadow.y', 'Drop', sh.y == null ? 4 : sh.y, -50, 50, 1) + '</div>' : '') + '</div>';
      h += '<div class="grp"><label class="ck"><input type="checkbox" data-p="outline.on"' + (ol.on ? ' checked' : '') + '> Outline</label>' + (ol.on ? '<div class="r2">' + col('outline.color', 'Colour', ol.color || '#000000') + num('outline.width', 'Thickness', ol.width || 2, 0, 30, 0.5) + '</div>' : '') + '</div>';
      h += '<div class="grp"><label class="ck"><input type="checkbox" data-p="fillon"' + (el.fill ? ' checked' : '') + '> Coloured box behind the words</label>' + (el.fill ? '<div class="r2">' + col('fill', 'Box colour', el.fill) + num('radius', 'Round corners', el.radius || 0, 0, 500, 1) + '</div>' : '') + '</div>';
    } else if (el.type === 'image') {
      h += '<div class="row wrap"><button class="b sm" type="button" data-do="replace">Change the picture</button></div>';
      h += '<label>Fit<select data-p="fitMode">' + opt('contain', 'Show all of it', el.fitMode || 'contain') + opt('cover', 'Fill the frame', el.fitMode || 'contain') + '</select></label>' + num('radius', 'Round corners', el.radius || 0, 0, 2000, 1);
    } else {
      h += '<div class="r2">' + col('fill', el.type === 'line' ? 'Colour' : 'Fill', el.fill || '#ffffff') + (el.type === 'rect' ? num('radius', 'Round corners', el.radius || 0, 0, 2000, 1) : '<span></span>') + '</div>';
      if (el.type !== 'line') h += '<div class="r2">' + col('stroke', 'Border colour', el.stroke || '#ffffff') + num('strokeW', 'Border', el.strokeW || 0, 0, 200, 1) + '</div>';
    }
    h += '<div class="grp"><div class="r4">' + num('x', 'Left', el.x) + num('y', 'Top', el.y) + num('w', 'Width', el.w, 1) + num('h', 'Height', el.h, 1) + '</div><div class="r2">' + num('rot', 'Turn', el.rot || 0, -180, 180, 1) + '<label>See through<input type="range" data-p="op" min="0.05" max="1" step="0.05" value="' + (el.op == null ? 1 : el.op) + '"></label></div></div>';
    h += '<div class="grp"><span class="lbl">Order and position</span><div class="row wrap"><button class="b sm" type="button" data-do="front">To front</button><button class="b sm" type="button" data-do="fwd">Forward</button><button class="b sm" type="button" data-do="back">Backward</button><button class="b sm" type="button" data-do="bottom">To back</button></div>' +
      '<div class="row wrap"><button class="b sm" type="button" data-do="cx">Centre across</button><button class="b sm" type="button" data-do="cy">Centre up and down</button></div>' +
      '<div class="row wrap"><button class="b sm" type="button" data-do="dup">' + ic('copy', 'sm') + 'Duplicate</button><button class="b sm" type="button" data-do="del">' + ic('trash', 'sm') + 'Delete</button></div></div>';
    props.innerHTML = h;
  }
  function setPath(o, path, v) { var ks = path.split('.'), t = o; for (var i = 0; i < ks.length - 1; i++) { if (!t[ks[i]] || typeof t[ks[i]] !== 'object') t[ks[i]] = {}; t = t[ks[i]]; } t[ks[ks.length - 1]] = v; }
  function propInput(e) {
    var t = e.target, p = t.dataset.p; if (!p) { if (t.dataset.do === 'ratio' && e.type === 'change') setRatio(t.value); else if (/^th-/.test(t.dataset.do || '') && e.type === 'change') useAsTheme(t.dataset.do.slice(3), t.checked); return; }
    if (e.type === 'change' && t.type !== 'checkbox' && t.tagName !== 'SELECT' && t.type !== 'color') return; /* already applied while typing */
    var v = t.type === 'checkbox' ? t.checked : t.type === 'number' || t.type === 'range' ? +t.value : t.value, el = sel();
    if (t.type === 'number' && t.value === '') return;
    mutate(function () {
      if (/^bg\./.test(p)) { setPath(page(), p, v); return; }
      if (/^d\./.test(p)) { cur[p.slice(2)] = v; return; }
      if (!el) return;
      if (p === 'fitoff') el.fit = v ? undefined : false;
      else if (p === 'fillon') el.fill = v ? (el.fill || '#000000') : '';
      else if (p === 'weight') el.weight = +v;
      else setPath(el, p, v);
    }, 'p:' + p + ':' + (el ? el.id : 'pg'));
    if (t.type === 'checkbox' || /^(role|fillon)$/.test(p)) renderProps();
    if (p === 'text' || p === 'role') { /* the layer names change */ }
  }
  function propClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var el = sel(), els = page().els, i = el ? els.indexOf(el) : -1;
    if (b.dataset.set) {
      var k = b.dataset.set, v = b.dataset.v;
      if (k === 'bgtype') mutate(function () { var bg = page().bg || (page().bg = {}); bg.type = v; if ((v === 'image' || v === 'video') && !bg.blob) { setTimeout(function () { pickBg(v); }, 0); } }, null);
      else mutate(function () { el[k] = v; }, null);
      renderProps(); return;
    }
    if (b.dataset.layer) { select(b.dataset.layer); return; }
    var d = b.dataset.do; if (!d) return;
    if (d === 'deselect') { select(null); return; }
    if (d === 'bgfile') { pickBg((page().bg || {}).type === 'video' ? 'video' : 'image'); return; }
    if (d === 'bgmedia') { fromMedia(b); return; }
    if (d === 'replace') { var f = $('dz-imgfile'); f.onchange = function () { var x = this.files[0]; this.value = ''; f.onchange = function () { var y = this.files[0]; this.value = ''; if (y) addImage(y); }; if (x) mutate(function () { el.blob = x; el.name = x.name; }); }; f.click(); return; }
    if (!el) return;
    mutate(function () {
      if (d === 'front') { els.splice(i, 1); els.push(el); }
      else if (d === 'bottom') { els.splice(i, 1); els.unshift(el); }
      else if (d === 'fwd' && i < els.length - 1) { els.splice(i, 1); els.splice(i + 1, 0, el); }
      else if (d === 'back' && i > 0) { els.splice(i, 1); els.splice(i - 1, 0, el); }
      else if (d === 'cx') el.x = Math.round((cur.w - el.w) / 2);
      else if (d === 'cy') el.y = Math.round((cur.h - el.h) / 2);
      else if (d === 'dup') { var c = deep(el); c.id = uid('e'); c.x += 30; c.y += 30; els.splice(i + 1, 0, c); selId = c.id; }
      else if (d === 'del') { els.splice(i, 1); selId = null; }
    });
    renderProps();
  }
  function pickBg(type) {
    var f = $('dz-bgfile'); f.accept = type === 'video' ? 'video/*' : 'image/*';
    f.onchange = function () {
      var x = this.files[0]; this.value = ''; if (!x) return;
      var set = function (thumb) { mutate(function () { var bg = page().bg || (page().bg = {}); bg.type = type; bg.blob = x; bg.name = x.name; bg.thumb = thumb || ''; if (!bg.fit) bg.fit = 'cover'; }); renderProps(); };
      if (type === 'video') S.videoThumb(x).then(function (r) { if (r.thumb === null) { S.say('That video could not be played here. Try an MP4 or WebM file.', true); return; } set(r.thumb); });
      else set('');
    };
    f.click();
  }
  function fromMedia(btn) {
    var list = S.mediaBgs();
    if (!list.length) { S.say('Add photos or videos in the Media tab first, then pick them here.', true); return; }
    S.menuAt(btn, list.slice(0, 30).map(function (m) { return { label: m.name, icon: m.type === 'image' ? 'image' : 'film', fn: function () { mutate(function () { var bg = page().bg || (page().bg = {}); bg.type = m.type; bg.blob = m.file; bg.name = m.name; bg.thumb = m.type === 'video' ? m.thumb : ''; bg.fit = bg.fit || 'cover'; }); renderProps(); } }; }));
  }
  function setRatio(r) {
    var R = { '16:9': 16 / 9, '16:10': 1.6, '4:3': 4 / 3, '21:9': 21 / 9 }[r] || 16 / 9, nh = Math.round(cur.w / R), k = nh / cur.h;
    mutate(function () { cur.pages.forEach(function (p) { (p.els || []).forEach(function (e) { e.y = Math.round(e.y * k); e.h = Math.max(2, Math.round(e.h * k)); if (e.size) e.size = Math.round(e.size * Math.min(1, k)); }); }); cur.h = nh; });
    renderPages();
  }
  function useAsTheme(kind, on) {
    save(false).then(function () { S.setDesignTheme(kind, on ? cur.id : null); renderLib(); S.toast(on ? (kind === 'song' ? 'Every song' : 'Every Bible verse') + ' now uses "' + cur.name + '".' : 'Back to the plain look.'); });
  }

  /* keys while designing */
  function keys(e) {
    if (!Ed.isOpen()) return;
    var t = e.target, inBox = t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)), mod = e.ctrlKey || e.metaKey, k = e.key;
    if (editing) { if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); endEdit(); } return; }
    if (mod && (k === 's' || k === 'S')) { e.preventDefault(); e.stopPropagation(); save(true); return; }
    if (inBox) return;
    if (document.querySelector('dialog[open]')) return;
    var el = sel(), stop = function () { e.preventDefault(); e.stopPropagation(); };
    if (mod && (k === 'z' || k === 'Z') && !e.shiftKey) { stop(); undo(); }
    else if (mod && (k === 'y' || k === 'Y' || ((k === 'z' || k === 'Z') && e.shiftKey))) { stop(); redoFn(); }
    else if (mod && (k === 'd' || k === 'D') && el) { stop(); props.querySelector('[data-do="dup"]').click(); }
    else if (mod && (k === 'c' || k === 'C') && el) { stop(); clip = deep(el); S.toast('Copied.'); }
    else if (mod && (k === 'x' || k === 'X') && el) { stop(); clip = deep(el); mutate(function () { page().els.splice(page().els.indexOf(el), 1); selId = null; }); renderProps(); }
    else if (mod && (k === 'v' || k === 'V') && clip) { stop(); var c = deep(clip); c.id = uid('e'); c.x += 30; c.y += 30; clip.x += 30; clip.y += 30; mutate(function () { page().els.push(c); selId = c.id; }); renderProps(); }
    else if (mod && k === ']' && el) { stop(); props.querySelector('[data-do="fwd"]').click(); }
    else if (mod && k === '[' && el) { stop(); props.querySelector('[data-do="back"]').click(); }
    else if ((k === 'Delete' || k === 'Backspace') && el) { stop(); props.querySelector('[data-do="del"]').click(); }
    else if (k === 'Enter' && el && el.type === 'text') { stop(); startEdit(el.id); }
    else if (/^Arrow/.test(k) && el) { stop(); var n = e.shiftKey ? 10 : 1; mutate(function () { if (k === 'ArrowLeft') el.x -= n; else if (k === 'ArrowRight') el.x += n; else if (k === 'ArrowUp') el.y -= n; else el.y += n; }, 'nudge:' + el.id); renderProps(); }
    else if (k === 'Escape') { stop(); if (!tplBox.hidden) tplBox.hidden = true; else if (el) select(null); else close(); }
  }

  /* pick a design as the look of one service item */
  function pickTheme(itemId) {
    var it = S.get(itemId); if (!it) return;
    var setT = function (v) { if (v === undefined) delete it.themeId; else it.themeId = v; S.themesChanged(); S.say(v ? '"' + it.name + '" now uses that design.' : v === false ? '"' + it.name + '" now uses the plain look.' : '"' + it.name + '" now uses the general look.'); };
    var ents = [{ hdr: 'The look of "' + it.name + '"' }];
    designs.forEach(function (d) { ents.push({ label: d.name || 'Design', icon: 'palette', check: it.themeId === d.id, fn: function () { setT(d.id); } }); });
    if (!designs.length) ents.push({ label: 'No designs yet. Make one in the Designs tab.', off: true, fn: function () {} });
    ents.push({ sep: true }, { label: 'The general look for ' + (it.kind === 'song' ? 'songs' : it.kind === 'bible' ? 'scripture' : 'this kind'), check: it.themeId === undefined, fn: function () { setT(undefined); } }, { label: 'The plain look (no design)', check: it.themeId === false, fn: function () { setT(false); } }, { label: 'Make a new design', icon: 'plus', fn: function () { open(null, { done: function (id) { if (id) setT(id); } }); } });
    var b = document.querySelector('#svc [data-id="' + itemId + '"] [data-act="menu"]');
    if (b) S.menuAt(b, ents); else S.showMenu(window.innerWidth / 2 - 120, window.innerHeight / 3, ents);
  }

  Ed.pickTheme = pickTheme;
  Ed.templates = TEMPLATES;
  Ed.newDesign = newDesign;
  Ed.makeItem = makeItem;
  Ed._state = function () { return { cur: cur, pg: pg, selId: selId, hist: hist.length, redo: redo.length, editing: editing, scale: scale }; };
  Ed.select = select; Ed.undo = undo; Ed.redo = redoFn; Ed.addEl = addEl; Ed.close = close; Ed.save = save; Ed.addImage = addImage;
  window.PDesigner = Ed;

  /* a Design button at the top of the window */
  var top = document.querySelector('.top'), skin = $('skin');
  if (top && skin) {
    var btn = document.createElement('button'); btn.className = 'b sm'; btn.type = 'button'; btn.id = 'design-btn'; btn.title = 'Design slides, announcements and the look of songs and scripture';
    btn.innerHTML = ic('palette', 'sm') + 'Design'; btn.onclick = function () { open(null); };
    top.insertBefore(btn, skin);
  }
  renderLib();
})();
