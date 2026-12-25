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
    end: ['shake', 'fist', 'wheel', 'globe', 'logo'], story: ['metal', 'tables'], hands: ['gold', 'skin'], leds: ['ice', 'green', 'mixed', 'amber'], accent: ['ice', 'emerald', 'violet', 'coral', 'silver'], font: ['sans', 'mono'], ring: ['off'], reveal: ['off'], hud: ['off'], speed: ['calm', 'lively'], sparks: ['none', 'rich'] };
  function styled(x) { var p = String(x).split(':'); return p.length === 2 && STYLES.hasOwnProperty(p[0]) && STYLES[p[0]].indexOf(p[1]) >= 0; }
  S.styleOf = function (list) { var o = null; list.forEach(function (x) { if (styled(x)) { x = x.split(':'); (o = o || {})[x[0]] = x[1]; } }); return o; };
  // the light desk: one entry, "tune:room=120,warm=-20", in percent; what is not listed stands at its usual place
  var TUNE = S.tunes = { room: [0, 200], warm: [-100, 100], night: [0, 250], leds: [0, 300], signals: [0, 300], screen: [0, 250], glow: [0, 400], bright: [40, 200], contrast: [60, 160], colour: [0, 200], blur: [0, 250], camera: [0, 300], grain: [0, 300], veil: [0, 130], pace: [50, 160] };
  var PAGE = S.pages = { tiles: [0, 100], frost: [0, 40], corner: [0, 200], edge: [0, 100], head: [60, 130], text: [85, 125] };
  function tuned(x) { return /^tune:([a-z]+=-?\d{1,3})(,[a-z]+=-?\d{1,3})*$/.test(x) && x.slice(5).split(',').every(function (q) { q = q.split('='); return TUNE.hasOwnProperty(q[0]) && +q[1] >= TUNE[q[0]][0] && +q[1] <= TUNE[q[0]][1]; }); }
  function paged(x) { return /^page:([a-z]+=\d{1,3})(,[a-z]+=\d{1,3})*$/.test(x) && x.slice(5).split(',').every(function (q) { q = q.split('='); return PAGE.hasOwnProperty(q[0]) && +q[1] >= PAGE[q[0]][0] && +q[1] <= PAGE[q[0]][1]; }); }
  S.pageOf = function (list) { var o = {}; list.forEach(function (x) { if (paged(x)) x.slice(5).split(',').forEach(function (q) { q = q.split('='); o[q[0]] = +q[1]; }); }); return o; };
  // the author's touches on the page itself: tiles, corners, sizes, colour
  S.dress = function (list) {
    var r = document.documentElement, o = S.pageOf(list), k = S.styleOf(list) || {}, b = document.body; function set(n, v) { [r, b].forEach(function (e) { if (!e) return; if (v === undefined) e.style.removeProperty(n); else e.style.setProperty(n, v); }); }
    set('--panel-a', o.tiles === undefined ? undefined : o.tiles / 100); set('--panel-blur', o.frost === undefined ? undefined : o.frost + 'px'); set('--rad', o.corner === undefined ? undefined : o.corner / 100); set('--edge', o.edge === undefined ? undefined : o.edge / 100); set('--hz', o.head === undefined ? undefined : o.head / 100); set('--tz', o.text === undefined ? undefined : o.text / 100);
    ['ice', 'emerald', 'violet', 'coral', 'silver'].forEach(function (a) { r.classList.toggle('ac-' + a, k.accent === a); }); ['sans', 'mono'].forEach(function (a) { r.classList.toggle('ft-' + a, k.font === a); }); [['ring', 'no-ring'], ['reveal', 'no-reveal'], ['hud', 'no-hud']].forEach(function (q) { r.classList.toggle(q[1], k[q[0]] === 'off'); });
  };
  S.tuneOf = function (list) { var o = {}; list.forEach(function (x) { if (tuned(x)) x.slice(5).split(',').forEach(function (q) { q = q.split('='); o[q[0]] = +q[1] / 100; }); }); return o; };
  var FX = /^fx:[0-6]$/;   // the background level travels in the same list: fx:0 Basic ... fx:3 High ... fx:6 Realistic
  function clean(list) { return (Array.isArray(list) ? list : []).filter(function (x, i, a) { return (ITEMS[x] === 1 || FX.test(x) || styled(x) || tuned(x) || paged(x)) && a.indexOf(x) === i; }); }
  S.level = function (list) { var l = 3; list.forEach(function (x) { if (FX.test(x)) l = +x.slice(3); }); return l; };
  S.clean = clean;
  S.parse = function (doc) { // Firestore REST document -> list of hidden ids
    var v = doc && doc.fields && doc.fields.hidden && doc.fields.hidden.arrayValue && doc.fields.hidden.arrayValue.values;
    return clean((v || []).map(function (x) { return x.stringValue; }));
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

  /* ---------------- start: wait for the switches, then run the page ---------------- */
  var queue = [], hidden = null, ready = false, root = document.documentElement, started = false;
  function go() {
    if (started || hidden === null || !ready) return; started = true;
    try { S.dress(hidden); apply(hidden); } finally {
      root.classList.remove('site-wait');
      queue.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } });
      if (location.hash.length > 1) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
    }
  }
  S.start = function (fn) { queue.push(fn); };
  S.run = function () { ready = true; go(); };
  function early(n) {   // fetch the files of the chosen background while the page is still being read
    (n === 6 ? ['film'] : n > 2 ? ['pro'] : n === 0 ? ['basic'] : []).concat(n === 1 || S.look && n > 0 && n < 6 ? ['look'] : []).concat(n === 6 ? ['tables', 'scenes'] : []).forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = 'fx/' + f + '.js?v=7'; document.head.appendChild(l); });
  }
  function use(list) { if (hidden === null) { hidden = clean(list); S.fx = S.level(hidden); S.look = S.styleOf(hidden); S.tune = S.tuneOf(hidden); S.dress(hidden); early(S.fx); go(); } }
  function last() { try { return JSON.parse(localStorage.getItem('am_hidden') || '[]'); } catch (e) { return []; } }
  function keep(list) { try { localStorage.setItem('am_hidden', JSON.stringify(list)); } catch (e) { /* storage is off */ } }

  if (S.noAuto || window.SITE_AUTHOR) return;
  root.classList.add('site-wait');
  var draft = null;
  if (/[?&]preview\b/.test(location.search)) [window.parent, window.opener].forEach(function (w) { try { if (!draft && w && w !== window && Array.isArray(w.SITE_PREVIEW)) draft = w.SITE_PREVIEW.slice(); } catch (e) { /* another site */ } });
  if (draft) { S.preview = true; use(draft); return; }
  setTimeout(function () { use(last()); }, 2500);          // slow or blocked network: what this visitor saw last time
  if (!window.fetch) return use(last());
  fetch(URL_, { cache: 'no-store' }).then(function (r) {
    if (r.ok) return r.json().then(function (d) { var l = S.parse(d); keep(l); use(l); });
    use(r.status === 404 || r.status === 403 ? [] : last()); // nothing saved yet: show everything
  }).catch(function () { use(last()); });
})();
