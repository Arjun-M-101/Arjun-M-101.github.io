/* Background effects: the style choices made on the author page (gold shape and stamp, gold colour, silver, data marks, ending,
   server lights, speed, sparkles). Loaded only when something differs from the standard look; used from level High upwards. */
(function () {
  'use strict';
  window.SITE_FX = window.SITE_FX || {};
  function put(s, a, b) { if (s.indexOf(a) < 0) throw new Error('look: anchor missing: ' + a.slice(0, 50)); return s.split(a).join(b); }
  var TAU = Math.PI * 2;
  SITE_FX.look = function (o) {
    var L = { speed: { calm: 0.5, normal: 1, lively: 1.7 }[o.speed] || 1, sparks: { none: 0, normal: 1, rich: 2.4 }[o.sparks], nx: 1, nv: 10, ks: [0, 1, 2, 3, 4] };
    if (L.sparks === undefined) L.sparks = 1; if (o.lite) { L.sparks = 0; L.speed *= 0.8; }
    L.hold = o.end === 'shake' || o.end === 'fist' ? o.end : '';

    /* ---------- gold: what the stacks are made of ---------- */
    var SH = {   // sides, layer height, radius or half size, cell, stacks per row and column, layers
      cubes: { n: 4, ih: 0.94, r: 0.47, cx: 1.18, cz: 1.18, rows: [[4, 3, 5, 4, 3, 4], [3, 4, 3, 4, 4, 3], [2, 3, 3, 2, 3, 2], [2, 2, 1, 3, 1, 2], [1, 2, 1, 1, 2, 1], [1, 1, 0, 1, 1, 0]] },
      coins: { n: 40, ih: 0.155, r: 0.60, cx: 1.36, cz: 1.36, rows: [[22, 27, 19, 24, 18], [16, 19, 24, 16, 21], [11, 15, 12, 18, 13], [8, 5, 10, 7, 9], [4, 7, 3, 5, 2], [1, 2, 4, 1, 3]] },
      biscuits: { n: 24, ih: 0.27, r: 0.56, rz: 0.94, c: 0.17, cx: 1.32, cz: 2.12, rows: [[12, 15, 10, 14, 11], [8, 11, 14, 9, 12], [5, 8, 6, 10, 7], [3, 1, 4, 2, 4]] }
    }[o.gold];
    if (SH) {
      var PCS = [];
      var COIN = o.gold === 'coins', BIS = !!SH.rz; L.hx = SH.r + 0.05; L.hz = (SH.rz || SH.r) + 0.05;
      L.breathe = function (s) { s = put(s, 'IH = 0.46', 'IH = ' + SH.ih.toFixed(4)); return put(s, 'CELL = vec2(1.36, 2.20)', 'CELL = vec2(' + SH.cx.toFixed(3) + ', ' + SH.cz.toFixed(3) + ')') .replace('vec2(0.5, 1.0)) - vec2(0.0, 0.5)) * CELL', SH.rows[0].length % 2 ? 'vec2(0.5, 1.0)) - vec2(0.0, 0.5)) * CELL' : 'vec2(1.0, 1.0)) - vec2(0.5, 0.5)) * CELL'); };
      // one piece: rings of corners from bottom to top
      var ring = function (r, k) { var p = [], i, a; if (SH.n === 4) return [[-r, r], [r, r], [r, -r], [-r, -r]]; if (SH.rz) { var q = SH.n / 4, sx = [1, 1, -1, -1], sz = [1, -1, -1, 1], d = SH.r - r; for (i = 0; i < SH.n; i++) { var g = Math.floor(i / q); a = Math.PI / 2 - (g + (i % q) / (q - 1)) * Math.PI / 2; p.push([sx[g] * (SH.r - SH.c) + Math.cos(a) * (SH.c - d), sz[g] * (SH.rz - SH.c) + Math.sin(a) * (SH.c - d)]); } return p; } for (i = 0; i < SH.n; i++) { a = -(i + (k || 0)) / SH.n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
      var LEV = BIS ? [[0.03, SH.r - 0.03], [0.24, SH.r], [0.72, SH.r], [0.97, SH.r - 0.045]] : COIN ? [[0.02, SH.r * 0.985], [0.98, SH.r * 0.985]] : [[0.0, SH.r], [1.0, SH.r * 0.965]];
      L.stacks = function (BARS, wire, base) {
        SH.rows.forEach(function (row, j) { row.forEach(function (nn, i) {
          if (!nn) return; var bx = (i - (row.length - 1) / 2) * SH.cx, bz = -(j - (SH.rows.length - 1) / 2) * SH.cz * -1; bz = (j - (SH.rows.length - 1) / 2) * SH.cz; var rr = Math.min(1, Math.hypot(bx, bz) / 4.30); BARS.push([bx, bz, nn * SH.ih, rr]);
          for (var k = 0; k < nn; k++) {
            var jt = function (q) { var v = Math.sin((i * 7.1 + j * 13.7 + k * 3.3) * q) * 43758.5; return v - Math.floor(v) - 0.5; }, a = jt(1.7) * (COIN ? 6 : BIS ? 0.07 : 0.16), c = Math.cos(a), s = Math.sin(a), m = SH.n > 8 ? 0.10 : 0.05, ox = bx + jt(2.9) * m, oz = bz + jt(4.1) * m;
            var g = { b: BARS.length - 1, k: k, at: (function (c, s, ox, oz) { return function (x, z) { return [ox + x * c + z * s, oz - x * s + z * c]; }; })(c, s, ox, oz), ca: c, sa: s }; PCS.push(g);
            var top = k === nn - 1; LEV.forEach(function (l, li) { if (SH.n > 8 && (k % 3 && !top || li < LEV.length - 1)) return; var R = ring(l[1]), y = base + (k + l[0]) * SH.ih; for (var e = 0; e < SH.n; e++) { var A = g.at(R[e][0], R[e][1]), B = g.at(R[(e + 1) % SH.n][0], R[(e + 1) % SH.n][1]); wire.seg([A[0], y, A[1]], [B[0], y, B[1]], top && li === LEV.length - 1 ? 1.3 : 0.5, top ? 1.15 : 0.7);
              if (SH.n <= 8 && li) { var P = ring(LEV[li - 1][1]), C = g.at(P[e][0], P[e][1]); wire.seg([C[0], base + (k + LEV[li - 1][0]) * SH.ih, C[1]], [A[0], y, A[1]], 0.5, 0.75); } } });
          }
        }); });
        BARS.sort(function () { return 0; });
      };
      L.mesh = function (q, BO, BARS) {
        PCS.forEach(function (g) {
          var b = BARS[g.b], o2 = BO[g.b], n = SH.n; if (!o2.n) o2.from = q.length / 15;
          function V(x, y, z, nn, u, v, hw, w) { var p = g.at(x, z); q.push(p[0], y, p[1], nn[0] * g.ca + nn[2] * g.sa, nn[1], -nn[0] * g.sa + nn[2] * g.ca, b[0], b[1], b[2], b[3], g.k, u, v, hw, w); o2.n++; }
          for (var l = 0; l + 1 < LEV.length; l++) { var A = ring(LEV[l][1]), B = ring(LEV[l + 1][1]), y0 = LEV[l][0], y1 = LEV[l + 1][0], dy = (y1 - y0) * SH.ih, dr = LEV[l][1] - LEV[l + 1][1];
            for (var e = 0; e < n; e++) { var f = (e + 1) % n, mx = A[e][0] + A[f][0] + B[e][0] + B[f][0], mz = A[e][1] + A[f][1] + B[e][1] + B[f][1], ml = Math.hypot(mx, mz) || 1, sl = Math.hypot(dy, dr) || 1, N = [mx / ml * dy / sl, dr / sl, mz / ml * dy / sl];
              if (COIN) { var t = (e % 2 ? 1 : -1) * 0.42, ct = Math.cos(t), st = Math.sin(t); N = [N[0] * ct - N[2] * st, N[1], N[0] * st + N[2] * ct]; }   // a milled rim
              var hw = n > 8 ? 1 : Math.hypot(A[f][0] - A[e][0], A[f][1] - A[e][1]) / 2 + 0.001, u = n > 8 ? 0 : 1, hh = sl / 2;
              V(A[e][0], y0, A[e][1], N, -u, -1, hw, hh); V(A[f][0], y0, A[f][1], N, u, -1, hw, hh); V(B[f][0], y1, B[f][1], N, u, 1, hw, hh); V(A[e][0], y0, A[e][1], N, -u, -1, hw, hh); V(B[f][0], y1, B[f][1], N, u, 1, hw, hh); V(B[e][0], y1, B[e][1], N, -u, 1, hw, hh); } }
          var T = ring(LEV[LEV.length - 1][1]), ty = LEV[LEV.length - 1][0], r = LEV[LEV.length - 1][1], rz = BIS ? SH.rz - (SH.r - r) : r, up = [0, 1, 0];
          for (var i = 0; i < n; i++) { var i2 = (i + 1) % n, C = T[i], D = T[i2]; if (SH.n === 4) { if (i > 1) continue; var tri = i ? [0, 2, 3] : [0, 1, 2]; tri.forEach(function (k) { V(T[k][0], ty, T[k][1], up, T[k][0] / r, -T[k][1] / r * -1, r, 10 + r); }); }
            else { V(0, ty, 0, up, 0, 0, r, 10 + rz); V(C[0], ty, C[1], up, C[0] / r, C[1] / rz, r, 10 + rz); V(D[0], ty, D[1], up, D[0] / r, D[1] / rz, r, 10 + rz); } }
        });
      };
    }
    // the stamp: round for coins, square for cubes, a mint card for biscuits, and a plain cast face when it is off
    if (o.stamp === 'off' || SH) L.stamp = function () {
      var k = document.createElement('canvas'); k.width = k.height = 1024; if (!SH || BIS) k.width = 512; var g = k.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); if (o.stamp === 'off') return k;
      g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.filter = 'blur(1.4px)';
      function t(s, x, y, px, w) { g.font = w + ' ' + px + 'px Archivo, "Arial Black", Arial, sans-serif'; g.fillText(s, x, y); }
      if (SH.n === 4) { g.lineWidth = 16; g.strokeRect(110, 110, 804, 804); t('AM', 512, 330, 260, 800); t('PURE', 512, 545, 150, 800); t('DATA', 512, 690, 150, 800); t('99.99', 512, 820, 84, 700); }
      else if (BIS) { g.scale(1, 1024 / 512 * 0.515 / 0.895); g.lineWidth = 7; var H = 1024 / (1024 / 512 * 0.515 / 0.895); g.beginPath(); g.roundRect(52, 52, 408, H - 104, 46); g.stroke(); g.lineWidth = 9; g.beginPath(); g.arc(256, 196, 82, 0, 7); g.stroke(); t('AM', 256, 199, 74, 800); t('PURE DATA', 256, 370, 66, 800); t('FINE GOLD', 256, 462, 50, 700); t('99.99', 256, 575, 104, 800); t('10 GB', 256, 690, 66, 700); for (var z = 0; z < 7; z++) g.fillRect(150 + z * 32, H - 122, z % 2 ? 12 : 20, 26); }
      else { var R = 380; g.lineWidth = 12; g.beginPath(); g.arc(512, 512, R - 70, 0, 7); g.stroke(); t('AM', 512, 505, R * 0.72, 800); { t('99.99', 512, 680, 74, 700); var s = 'PURE DATA · GOLD LAYER · '; for (var i = 0; i < s.length; i++) { g.save(); g.translate(512, 512); g.rotate(i / s.length * TAU); t(s[i], 0, -R - 8, 84, 800); g.restore(); } } }
      return k;
    };

    /* ---------- silver ---------- */
    var SV = {
      cables: { ks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], nv: 9, nx: 1.2, body: '  float r = 0.17 + 0.07*sin(k*5.3); float q = v*3.14159; vec3 c = vec3(x, (k - 2.0)*1.30 + sin(x*0.28 + a + t*0.40)*0.95 + sin(x*0.12 - a*1.3 + t*0.2)*0.7, sin(x*0.21 + a*2.1 + t*0.30)*1.9 - k*0.2); return c + vec3(0.0, cos(q), sin(q))*r; }' },
      pearls: { ks: [0, 0.8, 1.6, 2.4, 3.2, 4], nv: 10, nx: 5, body: '  float sp = 1.05, u = fract((x - t*0.55 + k*0.37)/sp)*2.0 - 1.0; float r = 0.40*sqrt(max(0.0, 1.0 - u*u*1.12)) + 0.018; float q = v*3.14159; vec3 c = vec3(x, (k - 2.0)*1.38 + sin(x*0.26 + a + t*0.36)*0.95, sin(x*0.21 + a*2.1 + t*0.28)*1.8 - k*0.2); return c + vec3(0.0, cos(q), sin(q))*r; }' },
      sea: { ks: [0, 1, 2, 3, 4], nv: 26, nx: 1.3, body: '  float z = ((k + (v + 1.0)*0.5)/5.0 - 0.5)*21.0 - 1.0; float y = ' + (window.innerWidth < 700 ? '0.9' : '-1.7') + ' + 0.62*sin(x*0.42 + t*0.75 + z*0.12) + 0.42*sin(z*0.62 - t*0.85 + x*0.18) + 0.20*sin((x + z)*0.95 + t*1.25) + 0.10*sin(x*1.9 - z*1.3 + t*1.7) - ' + (window.innerWidth < 700 ? '0.20' : '0.10') + '*z; return vec3(x, y, z); }' }
    }[o.silver];
    if (SV) { L.ks = SV.ks; L.nv = SV.nv; L.nx = SV.nx; L.rib = function (s) { return 'vec3 rib(float x, float k, float v, float t){ float a = k*1.7;\n' + SV.body; }; }

    /* ---------- the marks that data is made of: distance to the shape in a box of 5 x 5, lit when small ---------- */
    var MK = {
      dots: ['abs(length(p) - 1.6) - 0.1 < 0.0 ? 0.0 : (length(p) < 1.7 ? 0.0 : length(p) - 1.7)', 'length(p) < 2.6 ? 0.0 : length(p) - 2.6'],
      pixels: ['max(max(abs(p.x), abs(p.y)) - 3.1, 0.0)', 'max(max(abs(p.x), abs(p.y)) - 1.7, 0.0)'],
      stars: ['max(sqrt(abs(p.x)) + sqrt(abs(p.y)) - 1.95, 0.0) * 2.0', 'max(sqrt(abs(p.x)) + sqrt(abs(p.y)) - 1.40, 0.0) * 2.0'],
      code: ['max(abs(abs(p.y) - (p.x + 1.7) * 1.15), max(abs(p.y) - 3.4, 0.0) * 2.0) * 0.46', 'max(abs(abs(p.y) + (p.x - 1.7) * 1.15), max(abs(p.y) - 3.4, 0.0) * 2.0) * 0.46']
    }[o.data];

    /* ---------- the ending, drawn by the points ---------- */
    if (o.end === 'wheel' || o.end === 'globe' || o.end === 'logo') L.end = function (n) {
      var P = new Float32Array(n * 3), i, a, r, k, R = Math.random, w = [];
      if (o.end === 'logo') { var c = document.createElement('canvas'); c.width = 640; c.height = 300; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 290px Archivo, "Arial Black", Arial, sans-serif'; g.fillText('AM', 320, 165); var d = g.getImageData(0, 0, 640, 300).data, x, y, on = function (x, y) { return x >= 0 && y >= 0 && x < 640 && y < 300 && d[(y * 640 + x) * 4 + 3] > 128; }; for (y = 0; y < 300; y += 2) for (x = 0; x < 640; x += 2) if (on(x, y)) w.push([x, y, !(on(x - 4, y) && on(x + 4, y) && on(x, y - 4) && on(x, y + 4))]); var edge = w.filter(function (q) { return q[2]; }); }
      for (i = 0; i < n; i++) { var p;
        if (o.end === 'wheel') { k = R(); a = R() * TAU; if (k < 0.40) { r = [5.4, 5.0, 4.4, 1.3, 0.7][(R() * 5) | 0]; p = [Math.cos(a) * r, Math.sin(a) * r, (R() < 0.5 ? 0.16 : -0.16)]; } else if (k < 0.55) { a = Math.round(R() * 72) / 72 * TAU; r = 5.05 + R() * 0.32; p = [Math.cos(a) * r, Math.sin(a) * r, 0.1]; } else if (k < 0.92) { a = Math.round(R() * 36) / 36 * TAU; r = 1.4 + R() * 2.95; p = [Math.cos(a) * r, Math.sin(a) * r, 0]; } else { r = Math.sqrt(R()) * 5; p = [Math.cos(a) * r, Math.sin(a) * r, 0]; } }
        else if (o.end === 'globe') { k = R(); var th, ph; if (k < 0.32) { ph = (Math.round(R() * 10) - 5) / 11 * Math.PI; th = R() * TAU; } else if (k < 0.62) { th = Math.round(R() * 14) / 14 * TAU; ph = (R() - 0.5) * Math.PI; } else if (k < 0.86) { ph = Math.asin(R() * 2 - 1); th = R() * TAU; } r = 4.5; if (k < 0.86) p = [Math.cos(ph) * Math.cos(th) * r, Math.sin(ph) * r, Math.cos(ph) * Math.sin(th) * r]; else { a = R() * TAU; r = 5.6 + ((R() * 3) | 0) * 0.32; p = [Math.cos(a) * r, Math.sin(a) * r * 0.32, Math.sin(a) * r * 0.95]; } }
        else { var q = R() < 0.55 && edge.length ? edge[(R() * edge.length) | 0] : w[(R() * w.length) | 0] || [320, 150]; p = [(q[0] - 320) / 640 * 14.5, (150 - q[1]) / 640 * 14.5, (R() - 0.5) * (q[2] ? 0.9 : 0.25)]; if (R() < 0.12) { a = R() * TAU; p = [Math.cos(a) * 6.3, Math.sin(a) * 3.6, 0]; } }
        P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; }
      return P;
    };

    /* ---------- colours ---------- */
    var TONE = { rose: [0, -0.11, 0.27], copper: [0, -0.21, 0.01], platinum: [-0.13, 0.09, 0.62] }[o.tone];
    function toned(c) { var s = Math.max(0, c[0] - c[2]); return 'vec3(' + c.map(function (v, i) { return Math.max(0, v + (TONE ? TONE[i] * s : 0)).toFixed(3); }).join(', ') + ')'; }
    var TN = TONE ? 'vec3 tn(vec3 c){ float s = max(c.r - c.b, 0.0); return max(c + s * vec3(' + TONE.map(function (v) { return v.toFixed(3); }).join(', ') + '), 0.0); }\n' : '';
    var LED = { ice: 'vec3(em.b * 0.75, em.g * 1.02, em.r * 1.10)', green: 'vec3(em.b * 0.85, em.r * 1.02, em.g * 0.62)', mixed: '(r2 < 0.34 ? em : (r2 < 0.67 ? vec3(em.b * 0.75, em.g * 1.02, em.r * 1.10) : vec3(em.b * 0.85, em.r * 1.02, em.g * 0.62)))' }[o.leds];
    var main = function (s) { return s.replace(/void main\(\)\{/, function (m) { return TN + m; }); };

    L.patch = function (v, f) {
      if (f.indexOf('varying float vDig') >= 0 && v.indexOf('aP3') >= 0) {   // the points
        if (MK) f = f.replace(/float z = vDig > 0\.0 \? [\s\S]*?; d = mix\(/, function () { return 'float z = vDig > 0.0 ? (' + MK[0] + ') : (' + MK[1] + '); d = mix('; });
        if (TONE) v = put(put(v, 'vec3 cG = vec3(0.92,0.72,0.36);', 'vec3 cG = ' + toned([0.92, 0.72, 0.36]) + ';'), 'vec3 cM = vec3(1.0,0.79,0.43);', 'vec3 cM = ' + toned([1, 0.79, 0.43]) + ';');
        if (L.end) v = put(v, 'gl_PointSize = uSize *', 'if (seg > 1.5) vf *= 1.0 - (uMet2 > 0.5 ? 0.55 : 0.80) * t; gl_PointSize = uSize * (seg > 1.5 ? 1.0 - 0.22 * t : 1.0) *');   // thin and golden, never a white block
        if (L.end) v = put(v, 'vec3 p3 = aP3 * uPut.x', o.end === 'wheel' ? 'float ek = uPut.x - 0.55 * (1.0 - uPut.x); float wa = uTime * 0.10; vec3 p3 = vec3(aP3.x * cos(wa) - aP3.y * sin(wa), aP3.x * sin(wa) + aP3.y * cos(wa), aP3.z) * ek' : o.end === 'globe' ? 'float ek = uPut.x - 0.55 * (1.0 - uPut.x); float wa = uTime * 0.22; vec3 p3 = vec3(aP3.x * cos(wa) + aP3.z * sin(wa), aP3.y, aP3.z * cos(wa) - aP3.x * sin(wa)) * (ek * 0.80)' : 'float ek = uPut.x - 0.30 * (1.0 - uPut.x); vec3 p3 = (aP3 + vec3(0.0, 0.0, 0.25 * sin(aP3.x * 0.8 + uTime))) * ek');
        return [v, f];
      }
      if (MK && f.indexOf('float digit(vec2 p, float bit){') >= 0) f = f.replace(/float digit\(vec2 p, float bit\)\{[^\n]*?bit > 0\.5 \? b : a\); \}/, function () { return 'float digit(vec2 p, float bit){ p *= vec2(6.6, 9.4); float a = ' + MK[0] + ', b = ' + MK[1] + '; return smoothstep(0.80, 0.25, bit > 0.5 ? b : a); }'; });
      if (f.indexOf('uniform vec2 uEdge') > 0) { if (SV) f = put(f, 'smoothstep(0.045, 0.0, 1.0 - abs(vQ.z))', '0.0'); }
      else if (f.indexOf('uniform sampler2D uEng') > 0) {   // gold
        if (SH) {
          if (SH.n === 4) f = put(f, 'full = mix(full, vec3(1.0, 0.80, 0.36), 0.16)', 'full = mix(full, full * vec3(0.96, 0.68, 0.26) + vec3(0.03, 0.01, 0.0), 0.9)');   // on paper: keep the flat sides golden
          f = put(f, 'y / 0.46', 'y / ' + SH.ih.toFixed(4)); if (!BIS) f = put(f, 'vec2(1.6 / 512.0, 1.6 / 1024.0)', 'vec2(1.6 / 1024.0)');
          if (COIN || BIS) { f = put(f, 'vec2 e2 = vec2((1.0 - abs(q.x)) * hw, (1.0 - abs(q.y)) * hh);', 'vec2 e2 = vec2((1.0 - abs(q.x)) * hw, (1.0 - abs(q.y)) * hh); if (cap > 0.5) e2 = vec2(' + (COIN ? '(1.0 - length(q)) * hw' : '0.105 - length(max(abs(q) * vec2(hw, hh) - vec2(hw - 0.105, hh - 0.105), 0.0))') + ');');
            f = put(f, '(X * sign(q.x) * smoothstep(0.055, 0.0, e2.x) + Z * sign(q.y) * smoothstep(0.055, 0.0, e2.y)) * 0.75', '(X * q.x + Z * q.y) / max(length(q), 0.01) * smoothstep(0.055, 0.0, e2.x) * 0.75'); }
          f = put(f, 'Z * (q.y * 0.17 - gy * 1.1)', BIS ? 'Z * (0.10 + q.y * 0.20 - gy * 1.5)' : 'Z * (0.05 + q.y * 0.12 - gy * 1.1)');
        }
        if (TONE) f = main(f).replace(/gl_FragColor = vec4\(mix\(uBg, c, a\), 1\.0\)/, 'gl_FragColor = vec4(mix(uBg, tn(c), a), 1.0)');
      } else if (f.indexOf('uniform float uGrip') > 0) {   // hands
        if (MK) f = put(put(f, 'float z0 = abs(length(q2 / vec2(1.55, 2.45)) - 1.0) * 1.7;', 'vec2 p = q2 * 1.35; float z0 = ' + MK[0] + ';'), 'smoothstep(0.72, 0.26, mix(z0, z1, bit))', 'smoothstep(0.72, 0.26, mix(z0, ' + '(' + MK[1] + ')' + ', bit))');
        if (o.hands === 'skin') f = put(f, "if (k < 1.5) { lo = vec3(0.24, 0.12, 0.02); mi = vec3(0.97, 0.69, 0.24); hi = vec3(1.0, 0.95, 0.76); }", "if (k < 1.5) { vec3 tn = uSide > 0.5 ? vec3(0.80, 0.54, 0.40) : vec3(0.62, 0.39, 0.27); l = 0.30 + 0.62 * smoothstep(-0.55, 0.95, dot(N, normalize(vec3(-0.35, 0.70, 0.62)))) + (l - 0.3) * 0.07; fr *= 0.35; lo = tn * vec3(0.34, 0.24, 0.20); mi = tn * vec3(0.98, 0.94, 0.90); hi = min(tn * vec3(1.24, 1.22, 1.20) + 0.05, vec3(1.0)); }");
        if (TONE) f = main(f).replace('if (far > 0.0) c +=', 'if (k < 1.5) c = tn(c); if (far > 0.0) c +=').replace('vec3(1.0, 0.72, 0.28));', toned([1, 0.72, 0.28]) + ');').replace('code += vec3(1.0, 0.76, 0.32)', 'code += ' + toned([1, 0.76, 0.32]));
      } else if (f.indexOf('uniform sampler2D uTerm') > 0) {   // racks
        if (LED) { f = put(f, 'float r = h(vec3(cell, 1.0));', 'float r = h(vec3(cell, 1.0)), r2 = h(vec3(floor(vU * vec2(4.0, 21.0)), 5.0)); vec3 led = ' + LED + '; em = led;');
          var strip = { ice: 'vec3(0.40, 0.76, 1.0)', green: 'vec3(0.42, 1.0, 0.62)', mixed: '(0.5 + 0.5 * cos(vP.x * 0.55 + vP.z * 0.3 + vec3(0.0, 2.1, 4.2)))' }[o.leds]; f = put(f, 'e = mix(gold * 1.25, vec3(0.80, 0.52, 0.20), uLt);', 'e = mix(' + strip + ' * 1.2, ' + strip + ' * 0.72, uLt);');
          f = put(f, 'vec3(0.72, 0.42, 0.10), q)', '{ice}, q)'.replace('{ice}', { ice: 'vec3(0.06, 0.38, 0.72)', green: 'vec3(0.05, 0.50, 0.24)', mixed: 'e * 0.62' }[o.leds])); f = put(f, 'c += gold * 0.10 * pow(up, 5.0)', 'c += ' + strip + ' * 0.10 * pow(up, 5.0)'); f = put(f, 'c += gold * t * 1.5', 'c += ' + strip + ' * t * 1.5'); }
      } else if (TONE && f.indexOf('float star = (exp') > 0) { f = put(f, 'vec3 g = mix(vec3(1.0, 0.70, 0.24), vec3(1.0, 0.92, 0.68)', 'vec3 g = mix(' + toned([1, 0.70, 0.24]) + ', ' + toned([1, 0.92, 0.68])); f = put(f, 'vec3(0.80, 0.45, 0.04)', toned([0.80, 0.45, 0.04])); }
      return [v, f];
    };
    return L;
  };
})();
