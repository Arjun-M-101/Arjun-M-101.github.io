/* Room sound for the background scenes. Off until the visitor turns it on; the recordings come from bigsoundbank.com (CC0); the thin data tones are made for this page.
   It listens to where the camera is: closer means louder and clearer, inside a cable or a chip means muffled. */
(window.SITE_FX = window.SITE_FX || {}).sound = function () {
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  var BASE = 'fx/snd/', LEN = { room: 14.8, office: 36, typing: 30, drive: 46, talk: 42, signal: 18, rub: 6 }, KEY = { room: 'vroom', office: 'vtype', typing: 'vtype', drive: 'vcar', talk: 'vtalk', signal: 'vsig', rub: 'vhand' }, ctx = new AC(), out = ctx.createGain(), cut = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), CH = {}, HIT = {}, on = false, timer = 0, fast = 0, last = { w: '', t: 0 };
  cut.type = 'lowpass'; cut.frequency.value = 9000; cut.Q.value = 0.5; low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = 0; out.gain.value = 0; cut.connect(low); low.connect(out); out.connect(ctx.destination);
  function vol(k) { var T = window.SITE_TUNE || {}; return T[k] === undefined ? 1 : T[k]; }
  function master() { return 0.55 * vol('vol'); }
  function load(n) { return fetch(BASE + n + '.m4a?v=16').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (y, z) { ctx.decodeAudioData(b, y, z); }); }); }
  function start(n) { if (CH[n]) return; var c = CH[n] = { g: ctx.createGain() }; c.g.gain.value = 0; if (n === 'typing' && ctx.createStereoPanner) { c.p = ctx.createStereoPanner(); c.g.connect(c.p); c.p.connect(cut); } else c.g.connect(n === 'rub' ? out : cut); load(n).then(function (b) { var s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + LEN[n]; s.connect(c.g); s.start(0, 0.2 + Math.random() * (LEN[n] - 1)); }).catch(function () { delete CH[n]; }); }
  function hit(n, v, late, same) { function play(b) { HIT[n] = b; if (!on) return; var s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v; s.buffer = b; s.playbackRate.value = same ? 1 : 0.96 + Math.random() * 0.08; s.connect(g); g.connect(out); s.start(ctx.currentTime + (late || 0)); } if (HIT[n]) play(HIT[n]); else load(n).then(play).catch(function () { /* silent */ }); }
  function mix(a, b, k) { return a + (b - a) * k; } function clamp(v) { return Math.max(0, Math.min(1, v)); }
  // scene -> how loud each recording is at the start and at the end of the camera's move, and how clear it is (Hz)
  var SC = {
    walk: { room: [0.75, 1.05], cut: [6500, 11000] }, tables: { room: [0.42, 0.24], signal: [0.10, 0.16], cut: [4200, 2600] }, bars: { room: [0.36, 0.22], cut: [4000, 2200] }, end: { room: [0.16, 0.10], cut: [1600, 1100] },
    home: { room: [0.38, 0.50], signal: [0.15, 0.35], cut: [2600, 3600] }, dive: { room: [0.45, 0.60], signal: [0.35, 0.95], cut: [3600, 2200], low: [0, 4] },
    cloud: { room: [0.65, 0.85], signal: [0.25, 1.0], cut: [6000, 3600], low: [0, 3] }, fib: { room: [0.16, 0.10], signal: [1.25, 1.35], cut: [2600, 3200], low: [2, 2] }, ver: { office: [0.75, 0.60], typing: [0.35, 0.90], cut: [6000, 11000] }, okay: { office: [0.60, 0.60], typing: [0.05, 0], cut: [9000, 9000] },
    gate: { room: [0.20, 0.28], signal: [0.25, 0.60], cut: [3000, 5200] }, car: { drive: [0.55, 1.0], cut: [1500, 8000], low: [4, 0] },
    desk: { office: [1.0, 0.75], talk: [0.16, 0.05], typing: [0, 0.55], cut: [5000, 8500] }, desk2: { office: [0.70, 0.50], typing: [0.65, 1.10], cut: [8500, 12000] }, room: { office: [0.30, 0.22], talk: [0.45, 0.80], cut: [2200, 3200] }, hall: { office: [0.8, 0.9], talk: [0.60, 0.42], typing: [0, 0.10], cut: [4500, 8500] },
    market: { room: [0.14, 0.10], cut: [1500, 1900] }, tool: { room: [0.18, 0.18], cut: [1800, 2400] }, people: { room: [0.14, 0.07], cut: [1300, 900] }
  };
  // the drawn levels show racks, streams, metal and hands, no offices and no cars: they get their own quiet
  var DRAWN = { '': 'walk', about: 'walk2', method: 'calm', contact: 'people' };
  SC.walk2 = { room: [0.45, 0.45], cut: [4200, 4200] }; SC.calm = { room: [0.16, 0.16], cut: [1100, 1100] };
  function where() { var a = window.SITE_AT; if (a && performance.now() - a.t < 900) return a; var id = window.SITE_SECTION && window.SITE_SECTION() || ''; return { w: DRAWN[id] || 'calm', k: 0.6 }; }
  function step() {
    if (!on) return; var a = where(), w = /^d\d$/.test(a.w) ? 'dive' : a.w, s = SC[w] || SC.walk, k = clamp(a.k), now = ctx.currentTime, slow = w === last.w ? 0.35 : 0.9;
    Object.keys(LEN).forEach(function (n) { if (n === 'rub') return; var v = (s[n] ? mix(s[n][0], s[n][1], k) : 0) * vol(KEY[n]); if (v > 0) start(n); if (CH[n]) { CH[n].g.gain.setTargetAtTime(v, now, slow); if (CH[n].p) CH[n].p.pan.setTargetAtTime(a.p || 0, now, 0.4); } });
    cut.frequency.setTargetAtTime(Math.exp(mix(Math.log(s.cut[0]), Math.log(s.cut[1]), k)), now, slow); low.gain.setTargetAtTime(s.low ? mix(s.low[0], s.low[1], k) : 0, now, slow);
    out.gain.setTargetAtTime(master(), now, 0.3); if (w === 'people') start('rub');
    // the numbers are checked on the far side: one soft tone when they agree
    if (w === 'ver') armed = true; if (armed && (w === 'okay' || w === 'ver' && k > 0.93)) { armed = false; hit('arrive', vol('vsig')); } else if (w !== 'ver' && w !== 'okay') armed = false;
    // the index on the wall turns: a touch higher when it goes up, a touch lower when it goes down
    var m = window.SITE_TICK; if (w === 'market' && m) { if (last.i !== undefined && m.i !== last.i && m.up !== last.up && now - (last.at || 0) > 1.4) { last.at = now; hit(m.up ? 'up' : 'down', 0.9 * vol('vsig')); last.up = m.up; } if (last.i === undefined) last.up = m.up; last.i = m.i; } else last.i = undefined;
    last.w = w;
  }
  var armed = false, arm = 0; function touch() {   // cloth is heard only while the arms move, as loud as they move
    if (!on || !CH.rub) return; var a = where(), r = a.w === 'people' && window.SITE_RUB && performance.now() - window.SITE_RUB.t < 200 ? window.SITE_RUB.v : 0; arm += (Math.min(1, r) - arm) * 0.35; CH.rub.g.gain.setTargetAtTime(arm < 0.02 ? 0 : 0.42 * arm * vol('vhand'), ctx.currentTime, 0.05);
  }
  function lamp(l) { if (!on) return; hit(l && window.SITE_AT && performance.now() - window.SITE_AT.t < 900 ? 'tube' : 'switch', 0.5 * vol('vlamp'), 0, 1); }
  ['tube', 'switch', 'arrive', 'up', 'down'].forEach(function (n) { load(n).then(function (b) { HIT[n] = b; }).catch(function () { /* later */ }); });
  function vis() { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); } document.addEventListener('visibilitychange', vis);
  return { set: function (v) { on = v; clearInterval(timer); clearInterval(fast); if (v) { ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(master(), ctx.currentTime, 0.7); step(); timer = setInterval(step, 160); fast = setInterval(touch, 40); } else { out.gain.setTargetAtTime(0, ctx.currentTime, 0.18); setTimeout(function () { if (!on) ctx.suspend(); }, 1200); } }, lamp: lamp, ctx: ctx, dbg: function () { var o = { w: last.w, cut: Math.round(cut.frequency.value), out: +out.gain.value.toFixed(2), st: ctx.state }; Object.keys(CH).forEach(function (n) { o[n] = +CH[n].g.gain.value.toFixed(2); }); return o; } };
};
