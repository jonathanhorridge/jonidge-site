/* SynthLab DAW expansion: 48 extra presets, 7 drum kits, 7 extra master effects, 12 extra demo songs, 9 extra scales,
   chord progression helper, arpeggiator, automation lanes, quantise & humanise, local sample import, MIDI export,
   lessons, project share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const A = window.SynthLab && window.SynthLab.api;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s.startsWith("#") || s.startsWith(".") || s.includes(" ") ? s : "#" + s, r); const { clamp, uid, clone } = A;
  const SLUG = "synthlab-daw";
  const LS = { friend: "jonidge.synthlab.friendPack", lessons: "jonidge.synthlab.lessons", fx: "jonidge.synthlab.extraFx", kit: "jonidge.synthlab.kit", auto: "jonidge.synthlab.automation" };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
  const project = () => A.project();
  const toast = (m) => A.toast(m);

  /* ================= presets 16 -> 64 ================= */
  const EXTRA_PRESETS = [];
  const presetNames = [
    ["deep-house-bass", "Deep House Bass", { osc1: "sawtooth", osc2: "square", mix2: 0.3, sub: 0.5, cutoff: 600, resonance: 3, filterEnv: 0.4, fD: 0.2, ampD: 0.25, ampS: 0.5 }],
    ["pluck-keys", "Pluck Keys", { osc1: "triangle", osc2: "sine", mix2: 0.4, cutoff: 2600, filterEnv: 0.4, fD: 0.25, ampD: 0.4, ampS: 0.2, ampR: 0.2 }],
    ["warm-strings", "Warm Strings", { osc1: "sawtooth", osc2: "sawtooth", detune: 16, cutoff: 2600, ampA: 0.4, ampR: 0.7, ampS: 0.9 }],
    ["square-bass", "Square Bass", { osc1: "square", osc2: "square", sub: 0.4, detune: 4, cutoff: 900, resonance: 2 }],
    ["sine-lead", "Pure Sine Lead", { osc1: "sine", osc2: "sine", mix2: 0, cutoff: 12000, ampA: 0.01, ampR: 0.15 }],
    ["noise-sweep", "Noise Sweep", { osc1: "sawtooth", osc2: "sawtooth", detune: 40, cutoff: 800, filterEnv: 0.8, fA: 0.6, fD: 1.5, ampA: 0.5, ampR: 1.2 }],
    ["retro-arp", "Retro Arp", { osc1: "square", osc2: "square", octave2: 1, mix2: 0.4, cutoff: 3000, ampD: 0.12, ampS: 0.3, ampR: 0.06 }],
    ["soft-pad", "Soft Pad", { osc1: "triangle", osc2: "sine", mix2: 0.6, detune: 10, cutoff: 1800, ampA: 0.9, ampR: 1.6, ampS: 0.9 }],
    ["growl-bass", "Growl Bass", { osc1: "sawtooth", osc2: "square", mix2: 0.6, cutoff: 500, resonance: 9, filterEnv: 0.6, lfoRate: 3, lfoDepth: 0.5, lfoTarget: "filter" }],
    ["music-box", "Music Box", { osc1: "sine", osc2: "sine", fm: 0.5, fmRatio: 4, cutoff: 9000, ampD: 0.9, ampS: 0, ampR: 0.6 }],
    ["brass-stab", "Brass Stab", { osc1: "sawtooth", osc2: "sawtooth", detune: 9, cutoff: 1400, filterEnv: 0.6, fD: 0.3, ampA: 0.03, ampD: 0.3, ampS: 0.6 }],
    ["dream-keys", "Dream Keys", { osc1: "sine", osc2: "triangle", mix2: 0.5, octave2: 1, cutoff: 4000, ampA: 0.02, ampD: 1.4, ampS: 0.3, ampR: 0.8, lfoRate: 0.6, lfoDepth: 0.1, lfoTarget: "amp" }],
    ["laser-lead", "Laser Lead", { osc1: "sawtooth", osc2: "square", mix2: 0.3, cutoff: 5000, resonance: 5, glide: 0.08, lfoRate: 7, lfoDepth: 0.2, lfoTarget: "pitch" }],
    ["sub-drop", "Sub Drop", { osc1: "sine", osc2: "sine", mix2: 0, sub: 0.8, cutoff: 400, ampA: 0.01, ampR: 0.4, glide: 0.2 }],
    ["choir-pad", "Choir Pad", { osc1: "triangle", osc2: "sawtooth", mix2: 0.3, detune: 12, cutoff: 1600, resonance: 2, ampA: 0.8, ampR: 1.5 }],
    ["clav", "Clav Snap", { osc1: "square", osc2: "sawtooth", mix2: 0.3, cutoff: 1800, resonance: 4, filterEnv: 0.7, fD: 0.1, ampD: 0.15, ampS: 0.1 }],
    ["analog-poly", "Analog Poly", { osc1: "sawtooth", osc2: "triangle", mix2: 0.5, detune: 11, cutoff: 2800, ampA: 0.02, ampS: 0.7 }],
    ["wobble", "Wobble Bass", { osc1: "sawtooth", osc2: "square", mix2: 0.5, sub: 0.4, cutoff: 700, resonance: 7, lfoRate: 2, lfoDepth: 0.7, lfoTarget: "filter" }],
    ["glass-bell", "Glass Bell", { osc1: "sine", osc2: "sine", fm: 0.8, fmRatio: 7, cutoff: 10000, ampD: 2, ampS: 0, ampR: 1.5 }],
    ["lofi-keys", "Lo-Fi Keys", { osc1: "triangle", osc2: "sine", mix2: 0.4, detune: 7, cutoff: 1800, ampD: 1, ampS: 0.4, lfoRate: 4.5, lfoDepth: 0.06, lfoTarget: "pitch" }],
    ["trance-lead", "Trance Lead", { osc1: "sawtooth", osc2: "sawtooth", detune: 20, cutoff: 5200, resonance: 2, ampA: 0.01, ampR: 0.25 }],
    ["organ-full", "Full Organ", { osc1: "sine", osc2: "square", mix2: 0.3, octave2: 1, sub: 0.4, cutoff: 6000, ampA: 0.01, ampS: 1, ampR: 0.05 }],
    ["kalimba", "Kalimba", { osc1: "sine", osc2: "triangle", fm: 0.25, fmRatio: 5, cutoff: 5000, ampD: 0.5, ampS: 0.05, ampR: 0.3 }],
    ["dark-pad", "Dark Pad", { osc1: "sawtooth", osc2: "sawtooth", detune: 18, cutoff: 900, ampA: 1.5, ampR: 2, ampS: 0.9 }],
    ["funk-bass", "Funk Bass", { osc1: "square", osc2: "sawtooth", mix2: 0.3, cutoff: 1100, resonance: 5, filterEnv: 0.6, fD: 0.12, ampD: 0.2, ampS: 0.4 }],
    ["shimmer", "Shimmer", { osc1: "sine", osc2: "sawtooth", mix2: 0.2, octave2: 1, detune: 14, cutoff: 7000, ampA: 0.6, ampR: 1.8 }],
    ["chip-bass", "Chip Bass", { osc1: "square", osc2: "square", mix2: 0, cutoff: 4000, ampD: 0.1, ampS: 0.7, ampR: 0.03 }],
    ["vapor-keys", "Vapor Keys", { osc1: "triangle", osc2: "sawtooth", mix2: 0.25, detune: 15, cutoff: 2200, ampA: 0.05, ampD: 1.2, ampS: 0.5, ampR: 0.9, lfoRate: 0.3, lfoDepth: 0.2, lfoTarget: "filter" }],
    ["hoover", "Hoover Lead", { osc1: "sawtooth", osc2: "square", mix2: 0.7, detune: 35, cutoff: 3000, resonance: 3, glide: 0.05 }],
    ["marimba", "Marimba", { osc1: "sine", osc2: "sine", fm: 0.3, fmRatio: 4, cutoff: 4000, ampD: 0.35, ampS: 0, ampR: 0.2 }],
    ["wide-pad", "Wide Pad", { osc1: "sawtooth", osc2: "sawtooth", mix2: 0.9, detune: 28, cutoff: 2400, ampA: 1, ampR: 1.8 }],
    ["talk-lead", "Formant Lead", { osc1: "sawtooth", osc2: "square", mix2: 0.4, cutoff: 1200, resonance: 11, filterEnv: 0.3 }],
    ["pulse-bass", "Pulse Bass", { osc1: "square", osc2: "sine", mix2: 0.5, sub: 0.5, cutoff: 800, filterEnv: 0.3, ampD: 0.18, ampS: 0.6 }],
    ["harp", "Harp", { osc1: "triangle", osc2: "sine", mix2: 0.3, cutoff: 4500, ampD: 0.8, ampS: 0.05, ampR: 0.5 }],
    ["ambient-keys", "Ambient Keys", { osc1: "sine", osc2: "triangle", mix2: 0.5, cutoff: 3000, ampA: 0.3, ampD: 2, ampS: 0.4, ampR: 2 }],
    ["acid-bass", "Acid Bass", { osc1: "sawtooth", osc2: "sawtooth", mix2: 0, cutoff: 350, resonance: 16, filterEnv: 0.85, fD: 0.2, fS: 0.05, ampD: 0.25, ampS: 0.4 }],
    ["supersaw-pad", "Supersaw Pad", { osc1: "sawtooth", osc2: "sawtooth", mix2: 0.85, detune: 24, cutoff: 3600, ampA: 0.5, ampR: 1.2 }],
    ["whistle", "Whistle Lead", { osc1: "sine", osc2: "sine", mix2: 0, cutoff: 8000, lfoRate: 5.5, lfoDepth: 0.1, lfoTarget: "pitch", ampA: 0.05 }],
    ["metallic", "Metallic Hit", { osc1: "square", osc2: "square", fm: 0.6, fmRatio: 1.41, cutoff: 6000, ampD: 0.4, ampS: 0, ampR: 0.3 }],
    ["soft-bass", "Soft Bass", { osc1: "triangle", osc2: "sine", mix2: 0.5, sub: 0.3, cutoff: 1000, ampD: 0.3, ampS: 0.7 }],
    ["epic-brass", "Epic Brass", { osc1: "sawtooth", osc2: "sawtooth", detune: 7, cutoff: 1100, filterEnv: 0.7, fA: 0.1, fD: 0.5, ampA: 0.08, ampS: 0.8 }],
    ["crystal", "Crystal", { osc1: "sine", osc2: "triangle", fm: 0.4, fmRatio: 2.5, octave2: 1, cutoff: 9000, ampD: 1.2, ampS: 0.1, ampR: 1 }],
    ["dub-chord", "Dub Chord", { osc1: "square", osc2: "sawtooth", mix2: 0.3, detune: 6, cutoff: 1500, ampD: 0.3, ampS: 0.2, ampR: 0.3 }],
    ["night-drive", "Night Drive Lead", { osc1: "sawtooth", osc2: "square", mix2: 0.35, detune: 13, cutoff: 3200, resonance: 3, ampR: 0.3 }],
    ["friend-aurora-pad", "Friend Aurora Pad", { osc1: "sawtooth", osc2: "triangle", mix2: 0.6, detune: 19, cutoff: 2000, ampA: 1.1, ampR: 2.2, lfoRate: 0.2, lfoDepth: 0.3, lfoTarget: "filter" }, true],
    ["friend-comet-lead", "Friend Comet Lead", { osc1: "square", osc2: "sawtooth", mix2: 0.4, octave2: 1, detune: 9, cutoff: 4800, lfoRate: 6, lfoDepth: 0.15, lfoTarget: "pitch" }, true],
    ["friend-ember-bass", "Friend Ember Bass", { osc1: "sawtooth", osc2: "square", mix2: 0.5, sub: 0.6, cutoff: 650, resonance: 6, filterEnv: 0.5 }, true],
    ["breeze-flute", "Breeze Flute", { osc1: "triangle", osc2: "sine", mix2: 0.4, cutoff: 3400, ampA: 0.1, lfoRate: 4.8, lfoDepth: 0.07, lfoTarget: "pitch" }]
  ];
  presetNames.forEach(([id, name, p, friend], i) => {
    if (A.PRESETS.some((x) => x.id === id)) return;
    A.PRESETS.push({ id, name, free: !friend && i < 6, friend: !!friend, p: A.patch(p) });
  });

  /* ================= scales 11 -> 20 ================= */
  const EXTRA_SCALES = {
    locrian: { name: "Locrian", iv: [0, 1, 3, 5, 6, 8, 10] },
    melodicMinor: { name: "Melodic Minor", iv: [0, 2, 3, 5, 7, 9, 11] },
    wholeTone: { name: "Whole Tone", iv: [0, 2, 4, 6, 8, 10] },
    diminished: { name: "Diminished", iv: [0, 2, 3, 5, 6, 8, 9, 11] },
    phrygianDom: { name: "Phrygian Dominant", iv: [0, 1, 4, 5, 7, 8, 10] },
    hirajoshi: { name: "Hirajoshi", iv: [0, 2, 3, 7, 8] },
    hungarianMinor: { name: "Hungarian Minor", iv: [0, 2, 3, 6, 7, 8, 11] },
    pentBlues: { name: "Blues Major", iv: [0, 2, 3, 4, 7, 9] },
    lydianDom: { name: "Lydian Dominant", iv: [0, 2, 4, 6, 7, 9, 10] }
  };
  Object.keys(EXTRA_SCALES).forEach((k) => { if (!A.SCALES[k]) A.SCALES[k] = EXTRA_SCALES[k]; });
  function refreshScales() {
    const ss = $("scaleSelect"); if (!ss) return;
    const cur = project().scale;
    ss.innerHTML = "";
    Object.keys(A.SCALES).forEach((k) => { const o = A.el("option", null, A.SCALES[k].name); o.value = k; ss.appendChild(o); });
    ss.value = cur;
  }
  refreshScales();

  /* ================= demo songs 4 -> 16 ================= */
  const DEMO_SPECS = [
    ["deep-house", "Deep House Night", 122, "minor", 9, "deep-house-bass", "dream-keys", "soft-pad", true],
    ["trap", "Trap Bounce", 140, "minor", 5, "sub-drop", "retro-arp", "dark-pad", true],
    ["funk", "Funk Pocket", 108, "dorian", 4, "funk-bass", "clav", "dub-chord", false],
    ["trance", "Trance Horizon", 138, "minor", 2, "pulse-bass", "trance-lead", "supersaw-pad", false],
    ["reggae", "Dub Garden", 76, "major", 7, "soft-bass", "dub-chord", "warm-strings", false],
    ["disco", "Disco Lights", 118, "minor", 0, "funk-bass", "night-drive", "analog-poly", false],
    ["chiptune", "Chip Adventure", 150, "major", 0, "chip-bass", "retro-arp", "square-bass", false],
    ["jazz", "Late Jazz Club", 92, "dorian", 2, "soft-bass", "lofi-keys", "dream-keys", false],
    ["cinematic", "Cinematic Rise", 70, "minor", 7, "sub-drop", "epic-brass", "choir-pad", false],
    ["synthpop", "Synthpop Hearts", 116, "major", 5, "pulse-bass", "night-drive", "wide-pad", false],
    ["drum-bass", "Fast Breakbeat", 172, "minor", 4, "reese-bass", "laser-lead", "dark-pad", false],
    ["musicbox", "Music Box Waltz", 68, "major", 0, "soft-bass", "music-box", "soft-pad", false]
  ];
  const SCALE_STEPS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] };
  function buildExtraDemo(spec) {
    const [id, name, bpm, scale, root, bassP, leadP, padP] = spec;
    const p = A.newProject();
    p.name = name; p.bpm = bpm; p.scale = scale; p.root = root; p.songBars = 8; p.loopBars = 8; p.mode = "song";
    p.tracks = [];
    const add = (kind, nm, preset, idx) => { const t = A.makeTrack(kind, nm, preset, idx); p.tracks.push(t); return t; };
    const drums = add("drums", "Drum Kit", null, 4);
    const bass = add("synth", "Bass", bassP, 1);
    const lead = add("synth", "Lead", leadP, 0);
    const pad = add("synth", "Chords", padP, 2);
    const steps = SCALE_STEPS[scale] || SCALE_STEPS.minor;
    const deg = (d, oct) => 12 * (oct + 1) + root + steps[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const prog = [[0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 5, 3]][id.length % 3];
    const pats = ["A", "B", "C", "D"];
    pats.forEach((pat, pi) => {
      const d = prog[pi];
      const rootNote = deg(d, 1);
      bass.patterns[pat].notes = [0, 2, 4, 6, 8, 10, 12, 14].map((s, i) => ({ id: uid(), p: rootNote + (i % 4 === 3 ? 12 : 0), s, l: 1.5, v: i % 2 ? 0.7 : 0.9 }));
      pad.patterns[pat].notes = [0, 2, 4].map((k) => ({ id: uid(), p: deg(d + k * 2, 3), s: 0, l: 16, v: 0.55 }));
      const mel = [0, 2, 4, 2, 5, 4, 2, 1];
      lead.patterns[pat].notes = mel.map((m, i) => ({ id: uid(), p: deg(d + m, 4), s: i * 2, l: 1.5, v: 0.75 }));
      const four = id === "trap" || id === "drum-bass" ? "X.....X...X....." : "X...X...X...X...";
      drums.patterns[pat].steps = A.drumSteps(four + "|....X.......X..." + (pi % 2 ? "|x.x.x.x.x.x.xxxx" : "|x.x.x.x.x.x.x.x.") + "|..............x.|" + "................|................|................|" + (pi === 3 ? "X..............." : "................"));
    });
    const arr = ["A", "A", "B", "B", "C", "C", "D", "D"];
    p.tracks.forEach((t) => { t.arrangement = arr.slice(); });
    drums.arrangement = ["C", "A", "A", "B", "A", "B", "D", "B"];
    return p;
  }
  DEMO_SPECS.forEach((spec) => { if (!A.DEMOS.some((d) => d.id === spec[0])) A.DEMOS.push({ id: spec[0], name: spec[1], desc: spec[2] + " BPM · " + spec[1].toLowerCase() + " groove with bass, lead and chords", free: spec[8] }); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-demo]");
    if (!b) return;
    const spec = DEMO_SPECS.find((s) => s[0] === b.dataset.demo);
    if (!spec) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!spec[8] && !A.isPro()) { A.closeModal("demoModal"); A.openPaywall(spec[1] + " demo"); return; }
    A.setProject(buildExtraDemo(spec));
    A.closeModal("demoModal");
    toast("Loaded “" + spec[1] + "” — press ▶");
  }, true);

  /* ================= drum kits ================= */
  const KITS = [
    ["Studio", {}],
    ["Punchy", { kick: [2, 0.8, 1], snare: [1, 0.8, 1], chat: [3, 0.7], ohat: [3, 0.7] }],
    ["Deep", { kick: [-5, 1.4, 1.1], tom: [-4, 1.3], snare: [-2, 1.1] }],
    ["Tight electronic", { kick: [1, 0.6], snare: [3, 0.6], chat: [5, 0.5], clap: [2, 0.7], crash: [2, 0.6] }],
    ["Lo-fi dusty", { kick: [-2, 1.1, 0.85], snare: [-1, 1.2, 0.8], chat: [-3, 1.3, 0.6], ohat: [-3, 1.2, 0.6] }],
    ["Bright pop", { kick: [3, 0.7], snare: [4, 0.7], chat: [6, 0.6], rim: [4, 0.8], crash: [4, 0.8] }],
    ["Heavy", { kick: [-7, 1.6, 1.15], snare: [-3, 1.3, 1.05], tom: [-6, 1.5], crash: [-2, 1.3] }],
    ["Percussive", { kick: [0, 0.5], snare: [6, 0.4], chat: [8, 0.4], ohat: [7, 0.5], clap: [5, 0.5], tom: [5, 0.6], rim: [7, 0.5] }]
  ];
  function applyKit(i) {
    const kit = KITS[i]; if (!kit) return;
    const drums = project().tracks.filter((t) => t.kind === "drums");
    if (!drums.length) { toast("Add a drum kit track first"); return; }
    drums.forEach((t) => {
      t.voices = A.DRUMS.map((d, r) => {
        const k = kit[1][d.id] || [0, 1, 0.9];
        return { tune: k[0] || 0, decay: clamp((d.decay || 0.3) * (k[1] || 1), 0.01, 3), level: k[2] == null ? 0.9 : k[2] };
      });
      t.kitName = kit[0];
    });
    lsSet(LS.kit, i);
    A.saveSoon(); A.renderDrums();
    toast("Drum kit: " + kit[0]);
  }

  /* ================= extra master effects (7 -> 14) ================= */
  const FX_DEFAULTS = {
    compressor: { on: false, threshold: -18, ratio: 4 },
    flanger: { on: false, mix: 0.4, rate: 0.25, depth: 0.002 },
    widener: { on: false, width: 1.4 },
    saturator: { on: false, drive: 0.3 },
    autopan: { on: false, rate: 0.5, depth: 0.6 },
    gate: { on: false, threshold: 0.05 },
    filter: { on: false, type: "lowpass", cutoff: 4000, resonance: 1 }
  };
  let extraFx = Object.assign({}, clone(FX_DEFAULTS), lsGet(LS.fx, {}));
  Object.keys(FX_DEFAULTS).forEach((k) => { extraFx[k] = Object.assign({}, FX_DEFAULTS[k], extraFx[k] || {}); });
  const saveFx = () => lsSet(LS.fx, extraFx);
  const chains = new WeakMap();
  const WORKLET = "class JxGate extends AudioWorkletProcessor{constructor(){super();this.g=1;this.port.onmessage=(e)=>{this.th=e.data;};}process(i,o){const inp=i[0],out=o[0];if(!inp||!inp.length)return true;const th=this.th==null?0.05:this.th;for(let n=0;n<out[0].length;n++){let a=0;for(let c=0;c<inp.length;c++)a=Math.max(a,Math.abs(inp[c][n]||0));const target=a>=th?1:0;this.g+=(target-this.g)*(target>this.g?0.05:0.002);for(let c=0;c<out.length;c++)out[c][n]=(inp[c]?(inp[c][n]||0):0)*this.g;}return true;}}registerProcessor('jx-gate',JxGate);";
  async function ensureGate(ctx) {
    if (!ctx.audioWorklet) return false;
    if (ctx.__jxGate) return ctx.__jxGate;
    ctx.__jxGate = ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }))).then(() => true, () => false);
    return ctx.__jxGate;
  }
  function satCurve(drive) { const n = 1024, c = new Float32Array(n); const k = 1 + drive * 20; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
  function buildChain(ctx) {
    const c = {};
    c.input = ctx.createGain();
    c.comp = ctx.createDynamicsCompressor();
    c.filter = ctx.createBiquadFilter();
    c.sat = ctx.createWaveShaper();
    // flanger
    c.flDry = ctx.createGain(); c.flWet = ctx.createGain(); c.flDelay = ctx.createDelay(0.05); c.flFb = ctx.createGain(); c.flLfo = ctx.createOscillator(); c.flDepth = ctx.createGain(); c.flOut = ctx.createGain();
    c.flDelay.delayTime.value = 0.004;
    c.flLfo.connect(c.flDepth); c.flDepth.connect(c.flDelay.delayTime); c.flLfo.start();
    // widener (mid/side)
    c.wSplit = ctx.createChannelSplitter(2); c.wMerge = ctx.createChannelMerger(2);
    c.wMidL = ctx.createGain(); c.wMidR = ctx.createGain(); c.wSideL = ctx.createGain(); c.wSideR = ctx.createGain();
    c.wMid = ctx.createGain(); c.wSide = ctx.createGain();
    c.wMidL.gain.value = 0.5; c.wMidR.gain.value = 0.5; c.wSideL.gain.value = 0.5; c.wSideR.gain.value = -0.5;
    c.wOutL = ctx.createGain(); c.wOutR = ctx.createGain();
    c.pan = ctx.createStereoPanner(); c.panLfo = ctx.createOscillator(); c.panDepth = ctx.createGain();
    c.panLfo.connect(c.panDepth); c.panDepth.connect(c.pan.pan); c.panLfo.start();
    c.gate = null;
    c.output = ctx.createGain();
    chains.set(ctx, c);
    return c;
  }
  function wireChain(ctx, c) {
    try { c.input.disconnect(); } catch (e) { /* ignore */ }
    [c.comp, c.filter, c.sat, c.flDry, c.flWet, c.flDelay, c.flOut, c.wSplit, c.pan].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignore */ } });
    let node = c.input;
    const link = (next) => { node.connect(next); node = next; };
    if (extraFx.compressor.on) { c.comp.threshold.value = extraFx.compressor.threshold; c.comp.ratio.value = extraFx.compressor.ratio; c.comp.knee.value = 6; link(c.comp); }
    if (extraFx.filter.on) { c.filter.type = extraFx.filter.type; c.filter.frequency.value = extraFx.filter.cutoff; c.filter.Q.value = extraFx.filter.resonance; link(c.filter); }
    if (extraFx.saturator.on) { c.sat.curve = satCurve(extraFx.saturator.drive); link(c.sat); }
    if (extraFx.flanger.on) {
      node.connect(c.flDry); c.flDry.connect(c.flOut);
      node.connect(c.flDelay); c.flDelay.connect(c.flWet); c.flWet.connect(c.flOut);
      c.flDelay.connect(c.flFb); c.flFb.connect(c.flDelay); c.flFb.gain.value = 0.3;
      c.flWet.gain.value = extraFx.flanger.mix; c.flDry.gain.value = 1 - extraFx.flanger.mix * 0.5;
      c.flLfo.frequency.value = extraFx.flanger.rate; c.flDepth.gain.value = extraFx.flanger.depth;
      node = c.flOut;
    }
    if (extraFx.widener.on) {
      const w = extraFx.widener.width;
      node.connect(c.wSplit);
      c.wSplit.connect(c.wMidL, 0); c.wSplit.connect(c.wMidR, 1); c.wMidL.connect(c.wMid); c.wMidR.connect(c.wMid);
      c.wSplit.connect(c.wSideL, 0); c.wSplit.connect(c.wSideR, 1); c.wSideL.connect(c.wSide); c.wSideR.connect(c.wSide);
      c.wSide.gain.value = w;
      const mL = ctx.createGain(), sL = ctx.createGain(), mR = ctx.createGain(), sR = ctx.createGain();
      sL.gain.value = 1; sR.gain.value = -1;
      c.wMerge.disconnect && c.wMerge.disconnect();
      c.wMid.connect(mL); c.wMid.connect(mR); c.wSide.connect(sL); c.wSide.connect(sR);
      mL.connect(c.wMerge, 0, 0); sL.connect(c.wMerge, 0, 0); mR.connect(c.wMerge, 0, 1); sR.connect(c.wMerge, 0, 1);
      node = c.wMerge;
    }
    if (extraFx.autopan.on) { c.panLfo.frequency.value = extraFx.autopan.rate; c.panDepth.gain.value = extraFx.autopan.depth; link(c.pan); }
    if (extraFx.gate.on && c.gate) { try { c.gate.port.postMessage(extraFx.gate.threshold); } catch (e) { /* ignore */ } link(c.gate); }
    node.connect(c.output);
  }
  async function attachLive() {
    const E = A.Engine;
    if (!E.ctx || !E.graph || E.graph.__jxChained) return;
    const ctx = E.ctx, g = E.graph;
    const c = buildChain(ctx);
    if (extraFx.gate.on) { const ok = await ensureGate(ctx); if (ok && !c.gate) { try { c.gate = new AudioWorkletNode(ctx, "jx-gate"); } catch (e) { c.gate = null; } } }
    try {
      if (g.analyser) { g.analyser.disconnect(); g.analyser.connect(c.input); }
      else { g.safety.disconnect(); g.safety.connect(c.input); }
      c.output.connect(ctx.destination);
      wireChain(ctx, c);
      g.__jxChained = true; g.__jxChain = c;
    } catch (e) { /* ignore */ }
  }
  function refreshLive() {
    const g = A.Engine.graph;
    if (g && g.__jxChain) {
      const c = g.__jxChain;
      if (extraFx.gate.on && !c.gate) { attachGateLater(A.Engine.ctx, c, g); return; }
      wireChain(A.Engine.ctx, c);
    }
  }
  async function attachGateLater(ctx, c, g) {
    const ok = await ensureGate(ctx);
    if (ok && !c.gate) { try { c.gate = new AudioWorkletNode(ctx, "jx-gate"); } catch (e) { c.gate = null; } }
    wireChain(ctx, c);
  }
  setInterval(attachLive, 700);

  // Offline export: process rendered WAV through the extra chain.
  const baseRenderWav = A.renderWav;
  async function renderWavWithFx(opts) {
    const res = await baseRenderWav(opts || {});
    const any = Object.keys(extraFx).some((k) => extraFx[k].on);
    if (!any || !res || !res.blob) return res;
    try {
      const ab = await res.blob.arrayBuffer();
      const tmp = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
      const buf = await tmp.decodeAudioData(ab.slice(0));
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, buf.length, buf.sampleRate);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const c = buildChain(ctx);
      if (extraFx.gate.on) { const ok = await ensureGate(ctx); if (ok) { try { c.gate = new AudioWorkletNode(ctx, "jx-gate"); } catch (e) { c.gate = null; } } }
      src.connect(c.input); wireChain(ctx, c); c.output.connect(ctx.destination); src.start();
      const out = await ctx.startRendering();
      return Object.assign({}, res, { blob: encodeWav(out) });
    } catch (e) { return res; }
  }
  function encodeWav(buf) {
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    const bytes = 44 + len * ch * 2; const ab = new ArrayBuffer(bytes); const v = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, "RIFF"); v.setUint32(4, bytes - 8, true); ws(8, "WAVE"); ws(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    ws(36, "data"); v.setUint32(40, len * ch * 2, true);
    let o = 44;
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const s = clamp(data[c][i], -1, 1); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return new Blob([ab], { type: "audio/wav" });
  }
  window.SynthLab.renderWav = renderWavWithFx;

  /* ================= piano roll helpers ================= */
  function currentRoll() { const t = A.rollTrack(); if (!t || t.kind !== "synth") return null; return { t, P: t.patterns[A.ui.rollPattern] }; }
  function quantise(grid) {
    const r = currentRoll(); if (!r) { toast("Open a synth track in the piano roll"); return; }
    r.P.notes.forEach((n) => { n.s = Math.round(n.s / grid) * grid; });
    A.saveSoon(); A.drawRoll(); toast("Quantised to " + grid + " step" + (grid === 1 ? "" : "s"));
  }
  function humanise(amount) {
    const r = currentRoll(); if (!r) { toast("Open a synth track in the piano roll"); return; }
    r.P.notes.forEach((n) => { n.s = Math.max(0, n.s + (Math.random() * 2 - 1) * amount); n.v = clamp(n.v + (Math.random() * 2 - 1) * 0.15, 0.1, 1); });
    A.saveSoon(); A.drawRoll(); toast("Humanised timing and velocity");
  }
  const PROGRESSIONS = {
    pop: { name: "Pop · I–V–vi–IV", deg: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]] },
    sad: { name: "Minor · i–VI–III–VII", deg: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]] },
    jazz: { name: "Jazz · ii–V–I", deg: [[2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11]] },
    canon: { name: "Classic · I–V–vi–iii–IV", deg: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [4, 7, 11], [5, 9, 12]] },
    blues: { name: "Blues · I–IV–V", deg: [[0, 4, 7, 10], [5, 9, 12, 15], [7, 11, 14, 17]] },
    epic: { name: "Epic · vi–IV–I–V", deg: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]] }
  };
  function insertProgression(key) {
    const r = currentRoll(); if (!r) { toast("Open a synth track in the piano roll"); return; }
    const pr = PROGRESSIONS[key]; const root = 48 + (project().root || 0);
    const len = r.P.len === 32 ? 32 : 16;
    const each = len / pr.deg.length;
    const notes = [];
    pr.deg.forEach((ch, i) => ch.forEach((iv) => notes.push({ id: uid(), p: clamp(root + iv, 0, 127), s: i * each, l: each, v: 0.7 })));
    r.P.notes = notes;
    A.saveSoon(); A.drawRoll(); toast("Progression added: " + pr.name);
  }
  const ARP_MODES = [["up", "Up"], ["down", "Down"], ["updown", "Up & down"], ["random", "Random"]];
  function arpeggiate(mode, rate) {
    const r = currentRoll(); if (!r) { toast("Open a synth track in the piano roll"); return; }
    const notes = r.P.notes;
    if (!notes.length) { toast("Add some notes or a chord first"); return; }
    // group notes by start
    const groups = {};
    notes.forEach((n) => { const k = Math.round(n.s * 4) / 4; (groups[k] = groups[k] || []).push(n); });
    const out = [];
    Object.keys(groups).map(Number).sort((a, b) => a - b).forEach((start) => {
      const g = groups[start];
      const span = Math.max(...g.map((n) => n.l));
      let pitches = g.map((n) => n.p).sort((a, b) => a - b);
      if (pitches.length === 1) pitches = [pitches[0], pitches[0] + 7, pitches[0] + 12];
      let seq = pitches.slice();
      if (mode === "down") seq.reverse();
      if (mode === "updown") seq = seq.concat(seq.slice(1, -1).reverse());
      const steps = Math.max(1, Math.round(span / rate));
      for (let i = 0; i < steps; i++) {
        const p = mode === "random" ? seq[Math.floor(Math.random() * seq.length)] : seq[i % seq.length];
        out.push({ id: uid(), p, s: start + i * rate, l: rate * 0.9, v: g[0].v });
      }
    });
    r.P.notes = out;
    A.saveSoon(); A.drawRoll(); toast("Arpeggio created (" + out.length + " notes)");
  }

  /* ================= automation lanes ================= */
  let automation = lsGet(LS.auto, { enabled: false, target: "master", points: [1, 1, 1, 1, 1, 1, 1, 1] });
  function applyAutomation() {
    if (!automation.enabled) return;
    const pos = window.SynthLab.position();
    if (pos == null) return;
    const spb = project().beatsPerBar * 4;
    const bar = Math.floor(pos / spb);
    const pts = automation.points;
    const v = pts[clamp(bar, 0, pts.length - 1)];
    const g = A.Engine.graph;
    if (!g) return;
    try {
      if (automation.target === "master") g.masterGain.gain.setTargetAtTime(v * project().master, A.Engine.ctx.currentTime, 0.05);
      else if (automation.target === "filter" && g.__jxChain) { g.__jxChain.filter.frequency.setTargetAtTime(200 + v * 8000, A.Engine.ctx.currentTime, 0.05); }
      else if (automation.target === "pan") project().tracks.forEach((t) => { const n = A.Engine.trackNodes[t.id]; if (n) n.pan.pan.setTargetAtTime((v - 0.5) * 2, A.Engine.ctx.currentTime, 0.05); });
    } catch (e) { /* ignore */ }
  }
  setInterval(applyAutomation, 120);

  /* ================= samples (local only) ================= */
  const samples = [];
  async function importSample(file) {
    if (!A.ensureAudio()) return;
    const ctx = A.Engine.ctx;
    try {
      const buf = await ctx.decodeAudioData(await file.arrayBuffer());
      samples.push({ name: file.name.replace(/\.[^.]+$/, "").slice(0, 30), buf });
      toast("Sample loaded: " + samples[samples.length - 1].name);
      renderTab();
    } catch (e) { toast("Could not decode that audio file"); }
  }
  function playSample(i) {
    const s = samples[i]; if (!s || !A.ensureAudio()) return;
    const ctx = A.Engine.ctx;
    const src = ctx.createBufferSource(); src.buffer = s.buf;
    const g = A.Engine.graph;
    src.connect(g && g.__jxChain ? g.__jxChain.input : (g ? g.input : ctx.destination));
    if (g && g.__jxChain) { /* chain input is after master; route to master bus instead */ }
    src.start();
  }

  /* ================= MIDI export ================= */
  function vlq(n) { const out = [n & 0x7f]; n >>= 7; while (n > 0) { out.unshift((n & 0x7f) | 0x80); n >>= 7; } return out; }
  function exportMIDI() {
    const p = project();
    const ppq = 480; const ticksPerStep = ppq / 4;
    const tracks = [];
    const tempo = Math.round(60000000 / p.bpm);
    tracks.push([0, 0xff, 0x51, 3, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255, 0, 0xff, 0x2f, 0]);
    const bars = p.mode === "song" ? p.songBars : p.loopBars;
    const spb = p.beatsPerBar * 4;
    p.tracks.forEach((t, ti) => {
      const ev = [];
      for (let bar = 0; bar < bars; bar++) {
        const pat = t.arrangement[bar];
        if (!pat || pat === "-" || !t.patterns[pat]) continue;
        const P = t.patterns[pat];
        const base = bar * spb;
        if (t.kind === "drums") {
          const map = [36, 38, 42, 46, 39, 45, 37, 49];
          P.steps.forEach((row, r) => { for (let s = 0; s < spb; s++) { const v = row[s]; if (v > 0) { const tick = Math.round((base + s) * ticksPerStep); ev.push([tick, 0x99, map[r] || 36, Math.round(v * 127)]); ev.push([tick + ticksPerStep / 2, 0x89, map[r] || 36, 0]); } } });
        } else {
          P.notes.forEach((n) => {
            if (n.s >= P.len) return;
            const on = Math.round((base + n.s) * ticksPerStep), off = Math.round((base + n.s + n.l) * ticksPerStep);
            const ch = ti % 15; const chan = ch >= 9 ? ch + 1 : ch;
            ev.push([on, 0x90 | chan, clamp(n.p, 0, 127), Math.round(n.v * 127)]);
            ev.push([off, 0x80 | chan, clamp(n.p, 0, 127), 0]);
          });
        }
      }
      ev.sort((a, b) => a[0] - b[0] || (a[1] & 0xf0) - (b[1] & 0xf0));
      const bytes = [];
      const nm = Array.from(new TextEncoder().encode(t.name.slice(0, 30)));
      bytes.push(0, 0xff, 0x03, nm.length, ...nm);
      let last = 0;
      ev.forEach((e) => { bytes.push(...vlq(e[0] - last), e[1], e[2], e[3]); last = e[0]; });
      bytes.push(0, 0xff, 0x2f, 0);
      tracks.push(bytes);
    });
    const out = [];
    const str = (s) => Array.from(s).map((c) => c.charCodeAt(0));
    const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const u16 = (n) => [(n >> 8) & 255, n & 255];
    out.push(...str("MThd"), ...u32(6), ...u16(1), ...u16(tracks.length), ...u16(ppq));
    tracks.forEach((tr) => { out.push(...str("MTrk"), ...u32(tr.length), ...tr); });
    const name = (p.name || "song").replace(/[^a-z0-9\-_ ]/gi, "").trim().replace(/\s+/g, "-") || "song";
    A.download(new Blob([new Uint8Array(out)], { type: "audio/midi" }), name + ".mid");
    toast("MIDI file exported");
  }

  /* ================= share codes ================= */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder("utf-8", { fatal: true }).decode(u); }
  function makeShareCode() { return "SL1." + b64urlEncode(JSON.stringify(project())); }
  function parseShareCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 6000000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/); if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.trim(); if (!s.startsWith("{") && !s.startsWith("[")) s = s.replace(/\s+/g, ""); // keep spaces inside raw JSON projects
    try {
      const o = s.startsWith("SL1.") ? JSON.parse(b64urlDecode(s.slice(4))) : JSON.parse(s);
      if (!o || typeof o !== "object" || !Array.isArray(o.tracks)) return null;
      return A.sanitizeProject(o);
    } catch (e) { return null; }
  }
  let pendingImport = null, pendingImportText = "";

  /* ================= Friend Pack ================= */
  const FRIEND_ITEMS = ["Friend Aurora Pad preset", "Friend Comet Lead preset", "Friend Ember Bass preset"];
  function friendUnlocked() { try { return localStorage.getItem(LS.friend) === "1" || localStorage.getItem("jonidge.invite.friendPack." + SLUG) === "1"; } catch (e) { return false; } }
  function syncFriendPresets() { A.PRESETS.forEach((p) => { if (p.friend) p.free = friendUnlocked(); }); try { A.renderSynth(); } catch (e) { /* ignore */ } }
  syncFriendPresets();

  /* ================= UI ================= */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(label, fn, cls) { const b = el("button", "jx-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  const overlay = el("div", "jx-overlay"); overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">Studio tools</h2><button type="button" class="jx-close" aria-label="Close studio tools">✕</button></div><div class="jx-tabs" role="tablist"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  const fab = el("button", "jx-fab", "✦ Studio"); fab.type = "button"; fab.id = "jxFab"; fab.title = "Studio tools: sounds, effects, piano roll helpers, share, lessons";
  // Dock ✦ Studio in the top toolbar (before Settings) instead of a floating bottom-right pill.
  fab.classList.add("jx-fab-docked");
  fab.setAttribute("aria-label", "Studio tools");
  fab.innerHTML = '<span class="jx-fab-ico" aria-hidden="true">✦</span><span class="jx-fab-txt" aria-hidden="true"> Studio</span>';
  const fabHost = document.querySelector("header .top-actions");
  const fabBefore = document.getElementById("settingsBtn");
  if (fabHost) fabHost.insertBefore(fab, fabBefore && fabBefore.parentNode === fabHost ? fabBefore : null); else document.body.appendChild(fab);
  const TABS = [["sounds", "Sounds"], ["fx", "Effects"], ["roll", "Piano roll"], ["auto", "Automation"], ["files", "Files"], ["share", "Share"], ["lessons", "Lessons"]];
  let tab = "sounds";
  const tabsEl = overlay.querySelector(".jx-tabs");
  TABS.forEach(([id, label]) => { const b = el("button", null, label); b.type = "button"; b.dataset.tab = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { tab = id; renderTab(); }); tabsEl.appendChild(b); });
  function openPanel(t) { if (t) tab = t; overlay.hidden = false; renderTab(); }
  function closePanel() { overlay.hidden = true; }
  fab.addEventListener("click", () => openPanel());
  overlay.querySelector(".jx-close").addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closePanel(); });
  const settingsModal = $("settingsModal");
  if (settingsModal) { const m = settingsModal.querySelector(".modal"); const b = button("✦ Studio tools, share codes & lessons", () => A.closeModal("settingsModal"), "primary"); b.id = "jxSettingsOpen"; b.addEventListener("click", () => openPanel()); m.insertBefore(b, m.querySelector(".info-links")); }
  function sec(title) { const s = el("section", "jx-sec"); s.appendChild(el("h3", null, title)); return s; }
  function row(...kids) { const r = el("div", "jx-row"); kids.forEach((k) => r.appendChild(k)); return r; }
  function select(options, value, fn, label) { const s = el("select"); if (label) s.setAttribute("aria-label", label); options.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.appendChild(o); }); s.value = value; s.addEventListener("change", () => fn(s.value)); return s; }
  function renderTab() {
    $$(".jx-tabs button", overlay).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const body = $("#jxBody"); body.innerHTML = "";
    ({ sounds: tabSounds, fx: tabFx, roll: tabRoll, auto: tabAuto, files: tabFiles, share: tabShare, lessons: tabLessons })[tab](body);
  }
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  function tabSounds(body) {
    const visible = A.PRESETS.filter((p) => !p.friend || friendUnlocked());
    const s = sec("Synth presets (" + A.PRESETS.length + ")");
    s.appendChild(el("p", "jx-muted", "All presets are in the Synth view preset list. Tap one here to apply it to the selected synth track."));
    const g = el("div", "jx-grid");
    visible.forEach((p) => {
      const b = el("button"); b.type = "button"; b.dataset.jxPreset = p.id;
      b.append(el("span", null, "♪"), el("span", null, p.name + (!p.free && !A.isPro() ? " · Pro" : "")));
      b.addEventListener("click", () => {
        if (!p.free && !A.isPro()) { closePanel(); A.openPaywall(p.name + " preset"); return; }
        const t = project().tracks.find((x) => x.id === A.ui.synthTrack && x.kind === "synth") || project().tracks.find((x) => x.kind === "synth");
        if (!t) { toast("Add a synth track first"); return; }
        t.preset = p.id; t.synth = clone(p.p); A.saveSoon(); A.renderSynth(); toast("Preset: " + p.name);
      });
      g.appendChild(b);
    });
    s.appendChild(g);
    body.appendChild(s);
    const k = sec("Drum kits (" + KITS.length + ")");
    const cur = lsGet(LS.kit, 0);
    k.appendChild(row(...KITS.map((kit, i) => button((i === cur ? "● " : "") + kit[0], () => { applyKit(i); renderTab(); }))));
    body.appendChild(k);
    const d = sec("Demo songs (" + A.DEMOS.length + ")");
    d.appendChild(el("p", "jx-muted", "Open the Demos menu to browse all " + A.DEMOS.length + " demo songs."));
    d.appendChild(row(...DEMO_SPECS.map((spec) => button(spec[1] + (!spec[8] && !A.isPro() ? " · Pro" : ""), () => {
      if (!spec[8] && !A.isPro()) { closePanel(); A.openPaywall(spec[1] + " demo"); return; }
      A.setProject(buildExtraDemo(spec)); closePanel(); toast("Loaded “" + spec[1] + "” — press ▶");
    }))));
    body.appendChild(d);
  }

  const FX_UI = [
    ["compressor", "Compressor", [["Threshold", "threshold", -40, 0, 1], ["Ratio", "ratio", 1, 20, 0.5]]],
    ["flanger", "Flanger", [["Mix", "mix", 0, 1, 0.01], ["Rate", "rate", 0.05, 5, 0.05], ["Depth", "depth", 0.0005, 0.006, 0.0001]]],
    ["widener", "Stereo widener", [["Width", "width", 0, 2, 0.05]]],
    ["saturator", "Saturator", [["Drive", "drive", 0, 1, 0.01]]],
    ["autopan", "Auto-pan", [["Rate", "rate", 0.05, 8, 0.05], ["Depth", "depth", 0, 1, 0.01]]],
    ["gate", "Gate", [["Threshold", "threshold", 0, 0.5, 0.005]]],
    ["filter", "Master filter", [["Cutoff", "cutoff", 80, 16000, 10], ["Resonance", "resonance", 0.1, 12, 0.1]]]
  ];
  function tabFx(body) {
    const s = sec("Extra master effects (7 built-in + 7 studio effects = 14)");
    s.appendChild(el("p", "jx-muted", "These effects sit on the master output during playback and WAV export. The built-in rack stays in the FX view."));
    FX_UI.forEach(([id, name, params]) => {
      const box = el("div", "jx-sec");
      const lab = el("label"); const cb = el("input"); cb.type = "checkbox"; cb.checked = !!extraFx[id].on; cb.setAttribute("aria-label", name + " on");
      cb.addEventListener("change", () => { extraFx[id].on = cb.checked; saveFx(); refreshLive(); });
      lab.append(cb, document.createTextNode(" " + name));
      box.appendChild(lab);
      if (id === "filter") box.appendChild(row(el("label", null, "Type"), select([["lowpass", "Low-pass"], ["highpass", "High-pass"], ["bandpass", "Band-pass"]], extraFx.filter.type, (v) => { extraFx.filter.type = v; saveFx(); refreshLive(); }, "Filter type")));
      params.forEach(([label, key, min, max, step]) => {
        const r = el("input"); r.type = "range"; r.min = String(min); r.max = String(max); r.step = String(step); r.value = String(extraFx[id][key]); r.setAttribute("aria-label", name + " " + label);
        const out = el("span", "jx-muted", String(extraFx[id][key]));
        r.addEventListener("input", () => { extraFx[id][key] = +r.value; out.textContent = r.value; saveFx(); refreshLive(); });
        box.appendChild(row(el("label", null, label), r, out));
      });
      s.appendChild(box);
    });
    body.appendChild(s);
  }

  let qGrid = 1, arpMode = "up", arpRate = 1, prog = "pop";
  function tabRoll(body) {
    const r = currentRoll();
    const s = sec("Quantise & humanise");
    s.appendChild(el("p", "jx-muted", r ? "Editing " + r.t.name + " · pattern " + A.ui.rollPattern + " (" + r.P.notes.length + " notes)" : "Select a synth track in the piano roll first."));
    s.appendChild(row(el("label", null, "Grid"), select([["0.25", "1/4 step"], ["0.5", "1/2 step"], ["1", "1 step"], ["2", "2 steps"], ["4", "Beat"]], String(qGrid), (v) => { qGrid = +v; }, "Quantise grid"), button("Quantise", () => { quantise(qGrid); renderTab(); }, "primary"), button("Humanise", () => { humanise(0.12); renderTab(); })));
    body.appendChild(s);
    const c = sec("Chord progression helper");
    c.appendChild(row(el("label", null, "Progression"), select(Object.keys(PROGRESSIONS).map((k) => [k, PROGRESSIONS[k].name]), prog, (v) => { prog = v; }, "Progression"), button("Insert chords", () => { insertProgression(prog); renderTab(); }, "primary")));
    c.appendChild(el("p", "jx-muted", "Chords use the project root note and replace the notes in the current pattern."));
    body.appendChild(c);
    const a = sec("Arpeggiator");
    a.appendChild(row(el("label", null, "Mode"), select(ARP_MODES, arpMode, (v) => { arpMode = v; }, "Arp mode"), el("label", null, "Rate"), select([["0.5", "1/2 step"], ["1", "1 step"], ["2", "2 steps"]], String(arpRate), (v) => { arpRate = +v; }, "Arp rate"), button("Arpeggiate pattern", () => { arpeggiate(arpMode, arpRate); renderTab(); }, "primary")));
    body.appendChild(a);
    const sc = sec("Scales (" + Object.keys(A.SCALES).length + ")");
    sc.appendChild(el("p", "jx-muted", Object.keys(A.SCALES).map((k) => A.SCALES[k].name).join(" · ")));
    body.appendChild(sc);
  }

  function tabAuto(body) {
    const s = sec("Automation lanes");
    const lab = el("label"); const cb = el("input"); cb.type = "checkbox"; cb.checked = !!automation.enabled;
    cb.addEventListener("change", () => { automation.enabled = cb.checked; lsSet(LS.auto, automation); });
    lab.append(cb, document.createTextNode(" Enable automation during playback"));
    s.appendChild(lab);
    s.appendChild(row(el("label", null, "Target"), select([["master", "Master volume"], ["filter", "Master filter (turn on Master filter in Effects)"], ["pan", "Track pan"]], automation.target, (v) => { automation.target = v; lsSet(LS.auto, automation); }, "Automation target")));
    const grid = el("div", "jx-row");
    automation.points.forEach((v, i) => {
      const wrap = el("label", null, "Bar " + (i + 1)); wrap.style.flexDirection = "column";
      const r = el("input"); r.type = "range"; r.min = "0"; r.max = "1"; r.step = "0.05"; r.value = String(v); r.style.width = "80px"; r.setAttribute("aria-label", "Automation bar " + (i + 1));
      r.addEventListener("input", () => { automation.points[i] = +r.value; lsSet(LS.auto, automation); });
      wrap.appendChild(r); grid.appendChild(wrap);
    });
    s.appendChild(grid);
    body.appendChild(s);
  }

  function tabFiles(body) {
    const s = sec("Sample import (stays on this device)");
    const file = el("input"); file.type = "file"; file.accept = "audio/*"; file.hidden = true;
    file.addEventListener("change", () => { const f = file.files[0]; file.value = ""; if (f) importSample(f); });
    s.appendChild(row(button("Import audio file", () => file.click(), "primary"), file));
    const ul = el("ul", "jx-list");
    samples.forEach((sm, i) => { const li = el("li"); li.append(document.createTextNode(sm.name + " · " + sm.buf.duration.toFixed(2) + " s "), button("Play", () => playSample(i))); ul.appendChild(li); });
    if (!samples.length) ul.appendChild(el("li", "jx-muted", "No samples loaded."));
    s.appendChild(ul);
    body.appendChild(s);
    const m = sec("MIDI export");
    m.appendChild(row(button("Export MIDI file", exportMIDI, "primary")));
    m.appendChild(el("p", "jx-muted", "Exports notes and drum hits of the current song or loop as a standard MIDI file."));
    body.appendChild(m);
  }

  function tabShare(body) {
    const s = sec("Share this project by code");
    const out = el("textarea", "jx-code"); out.rows = 3; out.readOnly = true; out.id = "jxShareOut"; out.placeholder = "Your share code appears here"; out.setAttribute("aria-label", "Share code");
    s.appendChild(row(button("Create share code", () => { out.value = makeShareCode(); toast("Share code created"); }, "primary"), button("Copy code", () => { if (!out.value) out.value = makeShareCode(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => toast("Share code copied"), () => { out.select(); toast("Select and copy the code"); }); else { out.select(); toast("Select and copy the code"); } })));
    s.appendChild(out);
    body.appendChild(s);
    const i = sec("Import a friend's project");
    const inp = el("textarea", "jx-code"); inp.rows = 2; inp.id = "jxShareIn"; inp.placeholder = "Paste a friend's code or link"; inp.setAttribute("aria-label", "Friend's code");
    const prev = el("p", "jx-muted"); prev.id = "jxSharePreview"; prev.setAttribute("aria-live", "polite");
    const preview = () => { pendingImport = parseShareCode(inp.value); prev.textContent = pendingImport ? "Preview: “" + pendingImport.name + "” · " + pendingImport.tracks.length + " track(s) · " + pendingImport.bpm + " BPM. Import opens it as a copy." : (inp.value.trim() ? "This code could not be read." : ""); };
    i.appendChild(inp);
    i.appendChild(row(button("Preview code", preview), button("Import as copy", () => { preview(); if (!pendingImport) return; const d = clone(pendingImport); d.name = ((d.name || "Song") + " (shared)").slice(0, 40); A.setProject(d); toast("Imported “" + d.name + "”"); closePanel(); }, "primary")));
    i.appendChild(prev);
    if (pendingImportText) { inp.value = pendingImportText; pendingImportText = ""; preview(); }
    body.appendChild(i);
    const f = sec("Friend Pack");
    f.appendChild(el("p", "jx-muted", friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus presets: " + FRIEND_ITEMS.join(", ") + "."));
    body.appendChild(f);
  }

  const LESSONS = [
    ["Build a beat", "Open the Drums view and tap steps to place kicks, snares and hats. Try a different drum kit in Studio tools → Sounds."],
    ["Write notes", "In the piano roll, draw notes, then use Quantise to tighten timing or Humanise for a looser feel."],
    ["Chords & arpeggios", "Insert a chord progression, then turn it into an arpeggio with the arpeggiator."],
    ["Shape the sound", "Pick from 64 presets in the Synth view and add master effects such as compressor, flanger or saturator."],
    ["Arrange & export", "Arrange patterns across bars, automate volume, then export WAV or MIDI and share your song by code."]
  ];
  let lessonIdx = 0;
  function tabLessons(body) {
    const done = lsGet(LS.lessons, []);
    const s = sec("Interactive tutorial · lesson " + (lessonIdx + 1) + " of " + LESSONS.length);
    s.appendChild(el("h3", null, LESSONS[lessonIdx][0]));
    s.appendChild(el("p", "jx-lesson-step", LESSONS[lessonIdx][1]));
    s.appendChild(row(button("◀ Previous", () => { lessonIdx = Math.max(0, lessonIdx - 1); renderTab(); }), button(done.includes(lessonIdx) ? "✓ Done" : "Mark done", () => { if (!done.includes(lessonIdx)) done.push(lessonIdx); lsSet(LS.lessons, done); renderTab(); }), button("Next ▶", () => { lessonIdx = Math.min(LESSONS.length - 1, lessonIdx + 1); renderTab(); }, "primary")));
    const ul = el("ul", "jx-list");
    LESSONS.forEach((l, i) => { const li = el("li", null, (done.includes(i) ? "✓ " : "○ ") + (i + 1) + ". " + l[0]); li.style.cursor = "pointer"; li.addEventListener("click", () => { lessonIdx = i; renderTab(); }); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

/* LZSS: flag byte + 8 items; literal byte; match = 2 bytes [ (len-3)<<4 | (off-1)>>8 , (off-1)&255 ], len 3..18, off 1..4096 */
function lzCompress(src) {
  const out = []; const n = src.length;
  const head = new Map();
  const key = (i) => src[i] | (src[i+1] << 8) | (src[i+2] << 16);
  let i = 0;
  while (i < n) {
    const flagPos = out.length; out.push(0); let flags = 0;
    for (let bit = 0; bit < 8 && i < n; bit++) {
      let bestLen = 0, bestOff = 0;
      if (i + 2 < n) {
        const k = key(i); const list = head.get(k);
        if (list) {
          for (let c = list.length - 1, tries = 0; c >= 0 && tries < 64; c--, tries++) {
            const j = list[c]; const off = i - j; if (off > 4096) break;
            let l = 0; while (l < 18 && i + l < n && src[j + l] === src[i + l]) l++;
            if (l > bestLen) { bestLen = l; bestOff = off; if (l === 18) break; }
          }
        }
      }
      const adv = bestLen >= 3 ? bestLen : 1;
      if (bestLen >= 3) {
        flags |= 1 << bit;
        const o = bestOff - 1;
        out.push(((bestLen - 3) << 4) | (o >> 8), o & 255);
      } else out.push(src[i]);
      for (let a = 0; a < adv; a++) {
        if (i + a + 2 < n) { const k = key(i + a); let list = head.get(k); if (!list) { list = []; head.set(k, list); } list.push(i + a); if (list.length > 256) list.shift(); }
      }
      i += adv;
    }
    out[flagPos] = flags;
  }
  return Uint8Array.from(out);
}
function lzDecompress(src, maxOut) {
  const out = []; let i = 0;
  while (i < src.length) {
    const flags = src[i++];
    for (let bit = 0; bit < 8 && i < src.length; bit++) {
      if (flags & (1 << bit)) {
        if (i + 1 >= src.length) throw new Error('trunc');
        const b0 = src[i++], b1 = src[i++];
        const len = (b0 >> 4) + 3, off = (((b0 & 15) << 8) | b1) + 1;
        if (off > out.length) throw new Error('bad off');
        for (let k = 0; k < len; k++) out.push(out[out.length - off]);
      } else out.push(src[i++]);
      if (out.length > maxOut) throw new Error('too big');
    }
  }
  return Uint8Array.from(out);
}

  function bytesToB64url(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlToBytes(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  /* Invite links carry the project as compact LZ-compressed data (prefix SLZ1.) instead of a base64 share code, so the link stays short. */
  function packInviteData() { return "SLZ1." + bytesToB64url(lzCompress(new TextEncoder().encode(JSON.stringify(project())))); }
  function unpackInviteData(z) {
    if (typeof z !== "string" || !z.startsWith("SLZ1.") || z.length > 200000) return null;
    try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(lzDecompress(b64urlToBytes(z.slice(5)), 6000000))); } catch (e) { return null; }
  }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "Song: " + (project().name || "Untitled") + " · " + project().bpm + " BPM", data: { z: packInviteData() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") {
          const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
          if (typeof d.z === "string") { const o = unpackInviteData(d.z); if (!o || !Array.isArray(o.tracks)) return false; code = JSON.stringify(o); }
          else if (d.project && typeof d.project === "object") { if (!Array.isArray(d.project.tracks)) return false; code = JSON.stringify(d.project); }
          else code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        }
        if (typeof code === "string" && code.startsWith("SLZ1.")) { const o = unpackInviteData(code); if (!o) return false; code = JSON.stringify(o); }
        if (typeof code !== "string" || !parseShareCode(code)) return false;
        pendingImportText = code; openPanel("share"); return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { try { localStorage.setItem(LS.friend, "1"); } catch (e) { /* ignore */ } syncFriendPresets(); if (!overlay.hidden) renderTab(); toast("Friend Pack unlocked: 3 bonus presets."); }
  };
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) { /* ignore */ }
  window.SynthLabExpand = {
    counts: () => ({ presets: A.PRESETS.length, kits: KITS.length, effects: A.FX_DEFS.length + FX_UI.length, demos: A.DEMOS.length, scales: Object.keys(A.SCALES).length, lessons: LESSONS.length }),
    makeShareCode, parseShareCode, exportMIDI, friendUnlocked, renderWavWithFx
  };
})();
