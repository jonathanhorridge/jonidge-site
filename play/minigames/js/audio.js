/* All sound is synthesised live with the Web Audio API (no sound files, nothing licensed). Original. */
(function (root) {
  'use strict';
  var ctx = null, master = null, musicGain = null, on = { sfx: true, music: true }, musicTimer = null, step = 0;
  function ac() {
    if (!ctx) {
      var A = root.AudioContext || root.webkitAudioContext; if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.12; musicGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    return ctx;
  }
  function tone(f, dur, opt) {
    opt = opt || {}; var c = ac(); if (!c) return;
    var t = c.currentTime + (opt.delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + dur);
    var v = opt.vol == null ? 0.3 : opt.vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (opt.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opt.bus || master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, opt) {
    opt = opt || {}; var c = ac(); if (!c) return;
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = opt.filter || 'bandpass'; f.frequency.value = opt.freq || 1800; g.gain.value = opt.vol || 0.25;
    s.connect(f); f.connect(g); g.connect(master); s.start(c.currentTime + (opt.delay || 0));
  }
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  var FX = {
    tap: function () { tone(660, 0.07, { type: 'triangle', vol: 0.18 }); },
    soft: function () { tone(420, 0.06, { type: 'sine', vol: 0.15 }); },
    blip: function (i) { tone(PENTA[(i || 0) % PENTA.length], 0.12, { type: 'triangle', vol: 0.22 }); },
    drop: function () { tone(520, 0.14, { type: 'sine', to: 240, vol: 0.25 }); },
    clack: function () { noise(0.05, { freq: 2500, vol: 0.3 }); tone(900, 0.04, { type: 'square', vol: 0.05 }); },
    hit: function () { tone(300, 0.08, { type: 'square', vol: 0.12, to: 180 }); noise(0.04, { freq: 1200, vol: 0.2 }); },
    bounce: function () { tone(740, 0.06, { type: 'triangle', vol: 0.18, to: 880 }); },
    score: function () { tone(523, 0.1, { type: 'triangle' }); tone(784, 0.16, { type: 'triangle', delay: 0.08 }); },
    miss: function () { tone(330, 0.22, { type: 'sawtooth', vol: 0.12, to: 160 }); },
    bad: function () { tone(200, 0.25, { type: 'square', vol: 0.12, to: 110 }); },
    pop: function () { tone(880, 0.06, { type: 'sine', to: 1500, vol: 0.25 }); noise(0.03, { freq: 3000, vol: 0.15 }); },
    bop: function () { tone(240, 0.09, { type: 'sine', to: 120, vol: 0.4 }); noise(0.04, { freq: 600, vol: 0.2 }); },
    coin: function () { tone(988, 0.07, { type: 'square', vol: 0.08 }); tone(1319, 0.18, { type: 'square', vol: 0.08, delay: 0.07 }); },
    tick: function () { tone(1200, 0.03, { type: 'square', vol: 0.06 }); },
    count: function (last) { tone(last ? 1046 : 523, last ? 0.3 : 0.12, { type: 'triangle', vol: 0.25 }); },
    chime: function (i) { var f = [523.25, 659.25, 783.99, 987.77, 1174.66][i % 5]; tone(f, 0.9, { type: 'sine', vol: 0.3, attack: 0.004 }); tone(f * 2.01, 0.5, { type: 'sine', vol: 0.06 }); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, { type: 'triangle', delay: i * 0.09, vol: 0.24 }); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.25, { type: 'triangle', delay: i * 0.12, vol: 0.2 }); }); },
    whoosh: function () { noise(0.25, { filter: 'lowpass', freq: 900, vol: 0.18 }); },
    perfect: function () { tone(1046, 0.1, { type: 'triangle' }); tone(1568, 0.25, { type: 'triangle', delay: 0.06 }); },
    flip: function () { noise(0.05, { freq: 4000, vol: 0.12 }); tone(700, 0.04, { vol: 0.08 }); }
  };
  var MEL = [0, 2, 4, 7, 4, 2, 5, 4, 0, 4, 7, 9, 7, 4, 2, 0];
  function musicStep() {
    if (!on.music || !ctx) return;
    var n = MEL[step % MEL.length], base = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];
    tone(base[n] , 0.45, { type: 'sine', vol: 0.5, bus: musicGain, attack: 0.03 });
    if (step % 4 === 0) tone(base[[0, 5, 3, 4][(step / 4) % 4 | 0]] / 2, 1.6, { type: 'triangle', vol: 0.4, bus: musicGain, attack: 0.1 });
    step++;
  }
  root.MG_AUDIO = {
    unlock: function () { ac(); },
    play: function (name, a) { if (!on.sfx || !FX[name]) return; try { FX[name](a); } catch (e) {} },
    set: function (k, v) { on[k] = !!v; if (k === 'music') { if (v) this.music(true); else this.music(false); } },
    music: function (start) {
      if (start && on.music) { if (!musicTimer && ac()) musicTimer = setInterval(musicStep, 380); }
      else if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }
  };
})(typeof self !== 'undefined' ? self : this);
