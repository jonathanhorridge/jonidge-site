(() => {
  "use strict";
  const KEY = "jonidge.tempotap.v1";
  const FRIEND_KEY = "jonidge.tempotap.friendPack";
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) { /* ignore */ }
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const SIGS = [
    { id: "2/4", beats: 2, unit: "quarter" }, { id: "3/4", beats: 3, unit: "quarter" },
    { id: "4/4", beats: 4, unit: "quarter" }, { id: "5/4", beats: 5, unit: "quarter" },
    { id: "6/8", beats: 6, unit: "eighth" }, { id: "7/8", beats: 7, unit: "eighth" },
    { id: "9/8", beats: 9, unit: "eighth" }, { id: "12/8", beats: 12, unit: "eighth" },
  ];
  const SUBS = [
    { id: "quarter", name: "Quarter", n: 1 }, { id: "eighth", name: "Eighth", n: 2 },
    { id: "triplet", name: "Triplet", n: 3 }, { id: "sixteenth", name: "Sixteenth", n: 4 },
    { id: "swing", name: "Swing", n: 2 },
    { id: "quint", name: "Quintuplet", n: 5 }, { id: "sext", name: "Sextuplet", n: 6 }, { id: "sept", name: "Septuplet", n: 7 },
    { id: "n8", name: "8 per beat", n: 8 }, { id: "n9", name: "9 per beat", n: 9 }, { id: "n10", name: "10 per beat", n: 10 },
    { id: "n11", name: "11 per beat", n: 11 }, { id: "n12", name: "12 per beat", n: 12 }, { id: "n13", name: "13 per beat", n: 13 },
    { id: "n14", name: "14 per beat", n: 14 }, { id: "n15", name: "15 per beat", n: 15 }, { id: "n16", name: "16 per beat", n: 16 },
  ];
  const subInfo = () => SUBS.find((x) => x.id === state.sub) || SUBS[0];
  const KITS = [
    { id: "woodblock", name: "Woodblock", pro: false }, { id: "click", name: "Classic Click", pro: false },
    { id: "beep", name: "Soft Beep", pro: false }, { id: "rimshot", name: "Rimshot", pro: true },
    { id: "hihat", name: "Hi-Hat", pro: true }, { id: "marimba", name: "Marimba", pro: true },
    { id: "cowbell", name: "Cowbell", pro: true }, { id: "clave", name: "Clave", pro: true },
    { id: "shaker", name: "Shaker", pro: true }, { id: "kick", name: "Kick Drum", pro: true },
    { id: "snare", name: "Snare", pro: true }, { id: "bell", name: "Bell", pro: true },
    { id: "blip", name: "Digital Blip", pro: true }, { id: "kalimba", name: "Kalimba", pro: true },
    { id: "tabla", name: "Hand Drum", pro: true }, { id: "tick", name: "Clock Tick", pro: true },
  ];
  const FRIEND_KITS = [
    { id: "fp-glass", name: "Friend Glass", pro: false, friend: true },
    { id: "fp-laser", name: "Friend Laser", pro: false, friend: true },
  ];
  KITS.push({ id: "fp-glass", name: "Friend Glass", pro: false, friend: true });
  KITS.push({ id: "fp-laser", name: "Friend Laser", pro: false, friend: true });
  const VIZ = [
    { id: "pendulum", name: "Pendulum", pro: false }, { id: "ring", name: "Radial Ring", pro: false },
    { id: "bars", name: "Beat Bars", pro: true }, { id: "flash", name: "Flash Screen", pro: true },
    { id: "dots", name: "Beat Dots", pro: true }, { id: "pulse", name: "Pulse Circle", pro: true },
    { id: "wave", name: "Waveform", pro: true }, { id: "ladder", name: "Beat Ladder", pro: true },
    { id: "orbit", name: "Orbit", pro: true }, { id: "counter", name: "Big Counter", pro: true },
  ];
  const THEMES = [
    { id: "amber", name: "Amber Stage", pro: false, c: ["#ffb765", "#ff7a59", "#14121f"] },
    { id: "midnight", name: "Midnight", pro: false, c: ["#5cc8ff", "#7c6cff", "#070b16"] },
    { id: "violet", name: "Studio Violet", pro: false, c: ["#c59bff", "#ff7ad9", "#160f26"] },
    { id: "forest", name: "Forest", pro: true, c: ["#7ee0a1", "#d6e86b", "#0c1a14"] },
    { id: "ocean", name: "Ocean", pro: true, c: ["#4fe0d2", "#3f9bff", "#061a22"] },
    { id: "rose", name: "Rose", pro: true, c: ["#ff9bb5", "#ffc59b", "#1e0f17"] },
    { id: "mono", name: "Mono", pro: true, c: ["#f2f2f2", "#a0a0a0", "#101010"] },
    { id: "paper", name: "Paper", pro: true, c: ["#d9632b", "#b8860b", "#f4efe6"] },
    { id: "neon", name: "Neon Night", pro: true, c: ["#39ffb0", "#ff3fd1", "#09060f"] },
    { id: "sunset", name: "Sunset", pro: true, c: ["#ff9f43", "#ee5253", "#1f1024"] },
    { id: "mint", name: "Mint", pro: true, c: ["#55efc4", "#81ecec", "#0b1f1c"] },
    { id: "gold", name: "Gold Room", pro: true, c: ["#f6c453", "#d99a1b", "#17130a"] },
    { id: "slate", name: "Slate", pro: true, c: ["#94a3b8", "#64748b", "#0f172a"] },
    { id: "cherry", name: "Cherry", pro: true, c: ["#ff6b81", "#c44569", "#1a0a10"] },
    { id: "lagoon", name: "Lagoon", pro: true, c: ["#22d3ee", "#818cf8", "#071826"] },
    { id: "linen", name: "Linen", pro: true, c: ["#3b6ea5", "#8a5a44", "#f3efe7"], light: true },
    { id: "sage", name: "Sage Paper", pro: true, c: ["#4f7a5a", "#a3b18a", "#eef2e6"], light: true },
    { id: "grape", name: "Grape", pro: true, c: ["#a78bfa", "#f472b6", "#140b24"] },
    { id: "fp-ember", name: "Friend Ember", pro: false, friend: true, c: ["#ff7b39", "#ffd166", "#1a0d08"] },
  ];
  const FREE_SONGS = 3;
  const QUICK = [60, 72, 84, 96, 108, 120, 132, 144, 168];

  const defaults = {
    bpm: 100, sig: "4/4", sub: "quarter", kit: "woodblock", vol: 80, vib: false,
    viz: "pendulum", theme: "amber", patterns: {},
    trainer: { on: false, bars: 4, step: 2, target: 140 },
    setlist: [], pro: false, subPatterns: {}, countIn: 0,
  };
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw || typeof raw !== "object") return structuredClone(defaults);
      const s = Object.assign(structuredClone(defaults), raw);
      s.trainer = Object.assign(structuredClone(defaults.trainer), raw.trainer || {});
      if (!s.patterns || typeof s.patterns !== "object") s.patterns = {};
      if (!Array.isArray(s.setlist)) s.setlist = [];
      if (!s.subPatterns || typeof s.subPatterns !== "object") s.subPatterns = {};
      s.countIn = clamp(Math.round(+s.countIn || 0), 0, 4);
      s.bpm = clamp(Math.round(+s.bpm || 100), 30, 240);
      if (!SIGS.some((x) => x.id === s.sig)) s.sig = "4/4";
      if (!SUBS.some((x) => x.id === s.sub)) s.sub = "quarter";
      if (!KITS.some((x) => x.id === s.kit)) s.kit = "woodblock";
      if (!VIZ.some((x) => x.id === s.viz)) s.viz = "pendulum";
      if (!THEMES.some((x) => x.id === s.theme)) s.theme = "amber";
      return s;
    } catch (e) { return structuredClone(defaults); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  let state = load();
  const isPro = () => !!state.pro;

  const sigInfo = () => SIGS.find((s) => s.id === state.sig) || SIGS[2];
  function defaultPattern(sig) {
    const info = SIGS.find((s) => s.id === sig);
    const p = new Array(info.beats).fill(2);
    p[0] = 3;
    if (sig === "6/8" || sig === "9/8" || sig === "12/8") { for (let i = 3; i < info.beats; i += 3) p[i] = 3; p[0] = 3; }
    if (sig === "5/4") p[3] = 3;
    if (sig === "7/8") { p[2] = 3; p[4] = 3; }
    return p;
  }
  function subPattern() {
    const n = subOffsets().length;
    let p = state.subPatterns[state.sub];
    if (!Array.isArray(p) || p.length !== n) { p = new Array(n).fill(1); p[0] = 2; state.subPatterns[state.sub] = p; }
    return p;
  }
  function pattern() {
    const info = sigInfo();
    let p = state.patterns[state.sig];
    if (!Array.isArray(p) || p.length !== info.beats) { p = defaultPattern(state.sig); state.patterns[state.sig] = p; }
    return p;
  }
  function tempoWord(b) {
    if (b < 40) return "Grave"; if (b < 60) return "Largo"; if (b < 66) return "Larghetto";
    if (b < 76) return "Adagio"; if (b < 108) return "Andante"; if (b < 120) return "Moderato";
    if (b < 156) return "Allegro"; if (b < 176) return "Vivace"; if (b < 200) return "Presto"; return "Prestissimo";
  }

  // ---------------- audio ----------------
  let actx = null, master = null, noiseBuf = null;
  function ensureAudio() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        master = actx.createGain();
        master.gain.value = state.vol / 100;
        master.connect(actx.destination);
        noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (actx.state === "suspended") actx.resume().catch(() => {});
      return actx;
    } catch (e) { return null; }
  }
  function env(g, t, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }
  function osc(type, f, t, peak, decay, f2) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + decay);
    env(g, t, peak, decay);
    o.connect(g).connect(master); o.start(t); o.stop(t + decay + 0.05);
  }
  function noise(t, peak, decay, filterType, freq, q) {
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; f.type = filterType; f.frequency.value = freq; if (q) f.Q.value = q;
    env(g, t, peak, decay);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + decay + 0.05);
  }
  // level: 3 accent, 2 normal, 1 soft; sub = subdivision (quieter)
  function click(kit, level, sub, t) {
    if (!actx) return;
    const lv = level === 3 ? 1 : level === 1 ? 0.45 : 0.72;
    const a = lv * (sub ? 0.5 : 1);
    const acc = level === 3 && !sub;
    switch (kit) {
      case "woodblock": {
        const f = acc ? 1500 : 1000;
        osc("sine", f, t, 0.9 * a, 0.07, f * 0.8);
        noise(t, 0.25 * a, 0.02, "bandpass", f * 1.5, 2);
        break;
      }
      case "click": {
        osc("square", acc ? 2400 : 1600, t, 0.35 * a, 0.035);
        noise(t, 0.4 * a, 0.015, "highpass", 3000);
        break;
      }
      case "rimshot": {
        noise(t, 0.8 * a, 0.05, "bandpass", acc ? 2600 : 1900, 1.2);
        osc("triangle", acc ? 420 : 330, t, 0.6 * a, 0.06, 180);
        break;
      }
      case "hihat": {
        noise(t, 0.7 * a, acc ? 0.16 : 0.07, "highpass", 7000);
        [1, 1.34, 1.52].forEach((m) => osc("square", 3200 * m * (acc ? 1.1 : 1), t, 0.06 * a, 0.05));
        break;
      }
      case "marimba": {
        const f = acc ? 880 : 587.33;
        osc("sine", f, t, 0.8 * a, 0.35);
        osc("sine", f * 4, t, 0.18 * a, 0.08);
        break;
      }
      case "cowbell": {
        const f = acc ? 820 : 560;
        osc("square", f, t, 0.22 * a, 0.18);
        osc("square", f * 1.48, t, 0.2 * a, 0.16);
        break;
      }
      case "clave": {
        osc("sine", acc ? 2900 : 2500, t, 0.8 * a, 0.06, acc ? 2700 : 2350);
        break;
      }
      case "shaker": {
        noise(t, 0.7 * a, acc ? 0.12 : 0.07, "bandpass", acc ? 6500 : 5200, 0.8);
        break;
      }
      case "kick": {
        osc("sine", acc ? 170 : 130, t, 1.0 * a, 0.22, 45);
        break;
      }
      case "snare": {
        noise(t, 0.6 * a, 0.12, "highpass", 1800);
        osc("triangle", acc ? 240 : 190, t, 0.5 * a, 0.08, 120);
        break;
      }
      case "bell": {
        const f = acc ? 1760 : 1318.5;
        osc("sine", f, t, 0.5 * a, 0.6);
        osc("sine", f * 2.76, t, 0.2 * a, 0.3);
        osc("sine", f * 5.4, t, 0.08 * a, 0.15);
        break;
      }
      case "blip": {
        osc("square", acc ? 1800 : 1200, t, 0.25 * a, 0.05);
        osc("square", acc ? 2700 : 1800, t + 0.03, 0.18 * a, 0.04);
        break;
      }
      case "kalimba": {
        const f = acc ? 1046.5 : 784;
        osc("triangle", f, t, 0.6 * a, 0.4);
        osc("sine", f * 5.9, t, 0.08 * a, 0.05);
        break;
      }
      case "tabla": {
        osc("sine", acc ? 330 : 262, t, 0.9 * a, 0.25, acc ? 300 : 240);
        noise(t, 0.15 * a, 0.02, "bandpass", 2000, 2);
        break;
      }
      case "tick": {
        noise(t, 0.9 * a, 0.012, "highpass", acc ? 4000 : 2500);
        osc("square", acc ? 3200 : 2200, t, 0.12 * a, 0.012);
        break;
      }
      case "fp-laser": {
        osc("sawtooth", acc ? 1800 : 1200, t, 0.22 * a, 0.14, acc ? 300 : 200);
        break;
      }
      case "fp-glass": {
        const f = acc ? 2637 : 2093;
        osc("sine", f, t, 0.45 * a, 0.45);
        osc("sine", f * 2.01, t, 0.12 * a, 0.2);
        break;
      }
      default: {
        osc("sine", acc ? 1320 : 880, t, 0.6 * a, 0.12);
      }
    }
  }

  // ---------------- transport / scheduler ----------------
  let countInLeft = 0;
  const T = { playing: false, beat: 0, nextTime: 0, events: [], timer: 0, bar: 0, beatInBar: 0, startPerf: 0, lastBeatTime: 0, trainerBars: 0 };
  const pendingVibes = [];
  function beatDur() { return 60 / state.bpm; }
  function subOffsets() {
    const si = subInfo();
    if (si.n > 4) return Array.from({ length: si.n }, (_, i) => i / si.n);
    switch (state.sub) {
      case "eighth": return [0, 0.5];
      case "triplet": return [0, 1 / 3, 2 / 3];
      case "sixteenth": return [0, 0.25, 0.5, 0.75];
      case "swing": return [0, 2 / 3];
      default: return [0];
    }
  }
  function scheduleBeat(beatIndex, time) {
    if (countInLeft > 0) {
      const beats = pattern().length;
      const idx = (state.countIn || 0) * beats - countInLeft;
      click(state.kit, idx % beats === 0 ? 3 : 2, false, time);
      T.events.push({ beat: -countInLeft, time, dur: beatDur(), bib: idx % beats, level: 2, offs: [0], countIn: true });
      countInLeft--;
      if (T.events.length > 64) T.events.shift();
      return;
    }
    if (window.TempoTapHooks && window.TempoTapHooks.muteBeat && window.TempoTapHooks.muteBeat(beatIndex)) {
      const beats = pattern().length;
      T.events.push({ beat: beatIndex, time, dur: beatDur(), bib: beatIndex % beats, level: 0, offs: subOffsets(), gap: true });
      if (T.events.length > 64) T.events.shift();
      return;
    }
    const pat = pattern();
    const beats = pat.length;
    const bib = beatIndex % beats;
    const level = pat[bib];
    const offs = subOffsets();
    const dur = beatDur();
    if (level > 0) click(state.kit, level, false, time);
    const sp = subPattern();
    for (let i = 1; i < offs.length; i++) { const lv = sp[i] == null ? 1 : sp[i]; if (lv > 0) click(state.kit, lv === 3 ? 2 : lv, lv !== 3, time + offs[i] * dur); }
    T.events.push({ beat: beatIndex, time, dur, bib, level, offs });
    if (T.events.length > 64) T.events.shift();
    if (state.vib && level > 0 && typeof navigator.vibrate === "function") pendingVibes.push({ time, level });
  }
  function trainerTick(beatIndex) {
    const beats = pattern().length;
    if (beatIndex === 0 || beatIndex % beats !== 0) return;
    const tr = state.trainer;
    if (!tr.on) return;
    T.trainerBars++;
    if (T.trainerBars < tr.bars) return;
    T.trainerBars = 0;
    const step = tr.step || 0;
    if (!step) return;
    let nb = state.bpm + step;
    const done = step > 0 ? nb >= tr.target : nb <= tr.target;
    if (done) nb = tr.target;
    nb = clamp(Math.round(nb), 30, 240);
    if (nb !== state.bpm) { state.bpm = nb; save(); syncBpm(); }
    if (done) { tr.on = false; $("trEnable").checked = false; save(); toast("Trainer target reached: " + nb + " BPM"); renderTrainer(); }
  }
  function scheduler() {
    if (!T.playing || !actx) return;
    while (T.nextTime < actx.currentTime + 0.12) {
      const counting = countInLeft > 0;
      if (!counting) trainerTick(T.beat);
      scheduleBeat(T.beat, T.nextTime);
      T.nextTime += beatDur();
      if (!counting) T.beat++;
    }
  }
  function start() {
    if (!ensureAudio()) { toast("Audio isn't available in this browser"); return; }
    T.playing = true; T.beat = 0; T.events = []; T.trainerBars = 0;
    countInLeft = (state.countIn || 0) * pattern().length;
    T.startedAt = Date.now();
    T.nextTime = actx.currentTime + 0.06;
    clearInterval(T.timer);
    T.timer = setInterval(scheduler, 25);
    scheduler();
    renderTransport();
  }
  function stop() {
    if (T.playing && T.startedAt && window.TempoTapHooks && window.TempoTapHooks.onStop) { try { window.TempoTapHooks.onStop(Date.now() - T.startedAt); } catch (e) {} }
    T.startedAt = 0;
    countInLeft = 0;
    T.playing = false;
    clearInterval(T.timer);
    T.events = [];
    pendingVibes.length = 0;
    renderTransport();
    document.querySelectorAll(".beat.playing").forEach((b) => b.classList.remove("playing"));
  }
  function toggle() { if (T.playing) stop(); else start(); }

  // ---------------- visual ----------------
  const canvas = $("viz");
  const ctx = canvas.getContext("2d");
  let W = 640, H = 480;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(r.width * dpr)), h = Math.max(150, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    W = canvas.width; H = canvas.height;
  }
  window.addEventListener("resize", resize);
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function currentEvent(now) {
    let cur = null;
    for (const e of T.events) { if (e.time <= now) cur = e; else break; }
    return cur;
  }
  let flashLevel = 0, lastFlashBeat = -1;
  function drawPendulum(ev, now, prog, col, col2, text) {
    const cx = W / 2, pivotY = H * 0.94;
    const len = H * 0.84;
    const maxA = 0.48;
    let phase;
    if (ev) phase = ev.beat + prog; else phase = (performance.now() / 1000) * (state.bpm / 60);
    const ang = maxA * Math.cos(Math.PI * phase) * (ev ? 1 : 0.8);
    // body
    ctx.fillStyle = "rgba(127,127,127,0.10)";
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.2, pivotY);
    ctx.lineTo(cx - W * 0.1, H * 0.06);
    ctx.quadraticCurveTo(cx, H * 0.0, cx + W * 0.1, H * 0.06);
    ctx.lineTo(cx + W * 0.2, pivotY);
    ctx.closePath(); ctx.fill();
    // tempo marks
    ctx.strokeStyle = "rgba(127,127,127,0.35)"; ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const y = H * 0.14 + i * H * 0.085;
      const half = W * 0.085 + i * W * 0.011;
      ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx - half + W * 0.03, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + half, y); ctx.lineTo(cx + half - W * 0.03, y); ctx.stroke();
    }
    // arm
    const ex = cx + Math.sin(ang) * len, ey = pivotY - Math.cos(ang) * len;
    const g = ctx.createLinearGradient(cx, pivotY, ex, ey);
    g.addColorStop(0, col2); g.addColorStop(1, col);
    ctx.strokeStyle = g; ctx.lineWidth = W * 0.018; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, pivotY); ctx.lineTo(ex, ey); ctx.stroke();
    // weight position reflects tempo: faster -> higher
    const wp = 0.3 + 0.5 * (1 - (state.bpm - 30) / 210);
    const wx = cx + Math.sin(ang) * len * wp, wy = pivotY - Math.cos(ang) * len * wp;
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(ang);
    ctx.fillStyle = text; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.roundRect(-W * 0.055, -H * 0.035, W * 0.11, H * 0.07, 8); ctx.fill();
    ctx.restore();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, pivotY, W * 0.028, 0, Math.PI * 2); ctx.fill();
  }
  function drawRing(ev, now, prog, col, col2, text) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.38;
    const pat = pattern(); const n = pat.length;
    ctx.lineWidth = R * 0.08; ctx.strokeStyle = "rgba(127,127,127,0.15)";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    if (ev) {
      const barProg = (ev.bib + prog) / n;
      ctx.strokeStyle = col; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + barProg * Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      const active = ev && ev.bib === i;
      const since = active ? prog * ev.dur : 1;
      const pulse = active ? Math.max(0, 1 - since * 4) : 0;
      const base = pat[i] === 3 ? R * 0.075 : pat[i] === 0 ? R * 0.035 : R * 0.055;
      ctx.beginPath();
      ctx.fillStyle = pat[i] === 0 ? "rgba(127,127,127,0.25)" : active ? col2 : (pat[i] === 3 ? col : "rgba(127,127,127,0.55)");
      ctx.arc(x, y, base + pulse * R * 0.07, 0, Math.PI * 2); ctx.fill();
    }
    if (ev) {
      const since = prog * ev.dur;
      const pulse = Math.max(0, 1 - since * 5);
      ctx.beginPath(); ctx.strokeStyle = col2; ctx.globalAlpha = 0.25 + 0.5 * pulse; ctx.lineWidth = R * 0.02;
      ctx.arc(cx, cy, R * (0.62 + 0.08 * pulse), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = text; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "700 " + Math.round(R * 0.5) + "px system-ui, sans-serif";
    ctx.fillText(ev ? String(ev.bib + 1) : "–", cx, cy - R * 0.04);
    ctx.font = "500 " + Math.round(R * 0.13) + "px system-ui, sans-serif";
    ctx.globalAlpha = 0.7; ctx.fillText(state.sig, cx, cy + R * 0.3); ctx.globalAlpha = 1;
  }
  function drawBars(ev, now, prog, col, col2, text) {
    const pat = pattern(); const n = pat.length;
    const pad = W * 0.06, gap = W * 0.02;
    const bw = (W - pad * 2 - gap * (n - 1)) / n;
    const base = H * 0.86, maxH = H * 0.66;
    for (let i = 0; i < n; i++) {
      const x = pad + i * (bw + gap);
      const lvlH = pat[i] === 3 ? 1 : pat[i] === 2 ? 0.72 : pat[i] === 1 ? 0.48 : 0.2;
      const active = ev && ev.bib === i;
      const bounce = active ? Math.max(0, 1 - prog * ev.dur * 4) : 0;
      const h = maxH * lvlH * (1 + 0.08 * bounce);
      const g = ctx.createLinearGradient(0, base - h, 0, base);
      g.addColorStop(0, active ? col2 : col); g.addColorStop(1, col);
      ctx.globalAlpha = pat[i] === 0 ? 0.25 : active ? 1 : 0.55;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x, base - h, bw, h, Math.min(14, bw / 3)); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = text; ctx.textAlign = "center"; ctx.font = "600 " + Math.round(Math.min(bw * 0.3, H * 0.06)) + "px system-ui, sans-serif";
      ctx.fillText(String(i + 1), x + bw / 2, base + H * 0.07);
    }
    if (ev) {
      // subdivision ticks
      const offs = ev.offs;
      for (let k = 0; k < offs.length; k++) {
        const on = prog >= offs[k] && (k === offs.length - 1 || prog < offs[k + 1]);
        ctx.fillStyle = on ? col2 : "rgba(127,127,127,0.35)";
        ctx.beginPath(); ctx.arc(W / 2 + (k - (offs.length - 1) / 2) * W * 0.04, H * 0.08, W * 0.009, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  function drawFlash(ev, now, prog, col, col2, text) {
    if (ev && ev.beat !== lastFlashBeat) { lastFlashBeat = ev.beat; flashLevel = ev.level === 0 ? 0.15 : ev.level === 3 ? 1 : 0.7; }
    flashLevel *= 0.92;
    ctx.fillStyle = ev && ev.level === 3 ? col : col2;
    ctx.globalAlpha = T.playing ? flashLevel * 0.85 : 0.08;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.fillStyle = text; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 " + Math.round(H * 0.42) + "px system-ui, sans-serif";
    ctx.fillText(ev ? String(ev.bib + 1) : "•", W / 2, H / 2);
    // edge pulse
    ctx.strokeStyle = col; ctx.lineWidth = W * 0.02 * (0.3 + flashLevel);
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, W - ctx.lineWidth, H - ctx.lineWidth);
  }
  let lastShownBib = -1;
  function beatPhase(ev, now) {
    if (!ev) return { bib: 0, prog: 0, flash: 0 };
    const prog = clamp((now - ev.time) / ev.dur, 0, 1);
    return { bib: ev.bib, prog, flash: Math.max(0, 1 - (now - ev.time) / 0.12), level: ev.level };
  }
  function drawDots(ev, now, prog, col, col2, text) {
    const beats = pattern().length, pat = pattern();
    const ph = beatPhase(ev, now);
    const gap = W / (beats + 1);
    const r = Math.min(gap * 0.32, H * 0.12);
    for (let i = 0; i < beats; i++) {
      const x = gap * (i + 1), y = H / 2;
      const active = ev && i === ph.bib;
      ctx.beginPath(); ctx.arc(x, y, active ? r * (1 + 0.25 * ph.flash) : r, 0, Math.PI * 2);
      ctx.fillStyle = pat[i] === 0 ? "rgba(128,128,128,.18)" : active ? (pat[i] === 3 ? col2 : col) : "rgba(128,128,128,.35)";
      ctx.fill();
      ctx.fillStyle = text; ctx.font = "600 " + Math.round(r * 0.8) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y);
    }
  }
  function drawPulse(ev, now, prog, col, col2, text) {
    const ph = beatPhase(ev, now);
    const base = Math.min(W, H) * 0.22;
    const r = base * (1 + 0.35 * ph.flash);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
    ctx.fillStyle = ev && ph.level === 3 ? col2 : col; ctx.globalAlpha = ev ? 0.35 + 0.65 * ph.flash : 0.35; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, base * 1.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (ev ? ph.prog : 0));
    ctx.strokeStyle = col2; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = text; ctx.font = "800 " + Math.round(base * 0.8) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ev ? String(ph.bib + 1) : "•", W / 2, H / 2);
  }
  function drawWave(ev, now, prog, col, col2, text) {
    const beats = pattern().length;
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath();
    const mid = H / 2, amp = H * 0.28;
    const t0 = ev ? ev.beat : 0;
    for (let x = 0; x <= W; x += 3) {
      const u = x / W * beats;
      const local = u % 1;
      const spike = Math.exp(-local * 9) * (ev ? 1 : 0.35);
      const y = mid - Math.sin(local * Math.PI * 2) * amp * 0.25 - spike * amp * (Math.floor(u + t0) % beats === 0 ? 1.2 : 0.8);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (ev) {
      const x = ((ev.bib + prog) / beats) * W;
      ctx.strokeStyle = col2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, H * 0.1); ctx.lineTo(x, H * 0.9); ctx.stroke();
    }
  }
  function drawLadder(ev, now, prog, col, col2, text) {
    const beats = pattern().length, pat = pattern();
    const h = (H * 0.84) / beats;
    for (let i = 0; i < beats; i++) {
      const y = H * 0.08 + i * h;
      const active = ev && ev.bib === i;
      ctx.fillStyle = active ? (pat[i] === 3 ? col2 : col) : "rgba(128,128,128,.22)";
      ctx.fillRect(W * 0.12, y + 3, W * 0.76 * (active ? 0.6 + 0.4 * prog : 1), h - 6);
      ctx.fillStyle = text; ctx.font = "700 " + Math.round(Math.min(26, h * 0.5)) + "px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1) + (pat[i] === 3 ? " ›" : pat[i] === 0 ? " (mute)" : ""), W * 0.15, y + h / 2);
    }
  }
  function drawOrbit(ev, now, prog, col, col2, text) {
    const beats = pattern().length;
    const R = Math.min(W, H) * 0.36;
    ctx.strokeStyle = "rgba(128,128,128,.35)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < beats; i++) {
      const a = -Math.PI / 2 + (i / beats) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R, 9, 0, Math.PI * 2);
      ctx.fillStyle = ev && ev.bib === i ? col2 : "rgba(128,128,128,.6)"; ctx.fill();
    }
    const a = -Math.PI / 2 + (ev ? ((ev.bib + prog) / beats) * Math.PI * 2 : 0);
    ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R, 18, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = text; ctx.font = "800 " + Math.round(R * 0.5) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(state.bpm), W / 2, H / 2);
  }
  function drawCounter(ev, now, prog, col, col2, text) {
    const ph = beatPhase(ev, now);
    ctx.fillStyle = ev && ph.level === 3 ? col2 : col;
    ctx.globalAlpha = ev ? 0.55 + 0.45 * ph.flash : 0.6;
    ctx.font = "900 " + Math.round(H * 0.62) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ev ? String(ph.bib + 1) : String(state.bpm), W / 2, H / 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = text; ctx.font = "600 " + Math.round(H * 0.07) + "px system-ui";
    ctx.fillText(ev ? "of " + pattern().length : "BPM", W / 2, H * 0.88);
  }

  function draw() {
    resize();
    const col = cssVar("--accent") || "#ffb765", col2 = cssVar("--accent2") || "#ff7a59", text = cssVar("--text") || "#fff";
    ctx.clearRect(0, 0, W, H);
    let ev = null, prog = 0, now = 0;
    if (T.playing && actx) {
      now = actx.currentTime;
      ev = currentEvent(now);
      if (ev) prog = clamp((now - ev.time) / ev.dur, 0, 1);
      while (pendingVibes.length && pendingVibes[0].time <= now) {
        const v = pendingVibes.shift();
        try { navigator.vibrate(v.level === 3 ? 30 : 15); } catch (e) {}
      }
    }
    if (state.viz === "ring") drawRing(ev, now, prog, col, col2, text);
    else if (state.viz === "bars") drawBars(ev, now, prog, col, col2, text);
    else if (state.viz === "flash") drawFlash(ev, now, prog, col, col2, text);
    else if (state.viz === "dots") drawDots(ev, now, prog, col, col2, text);
    else if (state.viz === "pulse") drawPulse(ev, now, prog, col, col2, text);
    else if (state.viz === "wave") drawWave(ev, now, prog, col, col2, text);
    else if (state.viz === "ladder") drawLadder(ev, now, prog, col, col2, text);
    else if (state.viz === "orbit") drawOrbit(ev, now, prog, col, col2, text);
    else if (state.viz === "counter") drawCounter(ev, now, prog, col, col2, text);
    else drawPendulum(ev, now, prog, col, col2, text);

    const beats = pattern().length;
    if (ev) {
      $("barCounter").textContent = "Bar " + (Math.floor(ev.beat / beats) + 1) + " · Beat " + (ev.bib + 1);
      if (ev.beat !== lastShownBib) {
        lastShownBib = ev.beat;
        document.querySelectorAll(".beat").forEach((b, i) => b.classList.toggle("playing", i === ev.bib));
        $("widgetNeedle").style.transform = "rotate(" + (ev.beat % 2 === 0 ? 28 : -28) + "deg)";
      }
    } else {
      $("barCounter").textContent = T.playing ? "…" : "Stopped · " + state.sig;
    }
    requestAnimationFrame(draw);
  }

  // ---------------- UI rendering ----------------
  function chip(label, checked, onClick, pro) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(checked));
    b.textContent = label;
    if (pro && !isPro()) { const s = document.createElement("span"); s.className = "pro-badge"; s.textContent = "PRO"; b.appendChild(s); }
    b.addEventListener("click", onClick);
    return b;
  }
  function renderChips() {
    const vt = $("vizTabs"); vt.innerHTML = "";
    VIZ.forEach((v) => vt.appendChild(chip(v.name, v.id === state.viz, () => {
      if (v.pro && !isPro()) return openPaywall(v.name + " visualizer");
      state.viz = v.id; save(); renderChips();
    }, v.pro)));
    const sc = $("sigChips"); sc.innerHTML = "";
    SIGS.forEach((s) => sc.appendChild(chip(s.id, s.id === state.sig, () => { state.sig = s.id; save(); renderChips(); renderBeats(); renderSigNote(); renderWidget(); }, false)));
    const sb = $("subChips"); sb.innerHTML = "";
    SUBS.forEach((s) => sb.appendChild(chip(s.name, s.id === state.sub, () => { state.sub = s.id; save(); renderChips(); renderBeats(); }, false)));
    const kc = $("soundChips"); kc.innerHTML = "";
    KITS.forEach((k) => kc.appendChild(chip(k.name + (k.friend ? " 🎁" : ""), k.id === state.kit, () => {
      if (k.friend && !friendPack) { toast("Friend Pack kit: share an invite or redeem a friend code to unlock."); return; }
      if (k.friend && !friendPack) { toast("Friend Pack kit: share an invite or redeem a friend code to unlock."); return; }
      if (k.pro && !isPro()) return openPaywall(k.name + " sound kit");
      state.kit = k.id; save(); renderChips(); previewKit();
    }, k.pro || (k.friend && !friendPack))));
  }
  function previewKit() {
    if (!ensureAudio()) return;
    setTimeout(() => { try { click(state.kit, 3, false, actx.currentTime + 0.02); } catch (e) {} }, 30);
  }
  function renderSigNote() {
    const s = sigInfo();
    $("sigNote").textContent = s.unit === "eighth" ? "BPM counts eighth-note beats." : "BPM counts quarter-note beats.";
  }
  const LVL_NAME = ["Mute", "Soft", "Normal", "Accent"];
  function renderBeats() {
    const row = $("beatRow"); row.innerHTML = "";
    pattern().forEach((lvl, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "beat"; b.dataset.lvl = String(lvl);
      b.innerHTML = "<span>" + (i + 1) + "</span><small>" + LVL_NAME[lvl] + "</small>";
      b.setAttribute("aria-label", "Beat " + (i + 1) + ": " + LVL_NAME[lvl]);
      b.addEventListener("click", () => {
        const p = pattern();
        p[i] = p[i] === 3 ? 2 : p[i] === 2 ? 1 : p[i] === 1 ? 0 : 3;
        save(); renderBeats();
      });
      row.appendChild(b);
    });
    const sr = $("subBeatRow");
    if (sr) {
      sr.innerHTML = "";
      const sp = subPattern();
      $("subBeatWrap").hidden = sp.length < 2;
      sp.forEach((lvl, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "beat sub-beat"; b.dataset.lvl = String(lvl);
        b.innerHTML = "<span>" + (i === 0 ? "beat" : "+" + i) + "</span><small>" + LVL_NAME[lvl] + "</small>";
        b.setAttribute("aria-label", "Subdivision " + (i + 1) + ": " + LVL_NAME[lvl]);
        b.disabled = i === 0;
        b.addEventListener("click", () => {
          const p = subPattern();
          p[i] = p[i] === 3 ? 2 : p[i] === 2 ? 1 : p[i] === 1 ? 0 : 3;
          save(); renderBeats();
        });
        sr.appendChild(b);
      });
    }
  }
  function renderTransport() {
    const p = $("playBtn");
    p.textContent = T.playing ? "❚❚ Stop" : "▶ Start";
    p.setAttribute("aria-pressed", String(T.playing));
    $("widgetPlay").textContent = T.playing ? "Stop" : "Start";
  }
  function syncBpm() {
    $("bpmSlider").value = String(state.bpm);
    if (document.activeElement !== $("bpmInput")) $("bpmInput").value = String(state.bpm);
    $("tempoWord").textContent = tempoWord(state.bpm);
    renderWidget();
  }
  function setBpm(v) {
    v = clamp(Math.round(+v || state.bpm), 30, 240);
    state.bpm = v; save(); syncBpm();
  }
  function renderWidget() {
    $("widgetBpm").textContent = state.bpm + " BPM";
    $("widgetMeta").textContent = state.sig + " · " + tempoWord(state.bpm);
  }
  function renderTrainer() {
    const tr = state.trainer;
    $("trEnable").checked = !!tr.on;
    $("trBars").value = tr.bars; $("trStep").value = tr.step; $("trTarget").value = tr.target;
    const st = $("trainerStatus");
    st.hidden = !tr.on;
    st.textContent = tr.on ? "Trainer on: " + (tr.step >= 0 ? "+" : "") + tr.step + " BPM every " + tr.bars + " bars, until " + tr.target + " BPM" : "";
  }
  function renderThemes() {
    const g = $("themeGrid"); g.innerHTML = "";
    THEMES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "theme-swatch"; b.setAttribute("aria-pressed", String(t.id === state.theme));
      const i = document.createElement("i");
      i.style.background = "linear-gradient(135deg," + t.c[0] + "," + t.c[1] + "), " + t.c[2];
      i.style.background = "linear-gradient(135deg," + t.c[0] + " 0 50%," + t.c[1] + " 50% 75%," + t.c[2] + " 75%)";
      b.appendChild(i);
      const s = document.createElement("span"); s.textContent = t.name; b.appendChild(s);
      if (t.pro && !isPro()) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = "PRO"; b.appendChild(p); }
      if (t.friend) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = friendPack ? "FRIEND" : "🎁"; b.appendChild(p); }
      b.addEventListener("click", () => {
        if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; }
        if (t.pro && !isPro()) return openPaywall(t.name + " theme");
        applyTheme(t.id); renderThemes();
      });
      g.appendChild(b);
    });
  }
  const BUILTIN_THEMES = ["amber", "midnight", "violet", "forest", "ocean", "rose", "mono", "paper", "neon"];
  function applyTheme(id) {
    let t = THEMES.find((x) => x.id === id) || THEMES[0];
    if ((t.pro && !isPro()) || (t.friend && !friendPack)) { id = "amber"; t = THEMES[0]; }
    state.theme = id; save();
    const root = document.documentElement;
    ["--bg", "--bg2", "--accent", "--accent2", "--on-accent", "--glow1", "--glow2", "--card", "--line", "--text", "--muted"].forEach((k) => root.style.removeProperty(k));
    if (BUILTIN_THEMES.includes(id)) {
      if (id === "amber") root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", id);
    } else {
      root.setAttribute("data-theme", id);
      root.style.setProperty("--bg", t.c[2]);
      root.style.setProperty("--bg2", "color-mix(in srgb, " + t.c[2] + " 88%, " + (t.light ? "#000" : "#fff") + ")");
      root.style.setProperty("--accent", t.c[0]);
      root.style.setProperty("--accent2", t.c[1]);
      root.style.setProperty("--on-accent", t.light ? "#ffffff" : "#0b0b12");
      root.style.setProperty("--glow1", "color-mix(in srgb, " + t.c[0] + " 16%, transparent)");
      root.style.setProperty("--glow2", "color-mix(in srgb, " + t.c[1] + " 14%, transparent)");
      if (t.light) {
        root.style.setProperty("--card", "rgba(60,40,20,.05)"); root.style.setProperty("--line", "rgba(60,40,20,.14)");
        root.style.setProperty("--text", "#2a2118"); root.style.setProperty("--muted", "#7a6a58");
      }
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (THEMES.find((x) => x.id === id) || THEMES[0]).c[2]);
  }

  // setlist
  let editingId = null;
  function songSummary(s) {
    const kit = KITS.find((k) => k.id === s.kit);
    return s.bpm + " BPM · " + s.sig + " · " + (kit ? kit.name : "");
  }
  function renderSetlist() {
    const ul = $("setlist"); ul.innerHTML = "";
    $("setlistCount").textContent = state.setlist.length + (state.setlist.length === 1 ? " song" : " songs") + (!isPro() ? " · " + Math.min(state.setlist.length, FREE_SONGS) + "/" + FREE_SONGS + " free" : "");
    if (!state.setlist.length) {
      const li = document.createElement("li"); li.className = "muted empty";
      li.textContent = "No songs yet. Save the current tempo, signature and sound as a song.";
      ul.appendChild(li); return;
    }
    let lastSection = null;
    state.setlist.forEach((s, idx) => {
      const sec = (s.section || "").trim();
      if (sec && sec !== lastSection) {
        const h = document.createElement("li"); h.className = "setlist-section"; h.textContent = sec;
        ul.appendChild(h);
      }
      lastSection = sec;
      const li = document.createElement("li");
      const main = document.createElement("button");
      main.type = "button"; main.className = "song";
      const b = document.createElement("b"); b.textContent = s.name;
      const sm = document.createElement("small"); sm.textContent = songSummary(s) + (s.countIn ? " · count-in " + s.countIn : "");
      main.append(b, sm);
      if (s.notes) { const nt = document.createElement("small"); nt.className = "song-note"; nt.textContent = "📝 " + s.notes; main.appendChild(nt); }
      main.title = "Load this song";
      main.addEventListener("click", () => loadSong(s));
      li.appendChild(main);
      const mk = (txt, label, fn, dis) => { const x = document.createElement("button"); x.type = "button"; x.className = "icon-mini"; x.textContent = txt; x.setAttribute("aria-label", label); x.disabled = !!dis; x.addEventListener("click", fn); return x; };
      li.appendChild(mk("↑", "Move up", () => moveSong(idx, -1), idx === 0));
      li.appendChild(mk("↓", "Move down", () => moveSong(idx, 1), idx === state.setlist.length - 1));
      li.appendChild(mk("✎", "Edit song", () => openEdit(s)));
      li.appendChild(mk("✕", "Delete song", () => { state.setlist.splice(idx, 1); save(); renderSetlist(); toast("Song removed"); }));
      ul.appendChild(li);
    });
  }
  function moveSong(i, d) {
    const j = i + d; if (j < 0 || j >= state.setlist.length) return;
    const [s] = state.setlist.splice(i, 1); state.setlist.splice(j, 0, s); save(); renderSetlist();
  }
  function loadSong(s) {
    const kit = KITS.find((k) => k.id === s.kit);
    state.bpm = clamp(s.bpm, 30, 240);
    if (SIGS.some((x) => x.id === s.sig)) state.sig = s.sig;
    if (s.sub && SUBS.some((x) => x.id === s.sub)) state.sub = s.sub;
    if (kit && (!kit.pro || isPro())) state.kit = kit.id;
    if (s.pattern && Array.isArray(s.pattern)) state.patterns[state.sig] = s.pattern.slice(0, sigInfo().beats);
    if (s.countIn != null) state.countIn = clamp(Math.round(+s.countIn || 0), 0, 4);
    const ci = $("countInSel"); if (ci) ci.value = String(state.countIn || 0);
    save(); syncBpm(); renderChips(); renderBeats(); renderSigNote();
    toast("Loaded " + s.name);
  }
  function addSong(name) {
    if (!isPro() && state.setlist.length >= FREE_SONGS) { openPaywall("Unlimited setlist songs"); return; }
    name = (name || "").trim() || "Song " + (state.setlist.length + 1);
    state.setlist.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, bpm: state.bpm, sig: state.sig, sub: state.sub, kit: state.kit, pattern: pattern().slice(), section: "", notes: "", countIn: state.countIn || 0 });
    save(); renderSetlist(); toast("Saved “" + name + "”");
  }
  function openEdit(s) {
    editingId = s.id;
    $("editName").value = s.name; $("editBpm").value = s.bpm;
    const sg = $("editSig"); sg.innerHTML = ""; SIGS.forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.id; sg.appendChild(o); }); sg.value = s.sig;
    const ks = $("editSound"); ks.innerHTML = ""; KITS.forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.name + (x.pro && !isPro() ? " (Pro)" : ""); ks.appendChild(o); }); ks.value = s.kit;
    if ($("editSection")) $("editSection").value = s.section || "";
    if ($("editNotes")) $("editNotes").value = s.notes || "";
    if ($("editCountIn")) $("editCountIn").value = String(s.countIn || 0);
    openModal("editModal");
  }

  // ---------------- modals & toast ----------------
  let lastFocus = null;
  function openModal(id) { lastFocus = document.activeElement; $(id).hidden = false; const f = $(id).querySelector("button, input"); if (f) f.focus({ preventScroll: true }); }
  function closeModal(id) { $(id).hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200); }

  // ---------------- monetization ----------------
  const SLUG = "tempo-tap";
  function buildMonetizationUI() {
    const pro = $("proModal");
    pro.querySelector(".modal").innerHTML = `
      <div class="modal-head"><h3 id="proTitle">TempoTap Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>
      <p class="pay-lead" id="payLead">Unlock every visualizer, sound kit and theme.</p>
      <ul class="pro-list">
        <li><span>🎨</span><div><b>All 10 visualizers &amp; 18 color themes</b><small>Beat Bars, Flash Screen and every theme</small></div></li>
        <li><span>🥁</span><div><b>All 16 sound kits</b><small>Adds Rimshot, Hi-Hat and Marimba</small></div></li>
        <li><span>📋</span><div><b>Unlimited song setlist</b><small>Free tier saves up to ${FREE_SONGS} songs</small></div></li>
        <li><span>🚫</span><div><b>No ads</b><small>A clean, distraction-free practice screen</small></div></li>
      </ul>
      <div class="plans" role="radiogroup" aria-label="Plan">
        <button type="button" class="plan" data-plan="monthly" role="radio" aria-checked="false"><b>Monthly</b><span class="price">$2.99</span><small>per month</small></button>
        <button type="button" class="plan best" data-plan="yearly" role="radio" aria-checked="true"><em>Best Value</em><b>Yearly</b><span class="price">$14.99</span><small>per year</small></button>
        <button type="button" class="plan" data-plan="lifetime" role="radio" aria-checked="false"><b>Lifetime</b><span class="price">$29.99</span><small>one-time</small></button>
      </div>
      <button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>
      <div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>
      <div class="demo-box">
        <label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label>
        <small class="muted">Preview only — no billing, no purchase.</small>
      </div>
      <p class="pay-legal muted"><a href="../../${SLUG}/privacy/">Privacy Policy</a> · <a href="../../${SLUG}/terms/">Terms</a></p>`;
    pro.querySelector("[data-close]").addEventListener("click", () => closeModal("proModal"));

    const ad = document.createElement("div");
    ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);

    const info = document.createElement("section");
    info.className = "card info-card"; info.id = "settingsInfo";
    info.innerHTML = `<h3>Settings &amp; info</h3>
      <div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>
      <div class="info-actions">
        <button class="btn" id="infoPro" type="button">TempoTap Pro</button>
        <button class="btn" id="infoRestore" type="button">Restore Purchases</button>
      </div>
      <p class="info-links"><a href="../../${SLUG}/privacy/">Privacy Policy</a> · <a href="../../${SLUG}/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>
      <p class="muted small">TempoTap by Jonidge · Works offline · Your songs stay on this device.</p>`;
    document.querySelector(".side").appendChild(info);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) {
    $("payLead").textContent = reason ? reason + " is part of TempoTap Pro." : "Unlock every visualizer, sound kit and theme.";
    $("demoPro").checked = isPro();
    openModal("proModal");
  }
  function setPro(on, source) {
    state.pro = !!on;
    if (!state.pro) {
      const k = KITS.find((x) => x.id === state.kit); if (k && k.pro) state.kit = "woodblock";
      const v = VIZ.find((x) => x.id === state.viz); if (v && v.pro) state.viz = "pendulum";
    }
    save();
    applyTheme(state.theme);
    applyProUI();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: state.pro, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    $("planLabel").textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    renderChips(); renderThemes(); renderSetlist();
  }
  function restore() {
    let stored = false;
    try { stored = !!JSON.parse(localStorage.getItem(KEY) || "{}").pro; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
  }

  // ---------------- events ----------------
  function bindUI() {
    document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); });
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (e.code === "Space" && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(tag) && document.querySelectorAll(".modal-backdrop:not([hidden])").length === 0) { e.preventDefault(); toggle(); }
    });
    $("playBtn").addEventListener("click", toggle);
    $("widgetPlay").addEventListener("click", toggle);
    $("minusBtn").addEventListener("click", () => setBpm(state.bpm - 1));
    $("plusBtn").addEventListener("click", () => setBpm(state.bpm + 1));
    $("bpmSlider").addEventListener("input", (e) => setBpm(e.target.value));
    $("bpmInput").addEventListener("change", (e) => { setBpm(e.target.value); e.target.value = String(state.bpm); });
    $("bpmInput").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
    const qb = $("quickBpm");
    QUICK.forEach((q) => { const b = document.createElement("button"); b.type = "button"; b.textContent = String(q); b.addEventListener("click", () => setBpm(q)); qb.appendChild(b); });

    let taps = [];
    $("tapBtn").addEventListener("click", () => {
      const now = performance.now();
      if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
      taps.push(now);
      if (taps.length > 8) taps.shift();
      const btn = $("tapBtn"); btn.classList.add("hit"); setTimeout(() => btn.classList.remove("hit"), 90);
      if (taps.length >= 2) {
        const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
        setBpm(60000 / iv);
        $("tapInfo").textContent = taps.length + " taps · " + state.bpm + " BPM";
      } else $("tapInfo").textContent = "keep tapping…";
    });

    $("accentReset").addEventListener("click", () => { state.patterns[state.sig] = defaultPattern(state.sig); save(); renderBeats(); });
    $("volSlider").addEventListener("input", (e) => {
      state.vol = +e.target.value; $("volOut").textContent = state.vol + "%";
      if (master) master.gain.setTargetAtTime(state.vol / 100, actx.currentTime, 0.01);
      save();
    });
    $("vibToggle").addEventListener("change", (e) => { state.vib = e.target.checked; save(); if (state.vib && navigator.vibrate) try { navigator.vibrate(20); } catch (x) {} });

    const trChange = () => {
      state.trainer.bars = clamp(Math.round(+$("trBars").value || 4), 1, 64);
      let st = Math.round(+$("trStep").value || 0); if (st === 0) st = 1;
      state.trainer.step = clamp(st, -20, 20);
      state.trainer.target = clamp(Math.round(+$("trTarget").value || 140), 30, 240);
      save(); renderTrainer();
    };
    ["trBars", "trStep", "trTarget"].forEach((id) => $(id).addEventListener("change", trChange));
    $("trEnable").addEventListener("change", (e) => { state.trainer.on = e.target.checked; trChange(); T.trainerBars = 0; save(); renderTrainer(); if (state.trainer.on) toast("Trainer armed — starts with playback"); });

    $("saveForm").addEventListener("submit", (e) => { e.preventDefault(); addSong($("songName").value); $("songName").value = ""; });
    $("saveQuickBtn").addEventListener("click", () => { $("songName").scrollIntoView({ behavior: "smooth", block: "center" }); $("songName").focus({ preventScroll: true }); });
    $("editUseCurrent").addEventListener("click", () => { $("editBpm").value = state.bpm; $("editSig").value = state.sig; $("editSound").value = state.kit; });
    $("editSave").addEventListener("click", () => {
      const s = state.setlist.find((x) => x.id === editingId); if (!s) return closeModal("editModal");
      s.name = $("editName").value.trim() || s.name;
      s.bpm = clamp(Math.round(+$("editBpm").value || s.bpm), 30, 240);
      if ($("editSig").value !== s.sig) { s.sig = $("editSig").value; delete s.pattern; }
      const kit = KITS.find((k) => k.id === $("editSound").value);
      if (kit && kit.pro && !isPro()) { openPaywall(kit.name + " sound kit"); return; }
      if (kit) s.kit = kit.id;
      if ($("editSection")) s.section = $("editSection").value.trim().slice(0, 30);
      if ($("editNotes")) s.notes = $("editNotes").value.trim().slice(0, 200);
      if ($("editCountIn")) s.countIn = clamp(Math.round(+$("editCountIn").value || 0), 0, 4);
      save(); renderSetlist(); closeModal("editModal"); toast("Song updated");
    });

    $("themeBtn").addEventListener("click", () => { renderThemes(); openModal("themeModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());

    // monetization events
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => {
      window.JonidgeMonetization.purchase(selectedPlan);
    });
    $("restoreBtn").addEventListener("click", restore);
    $("infoRestore").addEventListener("click", restore);
    $("infoPro").addEventListener("click", () => openPaywall());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && actx && actx.state === "suspended") actx.resume().catch(() => {});
    });
  }

  // ---------------- init ----------------
  buildMonetizationUI();
  bindUI();
  applyTheme(state.theme);
  $("volSlider").value = String(state.vol); $("volOut").textContent = state.vol + "%";
  $("vibToggle").checked = !!state.vib;
  syncBpm(); renderChips(); renderBeats(); renderSigNote(); renderTransport(); renderTrainer(); applyProUI();
  resize(); requestAnimationFrame(draw);

  window.TempoTap = {
    getState: () => JSON.parse(JSON.stringify(state)),
    counts: () => ({ kits: KITS.filter((k) => !k.friend).length, friendKits: KITS.filter((k) => k.friend).length, visualizers: VIZ.length, themes: THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length, maxSubdivisions: Math.max(...SUBS.map((x) => x.n)), subdivisions: SUBS.length, signatures: SIGS.length }),
    api: {
      $, state: () => state, save, isPro, openPaywall, toast, setBpm, syncBpm, start, stop, toggle, renderChips, renderBeats, renderSetlist, renderWidget, renderTrainer, loadSong, addSong,
      KITS, SIGS, SUBS, pattern, sigInfo, T, clamp, FREE_SONGS, applyTheme,
      friendPack: () => friendPack, setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} renderChips(); renderThemes(); },
      isPlaying: () => T.playing,
    }
  };
  window.JonidgeMonetization = {
    app: SLUG,
    isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    purchase: (plan) => {
      // Hook point for store billing (e.g. native in-app purchase). On the web demo nothing is charged.
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    restorePurchases: () => { restore(); return Promise.resolve({ pro: isPro(), demo: true }); },
    showPaywall: () => openPaywall(),
    adSlot: () => $("adSlot"),
  };
  window.TempoTap.getState = () => state; window.TempoTap.transport = T;
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
