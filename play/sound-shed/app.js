(() => {
  "use strict";
  const KEY = "jonidge.soundshed.v1";
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const LAYERS = [
    { id: "rain", name: "Soft Rain", icon: "🌧️", pro: false },
    { id: "downpour", name: "Heavy Downpour", icon: "⛈️", pro: true },
    { id: "thunder", name: "Distant Thunder", icon: "🌩️", pro: true },
    { id: "ocean", name: "Ocean Waves", icon: "🌊", pro: false },
    { id: "fire", name: "Cozy Fireplace", icon: "🔥", pro: false },
    { id: "cafe", name: "Café Hum", icon: "☕", pro: true },
    { id: "fan", name: "Cooling Fan", icon: "🌀", pro: false },
    { id: "wind", name: "Forest Wind", icon: "🌲", pro: false },
    { id: "crickets", name: "Night Crickets", icon: "🦗", pro: true },
    { id: "stream", name: "Stream / Brook", icon: "💧", pro: true },
    { id: "pink", name: "Pink Noise", icon: "🌸", pro: false },
    { id: "brown", name: "Brown Noise", icon: "🟤", pro: false },
  ];
  const PRESETS = [
    { id: "deepwork", name: "Deep Work", icon: "🎯", pro: false, mix: { brown: 70, fan: 25 } },
    { id: "rainstudio", name: "Rainy Studio", icon: "🌧️", pro: false, mix: { rain: 75, brown: 20 } },
    { id: "library", name: "Cozy Library", icon: "📚", pro: false, mix: { fire: 55, rain: 35, brown: 15 } },
    { id: "coding", name: "Coding Flow", icon: "💻", pro: false, mix: { pink: 45, fan: 35, rain: 20 } },
    { id: "reading", name: "Quiet Reading", icon: "📖", pro: false, mix: { fire: 40, rain: 25, wind: 15 } },
    { id: "stormdesk", name: "Stormy Desk", icon: "⛈️", pro: true, mix: { downpour: 70, thunder: 45, wind: 25 } },
    { id: "coastal", name: "Coastal Breeze", icon: "🌊", pro: true, mix: { ocean: 70, wind: 35 } },
    { id: "train", name: "Train Cabin", icon: "🚆", pro: true, mix: { brown: 55, fan: 30, wind: 15 } },
    { id: "forest", name: "Forest Stream", icon: "🌲", pro: true, mix: { stream: 65, wind: 30, crickets: 20 } },
    { id: "cafe", name: "Café Corner", icon: "☕", pro: true, mix: { cafe: 65, rain: 30 } },
    { id: "night", name: "Summer Night", icon: "🌙", pro: true, mix: { crickets: 60, wind: 25, stream: 20 } },
    { id: "whitenoise", name: "Brown Noise Only", icon: "🟤", pro: false, mix: { brown: 80 } },
  ];
  const TONES = [
    { id: "warm", name: "Warm", eq: [4, 0, -5] },
    { id: "balanced", name: "Balanced", eq: [0, 0, 0] },
    { id: "bright", name: "Bright", eq: [-4, 0, 5] },
    { id: "custom", name: "Custom", eq: null },
  ];
  const THEMES = [
    { id: "sky", name: "Sky", pro: false, c: ["#7cc7ff", "#a78bfa", "#10141c"] },
    { id: "violet", name: "Violet", pro: false, c: ["#b69cff", "#ff8fd6", "#150f24"] },
    { id: "deep", name: "Deep Sea", pro: false, c: ["#38e1d0", "#4f8cff", "#050a18"] },
    { id: "ember", name: "Ember", pro: true, c: ["#ffab5e", "#ff6f61", "#1d120d"] },
    { id: "forest", name: "Forest", pro: true, c: ["#6fdc9c", "#d0e36a", "#0b1812"] },
    { id: "rose", name: "Rose", pro: true, c: ["#ff9cc0", "#ffc79c", "#1d1018"] },
    { id: "mono", name: "Mono", pro: true, c: ["#ededed", "#a6a6a6", "#0f0f10"] },
    { id: "paper", name: "Paper", pro: true, c: ["#3b6fd8", "#8b5cf6", "#f3efe7"] },
    { id: "sand", name: "Sand", pro: true, c: ["#e8c98a", "#c9a36a", "#1b1812"] },
  ];
  const MIX_ICONS = ["🎧", "🌧️", "🔥", "🌊", "📚", "💻", "🌲", "☕", "🌙", "✨", "🎹", "🍃"];
  const FREE_SAVED = 3;

  const emptyMix = () => { const m = {}; LAYERS.forEach((l) => (m[l.id] = { v: 50, on: false, mute: false })); return m; };
  const defaults = () => ({
    mix: emptyMix(), master: 80, tone: "balanced", eq: [0, 0, 0], theme: "sky", pro: false,
    saved: [], focusMin: 25, fadeMin: 30, lastPreset: null, mixIcon: "🎧",
  });
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const s = defaults();
      if (!raw || typeof raw !== "object") return s;
      Object.assign(s, raw);
      const m = emptyMix();
      LAYERS.forEach((l) => { if (raw.mix && raw.mix[l.id]) Object.assign(m[l.id], raw.mix[l.id]); });
      s.mix = m;
      if (!Array.isArray(s.saved)) s.saved = [];
      if (!Array.isArray(s.eq) || s.eq.length !== 3) s.eq = [0, 0, 0];
      if (!THEMES.some((t) => t.id === s.theme)) s.theme = "sky";
      return s;
    } catch (e) { return defaults(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  let state = load();
  const isPro = () => !!state.pro;
  const layerLocked = (l) => l.pro && !isPro();

  // ---------------- audio engine ----------------
  let actx = null, masterGain = null, fadeGain = null, eqLow = null, eqMid = null, eqHigh = null, analyser = null;
  let noiseWhite = null, noisePink = null, noiseBrown = null;
  const nodes = {}; // layer id -> { gain, sources: [], stop: fn }
  let playing = false;
  let eventTimer = 0;
  const rand = (a, b) => a + Math.random() * (b - a);

  function fillNoise(buf, kind) {
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === "white") d[i] = w * 0.5;
        else if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        }
      }
    }
  }
  function noiseBuffer(kind, seconds) {
    const sr = actx.sampleRate;
    const b = actx.createBuffer(2, Math.floor(sr * (seconds || 6)), sr);
    fillNoise(b, kind);
    return b;
  }
  function ensureAudio() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        masterGain = actx.createGain();
        fadeGain = actx.createGain();
        eqLow = actx.createBiquadFilter(); eqLow.type = "lowshelf"; eqLow.frequency.value = 250;
        eqMid = actx.createBiquadFilter(); eqMid.type = "peaking"; eqMid.frequency.value = 1200; eqMid.Q.value = 0.8;
        eqHigh = actx.createBiquadFilter(); eqHigh.type = "highshelf"; eqHigh.frequency.value = 4000;
        const comp = actx.createDynamicsCompressor();
        comp.threshold.value = -10; comp.ratio.value = 4;
        analyser = actx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.8;
        masterGain.connect(fadeGain).connect(eqLow).connect(eqMid).connect(eqHigh).connect(comp).connect(analyser).connect(actx.destination);
        masterGain.gain.value = state.master / 100;
        noiseWhite = noiseBuffer("white");
        noisePink = noiseBuffer("pink");
        noiseBrown = noiseBuffer("brown");
        applyEq();
      }
      if (actx.state === "suspended") actx.resume().catch(() => {});
      return actx;
    } catch (e) { return null; }
  }
  function loopSrc(buf, rate) {
    const s = actx.createBufferSource();
    s.buffer = buf; s.loop = true;
    if (rate) s.playbackRate.value = rate;
    s.start(0, Math.random() * buf.duration * 0.8);
    return s;
  }
  function filt(type, freq, q) { const f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; return f; }
  function lfo(freq, depth, target, base) {
    const o = actx.createOscillator(); const g = actx.createGain();
    o.frequency.value = freq; g.gain.value = depth;
    if (base !== undefined) target.value = base;
    o.connect(g).connect(target); o.start();
    return o;
  }
  // one-shot helpers for events
  function burst(opts) {
    if (!actx || !playing) return;
    const t = actx.currentTime + (opts.delay || 0);
    const s = actx.createBufferSource(); s.buffer = opts.buf || noiseWhite;
    const f = filt(opts.type || "bandpass", opts.freq || 2000, opts.q || 1);
    const g = actx.createGain();
    const pan = actx.createStereoPanner ? actx.createStereoPanner() : null;
    if (pan) pan.pan.value = rand(-0.8, 0.8);
    const dur = opts.dur || 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), t + (opts.attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g);
    if (pan) g.connect(pan).connect(opts.dest); else g.connect(opts.dest);
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  function chirp(dest, f0, gain, dur, delay) {
    if (!actx || !playing) return;
    const t = actx.currentTime + (delay || 0);
    const o = actx.createOscillator(); const g = actx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f0, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }

  const builders = {
    rain(out) {
      const s = loopSrc(noisePink); const hp = filt("highpass", 500); const lp = filt("lowpass", 7500);
      s.connect(hp).connect(lp).connect(out);
      return { sources: [s], tick: (lvl) => { if (Math.random() < 0.7) burst({ dest: out, freq: rand(2500, 6000), q: 2, gain: 0.12 * lvl, dur: rand(0.02, 0.05) }); } };
    },
    downpour(out) {
      const s = loopSrc(noiseWhite, 0.9); const hp = filt("highpass", 250); const lp = filt("lowpass", 9000);
      const s2 = loopSrc(noiseBrown); const lp2 = filt("lowpass", 400); const g2 = actx.createGain(); g2.gain.value = 0.8;
      s.connect(hp).connect(lp).connect(out); s2.connect(lp2).connect(g2).connect(out);
      return { sources: [s, s2], tick: () => { for (let i = 0; i < 3; i++) if (Math.random() < 0.8) burst({ dest: out, freq: rand(1500, 5000), q: 1.5, gain: 0.1, dur: rand(0.02, 0.06), delay: Math.random() * 0.1 }); } };
    },
    thunder(out) {
      const s = loopSrc(noiseBrown); const lp = filt("lowpass", 120); const g = actx.createGain(); g.gain.value = 0.25;
      s.connect(lp).connect(g).connect(out);
      let next = 2;
      return { sources: [s], tick: () => {
        next -= 0.1;
        if (next > 0) return;
        next = rand(7, 18);
        const t = actx.currentTime + 0.05;
        const r = actx.createBufferSource(); r.buffer = noiseBrown; r.playbackRate.value = rand(0.5, 0.8);
        const f = filt("lowpass", rand(90, 180)); const gg = actx.createGain();
        const len = rand(3, 6);
        gg.gain.setValueAtTime(0.0001, t);
        gg.gain.exponentialRampToValueAtTime(1.6, t + rand(0.3, 0.9));
        gg.gain.exponentialRampToValueAtTime(0.6, t + len * 0.5);
        gg.gain.exponentialRampToValueAtTime(0.0001, t + len);
        r.connect(f).connect(gg).connect(out); r.start(t, Math.random() * 2); r.stop(t + len + 0.1);
      } };
    },
    ocean(out) {
      const s = loopSrc(noiseBrown); const lp = filt("lowpass", 700); const g = actx.createGain(); g.gain.value = 1.2;
      const wave = actx.createGain(); wave.gain.value = 0.55;
      const o = lfo(0.08, 0.42, wave.gain);
      const foam = loopSrc(noisePink); const bp = filt("bandpass", 2500, 0.6); const fg = actx.createGain(); fg.gain.value = 0.35;
      const o2 = lfo(0.08, 0.3, fg.gain);
      s.connect(lp).connect(g).connect(wave).connect(out);
      foam.connect(bp).connect(fg).connect(wave);
      return { sources: [s, foam, o, o2] };
    },
    fire(out) {
      const s = loopSrc(noiseBrown); const lp = filt("lowpass", 500); const g = actx.createGain(); g.gain.value = 0.9;
      s.connect(lp).connect(g).connect(out);
      return { sources: [s], tick: () => {
        const n = Math.random() < 0.5 ? 1 : Math.random() < 0.5 ? 2 : 0;
        for (let i = 0; i < n; i++) burst({ dest: out, type: "highpass", freq: rand(1200, 3500), gain: rand(0.25, 0.7), dur: rand(0.008, 0.03), attack: 0.001, delay: Math.random() * 0.1 });
        if (Math.random() < 0.08) burst({ dest: out, freq: rand(300, 700), q: 1, gain: 0.5, dur: 0.12 });
      } };
    },
    cafe(out) {
      const s = loopSrc(noisePink); const bp = filt("bandpass", 650, 0.7); const g = actx.createGain(); g.gain.value = 1.3;
      const mur = actx.createGain(); mur.gain.value = 0.7;
      const o = lfo(0.23, 0.25, mur.gain);
      const s2 = loopSrc(noiseBrown); const lp = filt("lowpass", 200); const g2 = actx.createGain(); g2.gain.value = 0.5;
      s.connect(bp).connect(g).connect(mur).connect(out); s2.connect(lp).connect(g2).connect(out);
      return { sources: [s, s2, o], tick: () => {
        if (Math.random() < 0.12) chirp(out, rand(2200, 4200), 0.08, rand(0.08, 0.2));
        if (Math.random() < 0.2) burst({ dest: out, freq: rand(800, 1600), q: 3, gain: 0.08, dur: 0.06 });
      } };
    },
    fan(out) {
      const s = loopSrc(noisePink); const lp = filt("lowpass", 900); const hp = filt("highpass", 60);
      s.connect(hp).connect(lp).connect(out);
      const hum = actx.createOscillator(); hum.type = "sine"; hum.frequency.value = 110;
      const hg = actx.createGain(); hg.gain.value = 0.05;
      hum.connect(hg).connect(out); hum.start();
      const wob = lfo(0.5, 40, lp.frequency);
      return { sources: [s, hum, wob] };
    },
    wind(out) {
      const s = loopSrc(noisePink); const bp = filt("bandpass", 500, 0.9); const g = actx.createGain(); g.gain.value = 2.2;
      const sw = actx.createGain(); sw.gain.value = 0.6;
      const o1 = lfo(0.07, 0.35, sw.gain);
      const o2 = lfo(0.05, 250, bp.frequency);
      s.connect(bp).connect(g).connect(sw).connect(out);
      return { sources: [s, o1, o2] };
    },
    crickets(out) {
      const s = loopSrc(noiseBrown); const lp = filt("lowpass", 150); const g = actx.createGain(); g.gain.value = 0.15;
      s.connect(lp).connect(g).connect(out);
      const voices = [4200, 4700, 5100].map((f) => ({ f, next: rand(0, 1) }));
      return { sources: [s], tick: () => {
        voices.forEach((v) => {
          v.next -= 0.1;
          if (v.next > 0) return;
          v.next = rand(0.45, 0.9);
          const pulses = 3 + Math.floor(Math.random() * 2);
          for (let i = 0; i < pulses; i++) chirp(out, v.f * rand(0.98, 1.02), 0.035, 0.025, i * 0.045);
        });
      } };
    },
    stream(out) {
      const s = loopSrc(noiseWhite); const bp = filt("bandpass", 1800, 0.5); const g = actx.createGain(); g.gain.value = 0.7;
      const s2 = loopSrc(noisePink); const lp = filt("lowpass", 600); const g2 = actx.createGain(); g2.gain.value = 0.5;
      const wob = lfo(0.9, 300, bp.frequency);
      s.connect(bp).connect(g).connect(out); s2.connect(lp).connect(g2).connect(out);
      return { sources: [s, s2, wob], tick: () => { if (Math.random() < 0.6) chirp(out, rand(700, 1600), 0.05, rand(0.04, 0.09)); } };
    },
    pink(out) { const s = loopSrc(noisePink); s.connect(out); return { sources: [s] }; },
    brown(out) { const s = loopSrc(noiseBrown); const lp = filt("lowpass", 6000); s.connect(lp).connect(out); return { sources: [s] }; },
  };

  function layerLevel(id) {
    const m = state.mix[id];
    const l = LAYERS.find((x) => x.id === id);
    if (!m.on || m.mute || layerLocked(l)) return 0;
    return m.v / 100;
  }
  function applyLayerGains() {
    if (!actx) return;
    LAYERS.forEach((l) => { if (nodes[l.id]) nodes[l.id].gain.gain.setTargetAtTime(layerLevel(l.id), actx.currentTime, 0.05); });
  }
  function startLayers() {
    LAYERS.forEach((l) => {
      if (nodes[l.id]) return;
      const g = actx.createGain(); g.gain.value = 0;
      g.connect(masterGain);
      const built = builders[l.id](g);
      nodes[l.id] = { gain: g, sources: built.sources, tick: built.tick };
    });
    applyLayerGains();
    clearInterval(eventTimer);
    eventTimer = setInterval(() => {
      LAYERS.forEach((l) => { const n = nodes[l.id]; if (n && n.tick && layerLevel(l.id) > 0) { try { n.tick(layerLevel(l.id)); } catch (e) {} } });
    }, 100);
  }
  function stopLayers() {
    clearInterval(eventTimer);
    Object.keys(nodes).forEach((k) => {
      const n = nodes[k];
      n.sources.forEach((s) => { try { s.stop(); } catch (e) {} try { s.disconnect(); } catch (e) {} });
      try { n.gain.disconnect(); } catch (e) {}
      delete nodes[k];
    });
  }
  function play() {
    if (!ensureAudio()) { toast("Audio isn't available in this browser"); return; }
    playing = true;
    startLayers();
    renderPlay();
  }
  function pause() {
    playing = false;
    if (actx) {
      Object.values(nodes).forEach((n) => n.gain.gain.setTargetAtTime(0, actx.currentTime, 0.03));
      setTimeout(() => { if (!playing) stopLayers(); }, 200);
    }
    renderPlay();
  }
  function togglePlay() { if (playing) pause(); else play(); }
  function anyLayerOn() { return LAYERS.some((l) => state.mix[l.id].on && !state.mix[l.id].mute && !layerLocked(l)); }

  function applyEq() {
    if (!actx) return;
    eqLow.gain.setTargetAtTime(state.eq[0], actx.currentTime, 0.05);
    eqMid.gain.setTargetAtTime(state.eq[1], actx.currentTime, 0.05);
    eqHigh.gain.setTargetAtTime(state.eq[2], actx.currentTime, 0.05);
  }

  // ---------------- timers ----------------
  const focus = { running: false, end: 0, left: 0, total: 0 };
  const fade = { running: false, end: 0, total: 0 };
  function fmtClock(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
  function chime() {
    if (!ensureAudio()) return;
    const t = actx.currentTime + 0.02;
    [659.25, 880, 1174.66].forEach((f, i) => {
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.25);
      g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.25 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.25 + 1.6);
      o.connect(g).connect(actx.destination); o.start(t + i * 0.25); o.stop(t + i * 0.25 + 1.7);
    });
  }
  function timerLoop() {
    const now = Date.now();
    if (focus.running) {
      const left = (focus.end - now) / 1000;
      $("focusLeft").textContent = fmtClock(left);
      if (left <= 0) {
        focus.running = false;
        $("focusLeft").textContent = "Done!";
        $("focusStart").textContent = "Start focus";
        chime(); toast("Focus session complete");
      }
    }
    if (fade.running) {
      const left = (fade.end - now) / 1000;
      $("fadeLeft").textContent = fmtClock(left);
      if (left <= 0) {
        fade.running = false;
        pause();
        if (actx) { fadeGain.gain.cancelScheduledValues(actx.currentTime); fadeGain.gain.setTargetAtTime(1, actx.currentTime, 0.05); }
        $("fadeLeft").textContent = "Off";
        $("fadeStart").textContent = "Start fade";
        toast("Fade-out complete");
      }
    }
  }
  setInterval(timerLoop, 250);

  // ---------------- visualizer ----------------
  const canvas = $("viz");
  const ctx = canvas.getContext("2d");
  let freq = null;
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function drawViz() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const col = cssVar("--accent") || "#7cc7ff", col2 = cssVar("--accent2") || "#a78bfa";
    const bars = 48;
    if (analyser && playing) {
      if (!freq) freq = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freq);
    }
    const bw = W / bars;
    const t = performance.now() / 1000;
    const grad = ctx.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, col2); grad.addColorStop(1, col);
    ctx.fillStyle = grad;
    for (let i = 0; i < bars; i++) {
      let v;
      if (analyser && playing) {
        const idx = Math.floor(Math.pow(i / bars, 1.6) * (freq.length - 1));
        v = freq[idx] / 255;
      } else {
        v = 0.06 + 0.04 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 0.35));
      }
      const bh = Math.max(2 * dpr, v * H * 0.86);
      const x = i * bw + bw * 0.18;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.roundRect(x, H - bh, bw * 0.64, bh, bw * 0.3);
      ctx.fill();
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.roundRect(x, H - bh - bh * 0.25 - 4 * dpr, bw * 0.64, bh * 0.2, bw * 0.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(drawViz);
  }

  // ---------------- rendering ----------------
  function renderPlay() {
    const b = $("playBtn");
    b.textContent = playing ? "❚❚ Pause" : "▶ Play";
    b.setAttribute("aria-pressed", String(playing));
    const active = LAYERS.filter((l) => state.mix[l.id].on && !layerLocked(l));
    $("nowPlaying").textContent = !active.length ? "Pick a mix or raise a layer to begin" : (playing ? "Playing · " : "Paused · ") + active.map((l) => l.name).join(", ");
  }
  function renderLayers() {
    const box = $("layers"); box.innerHTML = "";
    LAYERS.forEach((l) => {
      const m = state.mix[l.id];
      const row = document.createElement("div");
      row.className = "layer" + (m.on && !layerLocked(l) ? " on" : "") + (m.mute ? " muted" : "");
      row.dataset.id = l.id;
      const tg = document.createElement("button"); tg.type = "button"; tg.className = "toggle"; tg.textContent = l.icon;
      tg.setAttribute("aria-pressed", String(m.on)); tg.setAttribute("aria-label", "Toggle " + l.name);
      const mid = document.createElement("div"); mid.className = "mid";
      const nm = document.createElement("div"); nm.className = "name"; nm.textContent = l.name;
      if (layerLocked(l)) { const pb = document.createElement("span"); pb.className = "pro-badge"; pb.textContent = "PRO"; nm.appendChild(pb); }
      const sl = document.createElement("input"); sl.type = "range"; sl.min = "0"; sl.max = "100"; sl.value = String(m.v); sl.setAttribute("aria-label", l.name + " volume");
      mid.append(nm, sl);
      const mu = document.createElement("button"); mu.type = "button"; mu.className = "mute"; mu.textContent = m.mute ? "🔇" : "🔊"; mu.setAttribute("aria-label", (m.mute ? "Unmute " : "Mute ") + l.name);
      const tryUnlock = () => { if (layerLocked(l)) { openPaywall(l.name + " layer"); return true; } return false; };
      tg.addEventListener("click", () => {
        if (tryUnlock()) return;
        m.on = !m.on; if (m.on) m.mute = false;
        state.lastPreset = null; save(); renderLayers(); renderPresets(); renderPlay(); applyLayerGains();
        if (m.on && !playing) play();
      });
      sl.addEventListener("input", () => {
        if (tryUnlock()) { sl.value = String(m.v); return; }
        m.v = +sl.value;
        if (m.v > 0 && !m.on) { m.on = true; if (!playing) play(); }
        save(); applyLayerGains();
        row.classList.toggle("on", m.on);
      });
      sl.addEventListener("change", () => { renderLayers(); renderPlay(); });
      mu.addEventListener("click", () => { if (tryUnlock()) return; m.mute = !m.mute; save(); renderLayers(); renderPlay(); applyLayerGains(); });
      row.append(tg, mid, mu); box.appendChild(row);
    });
  }
  function applyMix(mix) {
    LAYERS.forEach((l) => {
      const v = mix[l.id];
      if (v && typeof v === "object") state.mix[l.id] = { v: clamp(+v.v || 0, 0, 100), on: !!v.on, mute: !!v.mute };
      else { const vol = +v || 0; state.mix[l.id] = { v: vol > 0 ? vol : 50, on: vol > 0, mute: false }; }
    });
  }
  function renderPresets() {
    const g = $("presetGrid"); g.innerHTML = "";
    $("presetCount").textContent = PRESETS.length + " mixes";
    PRESETS.forEach((p) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "mix" + (state.lastPreset === p.id ? " on" : "");
      const ic = document.createElement("span"); ic.className = "ic"; ic.textContent = p.icon;
      const tx = document.createElement("span");
      const nm = document.createElement("span"); nm.textContent = p.name;
      const sm = document.createElement("small"); sm.textContent = Object.keys(p.mix).map((k) => LAYERS.find((l) => l.id === k).name).join(" · ");
      tx.append(nm, sm);
      b.append(ic, tx);
      if (p.pro && !isPro()) { const pb = document.createElement("span"); pb.className = "pro-badge"; pb.textContent = "PRO"; b.appendChild(pb); }
      b.addEventListener("click", () => {
        if (p.pro && !isPro()) return openPaywall(p.name + " mix");
        applyMix(p.mix); state.lastPreset = p.id; save();
        renderLayers(); renderPresets(); play();
      });
      g.appendChild(b);
    });
  }
  function renderTone() {
    const c = $("toneChips"); c.innerHTML = "";
    TONES.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(state.tone === t.id)); b.textContent = t.name;
      b.addEventListener("click", () => { state.tone = t.id; if (t.eq) state.eq = t.eq.slice(); save(); applyEq(); renderTone(); });
      c.appendChild(b);
    });
    [["Low", 0], ["Mid", 1], ["High", 2]].forEach(([n, i]) => {
      $("eq" + n).value = String(state.eq[i]);
      $("eq" + n + "Out").textContent = (state.eq[i] > 0 ? "+" : "") + state.eq[i] + " dB";
    });
  }
  function renderIconPick() {
    const box = $("iconPick"); box.innerHTML = "";
    MIX_ICONS.forEach((ic) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = ic; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(state.mixIcon === ic)); b.setAttribute("aria-label", "Icon " + ic);
      b.addEventListener("click", () => { state.mixIcon = ic; save(); renderIconPick(); });
      box.appendChild(b);
    });
  }
  function renderSaved() {
    const ul = $("savedList"); ul.innerHTML = "";
    $("savedCount").textContent = state.saved.length + " saved" + (!isPro() ? " · " + Math.min(state.saved.length, FREE_SAVED) + "/" + FREE_SAVED + " free" : "");
    if (!state.saved.length) { ul.innerHTML = '<li class="empty">No saved mixes yet. Shape your layers, pick an icon and save.</li>'; return; }
    state.saved.forEach((s) => {
      const li = document.createElement("li");
      const load = document.createElement("button"); load.type = "button"; load.className = "load";
      const ic = document.createElement("span"); ic.className = "ic"; ic.style.fontSize = "1.4rem"; ic.textContent = s.icon || "🎧";
      const tx = document.createElement("span");
      const b = document.createElement("b"); b.textContent = s.name;
      const sm = document.createElement("small");
      sm.textContent = LAYERS.filter((l) => s.mix[l.id] && s.mix[l.id].on).map((l) => l.name).join(" · ") || "empty";
      tx.append(b, sm); load.append(ic, tx);
      load.addEventListener("click", () => {
        const locked = LAYERS.filter((l) => l.pro && s.mix[l.id] && s.mix[l.id].on && !isPro());
        applyMix(s.mix); state.lastPreset = null;
        if (s.eq) { state.eq = s.eq.slice(); state.tone = s.tone || "custom"; applyEq(); renderTone(); }
        save(); renderLayers(); renderPresets(); play();
        toast(locked.length ? "Loaded " + s.name + " (Pro layers stay muted in Free)" : "Loaded " + s.name);
      });
      const ren = document.createElement("button"); ren.type = "button"; ren.className = "icon-mini"; ren.textContent = "✎"; ren.setAttribute("aria-label", "Rename mix");
      ren.addEventListener("click", () => {
        const input = document.createElement("input"); input.type = "text"; input.value = s.name; input.maxLength = 32; input.className = "rename";
        input.style.cssText = "flex:1;min-width:0;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.1)";
        load.replaceWith(input); input.focus(); input.select();
        const done = () => { s.name = input.value.trim() || s.name; save(); renderSaved(); };
        input.addEventListener("blur", done);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
      });
      const del = document.createElement("button"); del.type = "button"; del.className = "icon-mini"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete mix");
      del.addEventListener("click", () => { state.saved = state.saved.filter((x) => x.id !== s.id); save(); renderSaved(); });
      li.append(load, ren, del); ul.appendChild(li);
    });
  }
  function renderTimerChips() {
    const fc = $("focusChips"); fc.innerHTML = "";
    [25, 50].forEach((m) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = m + "m";
      b.setAttribute("aria-pressed", String(state.focusMin === m));
      b.addEventListener("click", () => { state.focusMin = m; save(); resetFocus(); renderTimerChips(); });
      fc.appendChild(b);
    });
    const cu = document.createElement("button"); cu.type = "button"; cu.className = "chip";
    cu.textContent = [25, 50].includes(state.focusMin) ? "Custom" : state.focusMin + "m ✎";
    cu.setAttribute("aria-pressed", String(![25, 50].includes(state.focusMin)));
    cu.addEventListener("click", () => { $("customMin").value = state.focusMin; openModal("customModal"); });
    fc.appendChild(cu);
    const dc = $("fadeChips"); dc.innerHTML = "";
    [15, 30, 60].forEach((m) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = m + "m";
      b.setAttribute("aria-pressed", String(state.fadeMin === m));
      b.addEventListener("click", () => { state.fadeMin = m; save(); renderTimerChips(); });
      dc.appendChild(b);
    });
  }
  function resetFocus() {
    focus.running = false;
    $("focusLeft").textContent = fmtClock(state.focusMin * 60);
    $("focusStart").textContent = "Start focus";
  }
  function renderThemes() {
    const g = $("themeGrid"); g.innerHTML = "";
    THEMES.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "theme-swatch"; b.setAttribute("aria-pressed", String(t.id === state.theme));
      const i = document.createElement("i"); i.style.background = "linear-gradient(135deg," + t.c[0] + " 0 50%," + t.c[1] + " 50% 75%," + t.c[2] + " 75%)";
      b.appendChild(i);
      const s = document.createElement("span"); s.textContent = t.name; b.appendChild(s);
      if (t.pro && !isPro()) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = "PRO"; b.appendChild(p); }
      b.addEventListener("click", () => { if (t.pro && !isPro()) return openPaywall(t.name + " theme"); applyTheme(t.id); renderThemes(); });
      g.appendChild(b);
    });
  }
  function applyTheme(id) {
    const t = THEMES.find((x) => x.id === id) || THEMES[0];
    if (t.pro && !isPro()) id = "sky";
    state.theme = id; save();
    if (id === "sky") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (THEMES.find((x) => x.id === id) || THEMES[0]).c[2]);
  }

  // ---------------- helpers ----------------
  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }

  // ---------------- monetization ----------------
  const SLUG = "sound-shed";
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">SoundShed Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock every sound layer, curated mix and theme.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🎧</span><div><b>All 12 sound layers</b><small>Adds Downpour, Thunder, Café Hum, Crickets and Stream</small></div></li>' +
      '<li><span>✨</span><div><b>All ' + PRESETS.length + ' curated mixes</b><small>Stormy Desk, Coastal Breeze, Train Cabin and more</small></div></li>' +
      '<li><span>💾</span><div><b>Unlimited saved mixes</b><small>Free tier saves up to ' + FREE_SAVED + ' mixes</small></div></li>' +
      '<li><span>🎨</span><div><b>All 9 color themes</b><small>Free tier includes 3 themes</small></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b><small>An uninterrupted background</small></div></li>' +
      '</ul>' +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      '<button type="button" class="plan" data-plan="monthly" role="radio" aria-checked="false"><b>Monthly</b><span class="price">$2.99</span><small>per month</small></button>' +
      '<button type="button" class="plan best" data-plan="yearly" role="radio" aria-checked="true"><em>Best Value</em><b>Yearly</b><span class="price">$14.99</span><small>per year</small></button>' +
      '<button type="button" class="plan" data-plan="lifetime" role="radio" aria-checked="false"><b>Lifetime</b><span class="price">$29.99</span><small>one-time</small></button>' +
      '</div>' +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a></p>';
    $("proModal").querySelector("[data-close]").addEventListener("click", () => closeModal("proModal"));
    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);
    const info = document.createElement("section"); info.className = "card info-card"; info.id = "settingsInfo";
    info.innerHTML = '<h3>Settings &amp; info</h3>' +
      '<div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>' +
      '<div class="info-actions"><button class="btn" id="infoPro" type="button">SoundShed Pro</button><button class="btn" id="infoRestore" type="button">Restore Purchases</button></div>' +
      '<p class="info-links"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>' +
      '<p class="muted small">SoundShed by Jonidge · Ambient background sounds for studying, working, reading and creative focus. Every sound is generated on your device.</p>';
    document.querySelector(".side").appendChild(info);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) { $("payLead").textContent = reason ? reason + " is part of SoundShed Pro." : "Unlock every sound layer, curated mix and theme."; $("demoPro").checked = isPro(); openModal("proModal"); }
  function setPro(on, source) {
    state.pro = !!on; save(); applyTheme(state.theme); applyProUI(); applyLayerGains();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: state.pro, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    $("planLabel").textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    renderLayers(); renderPresets(); renderSaved(); renderThemes(); renderPlay();
  }
  function restore() {
    let stored = false;
    try { stored = !!JSON.parse(localStorage.getItem(KEY) || "{}").pro; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
  }

  // ---------------- events ----------------
  function bind() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-close]"); if (b) closeModal(b.dataset.close); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); });
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (e.code === "Space" && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(tag)) { e.preventDefault(); togglePlay(); }
    });
    $("playBtn").addEventListener("click", () => {
      if (!playing && !anyLayerOn()) { applyMix(PRESETS[0].mix); state.lastPreset = PRESETS[0].id; renderLayers(); renderPresets(); }
      togglePlay();
    });
    $("masterVol").addEventListener("input", (e) => {
      state.master = +e.target.value; $("masterOut").textContent = state.master + "%";
      if (masterGain) masterGain.gain.setTargetAtTime(state.master / 100, actx.currentTime, 0.02);
      save();
    });
    $("clearLayers").addEventListener("click", () => { LAYERS.forEach((l) => { state.mix[l.id].on = false; state.mix[l.id].mute = false; }); if (playing) pause(); state.lastPreset = null; save(); renderLayers(); renderPresets(); renderPlay(); applyLayerGains(); });
    [["Low", 0], ["Mid", 1], ["High", 2]].forEach(([n, i]) => {
      $("eq" + n).addEventListener("input", (e) => { state.eq[i] = +e.target.value; state.tone = "custom"; save(); applyEq(); renderTone(); ensureAudio(); });
    });
    $("saveForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isPro() && state.saved.length >= FREE_SAVED) { openPaywall("Unlimited saved mixes"); return; }
      const name = $("mixName").value.trim() || "My mix " + (state.saved.length + 1);
      state.saved.unshift({ id: uid(), name, icon: state.mixIcon, mix: structuredClone(state.mix), eq: state.eq.slice(), tone: state.tone });
      $("mixName").value = ""; save(); renderSaved(); toast("Saved “" + name + "”");
    });
    $("focusStart").addEventListener("click", () => {
      if (focus.running) { focus.left = (focus.end - Date.now()) / 1000; focus.running = false; $("focusStart").textContent = "Resume"; return; }
      const secs = focus.left > 0 ? focus.left : state.focusMin * 60;
      focus.end = Date.now() + secs * 1000; focus.running = true; $("focusStart").textContent = "Pause";
      if (!playing && anyLayerOn()) play();
    });
    $("focusReset").addEventListener("click", () => { focus.left = 0; resetFocus(); });
    $("customOk").addEventListener("click", () => { state.focusMin = clamp(Math.round(+$("customMin").value || 45), 1, 180); save(); focus.left = 0; resetFocus(); renderTimerChips(); closeModal("customModal"); });
    $("fadeStart").addEventListener("click", () => {
      if (!ensureAudio()) return;
      if (!playing) { if (!anyLayerOn()) { applyMix(PRESETS[0].mix); state.lastPreset = PRESETS[0].id; renderLayers(); renderPresets(); } play(); }
      const secs = state.fadeMin * 60;
      fade.running = true; fade.total = secs; fade.end = Date.now() + secs * 1000;
      fadeGain.gain.cancelScheduledValues(actx.currentTime);
      fadeGain.gain.setValueAtTime(1, actx.currentTime);
      fadeGain.gain.linearRampToValueAtTime(0.0001, actx.currentTime + secs);
      $("fadeStart").textContent = "Restart fade";
      toast("Fading out over " + state.fadeMin + " min");
    });
    $("fadeCancel").addEventListener("click", () => {
      fade.running = false;
      if (actx) { fadeGain.gain.cancelScheduledValues(actx.currentTime); fadeGain.gain.setTargetAtTime(1, actx.currentTime, 0.1); }
      $("fadeLeft").textContent = "Off"; $("fadeStart").textContent = "Start fade";
    });
    $("themeBtn").addEventListener("click", () => { renderThemes(); openModal("themeModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => window.JonidgeMonetization.purchase(selectedPlan));
    $("restoreBtn").addEventListener("click", restore);
    $("infoRestore").addEventListener("click", restore);
    $("infoPro").addEventListener("click", () => openPaywall());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && actx && actx.state === "suspended" && playing) actx.resume().catch(() => {}); });
  }

  // init
  buildMonetizationUI();
  bind();
  applyTheme(state.theme);
  $("masterVol").value = String(state.master); $("masterOut").textContent = state.master + "%";
  renderLayers(); renderPresets(); renderTone(); renderIconPick(); renderSaved(); renderTimerChips(); resetFocus(); renderPlay(); applyProUI();
  requestAnimationFrame(drawViz);

  window.JonidgeMonetization = {
    app: SLUG, isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    purchase: (plan) => {
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    restorePurchases: () => { restore(); return Promise.resolve({ pro: isPro(), demo: true }); },
    showPaywall: () => openPaywall(),
    adSlot: () => $("adSlot"),
  };
  window.SoundShed = { getState: () => state, isPlaying: () => playing, audio: () => ({ ctx: actx, analyser, nodes: Object.keys(nodes), fade: fadeGain ? fadeGain.gain.value : null }) };
  window.__SS = { LAYERS, PRESETS, builders, nodes, state: () => state, isPro, save, play, pause, renderLayers, renderPresets, renderPlay, applyLayerGains, applyMix, openPaywall, toast, audio: () => ({ actx, masterGain, noiseWhite, noisePink, noiseBrown }), isPlaying: () => playing, loopSrc, filt, lfo, burst, ensureAudio };
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
