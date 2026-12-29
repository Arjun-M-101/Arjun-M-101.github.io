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
  var STYLES = S.styles = { layout: ['tiles'], gold: ['biscuits', 'cubes', 'coins'], stamp: ['off'], tone: ['rose', 'copper', 'platinum'], silver: ['cables', 'pearls', 'sea'], data: ['dots', 'pixels', 'stars', 'code', '01'],
    end: ['shake', 'fist', 'wheel', 'globe', 'logo'], story: ['metal', 'tables'], hands: ['gold', 'skin'], leds: ['ice', 'green', 'mixed', 'amber'], accent: ['ice', 'emerald', 'violet', 'coral', 'silver'], font: ['sans', 'mono'], ring: ['off'], reveal: ['off'], hud: ['off'], speed: ['calm', 'lively'], sparks: ['none', 'rich'], work: ['board'], tools: ['board'], dive: ['off'], flight: ['off'], buttons: ['off'],
    nav: ['hide', 'clear', 'still'], line: ['off'], shape: ['square', 'soft'], grain: ['off'], edge: ['off'], bsound: ['off'], breal: ['off'], bwatch: ['off'], bscene: ['off'], btheme: ['off'], mode: ['dark', 'light', 'device'], intro: ['off'], phonefx: ['basic', 'low', 'medium', 'high'] };
  function styled(x) { var p = String(x).split(':'); return p.length === 2 && STYLES.hasOwnProperty(p[0]) && STYLES[p[0]].indexOf(p[1]) >= 0; }
  S.styleOf = function (list) { var o = null; list.forEach(function (x) { if (styled(x)) { x = x.split(':'); (o = o || {})[x[0]] = x[1]; } }); return o; };
  // the light desk: one entry, "tune:room=120,warm=-20", in percent; what is not listed stands at its usual place
  var TUNE = S.tunes = { room: [0, 200], warm: [-100, 100], night: [0, 250], leds: [0, 300], signals: [0, 300], screen: [0, 250], glow: [0, 400], bright: [40, 200], contrast: [60, 160], colour: [0, 200], blur: [0, 250], camera: [0, 300], grain: [0, 300], veil: [0, 130], pace: [0, 160], skinl: [-100, 100], skinr: [-100, 100], skino: [-100, 100], people: [0, 170], pulse: [10, 300], glide: [30, 400], vol: [0, 200], vroom: [0, 200], vtype: [0, 200], vtalk: [0, 200], vcar: [0, 200], vsig: [0, 200], vhand: [0, 200], vlamp: [0, 200], vair: [0, 200] };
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
  // words drawn inside the pictures and on their screens: what the author wrote instead
  S.words = {}; S.word = function (s) { return Object.prototype.hasOwnProperty.call(S.words, s) ? S.words[s] : s; };
  // the studio: one entry, "cut:{s:{scene:{..}},t:{section:{..}},p:{..}}". A scene can hold extra values for one kind of visit:
  // "car" always, "car@c" computer, "car@p" phone, "car@n" dark, "car@y" light. "*" stands for every scene or section.
  var CUT = S.cuts = {
    s: { off: [0, 1, 0], in: [0, 95, 0], out: [5, 100, 100], len: [25, 300, 100], hold: [0, 90, 0], ease: [0, 3, 0], rev: [0, 1, 0], sp: [0, 300, 100], tr: [0, 3, 0], mix: [0, 300, 100],
      z: [90, 300, 100], x: [-60, 60, 0], y: [-60, 60, 0], r: [-20, 20, 0], cx: [-100, 100, 0], cy: [-100, 100, 0], cd: [-100, 100, 0], as: [-60, 60, 0],
      st: [0, 150, 100], br: [30, 250, 100], co: [50, 180, 100], sa: [0, 250, 100], wa: [-100, 100, 0], ta: [0, 100, 0], tc: '#', bl: [0, 100, 0], vi: [0, 300, 100], gl: [0, 400, 100], gr: [0, 400, 100], ba: [0, 25, 0], ro: [0, 250, 100], ni: [0, 300, 100], le: [0, 300, 100], sc: [0, 300, 100], si: [0, 300, 100],
      cm: [0, 300, 100], mo: [0, 300, 100], pe: [0, 200, 100], pu: [10, 300, 100], vo: [0, 200, 100], we: [0, 200, 100], de: [0, 200, 100], dr: [0, 1, 0], dx: [0, 1, 0], fl: [0, 29, 0], fs: [0, 100, 80], hu: [-180, 180, 0], fa: [0, 100, 0], c1: '#', c2: '#', ts: [0, 100, 0], sh: [0, 200, 0], ab: [0, 100, 0] },
    w: { wx: [0, 16, 0], se: [0, 6, 0], tm: [0, 8, 0], ra: [0, 300, 100], sz: [30, 300, 100], sp: [0, 300, 100], wi: [-100, 100, 18], fo: [0, 300, 100], fx: [0, 100, 0], cl: [0, 200, 100], su: [0, 300, 100], gd: [0, 300, 100], wp: [0, 1, 0], fr: [0, 300, 100], li: [0, 300, 100], lv: [0, 300, 100], pg: [0, 100, 0], pk: [0, 9, 0], ci: [0, 12, 0],
      oc: [0, 32, 0], dc: [0, 1, 1], da: [0, 200, 100], dl: [0, 300, 100], dt: [0, 4, 0], db: [0, 300, 100], de: [0, 300, 100], gr: [0, 2, 0], ox: '$', gx: '$', own: '[', bd: [0, 1, 1], by: '$', bh: '$', bt: '$', bb: '$', bl: '$' },
    t: { side: [0, 2, 0], v: [0, 3, 0], w: [50, 180, 100], al: [0, 2, 0], h: [50, 180, 100], t: [60, 170, 100], n: [40, 170, 100], lh: [80, 150, 100], ls: [-5, 20, 0], up: [0, 2, 0], ch: '#', ct: '#', ca: '#', sh: [0, 130, 100], ts: [0, 250, 100], an: [0, 6, 0], sp: [25, 300, 100], lit: [0, 1, 0], len: [50, 300, 100], ex: [0, 1, 0], tg: [0, 1, 0],
      mode: [0, 3, 0], gt: [-30, 80, 0], gb: [-30, 80, 0], g1: [0, 400, 100], g2: [0, 400, 100], g3: [0, 400, 100], g4: [0, 400, 100], mx: [-50, 50, 0], my: [-50, 50, 0], bs: [60, 170, 100], nc: [0, 4, 0], pz: [0, 70, 0], lc: [0, 3, 0], xp: [0, 2, 0], hl: [0, 1, 0], hi: [0, 1, 0] },
    a: { sz: [30, 260, 100], x: [-60, 60, 0], y: [-40, 40, 0], rt: [-180, 180, 0], up: [-60, 60, 0], lw: [30, 300, 100], gl: [0, 250, 100], tx: [0, 1, 0], rf: [0, 1, 0], sp: [0, 300, 100], pa: [0, 95, 0], pb: [5, 100, 100], fo: [10, 400, 100], au: [0, 60, 0], br: [20, 220, 100] },
    p: { bn: '#', by: '#', tn: '#', ty: '#', an: '#', ay: '#', fh: [0, 11, 0], fb: [0, 7, 0], ls: [-5, 20, 0], lh: [80, 150, 100], wd: [60, 130, 100], up: [0, 1, 0], wt: [300, 900, 850], gp: [0, 80, 16], gc: [0, 240, 40], nh: [48, 120, 72], ft: [0, 160, 26] } };
  function trim(part, o) { var d = CUT[part], q = {}; if (!o || typeof o !== 'object') return q; Object.keys(o).forEach(function (k) { var v = o[k], l = d.hasOwnProperty(k) && d[k]; if (!l) return; if (l === '$') { if (typeof v === 'string') q[k] = v.replace(/[<>]/g, '').slice(0, 200); return; } if (l === '[') { if (Array.isArray(v)) q[k] = v.slice(0, 12).filter(function (o) { return o && typeof o.n === 'string' && /^\d{1,2}-\d{1,2}$/.test(o.d); }).map(function (o) { return { n: o.n.replace(/[<>]/g, '').slice(0, 40), d: o.d, s: String(o.s || 'party').replace(/[^a-z]/g, ''), g: String(o.g || o.n).replace(/[<>]/g, '').slice(0, 60), b: Math.max(0, Math.min(20, +o.b || 0)), a: Math.max(0, Math.min(20, +o.a || 0)) }; }); return; } if (l === '#') { if (/^#[0-9a-f]{6}$/i.test(v)) q[k] = v; } else if (typeof v === 'number' && isFinite(v)) q[k] = Math.max(l[0], Math.min(l[1], Math.round(v))); }); return q; }
  S.cutTrim = function (o) { var q = { s: {}, t: {}, a: {}, p: {}, w: {} }; if (!o || typeof o !== 'object') return q; ['s', 't', 'a'].forEach(function (g) { Object.keys(o[g] || {}).forEach(function (id) { if (!/^(\*|[a-z][a-z0-9]{0,12})(@[cp]?[ny]?)?(#[0-6])?$/.test(id)) return; var v = trim(g, o[g][id]); if (Object.keys(v).length) q[g][id] = v; }); }); q.p = trim('p', o.p); q.w = trim('w', o.w); return q; };
  function world(x) { if (typeof x !== 'string' || x.slice(0, 4) !== 'wld:') return false; try { var e = JSON.parse(x.slice(4)); return !!e && typeof e === 'object' && !Array.isArray(e); } catch (q) { return false; } }   // the settings of the virtual world
  // the picture behind each section on the drawn levels: one entry, "act:{work:{v:'car',c:'teal',k:100,on:1},..}"; "*" stands for all of them
  function acted(x) { if (typeof x !== 'string' || x.slice(0, 4) !== 'act:') return false; try { var e = JSON.parse(x.slice(4)); return !!e && typeof e === 'object' && !Array.isArray(e); } catch (q) { return false; } }
  S.actsOf = function (list) { var o = {}, q = {}; list.forEach(function (x) { if (acted(x)) o = JSON.parse(x.slice(4)); }); Object.keys(o).forEach(function (id) { var v = o[id], u = {}; if (!/^(\*|[a-z]{2,12})$/.test(id) || !v || typeof v !== 'object') return; if (/^[a-z]{2,10}$/.test(v.v)) u.v = v.v; if (/^([a-z]{2,8}|#[0-9a-f]{6})$/i.test(v.c)) u.c = v.c; if (v.k >= 0 && v.k <= 150) u.k = Math.round(v.k); if (v.on === 0) u.on = 0; if (Object.keys(u).length) q[id] = u; }); return q; };
  function cutted(x) { if (typeof x !== 'string' || x.slice(0, 4) !== 'cut:') return false; try { var e = JSON.parse(x.slice(4)); return !!e && typeof e === 'object' && !Array.isArray(e); } catch (q) { return false; } }
  S.cutOf = function (list) { var o = null; list.forEach(function (x) { if (cutted(x)) o = JSON.parse(x.slice(4)); }); return S.cutTrim(o); };
  // what counts for one scene or section right now
  // a key can be narrowed: "work@p" phone, "work@n" dark, "work@pn" both, "work#4" one level only, "work@p#4". What is said more exactly wins
  S.lv = null; S.layers = function (id, phone, light) { var d = phone ? 'p' : 'c', m = light ? 'y' : 'n', L = S.lv === null || S.lv === undefined ? [''] : ['', '#' + S.lv], q = []; (id === '*' ? ['*'] : ['*', id]).forEach(function (n) { L.forEach(function (l) { ['', '@' + d, '@' + m, '@' + d + m].forEach(function (a) { q.push(n + a + l); }); }); }); return q; };
  S.cutFor = function (part, id, phone, light) { var o = part || {}, q = {}; S.layers(id, phone, light).forEach(function (k) { var v = o[k]; if (v) Object.keys(v).forEach(function (n) { q[n] = v[n]; }); }); return q; };
  // ready-made film looks: [name, values]; each scene can wear one, as strong as wanted
  var FILTERS = S.filters = [['None'], ['Cinema', { co: 110, sa: 88, vi: 145, c1: '#1f4b57', c2: '#e8b27a', ts: 45 }], ['Teal and orange', { co: 112, sa: 106, c1: '#0f5f73', c2: '#ff9b4a', ts: 80 }], ['Warm print', { wa: 34, co: 104, fa: 25, c1: '#5a3b2a', c2: '#ffd9a0', ts: 45, gr: 160 }], ['Cool print', { wa: -30, co: 106, c1: '#1d3350', c2: '#d8ecff', ts: 45 }],
    ['Golden evening', { wa: 58, br: 104, sa: 112, gl: 160, c1: '#6b3a1c', c2: '#ffc56b', ts: 55 }], ['Moonlight', { wa: -48, br: 82, sa: 62, co: 112, c1: '#102a55', c2: '#a9c8ff', ts: 70 }], ['Bleached', { sa: 46, co: 128, br: 104, gr: 170 }], ['Faded paper', { fa: 85, sa: 78, co: 92, wa: 14, gr: 150 }], ['Old photo', { sa: 0, ta: 42, tc: '#c79a62', fa: 40, vi: 170, gr: 230 }], ['Black and white', { sa: 0, co: 116, gr: 170 }], ['Silver', { sa: 0, co: 104, br: 106, c1: '#26303a', c2: '#eef4fa', ts: 40, gl: 150 }], ['Noir', { sa: 0, co: 146, br: 88, vi: 220, gr: 210 }],
    ['Seventies', { wa: 30, fa: 55, sa: 90, c1: '#4a2f45', c2: '#ffcf8a', ts: 60, gr: 190 }], ['Nordic', { wa: -18, sa: 70, br: 106, co: 98, fa: 20 }], ['Desert', { wa: 48, sa: 96, co: 108, c1: '#5a3423', c2: '#ffe2b0', ts: 60 }], ['Rose', { c1: '#4b2440', c2: '#ffc2cf', ts: 70, fa: 15 }], ['Emerald', { c1: '#0d4a3a', c2: '#e6f2c4', ts: 65, co: 106 }], ['Violet night', { c1: '#2a1b66', c2: '#ffa7d6', ts: 75, wa: -10 }], ['Neon', { sa: 150, co: 118, c1: '#1c1470', c2: '#ff5fc8', ts: 70, gl: 190, ab: 30 }],
    ['Autumn film', { hu: -10, sa: 116, wa: 26, c1: '#3d2a1c', c2: '#ffbd6e', ts: 50 }], ['Winter film', { sa: 72, wa: -34, br: 107, c1: '#28425e', c2: '#f3f9ff', ts: 45 }], ['Spring film', { sa: 116, br: 106, fa: 20, c1: '#3a4d58', c2: '#ffd9e4', ts: 40 }], ['Summer film', { sa: 126, br: 106, wa: 20, co: 104 }], ['Dream', { co: 88, gl: 260, bl: 10, sa: 94, fa: 30 }], ['Sharp and clean', { sh: 90, co: 106, gr: 0, vi: 0 }], ['Gold tone', { ta: 34, tc: '#e9bd62', co: 106 }], ['Blue tone', { ta: 32, tc: '#4f86c6', co: 106 }], ['Copper tone', { ta: 34, tc: '#c9703c', co: 106 }], ['Mint tone', { ta: 28, tc: '#5fc9a8', co: 104 }]];
  S.filtered = function (c) { var f = FILTERS[c.fl || 0], p = f && f[1]; if (!p) return c; var o = {}, k = (c.fs === undefined ? 80 : c.fs) / 100, d = CUT.s; Object.keys(c).forEach(function (n) { o[n] = c[n]; }); Object.keys(p).forEach(function (n) { var l = d[n]; if (l === '#') { if (!o[n]) o[n] = p[n]; return; } var st = l[2], v = (p[n] - st) * k; if (st === 100) o[n] = Math.round((c[n] === undefined ? 100 : c[n]) * (1 + v / 100)); else o[n] = (c[n] || 0) + v; }); return o; };
  var HEADS = S.heads = ['', 'Inter', 'Space Grotesk', 'Sora', 'Montserrat', 'Manrope', 'Poppins', 'Syne', 'Oswald', 'Bebas Neue', 'Playfair Display', 'DM Serif Display'], BODIES = S.bodies = ['', 'Inter', 'Manrope', 'Source Sans 3', 'Work Sans', 'Lora', 'Atkinson Hyperlegible', 'Nunito Sans'];
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function shade(p) { // the author's own colours and fonts for the whole page
    var out = '', id = 'siteCut', e = document.getElementById(id), P = [], mixc = function (a, b, k) { a = rgb(a); b = rgb(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * k).toString(16)).slice(-2); }).join(''); };
    [['n', ':root:root:not([data-theme="light"])', '#ebeee9', '#ffffff'], ['y', ':root:root[data-theme="light"]', '#161b1f', '#ffffff']].forEach(function (m) { var v = '', a = p['a' + m[0]], b = p['b' + m[0]], t = p['t' + m[0]];
      if (a) { var q = rgb(a), lum = (q[0] * 0.299 + q[1] * 0.587 + q[2] * 0.114) / 255; v += '--gold:' + a + ';--gold-fill:' + a + ';--gold-rgb:' + q + ';--gold-ink:' + (lum > 0.55 ? '#14110a' : '#ffffff') + ';'; }
      if (b) { var dk = m[0] === 'n'; v += '--ink:' + b + ';--ink-rgb:' + rgb(b) + ';--ink-2:' + mixc(b, dk ? '#ffffff' : '#ffffff', dk ? 0.05 : 0.5) + ';--ink-3:' + mixc(b, dk ? '#ffffff' : '#000000', dk ? 0.09 : 0.06) + ';--card-rgb:' + rgb(mixc(b, '#ffffff', dk ? 0.05 : 0.6)) + ';--line:' + mixc(b, dk ? '#ffffff' : '#000000', 0.16) + ';--line-rgb:' + rgb(mixc(b, dk ? '#ffffff' : '#000000', 0.16)) + ';'; }
      if (t) v += '--text:' + t + ';--text-rgb:' + rgb(t) + ';--text-2:' + mixc(t, b || (m[0] === 'n' ? '#090d11' : '#f4f1ea'), 0.16) + ';--muted:' + mixc(t, b || (m[0] === 'n' ? '#090d11' : '#f4f1ea'), 0.36) + ';'; if (v) out += m[1] + '{' + v + '}'; });
    var hf = HEADS[p.fh || 0], bf = BODIES[p.fb || 0]; if (hf) P.push(hf); if (bf) P.push(bf); if (hf) out += ':root:root{--display:"' + hf + '","Archivo",Arial,sans-serif}'; if (bf) out += ':root:root{--body:"' + bf + '","IBM Plex Sans",system-ui,sans-serif}';
    if (p.ls) out += 'body{letter-spacing:' + p.ls / 100 + 'em}'; if (p.lh) out += 'p,li,.lead,.sub{line-height:calc(1.6 * ' + p.lh / 100 + ') !important}'; if (p.up) out += 'h1,h2,h3,.ttl{text-transform:none !important}'; if (p.wt) out += 'h1,h2,h3.ttl{font-weight:' + p.wt + ' !important}'; if (p.wd) out += '.band > .wrap,.hero > .wrap,.nav > .wrap{max-width:calc(1280px * ' + p.wd / 100 + ')}';
    if (p.gp !== undefined) out += '@media (max-width:759px){:root:root{--gutter-l:max(' + p.gp + 'px,env(safe-area-inset-left,0px));--gutter-r:max(' + p.gp + 'px,env(safe-area-inset-right,0px))}}'; if (p.gc !== undefined) out += '@media (min-width:760px){:root:root{--gutter-l:' + p.gc + 'px;--gutter-r:' + p.gc + 'px}.story :is(main,footer) .wrap,.story main .hero > .wrap{padding-left:' + p.gc + 'px!important;padding-right:' + p.gc + 'px!important}}'; if (p.nh) out += '.nav .wrap{height:' + p.nh + 'px!important}'; if (p.ft !== undefined) out += 'footer .wrap{padding-block:' + p.ft + 'px!important}';
    out += OPT; if (!e) { e = document.createElement('style'); e.id = id; document.head.appendChild(e); } e.textContent = out;
    P.forEach(function (n) { var k = 'f-' + n.replace(/ /g, ''); if (document.getElementById(k)) return; var l = document.createElement('link'); l.id = k; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+') + (/Bebas|DM Serif/.test(n) ? '' : /Atkinson|Poppins/.test(n) ? ':wght@400;700' : ':wght@' + (/^(Syne)$/.test(n) ? '400..800' : /^(Oswald|Space Grotesk)$/.test(n) ? '300..700' : /^Lora$/.test(n) ? '400..700' : /^Playfair/.test(n) ? '400..900' : '300..800')) + '&display=swap'; document.head.appendChild(l); });
  }
  // small choices of the whole page: the bar at the top, buttons, corners
  var OPT = 'html.o-nav-hide header.nav{transform:translateY(-110%);transition:transform .35s} html.o-nav-hide header.nav:is(:hover,:focus-within),html.o-nav-hide.nav-up header.nav{transform:none} html.o-nav-clear header.nav{background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:transparent!important} html.o-nav-still header.nav{position:absolute!important} html.o-line-off .progress{display:none!important} html.o-shape-square :is(.btn,.view-btn,.theme-btn){border-radius:4px!important} html.o-shape-soft :is(.btn,.view-btn,.theme-btn){border-radius:14px!important} html.o-grain-off .grain{display:none!important} html.o-edge-off .vignette{display:none!important} html.o-bsound-off #sndBtn,html.o-bwatch-off #seeBtn,html.o-bscene-off #bgBtn,html.o-btheme-off #themeBtn{display:none!important}';
  var lastY = 0; addEventListener('scroll', function () { var y = window.scrollY; if (Math.abs(y - lastY) > 6) { document.documentElement.classList.toggle('nav-up', y < lastY || y < 80); lastY = y; } }, { passive: true });
  // something that falls in front of the whole page, on every level
  function falling() { if (window.SITE_AUTHOR) return; var v = S.cut.w.pg || 0; if (window.SITE_FALL) return window.SITE_FALL(S.cut.w); if (!v) return; ['season', 'fall'].reduce(function (p, n) { return p.then(function () { return new Promise(function (y) { if (n === 'season' && window.SITE_SEASON) return y(); var e = document.createElement('script'); e.src = 'fx/' + n + '.js?v=63'; e.onload = y; e.onerror = y; document.head.appendChild(e); }); }); }, Promise.resolve()).then(function () { if (window.SITE_FALL) window.SITE_FALL(S.cut.w); }); }
  S.dress = function (list) {
    var r = document.documentElement, o = S.pageOf(list), k = S.styleOf(list) || {}, b = document.body; function set(n, v) { [r, b].forEach(function (e) { if (!e) return; if (v === undefined) e.style.removeProperty(n); else e.style.setProperty(n, v); }); }
    set('--panel-a', o.tiles === undefined ? undefined : o.tiles / 100); set('--panel-blur', o.frost === undefined ? undefined : o.frost + 'px'); set('--rad', o.corner === undefined ? undefined : o.corner / 100); set('--edge', o.edge === undefined ? undefined : o.edge / 100); set('--hz', o.head === undefined ? undefined : o.head / 100); set('--hl', o.outline === undefined ? undefined : o.outline / 100); set('--tz', o.text === undefined ? undefined : o.text / 100);
    ['ice', 'emerald', 'violet', 'coral', 'silver'].forEach(function (a) { r.classList.toggle('ac-' + a, k.accent === a); }); ['sans', 'mono'].forEach(function (a) { r.classList.toggle('ft-' + a, k.font === a); }); [['ring', 'no-ring'], ['reveal', 'no-reveal'], ['hud', 'no-hud'], ['buttons', 'no-buttons']].forEach(function (q) { r.classList.toggle(q[1], k[q[0]] === 'off'); });
    [['nav', 'hide'], ['nav', 'clear'], ['nav', 'still'], ['line', 'off'], ['shape', 'square'], ['shape', 'soft'], ['grain', 'off'], ['edge', 'off'], ['bsound', 'off'], ['breal', 'off'], ['bwatch', 'off'], ['bscene', 'off'], ['btheme', 'off']].forEach(function (q) { r.classList.toggle('o-' + q[0] + '-' + q[1], k[q[0]] === q[1]); });
    S.cut = S.cutOf(list); shade(S.cut.p); falling();
  };
  S.mixOf = function (list) { var o = S.tuneOf(list), w = S.whenOf(list); Object.keys(w).forEach(function (k) { var v = w[k]; o['when.' + k] = [v[0] / 100, v[1] / 100, v[2] / 100, v[3] / 100, v[4] / 10, v[5] / 10]; }); o.cut = S.cutOf(list); return o; };
  S.tuneOf = function (list) { var o = {}; list.forEach(function (x) { if (tuned(x)) x.slice(5).split(',').forEach(function (q) { q = q.split('='); o[q[0]] = +q[1] / 100; }); }); return o; };
  var FX = /^fx:[0-6]$/;   // the background level travels in the same list: fx:0 Basic ... fx:3 High ... fx:6 Realistic
  function clean(list) { return (Array.isArray(list) ? list : []).filter(function (x, i, a) { return (ITEMS[x] === 1 || FX.test(x) || styled(x) || tuned(x) || paged(x) || timed(x) || edited(x) || cutted(x) || world(x) || acted(x)) && a.indexOf(x) === i; }); }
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
    each(e.a, function (k, v) { var x = get(k); if (x) each(v, function (n, q) { if (!/^(href|src|alt|title|target|data-cap|data-cap-light)$/.test(n) || /^\s*(javascript|vbscript|data:(?!image\/))/i.test(q)) return; x.setAttribute(n, q); if (n === 'src') x.removeAttribute('srcset'); if (n === 'target') x.setAttribute('rel', 'noopener'); }); });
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
    (n === 6 ? ['film'] : n > 2 ? ['pro'] : n === 0 ? ['basic'] : []).concat(n === 1 || S.look && n > 0 && n < 6 ? ['look'] : []).concat(n === 6 ? ['tables', 'season', 'weather', 'scenes'] : []).forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = 'fx/' + f + '.js?v=63'; document.head.appendChild(l); });
  }
  function use(list) { if (hidden === null) { hidden = clean(list); S.fx = S.level(hidden); S.look = S.styleOf(hidden); S.acts = S.actsOf(hidden); var wd = S.editOf(hidden).w; S.words = {}; if (wd && typeof wd === 'object') Object.keys(wd).forEach(function (k) { if (typeof wd[k] === 'string') S.words[k] = wd[k].slice(0, 200); }); if (S.look && S.look.phonefx && innerWidth < 700) S.fx = Math.min(S.fx, { basic: 0, low: 1, medium: 2, high: 3 }[S.look.phonefx]); S.base = S.fx; if (!S.preview) try { var own = sessionStorage.getItem('am_real'); if (own === '1') S.fx = 6; else if (own === '0' && S.fx > 5) S.fx = 3; } catch (e) { /* the author's level then */ } mode(); S.tune = S.mixOf(hidden); S.dress(hidden); early(S.fx); door(hidden); go(); } }
  // the way to Arjun's Virtual World: at the very end of the page, on Realistic only. It appears once the World is open (WORLD = 1), and the author can take it away again
  var WORLD = 0;
  function door(list) { if (!WORLD && !/[?&]door\b/.test(location.search)) return; var o = {}; list.forEach(function (x) { if (world(x)) o = JSON.parse(x.slice(4)); }); if (o.on === 0 || window.SITE_DEMO) return;
function put() { var f = document.getElementById('endDoors'); if (!f || document.getElementById('worldDoor')) return; var d = document.createElement('a'); d.className = 'btn'; d.id = 'worldDoor'; d.href = 'world/'; d.textContent = 'Explore Arjun\u2019s World?'; f.insertBefore(d, f.firstChild); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put(); }
  // the first look of a new visitor; whoever pressed the button before keeps his own choice
  function mode() { var m = S.look && S.look.mode; try { if (!m || localStorage.getItem('am_theme')) return; } catch (e) { return; } var l = m === 'light' || m === 'device' && matchMedia('(prefers-color-scheme: light)').matches; if (l) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme'); var c = document.querySelector('meta[name="theme-color"]'); if (c && l) c.setAttribute('content', '#f4f1ea'); }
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
