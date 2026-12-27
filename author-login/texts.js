/* Author page: every text of the page in plain boxes, section by section. Typing changes the preview at once;
   visitors see it after Publish. The same list of changes as "Edit page" uses, so both always agree. */
(function () {
  'use strict';
  var A = window.AUTHOR, E = A && A.ed, P = document.getElementById('pane-texts'); if (!E || !P) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  var SKIP = /^(SCRIPT|STYLE|SVG|CANVAS|TEMPLATE|IFRAME|svg)$/, NAMES = { nav: 'Menu at the top', headernav: 'Menu at the top', top: 'Start of the page', about: 'About', method: 'Bronze, silver, gold', work: 'Work: mainframe to the cloud', projects: 'Projects: headings and earlier builds', telemetry: 'Project: connected car', lakehouse: 'Project: batch lakehouse', youtube: 'Project: YouTube', stock: 'Project: stock', retail: 'Project: retail', incidents: 'Incident log', lab: 'SpecFlow', settle: 'Settle', stack: 'Toolbox', vision: 'Where this is going', contact: 'Contact', footer: 'Bottom line of the page' };
  // words that are drawn inside the pictures, not written on the page
  var DRAWN = [['Work: laptop and screens (Realistic)', ['Migrated', 'All tables match', 'Migration run', 'Row count check', 'Checking source against target', 'All counts match. Nothing lost.', 'Landed on AWS', 'Counts match', 'each block is a group of files, checked against the source', 'sample data', 'JOB OUTPUT']],
    ['Connected car screens (Realistic)', ['Live from this car', 'TYRES', 'Speed', 'Fuel', 'Pedal', 'Brake', 'car  \u2192  IoT Core  \u2192  Kinesis', 'car-01  \u2192  gateway  \u2192  stream  \u2192  table']],
    ['Lakehouse screens (Realistic)', ['On my computer', 'Cloud storage', 'Daily sales', 'daily summary', 'Revenue by day', 'By city', 'Orders', 'Revenue', 'Returned', 'Bad rows held back', 'from the gold table, 29 tests passed', '2 min 35 s, started by the file itself']],
    ['SpecFlow screens (Realistic)', ['One spec. Batch, streaming or hybrid.', '1  FIELDS FOUND', '2  SUGGESTED PLAN', '3  APPROVED SPEC', 'Views over time, by region', 'Views by region', 'Engagement by region']],
    ['Settle screens (Realistic)', ['YOUR POSSIBLE FUTURES', 'Money working for you', '2,000 simulated lives, in today\u2019s rupees', 'PASSIVE INCOME AT 40', 'FREE TO SAVE NOW', 'FUTURES PLAYED', 'MARKETS, LIVE', 'Prices streaming in', 'MARKET VOLATILITY', 'MODEL LEADERBOARD', 'Tested on years it never saw', 'AI IMPACT', 'Same futures, with and without']],
    ['Section pictures (Basic to Extreme)', ['Db2 z/OS', 'quality gate', 'quarantine', 'spec.json', 'plan holds in most futures']]];

  /* ---------- which texts there are ---------- */
  function runs(t) { var w = document.createTreeWalker(t.content, 4), n, L = []; while ((n = w.nextNode())) { var p = n.parentElement, ok = n.nodeValue.trim() !== ''; while (p && ok) { if (SKIP.test(p.tagName)) ok = false; p = p.parentElement; } if (ok) L.push(n); } return L; }
  function own(x) { return [].some.call(x.childNodes, function (n) { return n.nodeType === 3 && /[^\s\u00b7|\/\u2192\u2197]/.test(n.nodeValue); }); }
  function texts(root) {   // the outermost pieces that hold words of their own
    var L = []; (function f(x) { if (SKIP.test(x.tagName) || x.getAttribute('aria-hidden') === 'true' && x.classList.contains('marquee')) return; var k = E.keyOf(x); if (k && x !== root && x.textContent.trim() && (own(x) || E.isText(x))) { L.push([k, x]); [x].concat([].slice.call(x.querySelectorAll('[data-cap]'))).forEach(function (c) { caps(c, L); }); return; }
      caps(x, L); [].forEach.call(x.children, f); })(root); return L; }
  function caps(x, L) { var k = E.keyOf(x); if (k && x.getAttribute('data-cap') && !L.some(function (q) { return q[2] && q[0] === k; })) L.push([k, x, 'data-cap']); }
  function kind(x) { var t = x.tagName, s = E.label(x), c = String(x.className || ''); if (/\bn\b/.test(c) && x.parentElement.querySelector('.l')) return 'Number'; if (/\bl\b/.test(c)) return 'Under the number'; if (/eyebrow|kicker|\bkk\b|\byr\b/.test(c)) return 'Small line'; if (t === 'BUTTON' || t === 'SUMMARY') return 'Button'; if (t === 'FIGCAPTION') return 'Caption'; if (t === 'SPAN' || t === 'B') return 'Label'; return s === 'Block' ? 'Text' : s; }

  /* ---------- one box ---------- */
  function area(v, on) { var a = el('textarea'); a.value = v; a.rows = Math.min(9, Math.max(1, Math.ceil(v.length / 44))); a.spellcheck = true; a.addEventListener('input', function () { on(a.value); }); return a; }
  function show(k) { var x = E.find(k); E.pick(k); if (!x) return; var p = x; while ((p = p.parentElement)) if (p.tagName === 'DETAILS') p.open = true; var w = x.ownerDocument.defaultView, r = x.getBoundingClientRect(); if (r.top < 80 || r.bottom > w.innerHeight - 60) w.scrollTo({ top: r.top + w.scrollY - Math.max(90, (w.innerHeight - r.height) / 2), behavior: 'smooth' }); }
  function count(e) { var L = Object.keys(e.t || {}); return function (list) { return list.filter(function (q) { return q[2] ? e.a && e.a[q[0]] && e.a[q[0]][q[2]] !== undefined : L.indexOf(q[0]) >= 0; }).length; }; }
  function box(q, group) {
    var k = q[0], x = q[1], cap = q[2], r = el('div', 'txt'), h = el('div', 'cap'), nm = el('span', '', cap ? 'Caption under the large picture' : kind(x)), undo = el('button', 'btn', 'Original'), body = el('div'); undo.type = 'button'; r.dataset.for = k; body.style.cssText = 'display:grid;gap:6px;min-width:0'; h.appendChild(nm); h.appendChild(undo); r.appendChild(h); r.appendChild(body);
    function state() { var e = E.edit(), m = !!(cap ? e.a && e.a[k] && e.a[k][cap] !== undefined : e.t && e.t[k] !== undefined); r.classList.toggle('mine', m); undo.hidden = !m; group.sum(); }
    function save(html) { E.step('t' + k); var e = E.edit(), y = E.find(k); (e.t = e.t || {})[k] = html; if (y) y.innerHTML = html; E.write(e, 'live'); state(); }
    function fill() {
      body.textContent = '';
      if (cap) { var e0 = E.edit(), y0 = E.find(k); var v0 = e0.a && e0.a[k] && e0.a[k][cap] !== undefined ? e0.a[k][cap] : y0 ? y0.getAttribute(cap) : ''; body.appendChild(area(v0, function (v) { E.step('c' + k); var e = E.edit(), y = E.find(k); e.a = e.a || {}; (e.a[k] = e.a[k] || {})[cap] = v; if (y) y.setAttribute(cap, v); E.write(e, 'live'); state(); })); }
      else { var s = E.src(k), t = document.createElement('template'); t.innerHTML = s;
        if (!E.rich(s)) body.appendChild(area(E.toText(s), function (v) { save(E.toHtml(v, false)); }));
        else runs(t).forEach(function (n) { var a = /^\s*/.exec(n.nodeValue)[0], z = /\s*$/.exec(n.nodeValue)[0]; body.appendChild(area(n.nodeValue.trim().replace(/\s+/g, ' '), function (v) { n.nodeValue = a + v + z; save(SITE.safe(t.innerHTML)); })); }); }
      [].forEach.call(body.querySelectorAll('textarea'), function (a, i, all) { a.setAttribute('aria-label', nm.textContent + (all.length > 1 ? ', part ' + (i + 1) : '')); a.addEventListener('focus', function () { show(k); }); });
      state();
    }
    undo.addEventListener('click', function () { E.step(); var e = E.edit(); if (cap) { delete e.a[k][cap]; if (!Object.keys(e.a[k]).length) delete e.a[k]; } else delete e.t[k]; E.write(e); });   // the preview is read again, the boxes follow
    r.fill = fill; r.words = (cap ? x.getAttribute(cap) : x.textContent).toLowerCase(); fill(); return r;
  }
  function word(s, group) {
    var r = el('div', 'txt'), h = el('div', 'cap'), nm = el('span', '', s), undo = el('button', 'btn', 'Original'), tm; undo.type = 'button'; h.appendChild(nm); h.appendChild(undo); r.appendChild(h);
    function put(v, now) { E.step('w' + s); var e = E.edit(); e.w = e.w || {}; if (v === null || v === s) delete e.w[s]; else e.w[s] = v; E.write(e, 'live'); state(); clearTimeout(tm); tm = setTimeout(function () { try { var w = document.getElementById('pv').contentWindow; if (v === null || v === s) delete w.SITE.words[s]; else w.SITE.words[s] = v; } catch (q) { /* loading */ } }, now ? 0 : 300); }
    function state() { var e = E.edit(), m = !!(e.w && e.w[s] !== undefined); r.classList.toggle('mine', m); undo.hidden = !m; group.sum(); }
    var w = E.edit().w, a = area(w && w[s] !== undefined ? w[s] : s, function (v) { put(v); }); a.maxLength = 200; a.setAttribute('aria-label', 'Words in the picture: ' + s); r.appendChild(a); undo.addEventListener('click', function () { a.value = s; put(null, 1); }); r.words = s.toLowerCase(); state(); return r;
  }

  /* ---------- the list ---------- */
  P.appendChild(el('h2', '', 'All texts of the page')); P.appendChild(el('p', 'muted small', 'Open a section, change the words. The preview follows. Or tap a text in the preview: its box opens here. **Two stars** make bold. Visitors see it after Publish.'));
  var find = el('input'); find.type = 'search'; find.id = 'txFind'; find.placeholder = 'Find a text'; find.setAttribute('aria-label', 'Find a text'); P.appendChild(find);
  var none = el('p', 'muted small', 'The preview is loading. The texts appear here in a moment.'), list = el('div'); none.setAttribute('role', 'status'); list.style.cssText = 'display:grid;gap:10px;min-width:0'; P.appendChild(none); P.appendChild(list);
  var G = [], opened = {}, last = null, wait = 0;
  function group(id, name, items, make) {
    var d = el('details', 'tx'), s = el('summary', '', name), i = el('i'), g = { id: id, d: d, items: items, rows: null, build: function () { if (g.rows) return; g.rows = []; g.rows = items.map(function (q) { var r = make(q, g); d.appendChild(r); return r; }); g.sum(); }, sum: function () { var e = E.edit(), n = make === word ? items.filter(function (q) { return e.w && e.w[q] !== undefined; }).length : count(e)(items); i.textContent = n ? n + ' changed' : items.length; i.className = n ? 'on' : ''; } };
    s.appendChild(i); d.appendChild(s); d.addEventListener('toggle', function () { opened[id] = d.open; if (d.open) g.build(); }); g.sum(); list.appendChild(d); G.push(g); if (opened[id]) { g.build(); d.open = true; } return g;
  }
  function draw(force) {
    if (P.hidden) return; var d = E.doc(), w = d && d.defaultView; if (!d || !w || !w.SITE || !w.SITE.editing || !w.SITE.src || d.readyState !== 'complete') { clearTimeout(wait); wait = setTimeout(function () { draw(force); }, 400); return; }
    if (d === last && !force) { if (!P.contains(document.activeElement)) G.forEach(function (g) { g.sum(); }); return; }
    last = d; var had = document.activeElement && document.activeElement.closest && document.activeElement.closest('.txt'), y = window.scrollY; none.hidden = true; list.textContent = ''; G = [];
    [].forEach.call(d.querySelectorAll('header.nav, main > section, footer'), function (s) { var L = texts(s); if (!L.length) return; var id = s.id || E.keyOf(s), B = {}, O = []; L.forEach(function (q) { var p = id === 'projects' && q[1].closest('[data-project],.incidents,#incidents'), b = !p ? id : p.getAttribute('data-project') || 'incidents'; if (!B[b]) { B[b] = []; O.push(b); } B[b].push(q); }); O.forEach(function (b) { var t = s.querySelector('h1,h2'); group(b, (NAMES[b] || s.classList.contains('hero') && NAMES.top || (t ? t.textContent.replace(/\s+/g, ' ').trim() : b)).slice(0, 52), B[b], box); }); });
    DRAWN.forEach(function (q, i) { group('drawn' + i, 'In the pictures \u00b7 ' + q[0], q[1], word); });
    if (find.value) search(); window.scrollTo(0, y);
  }
  function search() { var q = find.value.trim().toLowerCase(); G.forEach(function (g) { if (q.length < 2) { g.d.hidden = false; if (g.rows) g.rows.forEach(function (r) { r.hidden = false; }); if (g.was !== undefined) { g.d.open = g.was; g.was = undefined; } return; } if (g.was === undefined) g.was = g.d.open; g.build(); var n = 0; g.rows.forEach(function (r) { var v = r.words + ' ' + [].map.call(r.querySelectorAll('textarea'), function (a) { return a.value.toLowerCase(); }).join(' '); r.hidden = v.replace(/\s+/g, ' ').indexOf(q) < 0; if (!r.hidden) n++; }); g.d.hidden = !n; g.d.open = !!n; }); }
  var ts; find.addEventListener('input', function () { clearTimeout(ts); ts = setTimeout(search, 180); });
  function open(x) { while (x) { var k = E.keyOf(x), hit = null; G.some(function (g) { var i = g.items.findIndex(function (q) { return Array.isArray(q) && q[0] === k; }); if (i < 0) return false; if (find.value) { find.value = ''; search(); } g.build(); g.d.open = true; hit = g.rows[i]; return true; }); if (hit) { var a = hit.querySelector('textarea'); if (a) a.focus({ preventScroll: true }); var sd = document.querySelector('.side').getBoundingClientRect(), one = matchMedia('(max-width: 980px)').matches, top = one ? Math.min(sd.height, innerHeight * 0.6) + 14 : innerHeight * 0.3; window.scrollTo({ top: hit.getBoundingClientRect().top + window.scrollY - top, behavior: 'smooth' }); return; } x = x.parentElement; } }
  A.texts = { draw: draw, open: open };
})();
