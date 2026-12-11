/* Presenter extras: Bible versions from a file, more public domain versions, alerts and lower thirds over the screen,
   a message for the stage, song files from other presentation programs, and background music. */
(function () {
  'use strict';
  var S = window.__ss; if (!S) return;
  var $ = function (id) { return document.getElementById(id); }, esc = S.esc, ic = S.ic;

  /* ------------------------------------------------------------------ Bible versions from a file the church owns */
  var found = null;
  function impMsg(t, bad) { var m = $('imp-msg'); if (m) { m.textContent = t || ''; m.classList.toggle('err', !!bad); } }
  function impRead(files) {
    if (!files || !files.length || !window.PBibleImport) return;
    found = null; $('imp-found').hidden = true; impMsg('Reading ' + (files.length > 1 ? files.length + ' files' : files[0].name) + '...');
    window.PBibleImport.parseFiles(files).then(function (r) {
      found = r;
      $('imp-sum').textContent = 'Found ' + r.total.toLocaleString() + ' verses in ' + r.haveBooks + ' books (' + r.format + ').' + (r.haveBooks < 66 ? ' Books that are not in the file will say so when you open them.' : '');
      $('imp-abbr').value = r.abbr; $('imp-name').value = r.name; $('imp-ok').checked = false; $('imp-save').disabled = true;
      $('imp-found').hidden = false; impMsg('');
    }).catch(function (er) { if (window.console) console.error(er); impMsg((er && er.message) || 'That file could not be read as a Bible.', true); });
  }
  if ($('imp-files')) {
    $('imp-files').onclick = function () { $('imp-file').click(); };
    $('imp-folder').onclick = function () { $('imp-dir').click(); };
    $('imp-file').onchange = function () { var f = [].slice.call(this.files || []); this.value = ''; impRead(f); };
    $('imp-dir').onchange = function () { var f = [].slice.call(this.files || []).filter(function (x) { return /\.(usfm|sfm|ptx|txt)$/i.test(x.name); }); this.value = ''; if (!f.length) { impMsg('No USFM files (.usfm or .sfm) were found in that folder.', true); return; } impRead(f); };
    $('imp-ok').onchange = function () { $('imp-save').disabled = !this.checked; };
    $('imp-cancel').onclick = function () { found = null; $('imp-found').hidden = true; impMsg(''); };
    $('imp-save').onclick = function () {
      if (!found) return;
      var abbr = $('imp-abbr').value.replace(/[^A-Za-z0-9 -]/g, '').trim().toUpperCase().slice(0, 8) || found.abbr, name = $('imp-name').value.trim() || found.name;
      this.disabled = true;
      S.registerVersion({ abbr: abbr, name: name, books: found.books, own: true }).then(function () {
        impMsg(name + ' (' + abbr + ') is in your versions. It is kept on this computer only.'); $('imp-found').hidden = true; found = null; S.toast(abbr + ' added to the Bible bar.');
      }).catch(function () { impMsg('It could not be saved. The browser may be out of space.', true); $('imp-save').disabled = false; });
    };
  }

  /* more public domain versions that come with the app (read from the site, then kept on this computer) */
  var MORE = [['AKJV', 'American King James Version'], ['BBE', 'Bible in Basic English'], ['Darby', 'Darby Bible'], ['DRC', 'Douay-Rheims (Challoner)'], ['NHEB', 'New Heart English Bible'], ['Webster', 'Webster Bible'], ['YLT', "Young's Literal Translation"]];
  function renderBuiltin() {
    var box = $('ver-builtin'); if (!box) return;
    var have = {}; (S.bbVers || []).forEach(function (v) { have[v.id] = true; });
    box.innerHTML = '<span class="lbl">Public domain versions that come with the app</span><div class="vlist" style="max-height:none">' + MORE.map(function (m) {
      var id = 'pd-' + m[0].toLowerCase();
      return '<div class="vrow"><div class="vi"><b>' + esc(m[1]) + '<span class="lic">Public domain</span></b><small>Works without internet once added</small></div><button type="button" class="b sm" data-pdver="' + m[0] + '"' + (have[id] ? ' disabled' : '') + '>' + (have[id] ? 'Added' : 'Add') + '</button></div>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#bb-addver')) setTimeout(renderBuiltin, 0);
    var b = e.target.closest && e.target.closest('[data-pdver]'); if (!b || b.disabled) return;
    var k = b.dataset.pdver, meta = MORE.filter(function (m) { return m[0] === k; })[0];
    b.disabled = true; b.textContent = 'Adding...';
    fetch('/tools/vendor/bibles/' + k + '.json').then(function (r) { if (!r.ok) throw new Error('missing'); return r.json(); }).then(function (j) {
      var books = window.PBibleImport.BOOKS.map(function () { return []; });
      (j.books || []).forEach(function (x, i) { var bi = window.PBibleImport.bookIndex(x[0]); if (bi < 0) bi = i; if (bi >= 0 && bi < 66) books[bi] = (x[1] || []).map(function (vs) { return (vs || []).map(function (t) { return String(t || '').replace(/\s*¶\s*/g, ' ').trim(); }); }); });
      return S.registerVersion({ id: 'pd-' + k.toLowerCase(), abbr: (j.abbr || k).toUpperCase().slice(0, 8), name: meta ? meta[1] : (j.name || k), books: books });
    }).then(function () { b.textContent = 'Added'; S.toast((meta ? meta[1] : k) + ' added to the Bible bar.'); }).catch(function () { b.disabled = false; b.textContent = 'Add'; S.say('That version could not be loaded. Check your internet connection and try again.', true); });
  });

  /* ------------------------------------------------------------------ Messages: alerts, lower thirds and the stage message */
  var pane = $('pane-overlay');
  var COL = [['#e8453c', '#ffffff', 'Red'], ['#2a63d6', '#ffffff', 'Blue'], ['#111111', '#ffffff', 'Black'], ['#ffe14d', '#111111', 'Yellow'], ['#2fbf71', '#06210f', 'Green']];
  var ost = S.store('ae_ss_ovl') || { apos: 'bottom', acol: 0, asecs: 30, lacc: '#e8453c', lcenter: false, people: [] };
  function saveOst() { S.store('ae_ss_ovl', ost); }
  function renderOverlay() {
    if (!pane) return;
    var on = S.overlay || {};
    pane.innerHTML =
      '<div class="hdr"><span class="hi">' + ic('broadcast') + '</span>Messages on the screen</div>' +
      '<p class="help">These show on top of whatever is on the TV screen, then go away when you press Hide. The C key does not remove them.</p>' +
      '<div class="f"><label for="ov-atext">Alert for the audience</label><textarea id="ov-atext" class="inp" rows="2" placeholder="For example: The parents of child 23, please come to the nursery">' + esc(ost.atext || '') + '</textarea></div>' +
      '<div class="r2"><div class="f"><span class="lbl">Where</span><div class="seg" id="ov-apos"><button type="button" data-v="top" aria-pressed="' + (ost.apos === 'top') + '">Top</button><button type="button" data-v="bottom" aria-pressed="' + (ost.apos !== 'top') + '">Bottom</button></div></div>' +
      '<div class="f"><label for="ov-asecs">Hide by itself after</label><select id="ov-asecs">' + [[0, 'Never'], [10, '10 seconds'], [30, '30 seconds'], [60, '1 minute'], [300, '5 minutes']].map(function (x) { return '<option value="' + x[0] + '"' + (+ost.asecs === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="sw" id="ov-acol" role="group" aria-label="Alert colour">' + COL.map(function (c, i) { return '<button type="button" data-c="' + i + '" title="' + c[2] + '" aria-label="' + c[2] + '" aria-pressed="' + (+ost.acol === i) + '" style="background:' + c[0] + '"></button>'; }).join('') + '</div>' +
      '<div class="row"><button class="b pri" type="button" id="ov-ashow" style="flex:1">Show alert</button><button class="b" type="button" id="ov-ahide" style="flex:1"' + (on.alert ? '' : ' disabled') + '>Hide alert</button></div>' +
      '<hr style="border:0;border-top:1px solid var(--line);width:100%;margin:4px 0">' +
      '<div class="f"><span class="lbl">Lower third (a name and a line under it, at the bottom of the screen)</span><input id="ov-lname" class="inp" type="text" placeholder="Name, for example Pastor Grace Ade" value="' + esc(ost.lname || '') + '"><input id="ov-ltitle" class="inp" type="text" placeholder="Second line, for example Guest speaker" value="' + esc(ost.ltitle || '') + '"></div>' +
      '<div class="row wrap"><label class="row" style="gap:6px;color:var(--soft)">Colour <input type="color" id="ov-lacc" value="' + esc(ost.lacc || '#e8453c') + '" style="width:40px;height:28px;padding:0;border:1px solid var(--line2);border-radius:6px;background:none"></label><label class="row" style="gap:6px;color:var(--soft)"><input type="checkbox" id="ov-lcenter"' + (ost.lcenter ? ' checked' : '') + '> In the middle</label></div>' +
      '<div class="row"><button class="b pri" type="button" id="ov-lshow" style="flex:1">Show lower third</button><button class="b" type="button" id="ov-lhide" style="flex:1"' + (on.lower ? '' : ' disabled') + '>Hide</button><button class="b sm" type="button" id="ov-lsave" title="Keep this name to show again with one tap">Keep</button></div>' +
      (ost.people && ost.people.length ? '<ul class="list" id="ov-people">' + ost.people.map(function (p, i) { return '<li><span data-pp="' + i + '" style="cursor:pointer" title="Show it">' + esc(p.name) + (p.title ? ' <small class="help">' + esc(p.title) + '</small>' : '') + '</span><button class="b sm" type="button" data-ps="' + i + '">Show</button><button class="ib flat" type="button" data-px="' + i + '" aria-label="Forget ' + esc(p.name) + '">' + ic('x', 'sm') + '</button></li>'; }).join('') + '</ul>' : '') +
      '<hr style="border:0;border-top:1px solid var(--line);width:100%;margin:4px 0">' +
      '<div class="f"><label for="ov-stage">Message for the stage screen only (the audience does not see it)</label><div class="row"><input id="ov-stage" class="inp" type="text" placeholder="For example: 5 minutes left" value="' + esc(S.stageMsg || '') + '"><button class="b" type="button" id="ov-ssend">Send</button><button class="b sm" type="button" id="ov-sclear">Clear</button></div></div>' +
      '<p class="help">Open the stage screen from the More options button (the three dots next to the record button). It shows the clock, the slide now and the next one, and this message.</p>';
  }
  function showAlert() {
    var t = $('ov-atext').value.trim(); if (!t) { S.say('Type the alert first.', true); $('ov-atext').focus(); return; }
    var c = COL[+ost.acol] || COL[0]; ost.atext = t; saveOst();
    S.setOverlay({ alert: { text: t, pos: ost.apos, bg: c[0], color: c[1], until: +ost.asecs ? Date.now() + ost.asecs * 1000 : 0 } });
    if (+ost.asecs) setTimeout(function () { var a = S.overlay.alert; if (a && a.until && a.until <= Date.now() + 50) { S.setOverlay({ alert: null }); renderOverlay(); } }, ost.asecs * 1000 + 100);
    S.say('The alert is on the screen.'); renderOverlay();
  }
  function showLower(p) {
    p = p || { name: $('ov-lname').value.trim(), title: $('ov-ltitle').value.trim() };
    if (!p.name && !p.title) { S.say('Type a name first.', true); return; }
    ost.lname = p.name; ost.ltitle = p.title; saveOst();
    S.setOverlay({ lower: { name: p.name, title: p.title, accent: ost.lacc, center: !!ost.lcenter } }); S.say('The lower third is on the screen.'); renderOverlay();
  }
  if (pane) {
    renderOverlay();
    pane.addEventListener('click', function (e) {
      var t = e.target, b;
      if ((b = t.closest('#ov-apos [data-v]'))) { ost.apos = b.dataset.v; saveOst(); renderOverlay(); return; }
      if ((b = t.closest('#ov-acol [data-c]'))) { ost.acol = +b.dataset.c; saveOst(); renderOverlay(); return; }
      if (t.closest('#ov-ashow')) return showAlert();
      if (t.closest('#ov-ahide')) { S.setOverlay({ alert: null }); renderOverlay(); return; }
      if (t.closest('#ov-lshow')) return showLower();
      if (t.closest('#ov-lhide')) { S.setOverlay({ lower: null }); renderOverlay(); return; }
      if (t.closest('#ov-lsave')) { var n = $('ov-lname').value.trim(), ti = $('ov-ltitle').value.trim(); if (!n) { S.say('Type a name first.', true); return; } ost.people = (ost.people || []).filter(function (p) { return p.name !== n; }); ost.people.unshift({ name: n, title: ti }); ost.people = ost.people.slice(0, 30); saveOst(); renderOverlay(); return; }
      if ((b = t.closest('[data-ps],[data-pp]'))) { var p = ost.people[+(b.dataset.ps || b.dataset.pp)]; if (p) showLower(p); return; }
      if ((b = t.closest('[data-px]'))) { ost.people.splice(+b.dataset.px, 1); saveOst(); renderOverlay(); return; }
      if (t.closest('#ov-ssend')) { S.setStageMsg($('ov-stage').value.trim()); S.say($('ov-stage').value.trim() ? 'Message sent to the stage screen and the phones.' : 'Stage message cleared.'); return; }
      if (t.closest('#ov-sclear')) { $('ov-stage').value = ''; S.setStageMsg(''); S.say('Stage message cleared.'); }
    });
    pane.addEventListener('change', function (e) {
      if (e.target.id === 'ov-asecs') { ost.asecs = +e.target.value; saveOst(); }
      else if (e.target.id === 'ov-lacc') { ost.lacc = e.target.value; saveOst(); if (S.overlay.lower) showLower({ name: S.overlay.lower.name, title: S.overlay.lower.title }); }
      else if (e.target.id === 'ov-lcenter') { ost.lcenter = e.target.checked; saveOst(); if (S.overlay.lower) showLower({ name: S.overlay.lower.name, title: S.overlay.lower.title }); }
    });
    pane.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey) return;
      if (e.target.id === 'ov-atext') { e.preventDefault(); showAlert(); }
      else if (e.target.id === 'ov-lname' || e.target.id === 'ov-ltitle') { e.preventDefault(); showLower(); }
      else if (e.target.id === 'ov-stage') { e.preventDefault(); $('ov-ssend').click(); }
    });
  }

  /* ------------------------------------------------------------------ songs from other programs */
  var LABEL = { v: 'Verse', c: 'Chorus', b: 'Bridge', p: 'Pre-Chorus', e: 'Ending', i: 'Intro', o: 'Other' };
  function olLabel(n) { var m = String(n || '').toLowerCase().match(/^([a-z])(\d*)/); if (!m) return n || 'Verse'; return (LABEL[m[1]] || 'Verse') + (m[2] ? ' ' + m[2] : ''); }
  function b64text(s) { try { var bin = atob(String(s).replace(/\s+/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); } catch (e) { return ''; } }
  function rtfText(r) {
    if (!/^\s*\{\\rtf/.test(r)) return r;
    var out = '', depth = 0, skip = [], i = 0, uc = 1;
    while (i < r.length) {
      var c = r[i];
      if (c === '{') { depth++; if (r.slice(i, i + 3) === '{\\*' || /^\{\\(fonttbl|colortbl|stylesheet|info|pict|expandedcolortbl)/.test(r.slice(i, i + 20))) skip.push(depth); i++; continue; }
      if (c === '}') { if (skip.length && skip[skip.length - 1] === depth) skip.pop(); depth--; i++; continue; }
      if (c === '\\') {
        var m = r.slice(i).match(/^\\([a-z]+)(-?\d+)? ?|^\\'([0-9a-f]{2})|^\\(.)/i);
        if (!m) { i++; continue; }
        i += m[0].length; if (skip.length) continue;
        if (m[1]) { if (m[1] === 'par' || m[1] === 'line') out += '\n'; else if (m[1] === 'tab') out += ' '; else if (m[1] === 'u') { out += String.fromCharCode((+m[2] + 65536) % 65536); i += uc; } else if (m[1] === 'uc') uc = +m[2] || 1; }
        else if (m[3]) out += String.fromCharCode(parseInt(m[3], 16));
        else if (m[4] === '\\' || m[4] === '{' || m[4] === '}') out += m[4];
        continue;
      }
      if (!skip.length && c !== '\r' && c !== '\n') out += c;
      i++;
    }
    return out.replace(/\n{3,}/g, '\n\n').trim();
  }
  function openLyrics(doc, base) {
    var g = function (n) { var x = doc.getElementsByTagName(n)[0]; return x ? x.textContent.trim() : ''; };
    var title = g('title') || base, verses = {}, order = [];
    [].forEach.call(doc.getElementsByTagName('verse'), function (v) {
      var blocks = [];
      [].forEach.call(v.getElementsByTagName('lines'), function (l) {
        [].slice.call(l.getElementsByTagName('chord')).forEach(function (c) { var t = doc.createTextNode(c.textContent || ''); c.parentNode.replaceChild(t, c); });
        [].slice.call(l.getElementsByTagName('comment')).forEach(function (c) { c.parentNode.removeChild(c); });
        [].slice.call(l.getElementsByTagName('br')).forEach(function (br) { br.parentNode.replaceChild(doc.createTextNode('\n'), br); });
        var t = l.textContent.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).join('\n'); if (t) blocks.push(t);
      });
      var n = v.getAttribute('name') || ('v' + (order.length + 1)); verses[n] = blocks; order.push(n);
    });
    var vo = g('verseOrder').split(/\s+/).filter(function (n) { return verses[n]; }); if (!vo.length) vo = order;
    var seen = {}, lyr = vo.map(function (n) { var lab = olLabel(n); if (seen[n]) return lab; seen[n] = true; return lab + '\n' + verses[n].join('\n\n'); }).join('\n\n');
    var authors = [].map.call(doc.getElementsByTagName('author'), function (a) { return a.textContent.trim(); }).filter(Boolean).join(', ');
    return [{ title: title, lyrics: lyr, author: authors, copyright: g('copyright'), ccli: g('ccliNo') }];
  }
  function pro6(doc, base) {
    var root = doc.documentElement, title = root.getAttribute('CCLISongTitle') || base, out = [];
    var groups = doc.getElementsByTagName('RVSlideGrouping');
    var list = groups.length ? [].slice.call(groups) : [root];
    list.forEach(function (gr, gi) {
      var lab = gr.getAttribute && gr.getAttribute('name') || ('Verse ' + (gi + 1)), blocks = [];
      [].forEach.call(gr.getElementsByTagName('RVDisplaySlide'), function (sl) {
        var parts = [];
        [].forEach.call(sl.getElementsByTagName('RVTextElement'), function (te) {
          var t = '';
          [].forEach.call(te.getElementsByTagName('NSString'), function (ns) { var k = ns.getAttribute('rvXMLIvarName'); if (k === 'PlainText' && !t) t = b64text(ns.textContent); });
          if (!t) [].forEach.call(te.getElementsByTagName('NSString'), function (ns) { if (ns.getAttribute('rvXMLIvarName') === 'RTFData' && !t) t = rtfText(b64text(ns.textContent)); });
          if (!t && te.getAttribute('RTFData')) t = rtfText(b64text(te.getAttribute('RTFData')));
          if (!t && te.getAttribute('PlainText')) t = b64text(te.getAttribute('PlainText'));
          t = String(t || '').replace(/\r/g, '\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).join('\n'); if (t) parts.push(t);
        });
        if (parts.length) blocks.push(parts.join('\n'));
      });
      if (blocks.length) out.push(lab + '\n' + blocks.join('\n\n'));
    });
    var yr = root.getAttribute('CCLICopyrightYear') || root.getAttribute('CCLICopyrightInfo') || '', pub = root.getAttribute('CCLIPublisher') || '';
    return out.length ? [{ title: title, lyrics: out.join('\n\n'), author: root.getAttribute('CCLIAuthor') || root.getAttribute('CCLIArtistCredits') || '', copyright: (yr + ' ' + pub).trim(), ccli: root.getAttribute('CCLISongNumber') || '' }] : [];
  }
  function chordPro(t, base) {
    var songs = [], cur = null;
    function start() { cur = { title: '', author: '', copyright: '', ccli: '', out: [], label: null }; songs.push(cur); }
    start();
    t.replace(/\r/g, '').split('\n').forEach(function (ln) {
      var m = ln.match(/^\s*\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}\s*$/i);
      if (m) {
        var k = m[1].toLowerCase(), v = m[2] || '';
        if ((k === 'new_song' || k === 'ns') && cur.out.length) start();
        else if (k === 'title' || k === 't') { if (cur.title && cur.out.length) start(); cur.title = v; }
        else if (k === 'artist' || k === 'composer' || k === 'lyricist' || k === 'st' || k === 'subtitle') cur.author = cur.author || v;
        else if (k === 'copyright') cur.copyright = v; else if (k === 'ccli') cur.ccli = v;
        else if (k === 'start_of_chorus' || k === 'soc') cur.out.push('', 'Chorus');
        else if (k === 'start_of_verse' || k === 'sov') cur.out.push('', v || 'Verse');
        else if (k === 'start_of_bridge' || k === 'sob') cur.out.push('', 'Bridge');
        else if (k === 'chorus') cur.out.push('', 'Chorus');
        else if ((k === 'comment' || k === 'c' || k === 'ci' || k === 'comment_italic') && /^(verse|chorus|bridge|pre-?chorus|intro|outro|tag|ending)/i.test(v)) cur.out.push('', v);
        else if (/^end_of_/.test(k) || /^eo[cvb]$/.test(k)) cur.out.push('');
        return;
      }
      if (/^\s*#/.test(ln)) return;
      cur.out.push(ln.replace(/\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trimEnd());
    });
    return songs.filter(function (s) { return s.out.some(function (x) { return x.trim(); }); }).map(function (s, i) { return { title: s.title || (songs.length > 1 ? base + ' ' + (i + 1) : base), lyrics: s.out.join('\n').replace(/\n{3,}/g, '\n\n').trim(), author: s.author, copyright: s.copyright, ccli: s.ccli }; });
  }
  function songSelectTxt(t, base) {
    var lines = t.replace(/^﻿/, '').replace(/\r/g, '').split('\n'), ci = -1;
    for (var i = 0; i < lines.length; i++) if (/^\s*CCLI Song\s*#\s*\d+/i.test(lines[i])) { ci = i; break; }
    if (ci < 0) return null;
    var body = lines.slice(0, ci); while (body.length && !body[0].trim()) body.shift();
    var title = (body.shift() || base).trim(); while (body.length && !body[body.length - 1].trim()) body.pop();
    var tail = lines.slice(ci + 1).map(function (x) { return x.trim(); }).filter(Boolean), author = '', copy = '';
    tail.forEach(function (x) { if (/^(For use solely|Note:|CCLI Licen[cs]e)/i.test(x)) return; if (/©|^copyright/i.test(x)) copy = copy || x.replace(/^\s*(©|copyright)\s*/i, ''); else if (!author) author = x; });
    return [{ title: title, lyrics: body.join('\n').trim(), author: author, copyright: copy, ccli: (lines[ci].match(/\d+/) || [''])[0] }];
  }
  function usr(t, base) {
    var g = function (k) { var m = t.match(new RegExp('^' + k + '=(.*)$', 'mi')); return m ? m[1].trim() : ''; };
    var fields = g('Fields').split('/t'), words = g('Words').split('/t'), out = [];
    fields.forEach(function (f, i) { var w = (words[i] || '').split('/n').map(function (x) { return x.trim(); }).filter(Boolean).join('\n'); if (w) out.push((f || 'Verse').trim() + '\n' + w); });
    var num = (t.match(/^\[S A?(\d+)\]/mi) || [])[1] || '';
    return out.length ? [{ title: g('Title') || base, lyrics: out.join('\n\n'), author: g('Author').replace(/\s*\|\s*/g, ', '), copyright: g('Copyright').replace(/\s*\|\s*/g, ', '), ccli: num }] : [];
  }
  function clean(list) {
    return (list || []).filter(function (s) { return s && s.title && s.lyrics; }).map(function (s) {
      var r = { title: String(s.title).trim(), lyrics: String(s.lyrics).trim(), per: 4, style: 'dark' };
      if (s.author) r.author = String(s.author).trim(); if (s.copyright) r.copyright = String(s.copyright).trim(); if (s.ccli) r.ccli = String(s.ccli).replace(/[^0-9]/g, '');
      return r;
    });
  }
  function parseText(t, name) {
    var base = String(name || 'Song').replace(/\.[^.]+$/, ''), s = t.replace(/^﻿/, '');
    if (/^\s*</.test(s)) {
      var doc = new DOMParser().parseFromString(s, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) return [];
      if (doc.documentElement.localName === 'song' || doc.getElementsByTagName('lyrics').length) return clean(openLyrics(doc, base));
      if (/^RVPresentationDocument$/.test(doc.documentElement.localName) || doc.getElementsByTagName('RVTextElement').length) return clean(pro6(doc, base));
      return [];
    }
    if (/^\s*\[File\]/i.test(s) && /^Words=/mi.test(s)) return clean(usr(s, base));
    if (/^\s*\{\s*(title|t|start_of_chorus|soc)\s*[:}]/mi.test(s)) return clean(chordPro(s, base));
    var ss = songSelectTxt(s, base); if (ss) return clean(ss);
    return clean(window.__parseSongFile ? window.__parseSongFile(s, name) : []);
  }
  window.PSongImport = {
    can: function (n) { return /\.(xml|pro6|pro5|pro4|cho|chordpro|chopro|crd|usr)$/i.test(n || ''); },
    sniff: function (t) { return /^\s*\{\s*(title|t)\s*:/mi.test(t) || /CCLI Song\s*#\s*\d+/i.test(t) || /^\s*\[File\]/i.test(t); },
    parse: function (f) { return f.text().then(function (t) { return parseText(t, f.name); }); },
    parseText: parseText, rtfText: rtfText
  };

  /* ------------------------------------------------------------------ background music: every audio file in Media, played here in order */
  var mediaPane = document.querySelector('.pane[data-pane="media"]'), aud = null, list = [], at = 0, fading = null;
  function tracks() { return (S.media || []).filter(function (m) { return m.audio && (m.file || m.url); }); }
  function musicBox() {
    if (!mediaPane) return;
    var box = $('bgm'); if (!box) { box = document.createElement('div'); box.id = 'bgm'; box.className = 'mdet'; mediaPane.appendChild(box); }
    var tr = tracks(), playing = aud && !aud.paused, name = aud && list[at] ? list[at].name : '';
    box.innerHTML = '<b>Background music</b><p class="help">' + (tr.length ? 'Plays every audio file in Media, one after another, from this computer. It keeps playing while you show other things.' : 'Add audio files in Media (Audio) and they can play here, one after another, before and after the service.') + '</p>' +
      (tr.length ? '<div class="row wrap"><button class="b sm' + (playing ? '' : ' pri') + '" type="button" id="bgm-play">' + (playing ? 'Pause' : aud ? 'Play' : 'Play all') + '</button><button class="b sm" type="button" id="bgm-next">Next</button><button class="b sm" type="button" id="bgm-fade"' + (playing ? '' : ' disabled') + '>Fade out</button><label class="row" style="gap:6px;color:var(--soft);flex:1;min-width:120px">Volume<input type="range" id="bgm-vol" min="0" max="100" value="' + Math.round((aud ? aud.volume : (S.store('ae_ss_bgmvol') == null ? 0.7 : S.store('ae_ss_bgmvol'))) * 100) + '" style="flex:1;accent-color:var(--acc)"></label></div>' +
      (name ? '<p class="help">' + (playing ? 'Playing: ' : 'Paused: ') + esc(name) + ' (' + (at + 1) + ' of ' + list.length + ')</p>' : '') : '');
  }
  function srcOf(m) { if (m.url) return m.url; if (!m._u) m._u = URL.createObjectURL(m.file); return m._u; }
  function play(i) {
    list = tracks(); if (!list.length) return;
    at = ((i || 0) % list.length + list.length) % list.length;
    if (!aud) { aud = new Audio(); aud.addEventListener('ended', function () { play(at + 1); }); aud.addEventListener('play', musicBox); aud.addEventListener('pause', musicBox); aud.addEventListener('error', function () { S.say((list[at] ? list[at].name : 'That file') + ' could not be played. Skipping it.', true); setTimeout(function () { play(at + 1); }, 400); }); }
    clearInterval(fading); fading = null;
    var v = S.store('ae_ss_bgmvol'); aud.volume = v == null ? 0.7 : v;
    aud.src = srcOf(list[at]); var p = aud.play(); if (p && p.catch) p.catch(function () { S.say('The music could not start. Click Play again.', true); });
    musicBox();
  }
  if (mediaPane) {
    musicBox();
    mediaPane.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('#bgm-play')) { if (!aud || !aud.src) play(0); else if (aud.paused) { clearInterval(fading); fading = null; var v = S.store('ae_ss_bgmvol'); aud.volume = v == null ? 0.7 : v; aud.play().catch(function () {}); } else aud.pause(); }
      else if (t.closest('#bgm-next')) play(at + 1);
      else if (t.closest('#bgm-fade') && aud && !aud.paused) { clearInterval(fading); var v0 = aud.volume, n = 0; fading = setInterval(function () { n++; aud.volume = Math.max(0, v0 * (1 - n / 30)); if (n >= 30) { clearInterval(fading); fading = null; aud.pause(); } }, 100); }
      else if (t.closest('[data-pane="media"] .chip, #m-grid')) setTimeout(musicBox, 50);
    });
    mediaPane.addEventListener('input', function (e) { if (e.target.id === 'bgm-vol') { var v = +e.target.value / 100; S.store('ae_ss_bgmvol', v); if (aud && !fading) aud.volume = v; } });
    var mo = new MutationObserver(function () { var n = tracks().length; if (n !== mo.n) { mo.n = n; musicBox(); } }); mo.n = -1;
    mo.observe($('m-grid'), { childList: true });
  }
  window.PExtras = { renderOverlay: renderOverlay, musicBox: musicBox, playMusic: play, get audio() { return aud; } };
})();
