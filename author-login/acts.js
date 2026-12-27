/* The picture behind each section on the drawn levels: which one, in what colour, how strong, on or off. */
(function () {
  'use strict';
  var A = window.AUTHOR, host = document.getElementById('actsBox'); if (!A || !host) return;
  var SEC = [['work', 'Day job'], ['telemetry', 'Connected-car project'], ['lakehouse', 'Lakehouse project'], ['incidents', 'What broke (incident log)'], ['lab', 'SpecFlow'], ['settle', 'Settle'], ['stack', 'Toolbox'], ['vision', 'Vision']];
  var PIC = [['made', 'Made for this section'], ['migrate', 'Mainframe to cloud'], ['car', 'Connected car'], ['lake', 'Bronze, silver, gold layers'], ['pulse', 'Signal that breaks and heals'], ['spec', 'Spec to pipeline'], ['paths', 'Many futures'], ['tools', 'Tools around a core'], ['road', 'Road to the horizon'], ['chart', 'Growing chart'], ['bars', 'Gold bars, as before'], ['none', 'Nothing']];
  var COL = [['made', 'Its own', ''], ['blue', 'Blue', '#3f8cff'], ['teal', 'Teal', '#2fd3c0'], ['violet', 'Violet', '#8f7bff'], ['green', 'Green', '#43d17c'], ['rose', 'Rose', '#ff6f91'], ['amber', 'Amber', '#ffae42'], ['gold', 'Gold', '#d9a441'], ['white', 'White', '#c9d6e6']];
  A.extra = (A.extra || []).concat('act');
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function read(l) { return SITE.actsOf(l) || {}; }
  function push(o) { Object.keys(o).forEach(function (k) { var u = o[k]; if (u.v === 'made') delete u.v; if (u.c === 'made') delete u.c; if (u.k === 100) delete u.k; if (u.on === 1) delete u.on; if (!Object.keys(u).length) delete o[k]; }); A.put('act:', Object.keys(o).length ? JSON.stringify(o) : ''); try { var w = document.getElementById('pv').contentWindow; w.SITE.acts = SITE.actsOf(A.draft()); if (w.SITE_ACTS) w.SITE_ACTS.set(w.SITE.acts); } catch (e) { A.preview(); } draw(); }
  function set(id, k, v) { var o = read(A.draft()); (o[id] = o[id] || {})[k] = v; push(o); see(id); }
  function see(id) { if (id === '*') return; try { var w = document.getElementById('pv').contentWindow, d = w.document, st = w.SITE_STORY, y = st && st.on ? st.at(id) : null; if (y === null) { var e = d.getElementById(id) || d.querySelector('.' + id); if (!e) return; y = e.getBoundingClientRect().top + w.scrollY; } if (Math.abs(w.scrollY - y) > w.innerHeight * 1.5) w.scrollTo({ top: y + w.innerHeight * 0.5, behavior: 'instant' }); } catch (e) { /* the preview is still loading */ } }
  var rows = {};
  function row(id, name) {
    var d = mk('details', 'style'), s = mk('summary'), b = mk('b', '', name), m = mk('span', 'muted small'); s.appendChild(b); s.appendChild(document.createTextNode(' ')); s.appendChild(m); d.appendChild(s); d.addEventListener('toggle', function () { if (d.open) see(id); });
    var on = mk('div', 'row'), l = mk('b', '', 'Show a picture here'), w = mk('button', 'sw'); w.type = 'button'; w.setAttribute('role', 'switch'); w.setAttribute('aria-label', name + ': picture'); on.appendChild(l); on.appendChild(w); on.addEventListener('click', function () { set(id, 'on', w.getAttribute('aria-checked') === 'true' ? 0 : 1); }); d.appendChild(on);
    var f = mk('label', 'field'), fs = mk('span', '', 'Picture'), sel = mk('select'); PIC.forEach(function (p) { var o = mk('option', '', p[1]); o.value = p[0]; sel.appendChild(o); }); f.style.display = 'block'; f.style.marginTop = '12px'; f.appendChild(fs); f.appendChild(sel); sel.addEventListener('change', function () { set(id, 'v', sel.value); }); d.appendChild(f);
    var c = mk('fieldset', 'opt'), cl = mk('legend', '', 'Colour'), cd = mk('div'); c.appendChild(cl); c.appendChild(cd); COL.forEach(function (p) { var e = mk('label'), i = mk('input'), t = mk('span', '', p[1]); i.type = 'radio'; i.name = 'act-' + id; i.value = p[0]; if (p[2]) { var k = mk('i'); k.style.cssText = 'width:12px;height:12px;border-radius:50%;margin-right:8px;background:' + p[2]; t.insertBefore(k, t.firstChild); } i.addEventListener('change', function () { set(id, 'c', p[0]); }); e.appendChild(i); e.appendChild(t); cd.appendChild(e); });
    var own = mk('label', 'tune'), os = mk('span', '', 'Any other colour'), oi = mk('input'); oi.type = 'color'; oi.style.cssText = 'grid-column:auto;width:52px;height:34px;padding:2px;border:1px solid var(--line);border-radius:8px;background:none;cursor:pointer'; own.appendChild(os); own.appendChild(oi); oi.addEventListener('input', function () { set(id, 'c', oi.value); }); c.appendChild(own); d.appendChild(c);
    var q = mk('label', 'tune'), qs = mk('span', '', 'Strength'), qo = mk('output'), qi = mk('input'); qi.type = 'range'; qi.min = 20; qi.max = 150; qi.step = 5; q.appendChild(qs); q.appendChild(qo); q.appendChild(qi); qi.addEventListener('input', function () { set(id, 'k', +qi.value); }); d.appendChild(q);
    host.appendChild(d); rows[id] = { m: m, w: w, sel: sel, c: cd, oi: oi, qi: qi, qo: qo };
  }
  row('*', 'All sections together'); SEC.forEach(function (s) { row(s[0], s[1]); });
  function name(L, k) { var r = L.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : k; }
  function draw() {
    var o = read(A.draft()), n = Object.keys(o).length, moved = JSON.stringify(o) !== JSON.stringify(read(A.live())); Object.keys(rows).forEach(function (id) { var u = o[id] || {}, r = rows[id], on = u.on === 0 ? 0 : 1, c = u.c || 'made', k = u.k === undefined ? 100 : u.k; r.w.setAttribute('aria-checked', on ? 'true' : 'false'); r.sel.value = u.v || 'made'; [].forEach.call(r.c.querySelectorAll('input'), function (i) { i.checked = i.value === c; }); if (/^#/.test(c)) r.oi.value = c; r.qi.value = k; r.qi.style.setProperty('--at', ((k - 20) / 130 * 100) + '%'); r.qo.textContent = k + ' %'; r.m.textContent = !on ? 'off' : (u.v ? name(PIC, u.v) : id === '*' ? '' : 'its own picture') + (u.c ? ', ' + (/^#/.test(c) ? c : name(COL, c).toLowerCase()) : ''); });
    document.getElementById('actsSum').textContent = (n ? n + (n > 1 ? ' changed' : ' changed') : 'Each its own') + (moved ? ', not published' : '');
  }
  document.getElementById('actsStd').addEventListener('click', function () { push({}); });
  var was = A.redraw; A.redraw = function () { if (was) was(); draw(); }; draw();
})();
