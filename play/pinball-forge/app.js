/* PinballForge — rigid-body 2D pinball. Self-contained, no dependencies. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

/* ---------------- persistence ---------------- */
const KEY = "pinballforge.v1";
const PRO_KEY = "pinballforge.proPreview";
let save = { sound: true, balls: 3, scores: {}, table: "neon" };
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) {}
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
const isPro = () => proPreview;

/* ---------------- audio ---------------- */
const Snd = {
  ctx: null, master: null,
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
  },
  tone(freq, dur, type = "square", vol = 0.25, slide = 0, delay = 0) {
    if (!save.sound || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.3, freq = 1200, delay = 0) {
    if (!save.sound || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  },
  play(name, k = 1) {
    if (!this.ctx) return;
    switch (name) {
      case "flip": this.noise(0.04, 0.25, 900); this.tone(180, 0.05, "square", 0.12, -60); break;
      case "wall": this.tone(320 + k * 200, 0.04, "triangle", 0.08 * k); break;
      case "bumper": this.tone(520, 0.12, "sine", 0.3, 380); this.tone(1040, 0.08, "square", 0.08); break;
      case "sling": this.tone(240, 0.09, "sawtooth", 0.22, 300); this.noise(0.05, 0.2, 2000); break;
      case "target": this.tone(880, 0.07, "square", 0.18); this.tone(1320, 0.09, "square", 0.12, 0, 0.05); break;
      case "drop": this.tone(660, 0.06, "square", 0.18, -200); break;
      case "bank": [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, "square", 0.18, 0, i * 0.07)); break;
      case "roll": this.tone(1200, 0.05, "triangle", 0.15); break;
      case "spin": this.noise(0.03, 0.12, 3500); break;
      case "launch": this.noise(0.18, 0.3, 700); this.tone(140, 0.2, "sawtooth", 0.2, 500); break;
      case "plunger": this.tone(90, 0.05, "triangle", 0.06); break;
      case "drain": this.tone(400, 0.6, "sawtooth", 0.2, -340); break;
      case "lock": this.tone(300, 0.25, "sine", 0.25, 600); break;
      case "eject": this.tone(500, 0.15, "square", 0.2, 400); break;
      case "multi": [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.16, "sawtooth", 0.16, 0, i * 0.08)); break;
      case "mission": [659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.22, 0, i * 0.09)); break;
      case "nudge": this.noise(0.08, 0.3, 300); break;
      case "tilt": [300, 250, 200].forEach((f, i) => this.tone(f, 0.3, "square", 0.2, 0, i * 0.25)); break;
      case "save": this.tone(700, 0.2, "sine", 0.2, 300); break;
      case "extra": [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.14, "square", 0.16, 0, i * 0.08)); break;
      case "over": [523, 494, 440, 392, 330].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.2, 0, i * 0.18)); break;
    }
  }
};

/* ---------------- geometry helpers ---------------- */
const W = 400, H = 720, BR = 8.5;
function seg(ax, ay, bx, by, o = {}) { return Object.assign({ t: "seg", ax, ay, bx, by, e: 0.35, kind: "wall", flash: 0 }, o); }
function arc(cx, cy, r, a0, a1, o = {}) { return Object.assign({ t: "arc", cx, cy, r, a0, a1, e: 0.4, kind: "wall", flash: 0 }, o); }
function mirrorX(x) { return W - 36 - x; } // mirror across playfield centre (playfield 14..350, lane 356..388)

/* ---------------- tables ---------------- */
const TABLES = [
  { id: "neon", name: "Neon Arcade", pro: false, desc: "Classic three-bumper top with drop-target banks and a spinner.",
    colors: { bg: "#0b0620", floor: "#160b38", floor2: "#241152", wall: "#7df9ff", accent: "#ff4fd8", accent2: "#ffd166", art: "#ff4fd8", ball: "#e8ecff", inlay: "#2de2e6" },
    mission: { name: "NEON RUSH", need: 3, desc: "Complete the drop bank 3 times" }, bumperScore: 500, spinner: true, layout: "classic" },
  { id: "pirate", name: "Pirate Cove", pro: true, desc: "Treasure locks, a cannon kickout and a kraken multiball.",
    colors: { bg: "#04161a", floor: "#0c2b30", floor2: "#123a3a", wall: "#ffd27a", accent: "#ff7b3c", accent2: "#ffe08a", art: "#2ec4b6", ball: "#f4f1e6", inlay: "#c9a45c" },
    mission: { name: "TREASURE HUNT", need: 3, desc: "Lock 3 balls in the treasure chest" }, bumperScore: 600, spinner: false, layout: "cove" },
  { id: "clock", name: "Clockwork Foundry", pro: true, desc: "Spinning gears, steam kickers and the gear-train mission.",
    colors: { bg: "#140d06", floor: "#2a1c0e", floor2: "#3a2812", wall: "#e0b070", accent: "#ff9f43", accent2: "#ffe6b0", art: "#b87333", ball: "#f2e6d0", inlay: "#d4a15a" },
    mission: { name: "GEAR TRAIN", need: 8, desc: "Hit the spinning gears 8 times" }, bumperScore: 550, spinner: true, layout: "foundry" }
];

function buildTable(def) {
  const T = { def, walls: [], arcs: [], bumpers: [], targets: [], drops: [], rolls: [], spinners: [], holes: [], flippers: [], gears: [], decor: [], posts: [] };
  const L = 14, R = 350, RL = 388; // left wall, right playfield wall / lane left, lane right
  // outer shell
  T.walls.push(seg(L, 130, L, 560, { kind: "outer" }));
  T.walls.push(seg(RL, 130, RL, H, { kind: "outer" }));
  T.arcs.push(arc(201, 130, 187, Math.PI, TAU, { kind: "outer" }));
  T.walls.push(seg(R, 215, R, H - 20, { kind: "outer" }));
  T.walls.push(seg(R, H - 6, RL, H - 6, { kind: "outer" })); // lane floor: a ball falling back down the lane can be relaunched
  // lane exit curve: from lane top turning left into playfield: arc centred (R, 215) radius 38 from -PI/2..? lane right wall goes up to y=130 at x=388. top arc covers.
  // one-way gate at lane exit
  T.gate = seg(R, 200, RL - 2, 176, { kind: "gate", oneway: { nx: -0.55, ny: -0.83 } });
  // gate kept as data only (top arc guides the ball out of the lane)
  // plunger
  T.plunger = { x: 372, y: H - 16, pull: 0, charging: false };
  // bottom guides & outlanes
  const bl = [[L, 540, 44, 670], [44, 670, 112, 746]];
  for (const [ax, ay, bx, by] of bl) { T.walls.push(seg(ax, ay, bx, by, { kind: "guide" })); T.walls.push(seg(mirrorX(ax), ay, mirrorX(bx), by, { kind: "guide" })); }
  // inner lane guides (inlanes) creating outlanes
  T.walls.push(seg(52, 556, 60, 640, { kind: "guide" }));
  T.walls.push(seg(60, 640, 106, 652, { kind: "guide" }));
  T.walls.push(seg(mirrorX(52), 556, mirrorX(60), 640, { kind: "guide" }));
  T.walls.push(seg(mirrorX(60), 640, mirrorX(106), 652, { kind: "guide" }));
  // outlane rollovers
  T.rolls.push({ x: 36, y: 585, r: 11, kind: "out", lit: 0, id: "outL" });
  T.rolls.push({ x: mirrorX(36), y: 585, r: 11, kind: "out", lit: 0, id: "outR" });
  T.rolls.push({ x: 86, y: 636, r: 10, kind: "in", lit: 0, id: "inL" });
  T.rolls.push({ x: mirrorX(86), y: 636, r: 10, kind: "in", lit: 0, id: "inR" });
  // flippers
  T.flippers.push({ side: -1, px: 116, py: 672, len: 56, r0: 8.5, r1: 6, rest: 0.5, active: -0.5, ang: 0.5, omega: 0, prev: 0.5, pressed: false });
  T.flippers.push({ side: 1, px: 248, py: 672, len: 56, r0: 8.5, r1: 6, rest: Math.PI - 0.5, active: Math.PI + 0.5, ang: Math.PI - 0.5, omega: 0, prev: Math.PI - 0.5, pressed: false });
  // slingshots (triangles)
  const mkSling = (pts, face) => ({ pts, face, flash: 0, cool: 0 });
  T.slings = [mkSling([[62, 548], [114, 624], [76, 640]], 0), mkSling([[mirrorX(62), 548], [mirrorX(114), 624], [mirrorX(76), 640]], 1)];
  for (const s of T.slings) {
    for (let i = 0; i < 3; i++) {
      const a = s.pts[i], b = s.pts[(i + 1) % 3];
      T.walls.push(seg(a[0], a[1], b[0], b[1], { kind: i === 0 ? "sling" : "slingback", sling: i === 0 ? s : null, e: 0.3 }));
    }
  }
  const lay = def.layout;
  if (lay === "classic") {
    T.bumpers.push({ x: 140, y: 200, r: 22, flash: 0 }, { x: 226, y: 200, r: 22, flash: 0 }, { x: 183, y: 262, r: 22, flash: 0 });
    // top rollover lanes
    [70, 104, 138].forEach((x, i) => T.rolls.push({ x, y: 118, r: 10, kind: "top", lit: 0, id: "top" + i, laneX: x }));
    T.walls.push(seg(86, 70, 86, 112, { kind: "lane" }), seg(122, 66, 122, 112, { kind: "lane" }), seg(52, 80, 52, 112, { kind: "lane" }));
    // drop target banks on sides
    T.drops.push(makeBank([[44, 330], [50, 356], [56, 382], [62, 408]], "left"));
    T.drops.push(makeBank([[318, 330], [312, 356], [306, 382], [300, 408]], "right"));
    // spinner lane on right
    T.walls.push(seg(322, 150, 322, 300, { kind: "lane" }));
    T.spinners.push({ x1: 322, y: 226, x2: 350, ang: 0, omega: 0, cool: 0 });
    // stand-up targets near centre bottom
    T.targets.push({ x: 150, y: 330, a: 0, w: 26, flash: 0, lit: false, id: 0 }, { x: 214, y: 330, a: 0, w: 26, flash: 0, lit: false, id: 1 });
    T.holes.push({ x: 300, y: 470, r: 15, kind: "scoop", timer: 0, ball: null });
    T.decor.push({ type: "text", x: 182, y: 470, text: "NEON", size: 40 });
  } else if (lay === "cove") {
    T.bumpers.push({ x: 120, y: 190, r: 20 }, { x: 182, y: 160, r: 20 }, { x: 244, y: 190, r: 20 }, { x: 182, y: 232, r: 18 });
    T.bumpers.forEach((b) => b.flash = 0);
    // treasure lock holes
    T.holes.push({ x: 64, y: 300, r: 15, kind: "lock", timer: 0, ball: null });
    T.holes.push({ x: 300, y: 300, r: 15, kind: "lock", timer: 0, ball: null });
    T.walls.push(seg(40, 250, 40, 350, { kind: "lane" }), seg(324, 250, 324, 350, { kind: "lane" }));
    // cannon scoop
    T.holes.push({ x: 182, y: 320, r: 16, kind: "cannon", timer: 0, ball: null });
    // stand-up targets arc
    [[100, 400], [140, 380], [224, 380], [264, 400]].forEach((p, i) => T.targets.push({ x: p[0], y: p[1], a: 0, w: 24, flash: 0, lit: false, id: i }));
    T.drops.push(makeBank([[70, 440], [80, 464], [90, 488]], "left"));
    [80, 120, 160].forEach((x, i) => T.rolls.push({ x, y: 112 - i * 2, r: 10, kind: "top", lit: 0, id: "top" + i }));
    T.walls.push(seg(100, 62, 100, 104, { kind: "lane" }), seg(140, 58, 140, 104, { kind: "lane" }));
    T.decor.push({ type: "text", x: 182, y: 490, text: "COVE", size: 40 });
  } else {
    // foundry: gears
    T.gears.push({ x: 120, y: 210, r: 30, ang: 0, speed: 2.2, flash: 0 }, { x: 244, y: 210, r: 30, ang: 0, speed: -2.2, flash: 0 }, { x: 182, y: 290, r: 24, ang: 0, speed: 3.1, flash: 0 });
    T.bumpers.push({ x: 70, y: 150, r: 16, flash: 0 }, { x: 294, y: 150, r: 16, flash: 0 });
    T.drops.push(makeBank([[150, 380], [172, 380], [194, 380], [216, 380]], "mid"));
    T.drops.push(makeBank([[44, 330], [48, 356], [52, 382]], "left"));
    T.drops.push(makeBank([[318, 330], [314, 356], [310, 382]], "right"));
    T.targets.push({ x: 120, y: 440, a: 0, w: 24, flash: 0, lit: false, id: 0 }, { x: 244, y: 440, a: 0, w: 24, flash: 0, lit: false, id: 1 });
    T.walls.push(seg(322, 150, 322, 300, { kind: "lane" }));
    T.spinners.push({ x1: 322, y: 226, x2: 350, ang: 0, omega: 0, cool: 0 });
    T.holes.push({ x: 300, y: 470, r: 15, kind: "scoop", timer: 0, ball: null });
    [236, 270, 304].forEach((x, i) => T.rolls.push({ x, y: 104, r: 10, kind: "top", lit: 0, id: "top" + i }));
    T.walls.push(seg(253, 58, 253, 100, { kind: "lane" }), seg(287, 58, 287, 100, { kind: "lane" }));
    T.decor.push({ type: "text", x: 182, y: 500, text: "FORGE", size: 36 });
  }
  // convert targets/drops into segments for collision
  for (const t of T.targets) targetSeg(t);
  return T;
}
function makeBank(points, id) {
  const bank = { id, items: [], done: 0, resetTimer: 0 };
  points.forEach((p, i) => { const it = { x: p[0], y: p[1], down: false, flash: 0, bank, w: 20 }; bank.items.push(it); });
  return bank;
}
function targetSeg(t) {
  // horizontal face
  t.seg = seg(t.x - t.w / 2, t.y, t.x + t.w / 2, t.y, { kind: "target", e: 0.55, target: t });
}
function dropSeg(it) {
  const horiz = it.bank.id === "mid";
  it.seg = horiz ? seg(it.x - 9, it.y, it.x + 9, it.y, { kind: "drop", e: 0.3, drop: it }) : seg(it.x, it.y - 10, it.x, it.y + 10, { kind: "drop", e: 0.3, drop: it });
}

/* ---------------- game state ---------------- */
const G = {
  state: "menu", table: null, def: TABLES[0], balls: [], score: 0, ballNo: 1, ballsPerGame: 3, extraBalls: 0,
  mult: 1, bonus: 0, tiltWarn: 0, tilted: false, ballSave: 0, launched: false, missionProgress: 0, missionLevel: 0,
  multiball: false, locks: 0, msgTimer: 0, particles: [], floats: [], shake: 0, time: 0, plungerHeld: false, plungerPull: 0,
  drainTimer: 0, waitingServe: true, nudgeCool: 0, flashAll: 0, jackpot: 0
};

function newGame(def) {
  G.def = def; G.table = buildTable(def);
  for (const b of G.table.drops) b.items.forEach(dropSeg);
  G.score = 0; G.ballNo = 1; G.extraBalls = 0; G.ballsPerGame = save.balls; G.mult = 1; G.bonus = 0;
  G.missionProgress = 0; G.missionLevel = 0; G.locks = 0; G.multiball = false; G.jackpot = 0;
  G.state = "play"; G.particles = []; G.floats = [];
  serveBall();
  $("#hud").hidden = false; $("#touchPad").hidden = false;
  showScreen(null);
  showMsg(def.name.toUpperCase(), 1.6);
}
function serveBall() {
  G.balls = [{ x: 372, y: H - 34, vx: 0, vy: 0, held: null, trail: [], inLane: true }];
  G.tilted = false; G.tiltWarn = 0; G.launched = false; G.waitingServe = true; G.plungerPull = 0; G.multiball = false;
  G.ballSave = 0; G.drainTimer = 0;
  for (const f of G.table.flippers) f.pressed = false;
}
function addBall(x, y, vx, vy) {
  G.balls.push({ x, y, vx, vy, held: null, trail: [], inLane: false });
}

/* ---------------- messages / fx ---------------- */
const msgEl = $("#msg");
function showMsg(text, dur = 1.4, sub = "") {
  msgEl.innerHTML = text + (sub ? '<div style="font-size:.9rem;font-weight:700;margin-top:4px">' + sub + "</div>" : "");
  msgEl.classList.add("show"); G.msgTimer = dur;
}
function floatText(x, y, text, color) { G.floats.push({ x, y, text, color: color || "#fff", life: 1 }); }
function burst(x, y, color, n = 10, spd = 160) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = spd * (0.3 + Math.random() * 0.7); G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, color, r: 1.5 + Math.random() * 2.5 }); }
}
function addScore(n, x, y) {
  const v = Math.round(n * G.mult * (G.multiball ? 2 : 1));
  G.score += v; G.bonus += Math.round(n / 10);
  if (x !== undefined) floatText(x, y, String(v), G.def.colors.accent2);
  if (!G.extraAwarded && G.score >= 150000) { G.extraAwarded = true; G.extraBalls++; Snd.play("extra"); showMsg("EXTRA BALL!", 1.5); }
}

/* ---------------- physics ---------------- */
const GRAV = 1150, MAXV = 2600;
function stepPhysics(dt) {
  const T = G.table;
  // flippers
  for (const f of T.flippers) {
    f.prev = f.ang;
    const target = (f.pressed && !G.tilted) ? f.active : f.rest;
    const spd = (f.pressed && !G.tilted) ? 30 : 16;
    const d = target - f.ang;
    const mv = clamp(d, -spd * dt, spd * dt);
    f.ang += mv;
    f.omega = (f.ang - f.prev) / dt;
  }
  for (const b of G.balls) {
    if (b.held) { const h = b.held; b.x = h.x; b.y = h.y; continue; }
    b.vy += GRAV * dt;
    // lane: plunger supports ball
    const sp = Math.hypot(b.vx, b.vy); if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    // slight damping
    b.vx *= (1 - 0.08 * dt); b.vy *= (1 - 0.08 * dt);
    if (b.inLane && b.x > 352) {
      const top = (H - 30) - G.plungerPull * 26;
      if (b.y + BR > top && b.vy >= 0) { b.y = top - BR; b.vy = 0; b.vx = 0; }
    }
    collideBall(b, dt);
  }
  // ball-ball
  for (let i = 0; i < G.balls.length; i++) for (let j = i + 1; j < G.balls.length; j++) {
    const a = G.balls[i], b = G.balls[j]; if (a.held || b.held) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < BR * 2) {
      const nx = dx / d, ny = dy / d, p = (BR * 2 - d) / 2;
      a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) { const imp = -(1 + 0.9) * rv / 2; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; }
    }
  }
}

function resolve(b, nx, ny, pen, e, svx = 0, svy = 0, kick = 0) {
  b.x += nx * pen; b.y += ny * pen;
  const rvx = b.vx - svx, rvy = b.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const j = -(1 + e) * vn;
    b.vx += j * nx; b.vy += j * ny;
    // friction
    const tx = -ny, ty = nx; const vt = (b.vx - svx) * tx + (b.vy - svy) * ty;
    b.vx -= vt * 0.04 * tx; b.vy -= vt * 0.04 * ty;
  }
  if (kick) { b.vx += nx * kick; b.vy += ny * kick; }
  return vn;
}

function collideSegment(b, s, dt) {
  const dx = s.bx - s.ax, dy = s.by - s.ay; const L2 = dx * dx + dy * dy;
  let t = ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / L2; t = clamp(t, 0, 1);
  const cx = s.ax + dx * t, cy = s.ay + dy * t;
  let nx = b.x - cx, ny = b.y - cy; let d = Math.hypot(nx, ny);
  const rr = BR + (s.r || 2.5);
  if (d >= rr) return;
  if (d < 1e-6) { const l = Math.sqrt(L2); nx = -dy / l; ny = dx / l; d = 0.0001; } else { nx /= d; ny /= d; }
  if (s.oneway) {
    // gate only blocks balls moving opposite to allowed direction; pass if moving along allowed dir or coming from allowed side
    const side = (b.x - cx) * s.oneway.nx + (b.y - cy) * s.oneway.ny;
    if (side > 0) return; // already on exit side
  }
  if (s.kind === "drop" && s.drop.down) return;
  let kick = 0;
  if (s.kind === "sling" && s.sling) {
    const sl = s.sling;
    if (sl.cool <= 0) { kick = 420; sl.flash = 0.18; sl.cool = 0.08; addScore(110, b.x, b.y - 14); Snd.play("sling"); burst(cx, cy, G.def.colors.accent, 6, 120); }
  }
  const vn = resolve(b, nx, ny, rr - d, kick ? 0.5 : s.e, 0, 0, kick);
  if (s.kind === "target" && vn < -40) { hitTarget(s.target, b); }
  if (s.kind === "drop" && !s.drop.down && vn < -30) { hitDrop(s.drop, b); }
  if (vn < -120 && (s.kind === "wall" || s.kind === "outer" || s.kind === "guide")) Snd.play("wall", clamp(-vn / 1500, 0.2, 1));
}
function collideArc(b, a) {
  const dx = b.x - a.cx, dy = b.y - a.cy; const d = Math.hypot(dx, dy);
  let ang = Math.atan2(dy, dx); if (ang < 0) ang += TAU;
  let a0 = a.a0, a1 = a.a1;
  let inRange = ang >= a0 && ang <= a1;
  const rr = BR + 2.5;
  if (inRange) {
    // ball centre outside arc circle radius? arcs are outer boundary: ball is inside, collides when d + rr > r (approaching from inside)
    if (a.inner !== false) {
      if (d + rr > a.r) { const nx = -dx / d, ny = -dy / d; resolve(b, nx, ny, d + rr - a.r, a.e); }
    }
  } else {
    // endpoints
    for (const ea of [a0, a1]) {
      const ex = a.cx + Math.cos(ea) * a.r, ey = a.cy + Math.sin(ea) * a.r;
      let nx = b.x - ex, ny = b.y - ey; const dd = Math.hypot(nx, ny);
      if (dd < rr && dd > 1e-6) { nx /= dd; ny /= dd; resolve(b, nx, ny, rr - dd, a.e); }
    }
  }
}
function flipperCapsule(f) {
  const tx = f.px + Math.cos(f.ang) * f.len, ty = f.py + Math.sin(f.ang) * f.len;
  return { ax: f.px, ay: f.py, bx: tx, by: ty };
}
function collideFlipper(b, f) {
  const c = flipperCapsule(f);
  const dx = c.bx - c.ax, dy = c.by - c.ay; const L2 = dx * dx + dy * dy;
  let t = ((b.x - c.ax) * dx + (b.y - c.ay) * dy) / L2; t = clamp(t, 0, 1);
  const cx = c.ax + dx * t, cy = c.ay + dy * t;
  let nx = b.x - cx, ny = b.y - cy; let d = Math.hypot(nx, ny);
  const fr = f.r0 + (f.r1 - f.r0) * t;
  const rr = BR + fr;
  if (d >= rr) return;
  if (d < 1e-6) { nx = 0; ny = -1; d = 0.0001; } else { nx /= d; ny /= d; }
  // surface velocity due to rotation: v = omega x r (screen coords, omega positive = clockwise visually)
  const rx = cx - f.px, ry = cy - f.py;
  const svx = -f.omega * ry, svy = f.omega * rx;
  const rvn = (b.vx - svx) * nx + (b.vy - svy) * ny;
  b.x += nx * (rr - d); b.y += ny * (rr - d);
  if (rvn < 0) {
    const e = Math.abs(f.omega) > 4 ? 0.25 : 0.45;
    const j = -(1 + e) * rvn;
    b.vx += j * nx; b.vy += j * ny;
    // tangential grip from flipper rubber
    const tx = -ny, ty = nx; const vt = (b.vx - svx) * tx + (b.vy - svy) * ty;
    b.vx -= vt * 0.12 * tx; b.vy -= vt * 0.12 * ty;
    if (Math.abs(f.omega) > 4 && rvn < -60) { Snd.play("flip"); G.shake = Math.max(G.shake, 1.5); }
  }
}
function collideCircle(b, c, cr, e = 0.5) {
  let nx = b.x - c.x, ny = b.y - c.y; let d = Math.hypot(nx, ny);
  const rr = BR + cr;
  if (d >= rr) return 0;
  if (d < 1e-6) { nx = 0; ny = -1; d = 0.0001; } else { nx /= d; ny /= d; }
  const vn = (b.vx) * nx + (b.vy) * ny;
  resolve(b, nx, ny, rr - d, e);
  return vn < 0 ? vn : -1;
}

function collideBall(b, dt) {
  const T = G.table;
  for (const s of T.walls) collideSegment(b, s, dt);
  for (const a of T.arcs) collideArc(b, a);
  for (const bk of T.drops) for (const it of bk.items) if (!it.down) collideSegment(b, it.seg, dt);
  for (const t of T.targets) collideSegment(b, t.seg, dt);
  for (const f of T.flippers) collideFlipper(b, f);
  for (const p of T.bumpers) {
    const vn = collideCircle(b, p, p.r, 0.6);
    if (vn) {
      let nx = b.x - p.x, ny = b.y - p.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      b.vx += nx * 330; b.vy += ny * 330;
      p.flash = 0.2; addScore(T.def.bumperScore / 5, b.x, b.y - 20); Snd.play("bumper"); burst(b.x, b.y, T.def.colors.accent2, 8, 140);
      if (T.def.layout === "foundry") missionEvent("gear");
    }
  }
  for (const g of T.gears) {
    const vn = collideCircle(b, g, g.r, 0.5);
    if (vn) {
      // spinning gear adds tangential velocity
      let nx = b.x - g.x, ny = b.y - g.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      const tx = -ny, ty = nx; const surf = g.speed * g.r;
      b.vx += tx * surf * 0.35 + nx * 120; b.vy += ty * surf * 0.35 + ny * 120;
      g.flash = 0.2; addScore(250, b.x, b.y - 20); Snd.play("bumper"); burst(b.x, b.y, T.def.colors.accent, 6, 120);
      missionEvent("gear");
    }
  }
  // posts at sling bottoms: none
  // rollovers (sensors)
  for (const r of T.rolls) {
    const inside = Math.hypot(b.x - r.x, b.y - r.y) < r.r + 2;
    if (inside && !r.hot) { r.hot = true; hitRoll(r, b); }
    if (!inside) r.hot = false;
  }
  // spinners
  for (const s of T.spinners) {
    const crossed = Math.abs(b.y - s.y) < BR + 3 && b.x > s.x1 && b.x < s.x2;
    if (crossed && s.cool <= 0) { s.cool = 0.25; s.omega = Math.sign(b.vy || 1) * clamp(Math.abs(b.vy) / 25, 8, 40); addScore(150, b.x, b.y); }
    if (crossed) { b.vy *= 0.985; }
  }
  // holes
  for (const h of T.holes) {
    if (h.ball) continue;
    if (Math.hypot(b.x - h.x, b.y - h.y) < h.r - 2) {
      h.ball = b; b.held = h; b.vx = 0; b.vy = 0; h.timer = 1.0; Snd.play("lock");
      if (h.kind === "lock") { addScore(2500, h.x, h.y - 20); missionEvent("lock"); }
      else addScore(1500, h.x, h.y - 20);
    }
  }
}

/* ---------------- scoring events ---------------- */
function hitTarget(t, b) {
  t.flash = 0.25; addScore(750, t.x, t.y - 16); Snd.play("target"); burst(t.x, t.y, G.def.colors.accent2, 6);
  t.lit = true;
  if (G.table.targets.every((q) => q.lit)) { G.table.targets.forEach((q) => q.lit = false); G.mult = Math.min(5, G.mult + 1); Snd.play("bank"); showMsg("MULTIPLIER ×" + G.mult, 1.2); }
}
function hitDrop(it, b) {
  it.down = true; it.flash = 0.2; addScore(500, it.x, it.y - 14); Snd.play("drop");
  const bk = it.bank;
  if (bk.items.every((q) => q.down)) {
    bk.done++; bk.resetTimer = 1.4; addScore(3000); Snd.play("bank"); burst(it.x, it.y, G.def.colors.accent, 16, 200);
    if (G.def.layout !== "cove") missionEvent("bank");
    else { G.mult = Math.min(5, G.mult + 1); showMsg("MULTIPLIER ×" + G.mult, 1.2); }
  }
}
function hitRoll(r, b) {
  r.lit = 0.6; Snd.play("roll");
  if (r.kind === "top") {
    addScore(1000, r.x, r.y + 20);
    const tops = G.table.rolls.filter((q) => q.kind === "top");
    if (tops.every((q) => q.litTimer > 0)) { tops.forEach((q) => q.litTimer = 0); addScore(5000); G.mult = Math.min(5, G.mult + 1); showMsg("LANES COMPLETE ×" + G.mult, 1.2); Snd.play("bank"); }
    r.litTimer = 6;
  } else if (r.kind === "in") { addScore(500, r.x, r.y); }
  else { addScore(250, r.x, r.y); }
}
function missionEvent(kind) {
  const m = G.def.mission;
  const want = G.def.layout === "cove" ? "lock" : G.def.layout === "foundry" ? "gear" : "bank";
  if (kind !== want) return;
  if (G.multiball) { G.jackpot++; addScore(10000); showMsg("JACKPOT!", 1.0, "+" + (10000 * G.mult).toLocaleString()); Snd.play("mission"); return; }
  G.missionProgress++;
  if (G.missionProgress >= m.need) { G.missionProgress = 0; G.missionLevel++; startMultiball(); }
  else showMsg(m.name + " " + G.missionProgress + "/" + m.need, 1.0);
}
function startMultiball() {
  G.multiball = true; G.jackpot = 0;
  showMsg("MULTIBALL!", 2.0, G.def.layout === "cove" ? "Kraken unleashed — locks score jackpots" : "Every score doubled");
  Snd.play("multi"); G.flashAll = 1;
  const live = G.balls.filter((b) => !b.held).length;
  for (let i = live; i < 3; i++) addBall(372, H - 60 - i * 30, 0, -1900 + i * 100);
  // release held locks
  for (const h of G.table.holes) if (h.ball && h.kind === "lock") { ejectHole(h); }
  G.locks = 0;
}

/* ---------------- holes update ---------------- */
function ejectHole(h) {
  const b = h.ball; if (!b) return;
  h.ball = null; b.held = null;
  if (h.kind === "cannon") { b.x = h.x; b.y = h.y + 22; b.vx = (Math.random() - 0.5) * 200; b.vy = 700; }
  else if (h.kind === "lock") { b.x = h.x + (h.x < 200 ? 24 : -24); b.y = h.y + 10; b.vx = h.x < 200 ? 250 : -250; b.vy = 300; }
  else { b.x = h.x - 20; b.y = h.y + 8; b.vx = -300; b.vy = 350; }
  Snd.play("eject");
}

/* ---------------- plunger & nudges ---------------- */
function launch() {
  const b = G.balls.find((q) => q.inLane && q.x > 352 && !q.held);
  if (!b || G.state !== "play") { G.plungerPull = 0; return; }
  const p = Math.max(G.plungerPull, 0.12);
  b.vy = -(900 + p * 1500); b.vx = 0;
  G.plungerPull = 0; G.launched = true; G.waitingServe = false; G.ballSave = 9;
  Snd.play("launch");
}
function nudge(dir) {
  if (G.state !== "play" || G.tilted || G.nudgeCool > 0) return;
  G.nudgeCool = 0.25;
  for (const b of G.balls) { if (b.held) continue; b.vx += dir * 120; b.vy -= 90; }
  G.shake = 5; Snd.play("nudge");
  G.tiltWarn++;
  if (G.tiltWarn === 2) showMsg("WARNING", 0.8, "Careful with the nudges");
  if (G.tiltWarn >= 3) { G.tilted = true; Snd.play("tilt"); showMsg("TILT!", 2.0, "Flippers disabled"); for (const f of G.table.flippers) f.pressed = false; }
}
function nudgeUp() {
  if (G.state !== "play" || G.tilted || G.nudgeCool > 0) return;
  G.nudgeCool = 0.25;
  for (const b of G.balls) { if (b.held) continue; b.vy -= 170; }
  G.shake = 5; Snd.play("nudge"); G.tiltWarn++;
  if (G.tiltWarn === 2) showMsg("WARNING", 0.8, "Careful with the nudges");
  if (G.tiltWarn >= 3) { G.tilted = true; Snd.play("tilt"); showMsg("TILT!", 2.0, "Flippers disabled"); }
}

/* ---------------- update ---------------- */
function update(dt) {
  if (G.state !== "play") { updateFx(dt); return; }
  G.time += dt;
  const T = G.table;
  // plunger charge
  if (G.plungerHeld) { G.plungerPull = Math.min(1, G.plungerPull + dt * 1.1); }
  // substeps
  let maxSp = 0; for (const b of G.balls) maxSp = Math.max(maxSp, Math.hypot(b.vx, b.vy));
  const n = clamp(Math.ceil(Math.max(dt * 480, maxSp * dt / (BR * 0.6))), 4, 40);
  const h = dt / n;
  for (let i = 0; i < n; i++) stepPhysics(h);

  // timers
  G.nudgeCool = Math.max(0, G.nudgeCool - dt);
  if (G.ballSave > 0 && G.launched) G.ballSave -= dt;
  for (const p of T.bumpers) p.flash = Math.max(0, p.flash - dt);
  for (const g of T.gears) { g.ang += g.speed * dt; g.flash = Math.max(0, g.flash - dt); }
  for (const s of T.slings) { s.flash = Math.max(0, s.flash - dt); s.cool -= dt; }
  for (const t of T.targets) t.flash = Math.max(0, t.flash - dt);
  for (const bk of T.drops) { if (bk.resetTimer > 0) { bk.resetTimer -= dt; if (bk.resetTimer <= 0) bk.items.forEach((q) => q.down = false); } }
  for (const r of T.rolls) { r.lit = Math.max(0, r.lit - dt); if (r.litTimer > 0) r.litTimer -= dt; }
  for (const s of T.spinners) { s.ang += s.omega * dt; s.omega *= (1 - 1.2 * dt); s.cool -= dt; if (Math.abs(s.omega) > 3 && Math.random() < dt * 12) { addScore(50); Snd.play("spin"); } }
  for (const h of T.holes) { if (h.ball) { h.timer -= dt; if (h.timer <= 0) { if (h.kind === "lock" && !G.multiball && G.locks < 2 && G.def.layout === "cove") { /* keep? no, eject */ } ejectHole(h); } } }
  for (const s of T.walls) s.flash = Math.max(0, s.flash - dt);
  G.flashAll = Math.max(0, G.flashAll - dt);

  for (const b of G.balls) { if (b.inLane && (b.x < 350 || b.y > H - 5)) b.inLane = false; if (!b.inLane && b.x > 356 && b.y > 300 && b.vy > 0 && G.balls.length === 1) { /* returned to lane */ } }
  for (const b of G.balls) { b.trail.push(b.x, b.y); if (b.trail.length > 12) b.trail.splice(0, 2); }

  // stuck-ball rescue: a ball resting away from flippers/lane for a while gets a nudge
  for (const b of G.balls) {
    if (b.held || b.inLane) { b.still = 0; continue; }
    const onFlipper = b.y > 640 && b.x > 100 && b.x < 264;
    if (Math.hypot(b.vx, b.vy) < 22 && !onFlipper) { b.still = (b.still || 0) + dt; } else b.still = 0;
    if (b.still > 3.5) { b.still = 0; b.vy += 160; b.vx += (b.x < 182 ? 90 : -90); }
  }
  // drains
  for (let i = G.balls.length - 1; i >= 0; i--) {
    const b = G.balls[i];
    if (b.y > H + 20) {
      if (b.inLane) continue;
      G.balls.splice(i, 1);
    }
  }
  // ball sitting in lane drained? not possible
  if (G.balls.length === 0) {
    if (G.drainTimer <= 0 && !G.draining) {
      if (G.ballSave > 0 && !G.tilted) {
        G.ballSave = 0; Snd.play("save"); showMsg("BALL SAVED!", 1.2);
        addBall(372, H - 60, 0, -2000);
      } else { G.draining = true; G.drainTimer = 1.3; Snd.play("drain"); const bn = G.bonus * G.mult; G.score += bn; showMsg("BALL " + G.ballNo + " LOST", 1.2, "Bonus +" + bn.toLocaleString()); G.bonus = 0; }
    }
  }
  if (G.draining) {
    G.drainTimer -= dt;
    if (G.drainTimer <= 0) {
      G.draining = false;
      if (G.extraBalls > 0) { G.extraBalls--; showMsg("SHOOT AGAIN!", 1.2); }
      else G.ballNo++;
      if (G.ballNo > G.ballsPerGame) { gameOver(); }
      else { G.mult = 1; serveBall(); }
    }
  }
  updateFx(dt);
  updateHud();
}
function updateFx(dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) { const p = G.particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; if (p.life <= 0) G.particles.splice(i, 1); }
  for (let i = G.floats.length - 1; i >= 0; i--) { const f = G.floats[i]; f.life -= dt * 0.9; f.y -= 30 * dt; if (f.life <= 0) G.floats.splice(i, 1); }
  G.shake = Math.max(0, G.shake - dt * 20);
  if (G.msgTimer > 0) { G.msgTimer -= dt; if (G.msgTimer <= 0) msgEl.classList.remove("show"); }
}

/* ---------------- rendering ---------------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let view = { s: 1, ox: 0, oy: 0, dpr: 1 };
function resize() {
  const st = $("#stage"); const w = st.clientWidth, h = st.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const s = Math.min(w / W, h / H);
  view = { s, ox: (w - W * s) / 2, oy: (h - H * s) / 2, dpr, w, h };
}
window.addEventListener("resize", resize);

function draw() {
  const { s, ox, oy, dpr, w, h } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const def = G.def, C = def.colors;
  ctx.fillStyle = "#05060f"; ctx.fillRect(0, 0, w, h);
  const T = G.table || menuTable;
  ctx.save();
  const sh = G.shake; ctx.translate(ox + (Math.random() - 0.5) * sh, oy + (Math.random() - 0.5) * sh); ctx.scale(s, s);
  // cabinet
  roundRect(-8, -8, W + 16, H + 16, 18); ctx.fillStyle = "#1a1d33"; ctx.fill();
  // floor
  const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, C.floor2); grd.addColorStop(1, C.floor);
  roundRect(0, 0, W, H, 12); ctx.fillStyle = grd; ctx.fill();
  drawArt(T, C);
  // lane floor
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(352, 200, 36, H - 200);
  // inserts
  for (const r of T.rolls) {
    const on = r.lit > 0 || r.litTimer > 0;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 1.25, 0, 0, TAU);
    ctx.fillStyle = on ? C.accent2 : "rgba(255,255,255,.12)"; ctx.shadowColor = C.accent2; ctx.shadowBlur = on ? 14 : 0; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // holes
  for (const h of T.holes) {
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fillStyle = "#050505"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = h.kind === "lock" ? C.accent2 : C.accent; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "bold 8px system-ui"; ctx.textAlign = "center";
    ctx.fillText(h.kind === "lock" ? "LOCK" : h.kind === "cannon" ? "CANNON" : "SCOOP", h.x, h.y + h.r + 10);
  }
  // gears
  for (const g of T.gears) drawGear(g, C);
  // bumpers
  for (const p of T.bumpers) drawBumper(p, C);
  // walls
  ctx.lineCap = "round";
  for (const wseg of T.walls) {
    if (wseg.kind === "sling") { continue; }
    ctx.beginPath(); ctx.moveTo(wseg.ax, wseg.ay); ctx.lineTo(wseg.bx, wseg.by);
    ctx.strokeStyle = wseg.kind === "gate" ? "rgba(255,255,255,.35)" : C.wall; ctx.lineWidth = wseg.kind === "outer" ? 6 : 4;
    ctx.shadowColor = C.wall; ctx.shadowBlur = def.id === "neon" ? 8 : 0; ctx.stroke(); ctx.shadowBlur = 0;
  }
  for (const a of T.arcs) { ctx.beginPath(); ctx.arc(a.cx, a.cy, a.r, a.a0, a.a1); ctx.strokeStyle = C.wall; ctx.lineWidth = 6; ctx.shadowColor = C.wall; ctx.shadowBlur = def.id === "neon" ? 8 : 0; ctx.stroke(); ctx.shadowBlur = 0; }
  // slingshots
  for (const sl of T.slings) {
    ctx.beginPath(); sl.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.fillStyle = sl.flash > 0 ? "#ffffff" : C.accent; ctx.shadowColor = C.accent; ctx.shadowBlur = sl.flash > 0 ? 24 : 6; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.stroke();
  }
  // targets
  for (const t of T.targets) {
    ctx.lineWidth = 6; ctx.strokeStyle = t.flash > 0 ? "#fff" : t.lit ? C.accent2 : C.accent; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = t.lit ? 12 : 4;
    ctx.beginPath(); ctx.moveTo(t.seg.ax, t.seg.ay - 3); ctx.lineTo(t.seg.bx, t.seg.by - 3); ctx.stroke(); ctx.shadowBlur = 0;
  }
  // drops
  for (const bk of T.drops) for (const it of bk.items) {
    const sg = it.seg;
    if (it.down) { ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sg.ax, sg.ay); ctx.lineTo(sg.bx, sg.by); ctx.stroke(); continue; }
    ctx.strokeStyle = "#f4f4ff"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sg.ax, sg.ay); ctx.lineTo(sg.bx, sg.by); ctx.stroke();
    ctx.strokeStyle = C.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sg.ax, sg.ay); ctx.lineTo(sg.bx, sg.by); ctx.stroke();
  }
  // spinners
  for (const sp of T.spinners) {
    ctx.save(); ctx.translate((sp.x1 + sp.x2) / 2, sp.y); ctx.scale(1, Math.cos(sp.ang) * 0.9 + 0.1 * Math.sign(Math.cos(sp.ang) || 1));
    ctx.fillStyle = C.accent2; ctx.fillRect(-(sp.x2 - sp.x1) / 2 + 2, -5, sp.x2 - sp.x1 - 4, 10); ctx.restore();
    ctx.fillStyle = "#ddd"; ctx.fillRect(sp.x1 - 2, sp.y - 8, 4, 16); ctx.fillRect(sp.x2 - 2, sp.y - 8, 4, 16);
  }
  // flippers
  for (const f of T.flippers) drawFlipper(f, C);
  // plunger
  const pl = T.plunger; const pull = G.plungerPull;
  ctx.fillStyle = "#9aa3c7"; ctx.fillRect(pl.x - 7, H - 28 + pull * 26, 14, 8);
  ctx.strokeStyle = "#c9d2ff"; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i < 6; i++) { const yy = H - 20 + pull * 26 + i * 3; ctx.moveTo(pl.x - 6, yy); ctx.lineTo(pl.x + 6, yy + 2); }
  ctx.stroke();
  if (G.state === "play" && G.waitingServe) {
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = "bold 9px system-ui"; ctx.textAlign = "center";
    ctx.save(); ctx.translate(pl.x, H - 150); ctx.rotate(-Math.PI / 2); ctx.fillText(pull > 0 ? "RELEASE!" : "PULL DOWN TO LAUNCH", 0, 3); ctx.restore();
    // pull meter
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(pl.x - 4, H - 120, 8, 60); ctx.fillStyle = C.accent; ctx.fillRect(pl.x - 4, H - 60 - pull * 60, 8, pull * 60);
  }
  // balls
  for (const b of G.balls) drawBall(b, C);
  // particles
  for (const p of G.particles) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  for (const f of G.floats) { ctx.globalAlpha = clamp(f.life, 0, 1); ctx.fillStyle = f.color; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center"; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  if (G.flashAll > 0) { ctx.fillStyle = "rgba(255,255,255," + G.flashAll * 0.35 + ")"; ctx.fillRect(0, 0, W, H); }
  // tilt lamp
  if (G.state === "play") {
    ctx.textAlign = "center"; ctx.font = "bold 12px system-ui";
    ctx.fillStyle = G.tilted ? "#ff3b3b" : G.tiltWarn >= 2 ? "rgba(255,120,80,.9)" : "rgba(255,255,255,.18)";
    ctx.fillText("TILT", 182, 560);
    if (G.ballSave > 0 && !G.multiball) { ctx.fillStyle = C.accent2; ctx.font = "bold 10px system-ui"; ctx.fillText("BALL SAVE", 182, 540); }
    // mission lamps
    const m = def.mission; ctx.font = "bold 9px system-ui"; ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillText(m.name + "  " + G.missionProgress + "/" + m.need + (G.multiball ? "  · MULTIBALL" : ""), 182, 600);
  }
  ctx.restore();
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawArt(T, C) {
  ctx.save();
  ctx.globalAlpha = 0.18; ctx.strokeStyle = C.inlay; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(182, 440, 40 + i * 22, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 0.22; ctx.fillStyle = C.art; ctx.textAlign = "center";
  for (const d of T.decor) { if (d.type === "text") { ctx.font = "900 " + d.size + "px system-ui"; ctx.fillText(d.text, d.x, d.y); } }
  // stars / dots
  ctx.globalAlpha = 0.25; ctx.fillStyle = C.accent2;
  for (let i = 0; i < 26; i++) { const x = 30 + ((i * 97) % 310), y = 60 + ((i * 53) % 600); ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawBumper(p, C) {
  ctx.beginPath(); ctx.arc(p.x, p.y + 3, p.r, 0, TAU); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fillStyle = p.flash > 0 ? "#ffffff" : C.accent; ctx.shadowColor = C.accent; ctx.shadowBlur = p.flash > 0 ? 26 : 10; ctx.fill(); ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.62, 0, TAU); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.34, 0, TAU); ctx.fillStyle = C.accent2; ctx.fill();
}
function drawGear(g, C) {
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.ang);
  ctx.fillStyle = g.flash > 0 ? "#fff" : C.inlay; ctx.shadowColor = C.accent; ctx.shadowBlur = g.flash > 0 ? 20 : 4;
  ctx.beginPath();
  const teeth = 10;
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU; const r = i % 2 ? g.r : g.r * 0.82; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(0, 0, g.r * 0.45, 0, TAU); ctx.fillStyle = C.floor; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, g.r * 0.18, 0, TAU); ctx.fillStyle = C.accent2; ctx.fill();
  ctx.restore();
}
function drawFlipper(f, C) {
  const c = flipperCapsule(f);
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(c.ax, c.ay + 3); ctx.lineTo(c.bx, c.by + 3); ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = f.r0 * 2; ctx.stroke();
  const g = ctx.createLinearGradient(c.ax, c.ay, c.bx, c.by); g.addColorStop(0, "#ffffff"); g.addColorStop(1, C.accent2);
  ctx.beginPath(); ctx.moveTo(c.ax, c.ay); ctx.lineTo(c.bx, c.by); ctx.strokeStyle = g; ctx.lineWidth = f.r0 * 1.9; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.ax, c.ay); ctx.lineTo(c.bx, c.by); ctx.strokeStyle = C.accent; ctx.lineWidth = f.r0 * 0.9; ctx.stroke();
  ctx.beginPath(); ctx.arc(f.px, f.py, 4, 0, TAU); ctx.fillStyle = "#222"; ctx.fill();
}
function drawBall(b, C) {
  for (let i = 0; i < b.trail.length; i += 2) { ctx.globalAlpha = (i / b.trail.length) * 0.18; ctx.beginPath(); ctx.arc(b.trail[i], b.trail[i + 1], BR * 0.8, 0, TAU); ctx.fillStyle = "#fff"; ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(b.x + 2, b.y + 3, BR, 0, TAU); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
  const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, BR);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#d5dcf5"); g.addColorStop(1, "#6d78a8");
  ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, TAU); ctx.fillStyle = g; ctx.fill();
  if (b.held) { ctx.globalAlpha = 0.5; ctx.fillStyle = "#000"; ctx.fill(); ctx.globalAlpha = 1; }
}
let menuTable = buildTable(TABLES[0]);

/* ---------------- HUD ---------------- */
function updateHud() {
  $("#hudScore").textContent = G.score.toLocaleString();
  $("#hudTable").textContent = G.def.name;
  const ballsLeft = Math.max(0, G.ballsPerGame - G.ballNo + 1);
  $("#hudInfo").textContent = "Ball " + Math.min(G.ballNo, G.ballsPerGame) + "/" + G.ballsPerGame + " · ×" + G.mult + (G.extraBalls ? " · +" + G.extraBalls + " extra" : "") + (G.multiball ? " · MULTIBALL" : "");
}

/* ---------------- screens & menus ---------------- */
const screens = ["menuScreen", "pauseScreen", "overScreen", "scoresScreen", "settingsScreen"];
let scoreReturn = "menuScreen";
function showScreen(id) {
  screens.forEach((s) => $("#" + s).hidden = s !== id);
  const inGame = G.state === "play" || G.state === "paused";
  $("#hud").hidden = !inGame; $("#touchPad").hidden = !inGame;
  if (id === "menuScreen") { $("#hud").hidden = true; $("#touchPad").hidden = true; }
}
function buildTableList() {
  const box = $("#tableList"); box.innerHTML = "";
  for (const t of TABLES) {
    const b = document.createElement("button"); b.type = "button"; b.className = "table-card"; b.dataset.id = t.id;
    b.setAttribute("aria-pressed", String(G.def.id === t.id));
    const locked = t.pro && !isPro();
    b.innerHTML = '<span class="sw" style="background:linear-gradient(135deg,' + t.colors.floor2 + ',' + t.colors.accent + ')"></span><span><span class="tc-name">' + t.name + '</span><br><span class="tc-desc">' + t.desc + '</span></span>' + (locked ? '<span class="lock">✦ PRO</span>' : t.pro ? '<span class="lock">PRO ✓</span>' : "");
    b.addEventListener("click", () => {
      if (locked) { openPaywall(t.name + " is part of PinballForge Pro."); return; }
      G.def = t; save.table = t.id; persist(); menuTable = buildTable(t); menuTable.drops.forEach((bk) => bk.items.forEach(dropSeg)); buildTableList();
    });
    box.appendChild(b);
  }
}
function pause() { if (G.state !== "play") return; G.state = "paused"; releaseAll(); showScreen("pauseScreen"); }
function resume() { if (G.state !== "paused") return; G.state = "play"; showScreen(null); }
function quitToMenu() { G.state = "menu"; releaseAll(); showScreen("menuScreen"); buildTableList(); }
function releaseAll() { if (G.table) for (const f of G.table.flippers) f.pressed = false; G.plungerHeld = false; }

/* game over & scores */
let pendingScore = null;
function gameOver() {
  G.state = "over"; Snd.play("over");
  $("#overScore").textContent = G.def.name + " · Final score " + G.score.toLocaleString();
  const list = save.scores[G.def.id] || [];
  const qualifies = G.score > 0 && (list.length < 5 || G.score > list[list.length - 1].score);
  pendingScore = qualifies ? G.score : null;
  $("#initialsBox").hidden = !qualifies;
  showScreen("overScreen");
}
function saveScore(initials) {
  const id = G.def.id; const list = save.scores[id] || [];
  list.push({ name: (initials || "AAA").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "AAA", score: pendingScore || G.score, date: new Date().toISOString().slice(0, 10) });
  list.sort((a, b) => b.score - a.score); save.scores[id] = list.slice(0, 5); persist(); pendingScore = null; $("#initialsBox").hidden = true;
}
function showScores(tableId) {
  const tabs = $("#scoreTabs"); tabs.innerHTML = "";
  for (const t of TABLES) { const b = document.createElement("button"); b.type = "button"; b.textContent = t.name; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(t.id === tableId)); b.addEventListener("click", () => showScores(t.id)); tabs.appendChild(b); }
  const body = $("#scoreBody"); const list = save.scores[tableId] || [];
  body.innerHTML = "";
  for (let i = 0; i < 5; i++) { const e = list[i]; const tr = document.createElement("tr"); tr.innerHTML = "<td>" + (i + 1) + "</td><td>" + (e ? e.name : "—") + "</td><td>" + (e ? e.score.toLocaleString() : "—") + "</td>"; body.appendChild(tr); }
  showScreen("scoresScreen");
}

/* ---------------- input ---------------- */
const keys = {};
window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
  Snd.init();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
  if (keys[k]) return; keys[k] = true;
  if (G.state === "menu" && (k === "enter" || k === " ")) { $("#playBtn").click(); return; }
  if (k === "p" || k === "Escape") { if (G.state === "play") pause(); else if (G.state === "paused") resume(); return; }
  if (G.state !== "play" || !G.table) return;
  if (k === "z" || k === "ArrowLeft") { G.table.flippers[0].pressed = true; Snd.play("flip"); }
  if (k === "m" || k === "/" || k === "ArrowRight" || k === "Shift") { if (k !== "Shift") { G.table.flippers[1].pressed = true; Snd.play("flip"); } }
  if (k === "Shift") { /* nudge below */ }
  if (k === " " || k === "ArrowDown") { if (ballInLane()) G.plungerHeld = true; }
  if (k === "ArrowUp") nudgeUp();
  if (k === "x" || k === ".") nudge(-1);
  if (k === "n" || k === ",") nudge(1);
});
window.addEventListener("keyup", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys[k] = false;
  if (!G.table) return;
  if (k === "z" || k === "ArrowLeft") G.table.flippers[0].pressed = false;
  if (k === "m" || k === "/" || k === "ArrowRight") G.table.flippers[1].pressed = false;
  if (k === " " || k === "ArrowDown") { if (G.plungerHeld) { G.plungerHeld = false; launch(); } }
});
function ballInLane() { return G.balls.some((b) => b.inLane && b.x > 352); }

// pointer: left/right halves flippers; plunger lane pull-down
const pointers = new Map();
function canvasPos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
cv.addEventListener("pointerdown", (e) => {
  Snd.init();
  if (e.pointerType === "touch") document.body.classList.add("touch");
  if (G.state !== "play" || !G.table) return;
  cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
  const p = canvasPos(e);
  const wx = (p.x - view.ox) / view.s, wy = (p.y - view.oy) / view.s;
  const inPlungerZone = ballInLane() && ((wx > 340 && wy > H * 0.45) || (p.x > view.w * 0.8 && p.y > view.h * 0.72));
  if (inPlungerZone) { pointers.set(e.pointerId, { type: "plunger", y0: p.y, pull0: G.plungerPull }); G.plungerHeld = true; return; }
  const left = p.x < view.w / 2;
  const f = G.table.flippers[left ? 0 : 1]; f.pressed = true; Snd.play("flip");
  pointers.set(e.pointerId, { type: "flip", f });
});
cv.addEventListener("pointermove", (e) => {
  const pt = pointers.get(e.pointerId); if (!pt || pt.type !== "plunger") return;
  const p = canvasPos(e); const dy = (p.y - pt.y0) / view.s;
  G.plungerPull = clamp(pt.pull0 + dy / 70, 0, 1);
});
function pointerEnd(e) {
  const pt = pointers.get(e.pointerId); if (!pt) return; pointers.delete(e.pointerId);
  if (pt.type === "flip") { // keep pressed if another pointer holds same flipper
    let still = false; pointers.forEach((q) => { if (q.type === "flip" && q.f === pt.f) still = true; });
    if (!still) pt.f.pressed = false;
  } else if (pt.type === "plunger") { G.plungerHeld = false; launch(); }
}
cv.addEventListener("pointerup", pointerEnd);
cv.addEventListener("pointercancel", pointerEnd);
for (const [id, dir] of [["nudgeL", -1], ["nudgeR", 1]]) {
  $("#" + id).addEventListener("pointerdown", (e) => { e.preventDefault(); Snd.init(); document.body.classList.add("touch"); nudge(dir); });
}
window.addEventListener("blur", () => { if (G.state === "play") pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && G.state === "play") pause(); });
window.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------------- buttons ---------------- */
$("#playBtn").addEventListener("click", () => { Snd.init(); if (G.def.pro && !isPro()) { openPaywall(G.def.name + " is part of PinballForge Pro."); return; } G.extraAwarded = false; newGame(G.def); });
$("#pauseBtn").addEventListener("click", pause);
$("#resumeBtn").addEventListener("click", resume);
$("#restartBtn").addEventListener("click", () => { G.extraAwarded = false; newGame(G.def); });
$("#quitBtn").addEventListener("click", quitToMenu);
$("#againBtn").addEventListener("click", () => { if (pendingScore) saveScore($("#initials").value); G.extraAwarded = false; newGame(G.def); });
$("#overMenuBtn").addEventListener("click", () => { if (pendingScore) saveScore($("#initials").value); quitToMenu(); });
$("#saveInitials").addEventListener("click", () => { saveScore($("#initials").value); toast("High score saved"); });
$("#scoresBtn").addEventListener("click", () => { scoreReturn = "menuScreen"; showScores(G.def.id); });
$("#overScoresBtn").addEventListener("click", () => { if (pendingScore) saveScore($("#initials").value); scoreReturn = "overScreen"; showScores(G.def.id); });
$("#scoresBack").addEventListener("click", () => showScreen(scoreReturn));
$("#settingsBtn").addEventListener("click", () => showScreen("settingsScreen"));
$("#settingsBack").addEventListener("click", () => showScreen("menuScreen"));
$("#muteBtn").addEventListener("click", () => { save.sound = !save.sound; persist(); syncSettings(); });
$("#soundToggle").addEventListener("change", (e) => { save.sound = e.target.checked; persist(); syncSettings(); });
$("#ballsSel").addEventListener("change", (e) => { save.balls = Number(e.target.value); persist(); });
function syncSettings() { $("#soundToggle").checked = save.sound; $("#ballsSel").value = String(save.balls); $("#muteBtn").textContent = save.sound ? "🔊" : "🔇"; }

/* ---------------- monetization ---------------- */
function openDialog(d) { if (typeof d.showModal === "function") { if (!d.open) d.showModal(); } else d.setAttribute("open", ""); }
function closeDialog(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); if (G.state === "play") pause(); }
function setProPreview(on) {
  proPreview = !!on; try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
  applyPlan(); buildTableList();
}
function applyPlan() {
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.checked = proPreview);
  const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.style.background = proPreview ? "linear-gradient(135deg,#f6c453,#e0921a)" : ""; st.style.color = proPreview ? "#3a2600" : "";
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview; $("#proBtn").textContent = proPreview ? "✦ Pro active" : "✦ PinballForge Pro";
  resize();
}
let selectedPlan = "yearly";
$("#proBtn").addEventListener("click", () => openPaywall(""));
$("#upgradeBtn").addEventListener("click", () => openPaywall(""));
$("#adUpgrade").addEventListener("click", () => openPaywall("Pro removes the ad banner."));
$("#proClose").addEventListener("click", () => closeDialog($("#proDialog")));
$("#planCards").addEventListener("click", (e) => { const b = e.target.closest(".plan"); if (!b) return; selectedPlan = b.dataset.plan; $$("#planCards .plan").forEach((p) => p.setAttribute("aria-checked", String(p === b))); $("#planCta").textContent = "Continue with " + b.querySelector(".p-name").textContent; });
$("#planCta").addEventListener("click", () => toast("Demo mode: purchases aren't available in the web preview. Use the Pro Preview switch to try Pro."));
function restore() { toast("No previous purchases found in this web demo."); }
$("#restoreBtn").addEventListener("click", restore); $("#restoreBtn2").addEventListener("click", restore);
$$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: every table unlocked" : "Pro Preview off: free tier"); }));
$$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2800); }
window.JonidgeMonetization = {
  app: "pinball-forge", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.PinballForge = { G, TABLES, newGame, launch, nudge, startMultiball, gameOver, buildTable };

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (G.state === "menu" && !menuTable) menuTable = buildTable(G.def); menuTable.drops.forEach((bk) => bk.items.forEach(dropSeg));
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// init
if (save.table) { const t = TABLES.find((q) => q.id === save.table); if (t && (!t.pro || isPro())) G.def = t; }
menuTable = buildTable(G.def); menuTable.drops.forEach((bk) => bk.items.forEach(dropSeg));
syncSettings(); applyPlan(); buildTableList(); showScreen("menuScreen"); resize();
if ("ontouchstart" in window) document.body.classList.add("touch");
requestAnimationFrame(frame);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
})();
