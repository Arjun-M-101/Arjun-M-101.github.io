/* What day it is, and what that means for the pictures: weather, season, time of day, and the days people decorate for.
   Everything can be left to the calendar or set by the author ("cut:{w:{..}}"). Lunar days are worked out for Chennai, 2026 to 2036. */
(function () {
  'use strict';
  var S = window.SITE_SEASON = {};
  // [id, name, greeting, day or table, days of build-up, days of fading, weight on its own day]
  var LUNAR = {
    pongal: '1-14,1-15,1-15,1-14,1-14,1-15,1-15,1-14,1-14,1-15,1-15', holi: '3-3,3-22,3-10,3-1,3-20,3-9,3-27,3-16,3-5,3-24,3-12', easter: '4-5,3-28,4-16,4-1,4-21,4-13,3-28,4-17,4-9,3-25,4-13',
    krishna: '9-4,8-24,8-13,8-31,8-20,8-9,8-27,8-17,9-5,8-26,8-14', onam: '8-26,9-12,9-1,8-22,9-9,8-30,9-16,9-7,8-28,9-14,9-3', ganesh: '9-14,9-4,8-23,9-11,9-1,8-22,9-8,8-28,9-16,9-5,8-24', ayudha: '10-19,10-8,9-26,10-15,10-5,10-24,10-13,10-2,10-21,10-10,9-28',
    diwali: '11-8,10-28,10-17,11-5,10-26,11-14,11-2,10-22,11-9,10-30,10-18', karthigai: '11-24,12-11,12-1,11-21,12-8,11-28,12-14,12-5,11-25,12-13,12-2', eid: '3-21,3-10,2-27,2-15,2-5,1-25,1-15,1-3,12-13,12-2,11-20', bakrid: '5-28,5-17,5-6,4-25,4-14,4-3,3-23,3-12,3-2,2-19,2-8'
  };
  var DAYS = S.days = [
    ['christmas', 'Christmas', 'Merry Christmas', '12-25', 14, 7], ['newyear', 'New Year', 'Happy New Year', '1-1', 5, 6], ['pongal', 'Pongal', 'Happy Pongal', LUNAR.pongal, 7, 4], ['republic', 'Republic Day', 'Happy Republic Day', '1-26', 3, 2],
    ['valentine', 'Valentine\u2019s Day', 'Happy Valentine\u2019s Day', '2-14', 4, 2], ['women', 'Women\u2019s Day', 'Happy Women\u2019s Day', '3-8', 2, 1], ['holi', 'Holi', 'Happy Holi', LUNAR.holi, 3, 3], ['eid', 'Ramzan', 'Eid Mubarak', LUNAR.eid, 6, 3], ['easter', 'Easter', 'Happy Easter', LUNAR.easter, 5, 3],
    ['tamil', 'Tamil New Year', 'Tamil Puthandu Vazhthukkal', '4-14', 4, 2], ['bakrid', 'Bakrid', 'Eid Mubarak', LUNAR.bakrid, 4, 2], ['independence', 'Independence Day', 'Happy Independence Day', '8-15', 5, 2], ['krishna', 'Krishna Jayanthi', 'Happy Krishna Jayanthi', LUNAR.krishna, 3, 2],
    ['onam', 'Onam', 'Happy Onam', LUNAR.onam, 6, 2], ['ganesh', 'Vinayagar Chaturthi', 'Happy Vinayagar Chaturthi', LUNAR.ganesh, 4, 3], ['ayudha', 'Ayudha Pooja', 'Happy Ayudha Pooja', LUNAR.ayudha, 7, 2], ['halloween', 'Halloween', 'Happy Halloween', '10-31', 7, 2],
    ['diwali', 'Diwali', 'Happy Diwali', LUNAR.diwali, 10, 5], ['karthigai', 'Karthigai Deepam', 'Happy Karthigai Deepam', LUNAR.karthigai, 4, 3]];
  var BY = {}; DAYS.forEach(function (d) { BY[d[0]] = d; });
  S.weathers = ['By the calendar', 'Real weather outside, live', 'Clear', 'Sunny', 'A few clouds', 'Overcast', 'Mist', 'Fog', 'Drizzle', 'Rain', 'Heavy rain', 'Thunderstorm', 'Light snow', 'Snow', 'Snowstorm', 'Dust haze', 'As designed'];
  S.seasons = ['By the calendar', 'As designed', 'Spring', 'Summer', 'Monsoon', 'Autumn', 'Winter']; S.times = ['With dark and light mode', 'By the visitor\u2019s clock', 'Sunrise', 'Morning', 'Noon', 'Golden hour', 'Sunset', 'Blue hour', 'Deep night'];
  S.cities = [['Chennai', 13.08, 80.27], ['Bengaluru', 12.97, 77.59], ['Coimbatore', 11.02, 76.96], ['Ooty', 11.41, 76.70], ['Mumbai', 19.08, 72.88], ['Delhi', 28.61, 77.21], ['Shimla', 31.10, 77.17], ['Singapore', 1.35, 103.82], ['Dubai', 25.20, 55.27], ['London', 51.51, -0.13], ['New York', 40.71, -74.01], ['Tokyo', 35.68, 139.69], ['Reykjavik', 64.15, -21.94]];
  //                      rain snow fog cloud storm sun haze
  var WX = { 2: [0, 0, 0.02, 0.05, 0, 1, 0], 3: [0, 0, 0, 0.10, 0, 1.35, 0], 4: [0, 0, 0.03, 0.40, 0, 0.9, 0], 5: [0, 0, 0.10, 1, 0, 0.12, 0], 6: [0, 0, 0.42, 0.7, 0, 0.35, 0], 7: [0, 0, 0.92, 1, 0, 0.05, 0], 8: [0.24, 0, 0.16, 0.9, 0, 0.12, 0], 9: [0.58, 0, 0.22, 1, 0, 0, 0], 10: [1, 0, 0.36, 1, 0.12, 0, 0], 11: [0.92, 0, 0.32, 1, 1, 0, 0], 12: [0, 0.32, 0.14, 0.85, 0, 0.25, 0], 13: [0, 0.66, 0.24, 1, 0, 0.1, 0], 14: [0, 1, 0.55, 1, 0, 0, 0], 15: [0, 0, 0.40, 0.4, 0, 0.7, 1], 16: [0, 0, 0, 0, 0, 1, 0] };
  function num(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
  function mid(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }
  function dayOf(o, y) { var v = o[3]; if (v.indexOf(',') > 0) { v = v.split(',')[y - 2026]; if (!v) return null; } v = v.split('-'); return new Date(y, v[0] - 1, +v[1], 12); }
  S.next = function (id, now) { var o = BY[id], n = mid(now || new Date()), a = dayOf(o, n.getFullYear()), b = dayOf(o, n.getFullYear() + 1); return a && a >= n ? a : b; };
  // how much is up: a little at first, more every day, everything on the day itself, then less and less
  S.curve = function (d, before, after) { if (d === 0) return 1; if (d < 0) { if (-d > before) return 0; var k = 1 + d / (before + 1); return 0.14 + 0.72 * Math.pow(k, 1.35); } if (d > after) return 0; return 0.74 * Math.pow(1 - (d - 1) / Math.max(1, after), 1.15) + 0.06; };
  // days that share a set of pieces: [set, the number of the pieces that belong to this day alone]
  var PIECES = { christmas: ['christmas', 6], newyear: ['christmas', 5], pongal: ['south', 5], onam: ['south', 6], tamil: ['south', 0], ayudha: ['south', 0], ganesh: ['south', 0], krishna: ['south', 0], diwali: ['lamps', 5], karthigai: ['lamps', 0], valentine: ['party', 5], holi: ['party', 6], women: ['party', 0], party: ['party', 0], republic: ['flags', 0], independence: ['flags', 0], eid: ['moon', 0], bakrid: ['moon', 0], easter: ['eggs', 0], halloween: ['pumpkin', 0] };
  function occasions(w, now) { return found(w, now).map(function (o) { var p = PIECES[o.set] || [o.set, 0]; o.like = o.set; o.set = p[0]; o.own = p[1]; return o; }); }
  function found(w, now) {
    var n = mid(now), y = n.getFullYear(), out = [], skip = (w.ox || '').split(','), kb = w.db === undefined ? 1 : w.db / 100, ka = w.de === undefined ? 1 : w.de / 100, L = DAYS.slice();
    (w.own || []).forEach(function (o, i) { L.push(['own' + i, o.n, o.g || o.n, o.d, o.b === undefined ? 3 : o.b, o.a === undefined ? 1 : o.a, o.s]); });
    if (w.oc === 1) return []; if (w.oc > 1) { var f = L[w.oc - 2]; return f ? [{ id: f[0], set: f[6] || f[0], name: f[1], text: f[2], level: 1, day: 0, greet: w.gr !== 2 }] : []; }
    L.forEach(function (o) { if (skip.indexOf(o[0]) >= 0) return; [y - 1, y, y + 1].forEach(function (yy) { var q = dayOf(o, yy); if (!q) return; var d = Math.round((n - q) / 864e5), v = S.curve(d, Math.round(o[4] * kb), Math.round(o[5] * ka)); if (v > 0) out.push({ id: o[0], set: o[6] || o[0], name: o[1], text: o[2], level: v, day: d, greet: w.gr === 2 ? false : w.gr === 1 ? true : d === 0 }); }); });
    out.sort(function (a, b) { return (b.day === 0) - (a.day === 0) || b.level - a.level; }); return out.slice(0, 2);
  }
  // a picture-book year for Chennai: monsoon, mild winter with a white Christmas, bright summer. The day itself decides, so it changes daily but not while someone reads
  function calendar(now) {
    var m = now.getMonth(), d = now.getDate(), r = num(now.getFullYear() + '/' + m + '/' + d), pick = function (L) { var s = 0, i; for (i = 0; i < L.length; i++) { s += L[i][1]; if (r < s) return L[i][0]; } return L[L.length - 1][0]; };
    if (m === 11 && d >= 14 || m === 0 && d <= 5) return [m === 11 && (d === 24 || d === 25) ? 13 : pick([[13, 0.45], [12, 0.45], [6, 0.10]]), 6];
    if (m === 0) return [pick([[6, 0.45], [2, 0.35], [7, 0.20]]), d < 14 ? 6 : 1]; if (m === 1) return [pick([[2, 0.55], [4, 0.30], [6, 0.15]]), 1]; if (m === 2) return [pick([[4, 0.45], [3, 0.35], [8, 0.20]]), 2]; if (m === 3) return [pick([[3, 0.60], [4, 0.40]]), d < 14 ? 2 : 3]; if (m === 4) return [pick([[3, 0.70], [15, 0.15], [4, 0.15]]), 3];
    if (m === 5) return [pick([[3, 0.35], [4, 0.35], [8, 0.20], [5, 0.10]]), 3]; if (m === 6 || m === 7) return [pick([[9, 0.30], [8, 0.25], [5, 0.25], [4, 0.20]]), 4]; if (m === 8) return [pick([[9, 0.35], [4, 0.25], [8, 0.25], [11, 0.15]]), 4]; if (m === 9) return [pick([[9, 0.30], [4, 0.30], [2, 0.25], [11, 0.15]]), 5]; if (m === 10) return [pick([[10, 0.25], [9, 0.30], [8, 0.20], [11, 0.10], [2, 0.15]]), 5]; return [pick([[4, 0.35], [6, 0.35], [8, 0.30]]), 5];
  }
  // the real sky over one city, asked once an hour (open-meteo.com, no key, nothing about the visitor is sent)
  var live = null, asking = 0; function real(w) { var c = S.cities[w.ci || 0] || S.cities[0], k = c[0]; if (live && live.k === k && Date.now() - live.t < 36e5) return live.v; if (Date.now() - asking > 6e4 && window.fetch) { asking = Date.now(); fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c[1] + '&longitude=' + c[2] + '&current=weather_code,cloud_cover,wind_speed_10m,is_day').then(function (r) { return r.json(); }).then(function (j) { var q = j.current.weather_code, v = q === 0 ? 3 : q <= 2 ? 4 : q === 3 ? 5 : q <= 48 ? 7 : q <= 57 ? 8 : q <= 63 || q === 80 ? 9 : q <= 67 || q <= 82 && q >= 81 ? 10 : q <= 71 || q === 85 ? 12 : q <= 77 || q === 86 ? 13 : q >= 95 ? 11 : 9; live = { k: k, t: Date.now(), v: [v, Math.min(1, j.current.wind_speed_10m / 40)] }; memo.k = ''; }).catch(function () { /* the calendar goes on */ }); } return live && live.k === k ? live.v : null; }
  var memo = { k: '' };
  S.date = function () { var p = window.SITE_DATE; if (p && /^\d{4}-\d\d-\d\d$/.test(p)) { p = p.split('-'); var n = new Date(); return new Date(+p[0], p[1] - 1, +p[2], n.getHours(), n.getMinutes()); } return new Date(); };
  S.now = function (w, light) {
    w = w || {}; var now = S.date(), key = JSON.stringify(w) + light + now.getFullYear() + '/' + now.getMonth() + '/' + now.getDate() + '/' + now.getHours() + '/' + Math.floor(now.getMinutes() / 10); if (memo.k === key) return memo.v;
    var c = calendar(now), wx = w.wx || 0, wind = w.wi === undefined ? 0.18 : w.wi / 100, rl; if (wx === 1) { rl = real(w); wx = rl ? rl[0] : c[0]; if (rl && w.wi === undefined) wind = 0.1 + 0.6 * rl[1]; } else if (!wx) wx = w.se && w.se !== 1 ? { 2: 4, 3: 3, 4: 9, 5: 4, 6: 13 }[w.se] : w.se === 1 ? 16 : c[0];
    var q = WX[wx], se = w.se || (w.wx > 1 && w.wx !== 1 ? q[1] > 0 ? 6 : 1 : c[1]), h = now.getHours() + now.getMinutes() / 60, tm = w.tm || 0, k = function (n) { return w[n] === undefined ? 1 : w[n] / 100; };
    if (tm === 1) tm = h < 5 ? 8 : h < 6.6 ? 2 : h < 10 ? 3 : h < 15.5 ? 4 : h < 17.4 ? 5 : h < 18.6 ? 6 : h < 19.4 ? 7 : 8; if (tm === 0) tm = light ? 3 : 8;
    var o = { wx: wx, season: se, time: tm, rain: q[0] * k('ra'), snow: q[1] * k('ra'), fog: Math.min(1.6, q[2] * k('fo') + (w.fx || 0) / 100), cloud: Math.min(1, q[3] * k('cl')), storm: q[4] * k('li'), sun: q[5] * k('su'), haze: q[6], wind: wind, size: k('sz'), fall: k('sp'), drops: (q[0] > 0 ? 0.35 + 0.65 * q[0] : 0) * k('gd'), frost: (se === 6 && q[1] > 0 ? 0.35 : 0) * k('fr'), wiper: w.wp !== 1, leaves: (se === 5 ? 0.5 : 0) * k('lv'), petals: (se === 2 ? 0.45 : 0) * k('lv') };
    // which set of pictures stands outside
    var low = tm === 2 || tm === 6 || tm === 7; o.plate = o.snow > 0.02 || se === 6 && w.se === 6 ? 'snow' : o.rain > 0.10 ? 'rain' : low ? 'dusk' : se === 5 ? 'fall' : se === 2 ? 'spring' : ''; o.low = low;
    // the light the weather lets into a room, and the colour of the air
    var dim = 1 - 0.20 * o.cloud - 0.06 * o.storm, warmth = tm === 5 ? 0.55 : tm === 2 ? 0.70 : tm === 6 ? 0.95 : tm === 7 ? -0.35 : tm === 3 ? 0.08 : 0; warmth -= 0.16 * o.cloud * (low ? 0.4 : 1); if (o.haze) warmth += 0.4 * o.haze; o.room = [dim * (1 + 0.14 * warmth), dim, dim * (1 - 0.30 * Math.max(0, warmth) - 0.14 * Math.min(0, warmth))]; o.warm = warmth; o.dim = dim;
    o.days = w.dc === 0 ? [] : occasions(w, now); o.deco = w.da === undefined ? 1 : w.da / 100; o.lamps = k('dl'); o.twinkle = w.dt || 0; o.text = w.gx || ''; o.page = w.pg === undefined ? 0 : w.pg / 100; o.kind = w.pk || 0; o.date = now;
    memo = { k: key, v: o }; return o;
  };
  // the days ahead, for the author page
  S.ahead = function (w, n) { var now = S.date(), L = []; DAYS.forEach(function (d) { var q = S.next(d[0], now); if (q) L.push([d[0], d[1], q]); }); return L.sort(function (a, b) { return a[2] - b[2]; }).slice(0, n || 6); };
})();
