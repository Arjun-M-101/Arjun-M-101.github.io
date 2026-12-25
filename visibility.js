/* What visitors see. The author page (/author-login/) switches projects and sections on or off; this file reads those
   switches before the page starts, removes what is hidden, and rewrites every sentence, list, count and total linked to it.

   In index.html:
     data-if="a&b|!c"            keep this element only when true (& binds tighter than |)
     <x-if c="...">text</x-if>   the same for a piece of a sentence
     <template data-if="...">    wording used only when true (stays inert without JavaScript)
     data-tool="..."             same as data-if, for tools in the Stack section
     data-list                   join the children that are left: "a, b, c"   (data-list="and": "a, b and c")
     data-tests, data-failures   on each project: the numbers the totals are added up from */
(function () {
  'use strict';
  var URL_ = 'https://firestore.googleapis.com/v1/projects/settle-web-7592c/databases/(default)/documents/public/portfolio';
  var ITEMS = {
    telemetry: 1, lakehouse: 1, specflow: 1, settle: 1, youtube: 1, stock: 1, retail: 1,
    about: 1, work: 1, log: 1, sfdemo: 1, stdemo: 1, stack: 1, creds: 1, vision: 1, desk: 1, linkstack: 1
  };
  var MAIN = ['telemetry', 'lakehouse', 'specflow', 'settle'], LOCAL = ['youtube', 'stock', 'retail'];
  var WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  var S = window.SITE = { items: Object.keys(ITEMS), url: URL_, stats: null, fx: 3 };

  // style choices for the background travel in the list too, as "group:choice"; what is not listed is the standard look
  var STYLES = S.styles = { gold: ['biscuits', 'cubes', 'coins'], stamp: ['off'], tone: ['rose', 'copper', 'platinum'], silver: ['cables', 'pearls', 'sea'], data: ['dots', 'pixels', 'stars', 'code', '01'],
    end: ['shake', 'fist', 'wheel', 'globe', 'logo'], story: ['metal', 'tables'], hands: ['gold', 'skin'], leds: ['ice', 'green', 'mixed', 'amber'], accent: ['ice', 'emerald', 'violet', 'coral', 'silver'], font: ['sans', 'mono'], ring: ['off'], reveal: ['off'], hud: ['off'], speed: ['calm', 'lively'], sparks: ['none', 'rich'], work: ['board'], tools: ['board'], dive: ['off'], buttons: ['off'] };
  function styled(x) { var p = String(x).split(':'); return p.length === 2 && STYLES.hasOwnProperty(p[0]) && STYLES[p[0]].indexOf(p[1]) >= 0; }
  S.styleOf = function (list) { var o = null; list.forEach(function (x) { if (styled(x)) { x = x.split(':'); (o = o || {})[x[0]] = x[1]; } }); return o; };
  // the light desk: one entry, "tune:room=120,warm=-20", in percent; what is not listed stands at its usual place
  var TUNE = S.tunes = { room: [0, 200], warm: [-100, 100], night: [0, 250], leds: [0, 300], signals: [0, 300], screen: [0, 250], glow: [0, 400], bright: [40, 200], contrast: [60, 160], colour: [0, 200], blur: [0, 250], camera: [0, 300], grain: [0, 300], veil: [0, 130], pace: [0, 160], skinl: [-100, 100], skinr: [-100, 100], skino: [-100, 100], people: [0, 170], pulse: [10, 300], glide: [30, 400], vol: [0, 200], vroom: [0, 200], vtype: [0, 200], vtalk: [0, 200], vcar: [0, 200], vsig: [0, 200], vhand: [0, 200], vlamp: [0, 200] };
  var PAGE = S.pages = { tiles: [0, 100], frost: [0, 40], corner: [0, 200], edge: [0, 100], head: [60, 130], text: [85, 125], outline: [0, 200] };
  function tuned(x) { return /^tune:([a-z]+=-?\d{1,3})(,[a-z]+=-?\d{1,3})*$/.test(x) && x.slice(5).split(',').every(function (q) { q = q.split('='); return TUNE.hasOwnProperty(q[0]) && +q[1] >= TUNE[q[0]][0] && +q[1] <= TUNE[q[0]][1]; }); }
  function paged(x) { return /^page:([a-z]+=\d{1,3})(,[a-z]+=\d{1,3})*$/.test(x) && x.slice(5).split(',').every(function (q) { q = q.split('='); return PAGE.hasOwnProperty(q[0]) && +q[1] >= PAGE[q[0]][0] && +q[1] <= PAGE[q[0]][1]; }); }
  S.pageOf = function (list) { var o = {}; list.forEach(function (x) { if (paged(x)) x.slice(5).split(',').forEach(function (q) { q = q.split('='); o[q[0]] = +q[1]; }); }); return o; };
  // the author's touches on the page itself: tiles, corners, sizes, colour
  // the timing of the scenes: one entry, "when:work=0/100/100/100/0/0;lab=..." (starts, stays, speed, strength in percent; seconds x10 behind the scroll; seconds x10 by itself)
  var WHEN = S.whens = { ids: ['work', 'telemetry', 'lakehouse', 'lab', 'settle', 'stack', 'contact'], std: [0, 100, 100, 100, 0, 0], lim: [[-100, 150], [30, 300], [25, 400], [0, 150], [0, 50], [0, 300]] };
  function timed(x) { return /^when:([a-z]+=-?\d{1,3}(\/-?\d{1,3}){5})(;[a-z]+=-?\d{1,3}(\/-?\d{1,3}){5})*$/.test(x) && x.slice(5).split(';').every(function (q) { q = q.split('='); return WHEN.ids.indexOf(q[0]) >= 0 && q[1].split('/').every(function (v, i) { return +v >= WHEN.lim[i][0] && +v <= WHEN.lim[i][1]; }); }); }
  S.whenOf = function (list) { var o = {}; list.forEach(function (x) { if (timed(x)) x.slice(5).split(';').forEach(function (q) { q = q.split('='); o[q[0]] = q[1].split('/').map(Number); }); }); return o; };
  // the author's own words, pictures, order and copies: one entry, "edit:{...}"
  function edited(x) { if (typeof x !== 'string' || x.slice(0, 5) !== 'edit:') return false; try { var e = JSON.parse(x.slice(5)); return !!e && typeof e === 'object' && !Array.isArray(e); } catch (q) { return false; } }
  S.editOf = function (list) { var o = {}; list.forEach(function (x) { if (edited(x)) o = JSON.parse(x.slice(5)); }); return o; };
  S.dress = function (list) {
    var r = document.documentElement, o = S.pageOf(list), k = S.styleOf(list) || {}, b = document.body; function set(n, v) { [r, b].forEach(function (e) { if (!e) return; if (v === undefined) e.style.removeProperty(n); else e.style.setProperty(n, v); }); }
    set('--panel-a', o.tiles === undefined ? undefined : o.tiles / 100); set('--panel-blur', o.frost === undefined ? undefined : o.frost + 'px'); set('--rad', o.corner === undefined ? undefined : o.corner / 100); set('--edge', o.edge === undefined ? undefined : o.edge / 100); set('--hz', o.head === undefined ? undefined : o.head / 100); set('--hl', o.outline === undefined ? undefined : o.outline / 100); set('--tz', o.text === undefined ? undefined : o.text / 100);
    ['ice', 'emerald', 'violet', 'coral', 'silver'].forEach(function (a) { r.classList.toggle('ac-' + a, k.accent === a); }); ['sans', 'mono'].forEach(function (a) { r.classList.toggle('ft-' + a, k.font === a); }); [['ring', 'no-ring'], ['reveal', 'no-reveal'], ['hud', 'no-hud'], ['buttons', 'no-buttons']].forEach(function (q) { r.classList.toggle(q[1], k[q[0]] === 'off'); });
  };
  S.mixOf = function (list) { var o = S.tuneOf(list), w = S.whenOf(list); Object.keys(w).forEach(function (k) { var v = w[k]; o['when.' + k] = [v[0] / 100, v[1] / 100, v[2] / 100, v[3] / 100, v[4] / 10, v[5] / 10]; }); return o; };
  S.tuneOf = function (list) { var o = {}; list.forEach(function (x) { if (tuned(x)) x.slice(5).split(',').forEach(function (q) { q = q.split('='); o[q[0]] = +q[1] / 100; }); }); return o; };
  var FX = /^fx:[0-6]$/;   // the background level travels in the same list: fx:0 Basic ... fx:3 High ... fx:6 Realistic
  function clean(list) { return (Array.isArray(list) ? list : []).filter(function (x, i, a) { return (ITEMS[x] === 1 || FX.test(x) || styled(x) || tuned(x) || paged(x) || timed(x) || edited(x)) && a.indexOf(x) === i; }); }
  S.level = function (list) { var l = 3; list.forEach(function (x) { if (FX.test(x)) l = +x.slice(3); }); return l; };
  S.clean = clean;
  S.pack = function (list) { return list.length > 36 ? ['all:' + JSON.stringify(list)] : list; };   // the database keeps at most 40 entries
  S.parse = function (doc) { // Firestore REST document -> list of hidden ids
    var v = doc && doc.fields && doc.fields.hidden && doc.fields.hidden.arrayValue && doc.fields.hidden.arrayValue.values;
    v = (v || []).map(function (x) { return x.stringValue; }); if (v.length === 1 && /^all:/.test(v[0])) try { v = JSON.parse(v[0].slice(4)); } catch (e) { v = []; }
    return clean(v);
  };

  function flags(hidden) {
    var f = {}; S.items.forEach(function (k) { f[k] = hidden.indexOf(k) < 0; });
    f.aws = f.telemetry || f.lakehouse; f.both = f.telemetry && f.lakehouse; f.one = f.aws && !f.both;
    f.local = f.youtube || f.stock || f.retail; f.any = f.aws || f.specflow || f.settle || f.local;
    f.batch = f.lakehouse || f.specflow || f.settle || f.youtube || f.retail; f.stream = f.telemetry || f.specflow || f.settle || f.stock;
    return f;
  }
  function test(expr, f) {
    return expr.split('|').some(function (or) { return or.split('&').every(function (t) { t = t.trim(); var no = t.charAt(0) === '!'; if (no) t = t.slice(1); if (!(t in f)) throw new Error('visibility: unknown name "' + t + '"'); return no ? !f[t] : !!f[t]; }); });
  }
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function drop(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  function unwrap(el, from) { var p = el.parentNode; while (from.firstChild) p.insertBefore(from.firstChild, el); p.removeChild(el); p.normalize(); }
  function text(sel, t) { var e = document.querySelector(sel); if (e) e.textContent = t; }

  function apply(hidden) {
    var f = flags(hidden), every = flags([]), $ = function (s) { return document.querySelector(s); };
    // totals: read from each project before anything is removed
    var sum = { tests: 0, failures: 0, aws: (f.telemetry ? 1 : 0) + (f.lakehouse ? 1 : 0) };
    MAIN.forEach(function (id) { var el = $('[data-project="' + id + '"]'); if (el && f[id]) { sum.tests += +el.dataset.tests || 0; sum.failures += +el.dataset.failures || 0; } });

    // 1. keep or remove. Templates can hold further conditions, so repeat until nothing is left to decide
    var tf = f.linkstack ? f : every, sel = '[data-if],[data-tool],x-if', list;
    while ((list = all(sel)).length) list.forEach(function (el) {
      if (!document.contains(el)) return;
      var tool = el.hasAttribute('data-tool'), c = el.getAttribute('data-if') || el.getAttribute('data-tool') || el.getAttribute('c'), ok = test(c, tool ? tf : f);
      if (!ok) return drop(el);
      if (el.tagName === 'TEMPLATE') return unwrap(el, el.content);
      if (el.tagName === 'X-IF') return unwrap(el, el);
      el.removeAttribute('data-if'); el.removeAttribute('data-tool');
    });

    document.body.normalize();

    // 2. lists inside a sentence or a table cell
    all('[data-list]').forEach(function (el) {
      var parts = [].slice.call(el.children).map(function (c) { return c.innerHTML; }), and = el.getAttribute('data-list') === 'and';
      if (!parts.length && el.dataset.empty) parts = [el.dataset.empty];
      if (!parts.length) return drop(el.closest('tr') || el);
      if (el.dataset.cap && parts.length) parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
      el.innerHTML = and && parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts.join(', ');
      if (el.tagName === 'X-LIST') unwrap(el, el);
    });

    // 3. totals and counts
    all('[data-sum]').forEach(function (el) { var n = sum[el.dataset.sum]; if (!n) return drop(el.closest('li')); el.dataset.count = n; el.textContent = n; });
    all('.hero-stats,.board').forEach(function (g) { if (!g.children.length) return drop(g); g.style.setProperty('--n', g.children.length); });
    var rows = all('#stackFull tbody tr').length; text('#stackGroups', rows + ' groups, and where I used each'); text('#stackRows', rows + ' rows returned');
    var rules = all('#desk .rules li').length; text('#ruleCount', WORDS[rules] || rules);

    // 4. incident log: always two cards in view, the rest behind the fold
    var inc = $('.incidents');
    if (inc) {
      var top = inc.querySelector(':scope > .inc-grid'), fold = inc.querySelector(':scope > details'), more = fold.querySelector('.inc-grid');
      while (top.children.length < 2 && more.children.length) top.appendChild(more.children[0]);
      if (!top.children.length) { drop(inc); inc = null; }
      else if (!more.children.length) drop(fold);
      else fold.querySelector('summary b').textContent = more.children.length + ' more from the log';
      if (inc && !f.aws && $('#lab .wrap')) $('#lab .wrap').appendChild(inc);   // only SpecFlow entries left: they belong with SpecFlow
    }
    if (!f.aws && !f.local) drop($('#projects'));
    // 5. earlier builds: no fold when they are the only thing in the section
    var early = $('.earlier');
    if (early && !f.aws) { var g = early.querySelector('.mini-grid'); early.innerHTML = ''; early.appendChild(g); }
    if (early) { var mg = early.querySelector('.mini-grid'), k = mg.children.length; if (k < 3 && window.innerWidth > 860) mg.style.gridTemplateColumns = 'repeat(' + Math.max(2, k) + ',minmax(0,1fr))'; }

    // 6. links to a section that may have moved or gone
    var lab = $('#navlinks a[href="#lab"]'); if (lab && !f.specflow) lab.setAttribute('href', '#settle');
    var cta = $('#ctaProjects');
    if (cta) {
      var to = f.aws || f.local ? '#projects' : f.specflow ? '#lab' : f.settle ? '#settle' : '', shown = MAIN.concat(LOCAL).filter(function (x) { return f[x]; }).length;
      if (!to) { var next = cta.nextElementSibling; drop(cta); if (next) next.classList.add('solid'); }
      else { cta.setAttribute('href', to); if (shown === 1) cta.firstChild.nodeValue = 'See the project '; }
    }
    // 7. the moving strip of tools: two equal halves, each long enough to fill a wide screen
    var track = $('.marquee .track');
    if (track) { var one = track.innerHTML, n = track.children.length; if (!n) drop(track.parentNode); else { var half = one; for (var c = n; c < 14; c += n) half += one; track.innerHTML = half + half; } }

    var big = MAIN.filter(function (x) { return f[x]; }).length;
    S.stats = { sections: all('main > section').length - 1, projects: big || LOCAL.filter(function (x) { return f[x]; }).length, tests: sum.tests, failures: sum.failures, aws: sum.aws };
    S.on = function (id) { return !!f[id]; };
  }

  /* ---------------- the author's own changes ----------------
     Every element gets a name made from what it is and what it says, so a change stays with its own sentence when the page around it moves on.
     t: words, a: links and pictures, h: taken out, o: order inside a parent, c: copies [new name, name of the original], n: new blocks, s: looks, m: page title and description, css */
  function hash(x) { var h = 5381, i = x.length; while (i) h = (h * 33) ^ x.charCodeAt(--i); return (h >>> 0).toString(36); }
  var SKIP = { SCRIPT: 1, STYLE: 1, SVG: 1, svg: 1, CANVAS: 1, 'X-IF': 1, 'X-LIST': 1, BR: 1 };
  S.name = function () {
    var seen = {}; function walk(el, sec) { [].forEach.call(el.children, function (c) { if (SKIP[c.tagName]) { if (c.tagName === 'X-IF' || c.tagName === 'X-LIST') walk(c, sec); return; } if (c.tagName === 'TEMPLATE') { walk(c.content, sec); return; }
      if (c.tagName === 'SECTION' && c.id) sec = c.id; var k = hash(c.tagName + '|' + sec + '|' + (c.id || '') + '|' + (c.className && c.className.baseVal === undefined ? c.className : '') + '|' + (c.getAttribute('src') || '') + '|' + (c.textContent || '').replace(/\s+/g, ' ').slice(0, 160)), n = seen[k] = (seen[k] || 0) + 1; c.setAttribute('data-k', n > 1 ? k + '_' + n : k); walk(c, sec); }); }
    ['header.nav', 'main', 'footer'].forEach(function (q) { var e = document.querySelector(q); if (e) { e.setAttribute('data-k', q.replace(/\W/g, '')); walk(e, q); } });
  };
  S.safe = function (html) { var t = document.createElement('template'); t.innerHTML = String(html); [].forEach.call(t.content.querySelectorAll('*'), function (e) { if (/^(SCRIPT|IFRAME|OBJECT|EMBED|LINK|META|BASE|FORM)$/.test(e.tagName)) { e.remove(); return; } [].slice.call(e.attributes).forEach(function (a) { if (/^on/i.test(a.name) || /^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*(javascript|vbscript|data:(?!image\/))/i.test(a.value)) e.removeAttribute(a.name); }); }); return t.innerHTML; };
  S.find = function (k) { return /^[\w~]+$/.test(k) ? document.querySelector('[data-k="' + k + '"]') : null; };
  var LOOKS = { size: 'fontSize', colour: 'color', align: 'textAlign', weight: 'fontWeight', back: 'background', pad: 'padding', width: 'maxWidth', gap: 'marginBottom' };
  S.block = { section: '<section class="own"><div class="wrap"><p class="kicker">New section</p><h2>Your heading</h2><p class="lede">Write here.</p></div></section>', text: '<p>Write here.</p>', heading: '<h3>Heading</h3>', image: '<img alt="" loading="lazy" style="max-width:100%;height:auto;border-radius:14px" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'1200\' height=\'600\'%3E%3Crect width=\'100%25\' height=\'100%25\' fill=\'%23888\' opacity=\'.25\'/%3E%3C/svg%3E">', button: '<p><a class="btn" href="#contact">Button</a></p>', line: '<hr>' };
  S.edit = function (e, keep) {
    var miss = []; function get(k) { var x = S.find(k); if (!x) miss.push(k); return x; } function each(o, fn) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { fn(k, o[k]); }); }
    function put(el, o) { el.insertAdjacentElement('afterend', o); }
    (Array.isArray(e.n) ? e.n : []).forEach(function (n) { var at = get(n[2]); if (!at || !S.block[n[1]]) return; var t = document.createElement('template'); t.innerHTML = S.block[n[1]]; var x = t.content.firstElementChild; [x].concat([].slice.call(x.querySelectorAll('*'))).forEach(function (q, i) { q.setAttribute('data-k', i ? n[0] + '~' + i : n[0]); }); if (n[1] === 'section') x.id = n[0]; put(at, x); });
    (Array.isArray(e.c) ? e.c : []).forEach(function (c) { var at = get(c[1]); if (!at) return; var x = at.cloneNode(true); [x].concat([].slice.call(x.querySelectorAll('[data-k]'))).forEach(function (q, i) { q.setAttribute('data-k', i ? c[0] + '~' + q.getAttribute('data-k') : c[0]); if (q.id) q.id = q.id + '-' + c[0]; }); put(at, x); });
    if (keep) { S.src = {}; [].forEach.call(document.querySelectorAll('[data-k]'), function (q) { S.src[q.getAttribute('data-k')] = q.innerHTML; }); }
    each(e.t, function (k, v) { var x = get(k); if (!x) return; x.innerHTML = S.safe(v); if (x.hasAttribute('data-count')) { var q = String(x.textContent).replace(/[, ]/g, ''); if (/^\d+$/.test(q)) x.setAttribute('data-count', q); else x.removeAttribute('data-count'); } });
    each(e.a, function (k, v) { var x = get(k); if (x) each(v, function (n, q) { if (!/^(href|src|alt|title|target)$/.test(n) || /^\s*(javascript|vbscript|data:(?!image\/))/i.test(q)) return; x.setAttribute(n, q); if (n === 'src') x.removeAttribute('srcset'); if (n === 'target') x.setAttribute('rel', 'noopener'); }); });
    each(e.s, function (k, v) { var x = get(k); if (x) each(v, function (n, q) { if (LOOKS[n]) x.style[LOOKS[n]] = String(q); }); });
    each(e.o, function (k, v) { var x = get(k); if (!x || !Array.isArray(v)) return; var L = v.map(S.find).filter(function (q) { return q && q.parentNode === x; }); if (!L.length) return; var own = L.map(function (q) { var g = [q], z = q.nextElementSibling; while (z && L.indexOf(z) < 0 && x === z.parentNode && z.hasAttribute('data-k') && v.indexOf(z.getAttribute('data-k')) < 0) { g.push(z); z = z.nextElementSibling; } return g; }); var mark = document.createComment(''); x.insertBefore(mark, L.reduce(function (a, b) { return a.compareDocumentPosition(b) & 2 ? b : a; })); own.forEach(function (g) { g.forEach(function (q) { x.insertBefore(q, mark); }); }); mark.remove(); });
    (Array.isArray(e.h) ? e.h : []).forEach(function (k) { var x = get(k); if (!x) return; if (keep) x.classList.add('ed-out'); else x.remove(); });
    if (e.m) { if (e.m.title) document.title = e.m.title; ['description', 'og:title', 'og:description'].forEach(function (n) { var q = document.querySelector('meta[name="' + n + '"],meta[property="' + n + '"]'), v = n === 'og:title' ? e.m.title : e.m.description; if (q && v) q.setAttribute('content', v); }); }
    if (e.css) { var st = document.createElement('style'); st.id = 'ownCss'; st.textContent = String(e.css).replace(/<\//g, ''); document.head.appendChild(st); }
    S.missing = miss;
  };

  /* ---------------- start: wait for the switches, then run the page ---------------- */
  var queue = [], hidden = null, ready = false, root = document.documentElement, started = false;
  function go() {
    if (started || hidden === null || !ready) return; started = true;
    try { S.dress(hidden); S.name(); apply(hidden); S.edit(S.editOf(hidden), S.editing); } finally {
      root.classList.remove('site-wait');
      queue.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } });
      if (location.hash.length > 1) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
    }
  }
  S.start = function (fn) { queue.push(fn); };
  S.run = function () { ready = true; go(); };
  function early(n) {   // fetch the files of the chosen background while the page is still being read
    (n === 6 ? ['film'] : n > 2 ? ['pro'] : n === 0 ? ['basic'] : []).concat(n === 1 || S.look && n > 0 && n < 6 ? ['look'] : []).concat(n === 6 ? ['tables', 'scenes'] : []).forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = 'fx/' + f + '.js?v=16'; document.head.appendChild(l); });
  }
  function use(list) { if (hidden === null) { hidden = clean(list); S.fx = S.level(hidden); S.look = S.styleOf(hidden); S.tune = S.mixOf(hidden); S.dress(hidden); early(S.fx); go(); } }
  function last() { try { return JSON.parse(localStorage.getItem('am_hidden') || '[]'); } catch (e) { return []; } }
  function keep(list) { try { localStorage.setItem('am_hidden', JSON.stringify(list)); } catch (e) { /* storage is off */ } }

  if (S.noAuto || window.SITE_AUTHOR) return;
  root.classList.add('site-wait');
  var draft = null;
  if (/[?&]preview\b/.test(location.search)) [window.parent, window.opener].forEach(function (w) { try { if (!draft && w && w !== window && Array.isArray(w.SITE_PREVIEW)) draft = w.SITE_PREVIEW.slice(); } catch (e) { /* another site */ } });
  if (draft) { S.preview = true; S.editing = /[?&]edit\b/.test(location.search); use(draft); return; }
  setTimeout(function () { use(last()); }, 2500);          // slow or blocked network: what this visitor saw last time
  if (!window.fetch) return use(last());
  fetch(URL_, { cache: 'no-store' }).then(function (r) {
    if (r.ok) return r.json().then(function (d) { var l = S.parse(d); keep(l); use(l); });
    use(r.status === 404 || r.status === 403 ? [] : last()); // nothing saved yet: show everything
  }).catch(function () { use(last()); });
})();
