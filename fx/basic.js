/* Background effects, level Basic: an earlier design of this page. Loaded only when this level is on. */
(window.SITE_FX = window.SITE_FX || {}).basic = function (E) {
  'use strict';
  var canvas = E.canvas, root = E.root, reduce = E.reduce, state = E.state, isMobile = innerWidth < 860, off = [];
  function listen(f) { off.push(f); addEventListener('resize', f); }
  function initGL() {
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    var VS_RA = 0.62;
    var VS = [
      'attribute vec3 aP0; attribute vec3 aP1; attribute vec3 aP2; attribute vec3 aP3; attribute float aR; attribute vec2 aS; attribute vec4 aK;',
      'uniform mat4 uModel; uniform mat4 uView; uniform mat4 uProj;',
      'uniform float uTime; uniform float uMix; uniform float uAlpha; uniform float uSize; uniform float uPixel; uniform vec2 uMouse;',
      'varying vec3 vColor; varying float vA; varying float vS; varying float vW;',
      'void main(){',
      '  float fx = mod(aP1.x + uTime*(0.9 + aR*1.1) + 18.0, 36.0) - 18.0;',
      '  vec3 p0 = aP0 + vec3(sin(uTime*0.55 + aR*40.0), cos(uTime*0.47 + aR*23.0), sin(uTime*0.41 + aR*11.0))*0.01;',
      '  float vis = 1.0;',
      '  if (aS.x > 0.5) { float Lr = aS.x - 1.0; float u = fx - aS.y;',
      '    p0 = aP0 + vec3(' + Math.cos(VS_RA).toFixed(4) + ', 0.0, ' + (-Math.sin(VS_RA)).toFixed(4) + ') * (0.3*log(1.0 + exp(u/0.3))) + vec3(0.0, Lr*smoothstep(-Lr, 0.25, u), 0.0);',
      '    vis = smoothstep(-Lr - 0.25, -Lr + 0.2, u); }',
      '  vec3 p1 = vec3(fx, aP1.y + sin(fx*0.32 + aP1.z*2.0 + uTime*0.4)*0.55, aP1.z);',
      '  vec3 p2 = aP2 + vec3(0.0, sin(uTime*0.9 + aP2.x*0.6 + aP2.z*0.5)*0.06, 0.0);',
      '  vec3 p3 = aP3 * (1.0 + sin(uTime*1.2 - length(aP3.xy)*1.4)*0.012);',
      '  vec3 cB = vec3(0.80,0.52,0.33); vec3 cS = vec3(0.70,0.77,0.82); vec3 cG = vec3(0.92,0.72,0.36); vec3 cM = vec3(1.0,0.79,0.43);',
      '  vec3 c0 = mix(cB, cM, aK.w);',   // status LEDs burn warm white-gold
      '  float m = clamp(uMix, 0.0, 3.0);',
      '  float seg = min(floor(m), 2.0); float f = m - seg;',
      '  float d = aR*0.45; float t = smoothstep(d, d + 0.55, f);',
      '  vec3 pos; vec3 col;',
      '  float vf = 1.0;',
      '  float w;',   // how much this point matters in the current shape: frame edges > mesh and fill
      '  if (seg < 0.5) { pos = mix(p0, p1, t); col = mix(c0, cS, t); vf = mix(vis, 1.0, t); vS = t; w = mix(aK.x, 1.0, t); }',
      '  else if (seg < 1.5) { pos = mix(p1, p2, t); col = mix(cS, cG, t); vS = 1.0 - t; w = mix(1.0, aK.y, t); }',
      '  else { pos = mix(p2, p3, t); col = mix(cG, cM, t); vS = 0.0; w = mix(aK.y, aK.z, t); }',
      '  vW = w;',
      '  vec4 world = uModel * vec4(pos, 1.0);',
      '  vec2 dm = world.xy - uMouse; float dist = length(dm);',
      '  world.xy += normalize(dm + 0.0001) * smoothstep(2.8, 0.0, dist) * 0.9;',
      '  vec4 mv = uView * world;',
      '  gl_Position = uProj * mv;',
      '  gl_PointSize = uSize * (0.62 + aR*0.62) * mix(1.0, w, 0.55) * uPixel * (14.0 / -mv.z);',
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

    var N = isMobile ? 7000 : 14000;
    var P0 = new Float32Array(N * 3), P1 = new Float32Array(N * 3), P2 = new Float32Array(N * 3), P3 = new Float32Array(N * 3), R = new Float32Array(N);
    var K = new Float32Array(N * 4);  // per point: weight as cabinet, as gold bar, as medallion; 1 = status LED
    // cabinet row layout: local x runs along the row, local z is out of the cabinet fronts
    var S = new Float32Array(N * 2), RK = isMobile ? 7 : 10, RW = 1.3, RD = 2.1, RH = 7.0, RG = 0.32, RY0 = -3.8;
    var RA = 0.62, RDX = Math.cos(RA), RDZ = -Math.sin(RA), ROX = isMobile ? -1.9 : -3.4, ROZ = isMobile ? 6.5 : 5.0;
    function rackPt(lx, ly, lz, o) { P0[o] = ROX + lx * RDX - lz * RDZ; P0[o + 1] = ly; P0[o + 2] = ROZ + lx * RDZ + lz * RDX; }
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

    // ---- 1. a row of data-centre cabinets: closed boxes, two perforated doors each, status LEDs,
    //         back doors, both end panels, a kick plate and a cable tray running along the top
    var cab = new Shape(), XE = RK * (RW + RG) - RG, cy0 = RY0, cy1 = RY0 + RH, zf = RD / 2, zb = -RD / 2;
    for (var k = 0; k < RK; k++) {
      var x0 = k * (RW + RG), x1 = x0 + RW, xm = (x0 + x1) / 2, ym = (cy0 + cy1) / 2;
      cab.rect([x0, cy0, zf], [RW, 0, 0], [0, RH, 0], 1.35, 1.3);                         // front frame
      cab.rect([x0, cy0, zb], [RW, 0, 0], [0, RH, 0], 0.85, 0.95);                        // back frame
      [[x0, cy0], [x1, cy0], [x0, cy1], [x1, cy1]].forEach(function (q) { cab.seg([q[0], q[1], zb], [q[0], q[1], zf], 1.05, 1.05); });
      var dl = [x0 + 0.07, xm - 0.025], dr = [xm + 0.025, x1 - 0.07], dy0 = cy0 + 0.22, dy1 = cy1 - 0.16;
      [dl, dr].forEach(function (dx, side) {
        cab.rect([dx[0], dy0, zf + 0.012], [dx[1] - dx[0], 0, 0], [0, dy1 - dy0, 0], 0.8, 0.85);    // door frame
        var hx = side ? dx[0] + 0.07 : dx[1] - 0.07;                                                 // handle
        cab.seg([hx, ym - 0.42, zf + 0.04], [hx, ym + 0.42, zf + 0.04], 2.4, 1.35);
        for (var c = 1; c <= 4; c++) {                                                              // perforation columns
          var px = dx[0] + (dx[1] - dx[0]) * c / 5;
          cab.seg([px, dy0 + 0.28, zf + 0.006], [px, dy1 - 0.24, zf + 0.006], 0.42, 0.5);
        }
        var nr = 13 + (k * 3 + side) % 4;                                                           // status LEDs
        for (var r = 0; r < nr; r++) {
          if ((r * 7 + k * 3 + side * 5) % 3 === 0) continue;
          var ly = dy0 + 0.45 + (r + 0.5) * (dy1 - dy0 - 0.8) / nr, lx = side ? dx[1] - 0.12 : dx[0] + 0.12;
          cab.dot([lx, ly, zf + 0.03], 1.2, 1);
        }
      });
      cab.rect([x0 + 0.08, cy0 + 0.2, zb - 0.012], [RW - 0.16, 0, 0], [0, RH - 0.36, 0], 0.45, 0.6);  // back door
    }
    [0, XE].forEach(function (ex) {                                                                  // end panels
      [-0.55, 0, 0.55].forEach(function (zz) { cab.seg([ex, cy0 + 0.15, zz], [ex, cy1 - 0.15, zz], 0.6, 0.75); });
      cab.seg([ex, ym, zb + 0.1], [ex, ym, zf - 0.1], 0.8, 0.8);
    });
    cab.seg([-0.05, cy0 - 0.14, zf - 0.04], [XE + 0.05, cy0 - 0.14, zf - 0.04], 0.9, 0.8);           // kick plate
    var ty = cy1 + 0.34;                                                                             // cable tray
    cab.seg([-0.3, ty, 0.42], [XE + 0.3, ty, 0.42], 1.1, 1.0); cab.seg([-0.3, ty, -0.42], [XE + 0.3, ty, -0.42], 1.1, 1.0);
    for (var tx = -0.3; tx <= XE + 0.3; tx += 0.54) cab.seg([tx, ty, -0.42], [tx, ty, 0.42], 0.9, 0.8);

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
    function attr(name, data, size) {
      var loc = gl.getAttribLocation(prog, name); if (loc < 0) return;
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    attr('aP0', P0, 3); attr('aP1', P1, 3); attr('aP2', P2, 3); attr('aP3', P3, 3); attr('aR', R, 1); attr('aS', S, 2); attr('aK', K, 4);
    var U = {};
    ['uModel', 'uView', 'uProj', 'uTime', 'uMix', 'uAlpha', 'uSize', 'uPixel', 'uMouse', 'uLight', 'uInk', 'uHalo', 'uGlow'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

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
    var LIGHT = { ink: 0.85, halo: 0.95 };
    function setTheme(light) {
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
      gl.uniformMatrix4fv(U.uProj, false, persp(FOV, aspect, 0.1, 100));
      scale = innerWidth < 600 ? 0.62 : (innerWidth < 1000 ? 0.8 : 1);
    }
    resize();
    listen( resize);

    var spin = 0, cs = { mix: 0, alpha: 1, x: 0, rx: 0.12, mxw: 0, myw: 0 };
    if (E.from) { for (var ck in cs) if (typeof E.from.cs[ck] === 'number') cs[ck] = E.from.cs[ck]; }
    return {
      setTheme: setTheme, cs: cs, spin: function () { return spin; }, stop: function () { off.forEach(function (f) { removeEventListener('resize', f); }); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
      frame: function (t, dt) {
        cs.mix += (state.mix - cs.mix) * Math.min(1, dt * 3.2);
        cs.alpha += (state.alpha - cs.alpha) * Math.min(1, dt * 2.5);
        var wide = innerWidth >= 1000;
        var tx = state.x * (wide ? 4.2 : 0) * Math.max(window.SITE_STORY && SITE_STORY.on && state.active && state.active.id !== 'method' ? 0.8 : 0, 1 - Math.min(1, Math.max(0, cs.mix - 0.2)));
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
        var model = mul(trans(cs.x, 0, 0), mul(rotX(rx), mul(rotY(ry), scl(scale))));
        var halfH = Math.tan(FOV / 2) * CAMZ;
        gl.uniformMatrix4fv(U.uModel, false, model);
        gl.uniform2f(U.uMouse, nx * halfH * aspect, -ny * halfH);
        gl.uniform1f(U.uTime, reduce ? 4.0 : t);
        gl.uniform1f(U.uMix, cs.mix);
        gl.uniform1f(U.uAlpha, cs.alpha * (1 - 0.35 * wMed));
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, N);
      }
    };
  }
  return initGL();
};
