/* Background effects, level Medium: an earlier design of this page. Loaded only when this level is on. */
(window.SITE_FX = window.SITE_FX || {}).medium = function (E) {
  'use strict';
  var canvas = E.canvas, root = E.root, reduce = E.reduce, state = E.state, isMobile = innerWidth < 860, off = [];
  function listen(f) { off.push(f); addEventListener('resize', f); }
  function initGL() {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    var VS_RA = -0.62;
    var RIB = ['vec3 rib(float x, float k, float v, float t){ float a = k*1.7;',
      '  float y = (k - 2.0)*1.35 + sin(x*0.30 + a + t*0.42)*0.95 + sin(x*0.13 - a*1.3 + t*0.22)*0.8;',
      '  float z = sin(x*0.21 + a*2.1 + t*0.30)*2.0 - k*0.25;',
      '  float ph = sin(x*0.24 + a*1.4 + t*0.33)*1.2 + 0.32*sin(x*0.62 - t*0.5 + a); float w = 0.86 + 0.34*sin(x*0.17 + a);',
      '  float f = sin(v*4.4 + x*0.9 + t*0.8 + a)*0.13; return vec3(x, y + cos(ph)*v*w - sin(ph)*f, z + sin(ph)*v*w + cos(ph)*f); }'].join('\n');
    var BREATHE = ['const float BASE = -2.6; const float HB = 0.36; const float GS = 1.42; const vec3 GO = vec3(0.0, 0.35, 0.0);',
      'float tall(vec2 c, float dr){ float w = min(1.0, length(c)/5.985); float d0 = (1.0 - w)*0.42 + fract(sin(dot(floor(c/1.05 + 0.5), vec2(12.9, 78.2)))*437.5)*0.13; float k = clamp((dr - d0)/0.45, 0.0, 1.0); return 1.0 - k*k*(3.0 - 2.0*k); }'].join('\n');
    var BARS = [];
    var VS = [
      'attribute vec3 aP0; attribute vec3 aP1; attribute vec3 aP2; attribute vec3 aP3; attribute float aR; attribute vec2 aS; attribute vec4 aK;',
      'uniform mat4 uModel; uniform mat4 uView; uniform mat4 uProj;',
      'uniform float uTime; uniform float uSolid; uniform mat4 uPose; uniform float uPz; uniform vec4 uRow; uniform vec2 uCut; uniform float uMix; uniform float uAlpha; uniform float uSize; uniform float uPixel; uniform vec2 uMouse;',
      'varying vec3 vColor; varying float vA; varying float vS; varying float vW; uniform vec3 uMet; uniform float uMet2; uniform float uDr; uniform float uCs;', RIB, BREATHE,
      'void main(){',
      '  float fx = mod(aP1.x + uTime*(0.9 + aR*1.1) + 25.0, 50.0) - 25.0;',
      '  vec3 p0 = aP0 + vec3(sin(uTime*0.55 + aR*40.0), cos(uTime*0.47 + aR*23.0), sin(uTime*0.41 + aR*11.0))*0.01;',
      '  float vis = 1.0;',
      '  float along = clamp((dot(aP0.xz - uRow.xy, uRow.zw) - 3.0) / 13.0, 0.0, 1.0);',   // the break-up sweeps along the row, left to right
      '  float hold = uSolid * (1.0 - smoothstep(along*0.68 - 0.06, along*0.68 + 0.26, (uMix - 0.03)/0.52));',
      '  vis = 1.0 - 0.9 * hold;',
      '  if (aS.x > 0.5) { float Lr = aS.x - 1.0; float u = fx - aS.y;',
      '    p0 = aP0 + vec3(' + Math.cos(VS_RA).toFixed(4) + ', 0.0, ' + (-Math.sin(VS_RA)).toFixed(4) + ') * (0.3*log(1.0 + exp(u/0.3))) + vec3(0.0, Lr*smoothstep(-Lr, 0.25, u), 0.0);',
      '    vis = smoothstep(-Lr - 0.25, -Lr + 0.2, u); }',
      '  p0 = (uPose * vec4(p0, 1.0)).xyz;',
      '  if (aS.x > 0.5) vis *= 1.0 - smoothstep(8.5 + 5.0*uPz, 10.5 + 5.0*uPz, p0.z);',
      '  vec3 p1 = rib(fx, aP1.y, aP1.z, uTime);',
      '  vec3 p2 = aP2; p2.y = BASE + (p2.y - BASE)*tall(floor(aP2.xz/1.05 + 0.5)*1.05, uDr); p2 = p2*GS + GO;',
      '  vec3 p3 = aP3 * (1.0 + sin(uTime*1.2 - length(aP3.xy)*1.4)*0.012);',
      '  vec3 cB = vec3(0.80,0.52,0.33); vec3 cS = vec3(0.70,0.77,0.82); vec3 cG = vec3(0.92,0.72,0.36); vec3 cM = vec3(1.0,0.79,0.43);',
      '  vec3 c0 = mix(cB, cM, aK.w);',   // status LEDs burn warm white-gold
      '  float m = clamp(uMix, 0.0, 3.0);',
      '  float seg = min(floor(m), 2.0); float f = m - seg;',
      '  float d = (seg < 0.5 ? mix(aR, aR*0.32 + along*0.68, uPz) : aR)*0.45; float t = smoothstep(d, d + 0.55, f);',
      '  vec3 pos; vec3 col;',
      '  float vf = 1.0;',
      '  float w;',   // how much this point matters in the current shape: frame edges > mesh and fill
      '  if (seg < 0.5) { pos = mix(p0, p1, t); col = mix(c0, cS, t); vf = mix(vis, 1.0, t); vS = t; w = mix(aK.x, 1.0, t); }',
      '  else if (seg < 1.5) { pos = mix(p1, p2, t); col = mix(cS, cG, t); vS = 1.0 - t; w = mix(1.0, aK.y, t); }',
      '  else { p3 = vec3(p3.x*1.7, p3.z*2.2 + p3.y*0.10 - 1.2, p3.y*0.9 - 1.0); pos = mix(p2, p3, t); pos.z += sin(t*3.1416)*(1.0 + aR*2.0); col = mix(cG, cM, t); vS = 0.0; w = mix(aK.y, aK.z, t); }',
      '  vW = w;',
      '  vec4 world = uModel * vec4(pos, 1.0);',
      '  vec2 dm = world.xy - uMouse; float dist = length(dm);',
      '  world.xy += normalize(dm + 0.0001) * smoothstep(2.8, 0.0, dist) * 0.9 * (aS.x > 0.5 ? 1.0 : 1.0 - hold);',
      '  vec4 mv = uView * world;',
      '  gl_Position = uProj * mv;',
      '  gl_PointSize = uSize * (0.62 + aR*0.62) * mix(1.0, w, 0.55) * uPixel * min(14.0 / -mv.z, 1.75);',
      '  if (seg < 0.5) vf *= mix(1.0, smoothstep(uCut.x, uCut.y, gl_Position.x / gl_Position.w), uPz * (1.0 - t));',
      '  vColor = col * (0.86 + fract(aR*7.31)*0.28);',
      '  float tw = 0.55 + 1.5*pow(0.5 + 0.5*sin(uTime*(1.5 + aR*4.0) + aR*97.0), 7.0); float sil = seg < 0.5 ? t : (seg < 1.5 ? 1.0 - t : 0.0), gol = seg < 0.5 ? 0.0 : (seg < 1.5 ? t : 1.0 - t);',
      '  vf *= mix(1.0, tw*mix(0.75, 0.16, uMet2), sil*uMet.x) * mix(1.0, tw*0.07, gol*uMet.y);',
      '  if (seg > 1.5) vf *= mix(1.0, tw*0.10, t*uMet.z);',
      '  vf *= mix(1.0, mix(0.10, 1.0, smoothstep(uCut.x, uCut.y, gl_Position.x / gl_Position.w)), step(-1.5, uCut.x)*max(sil, gol));',
      '  vA = uAlpha * (0.72 + fract(aR*3.17)*0.42) * vf;',
      '}'
    ].join('\n');
    var FS = [
      'precision mediump float; varying vec3 vColor; varying float vA; varying float vS; varying float vW; uniform float uLight; uniform float uInk; uniform float uHalo; uniform float uGlow;',
      'void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;',
      '  float a = pow(smoothstep(0.5, 0.0, d), 1.7);',
      // night: points add light to black. paper: the same points take light away (reverse-subtract blend),
      // so dense areas darken towards the metal colour instead of glowing.
      '  if (uLight > 0.5) {',
      // paper: a soft halo in the vivid metal colour (taking away only its complement keeps the hue),
      // plus a crisp core in a deep shade of the same metal for clean geometry
      '    float core = smoothstep(0.25, 0.13, d);',
      '    float halo = pow(smoothstep(0.5, 0.0, d), 1.5);',
      '    float l = dot(vColor, vec3(0.299, 0.587, 0.114));',
      '    vec3 vivid = clamp(mix(vec3(l), vColor, 2.3), 0.0, 1.0);',
      // silver has almost no hue to amplify: on paper it becomes a clear steel blue
      '    vivid = mix(vivid, vec3(0.34, 0.58, 0.86) * (0.8 + l * 0.35), vS);',
      '    vec3 sub = (vec3(1.0) - vivid) * halo * uHalo + (vec3(1.0) - vivid * 0.34) * core * uInk;',
      '    gl_FragColor = vec4(sub * vA * vW, 1.0); }',
      '  else { float core = smoothstep(0.2, 0.08, d);',
      '    gl_FragColor = vec4(vColor * ((0.75 + a*1.25) * a + core*0.45) * vA * vW * uGlow, 1.0); } }'
    ].join('\n');
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    var N = isMobile ? 8500 : 17500;
    var P0 = new Float32Array(N * 3), P1 = new Float32Array(N * 3), P2 = new Float32Array(N * 3), P3 = new Float32Array(N * 3), R = new Float32Array(N);
    var K = new Float32Array(N * 4);  // per point: weight as cabinet, as gold bar, as medallion; 1 = status LED
    // cabinet row layout: local x runs along the row, local z is out of the cabinet fronts
    var S = new Float32Array(N * 2), RK = 8, LK = 3, RW = 2.1, RD = 2.6, RH = 6.6, RG = 0.06, RY0 = -3.7;
    var RA = VS_RA, RDX = Math.cos(RA), RDZ = -Math.sin(RA), ROX = isMobile ? -5.0 : -3.6, ROZ = isMobile ? -1.0 : 0.4;
    function rackPt(lx, ly, lz, o, to) { to = to || P0; to[o] = ROX + lx * RDX - lz * RDZ; to[o + 1] = ly; to[o + 2] = ROZ + lx * RDZ + lz * RDX; }
    function rnd() { return Math.random(); }
    function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

    // A shape is a set of real 3D edges (and single dots). sample(M) spreads M points evenly along the
    // edges in proportion to length x density, so every edge is drawn and nothing is left half-built.
    function Shape() { this.segs = []; this.dots = []; }
    Shape.prototype.seg = function (a, b, dens, w, led) { this.segs.push([a, b, dens, w, led || 0]); };
    Shape.prototype.rect = function (c, u, v, dens, w) {   // corner c, edge vectors u, v
      var a = c, b = [c[0] + u[0], c[1] + u[1], c[2] + u[2]], d = [c[0] + v[0], c[1] + v[1], c[2] + v[2]];
      var e = [b[0] + v[0], b[1] + v[1], b[2] + v[2]];
      this.seg(a, b, dens, w); this.seg(d, e, dens, w); this.seg(a, d, dens, w); this.seg(b, e, dens, w);
    };
    Shape.prototype.dot = function (p, w, led) { this.dots.push([p[0], p[1], p[2], w, led || 0]); };
    Shape.prototype.sample = function (M, jit) {
      var out = this.dots.slice(0, M), rest = M - out.length, segs = this.segs, lens = [], tot = 0, i, j;
      for (i = 0; i < segs.length; i++) { var s = segs[i], L = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]) * s[2]; lens.push(L); tot += L; }
      var alloc = [], given = 0, fr = [];
      for (i = 0; i < segs.length; i++) { var ex = lens[i] / tot * rest, n0 = Math.floor(ex); alloc.push(n0); given += n0; fr.push([ex - n0, i]); }
      fr.sort(function (x, y) { return y[0] - x[0]; });
      for (j = 0; given < rest; j++) { alloc[fr[j % fr.length][1]]++; given++; }
      for (i = 0; i < segs.length; i++) {
        var sg = segs[i], a = sg[0], b = sg[1], n = alloc[i], ph = rnd();
        for (j = 0; j < n; j++) {
          var tt = (j + ph) / n;
          out.push([a[0] + (b[0] - a[0]) * tt + gauss() * jit, a[1] + (b[1] - a[1]) * tt + gauss() * jit, a[2] + (b[2] - a[2]) * tt + gauss() * jit, sg[3], sg[4]]);
        }
      }
      for (i = out.length - 1; i > 0; i--) { j = (rnd() * (i + 1)) | 0; var tmp = out[i]; out[i] = out[j]; out[j] = tmp; }
      return out;
    };

    // ---- 1. a row of 42U server racks: outer edges, one line per mounted unit, floor tiles, the cable tray
    //         and the open console. The solid racks below are drawn from the same measurements.
    var cab = new Shape(), XE = RK * (RW + RG) - RG, cy0 = RY0, cy1 = RY0 + RH, zf = RD / 2, zb = -RD / 2, TY = cy1 + 0.34;
    for (var k = 0; k < RK; k++) {
      var x0 = k * (RW + RG), x1 = x0 + RW;
      cab.rect([x0, cy0, zf + 0.012], [RW, 0, 0], [0, RH, 0], 2.0, 1.15);
      cab.rect([x0, cy0, zb], [RW, 0, 0], [0, RH, 0], 0.6, 0.8);
      [[x0, cy1], [x1, cy1], [x0, cy0], [x1, cy0]].forEach(function (q) { cab.seg([q[0], q[1], zb], [q[0], q[1], zf], 1.0, 0.9); });
      cab.seg([x0 + 0.16, cy1 - 0.1, zf + 0.02], [x1 - 0.16, cy1 - 0.1, zf + 0.02], 3.2, 1.25, 1);
      for (var r = 1; r < 21; r++) { var ly = cy0 + 0.16 + r * (RH - 0.36) / 21; cab.seg([x0 + 0.12, ly, zf - 0.14], [x1 - 0.12, ly, zf - 0.14], 0.34, 0.4); }
    }
    [0.52, -0.52].forEach(function (z) { cab.seg([-0.3, TY + 0.14, z], [XE + 0.3, TY + 0.14, z], 1.0, 0.8); });
    for (var fz = zf + 0.9; fz < zf + 5; fz += 1.1) cab.seg([-1.5, cy0, fz], [XE + 1, cy0, fz], 0.42, 0.42);      // raised-floor tiles
    for (var fx2 = -1.1; fx2 <= XE + 1; fx2 += 1.1) cab.seg([fx2, cy0, zf + 0.1], [fx2, cy0, zf + 5], 0.42, 0.42);
    var LAP = { x: LK * (RW + RG) + RW / 2, y: -0.75, z0: zf + 0.35, z1: zf + 1.75, w: 2.25, h: 1.42, tilt: 0.24 };
    (function () { var a = LAP.x - LAP.w / 2, h2 = LAP.h, y = LAP.y + 0.05, c = Math.cos(LAP.tilt), s = Math.sin(LAP.tilt);
      cab.rect([a, y, LAP.z0 + 0.012], [LAP.w, 0, 0], [0, h2 * c, -h2 * s], 2.6, 0.9); cab.rect([a, y, LAP.z0], [LAP.w, 0, 0], [0, 0, LAP.z1 - LAP.z0], 1.8, 0.8); })();

    // ---- 3. gold bars: wireframe columns with level rings, standing on a floor grid
    var barsS = new Shape(), G = 9, sp = 1.05, bw = 0.72, hb = bw / 2, base = -2.6;
    for (var i = 0; i < G; i++) for (var j = 0; j < G; j++) {
      var h = 0.7 + 5.0 * (0.5 + 0.5 * Math.sin(i * 0.72 + 1.3) * Math.cos(j * 0.58 - 0.4)) * (1 - 0.3 * Math.hypot(i - 4, j - 4) / 5.7);
      var bx = (i - (G - 1) / 2) * sp, bz = (j - (G - 1) / 2) * sp;
      BARS.push([bx, bz, h, Math.min(1, Math.hypot(i - 4, j - 4) / 5.7)]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { barsS.seg([bx + q[0] * hb, base, bz + q[1] * hb], [bx + q[0] * hb, base + h, bz + q[1] * hb], 1.15, 1.15); });
      barsS.rect([bx - hb, base + h, bz - hb], [bw, 0, 0], [0, 0, bw], 1.5, 1.35);
      barsS.rect([bx - hb, base, bz - hb], [bw, 0, 0], [0, 0, bw], 0.6, 0.75);
      for (var yy = base + 0.55; yy < base + h - 0.25; yy += 0.55) barsS.rect([bx - hb, yy, bz - hb], [bw, 0, 0], [0, 0, bw], 0.42, 0.6);
    }
    for (var g = 0; g <= G; g++) {
      var gp = (g - G / 2) * sp, ge = (G / 2) * sp + 0.2;
      barsS.seg([gp, base, -ge], [gp, base, ge], 0.3, 0.5); barsS.seg([-ge, base, gp], [ge, base, gp], 0.3, 0.5);
    }

    // ---- 4. the medallion: a minted coin with rim depth, ticks, spokes and a hub
    var med = new Shape();
    function pol(r, a, z) { return [Math.cos(a) * r, Math.sin(a) * r, z]; }
    function ring(r, z, dens, w) { var n = 120; for (var q = 0; q < n; q++) med.seg(pol(r, q / n * 6.2832, z), pol(r, (q + 1) / n * 6.2832, z), dens, w); }
    ring(5.5, 0, 1.5, 1.05); ring(5.5, -0.34, 0.55, 0.62); ring(5.12, 0, 1.1, 0.85); ring(4.45, 0, 1.2, 0.9);
    ring(1.3, 0, 1.5, 1.0); ring(0.72, 0, 1.2, 0.95);
    for (var tk = 0; tk < 72; tk++) { var ta = tk / 72 * 6.2832; med.seg(pol(5.17, ta, 0), pol(5.45, ta, 0), tk % 6 ? 1.3 : 2.4, 0.85); }
    for (var spk = 0; spk < 36; spk++) { var sa = spk / 36 * 6.2832; med.seg(pol(1.42, sa, 0), pol(4.36, sa, 0), 0.9, 0.8); }
    var nField = Math.round(N * 0.16);
    for (var fi = 0; fi < nField; fi++) { var fr2 = Math.sqrt(1.5 * 1.5 + rnd() * (4.3 * 4.3 - 1.5 * 1.5)); med.dot(pol(fr2, rnd() * 6.2832, gauss() * 0.04), 0.4, 0); }

    var nS = Math.round(N * 0.22), nD = Math.round(N * 0.025);
    var cabPts = cab.sample(N - nS - nD, 0.006), barPts = barsS.sample(N, 0.006), medPts = med.sample(N, 0.005);
    var C = [];
    for (var c2 = 0; c2 < 18; c2++) C.push([(rnd() * 2 - 1) * 8, (rnd() * 2 - 1) * 4.6, (rnd() * 2 - 1) * 4]);
    for (var n = 0; n < N; n++) {
      var o = n * 3, o4 = n * 4; R[n] = rnd();
      var lane0 = n % 14;
      if (n < nS) { // data leaving the rack tops: rises, turns, runs down the row and becomes the Silver lanes
        var ks = lane0 % RK, lxs = ks * (RW + RG) + RW / 2, lzs = (lane0 < RK ? -0.3 : 0.3) + gauss() * 0.02;
        rackPt(lxs, cy1, lzs, o);
        S[n * 2] = 1 + 0.45 + (RK - 1 - ks) * 0.2 + (lane0 < RK ? 0 : 0.1) + gauss() * 0.012; S[n * 2 + 1] = lxs;
        K[o4] = 1.0;
      } else if (n < nS + nD) { // a little loose dust
        var cc = C[(rnd() * C.length) | 0]; P0[o] = cc[0] * 1.4 + gauss() * 1.2; P0[o + 1] = cc[1] * 1.3 + gauss() * 1.0; P0[o + 2] = cc[2] + gauss() * 1.2;
        K[o4] = 0.5;
      } else {
        var cp = cabPts[n - nS - nD]; rackPt(cp[0], cp[1], cp[2], o); K[o4] = cp[3]; K[o4 + 3] = cp[4];
      }
      var L = 14, lane = n % L;
      P1[o] = rnd() * 50 - 25; P1[o + 1] = lane % 5; P1[o + 2] = (rnd() < 0.45 ? (rnd() < 0.5 ? -1 : 1) : rnd() * 2 - 1) * 1.02 + gauss() * 0.015;
      var bp = barPts[n]; P2[o] = bp[0]; P2[o + 1] = bp[1]; P2[o + 2] = bp[2]; K[o4 + 1] = bp[3];
      var mp = medPts[n]; P3[o] = mp[0]; P3[o + 1] = mp[1]; P3[o + 2] = mp[2]; K[o4 + 2] = mp[3];
    }
    var ATTR = [];
    function attr(name, data, size) {
      var loc = gl.getAttribLocation(prog, name); if (loc < 0) return;
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      ATTR.push([loc, buf, size]);
    }
    function bindPoints() { ATTR.forEach(function (a) { gl.bindBuffer(gl.ARRAY_BUFFER, a[1]); gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[2], gl.FLOAT, false, 0, 0); }); }
    attr('aP0', P0, 3); attr('aP1', P1, 3); attr('aP2', P2, 3); attr('aP3', P3, 3); attr('aR', R, 1); attr('aS', S, 2); attr('aK', K, 4);
    var U = {};
    ['uModel', 'uView', 'uProj', 'uTime', 'uMix', 'uAlpha', 'uSize', 'uPixel', 'uMouse', 'uLight', 'uSolid', 'uPose', 'uPz', 'uRow', 'uCut', 'uMet', 'uMet2', 'uDr', 'uCs', 'uInk', 'uHalo', 'uGlow'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

    // column-major mat4 helpers
    function mul(a, b) { var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
    function persp(fov, asp, near, far) { var f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); }
    function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
    function rotX(t) { var c = Math.cos(t), s = Math.sin(t); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
    function rotY(t) { var c = Math.cos(t), s = Math.sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
    function scl(k) { return new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]); }

    var FOV = 42 * Math.PI / 180, CAMZ = 19, scale = 1, aspect = 1;
    gl.uniformMatrix4fv(U.uView, false, trans(0, 0, -CAMZ));
    gl.uniform1f(U.uPixel, dpr);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    // ---- the cabinets as solid objects: racks, rail-mounted servers, a pull-out console with a live terminal.
    //      Drawn under the points; dissolves into them as the page scrolls.
    function Mesh() {
      var MVS = [
        'attribute vec3 mP; attribute vec3 mN; attribute vec2 mU; attribute float mM;',
        'uniform mat4 uModel; uniform mat4 uView; uniform mat4 uProj; uniform mat4 uPose; uniform float uMir; uniform float uFloor;',
        'varying float vZ; varying vec3 vP; varying vec3 vN; varying vec2 vU; varying float vM; varying vec2 vC;',
        'void main(){ vP = mP; vN = mN; vU = mU; vM = mM; vec3 p = mP;',
        '  if (uMir > 0.5) p.y = 2.0*uFloor - p.y;',
        '  vec4 q = uPose * vec4(p, 1.0); vZ = q.z; gl_Position = uProj * uView * uModel * q; vC = gl_Position.xy / gl_Position.w; }'
      ].join('\n');
      var MFS = [
        'precision highp float; varying float vZ; uniform vec4 uRow; uniform float uPz; varying vec3 vP; varying vec3 vN; varying vec2 vU; varying float vM; varying vec2 vC;',
        'uniform sampler2D uTex; uniform sampler2D uEmi; uniform sampler2D uTerm; uniform sampler2D uKey;',
        'uniform float uT; uniform float uVis; uniform float uDis; uniform float uLt; uniform float uMir; uniform float uFloor; uniform float uTop; uniform vec3 uBg; uniform vec3 uScr; uniform vec2 uFade;',
        'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }',
        'void main(){',
        '  float n = h(floor(vP * 9.0)) * 0.75 + h(floor(vP * 31.0)) * 0.25; float along = clamp((dot(vP.xz - uRow.xy, uRow.zw) - 3.0) / 13.0, 0.0, 1.0); n = mix(n, n * 0.32 + along * 0.68, uPz); if (n < uDis) discard;',
        '  vec3 N = normalize(vN); float dif = max(dot(N, normalize(vec3(-0.45, 0.55, 0.72))), 0.0);',
        '  vec3 gold = vec3(0.96, 0.74, 0.40); vec3 c; vec3 e = vec3(0.0);',
        '  float up = clamp((vP.y - uFloor) / (uTop - uFloor), 0.0, 1.0);',
        '  if (vM < 0.5) { c = mix(vec3(0.105, 0.125, 0.145), vec3(0.80, 0.79, 0.76), uLt) * (mix(0.40, 0.74, uLt) + mix(0.75, 0.34, uLt) * dif); c += gold * 0.10 * pow(up, 5.0) * (1.0 - uLt); }',
        '  else if (vM < 1.5) { vec3 t = texture2D(uTex, vU).rgb; c = t * (0.55 + 0.62 * dif); c *= 0.80 + 0.45 * pow(up, 2.0);',
        '    c += gold * t * 1.5 * pow(up, 7.0) * (1.0 - uLt);',
        '    vec3 em = texture2D(uEmi, vU).rgb; vec2 cell = floor(vU * vec2(96.0, 126.0)); float r = h(vec3(cell, 1.0));',
        '    float bl = r < 0.45 ? 1.0 : 0.30 + 0.70 * step(0.38, fract(uT * (0.35 + r * 1.5) + r * 17.0));',
        '    e = em * bl * 1.35; }',
        '  else if (vM < 2.5) { c = vec3(0.0); e = mix(gold * 1.25, vec3(0.80, 0.52, 0.20), uLt); }',
        '  else if (vM < 3.5) { c = mix(vec3(0.30, 0.325, 0.35), vec3(0.62, 0.63, 0.64), uLt) * (0.45 + 0.75 * dif); }',
        '  else if (vM < 4.5) { c = vec3(0.0); e = texture2D(uTerm, vU).rgb * 1.12; }',
        '  else if (vM < 5.5) { c = texture2D(uKey, vU).rgb * (0.65 + 0.55 * dif); }',
        '  else { c = mix(vec3(0.20, 0.215, 0.23), vec3(0.55, 0.55, 0.54), uLt) * (0.4 + 0.8 * dif); }',
        // the screen lights what is around it
        '  float ds = length(vP - uScr); if (vM < 3.9 || vM > 4.5) c += vec3(0.42, 0.52, 0.60) * exp(-ds * 1.15) * 0.42 * (1.0 - uLt);',
        '  float fog = smoothstep(8.5, -2.5, vZ);',
        '  vec3 col = mix(c, uBg, fog * 0.62) + mix(e, e - uBg * 0.0, 1.0) * (1.0 - fog * 0.55) * (uLt > 0.5 ? 1.0 : 1.0);',
        '  if (uLt > 0.5 && vM > 0.5 && vM < 1.5) { float q = clamp(max(e.r, max(e.g, e.b)), 0.0, 1.0); col = mix(mix(c, uBg, fog * 0.62), vec3(0.72, 0.42, 0.10), q); }',
        '  col += gold * smoothstep(mix(0.10, 0.05, uPz), 0.0, n - uDis) * step(0.001, uDis) * (uLt > 0.5 ? 0.0 : 0.9);',
        '  float a = uVis * smoothstep(uFade.x, uFade.y, vC.x);',
        '  if (uFade.x < -2.0) a *= (1.0 - 0.85 * smoothstep(0.78, 0.93, vC.y)) * mix(1.0, mix(0.10, 1.0, smoothstep(0.04, 0.36, vC.y)), uPz);',
        '  if (uMir > 0.5) a *= 0.55 * exp(-(vP.y - uFloor) * 0.50);',
        '  gl_FragColor = vec4(mix(uBg, col, a), 1.0); }'
      ].join('\n');
      var mp = gl.createProgram(); gl.attachShader(mp, sh(gl.VERTEX_SHADER, MVS)); gl.attachShader(mp, sh(gl.FRAGMENT_SHADER, MFS)); gl.linkProgram(mp);
      if (!gl.getProgramParameter(mp, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(mp));
      var MU = {}; ['uModel', 'uView', 'uProj', 'uMir', 'uFloor', 'uTop', 'uTex', 'uEmi', 'uTerm', 'uKey', 'uT', 'uVis', 'uDis', 'uLt', 'uBg', 'uScr', 'uFade', 'uPose', 'uRow', 'uPz'].forEach(function (k) { MU[k] = gl.getUniformLocation(mp, k); });

      // geometry, in the row's own coordinates
      var V = [];
      function vert(p, n, u, m) { var w = [0, 0, 0]; rackPt(p[0], p[1], p[2], 0, w); V.push(w[0], w[1], w[2], n[0] * RDX - n[2] * RDZ, n[1], n[0] * RDZ + n[2] * RDX, u[0], u[1], m); }
      function quad(a, b, c, d, n, m, uv) { uv = uv || [0, 0, 1, 1];
        var A = [uv[0], uv[1]], B = [uv[2], uv[1]], C = [uv[2], uv[3]], D = [uv[0], uv[3]];
        vert(a, n, A, m); vert(b, n, B, m); vert(c, n, C, m); vert(a, n, A, m); vert(c, n, C, m); vert(d, n, D, m); }
      function box(x0, y0, z0, x1, y1, z1, m) {
        quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], m); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], m);
        quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], m); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], m);
        quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], m); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], m); }
      for (var k = 0; k < RK; k++) {
        var x0 = k * (RW + RG), x1 = x0 + RW, v = k % 4, zi = zf - 0.16;
        box(x0, cy0, zb, x1, cy1, zi - 0.01, 0);
        box(x0, cy0, zi - 0.01, x0 + 0.085, cy1, zf, 0); box(x1 - 0.085, cy0, zi - 0.01, x1, cy1, zf, 0);
        box(x0 + 0.085, cy1 - 0.2, zi - 0.01, x1 - 0.085, cy1, zf, 0); box(x0 + 0.085, cy0, zi - 0.01, x1 - 0.085, cy0 + 0.16, zf, 0);
        quad([x0 + 0.085, cy0 + 0.16, zi], [x1 - 0.085, cy0 + 0.16, zi], [x1 - 0.085, cy1 - 0.2, zi], [x0 + 0.085, cy1 - 0.2, zi], [0, 0, 1], 1, [v / 4, 0, (v + 1) / 4, 1]);
        quad([x0 + 0.16, cy1 - 0.115, zf + 0.004], [x1 - 0.16, cy1 - 0.115, zf + 0.004], [x1 - 0.16, cy1 - 0.085, zf + 0.004], [x0 + 0.16, cy1 - 0.085, zf + 0.004], [0, 0, 1], 2);
      }
      // overhead ladder tray
      box(-0.3, TY, 0.52, XE + 0.3, TY + 0.13, 0.58, 6); box(-0.3, TY, -0.58, XE + 0.3, TY + 0.13, -0.52, 6);
      for (var tx = -0.3; tx <= XE + 0.3; tx += 0.7) box(tx, TY + 0.02, -0.52, tx + 0.07, TY + 0.07, 0.52, 6);
      // pull-out console: shelf, slides, open laptop
      var L = LAP, lx0 = L.x - L.w / 2, lx1 = L.x + L.w / 2;
      box(L.x - RW / 2 + 0.1, L.y - 0.09, zf - 0.2, L.x + RW / 2 - 0.1, L.y - 0.03, L.z1 + 0.10, 6);
      box(L.x - RW / 2 + 0.1, L.y - 0.03, L.z1 + 0.05, L.x + RW / 2 - 0.1, L.y + 0.0, L.z1 + 0.10, 3);
      box(lx0, L.y - 0.03, L.z0, lx1, L.y + 0.045, L.z1, 3);
      quad([lx0 + 0.03, L.y + 0.05, L.z1 - 0.03], [lx1 - 0.03, L.y + 0.05, L.z1 - 0.03], [lx1 - 0.03, L.y + 0.05, L.z0 + 0.04], [lx0 + 0.03, L.y + 0.05, L.z0 + 0.04], [0, 1, 0], 5);
      var s = Math.sin(L.tilt), c = Math.cos(L.tilt);
      function sp(x, h, off) { return [x, L.y + 0.05 + h * c + off * s, L.z0 - h * s + off * c]; }
      var nn = [0, s, c], H = L.h, b = 0.055;
      quad(sp(lx0, 0, 0), sp(lx1, 0, 0), sp(lx1, H, 0), sp(lx0, H, 0), nn, 3);
      quad(sp(lx1, 0, -0.05), sp(lx0, 0, -0.05), sp(lx0, H, -0.05), sp(lx1, H, -0.05), [0, -s, -c], 3);
      quad(sp(lx0, 0, -0.05), sp(lx0, 0, 0), sp(lx0, H, 0), sp(lx0, H, -0.05), [-1, 0, 0], 3); quad(sp(lx1, 0, 0), sp(lx1, 0, -0.05), sp(lx1, H, -0.05), sp(lx1, H, 0), [1, 0, 0], 3);
      quad(sp(lx0, H, 0), sp(lx1, H, 0), sp(lx1, H, -0.05), sp(lx0, H, -0.05), [0, 1, 0], 3);
      quad(sp(lx0 + b, b * 1.2, 0.006), sp(lx1 - b, b * 1.2, 0.006), sp(lx1 - b, H - b, 0.006), sp(lx0 + b, H - b, 0.006), nn, 4);
      var data = new Float32Array(V), count = V.length / 9, buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var loc = ['mP', 'mN', 'mU', 'mM'].map(function (q) { return gl.getAttribLocation(mp, q); });
      var scr = [0, 0, 0]; (function () { var q = sp(L.x, H * 0.45, 0.35); rackPt(q[0], q[1], q[2], 0, scr); })();

      // painted detail: four different racks, 42 units each
      function cv(w, h) { var q = document.createElement('canvas'); q.width = w; q.height = h; return q; }
      var big = isMobile ? 1024 : 2048, A = cv(big, big), B = cv(big, big), T = cv(768, 480), KB = cv(512, 256);
      function paint(light) {
        var g = A.getContext('2d'), eg = B.getContext('2d'), W = 512, HH = 2048, seed = 7;
        function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
        g.setTransform(big / 2048, 0, 0, big / 2048, 0, 0); eg.setTransform(big / 2048, 0, 0, big / 2048, 0, 0);
        var P = light ? { bay: '#8f8c85', face: ['#d9d6cf', '#cfccc5', '#e2dfd8'], hi: '#f4f2ec', lo: '#8b8780', dk: '#6d6a64', mid: '#b5b1a9', rail: '#c2beb6', ink: '#5b5852' }
                      : { bay: '#05080a', face: ['#1a2026', '#151a1f', '#20272e'], hi: '#3b454e', lo: '#070a0c', dk: '#080b0d', mid: '#2a323a', rail: '#2a3138', ink: '#7d8a94' };
        g.fillStyle = P.bay; g.fillRect(0, 0, 2048, 2048); eg.fillStyle = '#000'; eg.fillRect(0, 0, 2048, 2048);
        var LC = ['#ffc66b', '#ffc66b', '#ffd9a0', '#dfeaf2', '#f0a35a'];
        function led(x, y, s, c) { var gr = eg.createRadialGradient(x, y, 0, x, y, s * 5.5); gr.addColorStop(0, c); gr.addColorStop(0.24, c); gr.addColorStop(0.3, 'rgba(255,184,96,.42)'); gr.addColorStop(0.6, 'rgba(255,170,80,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); eg.fillStyle = gr; eg.fillRect(x - s * 6, y - s * 6, s * 12, s * 12); }
        for (var k = 0; k < 4; k++) {
          var X = k * W, U = (HH - 24) / 42, u = 0, lay = [
            [1, 1, 'S', 'S', 'B', 2, 2, 2, 1, 1, 1, 1, 'C', 4, 4, 1, 1, 2, 2, 1, 1, 'B', 2, 2, 1, 1, 1, 1],
            ['S', 'S', 'B', 1, 1, 1, 1, 1, 1, 2, 2, 'C', 2, 2, 1, 1, 1, 1, 4, 4, 'B', 1, 1, 1, 1, 2],
            [1, 'S', 'B', 4, 4, 4, 'C', 2, 2, 1, 1, 1, 1, 'B', 4, 2, 2, 1, 1, 1, 1, 1],
            ['S', 'S', 'S', 'B', 2, 1, 1, 2, 2, 1, 1, 'C', 1, 1, 1, 1, 4, 2, 2, 2, 'B', 1, 1, 4]][k], idx = 0;
          g.fillStyle = P.rail; g.fillRect(X, 0, 26, HH); g.fillRect(X + W - 26, 0, 26, HH);
          g.fillStyle = P.dk; for (var q = 0; q < 126; q++) { g.fillRect(X + 9, 16 + q * U / 3, 8, 7); g.fillRect(X + W - 17, 16 + q * U / 3, 8, 7); }
          while (u < 42) {
            var it = lay[idx++ % lay.length], hU = typeof it === 'number' ? it : 1; if (u + hU > 42) { it = 'B'; hU = 1; }
            var y = 12 + u * U + 2, hh = hU * U - 4, x = X + 28, w = W - 56, f = P.face[(r() * 3) | 0];
            var gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, P.hi); gr.addColorStop(0.07, f); gr.addColorStop(0.9, f); gr.addColorStop(1, P.lo);
            g.fillStyle = gr; g.fillRect(x, y, w, hh);
            g.fillStyle = P.mid; g.fillRect(x + 4, y + 5, 18, hh - 10); g.fillRect(x + w - 22, y + 5, 18, hh - 10);            // ears
            g.fillStyle = P.dk; g.beginPath(); g.arc(x + 13, y + hh / 2, 4, 0, 7); g.arc(x + w - 13, y + hh / 2, 4, 0, 7); g.fill();
            var ix = x + 30, iw = w - 60, a, bb;
            if (it === 'S') {                                                                                                   // switch: two rows of ports
              for (a = 0; a < 24; a++) for (bb = 0; bb < 2; bb++) { g.fillStyle = P.dk; g.fillRect(ix + a * (iw - 50) / 24 + (a / 6 | 0) * 3, y + 8 + bb * 16, 11, 12);
                if (r() < 0.72) led(ix + a * (iw - 50) / 24 + (a / 6 | 0) * 3 + 5, y + 6 + bb * 29, 1.9, LC[(r() * 5) | 0]); }
              g.fillStyle = P.mid; g.fillRect(ix + iw - 34, y + 8, 30, hh - 16);
            } else if (it === 'C') {                                                                                            // cable manager
              g.fillStyle = P.dk; g.fillRect(ix, y + 10, iw, hh - 20); g.fillStyle = P.mid; for (a = 0; a < 15; a++) g.fillRect(ix + 8 + a * iw / 15, y + 6, 9, hh - 12);
            } else if (it === 'B') { g.fillStyle = P.lo; g.fillRect(ix, y + hh / 2 - 1, iw, 2); }                               // blank
            else if (it === 1) {                                                                                               // 1U: perforated bezel
              g.fillStyle = P.dk; for (a = 0; a < 44; a++) for (bb = 0; bb < 3; bb++) g.fillRect(ix + 74 + a * 7 + (bb % 2) * 3.5, y + 11 + bb * 8, 4.2, 5);
              g.fillStyle = P.mid; g.fillRect(ix + 4, y + 9, 56, hh - 18); led(ix + 16, y + hh / 2, 3.1, LC[(r() * 4) | 0]); if (r() < 0.8) led(ix + 32, y + hh / 2, 2.4, LC[(r() * 5) | 0]); if (r() < 0.55) led(ix + 46, y + hh / 2, 2.4, '#dfeaf2');
            } else if (it === 2) {                                                                                             // 2U: twelve drive sleds
              for (a = 0; a < 4; a++) for (bb = 0; bb < 3; bb++) { var dx = ix + 34 + a * (iw - 40) / 4, dy = y + 6 + bb * (hh - 10) / 3, dw = (iw - 40) / 4 - 5, dh = (hh - 10) / 3 - 4;
                g.fillStyle = P.mid; g.fillRect(dx, dy, dw, dh); g.fillStyle = P.dk; g.fillRect(dx + 14, dy + 5, dw - 32, dh - 10); g.fillStyle = P.hi; g.fillRect(dx, dy, dw, 1.5); led(dx + dw - 9, dy + dh / 2, 2.3, r() < 0.8 ? '#ffc66b' : '#dfeaf2'); }
              led(ix + 12, y + 20, 3.4, '#ffd9a0'); led(ix + 12, y + 40, 2.4, '#dfeaf2');
            } else {                                                                                                           // 4U: vertical sleds
              for (a = 0; a < 24; a++) { var sx = ix + a * iw / 24; g.fillStyle = P.mid; g.fillRect(sx, y + 10, iw / 24 - 3, hh - 20); g.fillStyle = P.dk; g.fillRect(sx + 4, y + 30, iw / 24 - 11, hh - 66); led(sx + 7, y + 19, 2.3, LC[(r() * 5) | 0]); if (r() < 0.5) led(sx + 7, y + hh - 22, 1.9, '#f0a35a'); }
            }
            u += hU;
          }
          // patch cords hanging from the switches
          for (a = 0; a < 11; a++) { var ax = X + 60 + r() * 380, ay = 40 + r() * 60, side = r() < 0.5 ? X + 34 : X + W - 34; g.strokeStyle = light ? ['#a56a38', '#8c8a84', '#b98a3c'][a % 3] : ['#b0713f', '#77848e', '#c99a4c'][a % 3]; g.lineWidth = 4; g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(ax, ay + 70, side, ay + 40, side + (r() - 0.5) * 12, ay + 170 + r() * 380); g.stroke(); }
        }
        var kg = KB.getContext('2d'); kg.fillStyle = light ? '#c9c8c4' : '#3a4148'; kg.fillRect(0, 0, 512, 256); kg.fillStyle = light ? '#5e5f60' : '#0d1114';
        for (var ro = 0; ro < 6; ro++) for (var co = 0; co < 15; co++) { if (ro === 5 && co > 3 && co < 10) continue; kg.fillRect(20 + co * 31.8, 14 + ro * 25, 27, 20); } kg.fillRect(147, 139, 186, 20);
        kg.fillStyle = light ? '#b5b4b0' : '#2e343a'; kg.fillRect(166, 176, 180, 70);
      }
      // the terminal: real commands and results from the two AWS projects
      var LINES = [['$', 'terraform apply'], ['g', 'Apply complete!'], ['$', 'aws s3 cp IN.csv s3://bronze/'], ['t', '37,352 rows received'], ['$', 'make status'], ['t', 'glue      SUCCEEDED'], ['t', 'redshift  SUCCEEDED'], ['t', 'dbt       29 tests PASS'], ['g', 'done in 2 min 35 s'], ['$', 'python load_test.py'], ['t', 'sent 6,000 of 6,000'], ['g', '0 errors, p95 4.1 s'], ['$', 'python resilience_test.py'], ['g', '11 of 11 checks passed']];
      var total = 0; LINES.forEach(function (l) { l[2] = total; total += l[0] === '$' ? l[1].length + 16 : 9; }); total += 90;
      var lastTick = -1;
      function term(t, still) {
        var tick = still ? total - 60 : Math.floor(t * 17) % total; if (tick === lastTick) return false; lastTick = tick;
        var g = T.getContext('2d'), out = [];
        g.fillStyle = '#0a1014'; g.fillRect(0, 0, 768, 480); g.fillStyle = '#18222a'; g.fillRect(0, 0, 768, 44);
        ['#c97f4e', '#b9c4cc', '#e8b65f'].forEach(function (c, i) { g.fillStyle = c; g.beginPath(); g.arc(26 + i * 26, 22, 7.5, 0, 7); g.fill(); });
        g.font = '500 21px "IBM Plex Mono", monospace'; g.fillStyle = '#93a2ad'; g.fillText('arjun@lakehouse: ~', 118, 29);
        LINES.forEach(function (l) { var d = tick - l[2]; if (d < 0) return; out.push([l[0], l[0] === '$' ? l[1].slice(0, d) : l[1], l[0] === '$' && d < l[1].length + 10]); });
        out = out.slice(-7); g.font = '600 36px "IBM Plex Mono", monospace';
        out.forEach(function (l, i) { var y = 98 + i * 56, x = 26; if (l[0] === '$') { g.fillStyle = '#ffc66b'; g.fillText('$', x, y); x += 42; g.fillStyle = '#f3efe6'; } else { g.fillStyle = l[0] === 'g' ? '#ffd289' : '#9fb0bc'; if (l[0] === 'g') { g.fillText('\u2713', x, y); x += 42; } }
          g.fillText(l[1], x, y); if (i === out.length - 1 && (tick % 14 < 9)) { g.fillStyle = '#ffc66b'; g.fillRect(x + g.measureText(l[1]).width + 5, y - 29, 18, 36); } });
        return true;
      }
      function tex(unit, src, mip) { var t = gl.createTexture(); up(unit, t, src, mip); return t; }
      var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      function up(unit, t, src, mip) {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      }
      term(0, true);
      var tA = tex(0, A, true), tB = tex(1, B, true), tT = tex(2, T, false), tK = tex(3, KB, true), lt = false;
      return {
        theme: function (light) { lt = light; paint(light); up(0, tA, A, true); up(1, tB, B, true); up(3, tK, KB, true); },
        draw: function (model, proj, t, mix, alpha, pose, pz) {
          var dis = Math.min(1, Math.max(0, (mix - 0.03) / 0.52)); if (dis >= 1 || alpha < 0.05) return false;
          if (term(t, reduce)) up(2, tT, T, false);
          gl.useProgram(mp); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
          gl.bindBuffer(gl.ARRAY_BUFFER, buf); var off = [0, 12, 24, 32], sz = [3, 3, 2, 1];
          loc.forEach(function (l, i) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz[i], gl.FLOAT, false, 36, off[i]); });
          gl.uniformMatrix4fv(MU.uModel, false, model); gl.uniformMatrix4fv(MU.uView, false, trans(0, 0, -CAMZ)); gl.uniformMatrix4fv(MU.uProj, false, proj);
          gl.uniformMatrix4fv(MU.uPose, false, pose); gl.uniform1f(MU.uPz, pz); gl.uniform4f(MU.uRow, ROX, ROZ, RDX, RDZ);
          gl.uniform1i(MU.uTex, 0); gl.uniform1i(MU.uEmi, 1); gl.uniform1i(MU.uTerm, 2); gl.uniform1i(MU.uKey, 3);
          gl.uniform1f(MU.uFloor, cy0 - 0.02); gl.uniform1f(MU.uTop, cy1); gl.uniform1f(MU.uT, t); gl.uniform1f(MU.uDis, dis); gl.uniform1f(MU.uLt, lt ? 1 : 0);
          gl.uniform3fv(MU.uScr, scr); if (lt) gl.uniform3f(MU.uBg, 244 / 255, 241 / 255, 234 / 255); else gl.uniform3f(MU.uBg, 9 / 255, 13 / 255, 17 / 255);
          var wide = innerWidth >= 1000, k = Math.max(0, (alpha - 0.2) / 0.8);
          gl.uniform1f(MU.uVis, wide ? k : Math.pow(k, 1.6)); if (wide) gl.uniform2f(MU.uFade, FADE[0], FADE[1]); else gl.uniform2f(MU.uFade, -3, -2);
          if (dis <= 0) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); }
          gl.frontFace(gl.CCW); gl.uniform1f(MU.uMir, 0); gl.drawArrays(gl.TRIANGLES, 0, count);
          gl.frontFace(gl.CW); gl.uniform1f(MU.uMir, 1); gl.drawArrays(gl.TRIANGLES, 0, count);
          gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE);
          return true;
        }
      };
    }
    var FADE = [-0.12, 0.22];
    // ---- Silver and Gold as real metal: liquid chrome ribbons, towers of bullion, and star-shaped sparks
    //      that keep rising until the medallion. All light comes from one small procedural studio.
    function Metal() {
      var ENV = [
        'uniform float uT; uniform float uLt; uniform vec3 uBg; uniform vec2 uFade; uniform float uVis; uniform float uFloorK;',
        'float bx(float x, float c, float w){ x = (x - c) / w; return exp(-x*x); }',
        'vec3 studio(vec3 d){ d.x += 0.16 * sin(uT * 0.27); float up = smoothstep(-0.75, 0.95, d.y);',
        '  vec3 c = mix(vec3(0.03, 0.04, 0.05), vec3(0.34, 0.38, 0.43), up * up);',
        '  c += vec3(1.0, 0.98, 0.95) * (1.25 * bx(d.y, 0.46, 0.13) * smoothstep(-1.0, 0.1, d.x) + 0.95 * bx(d.x, -0.55, 0.11) + 0.75 * bx(d.x, 0.72, 0.07) * smoothstep(-0.5, 0.3, d.y));',
        '  c += vec3(0.42, 0.47, 0.54) * bx(d.y, -0.34, 0.10); c *= 1.0 - 0.55 * bx(d.y, 0.06, 0.09); return c; }',
        'float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }'
      ].join('\n');
      function link(v, f, us, as) {
        var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        var o = { p: p, u: {}, a: [] }; us.concat(['uT', 'uLt', 'uBg', 'uFade', 'uVis', 'uFloorK', 'uModel', 'uProj', 'uPx']).forEach(function (k) { o.u[k] = gl.getUniformLocation(p, k); });
        as.forEach(function (a) { o.a.push([gl.getAttribLocation(p, a[0]), a[1]]); o.st = (o.st || 0) + a[1]; }); return o;
      }
      function buffer(arr) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; }
      function use(o, buf, c) {
        gl.useProgram(o.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); var off = 0;
        o.a.forEach(function (a) { if (a[0] >= 0) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, o.st * 4, off); } off += a[1] * 4; });
        gl.uniformMatrix4fv(o.u.uModel, false, c.model); gl.uniformMatrix4fv(o.u.uProj, false, PROJ); gl.uniform1f(o.u.uT, c.t); gl.uniform1f(o.u.uLt, lt ? 1 : 0);
        if (lt) gl.uniform3f(o.u.uBg, 244 / 255, 241 / 255, 234 / 255); else gl.uniform3f(o.u.uBg, 9 / 255, 13 / 255, 17 / 255);
        gl.uniform2f(o.u.uFade, c.cut[0], c.cut[1]); gl.uniform1f(o.u.uPx, dpr); gl.uniform1f(o.u.uFloorK, c.ph);
      }
      var lt = false, VIEW = 'const float CZ = ' + CAMZ.toFixed(1) + ';';

      // silver: five wide ribbons
      var silver = link(['precision highp float; attribute vec3 aQ; uniform mat4 uModel; uniform mat4 uProj; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vQ; varying vec2 vC;', VIEW, RIB,
        'void main(){ vec3 p = rib(aQ.x, aQ.y, aQ.z, uT); vec3 a = rib(aQ.x + 0.06, aQ.y, aQ.z, uT) - p; vec3 b = rib(aQ.x, aQ.y, aQ.z + 0.05, uT) - p;',
        '  vN = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * cross(a, b); vec4 w = uModel * vec4(p, 1.0); w.z -= CZ; vV = w.xyz; vQ = aQ; gl_Position = uProj * w; vC = gl_Position.xy / gl_Position.w; }'].join('\n'),
        ['precision highp float; varying vec3 vN; varying vec3 vV; varying vec3 vQ; varying vec2 vC; uniform vec2 uEdge;', ENV,
        'void main(){ float n = hs(floor(vec3(vQ.x * 9.0, vQ.y * 7.0, vQ.z * 9.0))); float x = vQ.x + n * 3.4 + vQ.y * 0.8; float d1 = uEdge.x - x, d0 = x - uEdge.y; if (d1 < 0.0 || d0 < 0.0) discard;',
        '  vec3 V = normalize(vV), N = normalize(vN); if (dot(N, V) > 0.0) N = -N; vec3 R = reflect(V, N); float fr = pow(1.0 - max(dot(-V, N), 0.0), 4.0);',
        '  vec3 e = studio(R); float l = dot(e, vec3(0.33)); vec3 c = e * vec3(0.90, 0.96, 1.04) + fr * vec3(0.55, 0.62, 0.70);',
        '  c += vec3(0.10, 0.07, 0.16) * smoothstep(0.1, 0.9, sin(vQ.x * 0.35 + vQ.y * 2.0 + uT * 0.4)) * l;',                    // a breath of colour in the chrome
        '  float run = bx(fract(vQ.x / 13.0 - uT * 0.11 + vQ.y * 0.23), 0.5, 0.035); c += vec3(0.95, 0.98, 1.0) * run * 0.75;',   // light running along the ribbon
        '  if (uLt > 0.5) { c = mix(vec3(0.44, 0.48, 0.54), vec3(0.80, 0.83, 0.87), smoothstep(0.03, 0.42, l)); c = mix(c, vec3(1.0), smoothstep(0.40, 1.05, l + run * 0.7)); c = mix(c, vec3(0.66, 0.75, 0.88), fr * 0.35); }',
        '  c += (uLt > 0.5 ? vec3(-0.25) : vec3(0.8, 0.9, 1.0)) * smoothstep(0.045, 0.0, 1.0 - abs(vQ.z));',
        '  c += (uLt > 0.5 ? vec3(0.0) : vec3(1.0, 0.95, 0.85)) * (smoothstep(0.9, 0.0, d1) + smoothstep(0.9, 0.0, d0)) * 0.7;',
        '  c = mix(c, uBg, smoothstep(-19.0, -25.0, vV.z) * 0.75); float a = uVis * mix(0.07, 1.0, smoothstep(uFade.x, uFade.y, vC.x)) * mix(1.0, mix(0.10, 1.0, smoothstep(0.04, 0.36, vC.y)), uFloorK); gl_FragColor = vec4(mix(uBg, c, a), 1.0); }'].join('\n'), ['uEdge'], [['aQ', 3]]);
      var q = [], NX = isMobile ? 120 : 220, NV = 10;
      for (var k = 0; k < 5; k++) for (var i = 0; i < NX; i++) for (var j = 0; j < NV; j++) {
        var xa = -25 + 50 * i / NX, xb = -25 + 50 * (i + 1) / NX, va = -1 + 2 * j / NV, vb = -1 + 2 * (j + 1) / NV;
        q.push(xa, k, va, xb, k, va, xb, k, vb, xa, k, va, xb, k, vb, xa, k, vb);
      }
      var sBuf = buffer(q), sN = q.length / 3;

      // gold: a field of towers, each a stack of ingots with rounded edges
      var gold = link(['precision highp float; attribute vec3 aP; attribute vec3 aN; attribute vec4 aB; uniform mat4 uModel; uniform mat4 uProj; uniform float uT; uniform float uGrow; uniform float uDr; uniform float uMir; varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec3 vF; varying vec4 vB; varying vec2 vC; varying vec3 vP;', VIEW, BREATHE,
        'void main(){ float g = smoothstep(aB.w * 0.45, aB.w * 0.45 + 0.55, uGrow); g = g * (1.0 + 0.10 * sin(g * 3.1416)); float left = tall(aB.xy, uDr); float H = aB.z * left * g;',
        '  vec3 p = vec3(aB.x + aP.x * HB, BASE + aP.y * H, aB.y + aP.z * HB); vP = p; vL = vec3(aP.x, aP.y * H, aP.z); vF = aN; vB = vec4(aB.xy, H, 4.0 * left * (1.0 - left));',
        '  if (uMir > 0.5) p.y = 2.0 * BASE - p.y; vec3 nn = aN; if (uMir > 0.5) nn.y = -nn.y; mat3 m = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz); vN = m * nn;',
        '  vec4 w = uModel * vec4(p * GS + GO, 1.0); w.z -= CZ; vV = w.xyz; gl_Position = uProj * w; vC = gl_Position.xy / gl_Position.w; }'].join('\n'),
        ['precision highp float; varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec3 vF; varying vec4 vB; varying vec2 vC; varying vec3 vP; uniform mat4 uModel; uniform float uDis; uniform float uMir;', ENV,
        'void main(){ float n = hs(floor(vP * 7.0)); if (n < uDis || vB.z < 0.01) discard;',
        '  float ING = 0.62; float yc = vL.y / ING; float fy = fract(yc) * 2.0 - 1.0; vec3 b = vec3(0.0);',
        '  if (abs(vF.y) > 0.5) { b.x = vL.x * 0.16 + sign(vL.x) * smoothstep(0.86, 1.0, abs(vL.x)); b.z = vL.z * 0.16 + sign(vL.z) * smoothstep(0.86, 1.0, abs(vL.z)); }',
        '  else { float s = abs(vF.x) > 0.5 ? vL.z : vL.x; float bs = s * 0.24 + sign(s) * smoothstep(0.84, 1.0, abs(s)); if (abs(vF.x) > 0.5) b.z = bs; else b.x = bs; b.y = fy * 0.30 + sign(fy) * smoothstep(0.80, 1.0, abs(fy)) * 0.7; }',
        '  if (uMir > 0.5) b.y = -b.y; mat3 m = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz); vec3 N = normalize(normalize(vN) + normalize(m * vec3(1.0, 0.0, 0.0)) * b.x * 0.8 + normalize(m * vec3(0.0, 1.0, 0.0)) * b.y * 0.8 + normalize(m * vec3(0.0, 0.0, 1.0)) * b.z * 0.8);',
        '  float seat = hs(vec3(floor(vB.xy * 4.0 + 0.5), floor(yc + 0.001))); N = normalize(N + (seat - 0.5) * 0.16);',                                       // no two ingots sit exactly alike
        '  vec3 V = normalize(vV), R = reflect(V, N); vec3 e = studio(R); float l = dot(e, vec3(0.33)); float fr = pow(1.0 - max(dot(-V, N), 0.0), 4.0);',
        '  vec3 lo = vec3(0.26, 0.135, 0.028), mi = vec3(0.96, 0.69, 0.25), hi = vec3(1.0, 0.95, 0.76);',
        '  vec3 c = mix(lo * 0.55, mi, smoothstep(0.04, 0.72, l + 0.06)); c = mix(c, hi, smoothstep(0.55, 1.35, l)); c += hi * smoothstep(1.2, 2.0, l) * 0.6 + mi * fr * 0.55;',
        '  float dc = length(vB.xy), ring = mod(uT * 2.1, 13.0); float wv = bx(dc, ring, 0.75); float up = vL.y / max(vB.z, 0.01);',
        '  c += (mi * 0.62 + hi * 0.16) * wv * (0.20 + 0.80 * up * up);',                                                              // the pulse that runs out through the towers
        '  float sw = bx(fract((vP.x + vP.y * 0.9 - vP.z * 0.4) / 16.0 - uT * 0.075), 0.5, 0.022); c += hi * sw * 0.85;',
        '  float melt = exp(-(vB.z - vL.y) * 5.5) * clamp(vB.w * 1.6, 0.0, 1.0); c += (hi * 0.9 + mi * 0.5) * melt * (0.75 + 0.25 * sin(uT * 5.0 + vB.x * 7.0));',   // the top glows where it is melting away
        '  float seam = smoothstep(0.93, 1.0, abs(fy)) * step(abs(vF.y), 0.5); c *= 1.0 - 0.55 * seam; c *= mix(0.42, 1.0, smoothstep(0.0, 1.9, vL.y));',
        '  c = mix(c, vec3(1.0) - exp(-c * vec3(1.45, 1.30, 1.05)), smoothstep(0.55, 1.15, c));',
        '  if (uLt > 0.5) { c = mix(c, vec3(0.96, 0.72, 0.30), 0.20) * 1.10; c += vec3(0.08, 0.06, 0.03); }',
        '  c += (uLt > 0.5 ? vec3(0.1, 0.0, -0.1) : hi) * smoothstep(0.09, 0.0, n - uDis) * step(0.001, uDis);',
        '  c = mix(c, uBg, smoothstep(-20.0, -29.0, vV.z) * 0.6); float a = uVis * mix(0.05, 1.0, smoothstep(uFade.x, uFade.y, vC.x)) * mix(1.0, mix(0.10, 1.0, smoothstep(0.04, 0.36, vC.y)), uFloorK); if (uMir > 0.5) a *= (uLt > 0.5 ? 0.26 : 0.42) * exp(-vL.y * 0.75);',
        '  gl_FragColor = vec4(mix(uBg, c, a), 1.0); }'].join('\n'), ['uGrow', 'uDis', 'uMir', 'uDr'], [['aP', 3], ['aN', 3], ['aB', 4]]);
      q = [];
      var F = [[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0]], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0]]];
      BARS.forEach(function (b) { F.forEach(function (f) { [0, 1, 2, 0, 2, 3].forEach(function (v) { q.push(f[v][0], f[v][1], f[v][2], f[4][0], f[4][1], f[4][2], b[0], b[1], b[2], b[3]); }); }); });
      var gBuf = buffer(q), BO = BARS.map(function (b, i) { return { x: b[0], y: b[1], i: i, z: 0 }; });

      // the ending: two golden hands reach in from both sides, close and lock. One rigged hand, drawn twice, half a turn apart.
      // hand mesh: WebXR Input Profiles generic hand, MIT licence, (c) 2019 Amazon
      var HD = E.hand();
      function makeRig(HD, subdiv) {
        var bin = Uint8Array.from(atob(HD.d), function (c) { return c.charCodeAt(0); }), V = HD.v, T = HD.t, o = 0, i, k, a;
        var qp = new Uint16Array(bin.buffer.slice(0, V * 6)); o = V * 6; var tri = Array.from(new Uint16Array(bin.buffer.slice(o, o + T * 6))); o += T * 6;
        var ji = bin.subarray(o, o + V * 3); o += V * 3; var jw = bin.subarray(o, o + V * 3); o += V * 3; var nn = new Int8Array(bin.buffer.slice(o, o + V * 3));
        var vs = []; for (i = 0; i < V; i++) { var v = { p: [], n: [], w: {} }; for (k = 0; k < 3; k++) { v.p[k] = HD.lo[k] + qp[i * 3 + k] / 65535 * (HD.hi[k] - HD.lo[k]); v.n[k] = nn[i * 3 + k] / 127; if (jw[i * 3 + k]) v.w[ji[i * 3 + k]] = jw[i * 3 + k] / 255; } vs.push(v); }
        function mid(a, b) { var m = { p: [], n: [], w: {} }, k, da = 0, db = 0; for (k = 0; k < 3; k++) { m.p[k] = (a.p[k] + b.p[k]) / 2; m.n[k] = a.n[k] + b.n[k]; }
          for (k = 0; k < 3; k++) { da += (m.p[k] - a.p[k]) * a.n[k]; db += (m.p[k] - b.p[k]) * b.n[k]; } var L = Math.hypot(m.n[0], m.n[1], m.n[2]) || 1;
          for (k = 0; k < 3; k++) { m.p[k] -= (da * a.n[k] + db * b.n[k]) * 0.36; m.n[k] /= L; } [a, b].forEach(function (s) { for (var q in s.w) m.w[q] = (m.w[q] || 0) + s.w[q] / 2; }); return m; }
        for (var s = 0; s < subdiv; s++) { var c = {}, nt = [], E = function (x, y) { var q = x < y ? x * 65536 + y : y * 65536 + x; if (c[q] === undefined) { c[q] = vs.length; vs.push(mid(vs[x], vs[y])); } return c[q]; };
          for (i = 0; i < tri.length; i += 3) { var A = tri[i], B = tri[i + 1], C = tri[i + 2], ab = E(A, B), bc = E(B, C), ca = E(C, A); nt.push(A, ab, ca, ab, B, bc, ca, bc, C, ab, bc, ca); } tri = nt; }
        return { vs: vs, tri: tri };
      }
      var DEG = Math.PI / 180;
      function mRot(ax, an, p) { var L = Math.hypot(ax[0], ax[1], ax[2]) || 1, x = ax[0] / L, y = ax[1] / L, z = ax[2] / L, c = Math.cos(an), s = Math.sin(an), t = 1 - c;
        var m = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, 0, t * x * y + s * z, t * y * y + c, t * y * z - s * x, 0, t * x * z - s * y, t * y * z + s * x, t * z * z + c, 0];   // three rows of four
        m[3] = p[0] - m[0] * p[0] - m[1] * p[1] - m[2] * p[2]; m[7] = p[1] - m[4] * p[0] - m[5] * p[1] - m[6] * p[2]; m[11] = p[2] - m[8] * p[0] - m[9] * p[1] - m[10] * p[2]; return m; }
      function mMul(a, b) { var r = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 4; j++) r.push(a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0)); return r; }
      var ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
      function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
      function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
      // pose: 4 fingers (index..little) of [spread, knuckle, middle, tip] and the thumb [swing across palm, lift from palm, knuckle, tip], in degrees
      function boneMats(J, P, out) {
        var D = [], i, f; for (i = 0; i < 25; i++) D[i] = ONE; var palm = [-1, 0, 0];
        for (f = 0; f < 4; f++) { var b = 6 + f * 5, q = P[f], dir = sub(J[b + 2], J[b]), ax = crs(dir, palm);
          D[b] = mMul(mRot(palm, q[0] * DEG, J[b]), mRot(ax, q[1] * DEG, J[b])); D[b + 1] = mMul(D[b], mRot(ax, q[2] * DEG, J[b + 1])); D[b + 2] = mMul(D[b + 1], mRot(ax, q[3] * DEG, J[b + 2])); }
        var t = P[4], td = sub(J[3], J[1]), tx = crs(td, [-0.35, -0.94, 0.0]);
        D[1] = mMul(mRot([0, -1, 0], t[0] * DEG, J[1]), mRot(palm, t[1] * DEG, J[1])); D[2] = mMul(D[1], mRot(tx, t[2] * DEG, J[2])); D[3] = mMul(D[2], mRot(tx, t[3] * DEG, J[3]));
        for (i = 0; i < 25; i++) for (f = 0; f < 12; f++) out[i * 12 + f] = D[i][f]; return out;
      }

      var hnd = link(['precision highp float; attribute vec3 aP; attribute vec3 aN; attribute vec3 aJ; attribute vec3 aW; attribute vec4 aX; uniform mat4 uModel; uniform mat4 uProj; uniform float uT; uniform vec4 uB[72]; uniform float uSide; uniform vec4 uAt; uniform vec3 uOff; uniform vec3 uPut; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec4 vX; varying vec4 vC; varying float vIn;', VIEW,
        'vec4 row(int r, vec3 w){ return uB[int(aJ.x) * 3 + r] * w.x + uB[int(aJ.y) * 3 + r] * w.y + uB[int(aJ.z) * 3 + r] * w.z; }',
        'vec3 place(vec3 v){ float f = -v.y, p = -v.x, t = -v.z; return vec3(uAt.x * f - uAt.y * t, uAt.y * f + uAt.x * t, -p); }',
        'void main(){ vec4 a = row(0, aW), b = row(1, aW), c = row(2, aW), h = vec4(aP + aN * (aX.w < 0.5 ? 0.0014 : 0.0), 1.0); vec3 p = vec3(dot(a, h), dot(b, h), dot(c, h)), n = vec3(dot(a.xyz, aN), dot(b.xyz, aN), dot(c.xyz, aN));',
        '  p = place(p - vec3(0.012, -0.006, -0.004)); p.z += uAt.z; n = normalize(place(n)); p += uOff; vIn = -n.z; if (uSide > 0.5) { p.xz = -p.xz; n.xz = -n.xz; }',
        '  p = p * uAt.w; p.y -= 0.2; vP = p; p = p * uPut.x + vec3(0.0, uPut.y, 0.0); vN = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * n; vec4 w = uModel * vec4(p, 1.0); w.z -= CZ; vV = w.xyz; gl_Position = uProj * w; vC = vec4(gl_Position.xy, gl_Position.w, aP.y); vX = aX; }'].join('\n'),
        ['precision highp float; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec4 vX; varying vec4 vC; varying float vIn; uniform float uQuiet; uniform float uGrip; uniform float uFlash; uniform float uLine; uniform vec3 uClk;', ENV,
        'float hand(vec2 p, float a, float len, float w){ vec2 d = vec2(sin(a), cos(a)); float al = dot(p, d), ac = abs(dot(p, vec2(d.y, -d.x))); return smoothstep(w + 0.025, w - 0.005, ac) * step(-0.14, al) * smoothstep(len + 0.02, len - 0.02, al); }',
        'void main(){ float far = smoothstep(0.17, 0.33, vC.w); float n = hs(floor(vP * 26.0)) * 0.94 + 0.03; float d = 1.0 - far - n; if (far > 0.0 && d < 0.0) discard; vec3 V = normalize(vV), N = normalize(vN); if (dot(N, V) > 0.0) N = -N;',
        '  float nail = 0.0, rim = 0.0; if (vX.w < 0.5 && vX.z > 0.0) { float e = pow(abs(vX.x), 2.6) + pow(abs(vX.y), 2.6); nail = smoothstep(1.0, 0.82, e) * smoothstep(0.05, 0.3, vX.z); rim = exp(-pow((e - 1.0) * 4.5, 2.0)) * smoothstep(0.05, 0.3, vX.z); }',
        '  vec3 R = reflect(V, N); float l = dot(studio(R), vec3(0.33)); float fr = pow(1.0 - max(dot(-V, N), 0.0), 3.0); vec3 lo, mi, hi; float k = vX.w;',
        '  if (k < 1.5) { lo = vec3(0.24, 0.12, 0.02); mi = vec3(0.97, 0.69, 0.24); hi = vec3(1.0, 0.95, 0.76); } else if (k < 2.5) { lo = vec3(0.13, 0.16, 0.20); mi = vec3(0.70, 0.76, 0.84); hi = vec3(1.0); } else { lo = vec3(0.20, 0.07, 0.03); mi = vec3(0.86, 0.47, 0.26); hi = vec3(1.0, 0.84, 0.66); }',
        '  lo = mix(lo, vec3(0.22, 0.25, 0.30), nail); mi = mix(mi, vec3(0.78, 0.83, 0.90), nail); hi = mix(hi, vec3(1.0), nail);',
        '  l = l * (1.0 + 0.35 * nail) + 0.10 * nail; float key = pow(max(dot(N, normalize(vec3(-0.45, 0.65, 0.62))), 0.0), 3.0); l = l * 0.86 + key * 0.34;',
        '  vec3 c = mix(lo * 0.6, mi, smoothstep(0.03, 0.66, l + 0.05)); c = mix(c, hi, smoothstep(0.52, 1.25, l)); c += hi * smoothstep(1.15, 2.0, l) * 0.55 + mi * fr * 0.6;',
        '  if (k > 3.5) { vec2 p = vX.xy; float r = length(p), a = atan(p.x, p.y); c = mix(vec3(0.03, 0.07, 0.16), vec3(0.10, 0.22, 0.42), 0.5 + 0.5 * sin(a * 2.0 + N.x * 6.0)) * (1.1 - 0.5 * r); vec3 st = vec3(0.92, 0.95, 1.0);',
        '    float m12 = abs(fract(a / 6.28318 * 12.0 + 0.5) - 0.5), m60 = abs(fract(a / 6.28318 * 60.0 + 0.5) - 0.5); c = mix(c, st, smoothstep(0.075, 0.045, m12 * r) * step(0.66, r) * step(r, 0.86)); c = mix(c, st * 0.7, smoothstep(0.16, 0.08, m60) * step(0.90, r) * step(r, 0.96));',
        '    c = mix(c, st, max(hand(p, uClk.x, 0.46, 0.045), hand(p, uClk.y, 0.70, 0.032))); c = mix(c, vec3(1.0, 0.70, 0.22), hand(p, uClk.z, 0.78, 0.010)); c = mix(c, st, smoothstep(0.09, 0.06, r)); c += vec3(0.8, 0.9, 1.0) * pow(clamp(l, 0.0, 1.0), 3.0) * 0.30 + fr * 0.2; }',
        '  c *= 1.0 - 0.34 * rim; float near = 1.0 - smoothstep(1.2, 4.6, length(vP)); if (k < 3.5) c *= 1.0 - 0.62 * uGrip * near * smoothstep(-0.35, 0.75, vIn);',   // where the palms meet the light cannot reach
        '  float r0 = length(vP); c += (hi * 0.55 + mi * 0.6) * bx(r0, mod(uT * 2.6, 20.0), 0.6) * uGrip * 0.42; c += hi * uFlash * exp(-r0 * r0 * 0.12) * 0.42;',   // strength running out along both arms
        '  vec3 g = floor(vP * 15.0); float s0 = hs(g); vec3 q = fract(vP * 15.0) - 0.5; float tw = pow(0.5 + 0.5 * sin(uT * (1.2 + s0 * 2.4) + s0 * 60.0), 14.0); c += hi * step(0.965, s0) * tw * smoothstep(0.34, 0.0, length(q)) * 1.5;',
        '  c = mix(c, vec3(1.0) - exp(-c * vec3(1.45, 1.32, 1.15)), smoothstep(0.55, 1.15, c)); if (uLt > 0.5) c = c * 1.06 + vec3(0.05, 0.04, 0.02);',
        '  if (far > 0.0) c += (uLt > 0.5 ? vec3(0.15, 0.05, -0.05) : hi) * smoothstep(0.08, 0.0, d);',
        '  float y = vC.y / vC.z; float quiet = mix(1.0, uLt > 0.5 ? 0.22 : 0.26, uQuiet * smoothstep(uLine + 0.10, uLine - 0.16, y)); gl_FragColor = vec4(mix(uBg, c, uVis * quiet), 1.0); }'].join('\n'), ['uB', 'uSide', 'uAt', 'uOff', 'uPut', 'uQuiet', 'uGrip', 'uFlash', 'uLine', 'uClk'], [['aP', 3], ['aN', 3], ['aJ', 3], ['aW', 3], ['aX', 4]]);
      var hBufs = (function () {
        var rig = makeRig(HD, 1), J = HD.j, q = [], TAU = Math.PI * 2;
        var nails = [3, 8, 13, 18, 23].map(function (b, i) { var d = sub(J[b + 1], J[b]), L = Math.hypot(d[0], d[1], d[2]); d = d.map(function (x) { return x / L; }); var up = i ? [1, 0, 0] : [0.35, 0.94, 0.0], k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2]; up = [up[0] - k * d[0], up[1] - k * d[1], up[2] - k * d[2]]; k = Math.hypot(up[0], up[1], up[2]); up = up.map(function (x) { return x / k; });
          return { b: b, c: [0, 1, 2].map(function (a) { return J[b][a] + d[a] * L * 1.12; }), d: d, up: up, sd: crs(d, up), l: (i ? 0.0062 : 0.0076), w: [0.0062, 0.0054, 0.0056, 0.0053, 0.0045][i] }; });
        function dt(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
        rig.vs.forEach(function (v) { var ks = Object.keys(v.w).sort(function (a, b) { return v.w[b] - v.w[a]; }).slice(0, 3), s = 0; ks.forEach(function (k) { s += v.w[k]; }); while (ks.length < 3) ks.push(-1);
          v.j = ks.map(function (k) { return Math.max(0, +k); }); v.g = ks.map(function (k) { return k === -1 ? 0 : v.w[k] / s; }); v.x = [9, 9, -1, 0];
          nails.forEach(function (m) { if ((v.w[m.b] || 0) > 0.35) { var e = sub(v.p, m.c); v.x = [dt(e, m.d) / m.l, dt(e, m.sd) / m.w, dt(v.n, m.up), 0]; } }); });
        rig.tri.forEach(function (i) { var v = rig.vs[i]; q.push.apply(q, v.p.concat(v.n, v.j, v.g, v.x)); });
        // forearm and cuff: sheets wrapped round the wrist; u runs round, v runs along
        function wrap(kind, nu, nv, fn, ex) { function at(u, v) { return fn(u * TAU, v); } function V(u, v) { var e = 0.003, p = at(u, v), a = sub(at(u + e, v), at(u - e, v)), b = sub(at(u, v + e), at(u, v - e)), n = crs(b, a), L = Math.hypot(n[0], n[1], n[2]) || 1; return p.concat(n.map(function (x) { return x / L; }), [0, 0, 0, 1, 0, 0], ex ? ex(p) : [9, 9, -1, kind]); }
          for (var i = 0; i < nu; i++) for (var j = 0; j < nv; j++) { var A = V(i / nu, j / nv), B = V((i + 1) / nu, j / nv), C = V((i + 1) / nu, (j + 1) / nv), D = V(i / nu, (j + 1) / nv); q.push.apply(q, A.concat(B, C, A, C, D)); } }
        var CX = 0.0384, CZ0 = 0.0102, RX = 0.0192, RZ = 0.0268;
        wrap(0, 48, 34, function (a, v) { var g = v * v * (3 - 2 * v), k = 1 + 0.62 * Math.min(1, v * 1.5) * (1 - 0.18 * Math.max(0, v - 0.6)) - 0.05 * Math.exp(-v * 30); var sq = 1 + 0.03 * Math.cos(2 * a); return [CX + 0.004 * g + Math.cos(a) * RX * (k + 0.25 * g) * sq, 0.056 + v * 0.30, CZ0 + 0.004 * g + Math.sin(a) * RZ * k * sq]; });
        var n0 = q.length / 16, pw = function (x, e) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), e); };
        // the watch: a link strap, a turned case, a crown and a dial that shows the visitor's own time
        var WY = 0.0970, WX = CX + 0.0232;
        wrap(2, 216, 14, function (a, v) { var b = v * TAU, g = Math.pow(Math.abs(Math.cos(a * 13)), 16), h = 0.0078, y = pw(Math.sin(b), 0.45), t = 0.0017 * (1 - 0.6 * g) * (1 - 0.35 * Math.exp(-Math.pow((Math.abs(y) - 0.42) * 9, 2))); return [CX + Math.cos(a) * (RX * 1.13 + pw(Math.cos(b), 0.5) * t), WY + y * h, CZ0 + 0.0005 + Math.sin(a) * (RZ * 1.11 + pw(Math.cos(b), 0.5) * t)]; });
        var prof = [[0.0148, -0.0045], [0.0162, -0.0030], [0.0166, 0.0010], [0.0160, 0.0030], [0.0148, 0.0044], [0.0136, 0.0046], [0.0131, 0.0036]];
        wrap(2, 60, 24, function (a, v) { var s = Math.max(0, Math.min(5.999, v * 6)), i = Math.floor(s), f = s - i, A = prof[i], B = prof[i + 1], R = A[0] + (B[0] - A[0]) * f; return [WX + A[1] + (B[1] - A[1]) * f, WY + Math.sin(a) * R, CZ0 + Math.cos(a) * R]; });
        wrap(4, 40, 3, function (a, v) { var R = 0.0001 + v * 0.0133; return [WX + 0.0037, WY + Math.sin(a) * R, CZ0 + Math.cos(a) * R]; }, function (p) { return [(WY - p[1]) / 0.0132, (CZ0 - p[2]) / 0.0132, -1, 4]; });
        wrap(2, 40, 10, function (a, v) { var b = v * Math.PI, R = 0.0022 * (1 + 0.10 * Math.cos(a * 14)) * Math.pow(Math.sin(b), 0.35); return [WX + Math.cos(a) * R, WY - 0.0180 + Math.cos(b) * 0.0020, CZ0 + Math.sin(a) * R]; });
        var n1 = q.length / 16;
        // the bracelet: a curb chain, each link turned against the next
        for (var L = 0; L < 34; L++) (function (a0, tw) { var ca = Math.cos(a0), sa = Math.sin(a0), RA = RX * 1.16, RB = RZ * 1.14, tx = [-sa * RA, 0, ca * RB], tl = Math.hypot(tx[0], tx[2]); tx = [tx[0] / tl, 0, tx[2] / tl]; var out = [tx[2], 0, -tx[0]], c0 = [CX + ca * RA, 0.0900 + 0.0016 * Math.sin(a0 + 0.6), CZ0 + sa * RB], sd = [out[0] * Math.sin(tw), Math.cos(tw), out[2] * Math.sin(tw)], nn = crs(tx, sd);
          wrap(2, 18, 8, function (a, v) { var b = v * TAU, A = Math.cos(a), B = Math.sin(a), l = 0.0036 + Math.cos(b) * 0.0011, w = 0.0029 + Math.cos(b) * 0.0011, h = Math.sin(b) * 0.0011; return [0, 1, 2].map(function (k) { return c0[k] + tx[k] * A * l + sd[k] * B * w + nn[k] * h; }); }); })((L + 0.5) / 34 * TAU, L % 2 ? 0.62 : -0.62);
        return { b: buffer(q), n0: n0, n1: n1, n2: q.length / 16 };
      })();
      // the closing movement was solved step by step so that no finger ever cuts through the other hand: one row per twentieth of the way, from 0.10
      var GRIP = [[[2.1,6.8,14.4,9.3],[0.8,5.5,12.6,8.4],[-0.0,7.3,14.3,9.2],[-1.3,10.7,18.0,11.6],[-1.9,-5.1,11.1,13.2]],[[2.2,6.5,14.6,9.5],[0.8,5.4,12.9,8.6],[0.0,7.1,14.4,9.4],[-1.3,10.3,18.5,11.9],[-3.2,-6.9,13.8,16.7]],[[2.3,6.0,15.0,9.7],[0.8,5.3,13.3,8.9],[0.1,6.8,14.7,9.6],[-1.4,9.8,19.0,12.4],[-5.1,-9.4,17.6,21.5]],[[2.5,5.3,15.4,10.1],[0.9,5.1,13.9,9.3],[0.2,6.5,15.0,9.9],[-1.4,9.1,19.8,12.9],[-7.3,-12.3,22.1,27.3]],[[2.8,4.4,16.0,10.6],[0.9,4.9,14.7,9.9],[0.4,6.0,15.5,10.3],[-1.5,8.0,20.7,13.6],[-9.5,-15.3,27.0,33.5]],[[3.2,3.1,16.8,11.3],[0.9,4.5,15.7,10.7],[0.6,5.3,16.1,10.9],[-1.6,6.7,21.9,14.6],[-11.5,-18.0,31.8,39.5]],[[3.7,1.4,18.0,12.2],[1.0,4.1,17.2,11.8],[0.9,4.4,17.0,11.7],[-1.9,4.9,23.1,15.7],[-12.9,-20.0,36.4,45.0]],[[4.5,-0.9,19.5,13.5],[1.1,3.5,19.2,13.3],[1.3,3.2,18.2,12.7],[-2.3,2.5,24.2,17.1],[-13.5,-21.0,40.3,49.5]],[[5.2,-2.3,22.3,15.4],[1.2,2.6,21.9,15.3],[1.5,1.5,19.8,14.2],[-2.9,-0.6,24.4,18.3],[-13.4,-20.9,43.4,52.7]],[[4.9,0.5,27.0,17.8],[1.3,3.4,26.0,18.1],[-1.0,6.6,25.7,17.5],[-4.7,2.3,29.8,22.5],[-13.7,-21.0,44.5,54.6]],[[5.2,6.6,34.0,21.2],[-0.4,15.1,34.5,22.0],[-5.0,17.6,35.7,21.6],[-7.9,6.5,36.7,28.1],[-14.7,-23.3,44.5,55.4]],[[5.4,13.0,41.0,25.5],[-1.6,23.1,42.9,26.5],[-7.4,20.8,42.2,25.4],[-9.4,14.0,39.4,33.3],[-15.0,-24.3,44.2,55.5]],[[6.1,22.5,48.6,30.2],[-2.2,27.6,50.9,31.3],[-9.9,23.8,48.7,29.2],[-14.1,22.7,41.1,39.4],[-16.9,-26.6,43.5,55.5]],[[6.5,29.8,56.0,34.8],[-2.8,31.8,58.4,35.8],[-12.3,26.5,54.8,32.8],[-15.7,29.8,37.2,44.5],[-20.8,-30.0,42.9,55.6]],[[7.2,33.5,62.5,38.8],[-3.3,35.4,64.7,39.7],[-14.2,28.8,59.7,35.7],[-17.7,36.9,29.9,48.0],[-21.1,-30.4,42.8,55.6]],[[7.8,36.1,67.4,41.9],[-3.6,38.0,69.4,42.5],[-15.6,30.4,63.2,37.7],[-17.9,42.1,20.8,49.5],[-21.0,-30.2,42.8,55.6]],[[8.1,37.7,70.6,43.8],[-3.8,39.6,72.2,44.2],[-16.1,31.3,65.2,38.9],[-18.6,46.0,14.7,50.4],[-20.8,-30.1,42.9,55.6]],[[8.4,38.4,72.1,44.8],[-3.8,40.2,73.4,44.9],[-16.1,31.7,66.0,39.4],[-18.7,47.9,11.8,50.7],[-20.6,-29.9,42.9,55.7]],[[8.5,39.0,72.2,44.9],[-3.8,40.3,73.5,45.0],[-16.1,31.8,66.0,39.4],[-19.5,49.9,14.3,52.1],[-21.2,-30.4,43.0,55.7]]];
      var hMat = new Float32Array(300), NOW = [[], [], [], [], []], HS = 47;
      function handAt(u, t) {   // u: 0 apart, 1 locked. fills hMat and says where the hand stands
        var i, j, come = 1 - s01(0, 0.80, u), grip = s01(0.62, 0.96, u), x = Math.max(0, Math.min(18, (u - 0.10) / 0.05)), q = Math.min(17, Math.floor(x)), f = Math.min(1, x - q), A = GRIP[q], B = GRIP[q + 1], Z = GRIP[Math.max(0, q - 1)], Y = GRIP[Math.min(18, q + 2)];
        for (i = 0; i < 5; i++) for (j = 0; j < 4; j++) NOW[i][j] = 0.5 * (2 * A[i][j] + (B[i][j] - Z[i][j]) * f + (2 * Z[i][j] - 5 * A[i][j] + 4 * B[i][j] - Y[i][j]) * f * f + (3 * A[i][j] - Z[i][j] - 3 * B[i][j] + Y[i][j]) * f * f * f) + (i < 4 && j ? Math.sin(t * 1.1 + i * 0.8) * 2.0 * come : 0);
        boneMats(HD.j, NOW, hMat); var th = (28.89 - 10 * come) * DEG, D = 0.17 * come;
        return { c: Math.cos(th), s: Math.sin(th), gap: 0.01214 + 0.036 * (1 - s01(0.18, 0.60, u)), x: -D * 0.86 + (0.00541), y: -D * 0.5, grip: grip };
      }
      function drawHands(c, k) {   // k: 0 out of sight, 1 locked
        var i, h = handAt(k, c.t), grip = h.grip, ph = isMobile, far = 0.30 * (1 - s01(0, 0.5, k));
        gl.uniform4fv(hnd.u.uB, hMat.subarray(0, 288)); gl.uniform4f(hnd.u.uAt, h.c, h.s, h.gap, HS); gl.uniform3f(hnd.u.uOff, h.x - far * 0.86, h.y - far * 0.5, 0);
        gl.uniform3f(hnd.u.uPut, 1 - (ph ? 0.2 : 0.27) * c.qt, (ph ? 3.7 : 2.35) * c.qt, 0); gl.uniform1f(hnd.u.uGrip, grip); gl.uniform1f(hnd.u.uFlash, Math.exp(-Math.pow((k - 0.93) / 0.022, 2))); gl.uniform1f(hnd.u.uLine, ph ? 0.03 : -0.06);
        var now = new Date(), se = now.getSeconds() + now.getMilliseconds() / 1000, mi = now.getMinutes() + se / 60, ho = now.getHours() % 12 + mi / 60; gl.uniform3f(hnd.u.uClk, ho / 12 * 6.28318, mi / 60 * 6.28318, se / 60 * 6.28318);
        for (i = 0; i < 2; i++) { gl.uniform1f(hnd.u.uSide, i); gl.drawArrays(gl.TRIANGLES, 0, hBufs.n0); if (i) gl.drawArrays(gl.TRIANGLES, hBufs.n1, hBufs.n2 - hBufs.n1); else gl.drawArrays(gl.TRIANGLES, hBufs.n0, hBufs.n1 - hBufs.n0); }
      }

      // sparks: four-pointed glints that are born on the metal, drift, turn and flare
      var spark = link(['precision highp float; attribute vec4 aS1; attribute vec4 aS2; uniform mat4 uModel; uniform mat4 uProj; uniform float uT; uniform vec3 uW; uniform float uDr; uniform float uPx; varying float vA; varying float vH; varying float vG; varying float vTw;', VIEW, RIB, BREATHE,
        'void main(){ float life = fract(uT * (0.05 + aS1.w * 0.07) + aS1.z); float cyc = floor(uT * (0.05 + aS1.w * 0.07) + aS1.z);',
        '  float fx = mod(aS1.x * 50.0 + uT * (0.8 + aS1.w * 1.3), 50.0) - 25.0; vec3 ps = rib(fx, floor(aS1.y * 5.0), aS2.x * 2.6 - 1.3, uT) + vec3(0.0, sin(life * 6.28 + aS1.w * 20.0) * 0.25, 0.15);',
        '  vec3 pg = vec3(aS2.y, BASE + aS2.w * tall(floor(aS2.yz / 1.05 + 0.5) * 1.05, uDr) + life * (2.6 + aS1.w * 4.2) - 0.1, aS2.z); pg.x += sin(life * 5.0 + aS1.w * 30.0) * 0.55 * life; pg.z += cos(life * 4.0 + aS1.x * 30.0) * 0.55 * life; pg = pg * GS + GO;',
        '  float an = aS1.x * 6.2832 + uT * 0.12; float rr = 1.2 + 6.8 * aS1.y + life * 1.6; vec3 pm = vec3(cos(an) * rr * 1.25, sin(an) * rr * 0.8 + life * 1.5, 0.6 + life * 1.8);',
        '  vec3 p = ps * uW.x + pg * uW.y + pm * uW.z; p /= max(uW.x + uW.y + uW.z, 0.001); vec4 w = uModel * vec4(p, 1.0); w.z -= CZ; gl_Position = uProj * w;',
        '  float tw = pow(0.5 + 0.5 * sin(uT * (1.4 + aS1.w * 3.2) + aS1.x * 90.0), 5.0); vTw = tw; float big = step(0.86, aS2.x);',
        '  vA = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.45, life) * (0.16 + 0.84 * tw) * (gl_Position.x / gl_Position.w < 2.0 ? 1.0 : 0.0); vG = uW.x / max(uW.x + uW.y + uW.z, 0.001); vH = aS1.w;',
        '  gl_PointSize = min((5.0 + 11.0 * aS1.w + big * 30.0 * tw) * uPx * (15.0 / -w.z), 90.0); }'].join('\n'),
        ['precision highp float; varying float vA; varying float vH; varying float vG; varying float vTw; uniform float uLt; uniform float uVis;',
        'void main(){ vec2 d = (gl_PointCoord - 0.5) * 2.0; float r = length(d); if (r > 1.0) discard; float fall = (1.0 - r); fall *= fall;',
        '  float star = (exp(-abs(d.x) * 26.0) * exp(-abs(d.y) * 2.6) + exp(-abs(d.y) * 26.0) * exp(-abs(d.x) * 2.6)) * (1.0 - r); float core = exp(-r * r * 60.0);',
        '  float a = (star * 1.1 + core * 1.3 + fall * 0.10) * vA * uVis; vec3 g = mix(vec3(1.0, 0.70, 0.24), vec3(1.0, 0.92, 0.68), core + vH * 0.4); vec3 s = mix(vec3(0.70, 0.82, 1.0), vec3(1.0), core + 0.3); vec3 c = mix(g, s, vG);',
        '  if (uLt > 0.5) { c = mix(mix(vec3(0.80, 0.45, 0.04), vec3(0.22, 0.36, 0.60), vG), vec3(1.0, 0.98, 0.92), smoothstep(0.55, 1.0, core) * 0.8); gl_FragColor = vec4(c, clamp(a * 1.25, 0.0, 1.0)); }',
        '  else gl_FragColor = vec4(c * a, 1.0); }'].join('\n'), ['uW', 'uDr'], [['aS1', 4], ['aS2', 4]]);
      q = []; var NS = isMobile ? 420 : 1100;
      for (i = 0; i < NS; i++) { var b = BARS[(rnd() * BARS.length) | 0]; q.push(rnd(), rnd(), rnd(), rnd(), rnd(), b[0] + (rnd() - 0.5) * 0.5, b[1] + (rnd() - 0.5) * 0.5, b[2]); }
      var pBuf = buffer(q);

      // a soft halo of light over the whole piece
      var halo = link('attribute vec2 aP; varying vec2 vC; void main(){ vC = aP; gl_Position = vec4(aP, 0.0, 1.0); }',
        'precision highp float; varying vec2 vC; uniform vec4 uC; uniform vec3 uH; uniform float uLt; uniform float uVis; uniform float uT; uniform float uRay; void main(){ vec2 d = (vC - uC.xy) / uC.zw; float a = exp(-dot(d, d) * 1.6) * uVis; float an = atan(d.y, d.x); a *= 1.0 + uRay * (0.9 * pow(0.5 + 0.5 * sin(an * 12.0 + uT * 0.12), 4.0) + 0.6 * pow(0.5 + 0.5 * sin(an * 7.0 - uT * 0.17), 5.0)) * smoothstep(0.25, 0.9, length(d)); a = max(0.0, a + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012 * step(0.004, a)); gl_FragColor = uLt > 0.5 ? vec4(uH, a) : vec4(uH * a, 1.0); }', ['uC', 'uH', 'uRay'], [['aP', 2]]);
      var hBuf = buffer([-1, -1, 3, -1, -1, 3]);
      function s01(a, b, v) { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
      function glow(c) { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); if (lt) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); }
      return {
        theme: function (light) { lt = light; },
        solid: function (c) {
          var m = c.mix, r = { s: 0, g: 0, m: 0 }; gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
          if (m > 0.52 && m < 1.62) {
            use(silver, sBuf, c); gl.uniform2f(silver.u.uEdge, -30 + 66 * s01(0.52, 1.0, m), -30 + 66 * s01(1.06, 1.6, m)); gl.uniform1f(silver.u.uVis, c.vis);
            gl.drawArrays(gl.TRIANGLES, 0, sN); r.s = s01(0.6, 0.95, m) * (1 - s01(1.1, 1.5, m));
          }
          if (m > 1.3 && m < 2.5 && c.dr < 0.999) {
            use(gold, gBuf, c); gl.uniform1f(gold.u.uDr, c.dr); gl.uniform1f(gold.u.uGrow, Math.min(1, Math.max(0, (m - 1.32) / 0.63))); gl.uniform1f(gold.u.uDis, Math.min(1, Math.max(0, (m - 2.03) / 0.42))); gl.uniform1f(gold.u.uVis, c.vis * 0.74);
            var M = c.model; BO.forEach(function (o) { o.z = M[2] * o.x + M[10] * o.y; }); BO.sort(function (a, b) { return b.z - a.z; });
            if (m < 2.03) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); }
            gl.uniform1f(gold.u.uMir, 0); gl.frontFace(gl.CCW); BO.forEach(function (o) { gl.drawArrays(gl.TRIANGLES, o.i * 30, 30); });
            gl.uniform1f(gold.u.uMir, 1); gl.frontFace(gl.CW); BO.forEach(function (o) { gl.drawArrays(gl.TRIANGLES, o.i * 30, 30); });
            gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); r.g = s01(1.6, 1.95, m) * (1 - s01(2.03, 2.4, m));
          }
          if (m > 2.03) {
            use(hnd, hBufs.b, c); gl.uniform1f(hnd.u.uQuiet, c.qt); gl.uniform1f(hnd.u.uVis, 0.5); gl.uniform1f(hnd.u.uFloorK, 0); drawHands(c, s01(2.0, 3.0, m) * 0.35 + 0.65 * Math.min(1, Math.max(0, m - 2.0) / 0.985)); r.m = s01(2.3, 2.9, m);
          }
          return r;
        },
        light: function (c) {   // drawn last, over everything
          var m = c.mix; if (m < 0.6) return;
          var ws = s01(0.6, 1.0, m) * (1 - s01(1.15, 1.75, m)), wm = s01(2.1, 2.9, m), wg = s01(1.3, 1.9, m) * (1 - wm); glow(c);
          use(halo, hBuf, c); gl.uniform4f(halo.u.uC, c.x / (Math.tan(FOV / 2) * CAMZ * aspect), wg * -0.12, wm > 0.5 ? 1.12 / aspect : (wg > ws ? 0.62 : 0.95), wm > 0.5 ? 1.12 : (wg > ws ? 0.85 : 0.6)); gl.uniform1f(halo.u.uRay, 0);
          var gk = wg + wm; if (lt) gl.uniform3f(halo.u.uH, 0.55 * ws + 0.98 * gk, 0.68 * ws + 0.74 * gk, 0.86 * ws + 0.30 * gk); else gl.uniform3f(halo.u.uH, 0.35 * ws + 1.0 * gk, 0.45 * ws + 0.58 * gk, 0.62 * ws + 0.16 * gk);
          gl.uniform1f(halo.u.uVis, (lt ? 0.16 : 0.13) * (1 - wm * 0.65) * c.sv * (1 + 0.18 * Math.sin(c.t * 0.9))); gl.drawArrays(gl.TRIANGLES, 0, 3);
          use(spark, pBuf, c); gl.uniform3f(spark.u.uW, ws, wg, wm); gl.uniform1f(spark.u.uDr, c.dr); gl.uniform1f(spark.u.uVis, Math.min(1, c.sv * 1.35 + 0.12) * (1 - 0.5 * wm) * Math.min(1, ws + wg + wm)); gl.drawArrays(gl.POINTS, 0, NS);
        }
      };
    }
    gl.useProgram(prog);
    var metal = null; try { metal = Metal(); } catch (e) { if (window.console) console.warn('metal off:', e && e.message); }
    var mesh = null, PROJ; try { mesh = Mesh(); } catch (e) { if (window.console) console.warn('racks off:', e && e.message); }
    gl.useProgram(prog);
    var isLight = false, LIGHT = { ink: 0.85, halo: 0.95 };
    function setTheme(light) {
      if (mesh) mesh.theme(light); if (metal) metal.theme(light); isLight = light;
      gl.useProgram(prog);
      gl.uniform1f(U.uLight, light ? 1 : 0);
      var base = isMobile ? 3.4 : 3.2;
      gl.uniform1f(U.uSize, light ? base * 1.95 : base * 1.28);  // paper dots are larger so the colour halo shows
      gl.uniform1f(U.uGlow, 1.45);
      gl.uniform1f(U.uInk, LIGHT.ink); gl.uniform1f(U.uHalo, LIGHT.halo);
      gl.blendEquation(light ? gl.FUNC_REVERSE_SUBTRACT : gl.FUNC_ADD);
      if (light) gl.clearColor(244 / 255, 241 / 255, 234 / 255, 1); else gl.clearColor(9 / 255, 13 / 255, 17 / 255, 1);
    }
    setTheme(root.getAttribute('data-theme') === 'light');

    var DPR0 = dpr, slow = 0, seen = 0, age = 0, bad = 0, was = 0;
    function pace(dt) {   // only for devices that stay slow: draw fewer pixels, and undo it if that did not help
      age += dt; if (bad < 0 || age < 6 || dt >= 0.05) return; slow += dt; if (++seen < 50) return;
      var av = slow / seen; slow = 0; seen = 0;
      if (was) { if (av > was * 0.88) { dpr = DPR0; bad = -1; resize(); return; } was = 0; }
      bad = av > 0.025 ? bad + 1 : 0;
      if (bad >= 3 && dpr > DPR0 * 0.72) { was = av; bad = 0; dpr = Math.max(DPR0 * 0.7, dpr * 0.84); resize(); }
    }
    function resize() {
      isMobile = innerWidth < 860;
      var cap = Math.sqrt(2.0e6 / (innerWidth * innerHeight)); if (dpr > cap) dpr = Math.max(0.6, cap); else if (bad <= 0 && !was && age < 6) dpr = Math.min(DPR0, cap);
      canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      aspect = innerWidth / innerHeight;
      PROJ = persp(FOV, aspect, 0.5, 60); gl.useProgram(prog); gl.uniform1f(U.uPixel, dpr); gl.uniformMatrix4fv(U.uProj, false, PROJ);
      CSC = innerWidth < 860 ? 0.93 : 0.98;
      scale = innerWidth < 600 ? 0.62 : (innerWidth < 1000 ? 0.8 : 1);
    }
    // keep the console clear of the headline: place the row from the headline's real right edge
    var CSC = 1, warm = 0, rowX = 4.2, PIV = [0, 0, 0]; rackPt(LAP.x, LAP.y + 0.6, (LAP.z0 + LAP.z1) / 2, 0, PIV);
    function clearText() {
      var el = document.querySelector('.hero h1 .gold'); if (!el || innerWidth < 1000) return;
      var px = el.getBoundingClientRect().right + 44, q = [0, 0, 0]; rackPt(LAP.x - RW / 2, LAP.y, LAP.z1, 0, q);
      rowX = Math.max(3.6, Math.min(7.2, (px / innerWidth * 2 - 1) * (CAMZ - q[2]) * Math.tan(FOV / 2) * aspect - q[0]));
    }
    resize(); clearText();
    listen( function () { resize(); clearText(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(clearText); setTimeout(clearText, 2200);

    var spin = 0, cs = { dr: 0, qt: 0, ph: 0, cut: 1, vis: 1, z: 0, zv: 0, mix: 0, alpha: 1, x: 0, y: innerWidth < 860 ? 2.95 : 0, rx: 0.12, mxw: 0, myw: 0 };
    if (E.from) { for (var ck in cs) if (typeof E.from.cs[ck] === 'number') cs[ck] = E.from.cs[ck]; }
    return {
      setTheme: setTheme, cs: cs, spin: function () { return spin; }, stop: function () { off.forEach(function (f) { removeEventListener('resize', f); }); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
      frame: function (t, dt) {
        pace(dt);
        // camera move: a critically damped spring follows the eased scroll, so it starts and stops softly.
        // The racks only break up once it has arrived, and it only pulls back once they are whole again.
        var zT = cs.mix > 0.03 || state.mix > 0.95 ? 1 : state.pose, OM = 5.2;
        for (var ss = 0; ss < 2; ss++) { cs.zv += (OM * OM * (zT - cs.z) - 2 * OM * cs.zv) * dt / 2; cs.z += cs.zv * dt / 2; }
        var mixT = state.mix < 0.95 && cs.mix < 0.03 && cs.z < 0.985 ? 0 : state.mix;
        cs.mix += (mixT - cs.mix) * Math.min(1, dt * 3.2);
        cs.alpha += (state.alpha - cs.alpha) * Math.min(1, dt * 2.5);
        var wide = innerWidth >= 1000;
        var tx = state.x * (wide ? rowX : 0) * (1 - Math.min(1, Math.max(0, cs.mix - 0.2)));
        if (cs.mix > 0.2 && cs.mix < 2.4 && state.active && state.active.id === 'method') tx = wide ? 4.6 : 0;
        cs.x += (tx - cs.x) * (warm < 60 ? 1 : Math.min(1, dt * 2.2));   // start in place, glide later
        var wStream = Math.max(0, 1 - Math.abs(cs.mix - 1));
        var wGold = Math.max(0, 1 - Math.abs(cs.mix - 2));
        var wMed = Math.max(0, Math.min(1, cs.mix - 2));
        var pull = Math.max(wStream, wMed);
        var w0 = Math.max(0, 1 - cs.mix);
        if (!reduce) spin += dt * (0.07 + wGold * 0.12) * (1 - pull) * (1 - w0);
        var nearest = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
        spin += (nearest - spin) * Math.min(1, dt * 2.5) * pull;
        cs.rx += ((0.12 + wGold * 0.27 - Math.max(0, 1 - cs.mix) * 0.1) - cs.rx) * Math.min(1, dt * 2);
        var nx = (E.mx() / innerWidth) * 2 - 1, ny = (E.my() / innerHeight) * 2 - 1;
        cs.mxw += (nx - cs.mxw) * Math.min(1, dt * 3); cs.myw += (ny - cs.myw) * Math.min(1, dt * 3);
        var ry = spin + cs.mxw * (0.22 - w0 * 0.14) + (reduce ? 0 : Math.sin(t * 0.3) * 0.25 * wMed) + w0 * (reduce ? 0 : Math.sin(t * 0.2) * 0.04);
        var rx = cs.rx + cs.myw * (0.12 - Math.max(0, 1 - cs.mix) * 0.08);
        cs.y += ((innerWidth < 860 ? 2.95 * w0 + (state.active && state.active.id === 'method' ? 2.5 * (1 - w0) : 0) : 0) - cs.y) * Math.min(1, dt * 3);
        var model = mul(trans(cs.x, cs.y + (state.lift || 0) * 2 * Math.tan(FOV / 2) * CAMZ, 0), mul(rotX(rx), mul(rotY(ry), scl(scale * (innerWidth < 860 ? 1 + 0.32 * w0 : 1)))));
        var halfH = Math.tan(FOV / 2) * CAMZ;
        var zz = Math.min(1, Math.max(0, cs.z)), wd = innerWidth >= 1000, tz = wd ? 11.9 : 7.0;
        var gx = (wd ? 0.46 * Math.tan(FOV / 2) * (CAMZ - tz) * aspect : 0) - cs.x, gy = wd ? -0.05 : PIV[1];
        var pose = mul(trans(PIV[0] + (gx - PIV[0]) * zz, PIV[1] + (gy - PIV[1]) * zz, PIV[2] + (tz - PIV[2]) * zz), mul(rotY(1.16 * zz), trans(-PIV[0], -PIV[1], -PIV[2])));
        gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var solid = mesh && mesh.draw(model, PROJ, reduce ? 4.0 : t, cs.mix, cs.alpha, pose, cs.z);
        var inM = state.active && state.active.id === 'method'; cs.cut += ((wd && (inM || cs.mix < 1.2) ? 1 : 0) - cs.cut) * Math.min(1, dt * 2.5);
        var mc = { model: model, t: reduce ? 4.0 : t, mix: cs.mix, x: cs.x, vis: (inM || cs.mix > 2.6 || cs.mix < 1.2 ? cs.alpha : Math.min(0.24, cs.alpha * 0.6)) * (wd ? 1 : (inM ? 0.92 : 0.8)), sv: cs.alpha, dr: cs.dr, qt: cs.qt, ph: (cs.ph += ((innerWidth < 860 && inM ? 1 : 0) - cs.ph) * Math.min(1, dt * 3)), cut: [-0.12 - 1.4 * (1 - cs.cut), 0.24 - 1.3 * (1 - cs.cut)] };
        cs.dr += (state.drain - cs.dr) * Math.min(1, dt * 3); cs.qt += (state.quiet - cs.qt) * Math.min(1, dt * 5); cs.vis += (mc.vis - cs.vis) * Math.min(1, dt * 3); mc.vis = cs.vis;
        warm++; if (metal && warm === 24) {   // prepare the metal scenes once, early and unseen, so the first scroll is already smooth
          [1.0, 1.9, 2.5].forEach(function (q) { var w = {}; for (var kk in mc) w[kk] = mc[kk]; w.mix = q; metal.solid(w); metal.light(w); });
          gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (mesh) solid = mesh.draw(model, PROJ, reduce ? 4.0 : t, cs.mix, cs.alpha, pose, cs.z);
        }
        var met = metal ? metal.solid(mc) : { s: 0, g: 0, m: 0 };
        gl.useProgram(prog); bindPoints(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(isLight ? gl.FUNC_REVERSE_SUBTRACT : gl.FUNC_ADD); gl.depthMask(false);
        gl.uniform3f(U.uMet, met.s, met.g, met.m); gl.uniform1f(U.uDr, cs.dr); gl.uniform1f(U.uCs, CSC); gl.uniform1f(U.uMet2, isLight ? 1 : 0); solid = solid || met.g > 0 || met.m > 0;
        if (solid) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(U.uSolid, solid && cs.mix < 0.6 ? 1 : 0);
        gl.uniformMatrix4fv(U.uPose, false, pose); gl.uniform1f(U.uPz, zz); gl.uniform4f(U.uRow, ROX, ROZ, RDX, RDZ); gl.uniform2f(U.uCut, wd ? mc.cut[0] : -3, wd ? mc.cut[1] : -2);
        gl.uniformMatrix4fv(U.uModel, false, model);
        gl.uniform2f(U.uMouse, nx * halfH * aspect, -ny * halfH);
        gl.uniform1f(U.uTime, reduce ? 4.0 : t);
        gl.uniform1f(U.uMix, cs.mix);
        gl.uniform1f(U.uAlpha, cs.alpha);
        gl.drawArrays(gl.POINTS, 0, N);
        if (metal) metal.light(mc);
      }
    };
  }
  return initGL();
};
