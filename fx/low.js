/* Background effects, level Low: an earlier design of this page. Loaded only when this level is on. */
(window.SITE_FX = window.SITE_FX || {}).low = function (E) {
  'use strict';
  var canvas = E.canvas, root = E.root, reduce = E.reduce, state = E.state, isMobile = innerWidth < 860, off = [];
  function listen(f) { off.push(f); addEventListener('resize', f); }
  function initGL() {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    var VS_RA = -0.62;
    var VS = [
      'attribute vec3 aP0; attribute vec3 aP1; attribute vec3 aP2; attribute vec3 aP3; attribute float aR; attribute vec2 aS; attribute vec4 aK;',
      'uniform mat4 uModel; uniform mat4 uView; uniform mat4 uProj;',
      'uniform float uTime; uniform float uSolid; uniform mat4 uPose; uniform float uPz; uniform vec4 uRow; uniform vec2 uCut; uniform float uMix; uniform float uAlpha; uniform float uSize; uniform float uPixel; uniform vec2 uMouse;',
      'varying vec3 vColor; varying float vA; varying float vS; varying float vW;',
      'void main(){',
      '  float fx = mod(aP1.x + uTime*(0.9 + aR*1.1) + 18.0, 36.0) - 18.0;',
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
      '  vec3 p1 = vec3(fx, aP1.y + sin(fx*0.32 + aP1.z*2.0 + uTime*0.4)*0.55, aP1.z);',
      '  vec3 p2 = aP2 + vec3(0.0, sin(uTime*0.9 + aP2.x*0.6 + aP2.z*0.5)*0.06, 0.0);',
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
      '  else { pos = mix(p2, p3, t); col = mix(cG, cM, t); vS = 0.0; w = mix(aK.y, aK.z, t); }',
      '  vW = w;',
      '  vec4 world = uModel * vec4(pos, 1.0);',
      '  vec2 dm = world.xy - uMouse; float dist = length(dm);',
      '  world.xy += normalize(dm + 0.0001) * smoothstep(2.8, 0.0, dist) * 0.9 * (aS.x > 0.5 ? 1.0 : 1.0 - hold);',
      '  vec4 mv = uView * world;',
      '  gl_Position = uProj * mv;',
      '  gl_PointSize = uSize * (0.62 + aR*0.62) * mix(1.0, w, 0.55) * uPixel * min(14.0 / -mv.z, 1.75);',
      '  if (seg < 0.5) vf *= mix(1.0, smoothstep(uCut.x, uCut.y, gl_Position.x / gl_Position.w), uPz * (1.0 - t));',
      '  vColor = col * (0.86 + fract(aR*7.31)*0.28);',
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
    var barsS = new Shape(), G = 9, sp = 1.05, bw = 0.62, hb = bw / 2, base = -2.6;
    for (var i = 0; i < G; i++) for (var j = 0; j < G; j++) {
      var h = 0.5 + 4.1 * (0.5 + 0.5 * Math.sin(i * 0.72 + 1.3) * Math.cos(j * 0.58 - 0.4)) * (1 - 0.3 * Math.hypot(i - 4, j - 4) / 5.7);
      var bx = (i - (G - 1) / 2) * sp, bz = (j - (G - 1) / 2) * sp;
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
      P1[o] = rnd() * 36 - 18; P1[o + 1] = (lane - (L - 1) / 2) * 0.42 + gauss() * 0.02; P1[o + 2] = Math.sin(lane * 1.7) * 1.6 + gauss() * 0.02;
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
    ['uModel', 'uView', 'uProj', 'uTime', 'uMix', 'uAlpha', 'uSize', 'uPixel', 'uMouse', 'uLight', 'uSolid', 'uPose', 'uPz', 'uRow', 'uCut', 'uInk', 'uHalo', 'uGlow'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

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
        '  if (uFade.x < -2.0) a *= 1.0 - 0.85 * smoothstep(0.78, 0.93, vC.y);',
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
          gl.uniform1f(MU.uMir, 1); gl.drawArrays(gl.TRIANGLES, 0, count);
          gl.uniform1f(MU.uMir, 0); gl.drawArrays(gl.TRIANGLES, 0, count);
          return true;
        }
      };
    }
    var FADE = [-0.12, 0.22];
    gl.useProgram(prog);
    var mesh = null, PROJ; try { mesh = Mesh(); } catch (e) { if (window.console) console.warn('racks off:', e && e.message); }
    gl.useProgram(prog);
    var LIGHT = { ink: 0.85, halo: 0.95 };
    function setTheme(light) {
      if (mesh) mesh.theme(light);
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

    function resize() {
      isMobile = innerWidth < 860;
      canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      aspect = innerWidth / innerHeight;
      PROJ = persp(FOV, aspect, 0.5, 60); gl.useProgram(prog); gl.uniformMatrix4fv(U.uProj, false, PROJ);
      scale = innerWidth < 600 ? 0.62 : (innerWidth < 1000 ? 0.8 : 1);
    }
    // keep the console clear of the headline: place the row from the headline's real right edge
    var rowX = 4.2, PIV = [0, 0, 0]; rackPt(LAP.x, LAP.y + 0.6, (LAP.z0 + LAP.z1) / 2, 0, PIV);
    function clearText() {
      var el = document.querySelector('.hero h1 .gold'); if (!el || innerWidth < 1000) return;
      var px = el.getBoundingClientRect().right + 44, q = [0, 0, 0]; rackPt(LAP.x - RW / 2, LAP.y, LAP.z1, 0, q);
      rowX = Math.max(3.6, Math.min(7.2, (px / innerWidth * 2 - 1) * (CAMZ - q[2]) * Math.tan(FOV / 2) * aspect - q[0]));
    }
    resize(); clearText();
    listen( function () { resize(); clearText(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(clearText); setTimeout(clearText, 2200);

    var spin = 0, cs = { z: 0, zv: 0, mix: 0, alpha: 1, x: 0, y: innerWidth < 860 ? 2.95 : 0, rx: 0.12, mxw: 0, myw: 0 };
    if (E.from) { for (var ck in cs) if (typeof E.from.cs[ck] === 'number') cs[ck] = E.from.cs[ck]; }
    return {
      setTheme: setTheme, cs: cs, spin: function () { return spin; }, stop: function () { off.forEach(function (f) { removeEventListener('resize', f); }); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
      frame: function (t, dt) {
        // camera move: a critically damped spring follows the eased scroll, so it starts and stops softly.
        // The racks only break up once it has arrived, and it only pulls back once they are whole again.
        var zT = cs.mix > 0.03 || state.mix > 0.95 ? 1 : state.pose, OM = 5.2;
        for (var ss = 0; ss < 2; ss++) { cs.zv += (OM * OM * (zT - cs.z) - 2 * OM * cs.zv) * dt / 2; cs.z += cs.zv * dt / 2; }
        var mixT = state.mix < 0.95 && cs.mix < 0.03 && cs.z < 0.985 ? 0 : state.mix;
        cs.mix += (mixT - cs.mix) * Math.min(1, dt * 3.2);
        cs.alpha += (state.alpha - cs.alpha) * Math.min(1, dt * 2.5);
        var wide = innerWidth >= 1000;
        var tx = state.x * (wide ? rowX : 0) * Math.max(window.SITE_STORY && SITE_STORY.on && state.active && state.active.id !== 'method' ? 0.8 : 0, 1 - Math.min(1, Math.max(0, cs.mix - 0.2)));
        if (cs.mix > 0.2 && cs.mix < 2.4 && state.active && state.active.id === 'method') tx = wide ? 4.6 : 0;
        cs.x += (tx - cs.x) * Math.min(1, dt * 2.2);
        var wStream = Math.max(0, 1 - Math.abs(cs.mix - 1));
        var wGold = Math.max(0, 1 - Math.abs(cs.mix - 2));
        var wMed = Math.max(0, Math.min(1, cs.mix - 2));
        var pull = Math.max(wStream, wMed);
        var w0 = Math.max(0, 1 - cs.mix);
        if (!reduce) spin += dt * (0.07 + wGold * 0.12) * (1 - pull) * (1 - w0);
        var nearest = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
        spin += (nearest - spin) * Math.min(1, dt * 2.5) * pull;
        cs.rx += ((0.12 + wGold * 0.42 - Math.max(0, 1 - cs.mix) * 0.1) - cs.rx) * Math.min(1, dt * 2);
        var nx = (E.mx() / innerWidth) * 2 - 1, ny = (E.my() / innerHeight) * 2 - 1;
        cs.mxw += (nx - cs.mxw) * Math.min(1, dt * 3); cs.myw += (ny - cs.myw) * Math.min(1, dt * 3);
        var ry = spin + cs.mxw * (0.22 - w0 * 0.14) + (reduce ? 0 : Math.sin(t * 0.3) * 0.25 * wMed) + w0 * (reduce ? 0 : Math.sin(t * 0.2) * 0.04);
        var rx = cs.rx + cs.myw * (0.12 - Math.max(0, 1 - cs.mix) * 0.08);
        cs.y += ((innerWidth < 860 ? 2.95 * w0 : 0) - cs.y) * Math.min(1, dt * 3);
        var model = mul(trans(cs.x, cs.y, 0), mul(rotX(rx), mul(rotY(ry), scl(scale * (innerWidth < 860 ? 1 + 0.32 * w0 : 1)))));
        var halfH = Math.tan(FOV / 2) * CAMZ;
        var zz = Math.min(1, Math.max(0, cs.z)), wd = innerWidth >= 1000, tz = wd ? 11.9 : 7.0;
        var gx = (wd ? 0.46 * Math.tan(FOV / 2) * (CAMZ - tz) * aspect : 0) - cs.x, gy = wd ? -0.05 : PIV[1];
        var pose = mul(trans(PIV[0] + (gx - PIV[0]) * zz, PIV[1] + (gy - PIV[1]) * zz, PIV[2] + (tz - PIV[2]) * zz), mul(rotY(1.16 * zz), trans(-PIV[0], -PIV[1], -PIV[2])));
        gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var solid = mesh && mesh.draw(model, PROJ, reduce ? 4.0 : t, cs.mix, cs.alpha, pose, cs.z);
        gl.useProgram(prog); bindPoints(); gl.enable(gl.BLEND); gl.depthMask(false);
        if (solid) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(U.uSolid, solid ? 1 : 0);
        gl.uniformMatrix4fv(U.uPose, false, pose); gl.uniform1f(U.uPz, zz); gl.uniform4f(U.uRow, ROX, ROZ, RDX, RDZ); gl.uniform2f(U.uCut, wd ? -0.12 : -3, wd ? 0.22 : -2);
        gl.uniformMatrix4fv(U.uModel, false, model);
        gl.uniform2f(U.uMouse, nx * halfH * aspect, -ny * halfH);
        gl.uniform1f(U.uTime, reduce ? 4.0 : t);
        gl.uniform1f(U.uMix, cs.mix);
        gl.uniform1f(U.uAlpha, cs.alpha * (1 - 0.35 * wMed));
        gl.drawArrays(gl.POINTS, 0, N);
      }
    };
  }
  return initGL();
};
