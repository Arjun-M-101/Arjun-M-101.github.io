/* Background effects, levels Highest, Extreme and Realistic. Works on top of the page's own 3D scene:
   the scene is drawn into a high-range picture with smooth edges, its materials get finer light, and a small film lab
   (bloom, light shafts, contact shadows, lens blur, soft highlights) finishes the frame. Loaded only when one of these levels is on. */
(function () {
  'use strict';
  function G(a) { return (+a).toFixed(4); }
  window.SITE_FX = window.SITE_FX || {};
  SITE_FX.pro = function (Q) {   // 1 Highest, 2 Extreme, 3 Realistic
    var pick = function (a) { return a[Q - 1]; };
    var P = { q: Q, points: pick([1.3, 1.6, 1.8]), size: pick([1.0, 0.92, 0.78]), hands: pick([0.62, 0.80, 0.97]), restT: pick(['0.76', '0.88', '0.97']), restS: pick(['0.56', '0.72', '0.90']), px: pick([1.7e6, 1.8e6, 2.0e6]), dpr: 2 };

    /* ---------- the scene's shaders, in the newer shader language ---------- */
    P.es300 = function (s, vertex) {
      s = s.replace(/#extension[^\n]*\n/g, '').replace('#define FW(x) 0.012', '#define FW(x) fwidth(x)');
      s = vertex ? s.replace(/\battribute\b/g, 'in').replace(/\bvarying\b/g, 'out') : s.replace(/\bvarying\b/g, 'in').replace(/\bgl_FragColor\b/g, 'fragC').replace(/\btexture2D\b/g, 'texture');
      return '#version 300 es\n' + (vertex ? '' : 'layout(location = 0) out highp vec4 fragC;\n') + s;
    };
    function put(s, a, b) { if (s.indexOf(a) < 0) throw new Error('fx: anchor missing: ' + a.slice(0, 50)); return s.replace(a, function () { return b; }); }
    var STUDIO = [
      'vec3 studio(vec3 d){ d.x += 0.10 * sin(uT * 0.27); float up = d.y * 0.5 + 0.5; vec3 c = mix(vec3(0.016, 0.020, 0.028), vec3(0.19, 0.225, 0.28), up * up * up);',
      // a ceiling of light panels, two tall strips, the line of the horizon and a warm floor
      '  if (d.y > 0.03) { vec2 p = d.xz / d.y; float fa = exp(-dot(p, p) * 0.10); vec2 g = abs(fract(p * vec2(0.55, 0.90) + 0.5) - 0.5); float pan = (1.0 - smoothstep(0.29, 0.34, g.x)) * (1.0 - smoothstep(0.15, 0.20, g.y)); c += vec3(1.0, 0.985, 0.95) * pan * fa * 2.3 + vec3(0.9, 0.95, 1.0) * 0.20 * fa; }',
      '  float el = smoothstep(-0.55, -0.15, d.y) * (1.0 - smoothstep(0.45, 0.80, d.y)); c += vec3(1.0, 0.93, 0.82) * 1.7 * el * (1.0 - smoothstep(0.04, 0.07, abs(d.x + 0.62))) + vec3(0.72, 0.86, 1.0) * 1.5 * el * (1.0 - smoothstep(0.03, 0.05, abs(d.x - 0.74)));',
      '  c += vec3(0.55, 0.62, 0.72) * 0.50 * bx(d.y, -0.10, 0.05) + vec3(0.30, 0.25, 0.18) * 0.35 * smoothstep(0.0, -1.0, d.y); return c; }'].join('\n');
    var NOISE = 'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(vec3(i, 1.0)), hs(vec3(i + vec2(1.0, 0.0), 1.0)), f.x), mix(hs(vec3(i + vec2(0.0, 1.0), 1.0)), hs(vec3(i + vec2(1.0), 1.0)), f.x), f.y); }\nvec2 gn(vec2 p){ vec2 e = vec2(0.12, 0.0); return vec2(vn(p + e.xy) - vn(p - e.xy), vn(p + e.yx) - vn(p - e.yx)); }';
    var FLIP = 'if (dot(N, V) > 0.0) N = -N;', HOT = pick([0.8, 1.2, 0.7]);
    P.patch = function (v, f) {
      if (f.indexOf('vec3 studio(') > 0) {
        f = f.replace(/(float hs\(vec3 p\)\{[^\n]*)/, function (m) { return m + '\n' + NOISE; });
        if (Q > 1) f = f.replace(/vec3 studio\(vec3 d\)\{[\s\S]*?return c; \}/, function () { return STUDIO; });
      }
      if (f.indexOf('uniform vec2 uEdge') > 0) {   // liquid silver
        f = put(f, FLIP, FLIP + ' { vec2 rp = vec2(vQ.x * 1.5 - uT * 0.45, vQ.z * 2.1 + vQ.y * 7.0); vec2 r2 = gn(rp) ' + (Q > 1 ? '+ gn(rp * 2.7 + uT * 0.3) * 0.40' : '') + '; N = normalize(N + vec3(r2, 0.0) * ' + G(pick([0.22, 0.40, 0.50])) + '); }');
        f = put(f, '  if (uLt > 0.5) { c = mix(vec3(0.44', (Q > 1 ? '  { vec3 tf = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + fr * 1.6 + vQ.x * 0.06 + vQ.z * 0.25)); c *= mix(vec3(1.0), 0.72 + 0.56 * tf, ' + G(pick([0, 0.26, 0.05])) + '); }\n' : '') + '  c += max(c - 0.80, 0.0) * ' + G(HOT) + ';\n  if (uLt > 0.5) { c = mix(vec3(0.44');
      } else if (f.indexOf('uniform sampler2D uEng') > 0) {   // cast gold
        f = put(f, ' - 0.5)) * 0.09);', ' - 0.5)) * 0.09); { vec2 mu = q * vec2(hw, hh) * ' + G(pick([5, 7, 8])) + ' + seat * 40.0; vec2 mg = gn(mu)' + (Q > 2 ? ' + gn(mu * 3.1) * 0.35' : '') + '; N = normalize(N + (X * mg.x + (cap > 0.5 ? Z : Y) * mg.y) * ' + G(pick([0.05, 0.10, 0.085])) + '); }');
        if (Q > 2) f = put(f, 'c = mix(c, c * vec3(0.50, 0.40, 0.30), eng * 0.62);', 'c = mix(c, c * vec3(0.30, 0.22, 0.14), eng * 0.85);');
        if (Q > 1) f = put(f, 'float l = room(R),', 'float l = mix(room(R), ' + pick(['room(R)', 'room(R) * 0.62 + dot(studio(R), vec3(0.33)) * 0.58', 'room(R) * 0.52 + pow(dot(studio(R), vec3(0.33)), 1.35) * 0.34']) + ', ' + G(pick([0, 0.6, 1.0])) + '),');
        f = put(f, 'c *= ao;', 'c *= ao; if (uLt < 0.5) c += max(c - 0.72, 0.0) * ' + G(HOT) + ';');
        f = put(f, 'c = mix(c, ec, line * mix(0.92, 0.60, wet)', 'c = mix(c, ec * (uLt > 0.5 ? 1.0 : ' + G(pick([1.15, 1.3, 1.1])) + '), line * mix(' + pick(['0.85, 0.60', '0.75, 0.60', '0.42, 0.40']) + ', wet)');
      } else if (f.indexOf('uniform float uGrip') > 0) {   // the hands
        f = put(f, FLIP, FLIP + (Q > 1 ? ' if (vX.w < 0.5) { vec2 hp = vec2(vR.x - vR.z, vR.y) * 420.0; vec2 h2 = gn(hp) + gn(hp * 2.6) * 0.5; N = normalize(N + vec3(h2, 0.0) * ' + G(pick([0, 0.05, 0.035])) + '); }' : ''));
        f = put(f, '  if (far > 0.0) c +=', '  if (uLt < 0.5) c += max(c - 0.70, 0.0) * ' + G(HOT * 1.1) + ' + hi * pow(clamp(l, 0.0, 1.6), 4.0) * ' + G(pick([0.05, 0.10, 0.07])) + ';\n  if (far > 0.0) c +=');
      } else if (f.indexOf('uniform sampler2D uTerm') > 0) {   // the racks
        v = put(v, 'varying float vZ;', 'varying float vZ; varying vec3 vE; varying vec3 vEn;'); v = put(v, 'vZ = q.z;', 'vZ = q.z; vE = (uView * uModel * q).xyz; vEn = mat3(uView * uModel * uPose) * vec3(mN.x, uMir > 0.5 ? -mN.y : mN.y, mN.z);');
        f = put(f, 'varying float vZ;', 'varying float vZ; varying vec3 vE; varying vec3 vEn;');
        f = put(f, '  float ds = length(vP - uScr);', [
          '  { vec3 EV = normalize(vE), EN = normalize(vEn); if (dot(EN, EV) > 0.0) EN = -EN; vec3 r = reflect(EV, EN); float ef = pow(1.0 - max(dot(-EV, EN), 0.0), 4.0);',
          '    float gl0 = vM < 0.5 ? 0.55 : (vM < 1.5 ? 0.20 : (vM > 2.5 && vM < 3.5 ? 0.95 : (vM > 5.5 ? 0.75 : 0.0))); float s = 0.0;',
          '    if (r.y > 0.02) { vec2 p = r.xz / r.y; vec2 g = abs(fract(p * vec2(0.42, 0.75) + 0.5) - 0.5); s = (1.0 - smoothstep(0.26, 0.36, g.x)) * (1.0 - smoothstep(0.09, 0.20, g.y)) * exp(-dot(p, p) * 0.09); }',
          '    s += 0.55 * exp(-pow((r.x + 0.55 + 0.10 * sin(uT * 0.2)) / 0.10, 2.0)) * smoothstep(-0.6, 0.2, r.y); c += mix(vec3(0.62, 0.70, 0.80), vec3(0.5), uLt) * s * gl0 * (0.16 + 0.95 * ef) * ' + G(pick([0.6, 0.95, 1.15])) + ' * (1.0 - 0.6 * uLt);',
          '    if (uLt < 0.5) e *= vM > 3.5 && vM < 4.5 ? ' + G(pick([1.08, 1.12, 1.10])) + ' : ' + G(pick([1.5, 2.1, 2.3])) + '; }',
          '  float ds = length(vP - uScr);'].join('\n'));
      }
      return [v, f];
    };

    /* ---------- the film lab ---------- */
    P.post = function (gl, H) {
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no high-range colour');
      var W = 0, HH = 0, S = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), lt = false, vao = gl.createVertexArray(), tris = 0, made = [];
      var FV = '#version 300 es\nout vec2 uv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
      var FH = '#version 300 es\nprecision highp float; in vec2 uv; out vec4 o; ';
      function prog(v, f, us) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
        gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); var u = {}; us.forEach(function (k) { u[k] = gl.getUniformLocation(p, k); }); return { p: p, u: u }; }
      function target(w, h, depth) { var t = gl.createTexture(), f = gl.createFramebuffer(), d = null; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        if (depth) { d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); var r = { t: t, f: f, w: w, h: h, d: d }; made.push(r); return r; }

      var LUMA = 'float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); } ';
      var pre = prog(FV, FH + LUMA + 'uniform sampler2D a; uniform sampler2D b; uniform vec2 px; uniform float uLt; uniform float keep; void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2.0 - 1.0; vec3 c = min(texture(a, uv + d * px).rgb, vec3(24.0)); float th = mix(' + G(pick([0.62, 0.62, 0.90])) + ', 1.02, uLt), m = max(c.r, max(c.g, c.b)), k = clamp((m - th) / (th * 0.8), 0.0, 1.0); c *= k * k * (3.0 - 2.0 * k) * max(m - th * 0.75, 0.0) / max(m, 0.001); float q = 1.0 / (1.0 + lum(c)); s += c * q; w += q; } s /= w; if (keep > 0.0) s = max(s, texture(b, uv).rgb * keep - 0.002); o = vec4(max(s, 0.0), 1.0); }', ['a', 'b', 'px', 'uLt', 'keep']);
      var down = prog(FV, FH + 'uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = texture(a, uv).rgb * 4.0; c += texture(a, uv + px).rgb + texture(a, uv - px).rgb + texture(a, uv + vec2(px.x, -px.y)).rgb + texture(a, uv - vec2(px.x, -px.y)).rgb; o = vec4(c / 8.0, 1.0); }', ['a', 'px']);
      var up = prog(FV, FH + 'uniform sampler2D a; uniform vec2 px; uniform float k; void main(){ vec3 c = (texture(a, uv + vec2(px.x, 0.0)).rgb + texture(a, uv - vec2(px.x, 0.0)).rgb + texture(a, uv + vec2(0.0, px.y)).rgb + texture(a, uv - vec2(0.0, px.y)).rgb) * 2.0; c += texture(a, uv + px).rgb + texture(a, uv - px).rgb + texture(a, uv + vec2(px.x, -px.y)).rgb + texture(a, uv - vec2(px.x, -px.y)).rgb; o = vec4(c / 12.0 * k, 1.0); }', ['a', 'px', 'k']);
      var ray = prog(FV, FH + 'uniform sampler2D a; uniform vec2 sun; uniform float len; void main(){ vec2 d = (uv - sun) * len / 26.0, p = uv; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); p -= d * j; vec3 s = vec3(0.0); float w = 1.0, t = 0.0; for (int i = 0; i < 26; i++) { s += texture(a, p).rgb * w; t += w; w *= 0.945; p -= d; } o = vec4(s / t, 1.0); }', ['a', 'sun', 'len']);
      var DEP = 'uniform highp sampler2D dep; uniform vec4 uPr; float vz(vec2 q){ float n = texture(dep, q).r * 2.0 - 1.0; return uPr.w / (n + uPr.z); } ';   // distance in front of the camera
      var ao = Q < 3 ? null : prog(FV, FH + DEP + 'uniform vec2 px; vec3 at(vec2 q){ float z = vz(q); return vec3((q * 2.0 - 1.0) / uPr.xy * z, -z); } void main(){ float d0 = texture(dep, uv).r; if (d0 > 0.99995) { o = vec4(1.0); return; } vec3 p = at(uv), a = at(uv + vec2(px.x, 0.0)) - p, b = at(uv + vec2(0.0, px.y)) - p, a2 = p - at(uv - vec2(px.x, 0.0)), b2 = p - at(uv - vec2(0.0, px.y)); if (abs(a2.z) < abs(a.z)) a = a2; if (abs(b2.z) < abs(b.z)) b = b2; vec3 n = normalize(cross(a, b)); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, s = 0.0, R = 0.85; for (int i = 0; i < 11; i++) { float r = (float(i) + 0.5) / 11.0, g = j + float(i) * 2.39996; vec2 q = uv + vec2(cos(g), sin(g)) * sqrt(r) * R * uPr.xy * 0.5 / -p.z; vec3 v = at(q) - p; float l = length(v); s += max(dot(v / max(l, 0.001), n) - 0.09, 0.0) * smoothstep(R * 1.6, R * 0.3, l); } o = vec4(vec3(clamp(1.0 - s / 11.0 * 3.4, 0.0, 1.0)), 1.0); }', ['dep', 'uPr', 'px']);
      var dof = Q < 3 ? null : prog(FV, FH + DEP + 'uniform sampler2D a; uniform vec2 px; uniform vec3 foc; float coc(vec2 q){ if (texture(dep, q).r > 0.99995) return 0.0; return clamp((abs(vz(q) - foc.x) - foc.y) / 9.0, 0.0, 1.0) * foc.z; } void main(){ float c0 = coc(uv), w = 1.0, m = c0; vec3 s = min(texture(a, uv).rgb, vec3(8.0)); for (int i = 1; i < 20; i++) { float g = float(i) * 2.39996, r = sqrt(float(i) / 19.0); vec2 q = uv + vec2(cos(g), sin(g)) * r * px * 9.0; float c = coc(q), k = smoothstep(r - 0.25, r + 0.05, max(c, c0 * 0.999) ) * step(0.001, c) + 0.0001; vec3 t = min(texture(a, q).rgb, vec3(8.0)); s += t * k; w += k; } o = vec4(s / w, m); }', ['a', 'dep', 'uPr', 'px', 'foc']);
      var fin = prog(FV, FH + LUMA + [
        'uniform sampler2D a; uniform sampler2D b; uniform sampler2D r; uniform sampler2D ao; uniform sampler2D df; uniform sampler2D wide; uniform vec2 px; uniform float uLt; uniform float uT; uniform vec4 k; uniform vec3 bg; uniform vec2 cut; uniform vec3 fogC;',
        'float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); }',
        'vec3 scene(vec2 q){ vec3 c = texture(a, q).rgb;' + (Q > 2 ? ' vec4 d = texture(df, q); c = mix(c, d.rgb, smoothstep(0.03, 0.30, d.a));' : '') + ' return c; }',
        'void main(){ vec2 e = uv - 0.5; vec3 c = ' + (Q > 1 ? 'vec3(scene(uv + e * dot(e, e) * ' + G(pick([0, 0.006, 0.004])) + ').r, scene(uv).g, scene(uv - e * dot(e, e) * ' + G(pick([0, 0.006, 0.004])) + ').b)' : 'scene(uv)') + '; c = max(c, 0.0);',
        Q > 2 ? '  float A = 0.0; for (int i = 0; i < 9; i++) A += texture(ao, uv + (vec2(i % 3, i / 3) - 1.0) * px * 2.0).r; A /= 9.0; c = mix(bg, c, mix(1.0, A, uLt > 0.5 ? 0.50 : 0.95));' : '',
        '  vec3 bl = texture(b, uv).rgb, ry = texture(r, uv).rgb; float mask = mix(0.16, 1.0, smoothstep(cut.x, cut.y, uv.x * 2.0 - 1.0));',
        '  if (uLt < 0.5) { c += bl * k.x + ry * k.y * mask;',
        Q > 1 ? '    vec2 fp = uv * vec2(px.y / px.x, 1.0); float fg = vn(fp * 2.3 + vec2(uT * 0.05, -uT * 0.03)) * 0.6 + vn(fp * 5.1 - vec2(uT * 0.07, uT * 0.02)) * 0.4; fg = smoothstep(0.25, 0.95, fg); c += (texture(wide, uv).rgb * 0.9 + fogC) * fg * k.z * mask;' : '',
        '    float m = max(c.r, max(c.g, c.b)); if (m > 0.78) { float n = 0.78 + 0.22 * (1.0 - exp(-(m - 0.78) / 0.42)); c *= n / m; c = mix(c, vec3(n), smoothstep(1.3, 7.0, m) * 0.75); }',
        (Q > 2 ? '    { vec3 d = c - bg; vec3 a1 = max(d, 0.0); c = bg + d * mix(vec3(0.80), vec3(1.04, 1.03, 1.0), smoothstep(0.0, 0.42, lum(a1))); }\n' : '') + '    c *= 1.0 - k.w * smoothstep(0.35, 0.95, length(e * vec2(1.05, 1.0)) * 1.25); }',
        '  else { float lb = lum(bl); c = mix(c, vec3(1.0, 0.985, 0.95), clamp(lb * k.x * 0.9, 0.0, 0.85)); c = min(c, vec3(1.0)); }',
        '  c += (h2(gl_FragCoord.xy + fract(uT) * 61.0) - 0.5) * ' + G(pick([0.006, 0.008, 0.013])) + ' * (uLt > 0.5 ? 0.5 : 1.0); o = vec4(c, 1.0); }'].join('\n'), ['a', 'b', 'r', 'ao', 'df', 'wide', 'px', 'uLt', 'uT', 'k', 'bg', 'cut', 'fogC']);

      /* extra things in the scene: floating lens lights, beads of liquid metal, a polished floor */
      var nB = Math.round(pick([16, 34, 46]) * (H.mobile ? 0.55 : 1) * (H.lights === undefined ? 1 : Math.min(1.8, H.lights))), nD = Math.round(pick([0, 26, 40]) * (H.mobile ? 0.6 : 1));
      var bok = prog('#version 300 es\nprecision highp float; uniform float uT; uniform float n; uniform float ph; uniform vec2 mv; uniform float uSc; uniform vec2 cut; out float A; out float S; out float K; float h(float x){ return fract(sin(x * 91.3458) * 47453.5453); } void main(){ float i = float(gl_VertexID), z = h(i + 1.0); vec2 p = vec2(h(i + 7.0), h(i + 13.0)); p.x = fract(p.x + uT * 0.006 * (h(i + 3.0) - 0.4)) * 2.4 - 1.2; p.y = fract(p.y + uT * (0.006 + 0.012 * z) + uSc * (0.10 + 0.35 * z)) * 2.4 - 1.2; p += mv * (0.02 + 0.06 * z); A = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (0.3 + z * 0.6) + i * 4.0), 2.0)) * mix(1.0, 0.35, z) * mix(0.10, 1.0, smoothstep(cut.x, cut.y, p.x)); S = z; K = h(i + 21.0); gl_Position = vec4(p, 0.0, 1.0); gl_PointSize = (7.0 + 62.0 * z * z) * ph; }',
        '#version 300 es\nprecision highp float; in float A; in float S; in float K; uniform vec3 c1; uniform vec3 c2; uniform float uLt; uniform float vis; out vec4 o; void main(){ vec2 d = gl_PointCoord * 2.0 - 1.0; float r = length(d), e = 0.05 + 0.25 * (1.0 - S); float disc = smoothstep(1.0, 1.0 - e, r), rim = smoothstep(0.55, 0.95, r) * disc; vec3 c = mix(c1, c2, K); float a = (disc * 0.55 + rim * 0.55) * A * vis; o = uLt > 0.5 ? vec4(c, a * 0.30) : vec4(c * a * 0.155, 1.0); }', ['uT', 'n', 'ph', 'mv', 'uSc', 'cut', 'c1', 'c2', 'uLt', 'vis']);
      var bead = nD ? prog(['#version 300 es\nprecision highp float; uniform mat4 M; uniform mat4 J; uniform float uT; uniform vec3 uW; uniform float hp; uniform vec2 lift; out float rad; out vec3 C; out float fa; out float gk;', H.RIB,
        'float h(float x){ return fract(sin(x * 91.3458) * 47453.5453); } void main(){ float i = float(gl_VertexID), a = h(i + 1.0), b = h(i + 9.0), c = h(i + 17.0);',
        '  float x = mod(a * 50.0 + uT * (0.7 + b * 0.9), 50.0) - 25.0; vec3 q = rib(x, floor(b * 5.0), c * 2.0 - 1.0, uT); float an = uT * (0.6 + a) + i; vec3 ps = q + vec3(0.0, cos(an), sin(an)) * (0.30 + 0.45 * c);',
        '  float t = fract(uT * (0.018 + 0.02 * b) + a); vec3 pg = vec3((b - 0.5) * 11.0, -4.0 + t * 11.0, (c - 0.5) * 8.0 - 1.0); pg.x += sin(uT * 0.5 + i) * 0.3;',
        '  float g = a * 6.2832 + uT * (0.10 + 0.07 * b), rr = 4.6 + 4.6 * c; vec3 pm = vec3(cos(g) * rr * 1.25, sin(g) * rr * 0.62, sin(g * 1.7 + i) * 2.4) * lift.x + vec3(0.0, lift.y, 0.0);',
        '  float s = uW.x + uW.y + uW.z; vec3 p = (ps * uW.x + pg * uW.y + pm * uW.z) / max(s, 0.001); rad = (0.05 + 0.17 * pow(c, 3.0) + 0.02 * b) * mix(1.0, 0.75, uW.z) * smoothstep(0.0, 0.35, s) * mix(1.0, smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.8, t), uW.y / max(s, 0.001)); gk = (uW.y + uW.z) / max(s, 0.001);',
        '  vec4 w = M * vec4(p, 1.0); w.z -= 19.0; C = w.xyz; gl_Position = J * w; fa = smoothstep(-31.0, -24.0, w.z); gl_PointSize = 2.0 * rad * J[1][1] * hp / -w.z + 2.0; if (s < 0.02) gl_Position = vec4(9.0); }'].join('\n'),
        ['#version 300 es\nprecision highp float; in float rad; in vec3 C; in float fa; in float gk; uniform mat4 J; uniform float uT; uniform float uLt; uniform vec2 cut; uniform vec2 res; uniform float vis; out vec4 o; float bx(float x, float c, float w){ x = (x - c) / w; return exp(-x * x); }', STUDIO,
        'void main(){ vec2 d = gl_PointCoord * 2.0 - 1.0; d.y = -d.y; float r = length(d); if (r > 1.0) discard; vec3 n = vec3(d, sqrt(1.0 - r * r)), V = normalize(C), R = reflect(V, n); float fr = pow(1.0 - n.z, 3.0), l; vec3 e = studio(R); l = dot(e, vec3(0.33));',
        '  vec3 s = e * vec3(0.92, 0.97, 1.05) + fr * 0.5, g = mix(mix(vec3(0.10, 0.05, 0.01), vec3(0.95, 0.66, 0.22), smoothstep(0.03, 0.60, l + 0.06)), vec3(1.0, 0.94, 0.74), smoothstep(0.5, 1.2, l)) + vec3(0.9, 0.55, 0.18) * fr * 0.7; vec3 c = mix(s, g, gk); c += max(c - 0.8, 0.0) * 1.3;',
        '  if (uLt > 0.5) c = mix(mix(vec3(0.42, 0.47, 0.54), vec3(0.96), smoothstep(0.05, 0.9, l)), mix(vec3(0.60, 0.36, 0.05), vec3(1.0, 0.90, 0.62), smoothstep(0.05, 1.0, l)), gk);',
        '  vec4 q = J * vec4(C + n * rad, 1.0); gl_FragDepth = q.z / q.w * 0.5 + 0.5; float m = mix(0.06, 1.0, smoothstep(cut.x, cut.y, gl_FragCoord.x / res.x * 2.0 - 1.0)); o = vec4(c, smoothstep(1.0, 0.86, r) * fa * vis * m); }'].join('\n'), ['M', 'J', 'uT', 'uW', 'hp', 'lift', 'uLt', 'cut', 'res', 'vis']) : null;
      var flo = Q < 2 ? null : prog(['#version 300 es\nprecision highp float; uniform mat4 M; uniform mat4 J; uniform mat4 O; uniform vec4 row; uniform vec4 ext; uniform float fy; out vec2 L; out float Z; out vec2 N; void main(){ vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vec2 l = mix(ext.xy, ext.zw, c); L = l; vec4 p = O * vec4(row.x + l.x * row.z - l.y * row.w, fy, row.y + l.x * row.w + l.y * row.z, 1.0); Z = p.z; vec4 w = M * p; w.z -= 19.0; gl_Position = J * w; N = gl_Position.xy / gl_Position.w; }'].join('\n'),
        '#version 300 es\nprecision highp float; in vec2 L; in float Z; in vec2 N; uniform vec3 bg; uniform float uLt; uniform float uT; uniform float vis; uniform vec2 cut; uniform float zf; out vec4 o; float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); } void main(){ vec2 t = L / 2.16; vec2 s = abs(fract(t) - 0.5), w = fwidth(t) * 1.2 + 0.006; float seam = max(smoothstep(0.5 - w.x, 0.5, s.x), smoothstep(0.5 - w.y, 0.5, s.y)); float d = max(L.y - zf, 0.0), rough = vn(L * 1.7) * 0.6 + vn(L * 6.0) * 0.4; vec3 c = uLt > 0.5 ? mix(bg * 0.93, bg * 1.01, rough) : vec3(0.020, 0.026, 0.033) * (0.7 + 0.6 * rough); float pool = exp(-d * 0.55) * (0.55 + 0.45 * cos(L.x / 2.16 * 6.2832 - 3.14159)); if (uLt < 0.5) c += vec3(0.95, 0.68, 0.36) * pool * 0.085 * (0.6 + 0.8 * rough) + vec3(0.35, 0.45, 0.55) * 0.02 * exp(-d * 0.2); c = mix(c, uLt > 0.5 ? bg * 0.80 : c * 0.25, seam * 0.75); float a = (uLt > 0.5 ? 0.72 : 0.50) + 0.22 * rough + 0.2 * seam; float fog = smoothstep(8.5, -4.0, Z); c = mix(c, bg, fog * 0.85); a *= vis * smoothstep(cut.x, cut.y, N.x) * smoothstep(17.0, 9.0, d); o = vec4(c, clamp(a, 0.0, 1.0)); }', ['M', 'J', 'O', 'row', 'ext', 'fy', 'bg', 'uLt', 'uT', 'vis', 'cut', 'zf']);

      var ms, scn, half, mips, trail, rays, aoT, dofT, ti = 0;
      function wipe() { made.forEach(function (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); if (r.d) gl.deleteTexture(r.d); }); made = []; if (ms) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); } }
      function bind(u, t, loc) { gl.activeTexture(gl.TEXTURE8 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, 8 + u); }
      function draw(p, t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : HH); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      var clampBg = function () { return lt ? [244 / 255, 241 / 255, 234 / 255] : [9 / 255, 13 / 255, 17 / 255]; };
      return {
        theme: function (l) { lt = l; },
        size: function (w, h) {
          if (w === W && h === HH) return; wipe(); W = w; HH = h;
          var f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, gl.RGBA16F, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, gl.DEPTH_COMPONENT24, w, h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); ms = { f: f, c: c, d: d };
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fx: frame not complete');
          var cc = gl.getParameter(gl.COLOR_CLEAR_VALUE); scn = target(w, h, Q > 2); var x = w >> 1, y = h >> 1; mips = []; for (var i = 0; i < 6 && x > 8 && y > 8; i++) { mips.push(target(x, y)); x >>= 1; y >>= 1; }
          trail = [target(w >> 1, h >> 1), target(w >> 1, h >> 1)]; rays = target(w >> 2, h >> 2); if (Q > 2) { aoT = target(w >> 1, h >> 1); dofT = target(w >> 1, h >> 1); }
          gl.clearColor(cc[0], cc[1], cc[2], cc[3]); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
        },
        begin: function () { gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, HH); },
        floor: function (c) {   // under the racks, over their reflection
          if (!flo || c.dis > 0.98) return; gl.bindVertexArray(vao); gl.useProgram(flo.p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          var u = flo.u, b = clampBg(); gl.uniformMatrix4fv(u.M, false, c.model); gl.uniformMatrix4fv(u.J, false, c.proj); gl.uniformMatrix4fv(u.O, false, c.pose); gl.uniform4fv(u.row, c.row); gl.uniform4fv(u.ext, c.ext); gl.uniform1f(u.fy, c.fy); gl.uniform1f(u.zf, c.zf);
          gl.uniform3f(u.bg, b[0], b[1], b[2]); gl.uniform1f(u.uLt, lt ? 1 : 0); gl.uniform1f(u.vis, c.vis * (1 - Math.min(1, c.dis * 2.2))); gl.uniform2f(u.cut, c.cut[0], c.cut[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND);
        },
        beads: function (c) {
          if (!bead) return; gl.bindVertexArray(vao); gl.useProgram(bead.p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          var u = bead.u; gl.uniformMatrix4fv(u.M, false, c.model); gl.uniformMatrix4fv(u.J, false, c.proj); gl.uniform1f(u.uT, c.t); gl.uniform3f(u.uW, c.w[0], c.w[1], c.w[2]); gl.uniform1f(u.hp, HH / 2); gl.uniform2f(u.lift, c.put[0], c.put[1]); gl.uniform1f(u.uLt, lt ? 1 : 0); gl.uniform2f(u.cut, c.cut[0], c.cut[1]); gl.uniform2f(u.res, W, HH); gl.uniform1f(u.vis, c.vis);
          gl.drawArrays(gl.POINTS, 0, nD); gl.bindVertexArray(null); gl.disable(gl.BLEND);
        },
        end: function (c) {
          var u = bok.u, b = clampBg(), i; gl.bindVertexArray(vao); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); if (lt) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);
          gl.useProgram(bok.p); gl.uniform1f(u.uT, c.t); gl.uniform1f(u.ph, c.dpr); gl.uniform2f(u.mv, c.mouse[0], c.mouse[1]); gl.uniform1f(u.uSc, (window.scrollY || 0) / innerHeight); gl.uniform2f(u.cut, c.cut[0], c.cut[1]); gl.uniform1f(u.uLt, lt ? 1 : 0); gl.uniform1f(u.vis, c.vis);
          var s = c.w[0], g = c.w[1] + c.w[2], r = Math.max(0, 1 - s - g); gl.uniform3f(u.c1, 0.98 * r + 0.62 * s + 1.0 * g, 0.58 * r + 0.78 * s + 0.70 * g, 0.30 * r + 1.0 * s + 0.26 * g); gl.uniform3f(u.c2, 0.55 * r + 0.95 * s + 1.0 * g, 0.72 * r + 0.98 * s + 0.90 * g, 0.92 * r + 1.0 * s + 0.62 * g); gl.drawArrays(gl.POINTS, 0, nB); gl.disable(gl.BLEND);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scn.f); gl.blitFramebuffer(0, 0, W, HH, 0, 0, W, HH, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (scn.d) gl.blitFramebuffer(0, 0, W, HH, 0, 0, W, HH, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
          // bright parts, with a short memory so that moving lights leave a trace
          var T = trail[ti ^= 1], L = trail[ti ^ 1]; gl.useProgram(pre.p); bind(0, scn.t, pre.u.a); bind(1, L.t, pre.u.b); gl.uniform2f(pre.u.px, 0.5 / W, 0.5 / HH); gl.uniform1f(pre.u.uLt, lt ? 1 : 0); gl.uniform1f(pre.u.keep, Q > 1 && c.dt > 0 ? Math.exp(-c.dt * pick([0, 5.5, 8])) : 0); draw(pre, T);
          gl.useProgram(down.p); var src = T; for (i = 0; i < mips.length; i++) { bind(0, src.t, down.u.a); gl.uniform2f(down.u.px, 1 / src.w, 1 / src.h); draw(down, mips[i]); src = mips[i]; }
          var bs = mips.length - 1; gl.useProgram(ray.p); bind(0, mips[1].t, ray.u.a); gl.uniform2f(ray.u.sun, c.sun[0], c.sun[1]); gl.uniform1f(ray.u.len, c.sun[3]); draw(ray, rays);
          gl.useProgram(up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (i = bs; i > 0; i--) { bind(0, mips[i].t, up.u.a); gl.uniform2f(up.u.px, 1 / mips[i].w, 1 / mips[i].h); gl.uniform1f(up.u.k, pick([0.85, 0.95, 0.92])); draw(up, mips[i - 1]); } gl.disable(gl.BLEND);
          if (Q > 2) { var J = c.proj; gl.useProgram(ao.p); bind(0, scn.d, ao.u.dep); gl.uniform4f(ao.u.uPr, J[0], J[5], J[10], J[14]); gl.uniform2f(ao.u.px, 1 / W, 1 / HH); draw(ao, aoT);
            gl.useProgram(dof.p); bind(0, scn.t, dof.u.a); bind(1, scn.d, dof.u.dep); gl.uniform4f(dof.u.uPr, J[0], J[5], J[10], J[14]); gl.uniform2f(dof.u.px, 1 / W, 1 / HH); gl.uniform3f(dof.u.foc, c.focus[0], c.focus[1], c.focus[2]); draw(dof, dofT); }
          gl.useProgram(fin.p); u = fin.u; bind(0, scn.t, u.a); bind(1, mips[0].t, u.b); bind(2, rays.t, u.r); bind(5, mips[Math.min(3, bs)].t, u.wide); if (Q > 2) { bind(3, aoT.t, u.ao); bind(4, dofT.t, u.df); }
          gl.uniform2f(u.px, 1 / W, 1 / HH); gl.uniform1f(u.uLt, lt ? 1 : 0); gl.uniform1f(u.uT, c.t); gl.uniform3f(u.bg, b[0], b[1], b[2]); gl.uniform2f(u.cut, c.cut[0], c.cut[1]); gl.uniform4f(u.k, lt ? 1.0 : pick([0.22, 0.27, 0.15]), c.sun[2] * pick([0.60, 0.95, 0.60]), pick([0, 0.42, 0.34]) * c.vis, pick([0.05, 0.16, 0.28])); gl.uniform3f(u.fogC, (0.030 * r + 0.012 * s + 0.032 * g), (0.020 * r + 0.018 * s + 0.021 * g), (0.014 * r + 0.028 * s + 0.007 * g)); draw(fin, null);
          gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.depthMask(true);
        }
      };
    };
    return P;
  };
})();
