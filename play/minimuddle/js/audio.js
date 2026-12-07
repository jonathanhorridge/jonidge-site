/* Sound for Minimuddle. Most effects are synthesised live with the Web Audio API (original code). M2 adds a few short
 * bundled clips made for this app with ElevenLabs (see ASSETS.md), a sound mood per game and music that reacts to the
 * round (A.intensity 0..1). Clips are lazy-loaded per game from www/audio/ and every clip has a synth fallback, so
 * audio still works if a file can't be decoded (or under file://). Nothing is fetched from the network. */
(function (root) {
  'use strict';
  var ctx = null, master = null, musicGain = null, sfxGain = null, on = { sfx: true, music: true }, vol = { sfx: 0.8, music: 0.6 }, musicTimer = null, step = 0;
  var M = root.MG_AUDIO_MOODS || null;   // filled in below
  function ac() {
    if (!ctx) {
      var A = root.AudioContext || root.webkitAudioContext; if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = vol.sfx; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.12; musicGain.connect(master);
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5;
      loopGain = ctx.createGain(); loopGain.gain.value = 0.0001; lp.connect(loopGain); loopGain.connect(master);
    }
    if (ctx.state === 'suspended' && !bg) ctx.resume().catch(function () {});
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
    o.connect(g); g.connect(opt.bus || sfxGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, opt) {
    opt = opt || {}; var c = ac(); if (!c) return;
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = opt.filter || 'bandpass'; f.frequency.value = opt.freq || 1800; g.gain.value = opt.vol || 0.25;
    s.connect(f); f.connect(g); g.connect(opt.bus || sfxGain); s.start(c.currentTime + (opt.delay || 0));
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
  var want = true, lp = null, loopGain = null, loopSrc = null, loopG = null, loopName = null, inten = 0, mood = null, mstate = 'off', bg = false;
  var buf = {}, loading = {};
  function trimmed(b) {   // drop codec padding/silence at both ends so a decoded loop wraps without a gap
    var d = b.getChannelData(0), n = d.length, a = 0, z = n - 1; while (a < n && Math.abs(d[a]) < 1e-4) a++; while (z > a && Math.abs(d[z]) < 1e-4) z--;
    return { start: a / b.sampleRate, end: (z + 1) / b.sampleRate };
  }
  /** lazy-load bundled clips (resolved by name -> audio/<name>.mp3); failures fall back to synth silently */
  function load(names) {
    var c = ac(); if (!c || !root.fetch || (root.location && root.location.protocol === 'file:')) return Promise.resolve();
    return Promise.all((names || []).map(function (n) {
      if (buf[n] || loading[n]) return loading[n] || null;
      loading[n] = root.fetch('audio/' + n + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (res, rej) { var p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); })
        .then(function (b) { buf[n] = b; buf[n].trim = trimmed(b); }).catch(function () { buf[n] = null; }).then(function () { delete loading[n]; });
      return loading[n];
    }));
  }
  function clip(name, o) {
    var c = ctx, b = buf[name]; if (!c || !b) return false; o = o || {};
    var s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol == null ? 0.9 : o.vol;
    s.connect(g); g.connect(sfxGain); s.start(c.currentTime + (o.delay || 0), b.trim ? b.trim.start : 0); return true;
  }
  function musicStep() {   // synth layer: the melody in the hub / when clips are missing, a ticking pulse that grows with intensity in a round
    if (!on.music || !ctx) return;
    var md = mood || (M && M.hub), base = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25].map(function (f) { return f * ((md && md.key) || 1); });
    if (!loopSrc) {
      var n = MEL[step % MEL.length];
      tone(base[n], 0.45, { type: (md && md.wave) || 'sine', vol: 0.5, bus: musicGain, attack: 0.03 });
      if (step % 4 === 0) tone(base[[0, 5, 3, 4][(step / 4) % 4 | 0]] / 2, 1.6, { type: 'triangle', vol: 0.4, bus: musicGain, attack: 0.1 });
    }
    if (mstate === 'round' && inten > 0.35) {   // tension pulse: hats on every step, a low heartbeat on the beat when it is really close
      noise(0.03, { freq: 7000, vol: 0.05 + inten * 0.08, filter: 'highpass', bus: musicGain });
      if (inten > 0.7 && step % 2 === 0) tone(base[0] / 4, 0.18, { type: 'sine', vol: 0.5, bus: musicGain, attack: 0.005 });
    }
    step++;
  }
  /** GT M3.1: every loop has its OWN gain (src -> own gain -> filter -> loop level), so a switch fades only the outgoing loop out while the new one fades in */
  function stopLoop() { if (loopSrc) { try { var s = loopSrc, g = loopG; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); setTimeout(function () { try { s.stop(); s.disconnect(); g.disconnect(); } catch (e) {} }, 700); } catch (e) {} loopSrc = null; loopG = null; loopName = null; } }
  function startLoop(name) {
    if (!ctx || !on.music) return; if (loopName === name && loopSrc) return; stopLoop();
    var b = buf[name]; if (!b) { load([name]).then(function () { if (mstate !== 'off' && wantLoop() === name && buf[name]) startLoop(name); }); return; }
    var s = ctx.createBufferSource(); s.buffer = b; s.loop = true; if (b.trim) { s.loopStart = b.trim.start; s.loopEnd = b.trim.end; }
    var lg = ctx.createGain(); lg.gain.value = 0.0001; s.connect(lg); lg.connect(lp); lg.gain.setTargetAtTime(1, ctx.currentTime + 0.05, 0.25);
    s.start(ctx.currentTime + 0.02, b.trim ? b.trim.start : 0); loopSrc = s; loopG = lg; loopName = name; applyIntensity(true);
  }
  function wantLoop() { var md = mstate === 'hub' ? (M && M.hub) : mood; return md && md.loop ? 'music_' + md.loop : null; }
  function applyIntensity(fade) {
    if (!ctx) return; var t = ctx.currentTime, md = mstate === 'hub' ? (M && M.hub) : mood || {}, x = mstate === 'round' ? inten : 0;
    var level = mstate === 'off' || !on.music ? 0.0001 : vol.music * 0.5 * (0.75 + 0.25 * x);
    loopGain.gain.setTargetAtTime(level, t, fade ? 0.3 : 0.08);
    lp.frequency.setTargetAtTime(M ? M.cutoff(md, x) : 2400, t, 0.25);
    if (loopSrc) loopSrc.playbackRate.setTargetAtTime(M ? M.rate(md, x) : 1, t, 0.4);
    musicGain.gain.setTargetAtTime(mstate === 'off' || !on.music ? 0.0001 : 0.12 * vol.music / 0.6, t, 0.1);
  }
  /** GT M2 MJ1: stop the AudioContext and the music loop when the tab or app is hidden (hub included), and resume on return. */
  function background() {
    if (bg) return; bg = true;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (ctx && ctx.state === 'running') ctx.suspend().catch(function () {});
  }
  function foreground() {
    if (!bg) return; bg = false;
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
    if (mstate !== 'off' && on.music && ctx && !musicTimer) musicTimer = setInterval(musicStep, 380);
  }
  function bindBg() {
    var doc = root.document;
    if (doc && doc.addEventListener) {
      doc.addEventListener('visibilitychange', function () { if (doc.hidden) background(); else foreground(); });
      if (root.addEventListener) { root.addEventListener('pagehide', background); root.addEventListener('pageshow', foreground); }
    }
    var N = root.MGNative;
    if (N && N.App && N.App.addListener) {
      try {
        N.App.addListener('appStateChange', function (st) { if (st && st.isActive) foreground(); else background(); });
        N.App.addListener('pause', background);
        N.App.addListener('resume', foreground);
      } catch (e) {}
    }
  }
  bindBg();
  root.MG_AUDIO = {
    unlock: function () { if (!bg) ac(); },
    background: background, foreground: foreground,
    play: function (name, a) {
      if (!on.sfx) return; var c = ac(); if (!c) return;
      var o = M ? M.sfxFor(mood, name) : null;   // the game's mood may swap a synth effect for a bundled clip
      if (o && clip(o.clip, o)) return;
      if (!FX[name]) return; try { FX[name](a); } catch (e) {}
    },
    set: function (k, v) { on[k] = !!v; if (k === 'music') this.music(v ? want : false, true); },
    volume: function (k, v) { vol[k] = Math.max(0, Math.min(1, +v || 0)); if (!ctx) return; if (k === 'sfx') sfxGain.gain.setTargetAtTime(Math.max(0.0001, vol.sfx), ctx.currentTime, 0.05); else applyIntensity(); },
    /** set the sound mood for a game id (or null for the hub); lazy-loads that game's clips */
    mood: function (id) { mood = id && M ? M.get(id) : null; inten = 0; if (mood && ac()) load(M.clipsFor(id)); },
    /** 0..1: how tense the round is right now (time running out, a close score) */
    intensity: function (x) { x = Math.max(0, Math.min(1, +x || 0)); if (Math.abs(x - inten) < 0.02) return; inten = x; applyIntensity(); },
    /** music(true) in the hub, music('round') during a game, music(false) to stop */
    music: function (start, keep) {
      if (start && !keep) want = start;
      mstate = !start || !on.music ? 'off' : start === 'round' ? 'round' : 'hub'; if (mstate === 'hub') { mood = null; inten = 0; }
      if (mstate !== 'off' && ac()) { if (!musicTimer) musicTimer = setInterval(musicStep, 380); var w = wantLoop(); if (w) startLoop(w); else stopLoop(); applyIntensity(true); }
      else { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } stopLoop(); if (ctx) applyIntensity(); }
    },
    load: load,
    state: function () { return { mood: mood && mood.id, intensity: inten, music: mstate, loop: loopName, hidden: bg, ctx: ctx && ctx.state, vol: { sfx: vol.sfx, music: vol.music }, loaded: Object.keys(buf).filter(function (k) { return !!buf[k]; }) }; }
  };
})(typeof self !== 'undefined' ? self : this);
