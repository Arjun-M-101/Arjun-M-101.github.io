/* Room sound for the background scenes. Off until the visitor turns it on; the sounds come from bigsoundbank.com (CC0).
   It listens to where the camera is: closer means louder and clearer, inside a cable or a chip means muffled. */
(window.SITE_FX = window.SITE_FX || {}).sound = function () {
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  var BASE = 'fx/snd/', LEN = { room: 14.8, office: 36, typing: 22, drive: 46, talk: 42 }, ctx = new AC(), out = ctx.createGain(), cut = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), CH = {}, HIT = {}, on = false, timer = 0, held = false, last = { w: '', t: 0 };
  cut.type = 'lowpass'; cut.frequency.value = 9000; cut.Q.value = 0.5; low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = 0; out.gain.value = 0; cut.connect(low); low.connect(out); out.connect(ctx.destination);
  function load(n) { return fetch(BASE + n + '.m4a').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (y, z) { ctx.decodeAudioData(b, y, z); }); }); }
  function start(n) { if (CH[n]) return; var c = CH[n] = { g: ctx.createGain() }; c.g.gain.value = 0; if (n === 'typing' && ctx.createStereoPanner) { c.p = ctx.createStereoPanner(); c.g.connect(c.p); c.p.connect(cut); } else c.g.connect(cut); load(n).then(function (b) { var s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + LEN[n]; s.connect(c.g); s.start(0, 0.2 + Math.random() * (LEN[n] - 1)); }).catch(function () { delete CH[n]; }); }
  function hit(n, v, late, same) { function play(b) { HIT[n] = b; if (!on) return; var s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v; s.buffer = b; s.playbackRate.value = same ? 1 : 0.96 + Math.random() * 0.08; s.connect(g); g.connect(out); s.start(ctx.currentTime + (late || 0)); } if (HIT[n]) play(HIT[n]); else load(n).then(play).catch(function () { /* silent */ }); }
  function mix(a, b, k) { return a + (b - a) * k; } function clamp(v) { return Math.max(0, Math.min(1, v)); }
  // scene -> how loud each recording is at the start and at the end of the camera's move, and how clear it is (Hz)
  var SC = {
    walk: { room: [0.75, 1.10], cut: [6500, 11000] }, tables: { room: [0.55, 0.32], cut: [4200, 2200] }, bars: { room: [0.50, 0.30], cut: [4000, 2200] }, end: { room: [0.40, 0.30], cut: [3000, 2200] },
    home: { room: [0.45, 0.60], cut: [2600, 3600] }, dive: { room: [0.60, 0.95], cut: [3600, 700], low: [0, 7] },
    cloud: { room: [0.70, 1.25], cut: [6000, 2600], low: [0, 5] }, fib: { room: [0.55, 0.45], cut: [420, 300], low: [6, 6] }, ver: { office: [0.75, 0.55], typing: [0.35, 0.95], cut: [6000, 11000] }, okay: { office: [0.60, 0.65], typing: [0.10, 0], cut: [9000, 9000] },
    gate: { room: [0.22, 0.40], office: [0.45, 0.25], cut: [3000, 5200] }, car: { drive: [0.55, 1.0], cut: [1500, 8000], low: [4, 0] },
    desk: { office: [1.0, 0.75], talk: [0.16, 0.05], typing: [0, 0.55], cut: [5000, 8500] }, desk2: { office: [0.70, 0.50], typing: [0.65, 1.15], cut: [8500, 12000] }, room: { office: [0.40, 0.30], talk: [0.45, 0.80], cut: [2200, 3200] }, hall: { office: [0.9, 1.15], talk: [0.60, 0.42], typing: [0, 0.15], cut: [4500, 8500] },
    market: { office: [0.6, 0.6], talk: [0.12, 0.10], cut: [3600, 6500] }, tool: { room: [0.22, 0.28], office: [0.30, 0.30], cut: [2600, 4200] }, people: { room: [0.62, 0.80], cut: [5000, 8000] }
  };
  var SEC = { about: 'walk', method: 'tables', work: 'cloud', projects: 'gate', telemetry: 'car', lakehouse: 'desk', lab: 'hall', settle: 'market', stack: 'tool', vision: 'home', contact: 'people' };
  function where() { var a = window.SITE_AT; if (a && performance.now() - a.t < 900) return a; var id = window.SITE_SECTION && window.SITE_SECTION() || ''; return { w: SEC[id] || 'walk', k: 0.6 }; }
  function step() {
    if (!on) return; var a = where(), w = /^d\d$/.test(a.w) ? 'dive' : a.w, s = SC[w] || SC.walk, k = clamp(a.k), now = ctx.currentTime, slow = w === last.w ? 0.35 : 0.9;
    Object.keys(LEN).forEach(function (n) { var v = s[n] ? mix(s[n][0], s[n][1], k) : 0; if (v > 0) start(n); if (CH[n]) { CH[n].g.gain.setTargetAtTime(v, now, slow); if (CH[n].p) CH[n].p.pan.setTargetAtTime(a.p || 0, now, 0.4); } });
    cut.frequency.setTargetAtTime(Math.exp(mix(Math.log(s.cut[0]), Math.log(s.cut[1]), k)), now, slow); low.gain.setTargetAtTime(s.low ? mix(s.low[0], s.low[1], k) : 0, now, slow);
    if (w !== last.w && w === 'people') hit('sleeve', 0.8, 0.2); last.w = w;
    var h = window.SITE_HOLD || 0; if (h && !held) { held = true; hit('hand', 1, 0); hit('sleeve', 0.7, 0.35); } else if (!h) held = false;
  }
  function lamp(l) { if (!on) return; hit(l && window.SITE_AT && performance.now() - window.SITE_AT.t < 900 ? 'tube' : 'switch', 0.5, 0, 1); }
  ['tube', 'switch', 'hand'].forEach(function (n) { load(n).then(function (b) { HIT[n] = b; }).catch(function () { /* later */ }); });
  function vis() { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); } document.addEventListener('visibilitychange', vis);
  return { set: function (v) { on = v; clearInterval(timer); if (v) { held = !!window.SITE_HOLD; ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.85, ctx.currentTime, 0.7); step(); timer = setInterval(step, 160); } else { out.gain.setTargetAtTime(0, ctx.currentTime, 0.18); setTimeout(function () { if (!on) ctx.suspend(); }, 1200); } }, lamp: lamp, ctx: ctx, dbg: function () { var o = { w: last.w, cut: Math.round(cut.frequency.value), out: +out.gain.value.toFixed(2), st: ctx.state }; Object.keys(CH).forEach(function (n) { o[n] = +CH[n].g.gain.value.toFixed(2); }); return o; } };
};
