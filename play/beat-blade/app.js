/* BeatBlade — synthesized multi-track rhythm slicer. Self-contained. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

const KEY = "beatblade.v1", PRO_KEY = "beatblade.proPreview";
let save = { music: 0.8, sfx: 0.8, cal: 0, speed: 1, diff: "easy", song: "neon", scores: {}, mod: "none" };
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) {}
let proPreview = false; try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- songs ---------------- */
// Each song: bpm, root midi, scale, chord progression (scale degrees), patterns. All original compositions.
const SONGS = [
  { id: "neon", name: "Neon Skyline", pro: false, bpm: 104, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], style: "synthwave", colors: ["#ff3fa4", "#3df0ff"], level: 1 },
  { id: "chrome", name: "Chrome Horizon", pro: false, bpm: 116, root: 55, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 3, 5, 4], style: "drive", colors: ["#ff9a3c", "#ffe14d"], level: 2 },
  { id: "laser", name: "Laser Arcade", pro: false, bpm: 128, root: 52, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 6, 5, 6], style: "arcade", colors: ["#7dff6b", "#3df0ff"], level: 3 },
  { id: "midnight", name: "Midnight Circuit", pro: true, bpm: 122, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 5, 2, 6], style: "synthwave", colors: ["#9b6bff", "#ff3fa4"], level: 4 },
  { id: "solar", name: "Solar Flare", pro: true, bpm: 140, root: 53, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], style: "arcade", colors: ["#ffe14d", "#ff5a3c"], level: 5 },
  { id: "velvet", name: "Velvet Static", pro: true, bpm: 150, root: 48, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 4], style: "drive", colors: ["#ff3f6b", "#b13dff"], level: 6 },
  { id: "glass", name: "Glass Parade", pro: false, bpm: 100, root: 59, scale: [0,2,4,5,7,9,11], prog: [0,3,4,5], style: "synthwave", colors: ["#7df9ff", "#ffb3f0"], level: 1 },
  { id: "copper", name: "Copper Dawn", pro: false, bpm: 108, root: 53, scale: [0,2,3,5,7,8,10], prog: [0,5,3,6], style: "drive", colors: ["#ffb067", "#ffe0a3"], level: 2 },
  { id: "tide", name: "Tide Runner", pro: false, bpm: 112, root: 57, scale: [0,2,3,5,7,9,10], prog: [0,4,5,3], style: "arcade", colors: ["#4dd2ff", "#b8ffe8"], level: 2 },
  { id: "ember", name: "Ember Steps", pro: true, bpm: 118, root: 50, scale: [0,2,3,5,7,8,11], prog: [0,6,3,4], style: "synthwave", colors: ["#ff6b3c", "#ffd166"], level: 3 },
  { id: "lunar", name: "Lunar Drift", pro: true, bpm: 110, root: 55, scale: [0,2,4,5,7,9,10], prog: [0,5,1,4], style: "synthwave", colors: ["#c8d4ff", "#8f7dff"], level: 3 },
  { id: "pixel", name: "Pixel Parade", pro: true, bpm: 126, root: 52, scale: [0,2,3,5,7,8,10], prog: [0,3,6,4], style: "arcade", colors: ["#7dff6b", "#ffe14d"], level: 3 },
  { id: "storm", name: "Storm Signal", pro: true, bpm: 132, root: 48, scale: [0,1,3,5,7,8,10], prog: [0,1,5,6], style: "drive", colors: ["#9bb7ff", "#ffffff"], level: 4 },
  { id: "amber", name: "Amber Circuit", pro: true, bpm: 120, root: 57, scale: [0,2,4,5,7,9,11], prog: [0,4,3,5], style: "drive", colors: ["#ffcc55", "#ff7a3c"], level: 4 },
  { id: "frost", name: "Frost Parade", pro: true, bpm: 114, root: 60, scale: [0,2,3,5,7,8,10], prog: [0,5,3,4], style: "synthwave", colors: ["#b8f4ff", "#ffffff"], level: 3 },
  { id: "violet", name: "Violet Avenue", pro: true, bpm: 124, root: 53, scale: [0,2,3,5,7,9,10], prog: [0,3,5,4], style: "synthwave", colors: ["#c58af9", "#ff7ad9"], level: 4 },
  { id: "cobalt", name: "Cobalt Rush", pro: true, bpm: 136, root: 50, scale: [0,2,4,5,7,9,11], prog: [0,6,5,3], style: "arcade", colors: ["#3d7bff", "#7df9ff"], level: 5 },
  { id: "sable", name: "Sable Groove", pro: true, bpm: 106, root: 46, scale: [0,2,3,5,7,8,10], prog: [0,5,6,4], style: "drive", colors: ["#d0b090", "#ff9a6b"], level: 3 },
  { id: "ivory", name: "Ivory Pulse", pro: true, bpm: 130, root: 62, scale: [0,2,4,5,7,9,11], prog: [0,4,5,6], style: "arcade", colors: ["#fff4d6", "#ffb3c7"], level: 4 },
  { id: "crimson", name: "Crimson Lane", pro: true, bpm: 142, root: 48, scale: [0,1,3,5,7,8,11], prog: [0,1,4,5], style: "drive", colors: ["#ff3f6b", "#ffb347"], level: 5 },
  { id: "meadow", name: "Meadow Lights", pro: true, bpm: 102, root: 55, scale: [0,2,4,5,7,9,11], prog: [0,3,4,0], style: "synthwave", colors: ["#9dffb0", "#ffe58a"], level: 2 },
  { id: "orbit2", name: "Orbit Lanterns", pro: true, bpm: 134, root: 52, scale: [0,2,3,5,7,8,10], prog: [0,6,3,5], style: "arcade", colors: ["#8f7dff", "#3df0ff"], level: 5 },
  { id: "harbor", name: "Harbor Neon", pro: true, bpm: 116, root: 57, scale: [0,2,3,5,7,9,10], prog: [0,5,2,4], style: "synthwave", colors: ["#3df0ff", "#ff9a3c"], level: 3 },
  { id: "quartz", name: "Quartz Drive", pro: true, bpm: 146, root: 50, scale: [0,2,4,5,7,9,10], prog: [0,4,6,5], style: "drive", colors: ["#e0c8ff", "#7df9ff"], level: 6 },
  { id: "cinder", name: "Cinder Parade", pro: true, bpm: 138, root: 53, scale: [0,1,3,5,7,8,10], prog: [0,5,1,6], style: "arcade", colors: ["#ff7a3c", "#ffe14d"], level: 5 },
  { id: "silver", name: "Silver Comet", pro: true, bpm: 128, root: 59, scale: [0,2,3,5,7,8,11], prog: [0,3,5,6], style: "synthwave", colors: ["#e8ecff", "#9b6bff"], level: 4 },
  { id: "tropic", name: "Tropic Circuit", pro: true, bpm: 122, root: 55, scale: [0,2,4,5,7,9,11], prog: [0,4,3,6], style: "arcade", colors: ["#7dffb0", "#ffe14d"], level: 4 },
  { id: "onyx", name: "Onyx Tempo", pro: true, bpm: 152, root: 47, scale: [0,1,3,5,7,8,10], prog: [0,1,6,4], style: "drive", colors: ["#b13dff", "#ff3fa4"], level: 6 },
  { id: "dawn", name: "Dawn Relay", pro: true, bpm: 98, root: 60, scale: [0,2,4,5,7,9,11], prog: [0,5,3,4], style: "synthwave", colors: ["#ffd6a5", "#ff8fab"], level: 1 },
  { id: "nova", name: "Nova Cascade", pro: true, bpm: 154, root: 52, scale: [0,2,3,5,7,9,10], prog: [0,6,4,5], style: "arcade", colors: ["#ff5ad9", "#3df0ff"], level: 6 }
];
const DIFFS = ["easy", "normal", "hard", "expert"];

const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function degree(song, d, oct = 0) { const n = song.scale.length; const o = Math.floor(d / n); return song.root + song.scale[((d % n) + n) % n] + 12 * (o + oct); }

// Build song arrangement: list of bars with section names
function arrangement(song) {
  const bars = [];
  const add = (sec, n) => { for (let i = 0; i < n; i++) bars.push(sec); };
  add("intro", 4); add("verse", 8); add("chorus", 8); add("verse", 8); add("chorus", 8); add("break", 4); add("chorus", 8); add("outro", 2);
  return bars;
}

/* ---------------- audio engine ---------------- */
const Audio = {
  ctx: null, music: null, sfx: null, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); return this.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    this.ctx = new AC();
    this.music = this.ctx.createGain(); this.sfx = this.ctx.createGain();
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
    this.music.connect(comp); this.sfx.connect(comp); comp.connect(this.ctx.destination);
    const n = this.ctx.sampleRate * 1.0; this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.applyVol();
    return this.ctx;
  },
  applyVol() { if (!this.ctx) return; this.music.gain.value = save.music * 0.9; this.sfx.gain.value = save.sfx; },
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); },
  kick(t) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); this.env(g, t, 0.004, 0.9, 0.32); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.36); },
  snare(t) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = this.ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1400; const g = this.ctx.createGain(); this.env(g, t, 0.003, 0.45, 0.18); s.connect(f); f.connect(g); g.connect(this.music); s.start(t); s.stop(t + 0.22);
    const o = this.ctx.createOscillator(), og = this.ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); this.env(og, t, 0.003, 0.3, 0.1); o.connect(og); og.connect(this.music); o.start(t); o.stop(t + 0.14); },
  hat(t, open) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = this.ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7500; const g = this.ctx.createGain(); this.env(g, t, 0.002, open ? 0.2 : 0.13, open ? 0.22 : 0.045); s.connect(f); f.connect(g); g.connect(this.music); s.start(t); s.stop(t + (open ? 0.26 : 0.07)); },
  bass(t, m, dur) { const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); o.type = "sawtooth"; o2.type = "square"; o.frequency.value = midiHz(m); o2.frequency.value = midiHz(m) * 0.5; f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + dur); f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008); g.gain.setValueAtTime(0.28, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.music); o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02); },
  arp(t, m, dur) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); o.type = "square"; o.frequency.value = midiHz(m); f.type = "lowpass"; f.frequency.value = 2600; this.env(g, t, 0.005, 0.09, dur); o.connect(f); f.connect(g); g.connect(this.music); o.start(t); o.stop(t + dur + 0.05); },
  lead(t, m, dur) { const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); o.type = "sawtooth"; o2.type = "sawtooth"; o.frequency.value = midiHz(m); o2.frequency.value = midiHz(m) * 1.006; f.type = "lowpass"; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(1200, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.02); g.gain.setValueAtTime(0.11, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.music); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1); },
  pad(t, ms, dur) { for (const m of ms) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = midiHz(m); f.type = "lowpass"; f.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.3); g.gain.setValueAtTime(0.045, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(g); g.connect(this.music); o.start(t); o.stop(t + dur + 0.05); } },
  hit(kind) { if (!this.ctx) return; const t = this.ctx.currentTime; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = kind === "miss" ? "sawtooth" : "triangle"; o.frequency.setValueAtTime(kind === "miss" ? 160 : kind === "perfect" ? 1760 : 1320, t); if (kind === "miss") o.frequency.exponentialRampToValueAtTime(70, t + 0.18); this.env(g, t, 0.003, kind === "miss" ? 0.18 : 0.22, kind === "miss" ? 0.18 : 0.07); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.25); },
  slash() { if (!this.ctx) return; const t = this.ctx.currentTime; const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.14); const g = this.ctx.createGain(); this.env(g, t, 0.004, 0.3, 0.14); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + 0.18); },
  fever() { if (!this.ctx) return; const t = this.ctx.currentTime; [660, 880, 1320].forEach((f, i) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = "square"; o.frequency.value = f; this.env(g, t + i * 0.07, 0.005, 0.15, 0.18); o.connect(g); g.connect(this.sfx); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.22); }); }
};

/* ---------------- chart + music timeline ---------------- */
function buildSong(song, diff) {
  const rng = mulberry32(song.bpm * 31 + song.root * 7 + DIFFS.indexOf(diff) * 101 + song.level);
  const beat = 60 / song.bpm, step = beat / 4; // 16th
  const bars = arrangement(song);
  const events = []; // music events {t, fn, args}
  const notes = [];
  const leadRiff = [];
  for (let i = 0; i < 16; i++) leadRiff.push(Math.floor(rng() * 8));
  let lane = 1;
  const diffLevel = DIFFS.indexOf(diff);
  bars.forEach((sec, bar) => {
    const t0 = 2.0 + bar * 4 * beat; // 2s lead-in
    const chord = song.prog[bar % song.prog.length];
    const chordNotes = [degree(song, chord, 0), degree(song, chord + 2, 0), degree(song, chord + 4, 0)];
    const drums = sec !== "intro" || bar >= 2;
    for (let s = 0; s < 16; s++) {
      const t = t0 + s * step;
      if (sec !== "outro" || s < 8) {
        // kick
        if (drums && sec !== "break") { if (song.style === "drive" ? s % 2 === 0 : s % 4 === 0) events.push({ t, type: "kick" }); if (song.style === "arcade" && s === 14 && bar % 2 === 1) events.push({ t, type: "kick" }); }
        if (sec === "break" && s === 0) events.push({ t, type: "kick" });
        // snare
        if (drums && (s === 4 || s === 12) && sec !== "break") events.push({ t, type: "snare" });
        // hats
        if (drums) { if (diffLevel >= 0 && (s % 2 === 0)) events.push({ t, type: "hat", open: s === 14 }); if (song.style !== "synthwave" && s % 2 === 1 && sec === "chorus") events.push({ t, type: "hat" }); }
        // bass
        if (sec !== "intro" && sec !== "break" || sec === "intro" && bar >= 2) {
          if (song.style === "synthwave" ? s % 2 === 0 : s % 2 === 1 || s % 4 === 0) { const m = degree(song, chord, -2) + (s === 14 && bar % 2 ? 12 : 0); events.push({ t, type: "bass", m, dur: step * (song.style === "synthwave" ? 1.8 : 0.9) }); }
        }
        // arp
        if (sec !== "outro") { const idx = (s + bar) % 3; const m = chordNotes[idx] + 12 + (s % 8 >= 4 ? 12 : 0); if (sec === "intro" || s % (song.style === "synthwave" ? 2 : 1) === 0) events.push({ t, type: "arp", m, dur: step * 1.6 }); }
        // lead
        if ((sec === "chorus" || sec === "verse" && bar % 2 === 1) && s % 2 === 0) { const d = leadRiff[(bar * 8 + s / 2) % 16]; if (d !== 7 || s % 4 === 0) events.push({ t, type: "lead", m: degree(song, chord + d, 1), dur: step * (s % 8 === 0 ? 3.5 : 1.8) }); }
      }
    }
    if (sec !== "outro") events.push({ t: t0, type: "pad", ms: chordNotes.map((m) => m + 12), dur: 4 * beat });

    // ---- chart ----
    if (sec === "outro") return;
    let grid; // steps where notes may appear
    if (diff === "easy") grid = sec === "intro" ? [0, 8] : [0, 4, 8, 12];
    else if (diff === "normal") grid = sec === "intro" ? [0, 8] : sec === "chorus" ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 4, 6, 8, 12, 14];
    else if (diff === "hard") grid = sec === "intro" ? [0, 4, 8, 12] : sec === "chorus" ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 2, 4, 6, 8, 10, 12, 14];
    else grid = sec === "intro" ? [0, 4, 8, 12] : sec === "break" ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15];
    let lastStep = -10;
    for (const s of grid) {
      let p = sec === "intro" ? 0.7 : sec === "break" ? 0.6 : 0.92;
      if (diff === "expert" && (s % 2 === 1)) p *= 0.55;
      if (rng() > p) continue;
      if (diff === "easy" && s - lastStep < 4 && lastStep >= 0) continue;
      lastStep = s;
      // lane movement: stepwise mostly
      const mv = rng();
      if (mv < 0.45) lane = clamp(lane + (rng() < 0.5 ? -1 : 1), 0, 3);
      else if (mv < 0.7) lane = Math.floor(rng() * 4);
      const note = { t: t0 + s * step, lane, type: "tap", dir: null, dur: 0, hit: false, missed: false, judged: null, holding: false, holdDone: false };
      const r = rng();
      if (diff !== "easy" && r < 0.14 && sec !== "intro") { note.type = "slash"; note.dir = diff === "expert" ? ["up", "down", "left", "right"][Math.floor(rng() * 4)] : "any"; }
      else if (diff === "easy" && r < 0.08 && sec !== "intro") { note.type = "slash"; note.dir = "any"; }
      if (r > 0.86 && sec !== "intro" && diff !== "easy" || r > 0.92 && diff === "easy") { note.type = "hold"; note.dur = beat * (diff === "expert" ? 1 : 2); }
      notes.push(note);
      // chords on expert chorus
      if (diff === "expert" && sec === "chorus" && s % 8 === 0 && rng() < 0.5) { const l2 = (lane + 2) % 4; notes.push(Object.assign({}, note, { lane: l2, type: "tap", dur: 0 })); }
      if (diff === "normal" && sec === "chorus" && s % 16 === 0 && rng() < 0.4) { notes.push(Object.assign({}, note, { lane: 3 - lane, type: "tap", dur: 0 })); }
    }
  });
  // mods
  if (isPro() && save.mod === "mirror") notes.forEach((n) => n.lane = 3 - n.lane);
  if (isPro() && save.mod === "random") { const r2 = mulberry32(99 + song.level); notes.forEach((n) => n.lane = Math.floor(r2() * 4)); }
  notes.sort((a, b) => a.t - b.t);
  const endT = 2.0 + bars.length * 4 * beat + 1.5;
  return { events: events.sort((a, b) => a.t - b.t), notes, endT, beat };
}

/* ---------------- game state ---------------- */
const G = {
  state: "menu", song: SONGS[0], diff: "easy", data: null, startTime: 0, pauseAt: 0, nextEvent: 0, score: 0, combo: 0, maxCombo: 0,
  counts: { perfect: 0, great: 0, good: 0, miss: 0 }, fever: 0, feverOn: false, feverEnd: 0, particles: [], judgements: [], laneFlash: [0, 0, 0, 0],
  pulses: [], held: [false, false, false, false], slashes: [], time: 0, schedTimer: 0
};
const WIN = { perfect: 0.05, great: 0.095, good: 0.145 };

function songTime() {
  if (!Audio.ctx) return 0;
  if (G.state === "paused") return G.pauseAt - G.startTime;
  return Audio.ctx.currentTime - G.startTime;
}
function judgeTime() { return songTime() - save.cal / 1000; }

function startSong(song, diff) {
  Audio.init(); if (!Audio.ctx) { toast("Audio is not supported in this browser"); return; }
  G.song = song; G.diff = diff; G.data = buildSong(song, diff);
  G.score = 0; G.combo = 0; G.maxCombo = 0; G.counts = { perfect: 0, great: 0, good: 0, miss: 0 }; G.fever = 0; G.feverOn = false;
  G.particles = []; G.judgements = []; G.slashes = []; G.nextEvent = 0; G.held = [false, false, false, false];
  G.startTime = Audio.ctx.currentTime + 0.15; G.state = "play";
  startScheduler();
  $("#hud").hidden = false; showScreen(null);
}
function startScheduler() {
  stopScheduler();
  G.schedTimer = setInterval(schedule, 25);
  schedule();
}
function stopScheduler() { if (G.schedTimer) { clearInterval(G.schedTimer); G.schedTimer = 0; } }
function schedule() {
  if (G.state !== "play" || !Audio.ctx) return;
  const now = Audio.ctx.currentTime;
  const horizon = now + 0.14;
  const ev = G.data.events;
  while (G.nextEvent < ev.length && G.startTime + ev[G.nextEvent].t < horizon) {
    const e = ev[G.nextEvent++]; const t = Math.max(now, G.startTime + e.t);
    switch (e.type) {
      case "kick": Audio.kick(t); G.pulses.push({ at: G.startTime + e.t, kind: "kick" }); break;
      case "snare": Audio.snare(t); break;
      case "hat": Audio.hat(t, e.open); break;
      case "bass": Audio.bass(t, e.m, e.dur); break;
      case "arp": Audio.arp(t, e.m, e.dur); break;
      case "lead": Audio.lead(t, e.m, e.dur); break;
      case "pad": Audio.pad(t, e.ms, e.dur); break;
    }
  }
}

/* ---------------- judging ---------------- */
function laneX(lane, z, L) { return L.cx + (lane - 1.5) * L.laneW * z; }
function addJudgement(text, color, lane) { G.judgements.push({ text, color, life: 0.6, lane }); }
function applyHit(n, dt, kind) {
  const a = Math.abs(dt);
  let j;
  if (kind === "holdtail") j = "great";
  else if (a <= WIN.perfect) j = "perfect"; else if (a <= WIN.great) j = "great"; else j = "good";
  n.hit = true; n.judged = j;
  G.counts[j]++;
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  const base = j === "perfect" ? 300 : j === "great" ? 200 : 100;
  const mult = 1 + Math.min(3, Math.floor(G.combo / 10)) * 0.25;
  G.score += Math.round(base * mult * (G.feverOn ? 2 : 1));
  if (!G.feverOn) { G.fever = Math.min(1, G.fever + (j === "perfect" ? 0.035 : 0.02)); if (G.fever >= 1) { G.feverOn = true; G.feverEnd = songTime() + 8; Audio.fever(); addJudgement("FEVER!", "#ffe14d", 1.5); } }
  addJudgement(j.toUpperCase(), j === "perfect" ? "#ffe14d" : j === "great" ? "#3df0ff" : "#9dffb0", n.lane);
  Audio.hit(j);
  burst(n.lane, n.type === "slash" ? "#ff7ad9" : "#bff8ff", n.type === "slash" ? 22 : 12);
  G.laneFlash[n.lane] = 1;
  if (n.type === "hold") { n.holding = true; }
}
function missNote(n) {
  if (n.hit || n.missed) return;
  n.missed = true; G.counts.miss++; G.combo = 0; G.fever = Math.max(0, G.fever - 0.12);
  addJudgement("MISS", "#ff5a6b", n.lane); Audio.hit("miss");
}
function burst(lane, color, n) {
  const L = layout(); const x = laneX(lane, 1, L), y = L.hitY;
  for (let i = 0; i < n; i++) { const a = rng2() * TAU, s = 80 + rng2() * 260; G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.45 + rng2() * 0.3, color, r: 2 + rng2() * 3 }); }
}
const rng2 = Math.random;

function pressLane(lane, dir) {
  if (G.state !== "play") return;
  G.held[lane] = true;
  const t = judgeTime();
  let best = null, bd = WIN.good + 0.0001;
  for (const n of G.data.notes) {
    if (n.lane !== lane || n.hit || n.missed) continue;
    const d = n.t - t;
    if (d > WIN.good + 0.05) break;
    if (Math.abs(d) < bd) {
      if (n.type === "slash") {
        const ok = n.dir === "any" ? !!dir : dir === n.dir;
        if (!ok) continue;
      }
      bd = Math.abs(d); best = n;
    }
  }
  if (best) { applyHit(best, best.t - t); if (best.type === "slash") { Audio.slash(); G.slashes.push({ lane, dir: dir || "any", life: 0.25 }); } }
  else G.laneFlash[lane] = Math.max(G.laneFlash[lane], 0.4);
}
function releaseLane(lane) {
  G.held[lane] = false;
  if (G.state !== "play") return;
  const t = judgeTime();
  for (const n of G.data.notes) {
    if (n.lane === lane && n.type === "hold" && n.holding && !n.holdDone) {
      if (t >= n.t + n.dur - WIN.good) { n.holdDone = true; G.score += 100 * (G.feverOn ? 2 : 1); burst(lane, "#ffe14d", 8); }
      else { n.holding = false; n.holdBroken = true; G.combo = 0; G.counts.miss++; addJudgement("MISS", "#ff5a6b", lane); }
    }
  }
}

/* ---------------- update ---------------- */
function update(dt) {
  G.time += dt;
  for (let i = G.particles.length - 1; i >= 0; i--) { const p = G.particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; if (p.life <= 0) G.particles.splice(i, 1); }
  for (let i = G.judgements.length - 1; i >= 0; i--) { G.judgements[i].life -= dt; if (G.judgements[i].life <= 0) G.judgements.splice(i, 1); }
  for (let i = G.slashes.length - 1; i >= 0; i--) { G.slashes[i].life -= dt; if (G.slashes[i].life <= 0) G.slashes.splice(i, 1); }
  for (let i = 0; i < 4; i++) G.laneFlash[i] = Math.max(0, G.laneFlash[i] - dt * 4);
  if (G.state !== "play") return;
  const t = judgeTime();
  for (const n of G.data.notes) {
    if (n.hit || n.missed) {
      if (n.type === "hold" && n.holding && !n.holdDone) {
        if (!G.held[n.lane]) { /* handled in release */ }
        if (t >= n.t + n.dur) { n.holdDone = true; n.holding = false; G.score += 150 * (G.feverOn ? 2 : 1); burst(n.lane, "#ffe14d", 10); }
        else if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) { G.score += 8; }
      }
      continue;
    }
    if (t - n.t > WIN.good) missNote(n);
  }
  if (G.feverOn) { G.fever = clamp((G.feverEnd - songTime()) / 8, 0, 1); if (songTime() >= G.feverEnd) { G.feverOn = false; G.fever = 0; } }
  if (songTime() > G.data.endT) finish();
  updateHud();
}
function finish() {
  G.state = "result"; stopScheduler();
  const c = G.counts; const total = c.perfect + c.great + c.good + c.miss;
  const acc = total ? (c.perfect + c.great * 0.7 + c.good * 0.4) / total : 0;
  const rank = acc >= 0.95 && c.miss === 0 ? "S+" : acc >= 0.9 ? "S" : acc >= 0.8 ? "A" : acc >= 0.65 ? "B" : acc >= 0.5 ? "C" : "D";
  const key = G.song.id + ":" + G.diff;
  const prev = save.scores[key];
  const isNew = !prev || G.score > prev.score;
  const order = ["D", "C", "B", "A", "S", "S+"];
  save.scores[key] = { score: Math.max(prev ? prev.score : 0, G.score), rank: prev && order.indexOf(prev.rank) > order.indexOf(rank) ? prev.rank : rank, acc: Math.max(prev ? prev.acc || 0 : 0, acc) };
  persist();
  $("#resSong").textContent = G.song.name + " · " + G.diff[0].toUpperCase() + G.diff.slice(1);
  $("#resRank").textContent = rank; $("#resScore").textContent = G.score.toLocaleString();
  $("#resNew").textContent = isNew ? "New best score!" : "Best " + save.scores[key].score.toLocaleString();
  $("#resPerfect").textContent = c.perfect; $("#resGreat").textContent = c.great; $("#resGood").textContent = c.good; $("#resMiss").textContent = c.miss;
  $("#resAcc").textContent = "Accuracy " + (acc * 100).toFixed(1) + "% · Max combo " + G.maxCombo + (total && c.miss === 0 ? " · FULL COMBO" : "");
  $("#hud").hidden = true; showScreen("resultScreen");
}
function updateHud() {
  $("#hudScore").textContent = G.score.toLocaleString();
  $("#hudSong").textContent = G.song.name;
  const c = G.counts; const total = c.perfect + c.great + c.good + c.miss;
  $("#hudAcc").textContent = (total ? ((c.perfect + c.great * 0.7 + c.good * 0.4) / total * 100).toFixed(1) : "100.0") + "% · " + G.combo + " combo";
}

/* ---------------- rendering ---------------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let view = { w: 1, h: 1, dpr: 1 };
function resize() { const st = $("#stage"); const w = st.clientWidth, h = st.clientHeight; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); view = { w, h, dpr }; }
window.addEventListener("resize", resize);
function layout() {
  const { w, h } = view;
  const portrait = h > w;
  const bottomW = Math.min(w * 0.96, portrait ? w * 0.98 : h * 0.9);
  return { cx: w / 2, hitY: h * (portrait ? 0.8 : 0.84), horizonY: h * (portrait ? 0.2 : 0.16), bottomW, laneW: bottomW / 4, topScale: 0.18, w, h };
}
const APPROACH = () => 1.7 / save.speed;
function zOf(dtToHit, L) { // dtToHit: seconds until hit
  const p = 1 - dtToHit / APPROACH(); // 0 at spawn, 1 at hit line
  return L.topScale + (1 - L.topScale) * p;
}
function yOf(z, L) { return L.horizonY + (L.hitY - L.horizonY) * ((z - L.topScale) / (1 - L.topScale)) * 1.0 * (0.55 + 0.45 * z) / (0.55 + 0.45) ; }

function draw() {
  const { w, h, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const song = G.song;
  // background synthwave
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#12062a"); g.addColorStop(0.45, "#3a0f5c"); g.addColorStop(1, "#0a0418");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const L = layout();
  // sun
  const sunY = L.horizonY - Math.min(w, h) * 0.02, sunR = Math.min(w, h) * 0.13;
  const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR); sg.addColorStop(0, "#ffe14d"); sg.addColorStop(1, "#ff3fa4");
  ctx.save(); ctx.beginPath(); ctx.arc(L.cx, sunY, sunR, 0, TAU); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(L.cx - sunR, sunY - sunR, sunR * 2, sunR * 2);
  ctx.fillStyle = "#2a0c4a"; for (let i = 0; i < 6; i++) { const yy = sunY + sunR * (0.1 + i * 0.15); ctx.fillRect(L.cx - sunR, yy, sunR * 2, 2 + i * 1.2); }
  ctx.restore();
  // grid floor
  ctx.strokeStyle = "rgba(255,63,164,.35)"; ctx.lineWidth = 1;
  const beatPhase = G.state === "play" || G.state === "paused" ? ((songTime() / (60 / song.bpm)) % 1) : (G.time % 0.6) / 0.6;
  for (let i = 0; i < 12; i++) { const p = ((i + beatPhase) / 12); const y = L.horizonY + (h - L.horizonY) * p * p; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(L.cx + i * w * 0.04, L.horizonY); ctx.lineTo(L.cx + i * w * 0.22, h); ctx.stroke(); }

  if (!(G.state === "play" || G.state === "paused")) { return; }
  // highway
  const topW = L.bottomW * L.topScale;
  const yTop = yOf(L.topScale, L), yBot = yOf(1.12, L);
  ctx.beginPath(); ctx.moveTo(L.cx - topW / 2, yTop); ctx.lineTo(L.cx + topW / 2, yTop); ctx.lineTo(L.cx + L.bottomW * 1.12 / 2, yBot); ctx.lineTo(L.cx - L.bottomW * 1.12 / 2, yBot); ctx.closePath();
  const hg = ctx.createLinearGradient(0, yTop, 0, yBot); hg.addColorStop(0, "rgba(20,8,40,.6)"); hg.addColorStop(1, G.feverOn ? "rgba(120,40,10,.85)" : "rgba(15,8,35,.88)");
  ctx.fillStyle = hg; ctx.fill();
  // lane flashes
  for (let i = 0; i < 4; i++) {
    if (G.laneFlash[i] <= 0 && !G.held[i]) continue;
    const a = Math.max(G.laneFlash[i], G.held[i] ? 0.25 : 0);
    ctx.beginPath();
    const e0 = i - 2, e1 = i - 1;
    ctx.moveTo(L.cx + e0 * topW / 4, yTop); ctx.lineTo(L.cx + e1 * topW / 4, yTop); ctx.lineTo(L.cx + e1 * L.bottomW * 1.12 / 4, yBot); ctx.lineTo(L.cx + e0 * L.bottomW * 1.12 / 4, yBot); ctx.closePath();
    ctx.fillStyle = "rgba(61,240,255," + (a * 0.25) + ")"; ctx.fill();
  }
  // lane dividers
  for (let i = 0; i <= 4; i++) { const e = i - 2; ctx.beginPath(); ctx.moveTo(L.cx + e * topW / 4, yTop); ctx.lineTo(L.cx + e * L.bottomW * 1.12 / 4, yBot); ctx.strokeStyle = i === 0 || i === 4 ? song.colors[0] : "rgba(255,255,255,.28)"; ctx.lineWidth = i === 0 || i === 4 ? 3 : 1.5; ctx.stroke(); }
  // beat lines
  const t = judgeTime();
  const beat = G.data.beat;
  const first = Math.floor((t) / beat) - 1;
  for (let b = first; b < first + 12; b++) {
    const dt = b * beat + 2.0 - t; if (dt < -0.2 || dt > APPROACH()) continue;
    const z = zOf(-dt + 0 , L); const zz = L.topScale + (1 - L.topScale) * (1 - dt / APPROACH());
    if (zz < L.topScale || zz > 1.1) continue;
    const y = yOf(zz, L); const hw = L.bottomW * zz / 2;
    ctx.beginPath(); ctx.moveTo(L.cx - hw, y); ctx.lineTo(L.cx + hw, y); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1; ctx.stroke();
  }
  // hit line receptors
  const hitY = yOf(1, L);
  ctx.beginPath(); ctx.moveTo(L.cx - L.bottomW / 2, hitY); ctx.lineTo(L.cx + L.bottomW / 2, hitY); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.shadowColor = song.colors[1]; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 4; i++) {
    const x = laneX(i, 1, L); const rw = L.laneW * 0.78, rh = Math.max(14, L.laneW * 0.2);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - rw / 2, hitY - rh / 2, rw, rh, rh / 2) : ctx.rect(x - rw / 2, hitY - rh / 2, rw, rh);
    ctx.strokeStyle = G.held[i] ? "#fff" : "rgba(255,255,255,.6)"; ctx.lineWidth = G.held[i] ? 3 : 2; ctx.fillStyle = G.held[i] ? "rgba(61,240,255,.35)" : "rgba(255,255,255,.06)"; ctx.fill(); ctx.stroke();
  }
  // notes
  const notes = G.data.notes;
  for (const n of notes) {
    const dt = n.t - t;
    if (dt > APPROACH() + 0.1) break;
    const endDt = n.type === "hold" ? n.t + n.dur - t : dt;
    if (endDt < -0.25) continue;
    if (n.missed && dt < -0.2 && n.type !== "hold") continue;
    if (n.hit && n.type !== "hold") continue;
    if (n.type === "hold" && n.hit && (n.holdDone || n.holdBroken) ) continue;
    const zA = clamp(L.topScale + (1 - L.topScale) * (1 - Math.max(dt, n.holding ? 0 : dt) / APPROACH()), L.topScale * 0.9, 1.15);
    let zHead = L.topScale + (1 - L.topScale) * (1 - dt / APPROACH());
    if (n.holding) zHead = 1;
    if (n.type === "hold") {
      const zTail = L.topScale + (1 - L.topScale) * (1 - (n.t + n.dur - t) / APPROACH());
      const za = clamp(zHead, L.topScale, 1.15), zb = clamp(zTail, L.topScale, 1.15);
      if (zb < za) {
        const xa = laneX(n.lane, za, L), xb = laneX(n.lane, zb, L);
        ctx.beginPath(); ctx.moveTo(xa - L.laneW * za * 0.22, yOf(za, L)); ctx.lineTo(xa + L.laneW * za * 0.22, yOf(za, L)); ctx.lineTo(xb + L.laneW * zb * 0.22, yOf(zb, L)); ctx.lineTo(xb - L.laneW * zb * 0.22, yOf(zb, L)); ctx.closePath();
        ctx.fillStyle = n.holding ? "rgba(255,225,77,.75)" : "rgba(61,240,255,.45)"; ctx.fill();
      }
    }
    if (zHead < L.topScale * 0.95 || zHead > 1.15) continue;
    const x = laneX(n.lane, zHead, L), y = yOf(zHead, L);
    const nw = L.laneW * zHead * 0.8, nh = Math.max(6, nw * 0.3);
    ctx.save();
    if (n.missed) ctx.globalAlpha = 0.35;
    ctx.shadowColor = n.type === "slash" ? "#ff7ad9" : n.type === "hold" ? "#ffe14d" : song.colors[1]; ctx.shadowBlur = 12;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - nw / 2, y - nh / 2, nw, nh, nh / 2); else ctx.rect(x - nw / 2, y - nh / 2, nw, nh);
    const col = n.type === "slash" ? "#ff3fa4" : n.type === "hold" ? "#ffe14d" : "#3df0ff";
    ctx.fillStyle = n.missed ? "#666" : col; ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillRect(x - nw / 2 + nh * 0.4, y - nh / 2 + nh * 0.18, nw - nh * 0.8, nh * 0.18);
    if (n.type === "slash") {
      ctx.fillStyle = "#fff"; ctx.font = "bold " + Math.round(nh * 1.1) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const arrow = n.dir === "any" ? "✦" : n.dir === "up" ? "↑" : n.dir === "down" ? "↓" : n.dir === "left" ? "←" : "→";
      ctx.fillText(arrow, x, y + 1);
    }
    ctx.restore();
  }
  // slashes
  for (const s of G.slashes) {
    const x = laneX(s.lane, 1, L); const a = s.life / 0.25;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.shadowColor = "#ff3fa4"; ctx.shadowBlur = 18;
    ctx.beginPath();
    if (s.dir === "up" || s.dir === "down" || s.dir === "any") { ctx.moveTo(x - 10, hitY + 50); ctx.lineTo(x + 10, hitY - 60); } else { ctx.moveTo(x - 60, hitY + (s.dir === "left" ? -14 : 14)); ctx.lineTo(x + 60, hitY + (s.dir === "left" ? 14 : -14)); }
    ctx.stroke(); ctx.restore();
  }
  // particles
  for (const p of G.particles) { ctx.globalAlpha = clamp(p.life * 2.2, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  // judgements
  for (const j of G.judgements) { ctx.globalAlpha = clamp(j.life * 2, 0, 1); ctx.fillStyle = j.color; ctx.font = "900 " + Math.round(Math.min(w, h) * 0.045) + "px system-ui"; ctx.textAlign = "center"; ctx.fillText(j.text, L.cx, hitY - 70 - (0.6 - j.life) * 30); }
  ctx.globalAlpha = 1;
  // combo
  if (G.combo >= 3) { ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "900 " + Math.round(Math.min(w, h) * 0.07) + "px system-ui"; ctx.fillText(String(G.combo), L.cx, L.horizonY + (hitY - L.horizonY) * 0.35); ctx.font = "bold 12px system-ui"; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillText("COMBO", L.cx, L.horizonY + (hitY - L.horizonY) * 0.35 + 18); }
  // fever meter
  const fw = Math.min(220, w * 0.5), fx = L.cx - fw / 2, fy = Math.min(h - 26, yOf(1.12, L) + (view.h > view.w ? 34 : 30));
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(fx, fy, fw, 12);
  ctx.fillStyle = G.feverOn ? "#ffe14d" : song.colors[0]; ctx.fillRect(fx, fy, fw * G.fever, 12);
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.strokeRect(fx, fy, fw, 12);
  ctx.fillStyle = "#fff"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(G.feverOn ? "FEVER ×2" : "FEVER", L.cx, fy - 4);
  // progress
  const prog = clamp(songTime() / G.data.endT, 0, 1); ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(0, h - 4, w, 4); ctx.fillStyle = song.colors[1]; ctx.fillRect(0, h - 4, w * prog, 4);
  // countdown
  if (songTime() < 2.0 && G.state === "play") { const left = Math.ceil(2.0 - songTime()); ctx.fillStyle = "#fff"; ctx.font = "900 48px system-ui"; ctx.textAlign = "center"; ctx.fillText(songTime() < 0 ? "READY" : String(Math.max(1, left)), L.cx, h * 0.5); }
  // key hints desktop
  if (!("ontouchstart" in window) && w > 700) { ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ["D", "F", "J", "K"].forEach((k, i) => ctx.fillText(k, laneX(i, 1.1, L), yOf(1.1, L) + 4)); }
}

/* ---------------- input ---------------- */
const laneKeys = { d: 0, f: 1, j: 2, k: 3 };
const keyState = {};
let arrowDir = null;
window.addEventListener("keydown", (e) => {
  if (e.target && e.target.tagName === "INPUT") return;
  Audio.init();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k.startsWith("Arrow")) { e.preventDefault(); arrowDir = k.slice(5).toLowerCase(); return; }
  if (k === "Escape" || k === "p") { if (G.state === "play") pause(); else if (G.state === "paused") resume(); return; }
  if (k === " " && G.state === "menu") { $("#playBtn").click(); return; }
  if (k in laneKeys) { e.preventDefault(); if (keyState[k]) return; keyState[k] = true; pressLane(laneKeys[k], arrowDir); }
});
window.addEventListener("keyup", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k.startsWith("Arrow")) { arrowDir = null; return; }
  if (k in laneKeys) { keyState[k] = false; releaseLane(laneKeys[k]); }
});
// touch / pointer on canvas
const touches = new Map();
function laneAtX(x, y) {
  const L = layout();
  // lane boundaries at this y using perspective
  const z = clamp((y - L.horizonY) / (L.hitY - L.horizonY), 0.2, 1.3);
  const zz = L.topScale + (1 - L.topScale) * z;
  const rel = (x - L.cx) / (L.laneW * Math.max(zz, 0.5));
  return clamp(Math.floor(rel + 2), 0, 3);
}
cv.addEventListener("pointerdown", (e) => {
  Audio.init();
  if (G.state !== "play") return;
  const lane = laneAtX(e.clientX, e.clientY);
  touches.set(e.pointerId, { lane, x0: e.clientX, y0: e.clientY, swiped: false, pressed: false });
  // press immediately for taps; slash notes need swipe: press handles tap notes, swipe handled on move
  const tc = touches.get(e.pointerId);
  // if a slash note is the candidate in window, wait briefly for swipe? Simpler: on pointerdown hit tap/hold notes only; swipe hits slash.
  pressLaneTapOnly(lane);
  tc.pressed = true;
  cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
});
function pressLaneTapOnly(lane) {
  if (G.state !== "play") return;
  G.held[lane] = true;
  const t = judgeTime();
  let best = null, bd = WIN.good + 0.0001;
  for (const n of G.data.notes) {
    if (n.lane !== lane || n.hit || n.missed) continue;
    const d = n.t - t; if (d > WIN.good + 0.05) break;
    if (n.type === "slash") continue;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = n; }
  }
  if (best) applyHit(best, best.t - t); else G.laneFlash[lane] = Math.max(G.laneFlash[lane], 0.4);
}
cv.addEventListener("pointermove", (e) => {
  const tc = touches.get(e.pointerId); if (!tc || tc.swiped || G.state !== "play") return;
  const dx = e.clientX - tc.x0, dy = e.clientY - tc.y0;
  if (Math.hypot(dx, dy) > 28) {
    tc.swiped = true;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    const lane = laneAtX(e.clientX, e.clientY);
    slashLane(tc.lane, dir); if (lane !== tc.lane) slashLane(lane, dir);
  } else {
    const lane = laneAtX(e.clientX, e.clientY);
    if (lane !== tc.lane && Math.abs(dx) > 20) { // slide to another lane: hold continuity
      releaseLane(tc.lane); tc.lane = lane; pressLaneTapOnly(lane);
    }
  }
});
function slashLane(lane, dir) {
  const t = judgeTime();
  let best = null, bd = WIN.good + 0.03;
  for (const n of G.data.notes) {
    if (n.lane !== lane || n.hit || n.missed || n.type !== "slash") continue;
    const d = n.t - t; if (d > WIN.good + 0.08) break;
    if (n.dir !== "any" && n.dir !== dir) continue;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = n; }
  }
  if (best) { applyHit(best, best.t - t); Audio.slash(); G.slashes.push({ lane, dir, life: 0.25 }); }
}
function endTouch(e) { const tc = touches.get(e.pointerId); if (!tc) return; touches.delete(e.pointerId); let still = false; touches.forEach((q) => { if (q.lane === tc.lane) still = true; }); if (!still) releaseLane(tc.lane); }
cv.addEventListener("pointerup", endTouch);
cv.addEventListener("pointercancel", endTouch);
window.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------------- screens ---------------- */
const screens = ["menuScreen", "pauseScreen", "resultScreen", "settingsScreen"];
function showScreen(id) { screens.forEach((s) => $("#" + s).hidden = s !== id); if (id) $("#hud").hidden = true; else $("#hud").hidden = G.state !== "play"; }
function pause() {
  if (G.state !== "play") return;
  G.pauseAt = Audio.ctx.currentTime; G.state = "paused"; stopScheduler();
  if (Audio.ctx.suspend) Audio.ctx.suspend().catch(() => {});
  G.held = [false, false, false, false];
  showScreen("pauseScreen");
}
function resume() {
  if (G.state !== "paused") return;
  const go = () => { const delta = Audio.ctx.currentTime - G.pauseAt; G.startTime += delta; G.state = "play"; startScheduler(); showScreen(null); };
  if (Audio.ctx.resume) Audio.ctx.resume().then(go).catch(go); else go();
}
function quit() { stopScheduler(); G.state = "menu"; if (Audio.ctx && Audio.ctx.state === "suspended") Audio.ctx.resume().catch(() => {}); buildSongs(); showScreen("menuScreen"); }

const RANK_ORDER = ["D", "C", "B", "A", "S", "S+"];
function buildSongs() {
  const box = $("#songList"); box.innerHTML = "";
  $$("#diffSel button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.diff === G.diff)));
  $("#modSel").hidden = !isPro(); $$("#modSel button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mod === (save.mod || "none"))));
  for (const s of SONGS) {
    const b = document.createElement("button"); b.type = "button"; b.className = "song"; b.dataset.id = s.id;
    b.setAttribute("aria-pressed", String(G.song.id === s.id));
    const sc = save.scores[s.id + ":" + G.diff];
    const locked = s.pro && !isPro();
    b.innerHTML = '<span class="art" style="background:linear-gradient(135deg,' + s.colors[0] + ',' + s.colors[1] + ')"></span><span><strong>' + s.name + '</strong><small>' + s.bpm + ' BPM · Level ' + s.level + (sc ? " · Best " + sc.score.toLocaleString() + " · " + (sc.acc * 100).toFixed(1) + "%" : "") + '</small></span>' + (locked ? '<span class="lock">✦ PRO</span>' : '<span class="rk" style="color:' + s.colors[1] + '">' + (sc ? sc.rank : "") + "</span>");
    b.addEventListener("click", () => { if (locked) { openPaywall(s.name + " is part of BeatBlade Pro."); return; } G.song = s; save.song = s.id; persist(); buildSongs(); preview(s); });
    box.appendChild(b);
  }
}
// short preview: none, just selection sound
function preview() {}

$$("#modSel button").forEach((b) => b.addEventListener("click", () => { save.mod = b.dataset.mod; persist(); buildSongs(); }));
  $$("#diffSel button").forEach((b) => b.addEventListener("click", () => { G.diff = b.dataset.diff; save.diff = G.diff; persist(); buildSongs(); }));
$("#playBtn").addEventListener("click", () => { if (G.song.pro && !isPro()) { openPaywall(G.song.name + " is part of BeatBlade Pro."); return; } startSong(G.song, G.diff); });
$("#pauseBtn").addEventListener("click", pause);
$("#resumeBtn").addEventListener("click", resume);
$("#restartBtn").addEventListener("click", () => { if (Audio.ctx && Audio.ctx.state === "suspended") Audio.ctx.resume().catch(() => {}); startSong(G.song, G.diff); });
$("#quitBtn").addEventListener("click", quit);
$("#retryBtn").addEventListener("click", () => startSong(G.song, G.diff));
$("#resMenuBtn").addEventListener("click", quit);
$("#settingsBtn").addEventListener("click", () => { returnFrom = "menuScreen"; showScreen("settingsScreen"); });
let returnFrom = "menuScreen";
$("#settingsBack").addEventListener("click", () => showScreen(returnFrom));
$("#musicVol").addEventListener("input", (e) => { save.music = Number(e.target.value); persist(); Audio.applyVol(); });
$("#sfxVol").addEventListener("input", (e) => { save.sfx = Number(e.target.value); persist(); Audio.applyVol(); });
$("#calRange").addEventListener("input", (e) => { save.cal = Number(e.target.value); persist(); $("#calOut").textContent = save.cal + " ms"; });
$("#speedRange").addEventListener("input", (e) => { save.speed = Number(e.target.value); persist(); });
function syncSettings() { $("#musicVol").value = save.music; $("#sfxVol").value = save.sfx; $("#calRange").value = save.cal; $("#calOut").textContent = save.cal + " ms"; $("#speedRange").value = save.speed; }
document.addEventListener("visibilitychange", () => { if (document.hidden && G.state === "play") pause(); });
window.addEventListener("blur", () => { if (G.state === "play") pause(); });

/* monetization */
function openDialog(d) { if (typeof d.showModal === "function") { if (!d.open) d.showModal(); } else d.setAttribute("open", ""); }
function closeDialog(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); }
function setProPreview(on) { proPreview = !!on; try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {} applyPlan(); buildSongs(); }
function applyPlan() {
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.checked = proPreview);
  const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.style.background = proPreview ? "linear-gradient(135deg,#f6c453,#e0921a)" : ""; st.style.color = proPreview ? "#3a2600" : "";
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview; $("#proBtn").textContent = proPreview ? "✦ Pro active" : "✦ BeatBlade Pro";
  resize();
}
$("#proBtn").addEventListener("click", () => openPaywall(""));
$("#upgradeBtn").addEventListener("click", () => openPaywall(""));
$("#adUpgrade").addEventListener("click", () => openPaywall("Pro removes the ad banner."));
$("#proClose").addEventListener("click", () => closeDialog($("#proDialog")));
$("#planCards").addEventListener("click", (e) => { const b = e.target.closest(".plan"); if (!b) return; $$("#planCards .plan").forEach((p) => p.setAttribute("aria-checked", String(p === b))); $("#planCta").textContent = "Continue with " + b.querySelector(".p-name").textContent; });
$("#planCta").addEventListener("click", () => toast("Demo mode: purchases aren't available in the web preview. Use the Pro Preview switch to try Pro."));
function restore() { toast("No previous purchases found in this web demo."); }
$("#restoreBtn").addEventListener("click", restore); $("#restoreBtn2").addEventListener("click", restore);
$$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: every track unlocked" : "Pro Preview off: free tier"); }));
$$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2800); }
window.JonidgeMonetization = {
  app: "beat-blade", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.BeatBlade = { G, SONGS, buildSong, songTime, judgeTime, pressLane, finish, startSong };

let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(frame); }
G.diff = DIFFS.includes(save.diff) ? save.diff : "easy";
G.song = SONGS.find((s) => s.id === save.song && (!s.pro || isPro())) || SONGS[0];
syncSettings(); applyPlan(); buildSongs(); showScreen("menuScreen"); resize();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
})();
