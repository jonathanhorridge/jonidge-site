/* SynthLab DAW — Jonidge. 100% procedural Web Audio synthesis, no external assets. */
(function () {
  "use strict";

  const SLUG = "synthlab-daw";
  const STORE_KEY = "jonidge.synthlab-daw.project.v1";
  const PRO_KEY = "jonidge.synthlab-daw.proPreview.v1";
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const noteName = (m) => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PATS = ["A", "B", "C", "D"];
  const TRACK_COLORS = ["#ff4fd8", "#3ee6ff", "#9d7bff", "#ffc857", "#5dffb0", "#ff8a5c", "#6ca8ff", "#f26ca7"];

  const FREE_TRACKS = 3, MAX_TRACKS = 8, FREE_BARS = 2, MAX_BARS = 8;
  const PITCH_MIN = 24, PITCH_MAX = 96; // C1..C7

  // ---------------- scales ----------------
  const SCALES = {
    off: { name: "Chromatic", iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
    major: { name: "Major", iv: [0, 2, 4, 5, 7, 9, 11] },
    minor: { name: "Minor", iv: [0, 2, 3, 5, 7, 8, 10] },
    pentMaj: { name: "Pentatonic Major", iv: [0, 2, 4, 7, 9] },
    pentMin: { name: "Pentatonic Minor", iv: [0, 3, 5, 7, 10] },
    dorian: { name: "Dorian", iv: [0, 2, 3, 5, 7, 9, 10] },
    phrygian: { name: "Phrygian", iv: [0, 1, 3, 5, 7, 8, 10] },
    lydian: { name: "Lydian", iv: [0, 2, 4, 6, 7, 9, 11] },
    mixolydian: { name: "Mixolydian", iv: [0, 2, 4, 5, 7, 9, 10] },
    harmonicMinor: { name: "Harmonic Minor", iv: [0, 2, 3, 5, 7, 8, 11] },
    blues: { name: "Blues", iv: [0, 3, 5, 6, 7, 10] },
  };
  function inScale(pitch, scale, root) {
    const s = SCALES[scale] || SCALES.off;
    return s.iv.includes((((pitch - root) % 12) + 12) % 12);
  }
  function snapToScale(pitch, scale, root) {
    if (scale === "off" || inScale(pitch, scale, root)) return pitch;
    for (let d = 1; d < 7; d++) {
      if (inScale(pitch - d, scale, root)) return pitch - d;
      if (inScale(pitch + d, scale, root)) return pitch + d;
    }
    return pitch;
  }

  // ---------------- synth presets ----------------
  function patch(o) {
    return Object.assign({
      osc1: "sawtooth", osc2: "sawtooth", mix1: 0.8, mix2: 0.5, sub: 0, subWave: "sine", detune: 8, octave2: 0, semi2: 0,
      fm: 0, fmRatio: 2,
      filterType: "lowpass", cutoff: 2400, resonance: 2, filterEnv: 0.3, keyTrack: 0.3,
      ampA: 0.005, ampD: 0.25, ampS: 0.7, ampR: 0.2,
      fA: 0.005, fD: 0.3, fS: 0.3, fR: 0.25,
      lfoRate: 4, lfoDepth: 0, lfoTarget: "filter", lfoWave: "sine",
      glide: 0, gain: 0.8,
    }, o || {});
  }
  const PRESETS = [
    { id: "warm-analog", name: "Warm Analog", free: true, p: patch({ osc1: "sawtooth", osc2: "sawtooth", detune: 14, cutoff: 1800, resonance: 3, filterEnv: 0.35, ampA: 0.01, ampD: 0.3, ampS: 0.75, ampR: 0.25 }) },
    { id: "sub-bass", name: "Sub Bass", free: true, p: patch({ osc1: "sine", osc2: "triangle", mix1: 0.9, mix2: 0.35, sub: 0.6, detune: 0, cutoff: 700, resonance: 1.5, filterEnv: 0.25, ampA: 0.004, ampD: 0.2, ampS: 0.85, ampR: 0.08, gain: 0.95 }) },
    { id: "acid-pluck", name: "Acid Pluck", free: true, p: patch({ osc1: "sawtooth", osc2: "square", mix2: 0.2, detune: 0, cutoff: 420, resonance: 14, filterEnv: 0.75, fD: 0.18, fS: 0.05, ampD: 0.22, ampS: 0.25, ampR: 0.08 }) },
    { id: "lush-pad", name: "Lush Pad", free: true, p: patch({ osc1: "sawtooth", osc2: "sawtooth", mix2: 0.7, detune: 22, cutoff: 1400, resonance: 1, filterEnv: 0.2, fA: 0.8, fD: 1.2, ampA: 0.7, ampD: 1, ampS: 0.85, ampR: 1.4, lfoRate: 0.4, lfoDepth: 0.25, lfoTarget: "filter", gain: 0.6 }) },
    { id: "glass-fm", name: "Glass FM", p: patch({ osc1: "sine", osc2: "sine", mix2: 0, fm: 0.45, fmRatio: 3, detune: 0, cutoff: 6000, resonance: 0.7, filterEnv: 0.2, ampA: 0.002, ampD: 0.6, ampS: 0.3, ampR: 0.5 }) },
    { id: "chiptune-lead", name: "Chiptune Lead", p: patch({ osc1: "square", osc2: "square", mix2: 0.3, octave2: 1, detune: 0, cutoff: 8000, resonance: 0.7, filterEnv: 0, ampA: 0.002, ampD: 0.1, ampS: 0.8, ampR: 0.05, lfoRate: 6, lfoDepth: 0.12, lfoTarget: "pitch" }) },
    { id: "electric-keys", name: "Electric Keys", p: patch({ osc1: "sine", osc2: "triangle", mix2: 0.4, fm: 0.18, fmRatio: 1, detune: 4, cutoff: 3500, resonance: 0.8, filterEnv: 0.3, fD: 0.5, ampA: 0.003, ampD: 1.2, ampS: 0.35, ampR: 0.35 }) },
    { id: "bell-chime", name: "Bell Chime", p: patch({ osc1: "sine", osc2: "sine", mix2: 0, fm: 0.7, fmRatio: 3.5, detune: 0, cutoff: 9000, resonance: 0.7, filterEnv: 0.1, ampA: 0.001, ampD: 1.6, ampS: 0.0, ampR: 1.2 }) },
    { id: "reese-bass", name: "Reese Bass", p: patch({ osc1: "sawtooth", osc2: "sawtooth", mix2: 0.8, sub: 0.4, detune: 30, cutoff: 900, resonance: 4, filterEnv: 0.2, ampA: 0.01, ampD: 0.3, ampS: 0.9, ampR: 0.12, gain: 0.85 }) },
    { id: "soft-organ", name: "Soft Organ", p: patch({ osc1: "sine", osc2: "sine", mix2: 0.5, octave2: 1, sub: 0.3, detune: 2, cutoff: 5000, resonance: 0.7, filterEnv: 0, ampA: 0.02, ampD: 0.1, ampS: 1, ampR: 0.08, lfoRate: 6.5, lfoDepth: 0.1, lfoTarget: "amp" }) },
    { id: "supersaw-lead", name: "Supersaw Lead", p: patch({ osc1: "sawtooth", osc2: "sawtooth", mix2: 0.85, detune: 26, cutoff: 4200, resonance: 1.5, filterEnv: 0.2, ampA: 0.02, ampD: 0.3, ampS: 0.8, ampR: 0.3 }) },
    { id: "hollow-pluck", name: "Hollow Pluck", p: patch({ osc1: "triangle", osc2: "square", mix2: 0.25, detune: 6, cutoff: 1200, resonance: 6, filterEnv: 0.55, fD: 0.12, fS: 0.1, ampD: 0.18, ampS: 0.1, ampR: 0.12 }) },
    { id: "dark-drone", name: "Dark Drone", p: patch({ osc1: "sawtooth", osc2: "triangle", mix2: 0.6, sub: 0.5, detune: 10, cutoff: 600, resonance: 3, filterEnv: 0.1, ampA: 1.2, ampD: 1, ampS: 0.9, ampR: 2, lfoRate: 0.15, lfoDepth: 0.3, lfoTarget: "filter", gain: 0.6 }) },
    { id: "pwm-strings", name: "PWM Strings", p: patch({ osc1: "square", osc2: "sawtooth", mix2: 0.5, detune: 12, cutoff: 2200, resonance: 1.2, filterEnv: 0.15, ampA: 0.35, ampD: 0.5, ampS: 0.85, ampR: 0.6, lfoRate: 5, lfoDepth: 0.15, lfoTarget: "pitch", gain: 0.6 }) },
    { id: "fm-bass", name: "FM Bass", p: patch({ osc1: "sine", osc2: "sine", mix2: 0, fm: 0.35, fmRatio: 1, sub: 0.3, detune: 0, cutoff: 1600, resonance: 2, filterEnv: 0.5, fD: 0.15, fS: 0.1, ampD: 0.3, ampS: 0.6, ampR: 0.08 }) },
    { id: "airy-flute", name: "Airy Flute", p: patch({ osc1: "triangle", osc2: "sine", mix2: 0.3, detune: 3, cutoff: 3000, resonance: 0.8, filterEnv: 0.1, ampA: 0.08, ampD: 0.2, ampS: 0.85, ampR: 0.2, lfoRate: 5.2, lfoDepth: 0.08, lfoTarget: "pitch" }) },
  ];
  const presetById = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];

  const DRUMS = [
    { id: "kick", name: "Kick", tune: 0, decay: 0.42 },
    { id: "snare", name: "Snare", tune: 0, decay: 0.2 },
    { id: "chat", name: "Closed Hat", tune: 0, decay: 0.05 },
    { id: "ohat", name: "Open Hat", tune: 0, decay: 0.32 },
    { id: "clap", name: "Clap", tune: 0, decay: 0.18 },
    { id: "tom", name: "Tom", tune: 0, decay: 0.35 },
    { id: "rim", name: "Rim", tune: 0, decay: 0.06 },
    { id: "crash", name: "Crash", tune: 0, decay: 1.4 },
  ];

  function defaultFx() {
    return {
      reverb: { on: true, mix: 0.22, size: 2.2, decay: 2.6 },
      delay: { on: true, mix: 0.18, time: "3/16", feedback: 0.38 },
      chorus: { on: false, mix: 0.35, rate: 0.8, depth: 0.004 },
      phaser: { on: false, mix: 0.4, rate: 0.35, depth: 900 },
      crush: { on: false, mix: 0.5, bits: 8, drive: 0.2 },
      eq: { on: true, low: 0, mid: 0, high: 0 },
      limiter: { on: true, threshold: -6, ratio: 12 },
    };
  }

  // ---------------- project model ----------------
  function emptyPattern(kind) {
    if (kind === "drums") return { len: 16, steps: DRUMS.map(() => new Array(32).fill(0)) };
    return { len: 16, notes: [] };
  }
  function makeTrack(kind, name, presetId, index) {
    const t = {
      id: uid(), kind, name, color: TRACK_COLORS[index % TRACK_COLORS.length],
      mute: false, solo: false, volume: 0.8, pan: 0,
      sendRev: kind === "drums" ? 0.08 : 0.2, sendDly: kind === "drums" ? 0.04 : 0.12,
      patterns: {}, arrangement: [], editPattern: "A",
    };
    PATS.forEach((p) => { t.patterns[p] = emptyPattern(kind); });
    if (kind === "drums") t.voices = DRUMS.map((d) => ({ tune: d.tune, decay: d.decay, level: 0.9 }));
    else { t.preset = presetId || "warm-analog"; t.synth = clone(presetById(t.preset).p); }
    return t;
  }
  function newProject() {
    const p = {
      version: 1, name: "Untitled", bpm: 120, swing: 0, beatsPerBar: 4, metronome: false,
      loop: true, loopStart: 0, loopBars: 2, mode: "pattern", songBars: 4, master: 0.85,
      scale: "minor", root: 9, scaleLock: false, snap: 1,
      tracks: [], fx: defaultFx(),
    };
    p.tracks.push(makeTrack("synth", "Lead Synth", "warm-analog", 0));
    p.tracks.push(makeTrack("synth", "Bass Synth", "sub-bass", 1));
    p.tracks.push(makeTrack("drums", "Drum Kit", null, 4));
    p.tracks.forEach((t) => { t.arrangement = ["A", "A", "B", "B"]; });
    return p;
  }

  // note string parser: "A3:0:2:0.8 A3:2:2" (pitch : start : length : velocity)
  const P_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parsePitch(s) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
    if (!m) return 60;
    let v = P_INDEX[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    return v + (parseInt(m[3], 10) + 1) * 12;
  }
  function notes(str) {
    return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
      const a = tok.split(":");
      return { id: uid(), p: parsePitch(a[0]), s: +a[1], l: a[2] != null ? +a[2] : 1, v: a[3] != null ? +a[3] : 0.8 };
    });
  }
  // drum string: rows separated by |, chars: '.' off, 'x' normal, 'X' accent
  function drumSteps(str, len) {
    const rows = str.split("|").map((r) => r.trim());
    return DRUMS.map((_, i) => {
      const r = rows[i] || "";
      const arr = new Array(32).fill(0);
      for (let s = 0; s < 32; s++) { const c = r[s] || "."; arr[s] = c === "X" ? 1 : c === "x" ? 0.72 : 0; }
      return arr;
    });
  }
  function chord(names, start, len, vel) { return names.map((n) => ({ id: uid(), p: parsePitch(n), s: start, l: len, v: vel })); }

  // ---------------- demo songs ----------------
  function buildDemo(id) {
    const p = newProject();
    p.tracks = [];
    const add = (kind, name, preset, idx) => { const t = makeTrack(kind, name, preset, idx); p.tracks.push(t); return t; };
    const setPat = (t, pat, data, len) => { if (t.kind === "drums") { t.patterns[pat].steps = data; } else { t.patterns[pat].notes = data; } t.patterns[pat].len = len || 16; };
    const arrange = (t, str) => { t.arrangement = str.split(""); };

    if (id === "synthwave") {
      p.name = "Synthwave Drive"; p.bpm = 112; p.beatsPerBar = 4; p.songBars = 8; p.loopBars = 8; p.mode = "song"; p.swing = 0; p.scale = "minor"; p.root = 9;
      const drums = add("drums", "Drum Kit", null, 4);
      const bass = add("synth", "Bass Synth", "reese-bass", 1);
      const lead = add("synth", "Lead Synth", "supersaw-lead", 0);
      const pad = add("synth", "Pad / Chords", "lush-pad", 2);
      const arp = add("synth", "Pluck / Arp", "hollow-pluck", 3);
      setPat(drums, "A", drumSteps("X...x...X...x...|....X.......X...|x.x.x.x.x.x.x.x.|................|................|................|................|X..............."));
      setPat(drums, "B", drumSteps("X...x...X...x..x|....X.......X...|x.x.x.x.x.x.x.xx|..............x.|................|................|................|................"));
      setPat(drums, "C", drumSteps("X.......X.......|................|....x.......x...|................|................|................|................|X..............."));
      const bassA = "A1:0:2 A1:2:2 A1:4:2 A1:6:2 A1:8:2 A1:10:2 A1:12:2 A1:14:2";
      setPat(bass, "A", notes(bassA));
      setPat(bass, "B", notes("F1:0:2 F1:2:2 F1:4:2 F1:6:2 F1:8:2 F1:10:2 F1:12:2 F1:14:2"));
      setPat(bass, "C", notes("C2:0:2 C2:2:2 C2:4:2 C2:6:2 C2:8:2 C2:10:2 C2:12:2 C2:14:2"));
      setPat(bass, "D", notes("G1:0:2 G1:2:2 G1:4:2 G1:6:2 G1:8:2 G1:10:2 G1:12:2 G1:14:1.5"));
      setPat(lead, "A", notes("E5:0:3:0.85 A5:3:1 C6:4:4 B5:8:2 A5:10:2 G5:12:4"));
      setPat(lead, "B", notes("F5:0:3 A5:3:1 C6:4:4 A5:8:2 G5:10:2 F5:12:4"));
      setPat(lead, "C", notes("G5:0:4 E5:4:2 D5:6:2 C5:8:6 B4:14:2"));
      setPat(lead, "D", notes("D5:0:2 E5:2:2 G5:4:4 B5:8:4 A5:12:4"));
      const padChord = (ns) => chord(ns, 0, 16, 0.6);
      setPat(pad, "A", padChord(["A3", "C4", "E4"]));
      setPat(pad, "B", padChord(["F3", "A3", "C4"]));
      setPat(pad, "C", padChord(["C4", "E4", "G4"]));
      setPat(pad, "D", padChord(["G3", "B3", "D4"]));
      const arpSeq = (ns) => ns.map((n, i) => ({ id: uid(), p: parsePitch(n), s: i, l: 1, v: i % 4 === 0 ? 0.85 : 0.65 }));
      setPat(arp, "A", arpSeq(["A4", "C5", "E5", "A5", "E5", "C5", "A4", "C5", "E5", "A5", "E5", "C5", "A4", "E5", "C5", "E5"]));
      setPat(arp, "B", arpSeq(["F4", "A4", "C5", "F5", "C5", "A4", "F4", "A4", "C5", "F5", "C5", "A4", "F4", "C5", "A4", "C5"]));
      setPat(arp, "C", arpSeq(["C5", "E5", "G5", "C6", "G5", "E5", "C5", "E5", "G5", "C6", "G5", "E5", "C5", "G5", "E5", "G5"]));
      setPat(arp, "D", arpSeq(["G4", "B4", "D5", "G5", "D5", "B4", "G4", "B4", "D5", "G5", "D5", "B4", "G4", "D5", "B4", "D5"]));
      arrange(drums, "CAABBAAB"); arrange(bass, "CAABBCCD"); arrange(lead, "--AABBCD"); arrange(pad, "CCAABBCD"); arrange(arp, "CCAABBCD");
      bass.synth = clone(presetById("reese-bass").p); bass.synth.cutoff = 1100;
      lead.volume = 0.62; pad.volume = 0.55; arp.volume = 0.55; bass.volume = 0.85;
      p.fx.delay.time = "3/16"; p.fx.delay.mix = 0.22; p.fx.reverb.mix = 0.25;
    } else if (id === "lofi") {
      p.name = "Lo-Fi Chill"; p.bpm = 78; p.beatsPerBar = 4; p.songBars = 4; p.loopBars = 4; p.mode = "song"; p.swing = 28; p.scale = "dorian"; p.root = 2;
      const drums = add("drums", "Drum Kit", null, 4);
      const keys = add("synth", "Electric Keys", "electric-keys", 2);
      const bass = add("synth", "Bass Synth", "sub-bass", 1);
      setPat(drums, "A", drumSteps("X......x..X.....|....X.......X..x|..x...x...x...x.|x.......x.......|................|................|................|................"));
      setPat(drums, "B", drumSteps("X......x..X...x.|....X.......X...|..x...x...x...x.|x.......x.....x.|................|..............x.|................|................"));
      const kc = (ns, s, l, v) => chord(ns, s, l, v || 0.7);
      setPat(keys, "A", [].concat(kc(["D3", "F4", "A4", "C5", "E5"], 0, 7), kc(["G3", "F4", "B4", "D5"], 8, 7)));
      setPat(keys, "B", [].concat(kc(["E3", "G4", "B4", "D5"], 0, 7), kc(["A3", "G4", "C5", "E5"], 8, 7)));
      setPat(bass, "A", notes("D2:0:6:0.85 D2:6:2:0.6 G1:8:6:0.85 A1:14:2:0.6"));
      setPat(bass, "B", notes("E2:0:6:0.85 E2:6:2:0.6 A1:8:6:0.85 C2:14:2:0.6"));
      arrange(drums, "AABA"); arrange(keys, "ABAB"); arrange(bass, "ABAB");
      p.fx.crush.on = true; p.fx.crush.bits = 10; p.fx.crush.mix = 0.35; p.fx.crush.drive = 0.15;
      p.fx.reverb.mix = 0.28; p.fx.delay.mix = 0.1; p.fx.eq.high = -4;
      keys.sendRev = 0.3;
    } else if (id === "electro") {
      p.name = "Electro Groove"; p.bpm = 124; p.beatsPerBar = 4; p.songBars = 8; p.loopBars = 8; p.mode = "song"; p.swing = 8; p.scale = "minor"; p.root = 4;
      const drums = add("drums", "Drum Kit", null, 4);
      const bass = add("synth", "Bass Synth", "fm-bass", 1);
      const lead = add("synth", "Lead Synth", "acid-pluck", 0);
      const stab = add("synth", "Chord Stabs", "warm-analog", 2);
      setPat(drums, "A", drumSteps("X...X...X...X...|....X.......X...|..x...x...x...x.|..............X.|................|................|................|................"));
      setPat(drums, "B", drumSteps("X...X...X...X..x|....X.......X..x|..x...x...x...x.|..............X.|................|............x...|................|X..............."));
      setPat(drums, "C", drumSteps("X...X...X...X...|................|x.x.x.x.x.x.x.x.|................|................|................|................|................"));
      setPat(bass, "A", notes("E1:0:1:0.9 E2:2:1:0.7 E1:3:1 E1:4:1:0.9 E2:6:1:0.7 E1:7:1 E1:8:1:0.9 E2:10:1:0.7 E1:11:1 E1:12:1:0.9 G1:14:1 E2:15:1:0.7"));
      setPat(bass, "B", notes("C2:0:1:0.9 C3:2:1:0.7 C2:3:1 C2:4:1:0.9 C3:6:1:0.7 C2:7:1 D2:8:1:0.9 D3:10:1:0.7 D2:11:1 D2:12:1:0.9 B1:14:1 D2:15:1:0.7"));
      setPat(lead, "A", notes("E4:0:1 E4:2:1:0.6 G4:3:1 B4:4:2 E5:6:1:0.7 D5:8:1 B4:10:2 G4:12:1:0.6 A4:13:1 B4:14:2"));
      setPat(lead, "B", notes("C5:0:2 B4:2:1 G4:3:1 E4:4:2 G4:6:1 A4:8:2 B4:10:1:0.6 D5:11:1 E5:12:3 D5:15:1"));
      setPat(stab, "A", [].concat(chord(["E4", "G4", "B4"], 2, 1, 0.6), chord(["E4", "G4", "B4"], 6, 1, 0.6), chord(["E4", "G4", "B4"], 10, 1, 0.6), chord(["E4", "G4", "B4"], 14, 1, 0.6)));
      setPat(stab, "B", [].concat(chord(["C4", "E4", "G4"], 2, 1, 0.6), chord(["C4", "E4", "G4"], 6, 1, 0.6), chord(["D4", "F#4", "A4"], 10, 1, 0.6), chord(["D4", "F#4", "A4"], 14, 1, 0.6)));
      arrange(drums, "CAABBAAB"); arrange(bass, "AAAABBAA"); arrange(lead, "--ABABAB"); arrange(stab, "CCAABBAB");
      p.fx.delay.time = "1/8"; p.fx.delay.mix = 0.16; p.fx.reverb.mix = 0.16;
    } else if (id === "ambient") {
      p.name = "Ambient Drift"; p.bpm = 64; p.beatsPerBar = 4; p.songBars = 8; p.loopBars = 8; p.mode = "song"; p.swing = 0; p.scale = "lydian"; p.root = 5;
      const pad = add("synth", "Pad / Chords", "lush-pad", 2);
      const bell = add("synth", "Bell Chime", "bell-chime", 0);
      const drone = add("synth", "Drone Bass", "dark-drone", 1);
      const air = add("synth", "Airy Flute", "airy-flute", 3);
      setPat(pad, "A", chord(["F3", "A3", "C4", "E4"], 0, 32, 0.6), 32);
      setPat(pad, "B", chord(["D3", "A3", "C4", "G4"], 0, 32, 0.6), 32);
      setPat(pad, "C", chord(["Bb2", "F3", "A3", "D4"], 0, 32, 0.6), 32);
      setPat(pad, "D", chord(["C3", "G3", "B3", "E4"], 0, 32, 0.6), 32);
      setPat(bell, "A", notes("A5:0:4:0.6 C6:6:3:0.5 E6:10:4:0.55 G5:20:6:0.5"));
      setPat(bell, "B", notes("D6:2:4:0.55 A5:9:3:0.5 C6:14:4:0.55 E5:24:6:0.45"));
      setPat(drone, "A", notes("F1:0:32:0.7"), 32);
      setPat(drone, "B", notes("D2:0:32:0.7"), 32);
      setPat(drone, "C", notes("Bb1:0:32:0.7"), 32);
      setPat(drone, "D", notes("C2:0:32:0.7"), 32);
      setPat(air, "A", notes("C5:4:10:0.5 D5:16:12:0.5"));
      setPat(air, "B", notes("E5:0:14:0.5 C5:18:10:0.45"));
      arrange(pad, "AABBCCDD"); arrange(bell, "AB-BA-AB"); arrange(drone, "AABBCCDD"); arrange(air, "--A--B-A");
      p.fx.reverb.mix = 0.45; p.fx.reverb.size = 3.6; p.fx.reverb.decay = 4; p.fx.delay.mix = 0.25; p.fx.delay.time = "1/4"; p.fx.delay.feedback = 0.45;
      p.fx.chorus.on = true;
      pad.sendRev = 0.5; bell.sendRev = 0.5; bell.sendDly = 0.35;
    }
    p.tracks.forEach((t) => { while (t.arrangement.length < p.songBars) t.arrangement.push("A"); t.arrangement = t.arrangement.slice(0, MAX_BARS); });
    return p;
  }
  const DEMOS = [
    { id: "synthwave", name: "Synthwave Drive", desc: "112 BPM · driving bass, gated drums and bright leads", free: true },
    { id: "lofi", name: "Lo-Fi Chill", desc: "78 BPM · swung drums, warm keys and soft bass", free: true },
    { id: "electro", name: "Electro Groove", desc: "124 BPM · four-on-the-floor, FM bass and acid line", free: false },
    { id: "ambient", name: "Ambient Drift", desc: "64 BPM · evolving pads, bells and drones", free: false },
  ];

  // ---------------- state ----------------
  let project = null;
  let proPreview = false;
  try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
  const isPro = () => proPreview;
  const ui = {
    view: "arrange", rollTrack: null, drumTrack: null, synthTrack: null, keysTrack: null,
    rollPattern: "A", drumPattern: "A", tool: "draw", scopeMode: "both", octave: 4, chord: "off", record: false,
    selectedNote: null,
  };

  function stepsPerBar() { return project.beatsPerBar * 4; }
  function stepDur() { return 60 / project.bpm / 4; }
  function maxLoopBars() { return isPro() ? MAX_BARS : FREE_BARS; }
  function maxTracks() { return isPro() ? MAX_TRACKS : FREE_TRACKS; }

  /* ---------------- undo / redo history ---------------- */
  const undoStack = [], redoStack = [];
  let histBase = null;          // JSON of the project as of the last recorded history point
  let histApplying = false;
  let histGroupBase = null;     // base snapshot of an open coalescing group (e.g. slider drag)
  let histGroupTimer = 0;
  const HIST_LIMIT = 100;
  const projectJSON = () => JSON.stringify(project);
  function updateHistoryButtons() {
    const u = $("undoBtn"), r = $("redoBtn");
    if (u) u.disabled = !undoStack.length && histGroupBase === null;
    if (r) r.disabled = !redoStack.length;
  }
  function closeHistoryGroup() {
    clearTimeout(histGroupTimer); histGroupTimer = 0;
    if (histGroupBase === null) return;
    const base = histGroupBase; histGroupBase = null;
    updateHistoryButtons();
  }
  // Called after every save: records a history step whenever the project changed.
  function recordHistory() {
    if (histApplying || !project) return;
    const now = projectJSON();
    if (histBase === null) { histBase = now; return; }
    if (now === histBase) return;
    if (histGroupBase === null) { undoStack.push(histBase); if (undoStack.length > HIST_LIMIT) undoStack.shift(); redoStack.length = 0; }
    histBase = now;
    histGroupBase = histGroupBase === null ? undoStack[undoStack.length - 1] : histGroupBase;
    // edits made within 600 ms of each other (slider drags, painting) collapse into one undo step
    clearTimeout(histGroupTimer);
    histGroupTimer = setTimeout(closeHistoryGroup, 600);
    updateHistoryButtons();
  }
  function resetHistory() { closeHistoryGroup(); undoStack.length = 0; redoStack.length = 0; histBase = project ? projectJSON() : null; updateHistoryButtons(); }
  function applyHistoryState(json) {
    histApplying = true;
    try {
      if (Engine.playing) stop();
      project = sanitizeProject(JSON.parse(json));
      enforceFreeLimits();
      ui.selectedNote = null;
      ensureSelections();
      syncTrackNodes();
      if (Engine.graph) applyFxToGraph(Engine.ctx, Engine.graph, project);
      save();
      renderAll();
      histBase = projectJSON();
    } finally { histApplying = false; }
  }
  function undo() {
    closeHistoryGroup();
    if (histBase !== null && project && projectJSON() !== histBase) { recordHistory(); closeHistoryGroup(); }
    const prev = undoStack.pop();
    if (prev === undefined) { updateHistoryButtons(); return; }
    redoStack.push(projectJSON());
    applyHistoryState(prev);
    updateHistoryButtons();
    toast("Undo");
  }
  function redo() {
    closeHistoryGroup();
    const next = redoStack.pop();
    if (next === undefined) { updateHistoryButtons(); return; }
    undoStack.push(projectJSON());
    applyHistoryState(next);
    updateHistoryButtons();
    toast("Redo");
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(project)); } catch (e) {}
    recordHistory();
  }
  let saveTimer = 0;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); recordHistory(); }

  function sanitizeProject(p) {
    const base = newProject();
    if (!p || typeof p !== "object" || !Array.isArray(p.tracks)) return base;
    const out = Object.assign(base, p);
    out.bpm = clamp(+out.bpm || 120, 40, 240);
    out.swing = clamp(+out.swing || 0, 0, 60);
    out.beatsPerBar = +out.beatsPerBar === 3 ? 3 : 4;
    out.songBars = clamp(Math.round(+out.songBars || 4), 1, MAX_BARS);
    out.loopBars = clamp(Math.round(+out.loopBars || 2), 1, MAX_BARS);
    out.loopStart = clamp(Math.round(+out.loopStart || 0), 0, MAX_BARS - 1);
    out.fx = Object.assign(defaultFx(), out.fx || {});
    const dfx = defaultFx();
    Object.keys(dfx).forEach((k) => { out.fx[k] = Object.assign({}, dfx[k], out.fx[k] || {}); });
    out.tracks = out.tracks.slice(0, MAX_TRACKS).map((t, i) => {
      const kind = t.kind === "drums" ? "drums" : "synth";
      const nt = Object.assign(makeTrack(kind, t.name || "Track", t.preset, i), t);
      nt.kind = kind;
      PATS.forEach((pp) => {
        const src = (t.patterns && t.patterns[pp]) || {};
        const ep = emptyPattern(kind);
        ep.len = src.len === 32 ? 32 : 16;
        if (kind === "drums") {
          if (Array.isArray(src.steps)) ep.steps = DRUMS.map((_, r) => { const row = src.steps[r] || []; const a = new Array(32).fill(0); for (let s = 0; s < 32; s++) a[s] = clamp(+row[s] || 0, 0, 1); return a; });
        } else if (Array.isArray(src.notes)) {
          ep.notes = src.notes.filter((n) => n && isFinite(n.p)).map((n) => ({ id: n.id || uid(), p: clamp(Math.round(n.p), 0, 127), s: Math.max(0, +n.s || 0), l: Math.max(0.25, +n.l || 1), v: clamp(+n.v || 0.8, 0.05, 1) }));
        }
        nt.patterns[pp] = ep;
      });
      if (kind === "drums") { nt.voices = DRUMS.map((d, r) => Object.assign({ tune: 0, decay: d.decay, level: 0.9 }, (t.voices && t.voices[r]) || {})); }
      else { nt.synth = patch(t.synth || presetById(nt.preset).p); }
      nt.arrangement = Array.isArray(t.arrangement) ? t.arrangement.slice(0, MAX_BARS).map((c) => (PATS.includes(c) || c === "-") ? c : "A") : [];
      while (nt.arrangement.length < MAX_BARS) nt.arrangement.push("A");
      nt.editPattern = PATS.includes(nt.editPattern) ? nt.editPattern : "A";
      return nt;
    });
    if (!out.tracks.length) return base;
    return out;
  }

  function loadInitial() {
    let p = null;
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) p = JSON.parse(raw); } catch (e) { p = null; }
    project = p ? sanitizeProject(p) : buildDemo("synthwave");
    enforceFreeLimits(false);
  }

  // When not Pro, clamp loop to free limits (content is kept, just not played beyond limits)
  function enforceFreeLimits(notify) {
    if (!isPro()) {
      if (project.loopBars > FREE_BARS) project.loopBars = FREE_BARS;
      if (project.loopStart + project.loopBars > Math.max(project.songBars, FREE_BARS) && project.mode === "song") project.loopStart = 0;
    }
    if (project.loopStart + project.loopBars > loopSpan()) project.loopStart = Math.max(0, loopSpan() - project.loopBars);
  }
  function loopSpan() { return project.mode === "song" ? project.songBars : MAX_BARS; }

  // ================= AUDIO ENGINE =================
  const Engine = {
    ctx: null, masterIn: null, graph: null, noise: {},
    playing: false, mode: "live",
    timer: null, nextTime: 0, absStep: 0, originStep: 0,
    queue: [], trackNodes: {}, voices: {}, liveVoices: [],
    startCtxTime: 0,
  };

  function makeNoise(ctx, seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function makeImpulse(ctx, seconds, decay) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const n = Math.random() * 2 - 1;
        // progressively darker tail
        lp += (n - lp) * (0.9 - 0.6 * t);
        const early = i < ctx.sampleRate * 0.02 ? 1.3 : 1;
        d[i] = lp * env * early;
      }
    }
    return buf;
  }
  function crushCurve(bits, drive) {
    const n = 2048, curve = new Float32Array(n);
    const levels = Math.pow(2, clamp(bits, 1, 16)) / 2;
    const k = 1 + drive * 12;
    for (let i = 0; i < n; i++) {
      let x = (i / (n - 1)) * 2 - 1;
      x = Math.tanh(x * k) / Math.tanh(k);
      curve[i] = Math.round(x * levels) / levels;
    }
    return curve;
  }

  const DELAY_DIVS = { "1/4": 4, "3/16": 3, "1/8": 2, "1/8T": 4 / 3, "1/16": 1 };

  function buildGraph(ctx, proj, live) {
    const g = {};
    g.input = ctx.createGain(); // master bus (post track sums)
    // 3-band EQ
    g.eqLow = ctx.createBiquadFilter(); g.eqLow.type = "lowshelf"; g.eqLow.frequency.value = 180;
    g.eqMid = ctx.createBiquadFilter(); g.eqMid.type = "peaking"; g.eqMid.frequency.value = 1000; g.eqMid.Q.value = 0.9;
    g.eqHigh = ctx.createBiquadFilter(); g.eqHigh.type = "highshelf"; g.eqHigh.frequency.value = 4500;
    // chorus
    g.choDry = ctx.createGain(); g.choWet = ctx.createGain();
    g.choDlyL = ctx.createDelay(0.1); g.choDlyR = ctx.createDelay(0.1);
    g.choLfo = ctx.createOscillator(); g.choLfo.frequency.value = 0.8;
    g.choLfoDepthL = ctx.createGain(); g.choLfoDepthR = ctx.createGain();
    g.choPanL = ctx.createStereoPanner(); g.choPanL.pan.value = -0.7;
    g.choPanR = ctx.createStereoPanner(); g.choPanR.pan.value = 0.7;
    g.choOut = ctx.createGain();
    // phaser
    g.phDry = ctx.createGain(); g.phWet = ctx.createGain(); g.phOut = ctx.createGain();
    g.phasers = [];
    for (let i = 0; i < 4; i++) { const ap = ctx.createBiquadFilter(); ap.type = "allpass"; ap.frequency.value = 800; ap.Q.value = 0.6; g.phasers.push(ap); }
    g.phLfo = ctx.createOscillator(); g.phLfo.frequency.value = 0.35;
    g.phLfoDepth = ctx.createGain(); g.phLfoDepth.gain.value = 900;
    // crusher
    g.crDry = ctx.createGain(); g.crWet = ctx.createGain(); g.crOut = ctx.createGain();
    g.crusher = ctx.createWaveShaper(); g.crusher.oversample = "none";
    // sends
    g.revBus = ctx.createGain(); g.conv = ctx.createConvolver(); g.revRet = ctx.createGain();
    g.dlyBus = ctx.createGain();
    g.dlyL = ctx.createDelay(3); g.dlyR = ctx.createDelay(3);
    g.fbL = ctx.createGain(); g.fbR = ctx.createGain();
    g.dlyDampL = ctx.createBiquadFilter(); g.dlyDampL.type = "lowpass"; g.dlyDampL.frequency.value = 4200;
    g.dlyDampR = ctx.createBiquadFilter(); g.dlyDampR.type = "lowpass"; g.dlyDampR.frequency.value = 4200;
    g.dlyPanL = ctx.createStereoPanner(); g.dlyPanL.pan.value = -0.85;
    g.dlyPanR = ctx.createStereoPanner(); g.dlyPanR.pan.value = 0.85;
    g.dlyRet = ctx.createGain();
    g.sum = ctx.createGain();
    g.comp = ctx.createDynamicsCompressor();
    g.masterGain = ctx.createGain();
    g.safety = ctx.createDynamicsCompressor();
    g.safety.threshold.value = -1; g.safety.knee.value = 0; g.safety.ratio.value = 20; g.safety.attack.value = 0.002; g.safety.release.value = 0.1;

    // wiring
    g.input.connect(g.eqLow); g.eqLow.connect(g.eqMid); g.eqMid.connect(g.eqHigh);
    // chorus stage
    g.eqHigh.connect(g.choDry); g.choDry.connect(g.choOut);
    g.eqHigh.connect(g.choDlyL); g.eqHigh.connect(g.choDlyR);
    g.choLfo.connect(g.choLfoDepthL); g.choLfoDepthL.connect(g.choDlyL.delayTime);
    g.choLfo.connect(g.choLfoDepthR); g.choLfoDepthR.connect(g.choDlyR.delayTime);
    g.choLfoDepthR.gain.value = -1;
    g.choDlyL.connect(g.choPanL); g.choDlyR.connect(g.choPanR);
    g.choPanL.connect(g.choWet); g.choPanR.connect(g.choWet); g.choWet.connect(g.choOut);
    g.choLfo.start();
    // phaser stage
    g.choOut.connect(g.phDry); g.phDry.connect(g.phOut);
    g.choOut.connect(g.phasers[0]);
    for (let i = 1; i < 4; i++) g.phasers[i - 1].connect(g.phasers[i]);
    g.phasers[3].connect(g.phWet); g.phWet.connect(g.phOut);
    g.phLfo.connect(g.phLfoDepth); g.phasers.forEach((ap) => g.phLfoDepth.connect(ap.frequency));
    g.phLfo.start();
    // crusher stage
    g.phOut.connect(g.crDry); g.crDry.connect(g.crOut);
    g.phOut.connect(g.crusher); g.crusher.connect(g.crWet); g.crWet.connect(g.crOut);
    g.crOut.connect(g.sum);
    // reverb send
    g.revBus.connect(g.conv); g.conv.connect(g.revRet); g.revRet.connect(g.sum);
    // ping-pong delay: bus -> L, L -> R, R -> L (cross feedback)
    g.dlyBus.connect(g.dlyL);
    g.dlyL.connect(g.dlyDampL); g.dlyDampL.connect(g.fbL); g.fbL.connect(g.dlyR);
    g.dlyR.connect(g.dlyDampR); g.dlyDampR.connect(g.fbR); g.fbR.connect(g.dlyL);
    g.dlyL.connect(g.dlyPanL); g.dlyPanL.connect(g.dlyRet);
    g.dlyR.connect(g.dlyPanR); g.dlyPanR.connect(g.dlyRet);
    g.dlyRet.connect(g.sum);
    g.sum.connect(g.comp); g.comp.connect(g.masterGain); g.masterGain.connect(g.safety);
    if (live) {
      g.analyser = ctx.createAnalyser(); g.analyser.fftSize = 2048; g.analyser.smoothingTimeConstant = 0.75;
      g.safety.connect(g.analyser); g.analyser.connect(ctx.destination);
    } else {
      g.safety.connect(ctx.destination);
    }
    g.noise = makeNoise(ctx, 2);
    applyFxToGraph(ctx, g, proj);
    g.masterGain.gain.value = proj.master;
    return g;
  }

  function applyFxToGraph(ctx, g, proj) {
    const fx = proj.fx;
    const t = ctx.currentTime;
    const set = (param, v) => { try { param.setTargetAtTime(v, t, 0.02); } catch (e) { param.value = v; } };
    set(g.eqLow.gain, fx.eq.on ? fx.eq.low : 0);
    set(g.eqMid.gain, fx.eq.on ? fx.eq.mid : 0);
    set(g.eqHigh.gain, fx.eq.on ? fx.eq.high : 0);
    // chorus
    g.choDlyL.delayTime.value = 0.018; g.choDlyR.delayTime.value = 0.024;
    set(g.choLfoDepthL.gain, fx.chorus.depth); set(g.choLfoDepthR.gain, -fx.chorus.depth);
    g.choLfo.frequency.value = fx.chorus.rate;
    set(g.choWet.gain, fx.chorus.on ? fx.chorus.mix : 0);
    set(g.choDry.gain, fx.chorus.on ? 1 - fx.chorus.mix * 0.5 : 1);
    // phaser
    g.phLfo.frequency.value = fx.phaser.rate;
    set(g.phLfoDepth.gain, fx.phaser.depth);
    set(g.phWet.gain, fx.phaser.on ? fx.phaser.mix : 0);
    set(g.phDry.gain, 1);
    // crush
    g.crusher.curve = crushCurve(fx.crush.bits, fx.crush.drive);
    set(g.crWet.gain, fx.crush.on ? fx.crush.mix : 0);
    set(g.crDry.gain, fx.crush.on ? 1 - fx.crush.mix : 1);
    // reverb
    const key = fx.reverb.size.toFixed(2) + "|" + fx.reverb.decay.toFixed(2);
    if (g.irKey !== key) { g.conv.buffer = makeImpulse(ctx, fx.reverb.size, fx.reverb.decay); g.irKey = key; }
    set(g.revRet.gain, fx.reverb.on ? fx.reverb.mix * 2.2 : 0);
    // delay
    const dt = clamp((DELAY_DIVS[fx.delay.time] || 2) * (60 / proj.bpm / 4), 0.01, 2.9);
    set(g.dlyL.delayTime, dt); set(g.dlyR.delayTime, dt);
    set(g.fbL.gain, fx.delay.feedback); set(g.fbR.gain, fx.delay.feedback);
    set(g.dlyRet.gain, fx.delay.on ? fx.delay.mix * 2 : 0);
    // limiter / compressor
    if (fx.limiter.on) {
      g.comp.threshold.value = fx.limiter.threshold; g.comp.ratio.value = fx.limiter.ratio; g.comp.knee.value = 4; g.comp.attack.value = 0.003; g.comp.release.value = 0.15;
    } else {
      g.comp.threshold.value = 0; g.comp.ratio.value = 1;
    }
    set(g.masterGain.gain, proj.master);
  }

  function ensureAudio() {
    if (Engine.ctx) { if (Engine.ctx.state === "suspended") Engine.ctx.resume().catch(() => {}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast("Web Audio is not supported in this browser"); return false; }
    Engine.ctx = new AC({ latencyHint: "interactive" });
    Engine.graph = buildGraph(Engine.ctx, project, true);
    Engine.trackNodes = {};
    syncTrackNodes();
    if (Engine.ctx.state === "suspended") Engine.ctx.resume().catch(() => {});
    return true;
  }

  function trackAudible(t) {
    const anySolo = project.tracks.some((x) => x.solo);
    if (t.mute) return false;
    if (anySolo && !t.solo) return false;
    return true;
  }

  function syncTrackNodes() {
    const ctx = Engine.ctx; if (!ctx) return;
    const ids = new Set(project.tracks.map((t) => t.id));
    Object.keys(Engine.trackNodes).forEach((id) => {
      if (!ids.has(id)) { try { Engine.trackNodes[id].gain.disconnect(); } catch (e) {} delete Engine.trackNodes[id]; }
    });
    project.tracks.forEach((t) => {
      let n = Engine.trackNodes[t.id];
      if (!n) {
        n = {};
        n.gain = ctx.createGain();
        n.pan = ctx.createStereoPanner();
        n.analyser = ctx.createAnalyser(); n.analyser.fftSize = 512;
        n.rev = ctx.createGain(); n.dly = ctx.createGain();
        n.gain.connect(n.pan); n.pan.connect(n.analyser); n.analyser.connect(Engine.graph.input);
        n.pan.connect(n.rev); n.rev.connect(Engine.graph.revBus);
        n.pan.connect(n.dly); n.dly.connect(Engine.graph.dlyBus);
        n.buf = new Float32Array(n.analyser.fftSize);
        Engine.trackNodes[t.id] = n;
      }
      const now = ctx.currentTime;
      n.gain.gain.setTargetAtTime(trackAudible(t) ? t.volume * t.volume * 1.2 : 0, now, 0.015);
      n.pan.pan.setTargetAtTime(t.pan, now, 0.015);
      n.rev.gain.setTargetAtTime(t.sendRev, now, 0.02);
      n.dly.gain.setTargetAtTime(t.sendDly, now, 0.02);
    });
  }

  // ---- synth voice ----
  function scheduleEnv(param, t, peak, a, d, s, end, r) {
    a = Math.max(0.001, a); d = Math.max(0.005, d); r = Math.max(0.01, r);
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.setTargetAtTime(peak * s, t + a, d / 3);
    const rel = Math.max(end, t + a + 0.005);
    param.setTargetAtTime(0.0001, rel, r / 4);
    return rel + r * 1.5 + 0.05;
  }

  function synthVoice(ctx, dest, sp, midi, t, dur, vel, glideFrom) {
    const f = midiFreq(midi);
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = sp.filterType;
    const kt = Math.pow(2, ((midi - 60) / 12) * sp.keyTrack);
    const baseCut = clamp(sp.cutoff * kt, 30, 18000);
    filter.Q.value = sp.resonance;
    const envAmt = sp.filterEnv * 7000 * kt;
    const fEnd = t + dur;
    // filter envelope
    filter.frequency.setValueAtTime(clamp(baseCut + (sp.fA < 0.01 ? envAmt : 0), 30, 19000), t);
    if (sp.fA >= 0.01) filter.frequency.linearRampToValueAtTime(clamp(baseCut + envAmt, 30, 19000), t + sp.fA);
    filter.frequency.setTargetAtTime(clamp(baseCut + envAmt * sp.fS, 30, 19000), t + Math.max(sp.fA, 0.005), Math.max(0.005, sp.fD / 3));
    filter.frequency.setTargetAtTime(baseCut, Math.max(fEnd, t + 0.01), Math.max(0.01, sp.fR / 3));

    const oscs = [];
    const mkOsc = (type, freq, detune) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.setValueAtTime(detune || 0, t); oscs.push(o); return o; };
    const o1 = mkOsc(sp.osc1, f, -sp.detune / 2);
    const g1 = ctx.createGain(); g1.gain.value = sp.mix1 * 0.5;
    o1.connect(g1); g1.connect(filter);
    const f2 = f * Math.pow(2, sp.octave2) * Math.pow(2, sp.semi2 / 12);
    const o2 = mkOsc(sp.osc2, f2, sp.detune / 2);
    const g2 = ctx.createGain(); g2.gain.value = sp.mix2 * 0.5;
    o2.connect(g2); g2.connect(filter);
    if (sp.sub > 0.001) {
      const sub = mkOsc(sp.subWave, f / 2, 0);
      const gs = ctx.createGain(); gs.gain.value = sp.sub * 0.6;
      sub.connect(gs); gs.connect(filter);
    }
    if (sp.fm > 0.001) {
      const mod = mkOsc("sine", f * sp.fmRatio, 0);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(sp.fm * f * 4, t);
      mg.gain.setTargetAtTime(sp.fm * f * 1.2, t, Math.max(0.02, dur * 0.5));
      mod.connect(mg); mg.connect(o1.frequency);
    }
    if (glideFrom != null && sp.glide > 0.001) {
      const fg = midiFreq(glideFrom);
      oscs.forEach((o) => { const ratio = o.frequency.value / f; o.frequency.setValueAtTime(fg * ratio, t); o.frequency.exponentialRampToValueAtTime(f * ratio, t + sp.glide); });
    }
    let lfo = null;
    if (sp.lfoDepth > 0.001) {
      lfo = ctx.createOscillator(); lfo.type = sp.lfoWave; lfo.frequency.value = sp.lfoRate;
      const lg = ctx.createGain();
      lfo.connect(lg);
      if (sp.lfoTarget === "pitch") { lg.gain.value = sp.lfoDepth * 100; oscs.forEach((o) => lg.connect(o.detune)); }
      else if (sp.lfoTarget === "amp") { lg.gain.value = sp.lfoDepth * 0.5; lg.connect(out.gain); }
      else { lg.gain.value = sp.lfoDepth * baseCut * 0.9; lg.connect(filter.frequency); }
      lfo.start(t);
    }
    filter.connect(out);
    out.connect(dest);
    const peak = clamp(vel, 0.02, 1) * sp.gain;
    const stopAt = scheduleEnv(out.gain, t, peak, sp.ampA, sp.ampD, sp.ampS, fEnd, sp.ampR);
    oscs.forEach((o) => { o.start(t); o.stop(stopAt); });
    if (lfo) lfo.stop(stopAt);
    const voice = { out, stopAt, release: (when) => { try { out.gain.cancelScheduledValues(when); out.gain.setTargetAtTime(0.0001, when, 0.02); oscs.forEach((o) => { try { o.stop(when + 0.15); } catch (e) {} }); if (lfo) { try { lfo.stop(when + 0.15); } catch (e) {} } } catch (e) {} } };
    o1.onended = () => { try { out.disconnect(); filter.disconnect(); } catch (e) {} };
    return voice;
  }

  // ---- drums ----
  function envHit(g, t, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, decay));
  }
  function noiseSrc(ctx, buf, t, dur, rate) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1;
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    return s;
  }
  function drumHit(ctx, dest, noiseBuf, voiceIdx, t, vel, vp) {
    const tune = Math.pow(2, (vp.tune || 0) / 12);
    const dec = vp.decay;
    const v = clamp(vel, 0.05, 1) * (vp.level == null ? 0.9 : vp.level);
    const out = ctx.createGain(); out.connect(dest);
    const id = DRUMS[voiceIdx].id;
    if (id === "kick") {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(170 * tune, t);
      o.frequency.exponentialRampToValueAtTime(46 * tune, t + 0.11);
      const g = ctx.createGain(); envHit(g, t, v * 1.1, dec);
      o.connect(g); g.connect(out);
      const click = noiseSrc(ctx, noiseBuf, t, 0.01);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
      const cg = ctx.createGain(); envHit(cg, t, v * 0.25, 0.012);
      click.connect(hp); hp.connect(cg); cg.connect(out);
      o.start(t); o.stop(t + dec + 0.1);
    } else if (id === "snare") {
      const o = ctx.createOscillator(); o.type = "triangle";
      o.frequency.setValueAtTime(190 * tune, t); o.frequency.exponentialRampToValueAtTime(140 * tune, t + 0.08);
      const og = ctx.createGain(); envHit(og, t, v * 0.6, dec * 0.7);
      o.connect(og); og.connect(out); o.start(t); o.stop(t + dec + 0.1);
      const n = noiseSrc(ctx, noiseBuf, t, dec);
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1900 * tune; bp.Q.value = 0.7;
      const ng = ctx.createGain(); envHit(ng, t, v * 0.8, dec);
      n.connect(bp); bp.connect(ng); ng.connect(out);
    } else if (id === "chat" || id === "ohat" || id === "crash") {
      const n = noiseSrc(ctx, noiseBuf, t, dec * 1.2);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = (id === "crash" ? 4200 : 7200) * tune;
      const ng = ctx.createGain(); envHit(ng, t, v * (id === "crash" ? 0.55 : 0.45), dec);
      n.connect(hp); hp.connect(ng); ng.connect(out);
      // metallic partials
      const ratios = id === "crash" ? [1, 1.48, 1.83, 2.55, 2.63, 3.9] : [1, 1.48, 1.83, 2.55, 2.63, 3.0];
      const base = (id === "crash" ? 320 : 440) * tune;
      ratios.forEach((r) => {
        const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = base * r * 2;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = (id === "crash" ? 7500 : 9500) * tune; bp.Q.value = 1.2;
        const g = ctx.createGain(); envHit(g, t, v * 0.06, dec);
        o.connect(bp); bp.connect(g); g.connect(out);
        o.start(t); o.stop(t + dec * 1.2 + 0.05);
      });
    } else if (id === "clap") {
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1250 * tune; bp.Q.value = 1.1;
      bp.connect(out);
      [0, 0.011, 0.022].forEach((off) => {
        const n = noiseSrc(ctx, noiseBuf, t + off, 0.03);
        const g = ctx.createGain(); envHit(g, t + off, v * 0.7, 0.025);
        n.connect(g); g.connect(bp);
      });
      const n2 = noiseSrc(ctx, noiseBuf, t + 0.03, dec);
      const g2 = ctx.createGain(); envHit(g2, t + 0.03, v * 0.75, dec);
      n2.connect(g2); g2.connect(bp);
    } else if (id === "tom") {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(210 * tune, t); o.frequency.exponentialRampToValueAtTime(115 * tune, t + dec * 0.8);
      const g = ctx.createGain(); envHit(g, t, v * 0.95, dec);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.1);
    } else if (id === "rim") {
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = 820 * tune;
      const o2 = ctx.createOscillator(); o2.type = "square"; o2.frequency.value = 1660 * tune;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2200 * tune; bp.Q.value = 2;
      const g = ctx.createGain(); envHit(g, t, v * 0.7, dec);
      o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(out);
      o.start(t); o2.start(t); o.stop(t + dec + 0.05); o2.stop(t + dec + 0.05);
    }
  }

  function metroClick(ctx, dest, t, accent) {
    const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = accent ? 1800 : 1200;
    const g = ctx.createGain(); envHit(g, t, accent ? 0.25 : 0.15, 0.04);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.06);
  }

  // ---- timing helpers ----
  function swingOffset(stepInPair, sd) { return (stepInPair % 2 === 1) ? sd * (project.swing / 100) : 0; }

  // Map absolute transport step -> musical position
  function positionFor(absStep) {
    const spb = stepsPerBar();
    if (project.mode === "song") {
      const total = project.songBars * spb;
      let rel = absStep - Engine.originStep;
      let looped = rel;
      if (project.loop) {
        const ls = project.loopStart * spb, ll = project.loopBars * spb;
        if (rel >= ls + ll) looped = ls + ((rel - ls) % ll);
      }
      const pos = ((looped % total) + total) % total;
      return { bar: Math.floor(pos / spb), stepInBar: pos % spb, songPos: pos, ended: !project.loop && rel >= total };
    }
    const rel = absStep - Engine.originStep;
    let looped = rel;
    const ll = project.loopBars * spb;
    if (project.loop && rel >= ll) looped = rel % ll;
    return { bar: Math.floor(looped / spb), stepInBar: looped % spb, songPos: looped, ended: !project.loop && rel >= ll };
  }

  function patternForBar(track, bar) {
    if (project.mode === "song") {
      const c = track.arrangement[bar];
      return c && c !== "-" ? c : null;
    }
    return track.editPattern || "A";
  }

  function scheduleStep(absStep, time, ctx, graphRef, trackDestFn, proj) {
    const pos = positionFor(absStep);
    if (pos.ended) return false;
    const spb = stepsPerBar();
    const sd = stepDur();
    proj.tracks.forEach((t) => {
      const pat = patternForBar(t, pos.bar);
      if (!pat) return;
      const P = t.patterns[pat];
      const plen = P.len === 32 ? spb * 2 : spb;
      const idx = ((pos.bar * spb + pos.stepInBar) % plen);
      const dest = trackDestFn(t);
      if (!dest) return;
      if (t.kind === "drums") {
        for (let r = 0; r < DRUMS.length; r++) {
          const vel = P.steps[r][idx];
          if (vel > 0) drumHit(ctx, dest, graphRef.noise, r, time, vel, t.voices[r]);
        }
      } else {
        P.notes.forEach((n) => {
          if (Math.round(n.s) === idx || (n.s >= idx && n.s < idx + 1 && Math.floor(n.s) === idx)) {
            const dur = Math.max(0.05, n.l * sd * 0.95);
            synthVoice(ctx, dest, t.synth, n.p, time + (n.s - idx) * sd, dur, n.v);
          }
        });
      }
    });
    if (proj.metronome && pos.stepInBar % 4 === 0) metroClick(ctx, graphRef.input, time, pos.stepInBar === 0);
    Engine.queue.push({ step: absStep, time, pos });
    if (Engine.queue.length > 200) Engine.queue.splice(0, 100);
    return true;
  }

  function stepInterval(absStep) {
    const sd = stepDur();
    // duration from this step to next depends on whether this step is even or odd
    const even = ((absStep % 2) + 2) % 2 === 0;
    const sw = project.swing / 100;
    return even ? sd * (1 + sw) : sd * (1 - sw);
  }

  function play() {
    if (!ensureAudio()) return;
    if (Engine.playing) return;
    Engine.playing = true;
    Engine.queue = [];
    Engine.originStep = 0;
    Engine.absStep = 0;
    if (project.mode === "song" && !project.loop) Engine.absStep = 0;
    Engine.nextTime = Engine.ctx.currentTime + 0.08;
    Engine.startCtxTime = Engine.nextTime;
    Engine.timer = setInterval(tick, 25);
    tick();
    updateTransportUI();
  }
  function tick() {
    if (!Engine.playing) return;
    const ctx = Engine.ctx;
    while (Engine.nextTime < ctx.currentTime + 0.14) {
      const ok = scheduleStep(Engine.absStep, Engine.nextTime, ctx, Engine.graph, (t) => { const n = Engine.trackNodes[t.id]; return n ? n.gain : null; }, project);
      if (!ok) { stop(true); return; }
      Engine.nextTime += stepInterval(Engine.absStep);
      Engine.absStep++;
    }
  }
  function stop(ended) {
    if (Engine.timer) { clearInterval(Engine.timer); Engine.timer = null; }
    Engine.playing = false;
    Engine.queue = [];
    Engine.display = null;
    // silence ringing voices by briefly dipping track gains
    if (Engine.ctx) {
      const now = Engine.ctx.currentTime;
      Object.values(Engine.trackNodes).forEach((n) => { n.gain.gain.cancelScheduledValues(now); n.gain.gain.setTargetAtTime(0, now, 0.01); });
      setTimeout(() => syncTrackNodes(), 80);
    }
    updateTransportUI();
    drawPlayheads();
  }
  function togglePlay() { if (Engine.playing) stop(); else play(); }

  function currentDisplay() {
    if (!Engine.playing || !Engine.ctx) return null;
    const now = Engine.ctx.currentTime;
    let cur = null;
    for (let i = 0; i < Engine.queue.length; i++) { if (Engine.queue[i].time <= now) cur = Engine.queue[i]; else break; }
    return cur;
  }

  // live audition
  const held = {};
  function auditionOn(track, midi, vel) {
    if (!ensureAudio()) return;
    if (!track) return;
    const n = Engine.trackNodes[track.id]; if (!n) { syncTrackNodes(); }
    const node = Engine.trackNodes[track.id]; if (!node) return;
    const key = track.id + ":" + midi;
    if (held[key]) auditionOff(track, midi);
    if (track.kind === "drums") {
      drumHit(Engine.ctx, node.gain, Engine.graph.noise, midi % DRUMS.length, Engine.ctx.currentTime + 0.005, vel || 0.9, track.voices[midi % DRUMS.length]);
      return;
    }
    const v = synthVoice(Engine.ctx, node.gain, track.synth, midi, Engine.ctx.currentTime + 0.005, 600, vel || 0.85);
    held[key] = { v, start: Engine.ctx.currentTime, track, midi };
  }
  function auditionOff(track, midi) {
    if (!track) return;
    const key = track.id + ":" + midi;
    const h = held[key]; if (!h) return;
    delete held[key];
    const now = Engine.ctx.currentTime;
    h.v.release(now);
    if (ui.record && Engine.playing && track.kind !== "drums") recordNote(track, midi, h.start, now);
  }
  function recordNote(track, midi, startCtx, endCtx) {
    const cur = currentDisplay(); if (!cur) return;
    const sd = stepDur();
    const spb = stepsPerBar();
    const pat = patternForBar(track, cur.pos.bar) || track.editPattern;
    const P = track.patterns[pat];
    const plen = P.len === 32 ? spb * 2 : spb;
    let s = (cur.pos.bar * spb + cur.pos.stepInBar) % plen;
    const snap = project.snap || 1;
    s = Math.round(s / snap) * snap % plen;
    let len = Math.max(snap, Math.round(((endCtx - startCtx) / sd) / snap) * snap);
    len = Math.min(len, plen - s);
    let p = midi;
    if (project.scaleLock && isPro()) p = snapToScale(p, project.scale, project.root);
    P.notes.push({ id: uid(), p, s, l: len, v: 0.85 });
    saveSoon();
    if (ui.view === "roll") drawRoll();
  }

  // ---- offline render ----
  async function renderWav(opts) {
    opts = opts || {};
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) throw new Error("Offline rendering not supported");
    const proj = clone(project);
    const sr = 44100;
    const spb = proj.beatsPerBar * 4;
    const sd = 60 / proj.bpm / 4;
    const bars = proj.mode === "song" ? proj.songBars : proj.loopBars;
    const totalSteps = bars * spb;
    const tail = opts.tail == null ? 2.5 : opts.tail;
    const seconds = totalSteps * sd + tail;
    const ctx = new OAC(2, Math.ceil(seconds * sr), sr);
    const g = buildGraph(ctx, proj, false);
    const anySolo = proj.tracks.some((x) => x.solo);
    const dests = {};
    proj.tracks.forEach((t) => {
      const gain = ctx.createGain(); const pan = ctx.createStereoPanner();
      const rev = ctx.createGain(); const dly = ctx.createGain();
      const audible = !t.mute && (!anySolo || t.solo);
      gain.gain.value = audible ? t.volume * t.volume * 1.2 : 0;
      pan.pan.value = t.pan; rev.gain.value = t.sendRev; dly.gain.value = t.sendDly;
      gain.connect(pan); pan.connect(g.input); pan.connect(rev); rev.connect(g.revBus); pan.connect(dly); dly.connect(g.dlyBus);
      dests[t.id] = gain;
    });
    const savedMode = { mode: project.mode, loop: project.loop };
    const savedOrigin = Engine.originStep;
    // render uses song semantics of the current mode but never loops
    const tmpLoop = proj.loop;
    project.loop = false; Engine.originStep = 0;
    let time = 0.02;
    let events = 0;
    try {
      for (let s = 0; s < totalSteps; s++) {
        const pos = positionFor(s);
        proj.tracks.forEach((t) => {
          const pat = patternForBar(t, pos.bar);
          if (!pat) return;
          const P = t.patterns[pat];
          const plen = P.len === 32 ? spb * 2 : spb;
          const idx = (pos.bar * spb + pos.stepInBar) % plen;
          if (t.kind === "drums") {
            for (let r = 0; r < DRUMS.length; r++) { const vel = P.steps[r][idx]; if (vel > 0) { drumHit(ctx, dests[t.id], g.noise, r, time, vel, t.voices[r]); events++; } }
          } else {
            P.notes.forEach((n) => {
              if (Math.floor(n.s) === idx) { synthVoice(ctx, dests[t.id], t.synth, n.p, time + (n.s - idx) * sd, Math.max(0.05, n.l * sd * 0.95), n.v); events++; }
            });
          }
        });
        const even = s % 2 === 0; const sw = proj.swing / 100;
        time += even ? sd * (1 + sw) : sd * (1 - sw);
      }
    } finally {
      project.loop = savedMode.loop; Engine.originStep = savedOrigin;
    }
    void tmpLoop;
    const buf = await ctx.startRendering();
    const blob = encodeWav(buf);
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    return { blob, duration: buf.duration, sampleRate: buf.sampleRate, channels: buf.numberOfChannels, peak, events, bars };
  }

  function encodeWav(buf) {
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    const bytes = 44 + len * ch * 2;
    const ab = new ArrayBuffer(bytes);
    const v = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, "RIFF"); v.setUint32(4, bytes - 8, true); ws(8, "WAVE"); ws(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    ws(36, "data"); v.setUint32(40, len * ch * 2, true);
    const data = [];
    for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < ch; c++) {
        let s = clamp(data[c][i], -1, 1);
        v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        o += 2;
      }
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  // ================= UI =================
  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600); }
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  const trackById = (id) => project.tracks.find((t) => t.id === id) || null;
  function firstOfKind(kind) { return project.tracks.find((t) => t.kind === kind) || null; }
  function ensureSelections() {
    if (!trackById(ui.rollTrack) || trackById(ui.rollTrack).kind !== "synth") { const t = firstOfKind("synth"); ui.rollTrack = t ? t.id : null; }
    if (!trackById(ui.synthTrack) || trackById(ui.synthTrack).kind !== "synth") { const t = firstOfKind("synth"); ui.synthTrack = t ? t.id : null; }
    if (!trackById(ui.drumTrack) || trackById(ui.drumTrack).kind !== "drums") { const t = firstOfKind("drums"); ui.drumTrack = t ? t.id : null; }
    if (!trackById(ui.keysTrack)) { const t = firstOfKind("synth") || project.tracks[0]; ui.keysTrack = t ? t.id : null; }
  }

  function setView(v) {
    ui.view = v;
    document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === v)));
    document.querySelectorAll(".view").forEach((s) => { s.hidden = s.dataset.view !== v; });
    renderView();
  }
  function renderAll() {
    ensureSelections();
    renderTransport();
    renderView();
  }
  function renderView() {
    ensureSelections();
    if (ui.view === "arrange") renderArrange();
    else if (ui.view === "roll") { renderRollHead(); resizeRoll(); drawRoll(); scrollRollToNotes(); }
    else if (ui.view === "drums") renderDrums();
    else if (ui.view === "synth") renderSynth();
    else if (ui.view === "mixer") renderMixer();
    else if (ui.view === "fx") renderFx();
    else if (ui.view === "keys") renderKeys();
  }

  // ---------- transport ----------
  function renderTransport() {
    $("songName").value = project.name;
    $("bpmInput").value = String(Math.round(project.bpm));
    $("swingInput").value = String(project.swing);
    $("swingOut").textContent = project.swing + "%";
    $("sigSelect").value = String(project.beatsPerBar);
    const ls = $("loopBarsSelect"); ls.innerHTML = "";
    for (let b = 1; b <= MAX_BARS; b++) {
      const o = el("option", null, b + (b === 1 ? " bar" : " bars") + (b > FREE_BARS && !isPro() ? " · Pro" : ""));
      o.value = String(b); ls.appendChild(o);
    }
    ls.value = String(project.loopBars);
    $("loopStartOut").textContent = String(project.loopStart + 1);
    $("loopBtn").setAttribute("aria-pressed", String(project.loop));
    $("metroBtn").setAttribute("aria-pressed", String(project.metronome));
    $("modeBtn").textContent = project.mode === "song" ? "SONG" : "PAT";
    $("modeBtn").setAttribute("aria-pressed", String(project.mode === "song"));
    updateTransportUI();
  }
  function updateTransportUI() {
    const pb = $("playBtn");
    pb.textContent = Engine.playing ? "❚❚" : "▶";
    pb.classList.toggle("playing", Engine.playing);
    pb.setAttribute("aria-label", Engine.playing ? "Pause" : "Play");
  }

  // ---------- arrange ----------
  function renderArrange() {
    const grid = $("arrangeGrid"); grid.innerHTML = "";
    const bars = project.songBars;
    grid.style.gridTemplateColumns = "minmax(118px, 140px) repeat(" + bars + ", minmax(42px, 1fr))";
    grid.appendChild(el("div", "arr-cell arr-label", "Track"));
    for (let b = 0; b < bars; b++) {
      const h = el("button", "arr-cell arr-head", String(b + 1)); h.type = "button";
      if (b >= project.loopStart && b < project.loopStart + project.loopBars) h.classList.add("loop");
      h.title = "Set loop start to bar " + (b + 1);
      h.addEventListener("click", () => { project.loopStart = Math.min(b, Math.max(0, loopSpan() - project.loopBars)); saveSoon(); renderArrange(); renderTransport(); });
      grid.appendChild(h);
    }
    project.tracks.forEach((t) => {
      const lab = el("div", "arr-cell arr-label");
      const dot = el("i"); dot.style.background = t.color; lab.appendChild(dot);
      lab.appendChild(el("span", null, t.name));
      grid.appendChild(lab);
      for (let b = 0; b < bars; b++) {
        const c = t.arrangement[b] || "A";
        const cell = el("button", "arr-cell pat " + (c === "-" ? "off" : c), c === "-" ? "·" : c); cell.type = "button";
        cell.setAttribute("aria-label", t.name + " bar " + (b + 1) + ": " + (c === "-" ? "off" : "pattern " + c));
        cell.addEventListener("click", () => {
          const order = ["A", "B", "C", "D", "-"];
          t.arrangement[b] = order[(order.indexOf(t.arrangement[b]) + 1) % order.length];
          saveSoon(); renderArrange();
        });
        grid.appendChild(cell);
      }
    });
    $("arrangeInfo").textContent = bars + (bars === 1 ? " bar" : " bars") + " · " + project.tracks.length + "/" + maxTracks() + " tracks";
    renderTrackList();
  }
  const KINDS = [
    { id: "lead", name: "Lead Synth", kind: "synth", preset: "warm-analog" },
    { id: "bass", name: "Bass Synth", kind: "synth", preset: "sub-bass" },
    { id: "pad", name: "Pad / Chords", kind: "synth", preset: "lush-pad" },
    { id: "pluck", name: "Pluck / Arp", kind: "synth", preset: "hollow-pluck" },
    { id: "drums", name: "Drum Kit", kind: "drums" },
  ];
  function renderTrackList() {
    const list = $("trackList"); list.innerHTML = "";
    project.tracks.forEach((t, i) => {
      const row = el("div", "track-row");
      const dot = el("i", "dot"); dot.style.background = t.color; row.appendChild(dot);
      const name = el("input", "name"); name.value = t.name; name.maxLength = 24; name.setAttribute("aria-label", "Track name");
      name.addEventListener("change", () => { t.name = name.value.trim() || t.name; saveSoon(); renderArrange(); });
      row.appendChild(name);
      const kind = el("span", "muted small", t.kind === "drums" ? "Drums" : presetById(t.preset).name);
      row.appendChild(kind);
      const m = el("button", "btn mini mute", "M"); m.type = "button"; m.setAttribute("aria-pressed", String(t.mute)); m.setAttribute("aria-label", "Mute " + t.name);
      m.addEventListener("click", () => { t.mute = !t.mute; syncTrackNodes(); saveSoon(); renderTrackList(); });
      const s = el("button", "btn mini solo", "S"); s.type = "button"; s.setAttribute("aria-pressed", String(t.solo)); s.setAttribute("aria-label", "Solo " + t.name);
      s.addEventListener("click", () => { t.solo = !t.solo; syncTrackNodes(); saveSoon(); renderTrackList(); });
      row.appendChild(m); row.appendChild(s);
      const edit = el("button", "btn mini", t.kind === "drums" ? "Steps" : "Roll"); edit.type = "button";
      edit.addEventListener("click", () => { if (t.kind === "drums") { ui.drumTrack = t.id; setView("drums"); } else { ui.rollTrack = t.id; ui.synthTrack = t.id; setView("roll"); } });
      row.appendChild(edit);
      const del = el("button", "btn mini", "✕"); del.type = "button"; del.setAttribute("aria-label", "Delete " + t.name);
      del.addEventListener("click", () => {
        if (project.tracks.length <= 1) { toast("A project needs at least one track"); return; }
        project.tracks.splice(i, 1); syncTrackNodes(); saveSoon(); ensureSelections(); renderArrange();
      });
      row.appendChild(del);
      list.appendChild(row);
    });
  }
  function addTrack(kindId) {
    if (project.tracks.length >= maxTracks()) {
      if (!isPro()) openPaywall("More than " + FREE_TRACKS + " tracks"); else toast("Maximum of " + MAX_TRACKS + " tracks");
      return;
    }
    const k = KINDS.find((x) => x.id === kindId) || KINDS[0];
    const t = makeTrack(k.kind, k.name, k.preset, project.tracks.length);
    t.arrangement = new Array(MAX_BARS).fill("A");
    project.tracks.push(t);
    syncTrackNodes(); saveSoon(); renderArrange();
    toast("Added " + k.name);
  }

  // ---------- piano roll ----------
  const ROLL = { cellW: 26, rowH: 14, keyW: 46, velH: 64, top: PITCH_MAX, rows: PITCH_MAX - PITCH_MIN + 1, steps: 16 };
  function rollTrack() { return trackById(ui.rollTrack); }
  function renderRollHead() {
    const sel = $("rollTrackSelect"); sel.innerHTML = "";
    project.tracks.filter((t) => t.kind === "synth").forEach((t) => { const o = el("option", null, t.name); o.value = t.id; sel.appendChild(o); });
    if (!project.tracks.some((t) => t.kind === "synth")) { const o = el("option", null, "No synth tracks"); o.value = ""; sel.appendChild(o); }
    if (ui.rollTrack) sel.value = ui.rollTrack;
    fillPatternSeg($("rollPatternSeg"), ui.rollPattern, (p) => { ui.rollPattern = p; const t = rollTrack(); if (t) t.editPattern = p; drawRoll(); scrollRollToNotes(); });
    document.querySelectorAll("#rollToolSeg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === ui.tool)));
    $("snapSelect").value = String(project.snap);
    const ss = $("scaleSelect");
    if (!ss.options.length) Object.keys(SCALES).forEach((k) => { const o = el("option", null, SCALES[k].name); o.value = k; ss.appendChild(o); });
    ss.value = project.scale;
    const rs = $("rootSelect");
    if (!rs.options.length) NOTE_NAMES.forEach((n, i) => { const o = el("option", null, n); o.value = String(i); rs.appendChild(o); });
    rs.value = String(project.root);
    $("scaleLock").checked = project.scaleLock && isPro();
    $("scaleLockPro").hidden = isPro();
  }
  function fillPatternSeg(seg, current, onPick) {
    seg.innerHTML = "";
    PATS.forEach((p) => {
      const b = el("button", null, p); b.type = "button"; b.setAttribute("aria-pressed", String(p === current));
      b.addEventListener("click", () => { onPick(p); seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === p))); });
      seg.appendChild(b);
    });
  }
  function rollPatternObj() { const t = rollTrack(); return t ? t.patterns[ui.rollPattern] : null; }
  function resizeRoll() {
    const c = $("rollCanvas"), k = $("keysCanvas");
    const P = rollPatternObj();
    const spb = stepsPerBar();
    ROLL.steps = P && P.len === 32 ? spb * 2 : spb;
    const dpr = window.devicePixelRatio || 1;
    const w = ROLL.steps * ROLL.cellW, h = ROLL.rows * ROLL.rowH + ROLL.velH;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = w + "px"; c.style.height = h + "px";
    const kh = $("rollScroll").clientHeight || h;
    k.width = Math.round(ROLL.keyW * dpr); k.height = Math.round(kh * dpr);
    k.style.width = ROLL.keyW + "px"; k.style.height = kh + "px";
    drawKeys();
  }
  function pitchY(p) { return (ROLL.top - p) * ROLL.rowH; }
  function isBlack(p) { return [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12); }
  function drawKeys() {
    const k = $("keysCanvas"); const ctx = k.getContext("2d"); const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scroll = $("rollScroll").scrollTop;
    ctx.clearRect(0, 0, ROLL.keyW, k.height / dpr);
    ctx.save(); ctx.translate(0, -scroll);
    for (let p = PITCH_MIN; p <= PITCH_MAX; p++) {
      const y = pitchY(p);
      const black = isBlack(p);
      ctx.fillStyle = black ? "#15122a" : "#e9e6fb";
      ctx.fillRect(0, y, ROLL.keyW, ROLL.rowH - 1);
      if (project.scale !== "off" && inScale(p, project.scale, project.root)) { ctx.fillStyle = "rgba(62,230,255,0.35)"; ctx.fillRect(0, y, 5, ROLL.rowH - 1); }
      if (p % 12 === 0 || black === false && p % 12 === 0) { ctx.fillStyle = black ? "#ddd" : "#333"; ctx.font = "9px system-ui"; ctx.fillText(noteName(p), 10, y + ROLL.rowH - 4); }
    }
    ctx.restore();
  }
  function drawRoll() {
    const c = $("rollCanvas"); if (!c) return;
    const ctx = c.getContext("2d"); const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = ROLL.steps * ROLL.cellW, H = ROLL.rows * ROLL.rowH;
    ctx.clearRect(0, 0, W, H + ROLL.velH);
    const t = rollTrack(); const P = rollPatternObj();
    const spb = stepsPerBar();
    for (let p = PITCH_MIN; p <= PITCH_MAX; p++) {
      const y = pitchY(p);
      let bg = isBlack(p) ? "#100d20" : "#17132c";
      ctx.fillStyle = bg; ctx.fillRect(0, y, W, ROLL.rowH);
      if (project.scale !== "off") {
        if (inScale(p, project.scale, project.root)) { ctx.fillStyle = "rgba(62,230,255,0.07)"; ctx.fillRect(0, y, W, ROLL.rowH); }
        if ((((p - project.root) % 12) + 12) % 12 === 0) { ctx.fillStyle = "rgba(255,79,216,0.10)"; ctx.fillRect(0, y, W, ROLL.rowH); }
      }
      ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.fillRect(0, y + ROLL.rowH - 1, W, 1);
    }
    const snap = project.snap || 1;
    for (let s = 0; s <= ROLL.steps; s++) {
      const x = s * ROLL.cellW;
      ctx.fillStyle = s % spb === 0 ? "rgba(255,255,255,0.28)" : s % 4 === 0 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.05)";
      ctx.fillRect(x, 0, 1, H);
    }
    if (!P) { ctx.fillStyle = "#9d96c4"; ctx.font = "13px system-ui"; ctx.fillText("Add a synth track to use the piano roll", 12, 24); return; }
    P.notes.forEach((n) => {
      if (n.p < PITCH_MIN || n.p > PITCH_MAX) return;
      const x = n.s * ROLL.cellW, y = pitchY(n.p), w = Math.max(4, n.l * ROLL.cellW - 2);
      ctx.fillStyle = n === ui.selectedNote ? "#ffffff" : t.color;
      ctx.globalAlpha = 0.55 + 0.45 * n.v;
      roundRect(ctx, x + 1, y + 1, w, ROLL.rowH - 3, 3); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x + w - 3, y + 2, 2, ROLL.rowH - 5);
    });
    // velocity lane
    ctx.fillStyle = "#0a0816"; ctx.fillRect(0, H, W, ROLL.velH);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(0, H, W, 1);
    ctx.fillStyle = "#9d96c4"; ctx.font = "9px system-ui"; ctx.fillText("VEL", 3, H + 11);
    P.notes.forEach((n) => {
      const x = n.s * ROLL.cellW + 2;
      const h = (ROLL.velH - 8) * n.v;
      ctx.fillStyle = n === ui.selectedNote ? "#fff" : t.color;
      ctx.fillRect(x, H + ROLL.velH - 3 - h, Math.max(4, Math.min(10, n.l * ROLL.cellW - 3)), h);
    });
    // playhead
    const ph = playheadStepInPattern(t, P);
    if (ph != null) { ctx.fillStyle = "rgba(93,255,176,0.9)"; ctx.fillRect(ph * ROLL.cellW, 0, 2, H + ROLL.velH); }
    void snap;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function playheadStepInPattern(t, P) {
    const cur = currentDisplay(); if (!cur || !t || !P) return null;
    const pat = patternForBar(t, cur.pos.bar);
    if (pat !== (t.kind === "drums" ? ui.drumPattern : ui.rollPattern)) return null;
    const spb = stepsPerBar();
    const plen = P.len === 32 ? spb * 2 : spb;
    return (cur.pos.bar * spb + cur.pos.stepInBar) % plen;
  }

  // pointer editing
  const rollDrag = { active: false };
  function rollPointerPos(e) {
    const c = $("rollCanvas"); const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function noteAt(P, x, y) {
    const H = ROLL.rows * ROLL.rowH;
    if (y >= H) return null;
    const p = ROLL.top - Math.floor(y / ROLL.rowH);
    const s = x / ROLL.cellW;
    for (let i = P.notes.length - 1; i >= 0; i--) { const n = P.notes[i]; if (n.p === p && s >= n.s && s <= n.s + n.l) return n; }
    return null;
  }
  function bindRoll() {
    const c = $("rollCanvas");
    c.addEventListener("pointerdown", (e) => {
      const t = rollTrack(); const P = rollPatternObj(); if (!t || !P) return;
      e.preventDefault();
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      const { x, y } = rollPointerPos(e);
      const H = ROLL.rows * ROLL.rowH;
      const snap = project.snap || 1;
      if (y >= H) {
        // velocity lane
        rollDrag.active = true; rollDrag.mode = "vel";
        setVelocityAt(P, x, y, H);
        return;
      }
      const hit = noteAt(P, x, y);
      if (ui.tool === "erase" || e.button === 2) {
        rollDrag.active = true; rollDrag.mode = "erase";
        if (hit) { P.notes.splice(P.notes.indexOf(hit), 1); saveSoon(); drawRoll(); }
        return;
      }
      if (hit) {
        ui.selectedNote = hit;
        const endX = (hit.s + hit.l) * ROLL.cellW;
        const resize = endX - x < 9 && hit.l * ROLL.cellW > 8;
        rollDrag.active = true; rollDrag.mode = resize ? "resize" : "move";
        rollDrag.note = hit; rollDrag.dx = x / ROLL.cellW - hit.s; rollDrag.p0 = hit.p; rollDrag.y0 = y;
        auditionOn(t, hit.p, hit.v);
        setTimeout(() => auditionOff(t, hit.p), 250);
        drawRoll();
        return;
      }
      // add note
      let s = Math.floor(x / ROLL.cellW / snap) * snap;
      s = clamp(s, 0, ROLL.steps - snap);
      let p = ROLL.top - Math.floor(y / ROLL.rowH);
      if (project.scaleLock && isPro()) p = snapToScale(p, project.scale, project.root);
      const n = { id: uid(), p, s, l: snap, v: 0.8 };
      P.notes.push(n);
      ui.selectedNote = n;
      rollDrag.active = true; rollDrag.mode = "resize"; rollDrag.note = n;
      auditionOn(t, p, 0.8); setTimeout(() => auditionOff(t, p), 250);
      saveSoon(); drawRoll();
    });
    c.addEventListener("pointermove", (e) => {
      if (!rollDrag.active) return;
      const P = rollPatternObj(); if (!P) return;
      const { x, y } = rollPointerPos(e);
      const H = ROLL.rows * ROLL.rowH;
      const snap = project.snap || 1;
      if (rollDrag.mode === "vel") { setVelocityAt(P, x, y, H); return; }
      if (rollDrag.mode === "erase") { const hit = noteAt(P, x, y); if (hit) { P.notes.splice(P.notes.indexOf(hit), 1); drawRoll(); } return; }
      const n = rollDrag.note; if (!n) return;
      if (rollDrag.mode === "resize") {
        let end = Math.round(x / ROLL.cellW / snap) * snap;
        if (end <= n.s) end = n.s + snap;
        n.l = clamp(end - n.s, snap, ROLL.steps - n.s);
      } else if (rollDrag.mode === "move") {
        let s = Math.round((x / ROLL.cellW - rollDrag.dx) / snap) * snap;
        n.s = clamp(s, 0, ROLL.steps - n.l);
        let p = ROLL.top - Math.floor(y / ROLL.rowH);
        if (project.scaleLock && isPro()) p = snapToScale(p, project.scale, project.root);
        n.p = clamp(p, PITCH_MIN, PITCH_MAX);
      }
      drawRoll();
    });
    const end = () => { if (rollDrag.active) { rollDrag.active = false; rollDrag.note = null; saveSoon(); } };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    $("rollScroll").addEventListener("scroll", () => drawKeys());
    // keys canvas audition
    const k = $("keysCanvas");
    k.addEventListener("pointerdown", (e) => {
      const t = rollTrack(); if (!t) return;
      const r = k.getBoundingClientRect();
      const y = e.clientY - r.top + $("rollScroll").scrollTop;
      const p = ROLL.top - Math.floor(y / ROLL.rowH);
      auditionOn(t, p, 0.85);
      const up = () => { auditionOff(t, p); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointerup", up);
    });
  }
  function setVelocityAt(P, x, y, H) {
    const s = x / ROLL.cellW;
    let best = null, bd = 1e9;
    P.notes.forEach((n) => { const d = Math.abs(n.s + Math.min(n.l, 0.5) - s); const d2 = (s >= n.s - 0.5 && s <= n.s + n.l + 0.5) ? 0 : d; if (d2 < bd) { bd = d2; best = n; } });
    if (!best || bd > 1.5) return;
    best.v = clamp(1 - (y - H - 3) / (ROLL.velH - 8), 0.05, 1);
    ui.selectedNote = best;
    drawRoll();
  }

  // ---------- drums ----------
  function drumTrack() { return trackById(ui.drumTrack); }
  function renderDrums() {
    const sel = $("drumTrackSelect"); sel.innerHTML = "";
    project.tracks.filter((t) => t.kind === "drums").forEach((t) => { const o = el("option", null, t.name); o.value = t.id; sel.appendChild(o); });
    if (!project.tracks.some((t) => t.kind === "drums")) { const o = el("option", null, "No drum track — add a Drum Kit in Arrange"); o.value = ""; sel.appendChild(o); }
    if (ui.drumTrack) sel.value = ui.drumTrack;
    fillPatternSeg($("drumPatternSeg"), ui.drumPattern, (p) => { ui.drumPattern = p; const t = drumTrack(); if (t) t.editPattern = p; renderDrums(); });
    const t = drumTrack();
    const P = t ? t.patterns[ui.drumPattern] : null;
    document.querySelectorAll("#drumLenSeg button").forEach((b) => b.setAttribute("aria-pressed", String(P && +b.dataset.len === P.len)));
    const grid = $("drumGrid"); grid.innerHTML = "";
    if (!t || !P) return;
    const spb = stepsPerBar();
    const steps = P.len === 32 ? spb * 2 : spb;
    grid.style.gridTemplateColumns = "minmax(92px, 110px) repeat(" + steps + ", minmax(30px, 1fr))";
    DRUMS.forEach((d, r) => {
      const name = el("button", "drum-name", d.name); name.type = "button";
      name.addEventListener("click", () => auditionOn(t, r, 0.9));
      grid.appendChild(name);
      for (let s = 0; s < steps; s++) {
        const cell = el("button", "drum-step"); cell.type = "button";
        cell.dataset.r = String(r); cell.dataset.s = String(s);
        if (s % 4 === 0) cell.classList.add("beat");
        if (s % spb === 0) cell.classList.add("bar");
        const v = P.steps[r][s];
        if (v >= 0.95) cell.classList.add("accent"); else if (v > 0) cell.classList.add("on");
        cell.setAttribute("aria-label", d.name + " step " + (s + 1) + (v >= 0.95 ? " accent" : v > 0 ? " on" : " off"));
        grid.appendChild(cell);
      }
    });
    renderVoiceParams(t);
  }
  function renderVoiceParams(t) {
    const box = $("drumVoiceParams"); box.innerHTML = "";
    DRUMS.forEach((d, r) => {
      const card = el("div", "voice-card");
      card.appendChild(el("b", null, d.name));
      const vp = t.voices[r];
      [["Tune", "tune", -12, 12, 1, (v) => (v > 0 ? "+" : "") + v + " st"], ["Decay", "decay", 0.02, 2.5, 0.01, (v) => Math.round(v * 1000) + " ms"], ["Level", "level", 0, 1.2, 0.01, (v) => Math.round(v * 100) + "%"]].forEach(([label, key, min, max, step, fmt]) => {
        const lab = el("label");
        const out = el("span", null, label + " " + fmt(vp[key]));
        lab.appendChild(out);
        const inp = el("input"); inp.type = "range"; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(vp[key]);
        inp.setAttribute("aria-label", d.name + " " + label);
        inp.addEventListener("input", () => { vp[key] = +inp.value; out.textContent = label + " " + fmt(vp[key]); saveSoon(); });
        inp.addEventListener("change", () => auditionOn(t, r, 0.9));
        lab.appendChild(inp);
        card.appendChild(lab);
      });
      box.appendChild(card);
    });
  }
  const drumPaint = { active: false, value: null };
  function bindDrums() {
    const grid = $("drumGrid");
    const apply = (cell, first) => {
      const t = drumTrack(); if (!t || !cell) return;
      const P = t.patterns[ui.drumPattern];
      const r = +cell.dataset.r, s = +cell.dataset.s;
      const cur = P.steps[r][s];
      if (first) drumPaint.value = cur === 0 ? 0.72 : cur < 0.95 ? 1 : 0;
      P.steps[r][s] = drumPaint.value;
      cell.classList.toggle("on", drumPaint.value > 0 && drumPaint.value < 0.95);
      cell.classList.toggle("accent", drumPaint.value >= 0.95);
      if (first && drumPaint.value > 0) auditionOn(t, r, drumPaint.value);
    };
    grid.addEventListener("pointerdown", (e) => {
      const cell = e.target.closest(".drum-step"); if (!cell) return;
      e.preventDefault(); drumPaint.active = true; apply(cell, true);
    });
    grid.addEventListener("pointermove", (e) => {
      if (!drumPaint.active) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const cell = target && target.closest ? target.closest(".drum-step") : null;
      if (cell) apply(cell, false);
    });
    const end = () => { if (drumPaint.active) { drumPaint.active = false; saveSoon(); } };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  // ---------- knobs ----------
  function makeKnob(label, value, min, max, step, fmt, onChange, opts) {
    opts = opts || {};
    const wrap = el("div", "knob");
    const cv = el("canvas"); cv.width = 104; cv.height = 104;
    cv.setAttribute("role", "slider"); cv.setAttribute("aria-label", label);
    cv.tabIndex = 0;
    const name = el("span", null, label);
    const out = el("output");
    wrap.appendChild(cv); wrap.appendChild(name); wrap.appendChild(out);
    let val = value;
    const draw = () => {
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, 104, 104);
      const cx = 52, cy = 52, r = 38;
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      const frac = (val - min) / (max - min || 1);
      ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.strokeStyle = "#2a2450"; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
      ctx.strokeStyle = opts.color || "#ff4fd8"; ctx.beginPath();
      if (opts.bipolar) { const mid = (a0 + a1) / 2; ctx.arc(cx, cy, r, Math.min(mid, a0 + (a1 - a0) * frac), Math.max(mid, a0 + (a1 - a0) * frac)); }
      else ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * frac);
      ctx.stroke();
      ctx.fillStyle = "#1f1a38"; ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, Math.PI * 2); ctx.fill();
      const ang = a0 + (a1 - a0) * frac;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * 10, cy + Math.sin(ang) * 10); ctx.lineTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12)); ctx.stroke();
      out.textContent = fmt(val);
      cv.setAttribute("aria-valuenow", String(val));
    };
    const setVal = (v, fire) => { val = clamp(Math.round(v / step) * step, min, max); val = Math.round(val * 1000) / 1000; draw(); if (fire) onChange(val); };
    let drag = null;
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); drag = { y: e.clientY, v: val }; try { cv.setPointerCapture(e.pointerId); } catch (err) {} });
    cv.addEventListener("pointermove", (e) => { if (!drag) return; const dy = drag.y - e.clientY; setVal(drag.v + (dy / 150) * (max - min), true); });
    const up = () => { drag = null; };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("dblclick", () => { if (opts.reset != null) setVal(opts.reset, true); });
    cv.addEventListener("wheel", (e) => { e.preventDefault(); setVal(val + (e.deltaY < 0 ? step : -step) * (e.shiftKey ? 10 : 1), true); }, { passive: false });
    cv.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); setVal(val + step, true); }
      if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); setVal(val - step, true); }
    });
    draw();
    return wrap;
  }
  const pct = (v) => Math.round(v * 100) + "%";
  const hz = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v)) + "Hz";
  const secs = (v) => (v < 1 ? Math.round(v * 1000) + "ms" : v.toFixed(2) + "s");

  // ---------- synth editor ----------
  function synthTrack() { return trackById(ui.synthTrack); }
  function renderSynth() {
    const sel = $("synthTrackSelect"); sel.innerHTML = "";
    project.tracks.filter((t) => t.kind === "synth").forEach((t) => { const o = el("option", null, t.name); o.value = t.id; sel.appendChild(o); });
    if (ui.synthTrack) sel.value = ui.synthTrack;
    const ps = $("presetSelect"); ps.innerHTML = "";
    PRESETS.forEach((p, i) => { const o = el("option", null, p.name + (!p.free && !isPro() ? " · Pro" : "")); o.value = p.id; ps.appendChild(o); });
    const t = synthTrack();
    const ed = $("synthEditor"); ed.innerHTML = "";
    if (!t) { ed.appendChild(el("p", "hint", "Add a synth track in Arrange to edit its sound.")); return; }
    ps.value = t.preset;
    const sp = t.synth;
    const upd = (key) => (v) => { sp[key] = v; t.preset = t.preset; saveSoon(); };
    const waves = ["sine", "triangle", "sawtooth", "square"];
    const waveNames = { sine: "Sine", triangle: "Tri", sawtooth: "Saw", square: "Square" };
    const choice = (parent, label, key, options, names) => {
      const box = el("div", "choice");
      box.appendChild(el("span", "choice-label", label));
      options.forEach((o) => {
        const b = el("button", null, names ? names[o] : o); b.type = "button"; b.setAttribute("aria-pressed", String(sp[key] === o));
        b.addEventListener("click", () => { sp[key] = o; saveSoon(); box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); });
        box.appendChild(b);
      });
      parent.appendChild(box);
    };
    // oscillators
    const osc = el("div", "mod"); osc.appendChild(el("h4", null, "Oscillators"));
    choice(osc, "Oscillator 1", "osc1", waves, waveNames);
    choice(osc, "Oscillator 2", "osc2", waves, waveNames);
    choice(osc, "Sub oscillator", "subWave", ["sine", "triangle", "square"], waveNames);
    const ok = el("div", "knobs");
    ok.appendChild(makeKnob("Osc 1", sp.mix1, 0, 1, 0.01, pct, upd("mix1")));
    ok.appendChild(makeKnob("Osc 2", sp.mix2, 0, 1, 0.01, pct, upd("mix2")));
    ok.appendChild(makeKnob("Sub", sp.sub, 0, 1, 0.01, pct, upd("sub")));
    ok.appendChild(makeKnob("Detune", sp.detune, 0, 50, 1, (v) => v + " ct", upd("detune")));
    ok.appendChild(makeKnob("Osc2 Oct", sp.octave2, -2, 2, 1, (v) => (v > 0 ? "+" : "") + v, upd("octave2")));
    ok.appendChild(makeKnob("Osc2 Semi", sp.semi2, -12, 12, 1, (v) => (v > 0 ? "+" : "") + v, upd("semi2")));
    ok.appendChild(makeKnob("FM Depth", sp.fm, 0, 1, 0.01, pct, upd("fm"), { color: "#3ee6ff" }));
    ok.appendChild(makeKnob("FM Ratio", sp.fmRatio, 0.5, 8, 0.5, (v) => v + "×", upd("fmRatio"), { color: "#3ee6ff" }));
    ok.appendChild(makeKnob("Glide", sp.glide, 0, 0.5, 0.005, secs, upd("glide")));
    ok.appendChild(makeKnob("Level", sp.gain, 0, 1.2, 0.01, pct, upd("gain")));
    osc.appendChild(ok);
    ed.appendChild(osc);
    // filter
    const flt = el("div", "mod"); flt.appendChild(el("h4", null, "Filter"));
    choice(flt, "Mode", "filterType", ["lowpass", "highpass", "bandpass"], { lowpass: "Low-pass", highpass: "High-pass", bandpass: "Band-pass" });
    const fk = el("div", "knobs");
    fk.appendChild(makeKnob("Cutoff", sp.cutoff, 40, 16000, 10, hz, upd("cutoff"), { color: "#3ee6ff" }));
    fk.appendChild(makeKnob("Resonance", sp.resonance, 0.1, 24, 0.1, (v) => v.toFixed(1), upd("resonance"), { color: "#3ee6ff" }));
    fk.appendChild(makeKnob("Env Amt", sp.filterEnv, -1, 1, 0.01, (v) => Math.round(v * 100) + "%", upd("filterEnv"), { color: "#3ee6ff", bipolar: true }));
    fk.appendChild(makeKnob("Key Track", sp.keyTrack, 0, 1, 0.01, pct, upd("keyTrack"), { color: "#3ee6ff" }));
    flt.appendChild(fk);
    flt.appendChild(el("h4", null, "Filter envelope"));
    const fe = el("div", "knobs");
    fe.appendChild(makeKnob("Attack", sp.fA, 0.001, 3, 0.001, secs, upd("fA"), { color: "#9d7bff" }));
    fe.appendChild(makeKnob("Decay", sp.fD, 0.005, 3, 0.005, secs, upd("fD"), { color: "#9d7bff" }));
    fe.appendChild(makeKnob("Sustain", sp.fS, 0, 1, 0.01, pct, upd("fS"), { color: "#9d7bff" }));
    fe.appendChild(makeKnob("Release", sp.fR, 0.01, 4, 0.01, secs, upd("fR"), { color: "#9d7bff" }));
    flt.appendChild(fe);
    ed.appendChild(flt);
    // amp env
    const amp = el("div", "mod"); amp.appendChild(el("h4", null, "Amplitude envelope (ADSR)"));
    const ak = el("div", "knobs");
    ak.appendChild(makeKnob("Attack", sp.ampA, 0.001, 3, 0.001, secs, upd("ampA"), { color: "#5dffb0" }));
    ak.appendChild(makeKnob("Decay", sp.ampD, 0.005, 3, 0.005, secs, upd("ampD"), { color: "#5dffb0" }));
    ak.appendChild(makeKnob("Sustain", sp.ampS, 0, 1, 0.01, pct, upd("ampS"), { color: "#5dffb0" }));
    ak.appendChild(makeKnob("Release", sp.ampR, 0.01, 5, 0.01, secs, upd("ampR"), { color: "#5dffb0" }));
    amp.appendChild(ak);
    amp.appendChild(el("canvas", "env-preview")).style.cssText = "width:100%;height:70px;margin-top:8px;background:#05040c;border-radius:8px";
    ed.appendChild(amp);
    // LFO
    const lfo = el("div", "mod"); lfo.appendChild(el("h4", null, "LFO"));
    choice(lfo, "Target", "lfoTarget", ["filter", "pitch", "amp"], { filter: "Filter", pitch: "Pitch", amp: "Amplitude" });
    choice(lfo, "Wave", "lfoWave", ["sine", "triangle", "square", "sawtooth"], waveNames);
    const lk = el("div", "knobs");
    lk.appendChild(makeKnob("Rate", sp.lfoRate, 0.05, 20, 0.05, (v) => v.toFixed(2) + "Hz", upd("lfoRate"), { color: "#ffc857" }));
    lk.appendChild(makeKnob("Depth", sp.lfoDepth, 0, 1, 0.01, pct, upd("lfoDepth"), { color: "#ffc857" }));
    lfo.appendChild(lk);
    ed.appendChild(lfo);
    drawEnvPreview(sp);
  }
  function drawEnvPreview(sp) {
    const c = document.querySelector(".env-preview"); if (!c) return;
    const w = c.clientWidth || 240, h = 70; const dpr = window.devicePixelRatio || 1;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const total = sp.ampA + sp.ampD + 0.6 + sp.ampR;
    const X = (t) => 6 + (t / total) * (w - 12), Y = (v) => h - 6 - v * (h - 12);
    ctx.strokeStyle = "#5dffb0"; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(sp.ampA), Y(1)); ctx.lineTo(X(sp.ampA + sp.ampD), Y(sp.ampS));
    ctx.lineTo(X(sp.ampA + sp.ampD + 0.6), Y(sp.ampS)); ctx.lineTo(X(total), Y(0)); ctx.stroke();
  }
  function applyPreset(id) {
    const p = presetById(id);
    if (!p.free && !isPro()) { openPaywall(p.name + " preset"); renderSynth(); return; }
    const t = synthTrack(); if (!t) return;
    t.preset = p.id; t.synth = clone(p.p); saveSoon(); renderSynth();
    auditionOn(t, 60, 0.85); setTimeout(() => auditionOff(t, 60), 500);
  }

  // ---------- mixer ----------
  function renderMixer() {
    const box = $("mixerStrips"); box.innerHTML = "";
    project.tracks.forEach((t) => {
      const s = el("div", "strip"); s.style.setProperty("--c", t.color); s.dataset.track = t.id;
      s.appendChild(el("div", "sname", t.name));
      const ms = el("div", "ms");
      const m = el("button", "btn mini mute", "M"); m.type = "button"; m.setAttribute("aria-pressed", String(t.mute));
      m.addEventListener("click", () => { t.mute = !t.mute; syncTrackNodes(); saveSoon(); renderMixer(); });
      const so = el("button", "btn mini solo", "S"); so.type = "button"; so.setAttribute("aria-pressed", String(t.solo));
      so.addEventListener("click", () => { t.solo = !t.solo; syncTrackNodes(); saveSoon(); renderMixer(); });
      ms.appendChild(m); ms.appendChild(so); s.appendChild(ms);
      s.appendChild(makeKnob("Pan", t.pan, -1, 1, 0.01, (v) => (Math.abs(v) < 0.01 ? "C" : v < 0 ? "L" + Math.round(-v * 100) : "R" + Math.round(v * 100)), (v) => { t.pan = v; syncTrackNodes(); saveSoon(); }, { bipolar: true, reset: 0, color: t.color }));
      const fr = el("div", "fader-row");
      const f = el("input"); f.type = "range"; f.min = "0"; f.max = "1"; f.step = "0.01"; f.value = String(t.volume); f.setAttribute("aria-label", t.name + " volume");
      f.addEventListener("input", () => { t.volume = +f.value; syncTrackNodes(); saveSoon(); });
      const meter = el("div", "meter"); meter.appendChild(el("i"));
      fr.appendChild(f); fr.appendChild(meter); s.appendChild(fr);
      [["Reverb", "sendRev"], ["Delay", "sendDly"]].forEach(([lab, key]) => {
        const l = el("label", "snd", lab);
        const r = el("input"); r.type = "range"; r.min = "0"; r.max = "1"; r.step = "0.01"; r.value = String(t[key]); r.setAttribute("aria-label", t.name + " " + lab + " send");
        r.addEventListener("input", () => { t[key] = +r.value; syncTrackNodes(); saveSoon(); });
        l.appendChild(r); s.appendChild(l);
      });
      box.appendChild(s);
    });
    const ms = el("div", "strip master"); ms.style.setProperty("--c", "#ffffff");
    ms.appendChild(el("div", "sname", "Master"));
    const fr = el("div", "fader-row");
    const f = el("input"); f.type = "range"; f.min = "0"; f.max = "1"; f.step = "0.01"; f.value = String(project.master); f.setAttribute("aria-label", "Master volume");
    f.addEventListener("input", () => { project.master = +f.value; if (Engine.graph) Engine.graph.masterGain.gain.setTargetAtTime(project.master, Engine.ctx.currentTime, 0.02); saveSoon(); });
    const meter = el("div", "meter"); meter.id = "masterMeter"; meter.appendChild(el("i"));
    fr.appendChild(f); fr.appendChild(meter); ms.appendChild(fr);
    box.appendChild(ms);
  }

  // ---------- FX ----------
  const FX_DEFS = [
    { id: "reverb", name: "Algorithmic Reverb", free: true, params: [["Mix", "mix", 0, 1, 0.01, pct], ["Size", "size", 0.3, 6, 0.1, (v) => v.toFixed(1) + "s"], ["Decay", "decay", 0.5, 8, 0.1, (v) => v.toFixed(1)]] },
    { id: "delay", name: "Ping-Pong Delay", free: true, params: [["Mix", "mix", 0, 1, 0.01, pct], ["Feedback", "feedback", 0, 0.9, 0.01, pct]], choice: ["time", ["1/4", "3/16", "1/8", "1/8T", "1/16"]] },
    { id: "chorus", name: "Chorus", params: [["Mix", "mix", 0, 1, 0.01, pct], ["Rate", "rate", 0.05, 5, 0.05, (v) => v.toFixed(2) + "Hz"], ["Depth", "depth", 0.0005, 0.012, 0.0005, (v) => (v * 1000).toFixed(1) + "ms"]] },
    { id: "phaser", name: "Phaser", params: [["Mix", "mix", 0, 1, 0.01, pct], ["Rate", "rate", 0.05, 4, 0.05, (v) => v.toFixed(2) + "Hz"], ["Depth", "depth", 100, 3000, 50, hz]] },
    { id: "crush", name: "Bitcrusher / Drive", params: [["Mix", "mix", 0, 1, 0.01, pct], ["Bits", "bits", 2, 16, 1, (v) => v + " bit"], ["Drive", "drive", 0, 1, 0.01, pct]] },
    { id: "eq", name: "3-Band EQ", params: [["Low", "low", -15, 15, 0.5, (v) => (v > 0 ? "+" : "") + v + "dB"], ["Mid", "mid", -15, 15, 0.5, (v) => (v > 0 ? "+" : "") + v + "dB"], ["High", "high", -15, 15, 0.5, (v) => (v > 0 ? "+" : "") + v + "dB"]] },
    { id: "limiter", name: "Master Limiter", params: [["Threshold", "threshold", -30, 0, 0.5, (v) => v + "dB"], ["Ratio", "ratio", 1, 20, 1, (v) => v + ":1"]] },
  ];
  function applyFx() { if (Engine.graph) applyFxToGraph(Engine.ctx, Engine.graph, project); saveSoon(); }
  function renderFx() {
    const rack = $("fxRack"); rack.innerHTML = "";
    FX_DEFS.forEach((d) => {
      const fx = project.fx[d.id];
      const locked = !d.free && !isPro();
      const u = el("div", "fx-unit" + (locked ? " locked" : ""));
      const head = el("div", "fx-head");
      const title = el("h4", null, d.name + " ");
      if (locked) title.appendChild(el("span", "pro-badge", "PRO"));
      head.appendChild(title);
      const on = el("button", "btn mini", fx.on ? "On" : "Off"); on.type = "button"; on.setAttribute("aria-pressed", String(fx.on));
      on.addEventListener("click", () => { if (locked) return openPaywall(d.name); fx.on = !fx.on; applyFx(); renderFx(); });
      head.appendChild(on);
      u.appendChild(head);
      if (d.choice) {
        const box = el("div", "choice");
        box.appendChild(el("span", "choice-label", "Tempo sync"));
        d.choice[1].forEach((opt) => {
          const b = el("button", null, opt); b.type = "button"; b.setAttribute("aria-pressed", String(fx[d.choice[0]] === opt));
          b.addEventListener("click", () => { fx[d.choice[0]] = opt; applyFx(); renderFx(); });
          box.appendChild(b);
        });
        u.appendChild(box);
      }
      const kn = el("div", "knobs");
      d.params.forEach(([label, key, min, max, step, fmt]) => {
        kn.appendChild(makeKnob(label, fx[key], min, max, step, fmt, (v) => { if (locked) { openPaywall(d.name); renderFx(); return; } fx[key] = v; applyFx(); }, { color: "#3ee6ff", bipolar: min < 0 }));
      });
      u.appendChild(kn);
      if (locked) { const ov = el("button", "btn", "Unlock with Pro"); ov.type = "button"; ov.addEventListener("click", () => openPaywall(d.name)); u.appendChild(ov); }
      rack.appendChild(u);
    });
    document.querySelectorAll("#scopeModeSeg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === ui.scopeMode)));
  }

  // ---------- keyboard ----------
  const KEYMAP = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16 };
  const CHORDS = { off: [0], maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], sus4: [0, 5, 7], fifth: [0, 7] };
  function keysTrack() { return trackById(ui.keysTrack); }
  function renderKeys() {
    const sel = $("keysTrackSelect"); sel.innerHTML = "";
    project.tracks.forEach((t) => { const o = el("option", null, t.name); o.value = t.id; sel.appendChild(o); });
    if (ui.keysTrack) sel.value = ui.keysTrack;
    $("octOut").textContent = String(ui.octave);
    $("chordSelect").value = ui.chord;
    $("keysRecord").checked = ui.record;
    const kb = $("keyboard"); kb.innerHTML = "";
    const start = (ui.octave + 1) * 12;
    const count = 25;
    let whiteIdx = 0;
    const whiteW = 44;
    const whites = [];
    for (let i = 0; i < count; i++) { const m = start + i; if (!isBlack(m)) whites.push(m); }
    kb.style.width = whites.length * whiteW + "px";
    const keyLabel = {};
    Object.keys(KEYMAP).forEach((code) => { keyLabel[start + KEYMAP[code]] = code.replace("Key", "").replace("Semicolon", ";"); });
    for (let i = 0; i < count; i++) {
      const m = start + i;
      if (isBlack(m)) continue;
      const k = el("div", "pkey white", keyLabel[m] || ""); k.dataset.midi = String(m); k.style.left = whiteIdx * whiteW + "px";
      kb.appendChild(k); whiteIdx++;
    }
    whiteIdx = 0;
    for (let i = 0; i < count; i++) {
      const m = start + i;
      if (!isBlack(m)) { whiteIdx++; continue; }
      const k = el("div", "pkey black", keyLabel[m] || ""); k.dataset.midi = String(m);
      k.style.left = whiteIdx * whiteW - 14 + "px";
      kb.appendChild(k);
    }
  }
  const pointerNotes = {};
  function chordNotes(m) { return (CHORDS[ui.chord] || [0]).map((iv) => m + iv); }
  function pressKey(m, vel) {
    const t = keysTrack(); if (!t) return;
    const ns = t.kind === "drums" ? [m] : chordNotes(m);
    ns.forEach((n) => auditionOn(t, t.kind === "drums" ? (m % DRUMS.length) : n, vel));
    document.querySelectorAll('.pkey[data-midi="' + m + '"]').forEach((k) => k.classList.add("down"));
  }
  function releaseKey(m) {
    const t = keysTrack(); if (!t) return;
    const ns = t.kind === "drums" ? [] : chordNotes(m);
    ns.forEach((n) => auditionOff(t, n));
    document.querySelectorAll('.pkey[data-midi="' + m + '"]').forEach((k) => k.classList.remove("down"));
  }
  function bindKeyboard() {
    const kb = $("keyboard");
    kb.addEventListener("pointerdown", (e) => {
      const k = e.target.closest(".pkey"); if (!k) return;
      e.preventDefault();
      const m = +k.dataset.midi;
      pointerNotes[e.pointerId] = m;
      pressKey(m, e.pressure && e.pressure > 0 && e.pressure < 1 ? 0.4 + e.pressure * 0.6 : 0.85);
    });
    kb.addEventListener("pointermove", (e) => {
      if (!(e.pointerId in pointerNotes)) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const k = target && target.closest ? target.closest(".pkey") : null;
      if (!k) return;
      const m = +k.dataset.midi;
      if (m !== pointerNotes[e.pointerId]) { releaseKey(pointerNotes[e.pointerId]); pointerNotes[e.pointerId] = m; pressKey(m, 0.85); }
    });
    const up = (e) => { if (e.pointerId in pointerNotes) { releaseKey(pointerNotes[e.pointerId]); delete pointerNotes[e.pointerId]; } };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const down = {};
    window.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !(/INPUT|TEXTAREA/.test(tag) && !/^(range|checkbox|radio|button)$/.test(document.activeElement.type || ""))) {
        const k = e.key.toLowerCase();
        if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
        if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); return; }
      }
      if (/INPUT|SELECT|TEXTAREA/.test(tag) || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); return; }
      if (e.code === "KeyZ") { ui.octave = clamp(ui.octave - 1, 1, 6); if (ui.view === "keys") renderKeys(); return; }
      if (e.code === "KeyX") { ui.octave = clamp(ui.octave + 1, 1, 6); if (ui.view === "keys") renderKeys(); return; }
      if (e.code in KEYMAP) {
        if (ui.view !== "keys") setView("keys");
        const m = (ui.octave + 1) * 12 + KEYMAP[e.code];
        down[e.code] = m; pressKey(m, 0.85);
      }
      if ((e.key === "Delete" || e.key === "Backspace") && ui.view === "roll" && ui.selectedNote) {
        const P = rollPatternObj(); if (P && P.notes.includes(ui.selectedNote)) { P.notes.splice(P.notes.indexOf(ui.selectedNote), 1); ui.selectedNote = null; saveSoon(); drawRoll(); }
      }
    });
    window.addEventListener("keyup", (e) => { if (e.code in down) { releaseKey(down[e.code]); delete down[e.code]; } });
  }

  // ---------- animation ----------
  function drawPlayheads() {
    if (ui.view === "roll") drawRoll();
    else if (ui.view === "drums") {
      const t = drumTrack(); if (!t) return;
      const P = t.patterns[ui.drumPattern];
      const ph = playheadStepInPattern(t, P);
      $("drumGrid").querySelectorAll(".drum-step").forEach((c) => c.classList.toggle("playing", ph != null && +c.dataset.s === ph));
    } else if (ui.view === "arrange") {
      const cur = currentDisplay();
      const bar = cur ? cur.pos.bar : -1;
      $("arrangeGrid").querySelectorAll(".arr-head").forEach((h, i) => h.classList.toggle("current", i === bar));
    }
  }
  let lastPh = -1;
  function frame() {
    requestAnimationFrame(frame);
    const cur = currentDisplay();
    if (cur) {
      const spb = stepsPerBar();
      const bar = cur.pos.bar, beat = Math.floor(cur.pos.stepInBar / 4), six = cur.pos.stepInBar % 4;
      $("posDisplay").textContent = (bar + 1) + "." + (beat + 1) + "." + (six + 1);
      const el2 = (Engine.ctx.currentTime - Engine.startCtxTime);
      const mm = Math.floor(el2 / 60), ss = el2 % 60;
      $("timeDisplay").textContent = String(mm).padStart(2, "0") + ":" + ss.toFixed(1).padStart(4, "0");
      if (cur.step !== lastPh) { lastPh = cur.step; drawPlayheads(); }
    } else if (!Engine.playing && lastPh !== -1) { lastPh = -1; $("posDisplay").textContent = "1.1.1"; }
    // meters
    if (Engine.ctx && ui.view === "mixer") {
      project.tracks.forEach((t) => {
        const n = Engine.trackNodes[t.id]; if (!n) return;
        n.analyser.getFloatTimeDomainData(n.buf);
        let peak = 0; for (let i = 0; i < n.buf.length; i++) { const a = Math.abs(n.buf[i]); if (a > peak) peak = a; }
        const strip = document.querySelector('.strip[data-track="' + t.id + '"] .meter i');
        if (strip) strip.style.height = Math.min(100, Math.pow(peak, 0.6) * 100) + "%";
      });
    }
    if (ui.view === "fx") drawScope();
  }
  function drawScope() {
    const c = $("scopeCanvas"); const g = Engine.graph;
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#05040c"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, (h * i) / 4); ctx.lineTo(w, (h * i) / 4); ctx.stroke(); }
    if (!g || !g.analyser) { ctx.fillStyle = "#9d96c4"; ctx.font = "12px system-ui"; ctx.fillText("Press ▶ to start the audio engine", 12, 22); return; }
    const an = g.analyser;
    if (ui.scopeMode !== "scope") {
      const bins = an.frequencyBinCount; const fd = new Uint8Array(bins); an.getByteFrequencyData(fd);
      const bars = Math.min(96, Math.floor(w / 4));
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const idx = Math.floor(Math.pow(i / bars, 1.8) * bins * 0.8);
        const v = fd[idx] / 255;
        const bh = v * (h - 6);
        const grad = ctx.createLinearGradient(0, h, 0, h - bh);
        grad.addColorStop(0, "#3ee6ff"); grad.addColorStop(1, "#ff4fd8");
        ctx.fillStyle = grad; ctx.globalAlpha = ui.scopeMode === "both" ? 0.55 : 0.9;
        ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh);
      }
      ctx.globalAlpha = 1;
    }
    if (ui.scopeMode !== "spectrum") {
      const n = an.fftSize; const td = new Float32Array(n); an.getFloatTimeDomainData(td);
      // trigger on rising zero crossing
      let start = 0;
      for (let i = 1; i < n / 2; i++) { if (td[i - 1] <= 0 && td[i] > 0) { start = i; break; } }
      ctx.strokeStyle = "#5dffb0"; ctx.lineWidth = 2; ctx.beginPath();
      const span = Math.floor(n / 2);
      for (let i = 0; i < span; i++) {
        const x = (i / span) * w, y = h / 2 - td[start + i] * h * 0.45;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function scrollRollToNotes() {
    const P = rollPatternObj();
    const sc = $("rollScroll");
    let target = 60;
    if (P && P.notes.length) { const ps = P.notes.map((n) => n.p).sort((a, b) => a - b); target = ps[Math.floor(ps.length / 2)]; }
    const y = pitchY(target) - (sc.clientHeight - ROLL.velH) / 2;
    sc.scrollTop = Math.max(0, y);
    drawKeys();
  }

  // ---------- menus & dialogs ----------
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const safeName = (s) => (s || "song").replace(/[^a-z0-9\-_ ]/gi, "").trim().replace(/\s+/g, "-") || "song";

  function buildDemoModal() {
    const m = $("demoModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="demoTitle">Demo songs</h3><button class="icon-btn" type="button" data-close="demoModal" aria-label="Close">✕</button></div><div class="demo-list" id="demoList"></div>';
  }
  function renderDemoList() {
    const list = $("demoList"); list.innerHTML = "";
    DEMOS.forEach((d) => {
      const b = el("button", "demo-item"); b.type = "button"; b.dataset.demo = d.id;
      const txt = el("div"); txt.appendChild(el("b", null, d.name)); txt.appendChild(el("small", null, d.desc));
      b.appendChild(txt);
      if (!d.free && !isPro()) b.appendChild(el("span", "pro-badge", "PRO")); else b.appendChild(el("span", null, "›"));
      b.addEventListener("click", () => { if (!d.free && !isPro()) { closeModal("demoModal"); openPaywall(d.name + " demo"); return; } loadDemo(d.id); closeModal("demoModal"); });
      list.appendChild(b);
    });
    const nb = el("button", "demo-item"); nb.type = "button";
    const t2 = el("div"); t2.appendChild(el("b", null, "New empty project")); t2.appendChild(el("small", null, "Lead, bass and drum kit"));
    nb.appendChild(t2);
    nb.addEventListener("click", () => { setProject(newProject()); closeModal("demoModal"); toast("New project"); });
    list.appendChild(nb);
  }
  function setProject(p) {
    if (Engine.playing) stop();
    project = sanitizeProject(p);
    enforceFreeLimits();
    ui.rollTrack = ui.synthTrack = ui.drumTrack = ui.keysTrack = null;
    ui.selectedNote = null;
    syncTrackNodes();
    if (Engine.graph) applyFxToGraph(Engine.ctx, Engine.graph, project);
    save();
    resetHistory();
    renderAll();
  }
  function loadDemo(id) {
    const d = DEMOS.find((x) => x.id === id); if (!d) return false;
    setProject(buildDemo(id));
    toast("Loaded “" + d.name + "” — press ▶");
    return true;
  }

  function buildFileModal() {
    const m = $("fileModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="fileTitle">Project file</h3><button class="icon-btn" type="button" data-close="fileModal" aria-label="Close">✕</button></div>' +
      '<div class="stack"><button class="btn" id="saveJsonBtn" type="button">⤓ Save project (.json)</button>' +
      '<button class="btn" id="loadJsonBtn" type="button">⤒ Load project (.json)</button>' +
      '<input type="file" id="loadJsonInput" accept="application/json,.json" hidden>' +
      '<button class="btn" id="exportWavBtn2" type="button">♫ Export WAV audio</button></div>' +
      '<p class="muted small">Your project is also auto-saved in this browser.</p>';
    $("saveJsonBtn").addEventListener("click", () => { download(new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }), safeName(project.name) + ".synthlab.json"); toast("Project saved"); });
    $("loadJsonBtn").addEventListener("click", () => $("loadJsonInput").click());
    $("loadJsonInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { const p = JSON.parse(String(r.result)); if (!p || !Array.isArray(p.tracks)) throw new Error("bad"); setProject(p); closeModal("fileModal"); toast("Project loaded"); } catch (err) { toast("That file is not a SynthLab project"); } };
      r.readAsText(f);
      e.target.value = "";
    });
    $("exportWavBtn2").addEventListener("click", () => { closeModal("fileModal"); openExport(); });
  }

  let lastRender = null;
  function buildExportModal() {
    const m = $("exportModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="exportTitle">Export WAV</h3><button class="icon-btn" type="button" data-close="exportModal" aria-label="Close">✕</button></div>' +
      '<p class="muted" id="exportInfo"></p>' +
      '<div class="progress"><i id="exportProgress"></i></div>' +
      '<p id="exportStatus" class="small"></p>' +
      '<audio id="exportAudio" controls style="width:100%" hidden></audio>' +
      '<div class="info-actions"><button class="btn btn-accent" id="renderBtn" type="button">Render offline</button><button class="btn" id="downloadWavBtn" type="button" hidden>⤓ Download .wav</button></div>';
    $("renderBtn").addEventListener("click", doRender);
    $("downloadWavBtn").addEventListener("click", () => { if (lastRender) download(lastRender.blob, safeName(project.name) + ".wav"); });
  }
  function openExport() {
    if (!isPro()) { openPaywall("WAV export"); return; }
    const bars = project.mode === "song" ? project.songBars : project.loopBars;
    $("exportInfo").textContent = "Renders " + (project.mode === "song" ? "the song arrangement" : "the current patterns") + " (" + bars + (bars === 1 ? " bar" : " bars") + " + effect tail) offline into a 16-bit PCM stereo WAV at 44.1 kHz.";
    $("exportStatus").textContent = "";
    $("exportProgress").style.width = "0%";
    openModal("exportModal");
  }
  async function doRender() {
    if (!isPro()) { closeModal("exportModal"); openPaywall("WAV export"); return null; }
    $("renderBtn").disabled = true;
    $("exportStatus").textContent = "Rendering…";
    $("exportProgress").style.width = "30%";
    try {
      const res = await renderWav();
      lastRender = res;
      $("exportProgress").style.width = "100%";
      $("exportStatus").textContent = "Done: " + res.duration.toFixed(2) + " s · " + res.channels + " ch · " + res.sampleRate + " Hz · peak " + (20 * Math.log10(Math.max(res.peak, 1e-6))).toFixed(1) + " dBFS · " + Math.round(res.blob.size / 1024) + " KB";
      const au = $("exportAudio");
      if (au.src) URL.revokeObjectURL(au.src);
      au.src = URL.createObjectURL(res.blob); au.hidden = false;
      $("downloadWavBtn").hidden = false;
      return res;
    } catch (e) {
      $("exportStatus").textContent = "Render failed: " + (e && e.message ? e.message : e);
      return null;
    } finally { $("renderBtn").disabled = false; }
  }

  function buildSettingsModal() {
    const m = $("settingsModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="settingsTitle">Settings &amp; About</h3><button class="icon-btn" type="button" data-close="settingsModal" aria-label="Close">✕</button></div>' +
      '<div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>' +
      '<div class="info-row"><span>Auto-save</span><b>On (this browser)</b></div>' +
      '<div class="info-row"><span>Audio engine</span><b>Procedural Web Audio</b></div>' +
      '<div class="info-actions"><button class="btn" id="infoPro" type="button">SynthLab DAW Pro</button><button class="btn" id="infoRestore" type="button">Restore Purchases</button></div>' +
      '<p class="muted small">SynthLab DAW by Jonidge · A multi-track music studio that runs offline. Every sound is synthesized on your device; projects stay in your browser unless you export them.</p>' +
      '<p class="info-links"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>';
    $("infoPro").addEventListener("click", () => { closeModal("settingsModal"); openPaywall(); });
    $("infoRestore").addEventListener("click", () => window.JonidgeMonetization.restorePurchases());
  }

  // ---------- monetization ----------
  const PLANS = [
    { id: "monthly", name: "Monthly", price: "$2.99", period: "per month" },
    { id: "yearly", name: "Yearly", price: "$14.99", period: "per year", best: true },
    { id: "lifetime", name: "Lifetime", price: "$29.99", period: "one-time" },
  ];
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">SynthLab DAW Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock the full studio.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🎚</span><div><b>All 8 tracks</b><small>Free tier has ' + FREE_TRACKS + ' tracks</small></div></li>' +
      '<li><span>🎼</span><div><b>8-bar arrangements &amp; loops</b><small>Free tier loops up to ' + FREE_BARS + ' bars</small></div></li>' +
      '<li><span>🎹</span><div><b>All ' + PRESETS.length + ' synth presets &amp; full effects rack</b><small>Chorus, phaser, bitcrusher, EQ and limiter</small></div></li>' +
      '<li><span>⤓</span><div><b>Offline WAV export</b><small>16-bit stereo render of your song</small></div></li>' +
      '<li><span>🔒</span><div><b>Scale lock &amp; all demo songs</b><small>Stay in key while drawing notes</small></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b></div></li>' +
      '</ul>' +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      PLANS.map((p) => '<button type="button" class="plan' + (p.best ? " best" : "") + '" data-plan="' + p.id + '" role="radio" aria-checked="' + (p.best ? "true" : "false") + '">' + (p.best ? "<em>Best Value</em>" : "") + '<b>' + p.name + '</b><span class="price">' + p.price + '</span><small>' + p.period + '</small></button>').join("") +
      '</div>' +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a></p>';
    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) {
    $("payLead").textContent = reason ? reason + " is part of SynthLab DAW Pro." : "Unlock the full studio.";
    $("demoPro").checked = isPro();
    openModal("proModal");
  }
  function setPro(on, source) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
    enforceFreeLimits();
    applyProUI();
    saveSoon();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: proPreview, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    const pl = $("planLabel"); if (pl) pl.textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    renderAll();
  }
  function restore() {
    let stored = false;
    try { stored = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
    return isPro();
  }

  // ---------- events ----------
  function bind() {
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-close]"); if (b) closeModal(b.dataset.close); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); }); });

    $("playBtn").addEventListener("click", () => { ensureAudio(); togglePlay(); });
    $("stopBtn").addEventListener("click", () => { stop(); $("timeDisplay").textContent = "00:00.0"; });
    $("loopBtn").addEventListener("click", () => { project.loop = !project.loop; saveSoon(); renderTransport(); });
    $("metroBtn").addEventListener("click", () => { project.metronome = !project.metronome; ensureAudio(); saveSoon(); renderTransport(); });
    $("modeBtn").addEventListener("click", () => {
      project.mode = project.mode === "song" ? "pattern" : "song";
      if (Engine.playing) { stop(); }
      enforceFreeLimits(); saveSoon(); renderTransport(); renderView();
      toast(project.mode === "song" ? "Song mode: plays the arrangement" : "Pattern mode: loops the selected pattern");
    });
    $("bpmInput").addEventListener("change", (e) => { project.bpm = clamp(Math.round(+e.target.value || 120), 40, 240); e.target.value = String(project.bpm); if (Engine.graph) applyFxToGraph(Engine.ctx, Engine.graph, project); saveSoon(); });
    $("swingInput").addEventListener("input", (e) => { project.swing = clamp(+e.target.value, 0, 60); $("swingOut").textContent = project.swing + "%"; saveSoon(); });
    $("sigSelect").addEventListener("change", (e) => { project.beatsPerBar = +e.target.value === 3 ? 3 : 4; saveSoon(); renderView(); });
    $("loopBarsSelect").addEventListener("change", (e) => {
      const v = +e.target.value;
      if (v > FREE_BARS && !isPro()) { openPaywall("Loops longer than " + FREE_BARS + " bars"); renderTransport(); return; }
      project.loopBars = clamp(v, 1, MAX_BARS); enforceFreeLimits(); saveSoon(); renderTransport(); renderView();
    });
    $("loopStartDec").addEventListener("click", () => { project.loopStart = Math.max(0, project.loopStart - 1); saveSoon(); renderTransport(); renderView(); });
    $("loopStartInc").addEventListener("click", () => { project.loopStart = Math.min(Math.max(0, loopSpan() - project.loopBars), project.loopStart + 1); saveSoon(); renderTransport(); renderView(); });
    $("exportBtn").addEventListener("click", openExport);
    $("songName").addEventListener("change", (e) => { project.name = e.target.value.trim() || "Untitled"; saveSoon(); });

    $("demoBtn").addEventListener("click", () => { renderDemoList(); openModal("demoModal"); });
    $("fileBtn").addEventListener("click", () => openModal("fileModal"));
    $("settingsBtn").addEventListener("click", () => { $("planLabel").textContent = isPro() ? "Pro (preview)" : "Free"; openModal("settingsModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());

    // arrange
    $("addBarBtn").addEventListener("click", () => {
      if (project.songBars >= MAX_BARS) { toast("Maximum " + MAX_BARS + " bars"); return; }
      if (project.songBars >= FREE_BARS && !isPro()) { openPaywall("Arrangements longer than " + FREE_BARS + " bars"); return; }
      project.songBars++; project.tracks.forEach((t) => { if (!t.arrangement[project.songBars - 1]) t.arrangement[project.songBars - 1] = "A"; });
      saveSoon(); renderArrange();
    });
    $("removeBarBtn").addEventListener("click", () => { if (project.songBars <= 1) return; project.songBars--; enforceFreeLimits(); saveSoon(); renderArrange(); renderTransport(); });
    $("addTrackBtn").addEventListener("click", () => showTrackMenu());

    // roll
    $("rollTrackSelect").addEventListener("change", (e) => { ui.rollTrack = e.target.value; ui.selectedNote = null; resizeRoll(); drawRoll(); scrollRollToNotes(); });
    document.querySelectorAll("#rollToolSeg button").forEach((b) => b.addEventListener("click", () => { ui.tool = b.dataset.tool; renderRollHead(); }));
    $("snapSelect").addEventListener("change", (e) => { project.snap = +e.target.value; saveSoon(); });
    $("scaleSelect").addEventListener("change", (e) => { project.scale = e.target.value; saveSoon(); drawRoll(); drawKeys(); });
    $("rootSelect").addEventListener("change", (e) => { project.root = +e.target.value; saveSoon(); drawRoll(); drawKeys(); });
    $("scaleLock").addEventListener("change", (e) => {
      if (!isPro()) { e.target.checked = false; openPaywall("Scale lock"); return; }
      project.scaleLock = e.target.checked; saveSoon();
    });
    $("rollClearBtn").addEventListener("click", () => { const P = rollPatternObj(); if (P) { P.notes = []; ui.selectedNote = null; saveSoon(); drawRoll(); } });
    $("rollCopyBtn").addEventListener("click", () => {
      const t = rollTrack(); if (!t) return;
      const next = PATS[(PATS.indexOf(ui.rollPattern) + 1) % PATS.length];
      t.patterns[next] = clone(t.patterns[ui.rollPattern]);
      t.patterns[next].notes.forEach((n) => { n.id = uid(); });
      saveSoon(); toast("Copied pattern " + ui.rollPattern + " to " + next);
    });

    // drums
    $("drumTrackSelect").addEventListener("change", (e) => { ui.drumTrack = e.target.value; renderDrums(); });
    document.querySelectorAll("#drumLenSeg button").forEach((b) => b.addEventListener("click", () => { const t = drumTrack(); if (!t) return; t.patterns[ui.drumPattern].len = +b.dataset.len; saveSoon(); renderDrums(); }));
    $("drumClearBtn").addEventListener("click", () => { const t = drumTrack(); if (!t) return; t.patterns[ui.drumPattern].steps = DRUMS.map(() => new Array(32).fill(0)); saveSoon(); renderDrums(); });
    $("drumRandBtn").addEventListener("click", () => {
      const t = drumTrack(); if (!t) return;
      const P = t.patterns[ui.drumPattern];
      P.steps = DRUMS.map((_, r) => { const a = new Array(32).fill(0); for (let s = 0; s < 32; s++) { const prob = r === 0 ? (s % 4 === 0 ? 0.8 : 0.1) : r === 1 ? (s % 8 === 4 ? 0.9 : 0.05) : r === 2 ? 0.5 : 0.08; if (Math.random() < prob) a[s] = Math.random() < 0.25 ? 1 : 0.72; } return a; });
      saveSoon(); renderDrums();
    });

    // synth
    $("synthTrackSelect").addEventListener("change", (e) => { ui.synthTrack = e.target.value; renderSynth(); });
    $("presetSelect").addEventListener("change", (e) => applyPreset(e.target.value));
    $("presetAuditionBtn").addEventListener("click", () => { const t = synthTrack(); if (!t) return; auditionOn(t, 60, 0.85); setTimeout(() => auditionOff(t, 60), 600); });

    // fx
    document.querySelectorAll("#scopeModeSeg button").forEach((b) => b.addEventListener("click", () => { ui.scopeMode = b.dataset.mode; renderFx(); }));

    // keys
    $("keysTrackSelect").addEventListener("change", (e) => { ui.keysTrack = e.target.value; });
    $("octDown").addEventListener("click", () => { ui.octave = clamp(ui.octave - 1, 1, 6); renderKeys(); });
    $("octUp").addEventListener("click", () => { ui.octave = clamp(ui.octave + 1, 1, 6); renderKeys(); });
    $("chordSelect").addEventListener("change", (e) => { ui.chord = e.target.value; });
    $("keysRecord").addEventListener("change", (e) => { ui.record = e.target.checked; if (ui.record) toast("Recording keys into the playing pattern"); });

    // monetization
    let sel = "yearly";
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      sel = p.dataset.plan; selectedPlan = sel;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => window.JonidgeMonetization.onPurchase(selectedPlan));
    $("restoreBtn").addEventListener("click", () => window.JonidgeMonetization.restorePurchases());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });

    window.addEventListener("resize", () => { if (ui.view === "roll") { resizeRoll(); drawRoll(); } });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Engine.ctx && Engine.ctx.state === "suspended" && Engine.playing) Engine.ctx.resume().catch(() => {}); });
    window.addEventListener("pagehide", save);
  }

  function showTrackMenu() {
    if (project.tracks.length >= maxTracks()) { if (!isPro()) openPaywall("More than " + FREE_TRACKS + " tracks"); else toast("Maximum of " + MAX_TRACKS + " tracks"); return; }
    const layer = $("menuLayer"); layer.innerHTML = "";
    const menu = el("div", "menu");
    const r = $("addTrackBtn").getBoundingClientRect();
    KINDS.forEach((k) => { const b = el("button", null, k.name); b.type = "button"; b.addEventListener("click", () => { layer.innerHTML = ""; addTrack(k.id); }); menu.appendChild(b); });
    layer.appendChild(menu);
    const mw = menu.offsetWidth;
    menu.style.top = Math.min(window.innerHeight - menu.offsetHeight - 80, r.bottom + 4) + "px";
    menu.style.left = clamp(r.right - mw, 8, window.innerWidth - mw - 8) + "px";
    setTimeout(() => { document.addEventListener("pointerdown", function close(e) { if (!menu.contains(e.target)) { layer.innerHTML = ""; } document.removeEventListener("pointerdown", close); }); }, 0);
  }

  // ---------- init ----------
  loadInitial();
  buildMonetizationUI();
  buildDemoModal();
  buildFileModal();
  buildExportModal();
  buildSettingsModal();
  bind();
  bindRoll();
  bindDrums();
  bindKeyboard();
  applyProUI();
  setView("arrange");
  requestAnimationFrame(frame);

  window.JonidgeMonetization = {
    app: SLUG,
    isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    showPaywall: () => openPaywall(),
    restorePurchases: () => Promise.resolve({ pro: restore(), demo: true }),
    plans: PLANS.map((p) => ({ id: p.id, name: p.name, price: p.price })),
    onPurchase: (plan) => {
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    showAdBanner: () => { if (!isPro()) { $("adSlot").hidden = false; document.body.classList.add("has-ad"); } },
    hideAdBanner: () => { $("adSlot").hidden = true; document.body.classList.remove("has-ad"); },
  };
  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);
  resetHistory();

  window.SynthLab = {
    undo, redo,
    historyState: () => ({ undo: undoStack.length, redo: redoStack.length }),
    getProject: () => project,
    loadDemo,
    play, stop, togglePlay,
    isPlaying: () => Engine.playing,
    setView,
    addNote: (trackId, pattern, note) => {
      const t = trackById(trackId) || rollTrack(); if (!t || t.kind !== "synth") return null;
      const n = { id: uid(), p: note.p, s: note.s, l: note.l || 1, v: note.v || 0.8 };
      t.patterns[pattern || ui.rollPattern].notes.push(n); saveSoon(); if (ui.view === "roll") drawRoll();
      return n;
    },
    renderWav,
    audio: () => ({ ctx: Engine.ctx, graph: Engine.graph }),
    position: () => { const c = currentDisplay(); return c ? c.pos : null; },
  };
  /* Expansion bridge (used by expand.js) */
  window.SynthLab.api = {
    $, clamp, uid, clone, PATS, DRUMS, PRESETS, SCALES, DEMOS, FX_DEFS, MAX_BARS, FREE_BARS, MAX_TRACKS,
    project: () => project, ui, isPro, toast, save, saveSoon, renderAll, renderView, setProject, sanitizeProject,
    buildDemo, newProject, makeTrack, emptyPattern, presetById, patch, notes, drumSteps, chord, parsePitch, noteName,
    openModal, closeModal, openPaywall, el, download, renderWav, Engine, trackById, rollTrack, undo, redo,
    drawRoll, renderDrums, renderSynth, applyFx, ensureAudio
  };
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
