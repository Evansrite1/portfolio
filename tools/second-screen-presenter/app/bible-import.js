/* Reads a Bible file the church owns and turns it into the Presenter's own shape: books[book][chapter][verse] = text.
   Nothing is downloaded: the file is read on this computer and kept in this browser (IndexedDB).
   Formats: Zefania XML, OSIS XML, Beblia XML, USFM (several .usfm/.sfm files, a folder or a .zip), JSON, CSV or TSV (book, chapter, verse, text)
   and plain text with one verse per line ("John 3:16 For God so loved..."). */
(function () {
  'use strict';
  var BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
    'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'];
  var USFM = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
  var OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
  var EXTRA = { psalm: 18, ps: 18, pss: 18, canticles: 21, songofsongs: 21, sos: 21, qoheleth: 20, revelations: 65, apocalypse: 65, jn: 42, jhn: 42, mt: 39, mk: 40, lk: 41, rm: 44, phil: 49, philem: 56, jas: 58, jm: 58 };
  var KEY = {};
  function norm(s) { return String(s || '').toLowerCase().replace(/^\s*(i{1,3})\s+/, function (m, r) { return r.length + ''; }).replace(/[^a-z0-9]/g, ''); }
  BOOKS.forEach(function (b, i) { KEY[norm(b)] = i; KEY[norm(USFM[i])] = i; KEY[norm(OSIS[i])] = i; });
  for (var k in EXTRA) KEY[k] = EXTRA[k];
  function bookIndex(v) {
    if (v == null) return -1;
    if (typeof v === 'number' || /^\s*\d+\s*$/.test(v)) { var n = +v; return n >= 1 && n <= 66 ? n - 1 : -1; }
    var s = norm(v); if (!s) return -1;
    if (KEY[s] != null) return KEY[s];
    var num = /^[123]/.test(s) ? s[0] : '', rest = num ? s.slice(1) : s, best = -1;
    BOOKS.forEach(function (b, i) { var nb = norm(b); if (best < 0 && nb.indexOf(s) === 0 && rest.length >= 2) best = i; });
    return best;
  }
  function empty() { return BOOKS.map(function () { return []; }); }
  function put(books, b, c, v, t) {
    if (b < 0 || b > 65 || !(c >= 1) || !(v >= 1)) return 0;
    t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); if (!t) return 0;
    var chs = books[b]; if (!chs[c - 1]) chs[c - 1] = [];
    var had = chs[c - 1][v - 1]; chs[c - 1][v - 1] = had ? had + ' ' + t : t; return had ? 0 : 1;
  }
  function finish(books) {
    var total = 0, haveBooks = 0;
    books.forEach(function (chs) { var any = false; for (var i = 0; i < chs.length; i++) { if (!chs[i]) chs[i] = []; for (var k = 0; k < chs[i].length; k++) { if (chs[i][k] == null) chs[i][k] = ''; else { total++; any = true; } } } if (any) haveBooks++; });
    return { books: books, total: total, haveBooks: haveBooks };
  }

  /* ---------- XML ---------- */
  function xmlDoc(t) {
    var d = new DOMParser().parseFromString(t.replace(/^﻿/, ''), 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('This XML file is damaged and could not be read.');
    return d;
  }
  function byTag(d, n) { var r = d.getElementsByTagName(n); return r.length ? r : d.getElementsByTagName(n.toLowerCase()); }
  function attr(el) { for (var i = 1; i < arguments.length; i++) { var v = el.getAttribute(arguments[i]); if (v != null) return v; } return null; }
  function dropAll(root, names) { names.forEach(function (n) { [].slice.call(root.getElementsByTagName(n)).forEach(function (x) { x.parentNode && x.parentNode.removeChild(x); }); }); }
  function zefania(d) {
    var books = empty(), root = byTag(d, 'XMLBIBLE')[0], name = root && attr(root, 'biblename');
    var ti = byTag(d, 'title')[0]; if (!name && ti) name = ti.textContent.trim();
    dropAll(d, ['NOTE', 'note', 'DIV', 'BR', 'XREF']);
    [].forEach.call(byTag(d, 'BIBLEBOOK'), function (bk, i) {
      var b = bookIndex(attr(bk, 'bnumber')); if (b < 0) b = bookIndex(attr(bk, 'bname', 'bsname')); if (b < 0) b = i;
      [].forEach.call(bk.getElementsByTagName('CHAPTER').length ? bk.getElementsByTagName('CHAPTER') : bk.getElementsByTagName('chapter'), function (ch, ci) {
        var c = +attr(ch, 'cnumber') || ci + 1;
        [].forEach.call(ch.getElementsByTagName('VERS').length ? ch.getElementsByTagName('VERS') : ch.getElementsByTagName('vers'), function (vs, vi) { put(books, b, c, +attr(vs, 'vnumber') || vi + 1, vs.textContent); });
      });
    });
    return { name: name, books: books };
  }
  function osisRef(id) { var m = String(id || '').split(/\s+/)[0].match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)/); if (!m) return null; var b = OSIS.indexOf(m[1]); if (b < 0) b = bookIndex(m[1]); return b < 0 ? null : { b: b, c: +m[2], v: +m[3] }; }
  function osis(d) {
    var books = empty(), work = byTag(d, 'work')[0], name = null;
    if (work) { var t = work.getElementsByTagName('title')[0]; if (t) name = t.textContent.trim(); }
    dropAll(d, ['note', 'title', 'reference', 'header', 'rdg']);
    var verses = d.getElementsByTagName('verse'), milestone = false;
    for (var i = 0; i < verses.length; i++) if (verses[i].getAttribute('sID')) { milestone = true; break; }
    if (!milestone) {
      [].forEach.call(verses, function (v) { var r = osisRef(v.getAttribute('osisID')); if (r) put(books, r.b, r.c, r.v, v.textContent); });
    } else {
      var w = d.createTreeWalker(d.documentElement, 5 /* elements and text */), n, cur = null;
      while ((n = w.nextNode())) {
        if (n.nodeType === 1 && n.localName === 'verse') { if (n.getAttribute('sID')) cur = osisRef(n.getAttribute('osisID') || n.getAttribute('sID')); else if (n.getAttribute('eID')) cur = null; }
        else if (n.nodeType === 3 && cur) put(books, cur.b, cur.c, cur.v, n.nodeValue);
      }
    }
    return { name: name, books: books };
  }
  function beblia(d) {
    var books = empty(), root = d.documentElement, name = attr(root, 'translation', 'name');
    [].forEach.call(d.getElementsByTagName('book'), function (bk, i) {
      var b = bookIndex(attr(bk, 'number', 'id')); if (b < 0) b = bookIndex(attr(bk, 'name')); if (b < 0) b = i;
      [].forEach.call(bk.getElementsByTagName('chapter'), function (ch, ci) {
        var c = +attr(ch, 'number') || ci + 1;
        [].forEach.call(ch.getElementsByTagName('verse'), function (vs, vi) { put(books, b, c, +attr(vs, 'number') || vi + 1, vs.textContent); });
      });
    });
    return { name: name, books: books };
  }
  function parseXml(t) {
    var d = xmlDoc(t), root = d.documentElement && d.documentElement.localName.toLowerCase();
    if (root === 'xmlbible' || byTag(d, 'BIBLEBOOK').length) return zefania(d);
    if (root === 'osis' || d.getElementsByTagName('osisText').length) return osis(d);
    if (d.getElementsByTagName('book').length && d.getElementsByTagName('verse').length) return beblia(d);
    throw new Error('This XML file is not a Bible format the Presenter knows (Zefania, OSIS or Beblia).');
  }

  /* ---------- USFM ---------- */
  var SKIP = /^\\(id|ide|h|toc\d*|toca\d*|mt\d*|mte\d*|ms\d*|mr|s\d*|sr|r|d|sp|cl|cp|ca|cd|rem|sts|usfm|imt\d*|is\d*|ip|ipi|im|imi|ipq|imq|ipr|iq\d*|ib|ili\d*|iot|io\d*|ior|iex|ie|periph|restore|lit)\b/;
  function cleanUsfm(t) {
    return t.replace(/\\f\s[\s\S]*?\\f\*/g, ' ').replace(/\\fe\s[\s\S]*?\\fe\*/g, ' ').replace(/\\x\s[\s\S]*?\\x\*/g, ' ')
      .replace(/\\\+?w\s+([^|\\]*?)(\|[^\\]*)?\\\+?w\*/g, '$1').replace(/\\\+?[a-z]+\d*\*?/gi, ' ').replace(/\|[a-z-]+="[^"]*"/gi, '').replace(/\s+/g, ' ').trim();
  }
  function usfmInto(books, text) {
    var lines = String(text).replace(/^﻿/, '').replace(/\r/g, '').split('\n'), id = null, keep = [];
    lines.forEach(function (ln) {
      var m = ln.match(/^\\id\s+([0-9A-Z]{3})/i); if (m) { id = m[1].toUpperCase(); return; }
      if (SKIP.test(ln.trim())) return;
      keep.push(ln);
    });
    var b = id ? USFM.indexOf(id) : -1; if (b < 0) return 0;
    var body = keep.join(' '), re = /\\([cv])\s+(\d+)[^\s\\]*\s?/g, m2, c = 0, v = 0, last = 0, n = 0;
    function flush(end) { if (c && v) n += put(books, b, c, v, cleanUsfm(body.slice(last, end))); }
    while ((m2 = re.exec(body))) { flush(m2.index); if (m2[1] === 'c') { c = +m2[2]; v = 0; } else v = +m2[2]; last = re.lastIndex; }
    flush(body.length);
    return n;
  }

  /* ---------- JSON ---------- */
  function parseJson(t) {
    var j = JSON.parse(t.replace(/^﻿/, '')), books = empty(), name = j && (j.name || j.translation || j.title) || null, abbr = j && (j.abbr || j.abbreviation || j.shortName) || null;
    var bk = j && j.books;
    if (Array.isArray(bk) && Array.isArray(bk[0]) && Array.isArray(bk[0][0])) { bk.forEach(function (chs, b) { chs.forEach(function (vs, c) { vs.forEach(function (x, v) { put(books, b, c + 1, v + 1, x); }); }); }); }
    else if (Array.isArray(bk) && Array.isArray(bk[0]) && typeof bk[0][0] === 'string') { bk.forEach(function (x, i) { var b = bookIndex(x[0]); if (b < 0) b = i; (x[1] || []).forEach(function (vs, c) { (vs || []).forEach(function (t2, v) { put(books, b, c + 1, v + 1, t2); }); }); }); }
    else if (Array.isArray(bk) && bk[0] && typeof bk[0] === 'object' && (bk[0].chapters || bk[0].id)) {
      bk.forEach(function (x, i) {
        var b = bookIndex(x.id); if (b < 0) b = bookIndex(x.name || x.book); if (b < 0) b = i;
        (x.chapters || []).forEach(function (ch, ci) {
          var c0 = ch.chapter || ch, c = +(c0.number || c0.chapter) || ci + 1;
          if (Array.isArray(c0.verses)) c0.verses.forEach(function (vs, vi) { put(books, b, c, +(vs.verse || vs.number) || vi + 1, typeof vs === 'string' ? vs : vs.text); });
          else if (Array.isArray(c0.content)) c0.content.forEach(function (it) { if (it && it.type === 'verse') put(books, b, c, +it.number, (it.content || []).map(function (p) { return typeof p === 'string' ? p : (p && p.text) || ''; }).join(' ')); });
          else if (Array.isArray(c0)) c0.forEach(function (t3, vi) { put(books, b, c, vi + 1, t3); });
        });
      });
    }
    else {
      var rows = Array.isArray(j) ? j : j && (j.verses || (j.resultset && j.resultset.row) || j.data);
      if (Array.isArray(rows)) rows.forEach(function (r) {
        if (r && Array.isArray(r.field)) { var f = r.field; put(books, bookIndex(f[1]), +f[2], +f[3], f[4]); return; }
        if (!r || typeof r !== 'object') return;
        put(books, bookIndex(r.book != null ? r.book : r.book_name != null ? r.book_name : r.b != null ? r.b : r.bookname), +(r.chapter || r.c), +(r.verse || r.v), r.text != null ? r.text : r.t);
      });
      else if (j && typeof j === 'object') Object.keys(j).forEach(function (bn) {
        var b = bookIndex(bn), chs = j[bn]; if (b < 0 || !chs || typeof chs !== 'object') return;
        Object.keys(chs).forEach(function (c) { var vs = chs[c]; if (vs && typeof vs === 'object') Object.keys(vs).forEach(function (v) { put(books, b, +c, +v, vs[v]); }); });
      });
    }
    return { name: name, abbr: abbr, books: books };
  }

  /* ---------- CSV, TSV and plain text ---------- */
  function splitRow(line, sep) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"' && cur === '') q = true;
      else if (ch === sep) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur); return out;
  }
  function parseTable(t) {
    var lines = t.replace(/^﻿/, '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); }), books = empty();
    if (!lines.length) return { books: books };
    var first = lines[0], sep = (first.split('\t').length > first.split(',').length) ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
    var head = splitRow(first, sep).map(function (h) { return h.trim().toLowerCase(); }), col = { b: -1, c: -1, v: -1, t: -1 }, start = 0;
    head.forEach(function (h, i) { if (/^(book|book ?name|b|bookname|book_name)$/.test(h)) col.b = i; else if (/^(chapter|c|ch)$/.test(h)) col.c = i; else if (/^(verse|v|vs)$/.test(h)) col.v = i; else if (/^(text|t|verse ?text|scripture)$/.test(h)) col.t = i; });
    if (col.b >= 0 && col.c >= 0 && col.v >= 0 && col.t >= 0) start = 1;
    else {
      var s = splitRow(lines[0], sep);
      if (s.length >= 5 && /^\d+$/.test(s[2]) && /^\d+$/.test(s[3])) col = { b: 1, c: 2, v: 3, t: 4 }; else col = { b: 0, c: 1, v: 2, t: 3 };
      if (!/^\d+$/.test(String(s[col.c]).trim())) start = 1;
    }
    for (var i = start; i < lines.length; i++) {
      var r = splitRow(lines[i], sep); if (r.length <= col.t) continue;
      var text = col.t === Math.max(col.b, col.c, col.v, col.t) ? r.slice(col.t).join(sep) : r[col.t]; /* commas inside an unquoted verse stay in the verse */
      put(books, bookIndex(String(r[col.b]).trim()), +String(r[col.c]).trim(), +String(r[col.v]).trim(), text);
    }
    return { books: books };
  }
  function parseLines(t) {
    var books = empty();
    t.replace(/\r/g, '').split('\n').forEach(function (ln) {
      var m = ln.match(/^\s*((?:[123]|I{1,3})?\s*[A-Za-z][A-Za-z .]*?)\s+(\d+)\s*[:.]\s*(\d+)\s*[\t \-]+(.+?)\s*$/); if (!m) return;
      put(books, bookIndex(m[1]), +m[2], +m[3], m[4]);
    });
    return { books: books };
  }

  /* ---------- zip files (for USFM packs) ---------- */
  function unzip(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), eocd = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('This zip file could not be opened.'));
    var count = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), out = [];
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
      out.push({ name: name, method: method, csize: csize, off: off }); p += 46 + nlen + elen + clen;
    }
    return Promise.all(out.filter(function (e) { return !/\/$/.test(e.name); }).map(function (e) {
      var lo = e.off, start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.slice(start, start + e.csize);
      if (e.method === 0) return { name: e.name, text: function () { return Promise.resolve(new TextDecoder().decode(data)); } };
      if (e.method !== 8 || typeof DecompressionStream !== 'function') return null;
      return { name: e.name, text: function () { return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } };
    })).then(function (a) { return a.filter(Boolean); });
  }

  /* ---------- the entry point ---------- */
  function readAll(files) {
    var list = [].slice.call(files || []);
    return Promise.all(list.map(function (f) {
      var nm = f.webkitRelativePath || f.name || '';
      if (/\.zip$/i.test(nm)) return f.arrayBuffer().then(unzip);
      return [{ name: nm, text: function () { return f.text(); } }];
    })).then(function (a) { return [].concat.apply([], a); });
  }
  function parseFiles(files) {
    var first = files && files[0], base = first ? String(first.name || 'Bible').replace(/\.[^.]+$/, '') : 'Bible';
    return readAll(files).then(function (ents) {
      if (!ents.length) throw new Error('No files were chosen.');
      var usfm = ents.filter(function (e) { return /\.(usfm|sfm|ptx|u?sfm\.txt)$/i.test(e.name); });
      if (usfm.length || ents.length > 3) {
        var books = empty();
        return Promise.all((usfm.length ? usfm : ents).map(function (e) { return e.text().then(function (t) { if (/\\id\s+[0-9A-Z]{3}/i.test(t)) usfmInto(books, t); }); })).then(function () { return { name: base, books: books, format: 'USFM' }; });
      }
      var e = ents[0];
      return e.text().then(function (t) {
        var s = t.replace(/^﻿/, '').trimStart(), r, fmt;
        if (/^</.test(s)) { r = parseXml(s); fmt = 'XML'; }
        else if (/^[\[{]/.test(s)) { r = parseJson(s); fmt = 'JSON'; }
        else if (/\\id\s+[0-9A-Z]{3}/i.test(s.slice(0, 400))) { r = { books: empty() }; usfmInto(r.books, s); fmt = 'USFM'; }
        else if (/\.(csv|tsv)$/i.test(e.name) || /^[^\n]*(\t|,)[^\n]*(\t|,)[^\n]*(\t|,)/.test(s)) { r = parseTable(s); fmt = 'CSV'; if (finish(r.books).total < 100) { r = parseLines(s); fmt = 'text'; } }
        else { r = parseLines(s); fmt = 'text'; }
        r.format = fmt; if (!r.name) r.name = base; return r;
      });
    }).then(function (r) {
      var f = finish(r.books);
      if (f.total < 100) throw new Error('No verses were found in that file. Check that it is a whole Bible in one of the formats listed.');
      var abbr = r.abbr || (String(r.name || base).match(/\b([A-Z]{2,6})\b/) || [])[1] || String(base).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) || 'MYBIBLE';
      return { name: String(r.name || base).trim(), abbr: String(abbr).toUpperCase().slice(0, 8), books: f.books, total: f.total, haveBooks: f.haveBooks, format: r.format };
    });
  }
  window.PBibleImport = { parseFiles: parseFiles, bookIndex: bookIndex, BOOKS: BOOKS, unzip: unzip, _usfmInto: usfmInto, _parseXml: parseXml, _parseJson: parseJson, _parseTable: parseTable };
})();
