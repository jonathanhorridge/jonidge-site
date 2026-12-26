/* DungeonSynth — first-person textured raycaster dungeon crawler. Self-contained. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

/* ---------------- persistence ---------------- */
const KEY = "dungeonsynth.v1", RUN_KEY = "dungeonsynth.run", PRO_KEY = "dungeonsynth.proPreview";
let save = { sound: true, minimap: true, sens: 1, records: [], deepest: 0, wins: 0 };
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) {}
let proPreview = false; try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

/* ---------------- rng ---------------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = Math.random;
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

/* ---------------- audio ---------------- */
const Snd = {
  ctx: null, master: null, amb: null,
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.45; this.master.connect(this.ctx.destination);
  },
  tone(freq, dur, type = "square", vol = 0.2, slide = 0, delay = 0) {
    if (!save.sound || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, vol = 0.25, freq = 1200, type = "bandpass", delay = 0) {
    if (!save.sound || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const n = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  },
  play(n) {
    if (!this.ctx) return;
    switch (n) {
      case "swing": this.noise(0.16, 0.25, 1800); break;
      case "hit": this.noise(0.1, 0.4, 500, "lowpass"); this.tone(160, 0.1, "square", 0.15, -80); break;
      case "kill": this.tone(300, 0.3, "sawtooth", 0.18, -240); this.noise(0.2, 0.2, 700); break;
      case "hurt": this.tone(200, 0.22, "sawtooth", 0.25, -120); break;
      case "door": this.tone(90, 0.4, "sawtooth", 0.18, 40); this.noise(0.4, 0.12, 300, "lowpass"); break;
      case "locked": this.tone(140, 0.08, "square", 0.2); this.tone(120, 0.1, "square", 0.2, 0, 0.1); break;
      case "unlock": this.tone(700, 0.08, "square", 0.18); this.tone(1050, 0.12, "square", 0.18, 0, 0.08); break;
      case "secret": [300, 400, 500, 700].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.18, 0, i * 0.1)); this.noise(0.6, 0.15, 200, "lowpass"); break;
      case "pickup": this.tone(880, 0.07, "square", 0.15); this.tone(1320, 0.1, "square", 0.15, 0, 0.06); break;
      case "gold": this.tone(1500, 0.05, "triangle", 0.15); this.tone(1900, 0.08, "triangle", 0.15, 0, 0.05); break;
      case "chest": this.tone(200, 0.2, "triangle", 0.2, 100); this.tone(1200, 0.1, "square", 0.12, 0, 0.18); break;
      case "spell": this.tone(500, 0.3, "sawtooth", 0.16, 900); this.tone(750, 0.3, "sine", 0.12, 1200); break;
      case "frost": this.noise(0.35, 0.2, 5000, "highpass"); this.tone(1400, 0.3, "sine", 0.12, -900); break;
      case "heal": [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, "sine", 0.16, 0, i * 0.07)); break;
      case "level": [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, "square", 0.14, 0, i * 0.09)); break;
      case "stairs": [440, 392, 349, 330, 262].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.18, 0, i * 0.12)); break;
      case "spike": this.noise(0.12, 0.3, 3000, "highpass"); break;
      case "step": this.noise(0.05, 0.06, 400, "lowpass"); break;
      case "shoot": this.tone(700, 0.18, "sawtooth", 0.12, -400); break;
      case "boss": [110, 110, 104, 98].forEach((f, i) => this.tone(f, 0.4, "sawtooth", 0.25, 0, i * 0.3)); break;
      case "win": [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.2, 0, i * 0.14)); break;
      case "die": [330, 294, 262, 220, 165].forEach((f, i) => this.tone(f, 0.4, "sawtooth", 0.18, 0, i * 0.25)); break;
    }
  },
  ambience(on) {
    if (!this.ctx) return;
    if (on && !this.amb && save.sound) {
      const g = this.ctx.createGain(); g.gain.value = 0.05;
      const o1 = this.ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 55;
      const o2 = this.ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 82.4;
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = this.ctx.createGain(); lg.gain.value = 0.03;
      lfo.connect(lg); lg.connect(g.gain);
      const filt = this.ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 300;
      o1.connect(filt); o2.connect(filt); filt.connect(g); g.connect(this.master);
      o1.start(); o2.start(); lfo.start();
      this.amb = { g, o1, o2, lfo };
    } else if ((!on || !save.sound) && this.amb) {
      try { this.amb.o1.stop(); this.amb.o2.stop(); this.amb.lfo.stop(); } catch (e) {}
      this.amb = null;
    }
  }
};

/* ---------------- textures (procedural pixel art, 64x64) ---------------- */
const TS = 64;
function makeTex(fn) {
  const c = document.createElement("canvas"); c.width = TS; c.height = TS;
  const g = c.getContext("2d"); const img = g.createImageData(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const col = fn(x, y); const i = (y * TS + x) * 4;
    img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return new Uint32Array(img.data.buffer);
}
function hash2(x, y, s = 0) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function shade(c, k) { return [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)]; }
const TEX = {};
function buildTextures(theme) {
  const stoneBase = theme.stone, brickBase = theme.brick;
  TEX.stone = makeTex((x, y) => {
    const n = hash2(x >> 1, y >> 1, 1) * 0.25 + hash2(x, y, 2) * 0.12;
    const bx = Math.floor(x / 16), by = Math.floor(y / 16);
    const ox = (by % 2) * 8; const lx = (x + ox) % 16, ly = y % 16;
    let k = 0.85 + n + hash2(bx + (by % 2 ? 100 : 0), by, 3) * 0.18;
    if (lx === 0 || ly === 0) k *= 0.55;
    if (lx === 1 || ly === 1) k *= 1.12;
    return shade(stoneBase, k);
  });
  TEX.brick = makeTex((x, y) => {
    const by = Math.floor(y / 8); const ox = (by % 2) * 8; const lx = (x + ox) % 16, ly = y % 8;
    if (ly === 0 || lx === 0) return [70, 66, 64];
    let k = 0.8 + hash2(Math.floor((x + ox) / 16), by, 4) * 0.3 + hash2(x, y, 5) * 0.12;
    if (ly === 1) k *= 1.15;
    return shade(brickBase, k);
  });
  TEX.wood = makeTex((x, y) => {
    const plank = Math.floor(x / 16); const lx = x % 16;
    let k = 0.8 + hash2(plank, 0, 6) * 0.25 + Math.sin(y * 0.6 + hash2(plank, y >> 3, 7) * 6) * 0.06 + hash2(x, y, 8) * 0.08;
    if (lx === 0) k *= 0.45;
    if ((y === 10 || y === 52) && lx > 2 && lx < 14) k *= 0.6;
    return shade([130, 86, 48], k);
  });
  const doorTex = (locked) => makeTex((x, y) => {
    if (x < 4 || x > 59 || y < 3) return shade(stoneBase, 0.7 + hash2(x, y, 9) * 0.2);
    const lx = (x - 4) % 11;
    let k = 0.75 + hash2(Math.floor((x - 4) / 11), 0, 10) * 0.2 + Math.sin(y * 0.5) * 0.05 + hash2(x, y, 11) * 0.08;
    if (lx === 0) k *= 0.4;
    let c = shade([120, 78, 42], k);
    if (y >= 14 && y <= 18 || y >= 46 && y <= 50) { c = shade([90, 92, 100], 0.8 + hash2(x, y, 12) * 0.3); if (x % 9 === 0) c = [40, 40, 46]; }
    if (locked) {
      if (x > 24 && x < 40 && y > 26 && y < 42) { c = [210, 170, 60]; if (x > 28 && x < 36 && y > 30 && y < 35) c = [30, 22, 10]; if (x >= 31 && x <= 33 && y >= 34 && y <= 39) c = [30, 22, 10]; }
    } else if (x >= 48 && x <= 52 && y >= 30 && y <= 34) c = [40, 36, 30];
    return c;
  });
  TEX.door = doorTex(false); TEX.locked = doorTex(true);
  TEX.secret = makeTex((x, y) => {
    const c = Array.from(TEX.stone[y * TS + x]); const col = [c[0], c[1], c[2]];
    // faint rune crack
    const d = Math.abs((x - 32) * 0.8 + Math.sin(y * 0.2) * 4);
    if (d < 1.2 && y > 14 && y < 50) return shade(theme.rune, 1.0);
    if (Math.abs(y - 32) < 1 && x > 22 && x < 42) return shade(theme.rune, 0.9);
    return shade(col, 0.96);
  });
  TEX.exit = makeTex((x, y) => {
    const c = Array.from(TEX.brick[y * TS + x]); let col = [c[0], c[1], c[2]];
    const dx = x - 32, dy = y - 30; const d = Math.hypot(dx, dy);
    if (d < 22 && y < 44) { const ring = Math.floor(d / 4) % 2; col = ring ? [60, 220, 230] : [20, 60, 90]; col = shade(col, 0.8 + 0.2 * Math.sin(d)); }
    return col;
  });
  TEX.bossdoor = makeTex((x, y) => {
    const c = Array.from(TEX.locked[y * TS + x]); let col = [c[0], c[1], c[2]];
    if ((Math.abs(x - y) < 2 || Math.abs(x + y - 64) < 2) && x > 6 && x < 58) col = [150, 30, 40];
    return col;
  });
}
const THEMES = [
  { name: "Mossy Crypt", stone: [112, 116, 110], brick: [120, 70, 58], rune: [120, 220, 140], floor: [70, 66, 60], ceil: [28, 26, 34], fog: [6, 5, 10] },
  { name: "Brick Sewers", stone: [100, 104, 112], brick: [135, 72, 52], rune: [120, 200, 255], floor: [58, 64, 62], ceil: [22, 24, 30], fog: [4, 6, 8] },
  { name: "Ember Halls", stone: [120, 96, 86], brick: [150, 66, 40], rune: [255, 170, 60], floor: [76, 56, 48], ceil: [34, 20, 20], fog: [12, 5, 4] },
  { name: "Frozen Vault", stone: [120, 134, 156], brick: [90, 100, 130], rune: [180, 240, 255], floor: [86, 96, 112], ceil: [20, 26, 40], fog: [6, 8, 16] },
  { name: "Obsidian Keep", stone: [78, 72, 90], brick: [92, 60, 96], rune: [220, 120, 255], floor: [50, 44, 58], ceil: [16, 12, 22], fog: [5, 3, 8] },
  { name: "Throne of the Depths", stone: [96, 70, 70], brick: [120, 40, 44], rune: [255, 90, 60], floor: [64, 42, 42], ceil: [24, 10, 12], fog: [10, 3, 4] },
  { name: "Sunken Library", stone: [96, 104, 120], brick: [70, 84, 120], rune: [255, 220, 120], floor: [62, 66, 78], ceil: [18, 20, 32], fog: [4, 5, 12] },
  { name: "Rootbound Caverns", stone: [104, 96, 76], brick: [86, 110, 60], rune: [170, 255, 110], floor: [66, 60, 44], ceil: [22, 24, 16], fog: [5, 7, 4] },
  { name: "Gilded Catacombs", stone: [130, 116, 80], brick: [150, 120, 50], rune: [255, 230, 120], floor: [84, 72, 48], ceil: [30, 24, 14], fog: [10, 8, 3] },
  { name: "Crystal Hollow", stone: [110, 120, 150], brick: [120, 90, 160], rune: [200, 160, 255], floor: [76, 80, 104], ceil: [22, 18, 36], fog: [6, 4, 14] },
  { name: "Ashen Monastery", stone: [108, 104, 100], brick: [90, 84, 80], rune: [255, 200, 150], floor: [70, 66, 62], ceil: [26, 24, 22], fog: [8, 7, 6] },
  { name: "Moonlit Sanctum", stone: [90, 96, 130], brick: [60, 66, 110], rune: [180, 200, 255], floor: [58, 62, 86], ceil: [14, 16, 30], fog: [3, 4, 12] }
];

/* ---------------- sprites (procedural pixel art) ---------------- */
function makeSprite(w, h, fn) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = fn(x, y, w, h); const i = (y * w + x) * 4;
    if (!col) continue;
    img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = col[3] === undefined ? 255 : col[3];
  }
  g.putImageData(img, 0, 0);
  return { c, w, h, data: new Uint32Array(img.data.buffer) };
}
const SPR = {};
function buildSprites() {
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  // slime: 2 frames
  for (let f = 0; f < 2; f++) SPR["slime" + f] = makeSprite(48, 40, (x, y) => {
    const sq = f ? 3 : 0; const cy = 26 + sq / 2;
    if (ell(x, y, 24, cy, 19 + sq, 13 - sq / 2) || (y > cy && y < 38 && x > 5 - sq && x < 43 + sq)) {
      const k = 0.75 + (1 - y / 40) * 0.4 + hash2(x, y, 20) * 0.1;
      let c = shade([70, 190, 90], k);
      if (ell(x, y, 17, 14 + sq, 4, 2.5)) c = [200, 255, 210];
      if ((ell(x, y, 18, 24, 2.5, 3.5) || ell(x, y, 30, 24, 2.5, 3.5))) c = [20, 30, 20];
      if (y > 30 && x > 20 && x < 28 && y < 33) c = [30, 70, 40];
      return c;
    }
    return null;
  });
  // skeleton
  for (let f = 0; f < 2; f++) SPR["skel" + f] = makeSprite(40, 60, (x, y) => {
    const bone = [222, 216, 196], dark = [40, 36, 34];
    const step = f ? 2 : -2;
    if (ell(x, y, 20, 10, 8, 8.5)) { if (ell(x, y, 17, 10, 2.2, 2.8) || ell(x, y, 23, 10, 2.2, 2.8)) return dark; if (y > 15 && x > 15 && x < 25 && (x % 2 === 0)) return dark; return shade(bone, 0.9 + hash2(x, y, 21) * 0.15); }
    if (x >= 18 && x <= 22 && y > 18 && y < 22) return bone;
    if (y >= 22 && y <= 36 && Math.abs(x - 20) <= 8 - (y - 22) * 0.3) { if ((y % 4) < 2 && Math.abs(x - 20) > 1.5) return bone; if (Math.abs(x - 20) <= 1.5) return bone; return null; }
    if (y > 22 && y < 40 && (Math.abs(x - (10 - (y > 30 ? 1 : 0))) < 2 || Math.abs(x - (30 + (y > 30 ? 1 : 0))) < 2)) return bone;
    if (y >= 37 && y <= 40 && Math.abs(x - 20) <= 6) return bone;
    if (y > 40 && y < 58 && (Math.abs(x - (16 + step * (y - 40) / 18)) < 2 || Math.abs(x - (24 - step * (y - 40) / 18)) < 2)) return bone;
    // rusty sword
    if (x >= 33 && x <= 35 && y > 8 && y < 32) return [150, 150, 160];
    if (y >= 32 && y <= 34 && x >= 30 && x <= 38) return [110, 80, 40];
    return null;
  });
  // bat
  for (let f = 0; f < 2; f++) SPR["bat" + f] = makeSprite(48, 32, (x, y) => {
    const wingUp = f === 0;
    if (ell(x, y, 24, 17, 5, 7)) { if ((x === 22 || x === 26) && y === 15) return [255, 60, 60]; return [70, 50, 80]; }
    const wy = wingUp ? 16 - Math.abs(x - 24) * 0.55 : 16 + Math.abs(x - 24) * 0.25;
    if (Math.abs(x - 24) > 4 && Math.abs(x - 24) < 23 && y > wy - 2 && y < wy + 6 - Math.abs(x - 24) * 0.12) { return shade([92, 60, 110], 0.85 + hash2(x, y, 22) * 0.2); }
    return null;
  });
  // mage
  for (let f = 0; f < 2; f++) SPR["mage" + f] = makeSprite(44, 62, (x, y) => {
    const robe = [110, 50, 160];
    if (y < 20 && Math.abs(x - 22) < (y - 1) * 0.55 && y > 1) return shade([80, 36, 120], 0.9 + hash2(x, y, 23) * 0.15);
    if (ell(x, y, 22, 20, 6.5, 6)) { if ((x === 20 || x === 25) && y >= 19 && y <= 21) return f ? [255, 240, 120] : [180, 255, 255]; return [30, 20, 40]; }
    if (y >= 26 && y < 60) { const hw = 7 + (y - 26) * 0.38; if (Math.abs(x - 22) < hw) { let c = shade(robe, 0.8 + hash2(x >> 1, y >> 1, 24) * 0.3); if (Math.abs(x - 22) < 1.5 && y < 50) c = shade([200, 160, 60], 1); return c; } }
    if (x >= 36 && x <= 38 && y > 6 && y < 60) return [120, 84, 48];
    if (ell(x, y, 37, 6, 3.5, 3.5)) return f ? [120, 255, 255] : [80, 200, 255];
    return null;
  });
  // brute
  for (let f = 0; f < 2; f++) SPR["brute" + f] = makeSprite(60, 64, (x, y) => {
    const skin = [120, 140, 80];
    const bob = f ? 1 : 0;
    if (ell(x, y, 30, 12 + bob, 9, 8)) { if ((x >= 26 && x <= 28 || x >= 33 && x <= 35) && y >= 11 + bob && y <= 13 + bob) return [255, 200, 40]; if (y > 16 + bob && x > 26 && x < 35) return [60, 50, 30]; if ((x === 25 || x === 36) && y > 15 + bob && y < 19 + bob) return [240, 235, 210]; return shade(skin, 0.9); }
    if (ell(x, y, 30, 34 + bob, 18, 15)) { let c = shade(skin, 0.75 + hash2(x >> 1, y >> 1, 25) * 0.3); if (y > 38 + bob) c = shade([90, 60, 36], 0.9 + hash2(x, y, 26) * 0.2); return c; }
    if (ell(x, y, 10, 34 + bob, 6, 13) || ell(x, y, 50, 34 - bob, 6, 13)) return shade(skin, 0.85);
    if ((x >= 17 && x <= 26 || x >= 34 && x <= 43) && y > 47 && y < 62) return shade([70, 50, 34], 0.9);
    if (x >= 52 && x <= 57 && y > 8 && y < 40) return [110, 80, 50];
    return null;
  });
  // boss
  for (let f = 0; f < 2; f++) SPR["boss" + f] = makeSprite(64, 64, (x, y) => {
    const body = [60, 40, 70];
    if (ell(x, y, 32, 36, 22, 24)) {
      let c = shade(body, 0.7 + hash2(x >> 1, y >> 1, 27) * 0.4);
      if (ell(x, y, 32, 24, 12, 11)) c = [40, 24, 50];
      if ((ell(x, y, 27, 23, 3, 2.5) || ell(x, y, 37, 23, 3, 2.5))) c = f ? [255, 80, 40] : [255, 200, 60];
      if (y > 31 && y < 35 && x > 24 && x < 40 && (x % 3 !== 0)) c = [230, 220, 200];
      return c;
    }
    // horns
    if (y > 4 && y < 18 && (Math.abs(x - (20 - (18 - y) * 0.4)) < 3 || Math.abs(x - (44 + (18 - y) * 0.4)) < 3)) return [210, 200, 180];
    // arms
    if (ell(x, y, 8, 40 + (f ? 3 : 0), 6, 14) || ell(x, y, 56, 40 - (f ? 3 : 0), 6, 14)) return shade(body, 0.9);
    return null;
  });
  // items
  SPR.chest = makeSprite(40, 32, (x, y) => {
    if (x < 3 || x > 36 || y < 8 || y > 30) return null;
    if (y < 15 && !ell(x, y + 6, 20, 15, 17, 12) && (y < 10)) return null;
    let c = shade([128, 82, 40], 0.85 + hash2(Math.floor(y / 3), 0, 28) * 0.2);
    if (y === 15 || y === 16) c = [60, 40, 20];
    if (x < 7 || x > 32 || (x > 18 && x < 22)) c = shade([200, 170, 60], 0.9);
    if (x > 17 && x < 23 && y > 14 && y < 21) c = [230, 200, 80];
    return c;
  });
  SPR.chestOpen = makeSprite(40, 32, (x, y) => {
    if (x >= 3 && x <= 36 && y >= 2 && y <= 9) return shade([100, 64, 32], 0.9);
    if (x < 3 || x > 36 || y < 14 || y > 30) return null;
    if (y < 18) return [30, 20, 10];
    let c = shade([128, 82, 40], 0.85);
    if (x < 7 || x > 32) c = shade([200, 170, 60], 0.9);
    return c;
  });
  SPR.key = makeSprite(24, 24, (x, y) => {
    const gold = [245, 200, 60];
    if (ell(x, y, 7, 12, 5.5, 5.5)) { if (ell(x, y, 7, 12, 2.2, 2.2)) return null; return gold; }
    if (y >= 11 && y <= 13 && x >= 11 && x <= 22) return gold;
    if (x >= 18 && x <= 19 && y >= 13 && y <= 17) return gold;
    if (x >= 21 && x <= 22 && y >= 13 && y <= 16) return gold;
    return null;
  });
  const potion = (col) => makeSprite(22, 26, (x, y) => {
    if (x >= 9 && x <= 12 && y >= 1 && y <= 6) return y < 3 ? [140, 100, 60] : [200, 220, 230];
    if (ell(x, y, 11, 16, 8, 8) || (y > 6 && y < 14 && x >= 9 && x <= 12)) { if (ell(x, y, 8, 13, 2, 3)) return [255, 255, 255, 170]; return shade(col, 0.85 + (y > 16 ? 0.25 : 0)); }
    return null;
  });
  SPR.potionHp = potion([220, 40, 60]); SPR.potionMp = potion([50, 110, 230]);
  SPR.gold = makeSprite(28, 18, (x, y) => {
    for (const [cx, cy, r] of [[8, 12, 5], [18, 13, 5], [13, 8, 5]]) { if (ell(x, y, cx, cy, r, r * 0.7)) return ell(x - 1, y - 1, cx, cy, r * 0.5, r * 0.35) ? [255, 240, 160] : [220, 170, 40]; }
    return null;
  });
  const weaponIcon = (blade, hilt) => makeSprite(28, 28, (x, y) => {
    const d = x - (27 - y);
    if (Math.abs(d) < 2.2 && x > 7 && y > 2) return shade(blade, 0.9 + (d < 0 ? 0.2 : 0));
    if (Math.abs(x + y - 13) < 2 && x < 12 && y > 13 && y < 24 && x > 2) return hilt;
    if (Math.abs(x - (27 - y)) < 5 && Math.abs(x + y - 15) < 1.5) return [200, 170, 70];
    return null;
  });
  SPR.sword = weaponIcon([210, 215, 230], [120, 80, 40]);
  SPR.swordGood = weaponIcon([150, 220, 255], [80, 60, 140]);
  SPR.shield = makeSprite(26, 28, (x, y) => {
    if (y > 2 && y < 16 && x > 3 && x < 23 || (y >= 16 && y < 26 && Math.abs(x - 13) < (26 - y) * 0.95)) { let c = shade([90, 110, 160], 0.9 + hash2(x, y, 29) * 0.1); if (Math.abs(x - 13) < 2 || Math.abs(y - 10) < 2) c = [220, 200, 120]; if (x < 6 || x > 20 && y < 16) c = shade(c, 0.7); return c; }
    return null;
  });
  SPR.staff = makeSprite(26, 30, (x, y) => {
    if (Math.abs(x - (8 + y * 0.35)) < 1.8 && y > 8) return [120, 84, 48];
    if (ell(x, y, 12, 6, 5, 5)) return ell(x, y, 10, 4, 2, 2) ? [230, 255, 255] : [80, 220, 240];
    return null;
  });
  SPR.stairs = makeSprite(48, 20, (x, y) => {
    if (y > 3) { const k = 0.6 + Math.floor(y / 4) * 0.12; return shade([150, 150, 160], k + (x % 12 === 0 ? -0.2 : 0)); }
    return null;
  });
  SPR.fireball = makeSprite(20, 20, (x, y) => { const d = Math.hypot(x - 10, y - 10); if (d < 9) return d < 4 ? [255, 250, 200] : d < 7 ? [255, 150, 30] : [220, 60, 20, 200]; return null; });
  SPR.frost = makeSprite(20, 20, (x, y) => { const d = Math.hypot(x - 10, y - 10); if (d < 9) return d < 4 ? [240, 255, 255] : d < 7 ? [120, 210, 255] : [60, 120, 230, 200]; return null; });
  SPR.ebolt = makeSprite(18, 18, (x, y) => { const d = Math.hypot(x - 9, y - 9); if (d < 8) return d < 3.5 ? [255, 220, 255] : [190, 60, 220, 220]; return null; });
  SPR.torch = makeSprite(16, 40, (x, y) => {
    if (x >= 6 && x <= 9 && y > 16 && y < 39) return shade([110, 74, 40], 0.9 + (x === 7 ? 0.15 : 0));
    return null;
  });
}

/* ---------------- items ---------------- */
const ITEMS = {
  sword1: { name: "Iron Sword", icon: "sword", type: "weapon", atk: 3, desc: "+3 attack" },
  sword2: { name: "Knight Blade", icon: "sword", type: "weapon", atk: 6, desc: "+6 attack" },
  sword3: { name: "Rune Blade", icon: "swordGood", type: "weapon", atk: 10, desc: "+10 attack" },
  staff1: { name: "Oak Staff", icon: "staff", type: "weapon", atk: 1, mag: 4, desc: "+1 attack, +4 spell power" },
  staff2: { name: "Crystal Staff", icon: "staff", type: "weapon", atk: 3, mag: 9, desc: "+3 attack, +9 spell power" },
  shield1: { name: "Wooden Shield", icon: "shield", type: "shield", def: 2, desc: "+2 defense" },
  shield2: { name: "Kite Shield", icon: "shield", type: "shield", def: 4, desc: "+4 defense" },
  shield3: { name: "Tower Shield", icon: "shield", type: "shield", def: 7, desc: "+7 defense" },
  potionHp: { name: "Red Potion", icon: "potionHp", type: "use", desc: "Restores 40 health" },
  potionMp: { name: "Blue Potion", icon: "potionMp", type: "use", desc: "Restores 30 mana" },
  sword4: { name: "Sunsteel Sword", icon: "swordGood", type: "weapon", atk: 13, desc: "+13 attack" },
  sword5: { name: "Depth Cleaver", icon: "sword", type: "weapon", atk: 16, desc: "+16 attack" },
  sword6: { name: "Moonfang", icon: "swordGood", type: "weapon", atk: 19, desc: "+19 attack" },
  axe1: { name: "Hand Axe", icon: "sword", type: "weapon", atk: 4, desc: "+4 attack" },
  axe2: { name: "Battle Axe", icon: "sword", type: "weapon", atk: 8, desc: "+8 attack" },
  axe3: { name: "Rune Axe", icon: "swordGood", type: "weapon", atk: 12, desc: "+12 attack" },
  spear1: { name: "Bronze Spear", icon: "sword", type: "weapon", atk: 5, desc: "+5 attack" },
  spear2: { name: "Guard Spear", icon: "sword", type: "weapon", atk: 9, desc: "+9 attack" },
  dagger1: { name: "Swift Dagger", icon: "sword", type: "weapon", atk: 2, desc: "+2 attack" },
  dagger2: { name: "Shade Dagger", icon: "swordGood", type: "weapon", atk: 7, desc: "+7 attack" },
  staff3: { name: "Ember Staff", icon: "staff", type: "weapon", atk: 4, mag: 12, desc: "+4 attack, +12 spell power" },
  staff4: { name: "Storm Staff", icon: "staff", type: "weapon", atk: 5, mag: 15, desc: "+5 attack, +15 spell power" },
  staff5: { name: "Oracle Staff", icon: "staff", type: "weapon", atk: 6, mag: 18, desc: "+6 attack, +18 spell power" },
  wand1: { name: "Willow Wand", icon: "staff", type: "weapon", atk: 1, mag: 6, desc: "+1 attack, +6 spell power" },
  wand2: { name: "Star Wand", icon: "staff", type: "weapon", atk: 2, mag: 11, desc: "+2 attack, +11 spell power" },
  shield4: { name: "Brass Shield", icon: "shield", type: "shield", def: 9, desc: "+9 defense" },
  shield5: { name: "Rune Shield", icon: "shield", type: "shield", def: 11, desc: "+11 defense" },
  shield6: { name: "Aegis of the Deep", icon: "shield", type: "shield", def: 14, desc: "+14 defense" },
  buckler1: { name: "Leather Buckler", icon: "shield", type: "shield", def: 1, desc: "+1 defense" },
  buckler2: { name: "Iron Buckler", icon: "shield", type: "shield", def: 3, desc: "+3 defense" },
  potionHp2: { name: "Greater Red Potion", icon: "potionHp", type: "use", hp: 80, desc: "Restores 80 health" },
  potionMp2: { name: "Greater Blue Potion", icon: "potionMp", type: "use", mp: 60, desc: "Restores 60 mana" },
  elixir: { name: "Golden Elixir", icon: "potionHp", type: "use", hp: 50, mp: 40, desc: "Restores 50 health and 40 mana" },
  tonic: { name: "Clear Tonic", icon: "potionMp", type: "use", mp: 45, desc: "Restores 45 mana" },
  salve: { name: "Herb Salve", icon: "potionHp", type: "use", hp: 25, desc: "Restores 25 health" },
  draught: { name: "Deep Draught", icon: "potionHp", type: "use", hp: 120, desc: "Restores 120 health" },
  vial: { name: "Mana Vial", icon: "potionMp", type: "use", mp: 20, desc: "Restores 20 mana" },
  brew: { name: "Root Brew", icon: "potionHp", type: "use", hp: 60, mp: 15, desc: "Restores 60 health and 15 mana" },
  philter: { name: "Star Philter", icon: "potionMp", type: "use", hp: 20, mp: 70, desc: "Restores 20 health and 70 mana" },
  charm: { name: "Luck Charm", icon: "key", type: "use", hp: 15, mp: 15, desc: "Restores 15 health and 15 mana" }
};
const ENEMY = {
  slime: { hp: 14, atk: 4, spd: 1.1, xp: 6, r: 0.3, scale: 0.55, fly: 0, ranged: false, gold: 2 },
  bat: { hp: 9, atk: 3, spd: 2.4, xp: 7, r: 0.25, scale: 0.45, fly: 1, ranged: false, gold: 2 },
  skel: { hp: 26, atk: 7, spd: 1.5, xp: 14, r: 0.3, scale: 0.9, fly: 0, ranged: false, gold: 5 },
  mage: { hp: 22, atk: 8, spd: 1.2, xp: 18, r: 0.3, scale: 0.9, fly: 0, ranged: true, gold: 8 },
  brute: { hp: 60, atk: 12, spd: 1.0, xp: 30, r: 0.38, scale: 1.0, fly: 0, ranged: false, gold: 12 },
  boss: { hp: 420, atk: 16, spd: 1.25, xp: 300, r: 0.45, scale: 1.6, fly: 0, ranged: true, gold: 100 },
  moth: { hp: 7, atk: 3, spd: 2.8, xp: 6, r: 0.22, scale: 0.4, fly: 1, ranged: false, gold: 2, spr: "bat" },
  spore: { hp: 18, atk: 5, spd: 0.9, xp: 8, r: 0.32, scale: 0.6, fly: 0, ranged: false, gold: 3, spr: "slime" },
  crawler: { hp: 20, atk: 6, spd: 1.8, xp: 10, r: 0.3, scale: 0.6, fly: 0, ranged: false, gold: 4, spr: "slime" },
  wisp: { hp: 12, atk: 6, spd: 2.0, xp: 12, r: 0.25, scale: 0.5, fly: 1, ranged: true, gold: 5, spr: "bat" },
  guard: { hp: 34, atk: 8, spd: 1.3, xp: 16, r: 0.3, scale: 0.95, fly: 0, ranged: false, gold: 6, spr: "skel" },
  archer: { hp: 24, atk: 7, spd: 1.4, xp: 17, r: 0.3, scale: 0.9, fly: 0, ranged: true, gold: 7, spr: "skel" },
  cultist: { hp: 26, atk: 9, spd: 1.1, xp: 20, r: 0.3, scale: 0.9, fly: 0, ranged: true, gold: 9, spr: "mage" },
  golem: { hp: 80, atk: 13, spd: 0.8, xp: 36, r: 0.4, scale: 1.05, fly: 0, ranged: false, gold: 14, spr: "brute" },
  hound: { hp: 22, atk: 7, spd: 2.6, xp: 15, r: 0.28, scale: 0.6, fly: 0, ranged: false, gold: 5, spr: "slime" },
  shade: { hp: 30, atk: 10, spd: 1.9, xp: 22, r: 0.3, scale: 0.9, fly: 0, ranged: false, gold: 9, spr: "mage" },
  sentinel: { hp: 48, atk: 11, spd: 1.1, xp: 26, r: 0.34, scale: 1.0, fly: 0, ranged: true, gold: 11, spr: "brute" },
  ogre: { hp: 95, atk: 15, spd: 0.9, xp: 42, r: 0.42, scale: 1.15, fly: 0, ranged: false, gold: 16, spr: "brute" },
  imp: { hp: 16, atk: 6, spd: 2.2, xp: 11, r: 0.26, scale: 0.55, fly: 1, ranged: true, gold: 5, spr: "bat" },
  bossWarden: { hp: 380, atk: 15, spd: 1.4, xp: 300, r: 0.45, scale: 1.55, fly: 0, ranged: true, gold: 100, spr: "boss", boss: true, label: "Crypt Warden" },
  bossQueen: { hp: 460, atk: 14, spd: 1.1, xp: 320, r: 0.48, scale: 1.7, fly: 0, ranged: true, gold: 110, spr: "boss", boss: true, label: "Spore Queen" },
  bossSmith: { hp: 520, atk: 18, spd: 1.0, xp: 340, r: 0.5, scale: 1.75, fly: 0, ranged: false, gold: 120, spr: "boss", boss: true, label: "Ashen Smith" },
  bossOracle: { hp: 400, atk: 17, spd: 1.3, xp: 330, r: 0.45, scale: 1.6, fly: 0, ranged: true, gold: 115, spr: "boss", boss: true, label: "Hollow Oracle" },
  bossKnight: { hp: 560, atk: 19, spd: 1.2, xp: 360, r: 0.48, scale: 1.7, fly: 0, ranged: true, gold: 130, spr: "boss", boss: true, label: "Moonlit Knight" }
};
const isBossKind = (k) => k === "boss" || !!(ENEMY[k] && ENEMY[k].boss);
const BOSS_CYCLE = ["boss", "bossWarden", "bossQueen", "bossSmith", "bossOracle", "bossKnight"];

/* ---------------- dungeon generation ---------------- */
const MW = 32, MH = 32;
// cell codes: 0 floor, 1 stone, 2 brick, 3 wood, 4 door, 5 locked door, 6 secret wall, 7 exit portal wall deco, 8 boss door
const SOLID = (c) => c !== 0;
function genFloor(depth, seed) {
  rng = mulberry32(seed);
  const map = new Uint8Array(MW * MH).fill(1);
  const at = (x, y) => map[y * MW + x];
  const set = (x, y, v) => { map[y * MW + x] = v; };
  const rooms = [];
  const boss = depth % 6 === 0;
  const target = boss ? 6 : 7 + Math.min(5, depth);
  for (let tries = 0; tries < 300 && rooms.length < target; tries++) {
    const w = ri(4, 8), h = ri(4, 8);
    const x = ri(2, MW - w - 3), y = ri(2, MH - h - 3);
    let ok = true;
    for (const r of rooms) if (x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y) { ok = false; break; }
    if (!ok) continue;
    rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
  }
  const themeIdx = boss ? 5 + (Math.floor((depth - 1) / 6) % 2) * 6 : (depth - 1) % 11 === 5 ? 6 : (depth - 1) % 11;
  const wallType = [1, 2, 1, 1, 2, 2, 1, 2, 1, 2, 1, 2][themeIdx];
  for (let i = 0; i < MW * MH; i++) map[i] = wallType;
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, 0);
  // connect rooms in sequence + extra loops
  const corridors = [];
  const carveH = (x1, x2, y) => { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) { set(x, y, 0); corridors.push([x, y]); } };
  const carveV = (y1, y2, x) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) { set(x, y, 0); corridors.push([x, y]); } };
  const connect = (a, b) => { if (rng() < 0.5) { carveH(a.cx, b.cx, a.cy); carveV(a.cy, b.cy, b.cx); } else { carveV(a.cy, b.cy, a.cx); carveH(a.cx, b.cx, b.cy); } };
  for (let i = 1; i < rooms.length; i++) connect(rooms[i - 1], rooms[i]);
  if (rooms.length > 3) connect(rooms[0], rooms[rooms.length - 1]);
  // border walls
  for (let i = 0; i < MW; i++) { set(i, 0, wallType); set(i, MH - 1, wallType); set(0, i, wallType); set(MW - 1, i, wallType); }
  // wood accents: random wall patches
  for (let i = 0; i < 40; i++) { const x = ri(1, MW - 2), y = ri(1, MH - 2); if (at(x, y) !== 0 && rng() < 0.5) set(x, y, 3); }

  const start = rooms[0];
  // BFS distances from start
  const bfs = (sx, sy, passLocked) => {
    const dist = new Int32Array(MW * MH).fill(-1); const q = [sy * MW + sx]; dist[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi], cx = c % MW, cy = (c / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const n = ny * MW + nx; if (dist[n] >= 0) continue;
        const v = map[n]; if (v !== 0 && !(passLocked && (v === 5 || v === 4 || v === 8))) continue;
        dist[n] = dist[c] + 1; q.push(n);
      }
    }
    return dist;
  };
  // farthest room = exit
  let d0 = bfs(start.cx, start.cy, true);
  let exitRoom = rooms[1] || rooms[0], best = -1;
  for (const r of rooms) { const d = d0[r.cy * MW + r.cx]; if (d > best && r !== start) { best = d; exitRoom = r; } }
  // locked door: find corridor cell adjacent to exit room area on path. Simpler: place locked door on a corridor cell that separates exit.
  // Find candidate corridor cells not in rooms.
  const inRoom = (x, y) => rooms.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  let locked = null, keyPos = null;
  if (!boss) {
    // Lock every entrance of the exit room; the key lies in a room still reachable from the start.
    const er = exitRoom; const entr = [];
    for (let y = er.y - 1; y <= er.y + er.h; y++) for (let x = er.x - 1; x <= er.x + er.w; x++) {
      if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue;
      const edge = (x === er.x - 1 || x === er.x + er.w || y === er.y - 1 || y === er.y + er.h);
      const corner = (x === er.x - 1 || x === er.x + er.w) && (y === er.y - 1 || y === er.y + er.h);
      if (!edge || corner) continue;
      if (at(x, y) === 0) entr.push([x, y, at(x, y)]);
    }
    if (entr.length) {
      entr.forEach(([x, y]) => set(x, y, 5));
      const dd = bfs(start.cx, start.cy, false);
      const opts = rooms.filter((r) => r !== start && r !== exitRoom && dd[r.cy * MW + r.cx] >= 0);
      const insideBlocked = dd[er.cy * MW + er.cx] < 0;
      if (opts.length && insideBlocked) { locked = entr.map(([x, y]) => [x, y]); keyPos = pick(opts); }
      else entr.forEach(([x, y, old]) => set(x, y, old));
    }
  }
  // normal doors at room entrances
  const doors = [];
  for (const r of rooms) {
    for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) {
      if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue;
      const edge = (x === r.x - 1 || x === r.x + r.w || y === r.y - 1 || y === r.y + r.h);
      if (!edge || at(x, y) !== 0) continue;
      const horiz = at(x - 1, y) === 0 && at(x + 1, y) === 0 && at(x, y - 1) !== 0 && at(x, y + 1) !== 0;
      const vert = at(x, y - 1) === 0 && at(x, y + 1) === 0 && at(x - 1, y) !== 0 && at(x + 1, y) !== 0;
      if ((horiz || vert) && rng() < 0.55) { set(x, y, 4); doors.push([x, y]); }
    }
  }
  // secret rooms: wall cell between floor and a new 3x3 room
  const secrets = [];
  for (let tries = 0; tries < 200 && secrets.length < (depth > 1 ? 2 : 1); tries++) {
    const x = ri(3, MW - 4), y = ri(3, MH - 4);
    if (at(x, y) === 0 || at(x, y) >= 4) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (at(x - dx, y - dy) !== 0) continue; // player side must be floor
      // other side 3x3 must be all walls and inside
      let ok = true; const cells = [];
      for (let j = 1; j <= 3 && ok; j++) for (let k = -2; k <= 2; k++) {
        const cx = x + dx * j + (dx === 0 ? k : 0), cy = y + dy * j + (dy === 0 ? k : 0);
        if (cx < 1 || cy < 1 || cx >= MW - 1 || cy >= MH - 1) { ok = false; break; }
        cells.push([cx, cy]);
      }
      if (!ok) continue;
      const inner = cells.filter(([cx, cy]) => { const j = (cx - x) * dx + (cy - y) * dy; const k = Math.abs((cx - x) * dy + (cy - y) * dx); return j >= 1 && j <= 2 && k <= 1; });
      if (cells.some(([cx, cy]) => at(cx, cy) === 0 || at(cx, cy) >= 4)) continue;
      set(x, y, 6);
      inner.forEach(([cx, cy]) => set(cx, cy, 0));
      secrets.push({ wall: [x, y], cells: inner, dir: [dx, dy] });
      break;
    }
  }
  return { map, rooms, start, exitRoom, locked, keyPos, secrets, doors, themeIdx, boss, depth, bfsDist: d0 };
}

/* ---------------- game state ---------------- */
const G = {
  state: "menu", mode: "quest", depth: 1, floor: null, sprites: [], enemies: [], projectiles: [], particles: [],
  seen: null, time: 0, kills: 0, runSeed: 1, hurtFlash: 0, bob: 0, stepT: 0, shake: 0,
  p: null, msgT: 0, logLines: [], torchPhase: 0
};
function newPlayer() {
  return { x: 0, y: 0, a: 0, hp: 100, maxhp: 100, mp: 40, maxmp: 40, lvl: 1, xp: 0, gold: 0, keys: 0, atk: 5, def: 0,
    inv: [], weapon: null, shield: null, spell: "fire", atkT: 0, swing: 0, hurtT: 0, potionsUsed: 0 };
}
function xpNeed(l) { return 30 + l * 25; }

function loadFloor(depth, keepPlayerPos) {
  const F = genFloor(depth, (G.runSeed * 7919 + depth * 104729) >>> 0);
  G.floor = F; G.depth = depth;
  buildTextures(THEMES[F.themeIdx]);
  G.seen = new Uint8Array(MW * MH);
  const p = G.p;
  p.x = F.start.cx + 0.5; p.y = F.start.cy + 0.5;
  // face open direction
  p.a = 0; for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { if (!isSolidAt(p.x + Math.cos(a) * 1.2, p.y + Math.sin(a) * 1.2)) { p.a = a; break; } }
  G.sprites = []; G.enemies = []; G.projectiles = [];
  const occupied = new Set([F.start.cy * MW + F.start.cx]);
  const placeIn = (room) => {
    for (let t = 0; t < 40; t++) { const x = ri(room.x, room.x + room.w - 1), y = ri(room.y, room.y + room.h - 1); if (F.map[y * MW + x] === 0 && !occupied.has(y * MW + x)) { occupied.add(y * MW + x); return [x + 0.5, y + 0.5]; } }
    return [room.cx + 0.5, room.cy + 0.5];
  };
  // exit
  if (F.boss) {
    const [bx, by] = placeIn(F.exitRoom);
    addEnemy(BOSS_CYCLE[Math.floor((depth - 1) / 6) % BOSS_CYCLE.length], bx, by);
  } else {
    G.sprites.push({ type: "stairs", x: F.exitRoom.cx + 0.5, y: F.exitRoom.cy + 0.5, scale: 0.9, vy: 0 });
  }
  if (F.keyPos) { const [kx, ky] = placeIn(F.keyPos); G.sprites.push({ type: "key", x: kx, y: ky, scale: 0.35 }); }
  // secrets loot
  for (const s of F.secrets) {
    const c = s.cells[Math.floor(s.cells.length / 2)];
    const loot = pick(["chest", "sword", "shield", "staff"]);
    if (loot === "chest") G.sprites.push({ type: "chest", x: c[0] + 0.5, y: c[1] + 0.5, scale: 0.55, open: false, secret: true });
    else G.sprites.push({ type: "item", item: loot === "sword" ? (depth > 3 ? "sword3" : "sword2") : loot === "shield" ? (depth > 3 ? "shield3" : "shield2") : (depth > 2 ? "staff2" : "staff1"), x: c[0] + 0.5, y: c[1] + 0.5, scale: 0.4 });
    if (s.cells.length > 1) { const c2 = s.cells[0]; if (c2 !== c) G.sprites.push({ type: "gold", x: c2[0] + 0.5, y: c2[1] + 0.5, scale: 0.35, amount: 15 + depth * 5 }); }
  }
  // room contents
  const pool = depth <= 1 ? ["slime", "slime", "bat", "moth"] : depth === 2 ? ["slime", "bat", "skel", "spore", "moth"] : depth === 3 ? ["slime", "bat", "skel", "mage", "crawler", "spore"] : depth === 4 ? ["slime", "bat", "skel", "skel", "mage", "brute", "wisp", "guard", "hound"] : depth === 5 ? ["bat", "skel", "mage", "brute", "archer", "cultist", "hound", "guard"] : ["slime", "bat", "skel", "skel", "mage", "brute", "wisp", "archer", "cultist", "golem", "shade", "sentinel", "ogre", "crawler", "imp"];
  for (const r of F.rooms) {
    if (r === F.start) continue;
    const n = F.boss && r === F.exitRoom ? 0 : ri(1, 2 + Math.min(2, Math.floor(depth / 2)));
    for (let i = 0; i < n; i++) { const [x, y] = placeIn(r); addEnemy(pick(pool), x, y); }
    if (rng() < 0.45) { const [x, y] = placeIn(r); G.sprites.push({ type: "chest", x, y, scale: 0.55, open: false }); }
    if (rng() < 0.5) { const [x, y] = placeIn(r); G.sprites.push({ type: "gold", x, y, scale: 0.35, amount: ri(3, 8) + depth * 2 }); }
    if (rng() < 0.3) { const [x, y] = placeIn(r); G.sprites.push({ type: "item", item: rng() < 0.6 ? "potionHp" : "potionMp", x, y, scale: 0.35 }); }
    if (rng() < 0.35) { const [x, y] = placeIn(r); G.sprites.push({ type: "spike", x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5, scale: 1, phase: rng() * 3 }); }
    if (rng() < 0.12 && r !== F.exitRoom) { const [x, y] = placeIn(r); const tier = depth >= 5 ? 3 : depth >= 3 ? 2 : 1; G.sprites.push({ type: "item", item: pick(["sword" + tier, "shield" + tier]), x, y, scale: 0.4 }); }
  }
  // torches on walls next to floors
  let torches = 0;
  for (let y = 1; y < MH - 1 && torches < 26; y++) for (let x = 1; x < MW - 1 && torches < 26; x++) {
    if (F.map[y * MW + x] !== 0) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const v = F.map[(y + dy) * MW + x + dx];
      if (v >= 1 && v <= 3 && rng() < 0.06) { G.sprites.push({ type: "torch", x: x + 0.5 + dx * 0.47, y: y + 0.5 + dy * 0.47, scale: 0.5, phase: rng() * 10 }); torches++; break; }
    }
  }
  // door state map: 0 closed, opening progress
  G.doorAnim = new Float32Array(MW * MH);
  G.logLines = []; renderLog();
  log("Floor " + depth + " · " + THEMES[F.themeIdx].name + (F.locked ? " · A locked door bars the way" : ""));
  showMsg(F.boss ? "THE DEPTHS LORD AWAITS" : "FLOOR " + depth, 1.8, THEMES[F.themeIdx].name);
  if (F.boss) Snd.play("boss");
  saveRun();
}
function addEnemy(kind, x, y) {
  const d = ENEMY[kind]; const mult = 1 + (G.depth - 1) * 0.18;
  const e = { type: "enemy", kind, x, y, hp: Math.round(d.hp * mult), maxhp: Math.round(d.hp * mult), atk: Math.round(d.atk * (1 + (G.depth - 1) * 0.12)), spd: d.spd, r: d.r, scale: d.scale, state: "idle", cd: 0, hurt: 0, anim: rng() * 5, slow: 0, kx: 0, ky: 0, dead: false, fade: 0 };
  G.enemies.push(e); G.sprites.push(e);
}
const cellAt = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= MW || yi >= MH) return 1; return G.floor.map[yi * MW + xi]; };
function solidCell(c) { if (c === 0) return false; if (c === 4 || c === 5) return true; return true; }
function isSolidAt(x, y) { return cellAt(x, y) !== 0; }

/* ---------------- messages ---------------- */
const msgEl = $("#msg"), logEl = $("#log");
function showMsg(text, dur = 1.6, sub = "") { msgEl.innerHTML = text + (sub ? '<div style="font-size:.85rem;font-weight:700;margin-top:4px;color:#e8dcff">' + sub + "</div>" : ""); msgEl.classList.add("show"); G.msgT = dur; }
function log(t) { G.logLines.push({ t, life: 4.5 }); if (G.logLines.length > 4) G.logLines.shift(); renderLog(); }
function renderLog() { logEl.innerHTML = G.logLines.map((l) => "<div>" + l.t + "</div>").join(""); }

/* ---------------- input ---------------- */
const Input = { fwd: false, back: false, tl: false, tr: false, sl: false, sr: false };
const keys = {};
function attack() { const p = G.p; if (!p || G.state !== "play" || p.atkT > 0) return; p.atkT = 0.42; p.swing = 0.42; Snd.play("swing");
  // hit enemies in front cone
  let hitAny = false;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    if (d > 1.35 + e.r) continue;
    let da = Math.atan2(dy, dx) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > 0.65) continue;
    if (!los(p.x, p.y, e.x, e.y)) continue;
    const dmg = Math.max(1, Math.round(p.atk + (p.weapon ? ITEMS[p.weapon].atk : 0) + rng() * 4 - 1));
    damageEnemy(e, dmg, false); hitAny = true;
    e.kx += dx / d * 3; e.ky += dy / d * 3;
  }
  if (hitAny) Snd.play("hit");
}
function damageEnemy(e, dmg, magic) {
  e.hp -= dmg; e.hurt = 0.18; e.state = "chase";
  G.particles.push({ text: String(dmg), x: e.x, y: e.y, life: 0.8, color: magic ? "#8fe8ff" : "#ffe066" });
  if (e.hp <= 0) {
    e.dead = true; e.fade = 0.6; G.kills++; Snd.play("kill");
    const d = ENEMY[e.kind]; gainXp(d.xp); const g = Math.round(d.gold * (0.5 + rng())); if (g > 0) { G.sprites.push({ type: "gold", x: e.x, y: e.y, scale: 0.35, amount: g }); }
    if (rng() < 0.14) G.sprites.push({ type: "item", item: rng() < 0.6 ? "potionHp" : "potionMp", x: e.x + 0.2, y: e.y, scale: 0.35 });
    if (isBossKind(e.kind)) { G.sprites.push({ type: "stairs", x: e.x, y: e.y + 0.8, scale: 0.9 }); victory(); }
  }
}
function gainXp(n) {
  const p = G.p; p.xp += n;
  while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; p.maxhp += 12; p.maxmp += 6; p.atk += 1; p.hp = p.maxhp; p.mp = p.maxmp; Snd.play("level"); pendingLevels++; }
  if (pendingLevels > 0 && G.state === "play") showLevelUp();
}
let pendingLevels = 0;
const XSPELLS = {
  spark: { name: "Spark", icon: "S", cost: 5, dmg: 8, kind: "fire", shots: 1 },
  ember: { name: "Ember Lance", icon: "E", cost: 12, dmg: 20, kind: "fire", shots: 1 },
  shard: { name: "Ice Shard", icon: "I", cost: 7, dmg: 11, kind: "frost", shots: 1 },
  nova: { name: "Frost Nova", icon: "N", cost: 16, dmg: 10, kind: "frost", shots: 5, spread: 0.22 },
  bolt: { name: "Storm Bolt", icon: "B", cost: 11, dmg: 16, kind: "fire", shots: 1 },
  fan: { name: "Flame Fan", icon: "F", cost: 15, dmg: 12, kind: "fire", shots: 3, spread: 0.2 },
  lance: { name: "Crystal Lance", icon: "C", cost: 13, dmg: 22, kind: "frost", shots: 1 },
  mend2: { name: "Greater Mend", icon: "+", cost: 20, heal: 50 },
  ward: { name: "Ward", icon: "W", cost: 12, heal: 12, def: 2 }
};
const SPELL_ORDER = ["fire", "frost", "heal", "spark", "ember", "shard", "nova", "bolt", "fan", "lance", "mend2", "ward"];
const spellLabel = (id) => id === "fire" ? "Fire" : id === "frost" ? "Frost" : id === "heal" ? "Mend" : XSPELLS[id] ? XSPELLS[id].name : id;
function castSpell() {
  const p = G.p; if (!p || G.state !== "play") return;
  const xs = XSPELLS[p.spell];
  const cost = xs ? xs.cost : p.spell === "fire" ? 8 : p.spell === "frost" ? 10 : 14;
  if (p.mp < cost) { log("Not enough mana"); Snd.play("locked"); return; }
  if (p.spellT > 0) return;
  p.mp -= cost; p.spellT = 0.5;
  const power = (p.weapon && ITEMS[p.weapon].mag) || 0;
  if (p.spell === "heal") { p.hp = Math.min(p.maxhp, p.hp + 25 + power * 2); Snd.play("heal"); log("Mending light restores health"); return; }
  if (xs) {
    if (xs.heal) { p.hp = Math.min(p.maxhp, p.hp + xs.heal + power); if (xs.def) p.def += xs.def; Snd.play("heal"); log(xs.name + (xs.def ? " raises your defense" : " restores health")); return; }
    Snd.play(xs.kind === "fire" ? "spell" : "frost");
    for (let k = 0; k < xs.shots; k++) { const a = p.a + (k - (xs.shots - 1) / 2) * (xs.spread || 0); G.projectiles.push({ x: p.x + Math.cos(p.a) * 0.3, y: p.y + Math.sin(p.a) * 0.3, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, kind: xs.kind, friendly: true, dmg: xs.dmg + power + p.lvl * 2, life: 3 }); }
    return;
  }
  Snd.play(p.spell === "fire" ? "spell" : "frost");
  G.projectiles.push({ x: p.x + Math.cos(p.a) * 0.3, y: p.y + Math.sin(p.a) * 0.3, vx: Math.cos(p.a) * 7, vy: Math.sin(p.a) * 7, kind: p.spell, friendly: true, dmg: (p.spell === "fire" ? 14 : 9) + power + p.lvl * 2, life: 3 });
}
function hurtPlayer(dmg, src) {
  const p = G.p; if (p.dead) return;
  const def = p.def + (p.shield ? ITEMS[p.shield].def : 0);
  const real = Math.max(1, Math.round(dmg - def * 0.6 - rng() * 2));
  p.hp -= real; G.hurtFlash = 0.35; G.shake = 6; Snd.play("hurt");
  if (p.hp <= 0) { p.hp = 0; die(); }
}
function interact() {
  const p = G.p; if (!p || G.state !== "play") return;
  // look ahead for doors/chests/stairs/secrets
  for (let t = 0.3; t <= 1.3; t += 0.2) {
    const x = p.x + Math.cos(p.a) * t, y = p.y + Math.sin(p.a) * t;
    const xi = Math.floor(x), yi = Math.floor(y); const c = cellAt(x, y);
    if (c === 4) { G.floor.map[yi * MW + xi] = 9; Snd.play("door"); log("The door creaks open"); return; }
    if (c === 5) { if (p.keys > 0) { p.keys--; G.floor.map[yi * MW + xi] = 9; Snd.play("unlock"); log("You unlock the door"); } else { Snd.play("locked"); log("Locked. Find the key on this floor."); } return; }
    if (c === 6) { G.floor.map[yi * MW + xi] = 0; Snd.play("secret"); showMsg("SECRET FOUND!", 1.5); log("A hidden wall slides away"); return; }
    if (c !== 0 && c !== 9) break;
  }
  for (const s of G.sprites) {
    const d = Math.hypot(s.x - p.x, s.y - p.y); if (d > 1.3) continue;
    if (s.type === "chest" && !s.open) { s.open = true; Snd.play("chest"); openChest(s); return; }
    if (s.type === "stairs") { nextFloor(); return; }
  }
  // nothing: quick potion
  log("Nothing to use here");
}
function openChest(s) {
  const p = G.p; const r = rng();
  const gold = ri(8, 20) + G.depth * 4; p.gold += gold;
  let got = gold + " gold";
  if (r < 0.45) { const it = rng() < 0.6 ? "potionHp" : "potionMp"; if (addItem(it)) got += ", " + ITEMS[it].name; }
  else if (r < 0.75) { const tier = G.depth >= 5 ? 3 : G.depth >= 3 ? 2 : 1; const it = pick(["sword" + tier, "shield" + tier, G.depth >= 2 ? "staff2" : "staff1"]); if (addItem(it)) got += ", " + ITEMS[it].name; }
  if (s.secret && p.keys < 9 && rng() < 0.3) { }
  log("Chest: " + got); showMsg("TREASURE!", 1.0, got);
}
function addItem(id) { if (G.p.inv.length >= 12) { log("Inventory full"); return false; } G.p.inv.push(id); return true; }
function nextFloor() {
  Snd.play("stairs");
  if (G.mode === "quest" && G.depth >= 6) { victory(); return; }
  loadFloor(G.depth + 1);
  save.deepest = Math.max(save.deepest, G.depth); persist();
}
function victory() {
  if (G.mode === "quest") {
    G.state = "over"; Snd.play("win"); Snd.ambience(false);
    $("#overTitle").textContent = "The Depths Lord falls!";
    $("#overText").textContent = "Victory! Level " + G.p.lvl + " · " + G.kills + " foes defeated · " + G.p.gold + " gold";
    save.wins++; recordRun(true); clearRun(); showScreen("overScreen");
  } else { log("The Depths Lord falls — the stairs appear"); showMsg("BOSS DEFEATED", 2); }
}
function die() {
  G.p.dead = true; G.state = "over"; Snd.play("die"); Snd.ambience(false);
  $("#overTitle").textContent = "You fell in the depths";
  $("#overText").textContent = "Reached floor " + G.depth + " · Level " + G.p.lvl + " · " + G.kills + " foes defeated · " + G.p.gold + " gold";
  recordRun(false); clearRun(); showScreen("overScreen");
}
function recordRun(won) { save.records.push({ depth: G.depth, lvl: G.p.lvl, kills: G.kills, gold: G.p.gold, mode: G.mode, won, score: G.depth * 1000 + G.kills * 20 + G.p.gold + (won ? 5000 : 0) }); save.records.sort((a, b) => b.score - a.score); save.records = save.records.slice(0, 8); save.deepest = Math.max(save.deepest, G.depth); persist(); }

function los(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0); const n = Math.ceil(d / 0.1);
  for (let i = 1; i < n; i++) { const t = i / n; const c = cellAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); if (c !== 0 && c !== 9) return false; }
  return true;
}

/* ---------------- update ---------------- */
function tryMove(ent, nx, ny, r) {
  const ok = (x, y) => ![[r, r], [r, -r], [-r, r], [-r, -r]].some(([dx, dy]) => { const c = cellAt(x + dx, y + dy); return c !== 0 && c !== 9; });
  if (ok(nx, ent.y)) ent.x = nx;
  if (ok(ent.x, ny)) ent.y = ny;
}
function update(dt) {
  G.time += dt;
  if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) msgEl.classList.remove("show"); }
  for (let i = G.logLines.length - 1; i >= 0; i--) { G.logLines[i].life -= dt; if (G.logLines[i].life <= 0) { G.logLines.splice(i, 1); renderLog(); } }
  G.hurtFlash = Math.max(0, G.hurtFlash - dt); G.shake = Math.max(0, G.shake - dt * 24);
  if (G.state !== "play") return;
  const p = G.p; const F = G.floor;
  p.atkT = Math.max(0, p.atkT - dt); p.swing = Math.max(0, p.swing - dt); p.spellT = Math.max(0, (p.spellT || 0) - dt);
  p.mp = Math.min(p.maxmp, p.mp + dt * 0.8);
  // turning
  const turn = 2.4 * save.sens;
  if (Input.tl) p.a -= turn * dt; if (Input.tr) p.a += turn * dt;
  const mv = 3.0; let mx = 0, my = 0;
  if (Input.fwd) { mx += Math.cos(p.a); my += Math.sin(p.a); }
  if (Input.back) { mx -= Math.cos(p.a) * 0.7; my -= Math.sin(p.a) * 0.7; }
  if (Input.sl) { mx += Math.cos(p.a - Math.PI / 2); my += Math.sin(p.a - Math.PI / 2); }
  if (Input.sr) { mx += Math.cos(p.a + Math.PI / 2); my += Math.sin(p.a + Math.PI / 2); }
  const ml = Math.hypot(mx, my);
  if (ml > 0) { mx = mx / ml * mv * dt; my = my / ml * mv * dt; tryMove(p, p.x + mx, p.y + my, 0.22); G.bob += dt * 10; G.stepT -= dt; if (G.stepT <= 0) { Snd.play("step"); G.stepT = 0.36; } }
  // auto-open unlocked doors? no, use button
  // doors animate (9 = open)
  // pickups
  for (let i = G.sprites.length - 1; i >= 0; i--) {
    const s = G.sprites[i];
    if (s.type === "enemy") continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (s.type === "key" && d < 0.5) { p.keys++; G.sprites.splice(i, 1); Snd.play("pickup"); log("Picked up a key"); }
    else if (s.type === "gold" && d < 0.5) { p.gold += s.amount; G.sprites.splice(i, 1); Snd.play("gold"); log("+" + s.amount + " gold"); }
    else if (s.type === "item" && d < 0.5) { if (addItem(s.item)) { G.sprites.splice(i, 1); Snd.play("pickup"); log("Picked up " + ITEMS[s.item].name); } }
    else if (s.type === "stairs" && d < 0.55) { nextFloor(); return; }
    else if (s.type === "spike") { s.phase += dt; const up = (s.phase % 2.4) > 1.4; if (up && d < 0.42 && !s.hit) { s.hit = true; hurtPlayer(6 + G.depth, "spike"); Snd.play("spike"); } if (!up) s.hit = false; }
    else if (s.type === "chest" && !s.open && d < 0.8) { /* use button */ }
  }
  // enemies
  for (const e of G.enemies) {
    e.anim += dt;
    if (e.dead) { e.fade -= dt; continue; }
    e.hurt = Math.max(0, e.hurt - dt); e.cd -= dt; e.slow = Math.max(0, e.slow - dt);
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
    if (e.state === "idle" && d < (isBossKind(e.kind) ? 12 : 7) && los(e.x, e.y, p.x, p.y)) e.state = "chase";
    let vx = e.kx, vy = e.ky; e.kx *= (1 - 8 * dt); e.ky *= (1 - 8 * dt);
    if (e.state === "chase") {
      const spd = e.spd * (e.slow > 0 ? 0.4 : 1);
      const wantDist = ENEMY[e.kind].ranged && e.kind !== "boss" ? 3.2 : 0.6;
      if (d > wantDist) {
        // steer: direct if los else try perpendicular
        let ax = dx / d, ay = dy / d;
        if (!los(e.x, e.y, p.x, p.y)) { const side = e.side || (e.side = rng() < 0.5 ? 1 : -1); ax = dx / d * 0.4 - dy / d * side; ay = dy / d * 0.4 + dx / d * side; }
        vx += ax * spd; vy += ay * spd;
      } else if (ENEMY[e.kind].ranged && d < 2.2) { vx -= dx / d * spd * 0.7; vy -= dy / d * spd * 0.7; }
      if (e.kind === "bat") { vx += Math.cos(e.anim * 5) * 0.8; vy += Math.sin(e.anim * 5) * 0.8; }
      // attack
      if (d < 1.0 + e.r && e.cd <= 0 && !ENEMY[e.kind].ranged || (isBossKind(e.kind) && d < 1.6 && e.cd <= 0)) { hurtPlayer(e.atk, e); e.cd = isBossKind(e.kind) ? 1.3 : 1.0; }
      if (ENEMY[e.kind].ranged && e.cd <= 0 && d < 8 && los(e.x, e.y, p.x, p.y)) {
        e.cd = isBossKind(e.kind) ? 1.6 : 2.2; Snd.play("shoot");
        const n = isBossKind(e.kind) ? 3 : 1;
        for (let k = 0; k < n; k++) { const a = Math.atan2(dy, dx) + (k - (n - 1) / 2) * 0.25; G.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, kind: "ebolt", friendly: false, dmg: e.atk, life: 3 }); }
        if (isBossKind(e.kind) && rng() < 0.35 && G.enemies.filter((q) => !q.dead).length < 7) { addEnemy(pick(["bat", "skel"]), e.x + rng() - 0.5, e.y + rng() - 0.5); log("The Depths Lord summons minions!"); }
      }
    }
    tryMove(e, e.x + vx * dt, e.y + vy * dt, e.r);
  }
  // separate enemies
  for (let i = 0; i < G.enemies.length; i++) for (let j = i + 1; j < G.enemies.length; j++) {
    const a = G.enemies[i], b = G.enemies[j]; if (a.dead || b.dead) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), rr = a.r + b.r;
    if (d > 0 && d < rr) { const push = (rr - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }
  G.sprites = G.sprites.filter((s) => !(s.type === "enemy" && s.dead && s.fade <= 0));
  G.enemies = G.enemies.filter((e) => !(e.dead && e.fade <= 0));
  // projectiles
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const pr = G.projectiles[i]; pr.life -= dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    let gone = pr.life <= 0;
    const c = cellAt(pr.x, pr.y); if (c !== 0 && c !== 9) { gone = true; }
    if (!gone && pr.friendly) { for (const e of G.enemies) { if (!e.dead && Math.hypot(e.x - pr.x, e.y - pr.y) < e.r + 0.25) { damageEnemy(e, Math.round(pr.dmg + rng() * 4), true); if (pr.kind === "frost") e.slow = 3; gone = true; break; } } }
    if (!gone && !pr.friendly && Math.hypot(p.x - pr.x, p.y - pr.y) < 0.35) { hurtPlayer(pr.dmg, "bolt"); gone = true; }
    if (gone) G.projectiles.splice(i, 1);
  }
  for (let i = G.particles.length - 1; i >= 0; i--) { const q = G.particles[i]; q.life -= dt; if (q.life <= 0) G.particles.splice(i, 1); }
  revealMap();
  updateHud();
}
function revealMap() {
  const p = G.p;
  for (let a = 0; a < 48; a++) {
    const ang = p.a + (a / 48 - 0.5) * 1.4; let x = p.x, y = p.y;
    for (let t = 0; t < 9; t += 0.2) { x = p.x + Math.cos(ang) * t; y = p.y + Math.sin(ang) * t; const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= MW || yi >= MH) break; G.seen[yi * MW + xi] = 1; const c = G.floor.map[yi * MW + xi]; if (c !== 0 && c !== 9) break; }
  }
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xi = Math.floor(p.x) + dx, yi = Math.floor(p.y) + dy; if (xi >= 0 && yi >= 0 && xi < MW && yi < MH) G.seen[yi * MW + xi] = 1; }
}
function updateHud() {
  const p = G.p; if (!p) return;
  $("#hpBar").style.width = (p.hp / p.maxhp * 100) + "%"; $("#hpTxt").textContent = Math.ceil(p.hp) + "/" + p.maxhp;
  $("#mpBar").style.width = (p.mp / p.maxmp * 100) + "%"; $("#mpTxt").textContent = Math.floor(p.mp) + "/" + p.maxmp;
  $("#xpBar").style.width = (p.xp / xpNeed(p.lvl) * 100) + "%";
  $("#hudLvl").textContent = "Lv " + p.lvl + " · " + p.gold + " gold · " + spellLabel(p.spell);
  $("#hudFloor").textContent = "Floor " + G.depth + (G.mode === "quest" ? "/6" : "") + " · " + THEMES[G.floor.themeIdx].name;
  $("#keyCount").textContent = "🔑 " + p.keys;
}

/* ---------------- rendering ---------------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
const buf = document.createElement("canvas"); const bctx = buf.getContext("2d");
let BW = 320, BH = 200;
let imgData = null, pix = null, zbuf = null;
let viewScale = 1;
function resize() {
  const st = $("#stage"); const w = st.clientWidth, h = st.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  // internal resolution: ~ 3 pixels per css pixel? target height ~ 240-300
  BH = h > w ? 300 : 260; BW = Math.round(BH * w / h);
  BW = clamp(BW, 160, 640);
  buf.width = BW; buf.height = BH;
  imgData = bctx.createImageData(BW, BH); pix = new Uint32Array(imgData.data.buffer); zbuf = new Float32Array(BW);
  view = { w, h, dpr };
}
let view = { w: 1, h: 1, dpr: 1 };
window.addEventListener("resize", resize);

const FOG_DIST = 13;
function lightAt(dist, torch) { const l = torch / (1 + dist * dist * 0.045); return clamp(l, 0.04, 1.15); }
let torchLight = 1;
function packRGBA(r, g, b) { return (255 << 24) | (b << 16) | (g << 8) | r; }
const shadeCache = new Map();

function render3D() {
  const F = G.floor, p = G.p, th = THEMES[F.themeIdx];
  const t = G.time;
  torchLight = 1 + Math.sin(t * 13.1) * 0.04 + Math.sin(t * 7.3 + 1) * 0.05 + Math.sin(t * 23.7) * 0.02;
  const horizon = Math.floor(BH / 2 + Math.sin(G.bob) * 2);
  const dirX = Math.cos(p.a), dirY = Math.sin(p.a);
  const fov = 0.66; const planeX = -dirY * fov, planeY = dirX * fov;
  // floor & ceiling casting
  const rayDirX0 = dirX - planeX, rayDirY0 = dirY - planeY;
  const rayDirX1 = dirX + planeX, rayDirY1 = dirY + planeY;
  for (let y = 0; y < BH; y++) {
    const isFloor = y > horizon;
    const py = isFloor ? y - horizon : horizon - y;
    const rowDist = py === 0 ? 1e3 : (BH * 0.5) / py;
    const stepX = rowDist * (rayDirX1 - rayDirX0) / BW, stepY = rowDist * (rayDirY1 - rayDirY0) / BW;
    let fx = p.x + rowDist * rayDirX0, fy = p.y + rowDist * rayDirY0;
    const light = lightAt(rowDist, torchLight) * (isFloor ? 1 : 0.7);
    const base = isFloor ? th.floor : th.ceil;
    for (let x = 0; x < BW; x++) {
      const cx = Math.floor(fx), cy = Math.floor(fy);
      const tx = Math.floor((fx - cx) * 8), ty = Math.floor((fy - cy) * 8);
      let k = 0.85 + hash2(cx * 8 + tx, cy * 8 + ty, isFloor ? 31 : 32) * 0.25;
      if (tx === 0 || ty === 0) k *= 0.7;
      if (isFloor) {
        // spike traps on floor
        const c = (cx >= 0 && cy >= 0 && cx < MW && cy < MH) ? F.map[cy * MW + cx] : 1;
        if (c === 9) k *= 0.8;
      }
      const l = light * k;
      const fog = clamp(rowDist / FOG_DIST, 0, 1);
      const r = (base[0] * l) * (1 - fog) + th.fog[0] * fog, g = (base[1] * l) * (1 - fog) + th.fog[1] * fog, b = (base[2] * l) * (1 - fog) + th.fog[2] * fog;
      pix[y * BW + x] = packRGBA(r | 0, g | 0, b | 0);
      fx += stepX; fy += stepY;
    }
  }
  // walls
  for (let x = 0; x < BW; x++) {
    const camX = 2 * x / BW - 1;
    const rdx = dirX + planeX * camX, rdy = dirY + planeY * camX;
    let mapX = Math.floor(p.x), mapY = Math.floor(p.y);
    const ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
    let stepX, stepY, sdx, sdy;
    if (rdx < 0) { stepX = -1; sdx = (p.x - mapX) * ddx; } else { stepX = 1; sdx = (mapX + 1 - p.x) * ddx; }
    if (rdy < 0) { stepY = -1; sdy = (p.y - mapY) * ddy; } else { stepY = 1; sdy = (mapY + 1 - p.y) * ddy; }
    let hit = 0, side = 0, cell = 1, guard = 0;
    while (!hit && guard++ < 128) {
      if (sdx < sdy) { sdx += ddx; mapX += stepX; side = 0; } else { sdy += ddy; mapY += stepY; side = 1; }
      if (mapX < 0 || mapY < 0 || mapX >= MW || mapY >= MH) { hit = 1; cell = 1; break; }
      cell = F.map[mapY * MW + mapX];
      if (cell !== 0 && cell !== 9) hit = 1;
    }
    const perp = side === 0 ? (sdx - ddx) : (sdy - ddy);
    zbuf[x] = perp;
    const lineH = Math.floor(BH / Math.max(perp, 0.0001));
    let drawStart = Math.floor(-lineH / 2 + horizon), drawEnd = Math.floor(lineH / 2 + horizon);
    let tex;
    switch (cell) { case 2: tex = TEX.brick; break; case 3: tex = TEX.wood; break; case 4: tex = TEX.door; break; case 5: tex = TEX.locked; break; case 6: tex = TEX.secret; break; case 8: tex = TEX.bossdoor; break; default: tex = TEX.stone; }
    let wallX = side === 0 ? p.y + perp * rdy : p.x + perp * rdx; wallX -= Math.floor(wallX);
    let texX = Math.floor(wallX * TS);
    if (side === 0 && rdx > 0) texX = TS - texX - 1;
    if (side === 1 && rdy < 0) texX = TS - texX - 1;
    const step = TS / lineH;
    let texPos = (drawStart - horizon + lineH / 2) * step;
    const y0 = Math.max(0, drawStart), y1 = Math.min(BH - 1, drawEnd);
    let light = lightAt(perp, torchLight) * (side === 1 ? 0.78 : 1);
    const fog = clamp(perp / FOG_DIST, 0, 1);
    if (drawStart < 0) texPos += (0 - drawStart) * step;
    for (let y = y0; y <= y1; y++) {
      const texY = clamp(Math.floor(texPos), 0, TS - 1); texPos += step;
      const c = tex[texY * TS + texX];
      const r0 = c & 255, g0 = (c >> 8) & 255, b0 = (c >> 16) & 255;
      // warm torch tint
      const r = Math.min(255, r0 * light * 1.08) * (1 - fog) + th.fog[0] * fog;
      const g = (g0 * light) * (1 - fog) + th.fog[1] * fog;
      const b = (b0 * light * 0.92) * (1 - fog) + th.fog[2] * fog;
      pix[y * BW + x] = packRGBA(r | 0, g | 0, b | 0);
    }
  }
  // sprites
  const list = [];
  for (const s of G.sprites) list.push(s);
  for (const pr of G.projectiles) list.push({ type: "proj", x: pr.x, y: pr.y, kind: pr.kind, scale: 0.3 });
  list.sort((a, b) => ((b.x - p.x) ** 2 + (b.y - p.y) ** 2) - ((a.x - p.x) ** 2 + (a.y - p.y) ** 2));
  for (const s of list) drawSprite(s, dirX, dirY, planeX, planeY, horizon, th);
  bctx.putImageData(imgData, 0, 0);
}
function spriteImage(s) {
  const f = Math.floor(G.time * (s.kind === "bat" ? 10 : 4) + (s.anim || 0)) % 2;
  switch (s.type) {
    case "enemy": { const sk = (ENEMY[s.kind] && ENEMY[s.kind].spr) || s.kind; return s.dead ? SPR[sk + "0"] : SPR[sk + f]; }
    case "chest": return s.open ? SPR.chestOpen : SPR.chest;
    case "item": return SPR[ITEMS[s.item].icon];
    case "proj": return s.kind === "fire" ? SPR.fireball : s.kind === "frost" ? SPR.frost : SPR.ebolt;
    case "spike": return null;
    default: return SPR[s.type];
  }
}
function drawSprite(s, dirX, dirY, planeX, planeY, horizon, th) {
  const p = G.p;
  if (s.type === "spike") { drawSpikes(s, dirX, dirY, planeX, planeY, horizon); return; }
  const img = spriteImage(s); if (!img) return;
  let sx = s.x - p.x, sy = s.y - p.y;
  const invDet = 1 / (planeX * dirY - dirX * planeY);
  const tx = invDet * (dirY * sx - dirX * sy);
  const ty = invDet * (-planeY * sx + planeX * sy);
  if (ty <= 0.08) return;
  const screenX = Math.floor((BW / 2) * (1 + tx / ty));
  const aspect = img.w / img.h;
  const hgt = Math.abs(Math.floor(BH / ty * s.scale));
  const wid = Math.floor(hgt * aspect);
  // vertical offset: items/floor objects sit on floor; flying bats hover
  let floorY = horizon + Math.floor(BH / ty / 2);
  let vOff = 0;
  if (s.type === "enemy" && ENEMY[s.kind].fly) vOff = -hgt * (0.5 + Math.sin(G.time * 6 + s.anim) * 0.15);
  if (s.type === "key" || s.type === "item") vOff = -Math.abs(Math.sin(G.time * 3 + s.x)) * hgt * 0.15;
  if (s.type === "proj") vOff = -hgt * 0.6;
  const yEnd = floorY + vOff, yStart = yEnd - hgt;
  const xStart = screenX - Math.floor(wid / 2);
  let light = lightAt(ty, torchLight);
  if (s.type === "proj" || s.type === "torch") light = 1.2;
  if (s.type === "enemy" && s.hurt > 0) light = 2.2;
  const fog = clamp(ty / FOG_DIST, 0, 1);
  let alpha = 1; if (s.type === "enemy" && s.dead) alpha = clamp(s.fade / 0.6, 0, 1);
  for (let stripe = Math.max(0, xStart); stripe < Math.min(BW, xStart + wid); stripe++) {
    if (ty >= zbuf[stripe]) continue;
    const texX = Math.floor((stripe - xStart) * img.w / wid);
    for (let y = Math.max(0, yStart); y < Math.min(BH, yEnd); y++) {
      const d = y - yStart; const texY = Math.floor(d * img.h / hgt);
      const c = img.data[texY * img.w + texX];
      const a = c >>> 24; if (a < 40) continue;
      const idx = y * BW + stripe;
      let r = (c & 255) * light, g = ((c >> 8) & 255) * light, b = ((c >> 16) & 255) * light;
      r = r * (1 - fog) + th.fog[0] * fog; g = g * (1 - fog) + th.fog[1] * fog; b = b * (1 - fog) + th.fog[2] * fog;
      const al = (a / 255) * alpha;
      if (al < 0.99) { const o = pix[idx]; r = r * al + (o & 255) * (1 - al); g = g * al + ((o >> 8) & 255) * (1 - al); b = b * al + ((o >> 16) & 255) * (1 - al); }
      pix[idx] = packRGBA(Math.min(255, r) | 0, Math.min(255, g) | 0, Math.min(255, b) | 0);
    }
  }
  if (s.type === "torch") drawFlame(screenX, yStart, wid, hgt, ty, s);
  if (s.type === "enemy" && !s.dead && s.hp < s.maxhp) {
    const bw = Math.max(6, wid * 0.7); const bx = screenX - bw / 2, by = yStart - 4;
    if (ty < 8) for (let x = Math.max(0, Math.floor(bx)); x < Math.min(BW, bx + bw); x++) { if (ty >= zbuf[x]) continue; for (let y = Math.max(0, by); y < Math.min(BH, by + 2); y++) pix[y * BW + x] = packRGBA(x < bx + bw * s.hp / s.maxhp ? 230 : 50, x < bx + bw * s.hp / s.maxhp ? 40 : 10, 40); }
  }
}
function drawFlame(cx, top, wid, hgt, ty, s) {
  const fl = 0.8 + Math.sin(G.time * 17 + s.phase) * 0.15 + Math.sin(G.time * 29 + s.phase) * 0.08;
  const r = Math.max(2, wid * 0.55 * fl);
  const fy = top + hgt * 0.05;
  for (let y = Math.floor(fy - r * 2.2); y < fy + r * 0.6; y++) for (let x = Math.floor(cx - r * 1.6); x < cx + r * 1.6; x++) {
    if (x < 0 || y < 0 || x >= BW || y >= BH) continue;
    if (ty >= zbuf[x] + 0.02) continue;
    const dx = (x - cx) / r, dy = (y - fy) / r;
    const d = Math.hypot(dx, dy * 0.6 + (dy < 0 ? 0.2 : 0));
    if (d > 1.6) continue;
    const idx = y * BW + x; const o = pix[idx];
    let add = clamp(1.6 - d, 0, 1.6) / 1.6;
    const rr = Math.min(255, (o & 255) + 255 * add), gg = Math.min(255, ((o >> 8) & 255) + 170 * add * add + 40 * add), bb = Math.min(255, ((o >> 16) & 255) + 60 * add * add * add);
    pix[idx] = packRGBA(rr | 0, gg | 0, bb | 0);
  }
}
function drawSpikes(s, dirX, dirY, planeX, planeY, horizon) {
  const p = G.p; const sx = s.x - p.x, sy = s.y - p.y;
  const invDet = 1 / (planeX * dirY - dirX * planeY);
  const tx = invDet * (dirY * sx - dirX * sy), ty = invDet * (-planeY * sx + planeX * sy);
  if (ty <= 0.1) return;
  const screenX = (BW / 2) * (1 + tx / ty);
  const size = BH / ty;
  const up = (s.phase % 2.4) > 1.4;
  const floorY = horizon + size / 2;
  const plateW = size * 0.7;
  const light = lightAt(ty, torchLight);
  for (let x = Math.floor(screenX - plateW / 2); x < screenX + plateW / 2; x++) {
    if (x < 0 || x >= BW || ty >= zbuf[x]) continue;
    for (let y = Math.floor(floorY - size * 0.06); y < Math.min(BH, floorY + size * 0.06); y++) { if (y < 0) continue; pix[y * BW + x] = packRGBA(40 * light, 38 * light, 44 * light); }
    if (up) { const rel = Math.abs(x - screenX) / (plateW / 2); const spikeH = size * 0.28 * (1 - ((rel * 4) % 1) * 0.8); for (let y = Math.floor(floorY - spikeH); y < floorY; y++) { if (y < 0 || y >= BH) continue; pix[y * BW + x] = packRGBA(200 * light, 200 * light, 210 * light); } }
  }
}

function drawWeapon() {
  const p = G.p; const w = BW, h = BH;
  const swing = p.swing > 0 ? 1 - p.swing / 0.42 : 0;
  const bobX = Math.cos(G.bob * 0.5) * w * 0.01, bobY = Math.abs(Math.sin(G.bob * 0.5)) * h * 0.015;
  bctx.save();
  const baseX = w * 0.66 + bobX, baseY = h * 1.02 + bobY;
  let ang = -0.55, ox = 0, oy = 0;
  if (p.swing > 0) { const s = Math.sin(swing * Math.PI); ang = -0.55 - s * 1.1; ox = -s * w * 0.22; oy = s * h * 0.05; }
  const staff = p.weapon && ITEMS[p.weapon].icon === "staff";
  bctx.translate(baseX + ox, baseY + oy); bctx.rotate(ang);
  const L = h * 0.62, Wd = w * 0.035;
  if (staff) {
    bctx.fillStyle = "#7a5230"; bctx.fillRect(-Wd * 0.35, -L * 0.9, Wd * 0.7, L * 0.9);
    const grd = bctx.createRadialGradient(0, -L * 0.95, 1, 0, -L * 0.95, Wd * 2.2);
    grd.addColorStop(0, "#ffffff"); grd.addColorStop(0.4, p.spell === "frost" ? "#7fd8ff" : p.spell === "heal" ? "#9dffb0" : "#ffb347"); grd.addColorStop(1, "rgba(255,120,40,0)");
    bctx.fillStyle = grd; bctx.beginPath(); bctx.arc(0, -L * 0.95, Wd * 2.2, 0, TAU); bctx.fill();
  } else {
    // blade
    const tier = p.weapon ? ITEMS[p.weapon].atk : 0;
    const grd = bctx.createLinearGradient(-Wd, 0, Wd, 0);
    grd.addColorStop(0, tier >= 10 ? "#bff0ff" : "#f4f6ff"); grd.addColorStop(0.5, tier >= 10 ? "#6fc8ff" : "#c3c9dc"); grd.addColorStop(1, "#7d859e");
    bctx.fillStyle = grd; bctx.beginPath(); bctx.moveTo(-Wd * 0.55, -L * 0.22); bctx.lineTo(-Wd * 0.45, -L * 0.86); bctx.lineTo(0, -L); bctx.lineTo(Wd * 0.45, -L * 0.86); bctx.lineTo(Wd * 0.55, -L * 0.22); bctx.closePath(); bctx.fill();
    bctx.strokeStyle = "rgba(255,255,255,.6)"; bctx.lineWidth = 1; bctx.beginPath(); bctx.moveTo(0, -L * 0.25); bctx.lineTo(0, -L * 0.92); bctx.stroke();
    // guard
    bctx.fillStyle = "#d4af37"; bctx.fillRect(-Wd * 1.8, -L * 0.22, Wd * 3.6, L * 0.05);
    // grip + hand
    bctx.fillStyle = "#5a3a22"; bctx.fillRect(-Wd * 0.45, -L * 0.17, Wd * 0.9, L * 0.2);
    bctx.fillStyle = "#d9a37a"; bctx.beginPath(); bctx.ellipse(0, -L * 0.06, Wd * 1.3, L * 0.08, 0, 0, TAU); bctx.fill();
    bctx.fillStyle = "#3b5a3a"; bctx.fillRect(-Wd * 1.6, L * 0.0, Wd * 3.2, L * 0.3);
  }
  bctx.restore();
  // shield if equipped
  if (p.shield) {
    bctx.save(); bctx.translate(w * 0.12 + bobX, h * 0.95 - bobY);
    bctx.fillStyle = "#5a6ea0"; bctx.beginPath(); bctx.moveTo(-w * 0.08, -h * 0.2); bctx.lineTo(w * 0.08, -h * 0.2); bctx.lineTo(w * 0.07, -h * 0.05); bctx.lineTo(0, h * 0.04); bctx.lineTo(-w * 0.07, -h * 0.05); bctx.closePath(); bctx.fill();
    bctx.strokeStyle = "#d4af37"; bctx.lineWidth = 2; bctx.stroke(); bctx.restore();
  }
}
function drawMinimap() {
  if (!save.minimap) return;
  const F = G.floor, p = G.p;
  const size = Math.min(view.w, view.h) * (view.w < 600 ? 0.3 : 0.24);
  const cell = size / 18;
  const ox = view.w - size - 8, oy = 58 + (view.w < 600 ? 0 : 0);
  ctx.save();
  ctx.globalAlpha = 0.82; ctx.fillStyle = "#0a0712"; ctx.fillRect(ox - 3, oy - 3, size + 6, size + 6);
  ctx.beginPath(); ctx.rect(ox, oy, size, size); ctx.clip();
  const px = Math.floor(p.x), py = Math.floor(p.y);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (!G.seen[y * MW + x]) continue;
    const sx = ox + size / 2 + (x - p.x) * cell, sy = oy + size / 2 + (y - p.y) * cell;
    const c = F.map[y * MW + x];
    ctx.fillStyle = c === 0 ? "#5d5475" : c === 4 || c === 9 ? "#b08040" : c === 5 ? "#e0b040" : c === 6 ? "#7a6f9a" : "#2a2440";
    ctx.fillRect(sx, sy, cell + 0.5, cell + 0.5);
  }
  for (const s of G.sprites) {
    const xi = Math.floor(s.x), yi = Math.floor(s.y); if (!G.seen[yi * MW + xi]) continue;
    const sx = ox + size / 2 + (s.x - p.x) * cell, sy = oy + size / 2 + (s.y - p.y) * cell;
    if (s.type === "enemy" && !s.dead) ctx.fillStyle = isBossKind(s.kind) ? "#ff3b3b" : "#ff6b6b";
    else if (s.type === "stairs") ctx.fillStyle = "#4de0e8";
    else if (s.type === "key") ctx.fillStyle = "#ffd166";
    else if (s.type === "chest") ctx.fillStyle = "#c89050";
    else continue;
    ctx.beginPath(); ctx.arc(sx, sy, cell * 0.35, 0, TAU); ctx.fill();
  }
  const cx = ox + size / 2, cy = oy + size / 2;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(cx + Math.cos(p.a) * cell * 0.8, cy + Math.sin(p.a) * cell * 0.8); ctx.lineTo(cx + Math.cos(p.a + 2.5) * cell * 0.5, cy + Math.sin(p.a + 2.5) * cell * 0.5); ctx.lineTo(cx + Math.cos(p.a - 2.5) * cell * 0.5, cy + Math.sin(p.a - 2.5) * cell * 0.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.strokeRect(ox - 3, oy - 3, size + 6, size + 6);
}

let menuAngle = 0;
function draw() {
  const { w, h, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (G.floor && G.p) {
    render3D();
    if (G.state === "play" || G.state === "paused" || G.state === "inv" || G.state === "level" || G.state === "over") drawWeapon();
    ctx.imageSmoothingEnabled = false;
    const sh = G.shake; ctx.drawImage(buf, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, w, h);
    // hurt overlay & low hp vignette
    if (G.hurtFlash > 0) { ctx.fillStyle = "rgba(200,20,30," + (G.hurtFlash * 1.1) + ")"; ctx.fillRect(0, 0, w, h); }
    if (G.p.hp < G.p.maxhp * 0.3 && G.state === "play") { const a = 0.18 + Math.sin(G.time * 5) * 0.08; const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7); g.addColorStop(0, "rgba(150,0,0,0)"); g.addColorStop(1, "rgba(150,0,0," + a + ")"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    for (const q of G.particles) { ctx.globalAlpha = clamp(q.life * 1.5, 0, 1); ctx.fillStyle = q.color; ctx.font = "bold 18px system-ui"; ctx.textAlign = "center"; ctx.fillText(q.text, w / 2 + (q.x - G.p.x) * 10, h * 0.42 - (0.8 - q.life) * 40); }
    ctx.globalAlpha = 1;
    // crosshair
    if (G.state === "play") { ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(w / 2 - 6, h / 2); ctx.lineTo(w / 2 + 6, h / 2); ctx.moveTo(w / 2, h / 2 - 6); ctx.lineTo(w / 2, h / 2 + 6); ctx.stroke(); }
    if (G.state !== "menu") drawMinimap();
    // boss bar
    const boss = G.enemies.find((e) => isBossKind(e.kind) && !e.dead);
    if (boss && G.state === "play") { const bw = Math.min(420, w * 0.6); ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(w / 2 - bw / 2, 60, bw, 14); ctx.fillStyle = "#c1121f"; ctx.fillRect(w / 2 - bw / 2 + 2, 62, (bw - 4) * boss.hp / boss.maxhp, 10); ctx.fillStyle = "#fff"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText("DEPTHS LORD", w / 2, 71); }
    // interaction hint
    if (G.state === "play") {
      const hint = interactHint();
      if (hint) { ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; const tw = ctx.measureText(hint).width + 20; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(w / 2 - tw / 2, h * 0.6, tw, 26); ctx.fillStyle = "#ffe8a0"; ctx.fillText(hint, w / 2, h * 0.6 + 18); }
    }
  } else {
    // title backdrop
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1c1230"); g.addColorStop(1, "#07050c"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
function interactHint() {
  const p = G.p;
  for (let t = 0.3; t <= 1.3; t += 0.2) {
    const c = cellAt(p.x + Math.cos(p.a) * t, p.y + Math.sin(p.a) * t);
    if (c === 4) return document.body.classList.contains("touch") ? "Tap Use to open" : "Press E to open";
    if (c === 5) return (document.body.classList.contains("touch") ? "Tap Use" : "Press E") + (p.keys > 0 ? " to unlock" : " — locked");
    if (c === 6) return document.body.classList.contains("touch") ? "Tap Use to push" : "Press E to push";
    if (c !== 0 && c !== 9) break;
  }
  for (const s of G.sprites) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < 1.3 && s.type === "chest" && !s.open) return document.body.classList.contains("touch") ? "Tap Use to open chest" : "Press E to open chest"; }
  return "";
}

/* ---------------- screens ---------------- */
const screens = ["menuScreen", "pauseScreen", "invScreen", "levelScreen", "overScreen", "scoresScreen", "settingsScreen"];
let returnTo = "menuScreen";
function showScreen(id) {
  screens.forEach((s) => $("#" + s).hidden = s !== id);
  const inGame = !!G.floor && G.state !== "menu";
  $("#hud").hidden = !inGame;
  $("#touch").classList.toggle("on", inGame && G.state === "play");
  if (!inGame) $("#hud").hidden = true;
}
function startRun(mode) {
  G.mode = mode; G.runSeed = (Math.random() * 1e9) | 0; G.kills = 0; pendingLevels = 0;
  G.p = newPlayer();
  if (isPro()) { G.p.gold += 25; G.p.inv.push("potionHp"); }
  G.state = "play";
  loadFloor(1);
  showScreen(null); Snd.ambience(true);
  updateHud();
}
function pause() { if (G.state !== "play") return; G.state = "paused"; clearInput(); showScreen("pauseScreen"); saveRun(); }
function resume() { if (G.state !== "paused" && G.state !== "inv") return; G.state = "play"; showScreen(null); }
function quitToMenu() { if (G.state === "play" || G.state === "paused" || G.state === "inv") saveRun(); G.state = "menu"; clearInput(); Snd.ambience(false); refreshMenu(); showScreen("menuScreen"); }
function clearInput() { for (const k in Input) Input[k] = false; }

/* save / continue */
function saveRun() {
  if (!G.floor || !G.p || G.state === "over" || G.p.dead) return;
  try {
    const data = { mode: G.mode, depth: G.depth, seed: G.runSeed, kills: G.kills, p: G.p, map: Array.from(G.floor.map), seen: Array.from(G.seen),
      sprites: G.sprites.filter((s) => s.type !== "enemy").map((s) => Object.assign({}, s)), enemies: G.enemies.filter((e) => !e.dead).map((e) => Object.assign({}, e, { fade: 0 })) };
    localStorage.setItem(RUN_KEY, JSON.stringify(data));
  } catch (e) {}
}
function hasRun() { try { return !!localStorage.getItem(RUN_KEY); } catch (e) { return false; } }
function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) {} }
function continueRun() {
  try {
    const d = JSON.parse(localStorage.getItem(RUN_KEY)); if (!d) return;
    G.mode = d.mode; G.runSeed = d.seed; G.kills = d.kills; G.p = d.p; G.p.dead = false;
    loadFloor(d.depth);
    G.floor.map = Uint8Array.from(d.map); G.seen = Uint8Array.from(d.seen);
    G.sprites = d.sprites.concat([]); G.enemies = [];
    for (const e of d.enemies) { G.enemies.push(e); G.sprites.push(e); }
    G.state = "play"; showScreen(null); Snd.ambience(true); updateHud();
  } catch (e) { clearRun(); refreshMenu(); }
}
function refreshMenu() {
  $("#continueBtn").hidden = !hasRun();
  $("#endlessLock").textContent = isPro() ? "PRO ✓" : "✦ PRO";
  $$("#modeList .card-opt").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === G.mode)));
}

/* inventory UI */
let selItem = -1;
function openInventory() {
  if (!(G.state === "play" || G.state === "paused")) return;
  G.fromPause = G.state === "paused"; G.state = "inv"; clearInput(); selItem = -1; renderInventory(); showScreen("invScreen");
}
function renderInventory() {
  const p = G.p;
  $("#invGold").textContent = p.gold + " gold · 🔑 " + p.keys;
  $("#equipSlots").innerHTML = [["Weapon", p.weapon], ["Shield", p.shield], ["Spell", null]].map(([n, id]) => '<div><small style="color:var(--muted)">' + n + '</small><br>' + (n === "Spell" ? spellLabel(p.spell) : id ? ITEMS[id].name : "—") + "</div>").join("");
  const grid = $("#invGrid"); grid.innerHTML = "";
  for (let i = 0; i < 12; i++) {
    const b = document.createElement("button"); b.type = "button";
    const id = p.inv[i];
    if (id) { const ic = SPR[ITEMS[id].icon]; const c = document.createElement("canvas"); c.width = ic.w; c.height = ic.h; c.getContext("2d").drawImage(ic.c, 0, 0); c.style.width = "60%"; c.style.imageRendering = "pixelated"; b.appendChild(c); const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = ITEMS[id].name; b.appendChild(nm); if (p.weapon === id || p.shield === id) b.classList.add("eq"); }
    if (i === selItem) b.style.outline = "3px solid #fff";
    b.addEventListener("click", () => { selItem = id ? i : -1; renderInventory(); $("#itemInfo").textContent = id ? ITEMS[id].name + " — " + ITEMS[id].desc : "Empty slot"; });
    grid.appendChild(b);
  }
  const id = p.inv[selItem];
  $("#itemUseBtn").disabled = !id; $("#itemDropBtn").disabled = !id;
  if (id) $("#itemUseBtn").textContent = ITEMS[id].type === "use" ? "Drink" : (p.weapon === id || p.shield === id) ? "Unequip" : "Equip"; else $("#itemUseBtn").textContent = "Use / Equip";
  $("#statsBox").innerHTML = "<div>Attack<br><strong>" + (p.atk + (p.weapon ? ITEMS[p.weapon].atk : 0)) + "</strong></div><div>Defense<br><strong>" + (p.def + (p.shield ? ITEMS[p.shield].def : 0)) + "</strong></div><div>Spell<br><strong>" + ((p.weapon && ITEMS[p.weapon].mag) || 0) + "</strong></div><div>Level<br><strong>" + p.lvl + "</strong></div><div>XP<br><strong>" + p.xp + "/" + xpNeed(p.lvl) + "</strong></div><div>Floor<br><strong>" + G.depth + "</strong></div>";
}
$("#itemUseBtn").addEventListener("click", () => {
  const p = G.p, id = p.inv[selItem]; if (!id) return; const it = ITEMS[id];
  if (it.type === "use") { if (it.hp || it.mp) { if (it.hp) p.hp = Math.min(p.maxhp, p.hp + it.hp); if (it.mp) p.mp = Math.min(p.maxmp, p.mp + it.mp); } else if (id === "potionHp") p.hp = Math.min(p.maxhp, p.hp + 40); else p.mp = Math.min(p.maxmp, p.mp + 30); p.inv.splice(selItem, 1); selItem = -1; Snd.play("heal"); }
  else if (it.type === "weapon") { p.weapon = p.weapon === id ? null : id; Snd.play("pickup"); }
  else if (it.type === "shield") { p.shield = p.shield === id ? null : id; Snd.play("pickup"); }
  renderInventory(); updateHud();
});
$("#itemDropBtn").addEventListener("click", () => { const p = G.p, id = p.inv[selItem]; if (!id) return; if (p.weapon === id) p.weapon = null; if (p.shield === id) p.shield = null; p.inv.splice(selItem, 1); G.sprites.push({ type: "item", item: id, x: p.x + Math.cos(p.a) * 0.6, y: p.y + Math.sin(p.a) * 0.6, scale: 0.35 }); selItem = -1; renderInventory(); });
function switchSpell() { const p = G.p; const order = SPELL_ORDER.filter((id, i) => i < 2 || p.lvl >= 3 + Math.max(0, i - 2)); if (!order.includes(p.spell)) order.unshift(p.spell); p.spell = order[(order.indexOf(p.spell) + 1) % order.length]; log("Spell: " + p.spell); Snd.play("pickup"); if (G.state === "inv") renderInventory(); updateHud(); }
$("#spellSwitchBtn").addEventListener("click", switchSpell);

/* level up */
function showLevelUp() {
  G.state = "level"; clearInput();
  $("#levelTitle").textContent = "Level " + G.p.lvl + "!";
  const opts = [
    { n: "⚔ Warrior", d: "+3 attack", f: (p) => p.atk += 3 },
    { n: "🛡 Guardian", d: "+2 defense, +15 max health", f: (p) => { p.def += 2; p.maxhp += 15; p.hp += 15; } },
    { n: "✦ Arcanist", d: "+20 max mana, spells stronger", f: (p) => { p.maxmp += 20; p.mp = p.maxmp; p.atk += 0; p.spellBonus = (p.spellBonus || 0) + 3; } },
    { n: "❤ Vitality", d: "Full heal and +10 max health", f: (p) => { p.maxhp += 10; p.hp = p.maxhp; } }
  ];
  const box = $("#levelChoices"); box.innerHTML = "";
  const chosen = []; while (chosen.length < 3) { const o = pick(opts); if (!chosen.includes(o)) chosen.push(o); }
  for (const o of chosen) { const b = document.createElement("button"); b.type = "button"; b.className = "card-opt"; b.innerHTML = "<span><strong>" + o.n + "</strong><small>" + o.d + "</small></span>"; b.addEventListener("click", () => { o.f(G.p); pendingLevels--; G.state = "play"; showScreen(null); if (pendingLevels > 0) showLevelUp(); updateHud(); }); box.appendChild(b); }
  showScreen("levelScreen");
}

/* records */
function showRecords() {
  const body = $("#scoreBody"); body.innerHTML = "";
  const rows = [["Deepest floor", save.deepest], ["Quest victories", save.wins]];
  rows.forEach(([a, b]) => { const tr = document.createElement("tr"); tr.innerHTML = "<td>" + a + "</td><td style='text-align:right;font-weight:700'>" + b + "</td>"; body.appendChild(tr); });
  if (!save.records.length) { const tr = document.createElement("tr"); tr.innerHTML = "<td colspan=2 style='color:var(--muted)'>No runs yet.</td>"; body.appendChild(tr); }
  save.records.forEach((r, i) => { const tr = document.createElement("tr"); tr.innerHTML = "<td>" + (i + 1) + ". " + (r.mode === "quest" ? "Quest" : "Endless") + (r.won ? " ✓" : "") + "</td><td style='text-align:right'>Floor " + r.depth + " · Lv " + r.lvl + " · " + r.kills + " kills</td>"; body.appendChild(tr); });
  showScreen("scoresScreen");
}

/* ---------------- events: keyboard ---------------- */
const keyMap = { w: "fwd", ArrowUp: "fwd", s: "back", ArrowDown: "back", ArrowLeft: "tl", ArrowRight: "tr", a: "tl", d: "tr", q: "sl", e: "sr" };
window.addEventListener("keydown", (ev) => {
  if (ev.target && (ev.target.tagName === "INPUT")) return;
  Snd.init();
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(ev.key)) ev.preventDefault();
  if (G.state === "menu" && k === "Enter") { $("#playBtn").click(); return; }
  if (k === "p" || k === "Escape") { if (G.state === "play") pause(); else if (G.state === "paused") resume(); else if (G.state === "inv") closeInv(); return; }
  if ((k === "i" || k === "Tab")) { if (G.state === "play") openInventory(); else if (G.state === "inv") closeInv(); return; }
  if (G.state !== "play") return;
  // a/d strafe if shift? Keep a/d as turn per spec? Spec says WASD. Use A/D turn, Q/E strafe. But E is interact too. Use E for interact, strafe with Q and... let strafe be Z/C too.
  if (k === "m") { save.minimap = !save.minimap; persist(); syncSettings(); return; }
  if (k === "e" || k === "Enter") { interact(); return; }
  if (k === " " || k === "Control") { attack(); return; }
  if (k === "f") { castSpell(); return; }
  if (k === "r") { switchSpell(); return; }
  if (k === "z") { Input.sl = true; return; }
  if (k === "c" || k === "x") { Input.sr = true; return; }
  if (keyMap[k]) { if (k === "e") return; Input[keyMap[k]] = true; keys[k] = true; }
});
window.addEventListener("keyup", (ev) => {
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (k === "z") Input.sl = false;
  if (k === "c" || k === "x") Input.sr = false;
  if (keyMap[k] && k !== "e") Input[keyMap[k]] = false;
});
function closeInv() { G.state = G.fromPause ? "paused" : "play"; showScreen(G.fromPause ? "pauseScreen" : null); saveRun(); }

// mouse look & attack
let drag = null;
cv.addEventListener("pointerdown", (ev) => {
  Snd.init();
  if (ev.pointerType === "touch") document.body.classList.add("touch");
  if (G.state !== "play") return;
  drag = { id: ev.pointerId, x: ev.clientX, moved: 0, touch: ev.pointerType === "touch" };
});
cv.addEventListener("pointermove", (ev) => {
  if (!drag || drag.id !== ev.pointerId || G.state !== "play") return;
  const dx = ev.clientX - drag.x; drag.x = ev.clientX; drag.moved += Math.abs(dx);
  if (!drag.touch && ev.buttons === 0) return;
  G.p.a += dx * 0.005 * save.sens;
});
cv.addEventListener("pointerup", (ev) => { if (drag && drag.id === ev.pointerId) { if (!drag.touch && drag.moved < 4) attack(); drag = null; } });
cv.addEventListener("pointercancel", () => drag = null);
window.addEventListener("contextmenu", (e) => e.preventDefault());

// touch controls
$$("#touch [data-k]").forEach((b) => {
  const k = b.dataset.k;
  const down = (e) => { e.preventDefault(); Snd.init(); document.body.classList.add("touch"); b.setPointerCapture && b.setPointerCapture(e.pointerId);
    if (k === "atk") attack(); else if (k === "spell") castSpell(); else if (k === "use") interact(); else Input[k] = true; };
  const up = () => { if (Input[k] !== undefined) Input[k] = false; };
  b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
});
window.addEventListener("blur", () => { if (G.state === "play") pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && G.state === "play") pause(); });

/* buttons */
$("#playBtn").addEventListener("click", () => { Snd.init(); if (G.mode === "endless" && !isPro()) { openPaywall("Endless Descent is part of DungeonSynth Pro."); return; } startRun(G.mode); });
$$("#modeList .card-opt").forEach((b) => b.addEventListener("click", () => { if (b.dataset.mode === "endless" && !isPro()) { openPaywall("Endless Descent is part of DungeonSynth Pro."); return; } G.mode = b.dataset.mode; refreshMenu(); }));
$("#continueBtn").addEventListener("click", () => { Snd.init(); continueRun(); });
$("#pauseBtn").addEventListener("click", pause);
$("#resumeBtn").addEventListener("click", resume);
$("#quitBtn").addEventListener("click", quitToMenu);
$("#invBtn").addEventListener("click", openInventory);
$("#pauseInvBtn").addEventListener("click", openInventory);
$("#invBack").addEventListener("click", closeInv);
$("#mapBtn").addEventListener("click", () => { save.minimap = !save.minimap; persist(); syncSettings(); });
$("#againBtn").addEventListener("click", () => { Snd.init(); startRun(G.mode); });
$("#overMenuBtn").addEventListener("click", () => { G.floor = null; G.state = "menu"; refreshMenu(); showScreen("menuScreen"); });
$("#scoresBtn").addEventListener("click", () => { returnTo = "menuScreen"; showRecords(); });
$("#overScoresBtn").addEventListener("click", () => { returnTo = "overScreen"; showRecords(); });
$("#scoresBack").addEventListener("click", () => showScreen(returnTo));
$("#settingsBtn").addEventListener("click", () => showScreen("settingsScreen"));
$("#settingsBack").addEventListener("click", () => showScreen("menuScreen"));
$("#soundToggle").addEventListener("change", (e) => { save.sound = e.target.checked; persist(); Snd.ambience(G.state === "play" && save.sound); });
$("#minimapToggle").addEventListener("change", (e) => { save.minimap = e.target.checked; persist(); });
$("#sensRange").addEventListener("input", (e) => { save.sens = Number(e.target.value); persist(); });
function syncSettings() { $("#soundToggle").checked = save.sound; $("#minimapToggle").checked = save.minimap; $("#sensRange").value = String(save.sens); }

/* ---------------- monetization ---------------- */
function openDialog(d) { if (typeof d.showModal === "function") { if (!d.open) d.showModal(); } else d.setAttribute("open", ""); }
function closeDialog(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); if (G.state === "play") pause(); }
function setProPreview(on) { proPreview = !!on; try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {} applyPlan(); refreshMenu(); }
function applyPlan() {
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.checked = proPreview);
  const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.style.background = proPreview ? "linear-gradient(135deg,#f6c453,#e0921a)" : ""; st.style.color = proPreview ? "#3a2600" : "";
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview; $("#proBtn").textContent = proPreview ? "✦ Pro active" : "✦ DungeonSynth Pro";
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
$$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: Endless Descent unlocked" : "Pro Preview off: free tier"); }));
$$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2800); }
window.JonidgeMonetization = {
  app: "dungeon-synth", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.DungeonSynth = { G, loadFloor, startRun, genFloor, ITEMS, ENEMY, THEMES, isBossKind, SPELL_ORDER, XSPELLS };

/* ---------------- loop ---------------- */
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
buildSprites();
G.mode = "quest";
syncSettings(); applyPlan(); refreshMenu(); showScreen("menuScreen"); resize();
if ("ontouchstart" in window) document.body.classList.add("touch");
requestAnimationFrame(frame);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
})();
