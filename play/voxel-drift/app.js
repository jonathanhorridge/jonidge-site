/* VoxelDrift — top-down drift racer with pseudo-3D extruded scenery. Jonidge. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }

/* ---------------- storage ---------------- */
const KEY = "jonidge.voxeldrift.v1";
const PRO_KEY = "jonidge.voxeldrift.proPreview";
const defaults = () => ({
  coins: 300, car: 0, owned: [0], upgrades: {}, paints: {}, selPaint: {},
  best: {}, ghosts: {}, settings: { sound: true, auto: true, assist: true, ghost: true, tilt: true }, races: 0
});
let save = defaults();
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(defaults(), JSON.parse(raw)); } catch (e) {}
save.settings = Object.assign(defaults().settings, save.settings || {});
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

/* ---------------- data ---------------- */
const CARS = [
  { id: 0, name: "Pebble", desc: "A friendly starter hatch with balanced grip.", price: 0, pro: false, speed: 5, accel: 5, grip: 6, boost: 4, paints: ["#f2c14e", "#e8e8f0", "#3a7bd5"] },
  { id: 1, name: "Foxfire", desc: "Light and nimble, quick to rotate into a drift.", price: 600, pro: false, speed: 6, accel: 7, grip: 5, boost: 5, paints: ["#ff6b3d", "#ffd166", "#2b2d42"] },
  { id: 2, name: "Glacier", desc: "Stable rear end, forgiving for long slides.", price: 1200, pro: false, speed: 6, accel: 5, grip: 8, boost: 5, paints: ["#8be9fd", "#f8f8ff", "#5e60ce"] },
  { id: 3, name: "Comet GT", desc: "High top speed for sweeping circuits.", price: 0, pro: true, speed: 9, accel: 6, grip: 6, boost: 6, paints: ["#ff3b6b", "#1b1b2f", "#f5f5f5"] },
  { id: 4, name: "Volt RS", desc: "Explosive acceleration out of hairpins.", price: 0, pro: true, speed: 7, accel: 9, grip: 6, boost: 7, paints: ["#9dff3b", "#202040", "#c77dff"] },
  { id: 5, name: "Nebula X", desc: "A turbo monster with a huge boost tank.", price: 0, pro: true, speed: 8, accel: 8, grip: 7, boost: 9, paints: ["#b388ff", "#0d1b2a", "#ffd60a"] }
];
const UP_COST = [150, 300, 500];
const TRACKS = [
  { id: "sunset", name: "Sunset Highway", pro: false, seed: 11, sky: ["#ff9a5a", "#ffd6a5"], ground: "#c98a5b", road: "#4a4458", curb: "#ff5f5f", line: "#ffe8c8", deco: "cactus", decoCol: "#3f7d4a", pts: [[0,0],[700,-80],[1300,120],[1500,600],[1200,1000],[600,950],[200,1200],[-300,900],[-450,400],[-300,80]], width: 150, laps: 3 },
  { id: "alpine", name: "Alpine Hairpins", pro: false, seed: 22, sky: ["#8ecae6", "#e0fbfc"], ground: "#6f9a5d", road: "#454552", curb: "#ffffff", line: "#ffffff", deco: "pine", decoCol: "#1f5a34", pts: [[0,0],[500,0],[700,200],[500,380],[100,380],[0,600],[250,800],[700,820],[1000,650],[1150,300],[1000,-150],[500,-350],[-100,-300],[-300,-120]], width: 125, laps: 3 },
  { id: "docks", name: "Neon Docks", pro: true, seed: 33, sky: ["#120a2e", "#2b1b5a"], ground: "#1a1640", road: "#2a2550", curb: "#ff3fd1", line: "#3ff0ff", deco: "crate", decoCol: "#ff3fd1", pts: [[0,0],[600,0],[600,300],[1000,300],[1000,-100],[1500,-100],[1500,500],[1100,800],[500,700],[300,1000],[-200,900],[-300,400]], width: 135, laps: 3 },
  { id: "canyon", name: "Canyon Switchbacks", pro: true, seed: 44, sky: ["#ffb36b", "#ffe0b2"], ground: "#b5623a", road: "#5a4640", curb: "#ffd166", line: "#fff3d6", deco: "rock", decoCol: "#8a4327", pts: [[0,0],[400,-100],[600,100],[400,300],[700,450],[1100,350],[1200,650],[900,850],[1200,1100],[800,1300],[300,1200],[100,900],[300,650],[-100,450],[-250,200]], width: 120, laps: 3 },
  { id: "glacier", name: "Glacier Circuit", pro: true, seed: 55, sky: ["#bde0fe", "#f1fafe"], ground: "#dbeeff", road: "#6b7f99", curb: "#4cc9f0", line: "#ffffff", deco: "ice", decoCol: "#9fd3f0", pts: [[0,0],[800,0],[1100,250],[900,500],[1200,800],[800,1050],[300,1000],[100,750],[-300,800],[-500,450],[-300,150]], width: 145, laps: 3 },
  { id: "cyber", name: "Cyber Ring", pro: true, seed: 66, sky: ["#05030f", "#16103a"], ground: "#0b0820", road: "#1c1838", curb: "#00f5d4", line: "#f72585", deco: "tower", decoCol: "#00f5d4", pts: [[0,0],[500,-200],[1100,-150],[1400,200],[1300,700],[900,900],[1000,1200],[500,1350],[0,1150],[-300,800],[-100,500],[-400,250],[-300,-100]], width: 140, laps: 3 }
];

/* ---------------- rng ---------------- */
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- track building ---------------- */
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function buildTrack(def) {
  const P = def.pts, n = P.length, pts = [];
  const step = 14;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const cnt = Math.max(4, Math.round(segLen / step));
    for (let k = 0; k < cnt; k++) {
      const t = k / cnt;
      pts.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  // smooth once
  for (let pass = 0; pass < 2; pass++) {
    const c = pts.map(p => ({ x: p.x, y: p.y }));
    for (let i = 0; i < pts.length; i++) {
      const a = c[(i - 1 + c.length) % c.length], b = c[i], d = c[(i + 1) % c.length];
      pts[i].x = (a.x + 2 * b.x + d.x) / 4; pts[i].y = (a.y + 2 * b.y + d.y) / 4;
    }
  }
  const N = pts.length;
  let len = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N];
    a.s = len; len += Math.hypot(b.x - a.x, b.y - a.y);
    const pr = pts[(i - 1 + N) % N];
    a.tx = b.x - pr.x; a.ty = b.y - pr.y;
    const L = Math.hypot(a.tx, a.ty) || 1; a.tx /= L; a.ty /= L;
    a.nx = -a.ty; a.ny = a.tx;
  }
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 3 + N) % N], b = pts[(i + 3) % N];
    pts[i].curv = Math.abs(angDiff(Math.atan2(b.ty, b.tx), Math.atan2(a.ty, a.tx)));
  }
  // scenery
  const rnd = mulberry(def.seed), deco = [];
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  minX -= 500; maxX += 500; minY -= 500; maxY += 500;
  const count = 260;
  for (let k = 0; k < count; k++) {
    const x = lerp(minX, maxX, rnd()), y = lerp(minY, maxY, rnd());
    const near = nearest(pts, x, y, -1);
    const d = Math.hypot(pts[near.i].x - x, pts[near.i].y - y);
    if (d < def.width / 2 + 40) continue;
    deco.push({ x, y, r: 10 + rnd() * 16, h: 0.5 + rnd() * 0.9, t: rnd() });
  }
  const pads = [];
  for (let k = 1; k <= 3; k++) { const i = Math.floor(N * k / 3.5 + N * 0.08) % N; pads.push({ i, lat: (k % 2 ? -1 : 1) * def.width * 0.22 }); }
  const cps = [];
  for (let k = 0; k < 8; k++) cps.push(Math.floor(N * k / 8));
  return { def, pts, N, len, deco, pads, cps, bounds: { minX, minY, maxX, maxY }, halfW: def.width / 2 };
}
function nearest(pts, x, y, hint) {
  const N = pts.length; let best = -1, bd = Infinity;
  if (hint >= 0) {
    for (let k = -14; k <= 14; k++) { const i = (hint + k + N) % N; const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
  } else {
    for (let i = 0; i < N; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
  }
  return { i: best, d: Math.sqrt(bd) };
}
const trackCache = {};
function getTrack(id) { if (!trackCache[id]) { const d = TRACKS.find(t => t.id === id) || TRACKS[0]; trackCache[id] = buildTrack(d); } return trackCache[id]; }

/* ---------------- audio ---------------- */
const Audio = (() => {
  let ctx = null, master = null, eng = null, engGain = null, screech = null, scrGain = null, noiseBuf = null;
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = save.settings.sound ? 0.5 : 0; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function setSound(on) { if (master) master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.05); }
  function engineStart() {
    if (!ctx || eng) return;
    eng = ctx.createOscillator(); eng.type = "sawtooth";
    const o2 = ctx.createOscillator(); o2.type = "square";
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 700;
    engGain = ctx.createGain(); engGain.gain.value = 0;
    eng.connect(filt); o2.connect(filt); filt.connect(engGain); engGain.connect(master);
    eng.frequency.value = 60; o2.frequency.value = 30; eng.start(); o2.start(); eng._o2 = o2;
    screech = ctx.createBufferSource(); screech.buffer = noiseBuf; screech.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 6;
    scrGain = ctx.createGain(); scrGain.gain.value = 0;
    screech.connect(bp); bp.connect(scrGain); scrGain.connect(master); screech.start();
  }
  function engineUpdate(speed, throttle, drift, boost, on) {
    if (!eng) return;
    const rpm = 55 + speed * 0.42 + throttle * 18 + (boost ? 30 : 0);
    eng.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.05);
    eng._o2.frequency.setTargetAtTime(rpm * 0.5, ctx.currentTime, 0.05);
    engGain.gain.setTargetAtTime(on ? 0.05 + throttle * 0.04 : 0, ctx.currentTime, 0.08);
    scrGain.gain.setTargetAtTime(on && drift ? 0.12 : 0, ctx.currentTime, 0.05);
  }
  function engineStop() { if (engGain) engGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); if (scrGain) scrGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); }
  function tone(freq, dur, type = "sine", vol = 0.2, slide = 0) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(ctx.currentTime + dur + 0.02);
  }
  return { init, setSound, engineStart, engineUpdate, engineStop, tone, noise,
    beep: () => tone(520, 0.15, "square", 0.15), go: () => tone(880, 0.4, "square", 0.18),
    boost: () => { noise(0.5, 0.25, 1800); tone(300, 0.4, "sawtooth", 0.08, 500); },
    bump: () => noise(0.15, 0.3, 400), lap: () => { tone(660, 0.12, "triangle", 0.2); setTimeout(() => tone(990, 0.2, "triangle", 0.2), 120); },
    finish: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.2), i * 140)); },
    click: () => tone(700, 0.06, "square", 0.08), pad: () => tone(500, 0.25, "sine", 0.15, 600) };
})();

/* ---------------- monetization ---------------- */
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }
function setProPreview(on) {
  proPreview = !!on;
  try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  $("#adSlot").hidden = proPreview;
  document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview;
  $("#menuPro").textContent = proPreview ? "✦ Pro Active" : "✦ VoxelDrift Pro";
  $("#menuStatus").textContent = proPreview ? "✦ Pro" : "Free";
  if (!proPreview) {
    const c = CARS[save.car]; if (c.pro) save.car = 0;
    persist();
  }
  renderAll(); resize();
}
let selPlan = "yearly";
const PLAN_LABEL = { monthly: "Continue with Monthly", yearly: "Continue with Yearly", lifetime: "Continue with Lifetime" };
function openPaywall(reason) {
  const r = $("#proReason");
  if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true;
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  const d = $("#proDialog"); if (!d.open) d.showModal();
}
function closePaywall() { const d = $("#proDialog"); if (d.open) d.close(); }
function restore() { toast(proPreview ? "Pro preview is active in this web demo." : "No previous purchases found in this web demo."); }
window.JonidgeMonetization = {
  app: "voxeldrift", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};

/* ---------------- canvas & camera ---------------- */
const canvas = $("#game"), ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const r = canvas.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  drawGaragePreview();
}
window.addEventListener("resize", resize);

/* ---------------- game state ---------------- */
const G = {
  mode: "menu", screen: "menu", track: null, trackId: "sunset", timeTrial: false, laps: 3,
  cars: [], player: null, time: 0, countdown: 0, paused: false, skids: [], particles: [], cam: { x: 0, y: 0, a: 0, shake: 0 },
  ghost: null, ghostRec: [], lastGhostSample: 0, lapStart: 0, finishedOrder: [], raceOver: false, msg: "", msgT: 0
};
const input = { left: false, right: false, gas: false, brake: false, drift: false, boost: false };
const keys = {};

function carStats(id) {
  const c = CARS[id], up = save.upgrades[id] || [0, 0, 0];
  return {
    maxSpeed: 300 + (c.speed + up[0]) * 14,
    accel: 190 + (c.accel + up[1]) * 16,
    grip: 3.2 + (c.grip + up[1]) * 0.35,
    boostPow: 1.18 + (c.boost + up[2]) * 0.025,
    boostDrain: 0.55 - (c.boost + up[2]) * 0.018
  };
}
function carColor(id) { const p = save.selPaint[id] || 0; return CARS[id].paints[p] || CARS[id].paints[0]; }
const AI_COLORS = ["#ffd166", "#06d6a0", "#ef476f", "#8ecae6"];

function makeCar(opts) {
  return Object.assign({ x: 0, y: 0, a: 0, vx: 0, vy: 0, idx: -1, prog: 0, lap: 0, nextCp: 1, lapTimes: [], lapStart: 0, finished: false, finishTime: 0,
    boost: 0, boostOn: false, driftScore: 0, drifting: false, slip: 0, color: "#fff", isPlayer: false, offroad: false, padCd: 0, name: "Car", skill: 1, lane: 0, ghost: false, speed: 0 }, opts);
}

function startRace(trackId, timeTrial) {
  const t = getTrack(trackId);
  G.track = t; G.trackId = trackId; G.timeTrial = !!timeTrial; G.laps = parseInt($("#lapSel").value, 10) || 3;
  G.cars = []; G.skids = []; G.particles = []; G.time = 0; G.countdown = 3.6; G.paused = false; G.finishedOrder = []; G.raceOver = false;
  const p0 = t.pts[0];
  const st = carStats(save.car);
  const startA = Math.atan2(p0.ty, p0.tx);
  const gridSlots = timeTrial ? [[-40, 0]] : [[-40, -0.32], [-40, 0.32], [-120, -0.32], [-120, 0.32]];
  const pl = makeCar({ isPlayer: true, name: "You", color: carColor(save.car), stats: st, carId: save.car });
  const place = (car, slot) => {
    const i = (slot[0] % t.N + t.N) % t.N, p = t.pts[i];
    car.x = p.x + p.nx * slot[1] * t.def.width; car.y = p.y + p.ny * slot[1] * t.def.width;
    car.a = Math.atan2(p.ty, p.tx); car.idx = i; car.prog = 0; car.prevIdx = i;
  };
  place(pl, gridSlots[timeTrial ? 0 : 1]);
  G.player = pl; G.cars.push(pl);
  if (!timeTrial) {
    const slots = [0, 2, 3];
    for (let k = 0; k < 3; k++) {
      const ai = makeCar({ name: ["Rival Ace", "Rival Bolt", "Rival Nova"][k], color: AI_COLORS[k], skill: 1.0 + k * 0.03, lane: (k - 1) * 0.28, ai: true });
      place(ai, gridSlots[slots[k]]);
      G.cars.push(ai);
    }
  }
  G.ghostData = save.settings.ghost ? (save.ghosts[trackId] || null) : null;
  G.ghostPlay = null; G.ghostRec = []; G.lapStart = 0;
  G.cam.x = pl.x; G.cam.y = pl.y; G.cam.a = pl.a;
  showScreen(null); $("#hud").hidden = false; G.mode = "race";
  updateHud();
  Audio.init(); Audio.engineStart();
}

function fmtTime(s) { if (s == null || !isFinite(s)) return "—"; const m = Math.floor(s / 60), r = s - m * 60; return m + ":" + (r < 10 ? "0" : "") + r.toFixed(2); }

/* progress along track: returns index & lap crossing detection */
function updateProgress(car) {
  const t = G.track, N = t.N;
  const near = nearest(t.pts, car.x, car.y, car.idx);
  const prev = car.idx; car.idx = near.i;
  car.lateral = ((car.x - t.pts[near.i].x) * t.pts[near.i].nx + (car.y - t.pts[near.i].y) * t.pts[near.i].ny);
  car.offroad = Math.abs(car.lateral) > t.halfW + 6;
  // forward progress delta
  let d = near.i - prev; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
  car.prog += d;
  // checkpoints
  if (car.finished) return;
  const target = t.cps[car.nextCp % t.cps.length];
  if (car.nextCp % t.cps.length === 0) {
    // finish line: crossed from last quarter to first quarter going forward
    if (prev > N * 0.75 && near.i < N * 0.25 && d > 0) onLap(car);
  } else {
    let dd = near.i - target; if (dd > N / 2) dd -= N; if (dd < -N / 2) dd += N;
    const prevD = (() => { let q = prev - target; if (q > N / 2) q -= N; if (q < -N / 2) q += N; return q; })();
    if (prevD < 0 && dd >= 0 && d > 0) { car.nextCp++; if (car.isPlayer) raceMsg("Checkpoint", 0.8); }
    else if (Math.abs(dd) < 3 && d >= 0 && prevD <= 0) { car.nextCp++; }
  }
}
function onLap(car) {
  const lapTime = G.time - car.lapStart;
  car.lapStart = G.time;
  car.nextCp = 1;
  car.lap++;
  car.lapTimes.push(lapTime);
  if (car.isPlayer) {
    const bestKey = G.trackId;
    const prevBest = save.best[bestKey];
    if (!prevBest || lapTime < prevBest) {
      save.best[bestKey] = lapTime;
      if (G.ghostRec.length > 5) save.ghosts[bestKey] = compressGhost(G.ghostRec);
      raceMsg("New best lap! " + fmtTime(lapTime), 2);
    } else { raceMsg("Lap " + fmtTime(lapTime), 1.5); Audio.lap(); }
    persist();
    G.ghostRec = [];
    if (save.settings.ghost && save.ghosts[bestKey]) G.ghostData = save.ghosts[bestKey];
    G.ghostStart = G.time;
  }
  if (window.__vdLap) { try { window.__vdLap(car); } catch (e) { console.error(e); } }
  if (car.lap >= G.laps) {
    car.finished = true; car.finishTime = G.time; G.finishedOrder.push(car);
    if (car.isPlayer) finishRace();
  }
}
function compressGhost(rec) { return rec.map(s => [Math.round(s[0] * 100) / 100, Math.round(s[1]), Math.round(s[2]), Math.round(s[3] * 100) / 100]); }

/* ---------------- physics ---------------- */
function stepCar(car, dt, ctl) {
  const st = car.stats || { maxSpeed: 360, accel: 260, grip: 5, boostPow: 1.3, boostDrain: 0.45 };
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  let fwd = car.vx * fx + car.vy * fy;
  let lat = -car.vx * fy + car.vy * fx;
  const speed = Math.hypot(car.vx, car.vy);
  // boost
  if (ctl.boost && car.boost > 0.02) { if (!car.boostOn && car.isPlayer) Audio.boost(); car.boostOn = true; } 
  if (car.boostOn) { car.boost -= st.boostDrain * dt; if (car.boost <= 0 || (!ctl.boost && !car.ai)) { car.boostOn = false; car.boost = Math.max(0, car.boost); } }
  const maxS = st.maxSpeed * (car.boostOn ? st.boostPow : 1) * (car.offroad ? 0.55 : 1) * (car.ai ? car.paceMul || 1 : 1);
  if (ctl.throttle > 0) fwd += st.accel * ctl.throttle * dt * (fwd < 0 ? 1.6 : 1) * (car.boostOn ? 1.6 : 1);
  if (ctl.brake > 0) { if (fwd > 10) fwd -= 520 * ctl.brake * dt; else fwd -= 160 * ctl.brake * dt; }
  fwd = Math.max(fwd, -120);
  // drag
  fwd -= fwd * (0.32 + (car.offroad ? 1.1 : 0)) * dt;
  if (fwd > maxS) fwd -= (fwd - maxS) * 2.5 * dt;
  // steering
  const spdFactor = clamp(speed / 90, 0, 1);
  let turnRate = 2.7 * spdFactor * (1 - 0.35 * clamp(speed / st.maxSpeed, 0, 1));
  if (ctl.drift) turnRate *= 1.25;
  if (fwd < -5) turnRate = -Math.abs(turnRate);
  let steer = ctl.steer;
  if (car.isPlayer && save.settings.assist && !ctl.drift && Math.abs(steer) > 0) {
    // gentle help: align with track direction when not drifting
    const tp = G.track.pts[car.idx];
    const diff = angDiff(Math.atan2(tp.ty, tp.tx), car.a + (fwd < 0 ? Math.PI : 0));
    car.a += clamp(diff, -1, 1) * 0.9 * dt * spdFactor;
  }
  car.a += steer * turnRate * dt * (car.reverseSteer ? -1 : 1);
  // write back velocity in the old frame before rotating the heading
  car.vx = fwd * fx - lat * fy; car.vy = fwd * fy + lat * fx;
  // recompute components in new frame
  const fx2 = Math.cos(car.a), fy2 = Math.sin(car.a);
  fwd = car.vx * fx2 + car.vy * fy2; lat = -car.vx * fy2 + car.vy * fx2;
  // lateral grip
  const slip = Math.atan2(lat, Math.max(40, Math.abs(fwd)));
  const wantDrift = ctl.drift && speed > 110 && Math.abs(steer) > 0.05 || (car.drifting && ctl.drift && speed > 80);
  let grip = st.grip;
  if (ctl.drift) grip *= 0.28;
  if (car.offroad) grip *= 0.7;
  if (G.gripMul) grip *= G.gripMul;
  // initiate drift: handbrake kicks lateral velocity
  if (ctl.drift && Math.abs(steer) > 0.05 && speed > 110 && !car.drifting) lat += -steer * 40;
  lat *= Math.exp(-grip * dt);
  car.slip = Math.atan2(lat, Math.max(30, Math.abs(fwd)));
  car.drifting = Math.abs(car.slip) > 0.16 && speed > 90;
  if (car.drifting) {
    const gain = Math.abs(car.slip) * speed / st.maxSpeed * 0.9 * dt;
    car.boost = Math.min(1, car.boost + gain);
    if (car.isPlayer) car.driftScore += Math.abs(car.slip) * speed * dt * 0.6;
    // skid marks & smoke
    addSkid(car);
    if (Math.random() < 0.8) addSmoke(car);
  }
  if (car.offroad && speed > 80 && Math.random() < 0.5) addSmoke(car, true);
  car.vx = fwd * fx2 - lat * fy2; car.vy = fwd * fy2 + lat * fx2;
  car.x += car.vx * dt; car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  // boost pads
  const t = G.track;
  if (car.padCd > 0) car.padCd -= dt;
  for (const pad of t.pads) {
    const p = t.pts[pad.i]; const px = p.x + p.nx * pad.lat, py = p.y + p.ny * pad.lat;
    if (Math.hypot(car.x - px, car.y - py) < 34 && car.padCd <= 0) {
      car.boost = Math.min(1, car.boost + 0.35); car.padCd = 1.5;
      car.vx += fx2 * 60; car.vy += fy2 * 60;
      if (car.isPlayer) { Audio.pad(); raceMsg("Boost pad!", 0.8); }
    }
  }
  // outer boundary: soft wall at road edge + runoff
  const limit = t.halfW + 70;
  const near = nearest(t.pts, car.x, car.y, car.idx);
  const p = t.pts[near.i];
  const lateral = (car.x - p.x) * p.nx + (car.y - p.y) * p.ny;
  if (Math.abs(lateral) > limit) {
    const s = Math.sign(lateral);
    car.x = p.x + p.nx * s * limit; car.y = p.y + p.ny * s * limit;
    const vn = car.vx * p.nx + car.vy * p.ny;
    if (vn * s > 0) { car.vx -= p.nx * vn * 1.4; car.vy -= p.ny * vn * 1.4; if (car.isPlayer && Math.abs(vn) > 80) { Audio.bump(); G.cam.shake = 6; } }
    car.vx *= 0.96; car.vy *= 0.96;
  }
}
function addSkid(car) {
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  for (const side of [-1, 1]) {
    const bx = car.x - fx * 12 - fy * side * 8, by = car.y - fy * 12 + fx * side * 8;
    car._lastSkid = car._lastSkid || {};
    const last = car._lastSkid[side];
    if (last) G.skids.push({ x1: last[0], y1: last[1], x2: bx, y2: by, life: 1 });
    car._lastSkid[side] = [bx, by];
  }
  if (G.skids.length > 1400) G.skids.splice(0, G.skids.length - 1400);
}
function addSmoke(car, dust) {
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  G.particles.push({ x: car.x - fx * 14 + (Math.random() - 0.5) * 12, y: car.y - fy * 14 + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, r: 5 + Math.random() * 5, life: 1, dust });
  if (G.particles.length > 400) G.particles.shift();
}

/* ---------------- AI ---------------- */
function aiControl(car, dt) {
  const t = G.track, N = t.N;
  const p = G.player;
  // rubber-banding: compare progress
  const diff = (p.prog - car.prog) / N; // positive => player ahead
  car.paceMul = clamp(1 + diff * 0.22, 0.86, 1.12) * car.skill;
  // look ahead based on speed
  const look = 10 + Math.floor(car.speed / 22);
  // choose lane: avoid other cars ahead
  let lane = car.lane;
  for (const o of G.cars) {
    if (o === car) continue;
    let d = o.idx - car.idx; if (d < -N / 2) d += N; if (d > N / 2) d -= N;
    if (d > 0 && d < 22) { const ol = o.lateral / t.def.width; if (Math.abs(ol - lane) < 0.22) lane = ol > 0 ? ol - 0.3 : ol + 0.3; }
  }
  lane = clamp(lane, -0.34, 0.34);
  car.laneCur = lerp(car.laneCur == null ? car.lane : car.laneCur, lane, 0.05);
  const ti = (car.idx + look) % N, tp = t.pts[ti];
  const tx = tp.x + tp.nx * car.laneCur * t.def.width, ty = tp.y + tp.ny * car.laneCur * t.def.width;
  const desired = Math.atan2(ty - car.y, tx - car.x);
  const err = angDiff(desired, car.a);
  // curvature ahead -> target speed, drift in sharp corners
  let maxCurv = 0;
  for (let k = 4; k < look + 14; k++) maxCurv = Math.max(maxCurv, t.pts[(car.idx + k) % N].curv);
  const base = 360 * car.paceMul;
  const targetSpeed = base * clamp(1 - maxCurv * 0.95, 0.5, 1);
  const ctl = { steer: clamp(err * 2.6, -1, 1), throttle: car.speed < targetSpeed ? 1 : 0.2, brake: car.speed > targetSpeed * 1.12 ? 1 : 0, drift: false, boost: false };
  if (maxCurv > 0.32 && car.speed > 170 && Math.abs(err) > 0.12) ctl.drift = true;
  if (maxCurv < 0.12 && car.boost > 0.5 && !car.boostOn) { ctl.boost = true; car.boostHold = 1.2; }
  if (car.boostHold > 0) { car.boostHold -= dt; ctl.boost = car.boostHold > 0; }
  // recovery: if heading badly wrong, slow and steer
  if (Math.abs(err) > 1.6) { ctl.throttle = 0.4; ctl.brake = 0.3; }
  if (Math.abs(car.lateral) > t.halfW) ctl.drift = false;
  return ctl;
}

/* ---------------- player control ---------------- */
function playerControl() {
  const touch = !document.body.classList.contains("desktop");
  let steer = (input.right || keys.ArrowRight || keys.KeyD ? 1 : 0) - (input.left || keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const manualGas = input.gas || keys.ArrowUp || keys.KeyW;
  let throttle = manualGas ? 1 : 0;
  if (!manualGas && save.settings.auto && anyTouchUsed) throttle = 1;
  if (!manualGas && !touch && false) throttle = 0;
  const brake = (input.brake || keys.ArrowDown || keys.KeyS) ? 1 : 0;
  const drift = input.drift || keys.Space;
  const boost = input.boost || keys.ShiftLeft || keys.ShiftRight;
  return { steer, throttle, brake, drift: !!drift, boost: !!boost };
}
let anyTouchUsed = false;

/* ---------------- update ---------------- */
let raceMsgT = 0;
function raceMsg(m, t) { G.msg = m; G.msgT = t; }
function update(dt) {
  if (G.mode !== "race" || G.paused) return;
  if (G.countdown > 0) {
    const before = Math.ceil(G.countdown - 0.6);
    G.countdown -= dt;
    const after = Math.ceil(G.countdown - 0.6);
    if (after !== before) { if (after > 0) Audio.beep(); else Audio.go(); }
    $("#countdown").hidden = G.countdown <= 0;
    $("#countdown").textContent = after > 0 ? String(after) : "GO!";
    if (G.countdown <= 0) { for (const c of G.cars) c.lapStart = 0; G.ghostStart = 0; setTimeout(() => { $("#countdown").hidden = true; }, 600); }
    Audio.engineUpdate(0, 1, false, false, true);
    updateCamera(dt);
    return;
  }
  G.time += dt;
  const pc = playerControl();
  const pl = G.player;
  if (!pl.finished) stepCar(pl, dt, pc); else stepCar(pl, dt, { steer: 0, throttle: 0.3, brake: 0, drift: false, boost: false });
  for (const c of G.cars) if (c.ai) stepCar(c, dt, c.finished ? { steer: 0, throttle: 0.2, brake: 0 } : aiControl(c, dt));
  // car-car collisions
  for (let i = 0; i < G.cars.length; i++) for (let j = i + 1; j < G.cars.length; j++) {
    const a = G.cars[i], b = G.cars[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 30 && d > 0.01) {
      const push = (30 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) { a.vx += nx * rel * 0.5; a.vy += ny * rel * 0.5; b.vx -= nx * rel * 0.5; b.vy -= ny * rel * 0.5; if (a.isPlayer || b.isPlayer) Audio.bump(); }
    }
  }
  for (const c of G.cars) updateProgress(c);
  // ghost recording
  if (!pl.finished) {
    G.ghostRec.push([G.time - pl.lapStart, pl.x, pl.y, pl.a]);
  }
  // particles
  for (const s of G.skids) s.life -= dt * 0.04;
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.r += 14 * dt; p.life -= dt * 1.1; }
  G.particles = G.particles.filter(p => p.life > 0);
  if (G.msgT > 0) G.msgT -= dt;
  updateCamera(dt);
  updateHud();
  Audio.engineUpdate(pl.speed || 0, pc.throttle, pl.drifting, pl.boostOn, !G.raceOver || true);
}
function updateCamera(dt) {
  const pl = G.player, c = G.cam;
  const k = 1 - Math.exp(-dt * 6);
  const lead = 60;
  c.x = lerp(c.x, pl.x + Math.cos(pl.a) * lead * 0.5, k);
  c.y = lerp(c.y, pl.y + Math.sin(pl.a) * lead * 0.5, k);
  const da = angDiff(pl.a, c.a);
  c.a += da * (1 - Math.exp(-dt * 3));
  c.shake = Math.max(0, c.shake - dt * 20);
}

/* ---------------- rendering ---------------- */
function viewTransform() {
  // rotate world so camera heading points up; tilt squashes vertical for pseudo-3D look
  const tilt = save.settings.tilt ? 0.82 : 1;
  const zoom = clamp(Math.min(W, H * 1.2) / 760, 0.42, 1.1) * (W > H ? 1.05 : 1);
  return { tilt, zoom };
}
function worldToScreen(x, y, vt) {
  const dx = x - G.cam.x, dy = y - G.cam.y;
  const rot = -G.cam.a - Math.PI / 2; // heading up
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const rx = dx * cs - dy * sn, ry = dx * sn + dy * cs;
  return [W / 2 + rx * vt.zoom, H * 0.58 + ry * vt.zoom * vt.tilt];
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt * 255), 0, 255); g = clamp(Math.round(g + amt * 255), 0, 255); b = clamp(Math.round(b + amt * 255), 0, 255);
  return "rgb(" + r + "," + g + "," + b + ")";
}
function drawBackground() {
  const d = G.track ? G.track.def : TRACKS[0];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, d.ground); g.addColorStop(1, shade(d.ground, -0.12));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawTrack(vt) {
  const t = G.track, N = t.N, d = t.def;
  const S = t.pts.map(p => worldToScreen(p.x, p.y, vt));
  const visible = (i, m) => { const s = S[i]; return s[0] > -m && s[0] < W + m && s[1] > -m && s[1] < H + m; };
  // runoff band
  const path = (off) => {
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const p = t.pts[i % N], s = worldToScreen(p.x + p.nx * off, p.y + p.ny * off, vt); if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }
    ctx.closePath();
  };
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const p = t.pts[i % N], s = worldToScreen(p.x + p.nx * (t.halfW + 70), p.y + p.ny * (t.halfW + 70), vt); if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }
  for (let i = N; i >= 0; i--) { const p = t.pts[i % N], s = worldToScreen(p.x - p.nx * (t.halfW + 70), p.y - p.ny * (t.halfW + 70), vt); ctx.lineTo(s[0], s[1]); }
  ctx.closePath(); ctx.fillStyle = shade(d.ground, -0.08); ctx.fill();
  // road
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const p = t.pts[i % N], s = worldToScreen(p.x + p.nx * t.halfW, p.y + p.ny * t.halfW, vt); if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }
  for (let i = N; i >= 0; i--) { const p = t.pts[i % N], s = worldToScreen(p.x - p.nx * t.halfW, p.y - p.ny * t.halfW, vt); ctx.lineTo(s[0], s[1]); }
  ctx.closePath(); ctx.fillStyle = d.road; ctx.fill();
  // curbs: alternating segments on edges
  const cw = Math.max(2, 12 * vt.zoom);
  ctx.lineWidth = cw;
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i += 3) {
      if (!visible(i, 200)) continue;
      ctx.strokeStyle = (Math.floor(i / 3) % 2) ? d.curb : "#f4f4f4";
      ctx.beginPath();
      for (let k = 0; k <= 3; k++) { const p = t.pts[(i + k) % N]; const s = worldToScreen(p.x + p.nx * side * (t.halfW + 5), p.y + p.ny * side * (t.halfW + 5), vt); if (k === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }
      ctx.stroke();
    }
  }
  // center dashed line
  ctx.strokeStyle = d.line; ctx.lineWidth = Math.max(1, 3 * vt.zoom); ctx.globalAlpha = 0.55;
  for (let i = 0; i < N; i += 8) {
    if (!visible(i, 100)) continue;
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) { const s = S[(i + k) % N]; if (k === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // start/finish checker
  const p0 = t.pts[0];
  const cols = 8, rows = 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const l0 = -t.halfW + (c * t.def.width) / cols, l1 = -t.halfW + ((c + 1) * t.def.width) / cols;
    const f0 = r * 9, f1 = (r + 1) * 9;
    const pt = (l, f) => worldToScreen(p0.x + p0.nx * l + p0.tx * f, p0.y + p0.ny * l + p0.ty * f, vt);
    const a = pt(l0, f0), b = pt(l1, f0), cc = pt(l1, f1), dd = pt(l0, f1);
    ctx.fillStyle = (r + c) % 2 ? "#111" : "#fff";
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(cc[0], cc[1]); ctx.lineTo(dd[0], dd[1]); ctx.fill();
  }
  // boost pads
  for (const pad of t.pads) {
    const p = t.pts[pad.i]; const cx = p.x + p.nx * pad.lat, cy = p.y + p.ny * pad.lat;
    ctx.fillStyle = "#ffe45c"; ctx.globalAlpha = 0.85;
    for (let k = 0; k < 2; k++) {
      const off = k * 16 - 8;
      const pt = (l, f) => worldToScreen(cx + p.nx * l + p.tx * (f + off), cy + p.ny * l + p.ty * (f + off), vt);
      const a = pt(-22, -6), b = pt(0, 8), c = pt(22, -6), e = pt(0, 0);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
function drawSkids(vt) {
  ctx.lineWidth = Math.max(1.5, 5 * vt.zoom); ctx.lineCap = "round";
  for (const s of G.skids) {
    if (s.life <= 0) continue;
    const a = worldToScreen(s.x1, s.y1, vt), b = worldToScreen(s.x2, s.y2, vt);
    if ((a[0] < -20 && b[0] < -20) || (a[0] > W + 20 && b[0] > W + 20)) continue;
    ctx.strokeStyle = "rgba(10,10,14," + (0.45 * Math.min(1, s.life * 2)).toFixed(3) + ")";
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
}
function drawCar(car, vt, alpha) {
  const s = worldToScreen(car.x, car.y, vt);
  if (s[0] < -80 || s[0] > W + 80 || s[1] < -80 || s[1] > H + 80) return;
  const rot = car.a - G.cam.a;
  const z = vt.zoom;
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.translate(s[0], s[1]);
  ctx.scale(1, vt.tilt);
  ctx.rotate(rot);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.35)";
  roundRect(-13 * z + 4 * z, -22 * z + 6 * z, 26 * z, 44 * z, 6 * z); ctx.fill();
  // pseudo-3D extrusion: draw body layers from bottom up
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    ctx.save(); ctx.translate(0, -i * 1.6 * z);
    ctx.fillStyle = i === layers - 1 ? car.color : shade(car.color.startsWith("#") ? car.color : "#888888", -0.25);
    roundRect(-13 * z, -22 * z, 26 * z, 44 * z, 6 * z); ctx.fill();
    ctx.restore();
  }
  ctx.translate(0, -(layers - 1) * 1.6 * z);
  // cabin
  ctx.fillStyle = "rgba(20,24,40,.85)"; roundRect(-9 * z, -8 * z, 18 * z, 18 * z, 4 * z); ctx.fill();
  ctx.fillStyle = "rgba(160,220,255,.55)"; roundRect(-8 * z, -7 * z, 16 * z, 6 * z, 2 * z); ctx.fill();
  // stripe
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(-2 * z, -22 * z, 4 * z, 14 * z);
  // headlights
  ctx.fillStyle = "#fff7c2"; ctx.fillRect(-11 * z, -22 * z, 6 * z, 3 * z); ctx.fillRect(5 * z, -22 * z, 6 * z, 3 * z);
  // tail lights glow when drifting/braking
  ctx.fillStyle = car.drifting ? "#ff3b3b" : "#a32020"; ctx.fillRect(-11 * z, 19 * z, 6 * z, 3 * z); ctx.fillRect(5 * z, 19 * z, 6 * z, 3 * z);
  // boost flame
  if (car.boostOn) {
    ctx.fillStyle = "rgba(80,200,255,.85)";
    ctx.beginPath(); ctx.moveTo(-6 * z, 22 * z); ctx.lineTo(0, (34 + Math.random() * 10) * z); ctx.lineTo(6 * z, 22 * z); ctx.fill();
  }
  // wheels (front turned slightly)
  ctx.fillStyle = "#111";
  ctx.fillRect(-16 * z, -17 * z, 4 * z, 10 * z); ctx.fillRect(12 * z, -17 * z, 4 * z, 10 * z);
  ctx.fillRect(-16 * z, 8 * z, 4 * z, 10 * z); ctx.fillRect(12 * z, 8 * z, 4 * z, 10 * z);
  ctx.restore();
  if (car.ghost) {
    ctx.save(); ctx.font = "bold " + Math.round(11 * Math.max(0.8, z)) + "px system-ui"; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.textAlign = "center";
    ctx.fillText("GHOST", s[0], s[1] - 30 * z); ctx.restore();
  }
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawDeco(vt) {
  const t = G.track, d = t.def;
  const list = [];
  for (const o of t.deco) { const s = worldToScreen(o.x, o.y, vt); if (s[0] < -60 || s[0] > W + 60 || s[1] < -80 || s[1] > H + 60) continue; list.push([s, o]); }
  list.sort((a, b) => a[0][1] - b[0][1]);
  for (const [s, o] of list) {
    const z = vt.zoom, r = o.r * z, hgt = 26 * o.h * z;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(s[0] + 4, s[1] + 3, r, r * 0.6, 0, 0, TAU); ctx.fill();
    if (d.deco === "pine") {
      ctx.fillStyle = "#5a3a22"; ctx.fillRect(s[0] - 2 * z, s[1] - hgt * 0.3, 4 * z, hgt * 0.4);
      for (let k = 0; k < 3; k++) { ctx.fillStyle = shade(d.decoCol, k * 0.06); ctx.beginPath(); ctx.moveTo(s[0], s[1] - hgt * (1.2 + k * 0.35)); ctx.lineTo(s[0] - r * (1 - k * 0.2), s[1] - hgt * (0.2 + k * 0.35)); ctx.lineTo(s[0] + r * (1 - k * 0.2), s[1] - hgt * (0.2 + k * 0.35)); ctx.fill(); }
    } else if (d.deco === "cactus") {
      ctx.fillStyle = d.decoCol; roundRect(s[0] - r * 0.25, s[1] - hgt * 1.3, r * 0.5, hgt * 1.3, r * 0.25); ctx.fill();
      roundRect(s[0] - r * 0.8, s[1] - hgt * 0.9, r * 0.6, r * 0.3, r * 0.15); ctx.fill(); roundRect(s[0] - r * 0.8, s[1] - hgt * 0.9, r * 0.3, hgt * 0.5, r * 0.15); ctx.fill();
    } else if (d.deco === "crate" || d.deco === "tower") {
      const h2 = d.deco === "tower" ? hgt * 2.2 * o.h : hgt * 0.8;
      ctx.fillStyle = shade(d.decoCol, -0.35); ctx.fillRect(s[0] - r * 0.8, s[1] - h2, r * 1.6, h2);
      ctx.fillStyle = d.decoCol; ctx.fillRect(s[0] - r * 0.8, s[1] - h2 - 3 * z, r * 1.6, 3 * z + 1);
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(s[0] - r * 0.8, s[1] - h2, r * 0.4, h2);
    } else if (d.deco === "rock") {
      ctx.fillStyle = shade(d.decoCol, -0.2); ctx.beginPath(); ctx.moveTo(s[0] - r, s[1]); ctx.lineTo(s[0] - r * 0.5, s[1] - hgt); ctx.lineTo(s[0] + r * 0.4, s[1] - hgt * 1.1); ctx.lineTo(s[0] + r, s[1]); ctx.fill();
      ctx.fillStyle = d.decoCol; ctx.beginPath(); ctx.moveTo(s[0] - r * 0.5, s[1] - hgt); ctx.lineTo(s[0] + r * 0.4, s[1] - hgt * 1.1); ctx.lineTo(s[0] + r * 0.2, s[1] - hgt * 0.6); ctx.fill();
    } else {
      ctx.fillStyle = shade(d.decoCol, -0.15); ctx.beginPath(); ctx.moveTo(s[0] - r * 0.8, s[1]); ctx.lineTo(s[0] - r * 0.2, s[1] - hgt * 1.2); ctx.lineTo(s[0] + r * 0.5, s[1] - hgt * 0.7); ctx.lineTo(s[0] + r * 0.8, s[1]); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(s[0] - r * 0.2, s[1] - hgt * 1.2); ctx.lineTo(s[0] + r * 0.5, s[1] - hgt * 0.7); ctx.lineTo(s[0], s[1] - hgt * 0.7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
}
function drawParticles(vt) {
  for (const p of G.particles) {
    const s = worldToScreen(p.x, p.y, vt);
    ctx.fillStyle = p.dust ? "rgba(200,170,120," + (0.5 * p.life).toFixed(3) + ")" : "rgba(235,235,240," + (0.55 * p.life).toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(s[0], s[1], p.r * vt.zoom, 0, TAU); ctx.fill();
  }
}
function ghostPose() {
  const g = G.ghostData; if (!g || !g.length || !save.settings.ghost) return null;
  const pl = G.player; const t = G.countdown > 0 ? 0 : G.time - pl.lapStart;
  if (t < 0) return null;
  let lo = 0, hi = g.length - 1;
  if (t >= g[hi][0]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g[m][0] <= t) lo = m; else hi = m; }
  const a = g[lo], b = g[hi], f = (t - a[0]) / Math.max(0.0001, b[0] - a[0]);
  return { x: lerp(a[1], b[1], f), y: lerp(a[2], b[2], f), a: a[3] + angDiff(b[3], a[3]) * f, color: "#bfefff", ghost: true };
}
function drawMinimap() {
  const t = G.track; const size = Math.min(120, W * 0.28);
  const b = t.bounds; const pad = 500;
  const sx = size / (b.maxX - b.minX - pad), sy = size / (b.maxY - b.minY - pad * 0.5);
  const sc = Math.min(sx, sy) * 1.6;
  const ox = W - size - 12, oy = H - size - 14 - (document.body.classList.contains("desktop") ? 0 : 0);
  const mapY = Math.min(oy, H * 0.62);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= t.N; i += 3) { const p = t.pts[i % t.N]; const x = ox + size / 2 + (p.x - (b.minX + b.maxX) / 2) * sc, y = mapY + size / 2 + (p.y - (b.minY + b.maxY) / 2) * sc; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.closePath(); ctx.stroke();
  for (const c of G.cars) {
    const x = ox + size / 2 + (c.x - (b.minX + b.maxX) / 2) * sc, y = mapY + size / 2 + (c.y - (b.minY + b.maxY) / 2) * sc;
    ctx.fillStyle = c.isPlayer ? "#ff5fa2" : c.color; ctx.beginPath(); ctx.arc(x, y, c.isPlayer ? 5 : 3.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function renderMenuBackdrop(time) {
  // idle rotating view of sunset track
  const t = getTrack("sunset");
  const savedTrack = G.track, savedCam = { ...G.cam };
  G.track = t;
  const i = Math.floor(time * 20) % t.N, p = t.pts[i];
  G.cam.x = p.x; G.cam.y = p.y; G.cam.a = Math.atan2(p.ty, p.tx);
  const vt = viewTransform();
  drawBackground(); drawTrack(vt); drawDeco(vt);
  G.track = savedTrack; Object.assign(G.cam, savedCam);
}
function render(time) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.mode !== "race" || !G.track) { renderMenuBackdrop(time); return; }
  const vt = viewTransform();
  ctx.save();
  if (G.cam.shake > 0) ctx.translate((Math.random() - 0.5) * G.cam.shake, (Math.random() - 0.5) * G.cam.shake);
  drawBackground();
  drawTrack(vt);
  drawSkids(vt);
  const gp = ghostPose();
  const cars = G.cars.slice().sort((a, b) => worldToScreen(a.x, a.y, vt)[1] - worldToScreen(b.x, b.y, vt)[1]);
  if (gp) drawCar(gp, vt, 0.45);
  for (const c of cars) drawCar(c, vt, 1);
  drawParticles(vt);
  drawDeco(vt);
  ctx.restore();
  drawMinimap();
  if (window.__vdDraw) { try { window.__vdDraw(ctx, W, H); } catch (e) { console.error(e); } }
  // drift indicator
  const pl = G.player;
  if (pl.drifting && !pl.finished) {
    ctx.font = "italic 900 22px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#ffe45c";
    ctx.fillText("DRIFT ×" + (1 + Math.floor(Math.abs(pl.slip) * 6)), W / 2, H * 0.3);
  }
  const tr = $("#toastRace");
  if (G.msgT > 0) { tr.hidden = false; tr.textContent = G.msg; } else tr.hidden = true;
}

/* ---------------- HUD ---------------- */
function position() {
  const pl = G.player;
  let pos = 1;
  for (const c of G.cars) { if (c === pl) continue; if (c.finished && !pl.finished) pos++; else if (c.finished === pl.finished && c.prog > pl.prog) pos++; }
  return pos;
}
function updateHud() {
  const pl = G.player; if (!pl) return;
  $("#hudLap").textContent = Math.min(G.laps, pl.lap + 1) + "/" + G.laps;
  $("#hudTime").textContent = fmtTime(G.countdown > 0 ? 0 : G.time);
  $("#hudPos").textContent = G.timeTrial ? "TT" : position() + "/" + G.cars.length;
  $("#hudBest").textContent = fmtTime(save.best[G.trackId]);
  $("#hudDrift").textContent = Math.floor(pl.driftScore);
  $("#hudSpeed").textContent = Math.round((pl.speed || 0) * 0.62);
  $("#boostFill").style.width = (pl.boost * 100).toFixed(0) + "%";
  $("#boostGauge").classList.toggle("ready", pl.boost > 0.3);
}

/* ---------------- results ---------------- */
function finishRace() {
  G.raceOver = true;
  Audio.engineStop(); Audio.finish();
  const pl = G.player;
  setTimeout(() => {
    const order = G.cars.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1; if (b.finished) return 1;
      return b.prog - a.prog;
    });
    const pos = order.indexOf(pl) + 1;
    const bestLap = Math.min(...pl.lapTimes);
    let coins = 0;
    if (G.timeTrial) coins = 60 + Math.floor(pl.driftScore / 10);
    else coins = [0, 220, 140, 90, 50][pos] + Math.floor(pl.driftScore / 8);
    const tdef = TRACKS.find(t => t.id === G.trackId) || G.track.def;
    if (tdef.pro) coins = Math.round(coins * 1.25);
    if (isPro()) coins *= 2;
    save.coins += coins; save.races++; persist();
    let html = "";
    if (!G.timeTrial) {
      html += '<div class="res-table">';
      order.forEach((c, i) => { html += '<span class="' + (c.isPlayer ? "me" : "") + '">' + (i + 1) + '.</span><span class="' + (c.isPlayer ? "me" : "") + '">' + c.name + '</span><span>' + (c.finished ? fmtTime(c.finishTime) : "lap " + (c.lap + 1)) + "</span>"; });
      html += "</div>";
    }
    html += "<p>Total time <b>" + fmtTime(pl.finishTime) + "</b><br>Best lap <b>" + fmtTime(bestLap) + "</b> · Drift score <b>" + Math.floor(pl.driftScore) + "</b></p>";
    if (save.ghosts[G.trackId]) html += '<p class="res-note">👻 Ghost lap saved — race it in Time Trial!</p>';
    html += '<p class="res-coins">+' + coins + " 🪙" + (isPro() ? " (Pro ×2)" : "") + "</p>";
    $("#resTitle").textContent = G.timeTrial ? "Time Trial Complete" : (pos === 1 ? "🏆 Victory!" : "Finished P" + pos);
    $("#resBody").innerHTML = html;
    $("#hud").hidden = true;
    showScreen("results");
    G.mode = "results";
    if (window.__vdFinish) { try { window.__vdFinish({ pos, bestLap, coins, timeTrial: G.timeTrial }); } catch (e) { console.error(e); } }
  }, 1200);
}

/* ---------------- screens & menus ---------------- */
function showScreen(name) {
  $$("#menus .screen").forEach(s => { s.hidden = true; });
  if (name) { const el = $("#scr" + name[0].toUpperCase() + name.slice(1)); if (el) el.hidden = false; }
  G.screen = name;
  if (name) { $("#hud").hidden = true; }
}
function renderTracks() {
  const grid = $("#trackGrid"); grid.innerHTML = "";
  for (const t of TRACKS) {
    const locked = t.pro && !isPro();
    const b = document.createElement("button");
    b.type = "button"; b.className = "track-card" + (t.id === G.trackId ? " sel" : "");
    b.innerHTML = '<canvas width="240" height="180"></canvas>' + (t.pro ? '<span class="badge">' + (locked ? "🔒 PRO" : "PRO") + "</span>" : "") + "<b>" + t.name + "</b><small>Best lap: " + fmtTime(save.best[t.id]) + (save.ghosts[t.id] ? " · 👻" : "") + "</small>";
    b.addEventListener("click", () => {
      Audio.init(); Audio.click();
      if (locked) { openPaywall(t.name + " is part of VoxelDrift Pro."); return; }
      G.trackId = t.id; startRace(t.id, G.pendingGhost);
    });
    grid.appendChild(b);
    drawTrackThumb(b.querySelector("canvas"), getTrack(t.id));
  }
  $("#tracksTitle").textContent = G.pendingGhost ? "Time Trial — Choose Circuit" : "Choose Circuit";
  $("#tracksCoins").textContent = "🪙 " + save.coins;
}
function drawTrackThumb(cv, t) {
  const c = cv.getContext("2d"), b = t.bounds;
  c.fillStyle = t.def.ground; c.fillRect(0, 0, cv.width, cv.height);
  const w = b.maxX - b.minX - 800, h = b.maxY - b.minY - 800;
  const sc = Math.min((cv.width - 30) / w, (cv.height - 30) / h);
  const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  c.strokeStyle = t.def.road; c.lineWidth = Math.max(6, t.def.width * sc); c.lineJoin = "round";
  c.beginPath();
  t.pts.forEach((p, i) => { const x = cv.width / 2 + (p.x - cx) * sc, y = cv.height / 2 + (p.y - cy) * sc; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
  c.closePath(); c.stroke();
  c.strokeStyle = t.def.curb; c.lineWidth = 1.5; c.stroke();
  const p0 = t.pts[0]; c.fillStyle = "#fff"; c.fillRect(cv.width / 2 + (p0.x - cx) * sc - 3, cv.height / 2 + (p0.y - cy) * sc - 3, 6, 6);
}
let garageSel = 0;
function renderGarage() {
  garageSel = clamp(garageSel, 0, CARS.length - 1);
  const tabs = $("#carTabs"); tabs.innerHTML = "";
  CARS.forEach((c, i) => {
    const locked = (c.pro && !isPro()) || (!c.pro && !save.owned.includes(i));
    const b = document.createElement("button"); b.type = "button";
    b.className = (i === garageSel ? "sel " : "") + (locked ? "locked" : "");
    b.textContent = (locked ? "🔒 " : "") + c.name + (i === save.car ? " ✓" : "");
    b.addEventListener("click", () => { garageSel = i; Audio.click(); renderGarage(); });
    tabs.appendChild(b);
  });
  const c = CARS[garageSel];
  $("#carName").textContent = c.name;
  $("#carDesc").textContent = c.desc;
  const up = save.upgrades[garageSel] || [0, 0, 0];
  const stats = $("#carStats"); stats.innerHTML = "";
  [["Speed", c.speed, up[0], 0], ["Accel / Grip", c.accel, up[1], 1], ["Boost", c.boost, up[2], 2]].forEach(([label, base, u, k]) => {
    const row = document.createElement("div"); row.className = "stat";
    const cost = UP_COST[u];
    row.innerHTML = "<span>" + label + "</span><div class=\"bar\"><i style=\"width:" + ((base + u) / 12 * 100) + "%\"></i></div>" +
      (u < 3 ? '<button type="button" class="btn small" data-up="' + k + '">+ 🪙' + cost + "</button>" : '<span class="muted">MAX</span>');
    stats.appendChild(row);
  });
  $$("[data-up]", stats).forEach(btn => btn.addEventListener("click", () => {
    const k = +btn.dataset.up; const u = (save.upgrades[garageSel] || [0, 0, 0]);
    const cost = UP_COST[u[k]];
    if (save.coins < cost) { toast("Not enough coins — race to earn more!"); return; }
    save.coins -= cost; u[k]++; save.upgrades[garageSel] = u; persist(); Audio.tone(880, 0.15, "triangle", 0.15); renderAll();
  }));
  const paints = $("#paintRow"); paints.innerHTML = "";
  const ownedPaints = save.paints[garageSel] || [0];
  c.paints.forEach((col, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "paint" + ((save.selPaint[garageSel] || 0) === i ? " sel" : "");
    b.style.background = col; b.setAttribute("aria-label", "Paint " + (i + 1) + (ownedPaints.includes(i) ? "" : " (200 coins)"));
    if (!ownedPaints.includes(i)) b.style.opacity = "0.55";
    b.addEventListener("click", () => {
      if (!ownedPaints.includes(i)) {
        if (save.coins < 200) { toast("Paint themes cost 🪙 200"); return; }
        save.coins -= 200; ownedPaints.push(i); save.paints[garageSel] = ownedPaints;
      }
      save.selPaint[garageSel] = i; persist(); renderAll();
    });
    paints.appendChild(b);
  });
  const act = $("#carActions"); act.innerHTML = "";
  const proLocked = c.pro && !isPro();
  const owned = c.pro ? isPro() : save.owned.includes(garageSel);
  if (proLocked) {
    act.innerHTML = '<button type="button" class="btn primary" id="carProBtn">✦ Unlock with Pro</button>';
    $("#carProBtn").addEventListener("click", () => openPaywall(c.name + " is a Pro car."));
  } else if (!owned) {
    act.innerHTML = '<button type="button" class="btn primary" id="carBuyBtn">Buy for 🪙 ' + c.price + "</button>";
    $("#carBuyBtn").addEventListener("click", () => {
      if (save.coins < c.price) { toast("Not enough coins — race to earn more!"); return; }
      save.coins -= c.price; save.owned.push(garageSel); save.car = garageSel; persist(); toast(c.name + " unlocked!"); renderAll();
    });
  } else if (save.car !== garageSel) {
    act.innerHTML = '<button type="button" class="btn primary" id="carSelBtn">Select ' + c.name + "</button>";
    $("#carSelBtn").addEventListener("click", () => { save.car = garageSel; persist(); renderAll(); });
  } else act.innerHTML = '<span class="muted">Currently selected</span>';
  $("#garageCoins").textContent = "🪙 " + save.coins;
  drawGaragePreview();
}
function drawGaragePreview() {
  const cv = $("#garagePreview"); if (!cv) return;
  const c = cv.getContext("2d"); const w = cv.width, h = cv.height;
  c.clearRect(0, 0, w, h);
  const car = CARS[garageSel] || CARS[0];
  const col = carColor(garageSel);
  const t = performance.now() / 1000;
  c.save(); c.translate(w / 2, h / 2 + 10); c.rotate(-0.35 + Math.sin(t * 0.6) * 0.08);
  // isometric-ish: draw with vertical squash
  c.scale(2.4, 1.9);
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(4, 8, 18, 30, 0, 0, TAU); c.fill();
  for (let i = 0; i < 6; i++) { c.fillStyle = i === 5 ? col : shade(col, -0.28); rr(c, -14, -24 - i * 1.5, 28, 48, 7); c.fill(); }
  c.translate(0, -7.5);
  c.fillStyle = "rgba(20,24,40,.9)"; rr(c, -10, -8, 20, 20, 4); c.fill();
  c.fillStyle = "rgba(160,220,255,.6)"; rr(c, -9, -7, 18, 6, 2); c.fill();
  c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(-2, -24, 4, 15);
  c.fillStyle = "#fff7c2"; c.fillRect(-12, -24, 6, 3); c.fillRect(6, -24, 6, 3);
  c.fillStyle = "#a32020"; c.fillRect(-12, 21, 6, 3); c.fillRect(6, 21, 6, 3);
  c.fillStyle = "#111"; c.fillRect(-17, -18, 4, 11); c.fillRect(13, -18, 4, 11); c.fillRect(-17, 8, 4, 11); c.fillRect(13, 8, 4, 11);
  c.restore();
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function renderAll() {
  $("#menuCoins").textContent = "🪙 " + save.coins;
  if (G.screen === "tracks") renderTracks();
  if (G.screen === "garage") renderGarage();
}
function syncSettings() {
  $("#optSound").checked = save.settings.sound; $("#optAuto").checked = save.settings.auto; $("#optAssist").checked = save.settings.assist;
  $("#optGhost").checked = save.settings.ghost; $("#optTilt").checked = save.settings.tilt;
}

/* ---------------- events ---------------- */
$$("[data-go]").forEach(b => b.addEventListener("click", () => {
  Audio.init(); Audio.click();
  const go = b.dataset.go;
  if (go === "tracks") G.pendingGhost = b.dataset.ghost === "1";
  if (G.mode === "results" || G.mode === "race") { G.mode = "menu"; Audio.engineStop(); }
  showScreen(go); G.mode = "menu";
  renderAll();
}));
$("#menuPro").addEventListener("click", () => { Audio.init(); openPaywall(); });
$("#adUpgrade").addEventListener("click", () => openPaywall("Remove ads with VoxelDrift Pro."));
$("#upgradeBtn").addEventListener("click", () => openPaywall());
$("#proClose").addEventListener("click", closePaywall);
$("#proDialog").addEventListener("click", (e) => { if (e.target === $("#proDialog")) closePaywall(); });
$$(".plan").forEach(p => p.addEventListener("click", () => { selPlan = p.dataset.plan; $$(".plan").forEach(q => q.setAttribute("aria-checked", q === p ? "true" : "false")); $("#planCta").textContent = PLAN_LABEL[selPlan]; }));
$("#planCta").addEventListener("click", () => { if (window.JonidgeMonetization.onPurchase) { window.JonidgeMonetization.onPurchase(selPlan); return; } toast("Purchases arrive with the store version. Use the Pro Preview switch below to try Pro."); });
[$("#restoreBtn"), $("#restoreBtn2")].forEach(b => b.addEventListener("click", restore));
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro preview ON" : "Pro preview OFF"); }));
[["#optSound", "sound"], ["#optAuto", "auto"], ["#optAssist", "assist"], ["#optGhost", "ghost"], ["#optTilt", "tilt"]].forEach(([sel, key]) => {
  $(sel).addEventListener("change", (e) => { save.settings[key] = e.target.checked; persist(); if (key === "sound") Audio.setSound(save.settings.sound); });
});
$("#resetBtn").addEventListener("click", () => { if (confirm("Reset all VoxelDrift progress, coins and ghosts?")) { save = defaults(); persist(); syncSettings(); renderAll(); toast("Progress reset"); } });

function pauseGame() { if (G.mode !== "race" || G.raceOver) return; G.paused = true; $("#scrPause").hidden = false; Audio.engineStop(); }
function resumeGame() { G.paused = false; $("#scrPause").hidden = true; Audio.engineStart(); }
$("#pauseBtn").addEventListener("click", pauseGame);
$("#resumeBtn").addEventListener("click", resumeGame);
$("#restartBtn").addEventListener("click", () => { $("#scrPause").hidden = true; startRace(G.trackId, G.timeTrial); });
$("#quitBtn").addEventListener("click", () => { $("#scrPause").hidden = true; G.mode = "menu"; Audio.engineStop(); showScreen("menu"); renderAll(); });
$("#resAgain").addEventListener("click", () => startRace(G.trackId, G.timeTrial));
$("#resTracks").addEventListener("click", () => { G.mode = "menu"; showScreen("tracks"); renderTracks(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseGame(); });

window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if ((e.code === "Escape" || e.code === "KeyP") && G.mode === "race") { if (G.paused) resumeGame(); else pauseGame(); }
  Audio.init();
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });
window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

function bindTouch(id, prop) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); input[prop] = true; anyTouchUsed = true; el.classList.add("pressed"); Audio.init(); try { el.setPointerCapture(e.pointerId); } catch (err) {} };
  const off = (e) => { input[prop] = false; el.classList.remove("pressed"); };
  el.addEventListener("pointerdown", on);
  el.addEventListener("pointerup", off); el.addEventListener("pointercancel", off); el.addEventListener("lostpointercapture", off);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
bindTouch("#btnLeft", "left"); bindTouch("#btnRight", "right"); bindTouch("#btnBrake", "brake"); bindTouch("#btnDrift", "drift"); bindTouch("#btnBoost", "boost");
if (window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 900) document.body.classList.add("desktop");

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  dt = Math.min(dt, 0.05);
  const steps = 2, h = dt / steps;
  for (let i = 0; i < steps; i++) update(h);
  render(now / 1000);
  if (G.screen === "garage") drawGaragePreview();
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
resize();
syncSettings();
setProPreview(proPreview);
showScreen("menu");
renderAll();
requestAnimationFrame(frame);

window.VoxelDrift = {
  startRace: (id, tt) => startRace(id || "sunset", !!tt),
  state: () => ({ mode: G.mode, time: G.time, countdown: G.countdown, lap: G.player && G.player.lap, speed: G.player && G.player.speed, boost: G.player && G.player.boost, cars: G.cars.map(c => ({ name: c.name, x: c.x, y: c.y, prog: c.prog, lap: c.lap, finished: c.finished })), skids: G.skids.length, particles: G.particles.length, track: G.trackId }),
  aim: () => { const pl = G.player; const t = G.track; const look = 8 + Math.floor(pl.speed / 25); const tp = t.pts[(pl.idx + look) % t.N]; return { err: angDiff(Math.atan2(tp.y - pl.y, tp.x - pl.x), pl.a), curv: tp.curv }; },
  dbg: () => ({ pl: Object.assign({}, G.player), ai: G.cars.filter(c=>c.ai).map(c => ({x:c.x,y:c.y,a:c.a,idx:c.idx,lat:c.lateral,sp:c.speed})) }), finishNow: () => { if (G.player) { G.player.lapTimes.push(30); G.player.finishTime = G.time; G.player.finished = true; finishRace(); } },
  save: () => save
};

window.__VDX = {
  TRACKS, CARS, G, UP_COST, get save() { return save; }, set save(v) { save = v; }, defaults, persist, isPro, openPaywall, toast,
  startRace, getTrack, buildTrack, showScreen, renderTracks, renderAll, renderGarage, mulberry, fmtTime, $, $$, carColor, finishRace, Audio, KEY
};

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
})();
