/* OrbitalSlingshot — Jonidge. Self-contained, no dependencies. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* ---------------- storage ---------------- */
const KEY = "jonidge.orbitalslingshot.v1";
const PRO_KEY = "jonidge.orbitalslingshot.proPreview";
const DEFAULTS = () => ({ stars: {}, daily: {}, unlocked: 1, sound: true, pred: true, follow: true, last: 1, howSeen: false });
let save = DEFAULTS();
try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") save = Object.assign(DEFAULTS(), raw); } catch (e) { /* ignore */ }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
const isPro = () => proPreview;

/* ---------------- rng ---------------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ---------------- physics ---------------- */
const PHYS = { G: 42000, SOFT2: 36, BH_SOFT2: 400, PR: 7, MAXV: 430, DT: 1 / 240, MAXT: 45 };

function bodyPos(b, t) {
  if (b.orbit) {
    const c = b.parent ? bodyPos(b.parent, t) : b.orbit.c;
    const a = b.orbit.a0 + b.orbit.w * t;
    b._x = c.x + Math.cos(a) * b.orbit.r; b._y = c.y + Math.sin(a) * b.orbit.r;
  } else if (b.vel) {
    const B = b.bounds, w = B.x1 - B.x0, h = B.y1 - B.y0;
    const wx = (v, lo, len) => { let q = (v - lo) % (2 * len); if (q < 0) q += 2 * len; return lo + (q > len ? 2 * len - q : q); };
    b._x = wx(b.x + b.vel.x * t, B.x0, w); b._y = wx(b.y + b.vel.y * t, B.y0, h);
  } else { b._x = b.x; b._y = b.y; }
  return b;
}

function accel(lv, x, y, t, out) {
  let ax = 0, ay = 0;
  const bodies = lv.bodies;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (!b.mass) continue;
    bodyPos(b, t);
    const dx = b._x - x, dy = b._y - y;
    const soft = b.type === "blackhole" ? PHYS.BH_SOFT2 : PHYS.SOFT2;
    const r2 = dx * dx + dy * dy + soft;
    const inv = PHYS.G * b.mass / (r2 * Math.sqrt(r2));
    ax += dx * inv; ay += dy * inv;
  }
  out.x = ax; out.y = ay;
  return out;
}

const _a1 = { x: 0, y: 0 }, _a2 = { x: 0, y: 0 }, _a3 = { x: 0, y: 0 }, _a4 = { x: 0, y: 0 };
// Classic Runge–Kutta 4th order step for the probe (time-dependent field from moving bodies).
function rk4(lv, s, t, h) {
  const x = s.x, y = s.y, vx = s.vx, vy = s.vy;
  accel(lv, x, y, t, _a1);
  const k1x = vx, k1y = vy, k1vx = _a1.x, k1vy = _a1.y;
  accel(lv, x + k1x * h / 2, y + k1y * h / 2, t + h / 2, _a2);
  const k2x = vx + k1vx * h / 2, k2y = vy + k1vy * h / 2, k2vx = _a2.x, k2vy = _a2.y;
  accel(lv, x + k2x * h / 2, y + k2y * h / 2, t + h / 2, _a3);
  const k3x = vx + k2vx * h / 2, k3y = vy + k2vy * h / 2, k3vx = _a3.x, k3vy = _a3.y;
  accel(lv, x + k3x * h, y + k3y * h, t + h, _a4);
  const k4x = vx + k3vx * h, k4y = vy + k3vy * h, k4vx = _a4.x, k4vy = _a4.y;
  s.x = x + h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x);
  s.y = y + h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y);
  s.vx = vx + h / 6 * (k1vx + 2 * k2vx + 2 * k3vx + k4vx);
  s.vy = vy + h / 6 * (k1vy + 2 * k2vy + 2 * k3vy + k4vy);
}

function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let u = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  u = clamp(u, 0, 1);
  const qx = ax + u * dx - px, qy = ay + u * dy - py;
  return qx * qx + qy * qy;
}

// Advance probe by one physics step; returns event string or null.
function stepProbe(lv, p, h) {
  const ox = p.x, oy = p.y;
  rk4(lv, p, p.t, h);
  p.t += h;
  if (p.cool > 0) p.cool -= h;
  // rings
  for (const r of lv.rings) {
    if (!r.got && segDist2(r.x, r.y, ox, oy, p.x, p.y) < (r.r + PHYS.PR) * (r.r + PHYS.PR) * 0.8) { r.got = true; p.rings++; if (r.boost) { p.vx *= 1.28; p.vy *= 1.28; } p.events.push({ type: "ring", x: r.x, y: r.y }); }
  }
  // wormholes
  if (p.cool <= 0) {
    for (const w of lv.wormholes) {
      if (segDist2(w.x, w.y, ox, oy, p.x, p.y) < w.r * w.r) {
        const o = w.pair;
        const sp = Math.hypot(p.vx, p.vy) || 1;
        p.x = o.x + p.vx / sp * (o.r + PHYS.PR + 4);
        p.y = o.y + p.vy / sp * (o.r + PHYS.PR + 4);
        p.cool = 0.35;
        p.events.push({ type: "warp", x: w.x, y: w.y });
        break;
      }
    }
  }
  // goal
  const g = lv.goal;
  if (segDist2(g.x, g.y, ox, oy, p.x, p.y) < (g.r + PHYS.PR * 0.5) ** 2) return "win";
  // bodies
  for (const b of lv.bodies) {
    if (b.type === "well") continue;
    bodyPos(b, p.t);
    const rr = b.type === "blackhole" ? b.r * 0.8 : b.r + PHYS.PR * 0.6;
    if (segDist2(b._x, b._y, ox, oy, p.x, p.y) < rr * rr) return b.type === "blackhole" ? "hole" : "crash";
  }
  const B = lv.bounds, m = 140;
  if (p.x < B.x0 - m || p.x > B.x1 + m || p.y < B.y0 - m || p.y > B.y1 + m) return "lost";
  if (p.t - p.t0 > PHYS.MAXT) return "lost";
  return null;
}

function predict(lv, x, y, vx, vy, t0, steps, stride) {
  const p = { x, y, vx, vy, t: t0, t0, cool: 0, rings: 0, events: [] };
  const pts = [{ x, y }];
  const ringsState = lv.rings.map(r => r.got);
  let end = null;
  for (let i = 1; i <= steps; i++) {
    const ev = stepProbe(lv, p, PHYS.DT * 2);
    if (i % stride === 0) pts.push({ x: p.x, y: p.y });
    if (ev) { end = ev; pts.push({ x: p.x, y: p.y }); break; }
  }
  lv.rings.forEach((r, i) => { r.got = ringsState[i]; });
  return { pts, end, events: p.events };
}

/* ---------------- level construction ---------------- */
const SECTORS = [
  { name: "Sector I · First Orbits", sub: "Learn the pull of gravity" },
  { name: "Sector II · Twin Worlds", sub: "Thread between planets" },
  { name: "Sector III · Wandering Moons", sub: "Moving bodies and drifting rocks" },
  { name: "Sector IV · Rifts & Horizons", sub: "Wormholes and black holes" },
  { name: "Sector V · Deep Field", sub: "Everything at once" }
];
const FREE_LEVELS = 30;
const PALETTES = [
  ["#7cf0ff", "#2f7bff", "#142a80"], ["#ffb27a", "#e0593a", "#5a1a1a"], ["#c6ff9a", "#3fb56b", "#12401f"],
  ["#e0b3ff", "#8a4fe0", "#2d1460"], ["#ffe29a", "#e0a03a", "#5a3a10"], ["#ff9ad5", "#d03a8a", "#4a1030"]
];

function mkLevel(def) {
  const lv = Object.assign({ bodies: [], rings: [], wormholes: [], fuel: 2, par: 0, bounds: { x0: 0, y0: 0, x1: 1000, y1: 1500 } }, def);
  lv.bounds = { x0: 0, y0: 0, x1: 1000, y1: 1500 };
  for (const b of lv.bodies) { if (b.vel) b.bounds = lv.bounds; if (b.parentIdx != null) b.parent = lv.bodies[b.parentIdx]; }
  for (const w of lv.wormholes) { w.pair = lv.wormholes[w.to]; }
  lv.rings.forEach(r => { r.got = false; });
  return lv;
}

const P = (x, y, r, mass, pal = 0, extra = {}) => Object.assign({ type: "planet", x, y, r, mass, pal }, extra);
const RAW = [
  // Sector I
  { name: "Launch Day", start: { x: 180, y: 1180 }, goal: { x: 800, y: 420, r: 46 }, bodies: [P(520, 800, 70, 26, 0)], rings: [{ x: 440, y: 560, r: 30 }], fuel: 2, par: 0, hint: "Drag from the probe toward the beacon and release." },
  { name: "Curve Ball", start: { x: 160, y: 1300 }, goal: { x: 840, y: 1250, r: 44 }, bodies: [P(500, 900, 90, 60, 1)], rings: [{ x: 500, y: 640, r: 30 }], fuel: 2, par: 0 },
  { name: "Slingshot", start: { x: 150, y: 300 }, goal: { x: 160, y: 1250, r: 44 }, bodies: [P(520, 760, 95, 75, 2)], rings: [{ x: 760, y: 760, r: 30 }], fuel: 2, par: 0, hint: "Aim past the planet and let gravity swing you around." },
  { name: "Ring Road", start: { x: 500, y: 1360 }, goal: { x: 500, y: 160, r: 44 }, bodies: [P(500, 760, 80, 55, 3)], rings: [{ x: 280, y: 760, r: 28 }, { x: 720, y: 760, r: 28 }], fuel: 2, par: 1 },
  { name: "Heavyweight", start: { x: 140, y: 1150 }, goal: { x: 860, y: 330, r: 42 }, bodies: [P(480, 720, 130, 120, 4)], rings: [{ x: 250, y: 520, r: 28 }, { x: 780, y: 860, r: 28 }], fuel: 3, par: 1 },
  { name: "Gravity Well", start: { x: 160, y: 1300 }, goal: { x: 840, y: 260, r: 42 }, bodies: [P(300, 700, 60, 30, 0), { type: "well", x: 700, y: 900, r: 70, mass: 45 }], rings: [{ x: 500, y: 1000, r: 28 }], fuel: 2, par: 0, hint: "Gravity wells pull but you can fly straight through them." },
  // Sector II
  { name: "Twin Worlds", start: { x: 120, y: 750 }, goal: { x: 880, y: 750, r: 42 }, bodies: [P(500, 470, 80, 60, 1), P(500, 1030, 80, 60, 2)], rings: [{ x: 500, y: 750, r: 28 }], fuel: 2, par: 1, hint: "Fly between the twins, or loop around the outside for the ring." },
  { name: "Needle Gap", start: { x: 160, y: 1320 }, goal: { x: 850, y: 200, r: 40 }, bodies: [P(420, 640, 85, 55, 3), P(660, 960, 85, 55, 4)], rings: [{ x: 545, y: 800, r: 26 }], fuel: 3, par: 1 },
  { name: "Figure Eight", start: { x: 500, y: 1380 }, goal: { x: 500, y: 130, r: 40 }, bodies: [P(340, 980, 80, 60, 0), P(660, 520, 80, 60, 1)], rings: [{ x: 180, y: 760, r: 26 }, { x: 820, y: 760, r: 26 }], fuel: 3, par: 1 },
  { name: "The Gauntlet", start: { x: 120, y: 200 }, goal: { x: 880, y: 1300, r: 40 }, bodies: [P(350, 500, 60, 35, 2), P(650, 800, 60, 35, 3), P(350, 1100, 60, 35, 4)], rings: [{ x: 620, y: 420, r: 26 }, { x: 380, y: 850, r: 26 }], fuel: 3, par: 1 },
  { name: "Triple Pull", start: { x: 500, y: 1400 }, goal: { x: 140, y: 200, r: 40 }, bodies: [P(500, 750, 90, 70, 5), P(220, 900, 55, 30, 0), P(780, 560, 55, 30, 1)], rings: [{ x: 760, y: 1000, r: 26 }, { x: 300, y: 480, r: 26 }], fuel: 3, par: 1 },
  { name: "Hidden Beacon", start: { x: 140, y: 760 }, goal: { x: 760, y: 760, r: 38 }, bodies: [P(500, 760, 120, 95, 2), P(500, 300, 50, 25, 3)], rings: [{ x: 500, y: 480, r: 26 }, { x: 500, y: 1040, r: 26 }], fuel: 3, par: 1, hint: "The beacon hides behind the giant. Curve around it." },
  // Sector III
  { name: "Moonrise", start: { x: 150, y: 1250 }, goal: { x: 850, y: 300, r: 40 }, bodies: [P(500, 760, 90, 70, 0), P(500, 760, 26, 10, 4, { type: "moon", parentIdx: 0, orbit: { r: 190, w: 0.7, a0: 0 } })], rings: [{ x: 500, y: 420, r: 26 }], fuel: 3, par: 1, hint: "Moons move. Time your launch or use the thruster." },
  { name: "Clockwork", start: { x: 120, y: 750 }, goal: { x: 880, y: 750, r: 40 }, bodies: [P(500, 750, 80, 55, 1), P(500, 750, 24, 9, 2, { type: "moon", parentIdx: 0, orbit: { r: 180, w: -0.9, a0: 1 } }), P(500, 750, 22, 8, 3, { type: "moon", parentIdx: 0, orbit: { r: 270, w: 0.6, a0: 3 } })], rings: [{ x: 500, y: 330, r: 26 }, { x: 500, y: 1170, r: 26 }], fuel: 3, par: 1 },
  { name: "Drifters", start: { x: 160, y: 1350 }, goal: { x: 840, y: 180, r: 40 }, bodies: [P(500, 760, 75, 50, 4), P(300, 500, 30, 0, 0, { type: "asteroid", vel: { x: 60, y: 30 } }), P(700, 1000, 34, 0, 0, { type: "asteroid", vel: { x: -50, y: 40 } }), P(520, 1150, 28, 0, 0, { type: "asteroid", vel: { x: 45, y: -35 } })], rings: [{ x: 260, y: 900, r: 26 }], fuel: 3, par: 1, hint: "Asteroids drift and bounce around the system." },
  { name: "Wandering Giant", start: { x: 150, y: 1300 }, goal: { x: 850, y: 1300, r: 40 }, bodies: [P(500, 700, 100, 80, 5, { orbit: { c: { x: 500, y: 700 }, r: 150, w: 0.45, a0: 0 } })], rings: [{ x: 500, y: 250, r: 26 }, { x: 500, y: 1100, r: 26 }], fuel: 3, par: 1 },
  { name: "Belt Runner", start: { x: 500, y: 1400 }, goal: { x: 500, y: 120, r: 38 }, bodies: [P(300, 760, 70, 45, 0), P(720, 760, 70, 45, 1), P(500, 500, 26, 0, 0, { type: "asteroid", vel: { x: 70, y: 0 } }), P(500, 1000, 26, 0, 0, { type: "asteroid", vel: { x: -70, y: 0 } }), P(200, 300, 24, 0, 0, { type: "asteroid", vel: { x: 0, y: 55 } })], rings: [{ x: 500, y: 760, r: 26 }, { x: 120, y: 760, r: 26 }], fuel: 3, par: 1 },
  { name: "Lunar Dance", start: { x: 130, y: 250 }, goal: { x: 870, y: 1250, r: 38 }, bodies: [P(380, 600, 75, 50, 2), P(380, 600, 22, 8, 3, { type: "moon", parentIdx: 0, orbit: { r: 160, w: 0.8, a0: 2 } }), P(660, 1000, 75, 50, 4), P(660, 1000, 22, 8, 5, { type: "moon", parentIdx: 2, orbit: { r: 160, w: -0.8, a0: 0 } })], rings: [{ x: 700, y: 500, r: 26 }, { x: 300, y: 1050, r: 26 }], fuel: 3, par: 2 },
  // Sector IV
  { name: "First Rift", start: { x: 150, y: 1300 }, goal: { x: 850, y: 250, r: 40 }, bodies: [P(500, 760, 150, 90, 0)], wormholes: [{ x: 220, y: 400, r: 34, to: 1 }, { x: 800, y: 1100, r: 34, to: 0 }], rings: [{ x: 800, y: 850, r: 26 }], fuel: 3, par: 1, hint: "Fly into a wormhole to pop out of its twin." },
  { name: "Horizon", start: { x: 150, y: 1250 }, goal: { x: 850, y: 300, r: 40 }, bodies: [{ type: "blackhole", x: 500, y: 760, r: 46, mass: 150 }], rings: [{ x: 500, y: 450, r: 26 }, { x: 500, y: 1070, r: 26 }], fuel: 3, par: 1, hint: "Black holes pull hard. Stay outside the glowing horizon." },
  { name: "Eventide", start: { x: 120, y: 750 }, goal: { x: 880, y: 750, r: 38 }, bodies: [{ type: "blackhole", x: 500, y: 520, r: 40, mass: 120 }, P(500, 1050, 70, 45, 1)], rings: [{ x: 500, y: 780, r: 24 }], fuel: 3, par: 2 },
  { name: "Twin Rifts", start: { x: 500, y: 1400 }, goal: { x: 500, y: 120, r: 38 }, bodies: [P(300, 500, 70, 45, 2), P(700, 1000, 70, 45, 3)], wormholes: [{ x: 820, y: 1350, r: 32, to: 1 }, { x: 180, y: 180, r: 32, to: 0 }, { x: 180, y: 1350, r: 32, to: 3 }, { x: 820, y: 180, r: 32, to: 2 }], rings: [{ x: 500, y: 760, r: 26 }], fuel: 3, par: 1 },
  { name: "Singularity Gate", start: { x: 150, y: 1350 }, goal: { x: 150, y: 180, r: 38 }, bodies: [{ type: "blackhole", x: 520, y: 760, r: 44, mass: 140 }, P(800, 400, 60, 35, 4)], wormholes: [{ x: 860, y: 1300, r: 32, to: 1 }, { x: 520, y: 250, r: 32, to: 0 }], rings: [{ x: 850, y: 760, r: 26 }, { x: 300, y: 760, r: 26 }], fuel: 3, par: 2 },
  { name: "Accretion", start: { x: 120, y: 300 }, goal: { x: 880, y: 300, r: 38 }, bodies: [{ type: "blackhole", x: 500, y: 800, r: 48, mass: 160 }, P(500, 800, 22, 7, 5, { type: "moon", parentIdx: 0, orbit: { r: 230, w: 0.9, a0: 0 } }), P(220, 1100, 26, 0, 0, { type: "asteroid", vel: { x: 50, y: -30 } })], rings: [{ x: 500, y: 1250, r: 26 }, { x: 500, y: 420, r: 26 }], fuel: 3, par: 2 },
  // Sector V
  { name: "Deep Field", start: { x: 140, y: 1350 }, goal: { x: 860, y: 150, r: 36 }, bodies: [P(400, 900, 80, 55, 0), P(680, 520, 70, 45, 1), { type: "well", x: 250, y: 500, r: 60, mass: 40 }, P(600, 1150, 26, 0, 0, { type: "asteroid", vel: { x: -40, y: -50 } })], rings: [{ x: 820, y: 850, r: 24 }, { x: 250, y: 1000, r: 24 }], fuel: 3, par: 2 },
  { name: "Rift Horizon", start: { x: 500, y: 1400 }, goal: { x: 500, y: 120, r: 36 }, bodies: [{ type: "blackhole", x: 500, y: 760, r: 46, mass: 150 }, P(200, 760, 55, 30, 2), P(800, 760, 55, 30, 3)], wormholes: [{ x: 150, y: 250, r: 32, to: 1 }, { x: 850, y: 1250, r: 32, to: 0 }], rings: [{ x: 500, y: 520, r: 24 }, { x: 500, y: 1000, r: 24 }], fuel: 3, par: 2 },
  { name: "Clockwork Rift", start: { x: 130, y: 200 }, goal: { x: 870, y: 1300, r: 36 }, bodies: [P(500, 760, 85, 60, 4), P(500, 760, 22, 8, 5, { type: "moon", parentIdx: 0, orbit: { r: 190, w: 0.75, a0: 1 } }), P(500, 760, 20, 7, 1, { type: "moon", parentIdx: 0, orbit: { r: 290, w: -0.5, a0: 4 } })], wormholes: [{ x: 160, y: 1300, r: 32, to: 1 }, { x: 840, y: 220, r: 32, to: 0 }], rings: [{ x: 500, y: 300, r: 24 }, { x: 500, y: 1220, r: 24 }], fuel: 3, par: 2 },
  { name: "Maelstrom", start: { x: 120, y: 760 }, goal: { x: 880, y: 760, r: 36 }, bodies: [{ type: "blackhole", x: 500, y: 760, r: 44, mass: 140 }, P(500, 760, 22, 8, 0, { type: "moon", parentIdx: 0, orbit: { r: 210, w: 1.0, a0: 0 } }), P(300, 300, 26, 0, 0, { type: "asteroid", vel: { x: 60, y: 45 } }), P(700, 1200, 26, 0, 0, { type: "asteroid", vel: { x: -60, y: -45 } })], rings: [{ x: 500, y: 330, r: 24 }, { x: 500, y: 1190, r: 24 }], fuel: 4, par: 2 },
  { name: "Last Light", start: { x: 150, y: 1380 }, goal: { x: 850, y: 1380, r: 36 }, bodies: [P(500, 900, 90, 65, 5, { orbit: { c: { x: 500, y: 900 }, r: 120, w: 0.4, a0: 2 } }), { type: "blackhole", x: 500, y: 350, r: 42, mass: 120 }, { type: "well", x: 180, y: 700, r: 60, mass: 35 }], wormholes: [{ x: 860, y: 250, r: 32, to: 1 }, { x: 140, y: 250, r: 32, to: 0 }], rings: [{ x: 500, y: 1280, r: 24 }, { x: 500, y: 620, r: 24 }], fuel: 4, par: 2 },
  { name: "Grand Tour", start: { x: 500, y: 1420 }, goal: { x: 500, y: 100, r: 36 }, bodies: [P(280, 1000, 65, 40, 0), P(720, 1000, 65, 40, 1), P(500, 600, 70, 50, 2), P(500, 600, 20, 7, 3, { type: "moon", parentIdx: 2, orbit: { r: 150, w: 0.9, a0: 0 } }), { type: "blackhole", x: 150, y: 400, r: 38, mass: 90 }, P(800, 350, 26, 0, 0, { type: "asteroid", vel: { x: -50, y: 30 } })], rings: [{ x: 500, y: 1050, r: 24 }, { x: 500, y: 350, r: 24 }, { x: 860, y: 700, r: 24 }], fuel: 4, par: 2 }
];
const LEVELS = RAW.map(mkLevel);

/* Daily seeded star system */
function dailyKey(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function makeDaily(key) {
  const rnd = mulberry32(hashStr("orbital-" + key));
  const R = (a, b) => a + rnd() * (b - a);
  for (let attempt = 0; attempt < 30; attempt++) {
    const bodies = [];
    const start = { x: R(120, 220), y: R(1250, 1380) };
    const goal = { x: R(760, 880), y: R(140, 300), r: 40 };
    const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const r = R(55, 95);
      bodies.push(P(R(300, 720), 450 + i * (600 / n) + R(-60, 60), r, R(35, 80), Math.floor(rnd() * 6)));
    }
    if (rnd() < 0.6) { const pi = Math.floor(rnd() * bodies.length); bodies.push(P(0, 0, 22, 8, 4, { type: "moon", parentIdx: pi, orbit: { r: bodies[pi].r + R(70, 120), w: R(0.5, 1) * (rnd() < .5 ? -1 : 1), a0: R(0, TAU) } })); }
    if (rnd() < 0.5) bodies.push({ type: "blackhole", x: R(350, 650), y: R(250, 420), r: 38, mass: R(90, 130) });
    if (rnd() < 0.5) bodies.push(P(R(200, 800), R(900, 1200), 26, 0, 0, { type: "asteroid", vel: { x: R(-60, 60), y: R(-50, 50) } }));
    const wormholes = rnd() < 0.4 ? [{ x: R(780, 900), y: R(900, 1200), r: 32, to: 1 }, { x: R(100, 240), y: R(300, 520), r: 32, to: 0 }] : [];
    const rings = [{ x: R(300, 700), y: R(650, 900), r: 26 }, { x: R(200, 800), y: R(350, 560), r: 26 }];
    // keep rings and goal clear of bodies
    const clear = (o, pad) => bodies.every(b => b.orbit || b.parentIdx != null || Math.hypot(b.x - o.x, b.y - o.y) > b.r + pad) && Math.hypot(start.x - o.x, start.y - o.y) > 120;
    if (!clear(goal, 80) || !rings.every(r => clear(r, 50))) continue;
    if (bodies.some(b => b.parentIdx == null && !b.orbit && Math.hypot(b.x - start.x, b.y - start.y) < b.r + 120)) continue;
    const lv = mkLevel({ name: "Daily · " + key, start, goal, bodies, rings, wormholes, fuel: 3, par: 1, daily: key });
    if (solveExists(lv)) return lv;
  }
  const base = mkLevel(Object.assign({}, RAW[6], { name: "Daily · " + key, daily: key }));
  return base;
}
function solveExists(lv) {
  for (let a = -170; a <= 10; a += 4) {
    for (let sp = 120; sp <= PHYS.MAXV; sp += 25) {
      const rad = a * Math.PI / 180;
      const r = predict(lv, lv.start.x, lv.start.y, Math.cos(rad) * sp, Math.sin(rad) * sp, 0, 240 * 14, 8);
      if (r.end === "win") return true;
    }
  }
  return false;
}

/* ---------------- audio ---------------- */
const AudioFX = (() => {
  let ctx = null;
  function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } } if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  function tone(freq, dur, type = "sine", vol = 0.18, slide = 0, delay = 0) {
    if (!save.sound) return; const c = ac(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.25, freq = 800) {
    if (!save.sound) return; const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination); src.start();
  }
  return {
    unlock: ac,
    launch() { tone(180, 0.5, "sawtooth", 0.12, 520); noise(0.35, 0.12, 1400); },
    ring() { tone(1320, 0.18, "sine", 0.16); tone(1980, 0.25, "sine", 0.1, 0, 0.06); },
    burn() { noise(0.22, 0.2, 2200); tone(320, 0.18, "square", 0.05, -160); },
    crash() { noise(0.6, 0.35, 500); tone(120, 0.5, "sawtooth", 0.12, -80); },
    hole() { tone(400, 1.0, "sine", 0.18, -370); },
    warp() { tone(300, 0.4, "triangle", 0.16, 1200); tone(900, 0.3, "sine", 0.1, -600, 0.1); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.16, 0, i * 0.11)); },
    click() { tone(700, 0.06, "square", 0.05); },
    star(i) { tone(660 + i * 220, 0.3, "sine", 0.16); }
  };
})();

/* ---------------- game state ---------------- */
const cv = $("#cv"), cx = cv.getContext("2d");
const stage = $("#stage");
let W = 390, H = 700, DPR = 1;
const cam = { x: 500, y: 750, z: 0.5, user: false };
let lv = null, levelIdx = 0, isDaily = false;
let mode = "menu"; // menu | aim | fly | over
let probe = null;
let aim = null; // {vx, vy}
let trail = [];
let particles = [];
let slow = false;
let burnsUsed = 0;
let simTime = 0;
let flightClock = 0;
let starsBg = [];
let resultInfo = null;

function resize() {
  const r = stage.getBoundingClientRect();
  W = Math.max(200, r.width); H = Math.max(200, r.height);
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (!cam.user) fitCamera();
}
function fitCamera() {
  if (!lv) { cam.x = 500; cam.y = 750; cam.z = Math.min(W / 1000, H / 1500); return; }
  cam.x = 500; cam.y = 750;
  cam.z = Math.min(W / 1080, H / 1580);
  cam.user = false;
}
const sx = (x) => (x - cam.x) * cam.z + W / 2;
const sy = (y) => (y - cam.y) * cam.z + H / 2;
const wx = (x) => (x - W / 2) / cam.z + cam.x;
const wy = (y) => (y - H / 2) / cam.z + cam.y;

function makeStars() {
  const rnd = mulberry32(12345);
  starsBg = [];
  for (let i = 0; i < 220; i++) starsBg.push({ x: rnd() * 1000, y: rnd() * 1500, s: rnd() * 1.8 + 0.4, a: rnd() * 0.6 + 0.25, p: rnd() * TAU, d: 0.3 + rnd() * 0.7 });
}

/* ---------------- level flow ---------------- */
function isLocked(i) { return i >= FREE_LEVELS && !isPro() ? true : i + 1 > save.unlocked && i !== 0; }
function loadLevel(i, daily = null) {
  isDaily = !!daily;
  if (daily) { lv = makeDaily(daily); levelIdx = -1; }
  else { levelIdx = clamp(i, 0, LEVELS.length - 1); lv = mkLevel(JSON.parse(JSON.stringify(serializeLevel(LEVELS[levelIdx])))); lv.name = LEVELS[levelIdx].name; lv.hint = LEVELS[levelIdx].hint; }
  resetFlight();
  fitCamera();
  mode = "aim";
  hideScreens();
  if (!daily) { save.last = levelIdx + 1; persist(); }
  updateHud();
  const hb = $("#hintBar");
  hb.textContent = lv.hint || (isDaily ? "Daily star system: one layout for everyone today." : "Drag from the probe to aim. Release to launch.");
  hb.classList.remove("fade");
  clearTimeout(loadLevel.t); loadLevel.t = setTimeout(() => hb.classList.add("fade"), 4200);
}
function serializeLevel(L) {
  return { name: L.name, start: L.start, goal: L.goal, fuel: L.fuel, par: L.par, hint: L.hint,
    rings: L.rings.map(r => ({ x: r.x, y: r.y, r: r.r, boost: !!r.boost })),
    wormholes: L.wormholes.map(w => ({ x: w.x, y: w.y, r: w.r, to: w.to })),
    bodies: L.bodies.map(b => { const o = { type: b.type, x: b.x, y: b.y, r: b.r, mass: b.mass, pal: b.pal }; if (b.binary) o.binary = true; if (b.orbit) o.orbit = b.orbit; if (b.vel) o.vel = b.vel; if (b.parentIdx != null) o.parentIdx = b.parentIdx; return o; }) };
}
function resetFlight() {
  probe = { x: lv.start.x, y: lv.start.y, vx: 0, vy: 0, t: 0, t0: 0, cool: 0, rings: 0, events: [] };
  lv.rings.forEach(r => { r.got = false; });
  trail = []; particles = []; aim = null; burnsUsed = 0; simTime = 0; flightClock = 0; resultInfo = null;
  mode = "aim";
  $("#resultScreen").hidden = true;
  $("#burnPad").hidden = true;
  updateHud();
}
function updateHud() {
  if (!lv) return;
  $("#lvlName").textContent = isDaily ? lv.name : (levelIdx + 1) + ". " + lv.name;
  const best = isDaily ? (save.daily[lv.daily] || 0) : (save.stars[levelIdx] || 0);
  $("#lvlSub").textContent = (isDaily ? "Daily System" : SECTORS[Math.min(SECTORS.length - 1, Math.floor(levelIdx / 10))].name.split(" · ")[0]) + " · Par fuel " + lv.par + (best ? " · Best " + "★".repeat(best) : "");
  $("#fuelVal").textContent = Math.max(0, lv.fuel - burnsUsed);
  $("#ringVal").textContent = probe.rings + "/" + lv.rings.length;
  $("#burnLeft").textContent = Math.max(0, lv.fuel - burnsUsed);
  $$(".burn").forEach(b => { b.disabled = burnsUsed >= lv.fuel; });
}
function hideScreens() { $("#menuScreen").hidden = true; $("#levelsScreen").hidden = true; $("#resultScreen").hidden = true; }

function launch() {
  if (!aim) return;
  const sp = Math.hypot(aim.vx, aim.vy);
  if (sp < 40) { aim = null; return; }
  probe.vx = aim.vx; probe.vy = aim.vy; probe.t0 = 0; probe.t = 0;
  aim = null; mode = "fly"; trail = [{ x: probe.x, y: probe.y }];
  AudioFX.launch();
  $("#burnPad").hidden = false;
  $("#hintBar").classList.add("fade");
  updateHud();
}

function burn(dir) {
  if (mode !== "fly" || burnsUsed >= lv.fuel) return;
  const imp = 95;
  let dx = 0, dy = 0;
  if (dir === "up") dy = -1; else if (dir === "down") dy = 1; else if (dir === "left") dx = -1; else if (dir === "right") dx = 1;
  else { const sp = Math.hypot(probe.vx, probe.vy) || 1; dx = probe.vx / sp; dy = probe.vy / sp; }
  probe.vx += dx * imp; probe.vy += dy * imp;
  burnsUsed++;
  AudioFX.burn();
  for (let i = 0; i < 14; i++) particles.push({ x: probe.x, y: probe.y, vx: -dx * 120 + (Math.random() - .5) * 80, vy: -dy * 120 + (Math.random() - .5) * 80, life: 0.5, max: 0.5, c: "#ffb347", s: 3 });
  updateHud();
}

function endFlight(ev) {
  mode = "over";
  $("#burnPad").hidden = true;
  if (ev === "win") {
    const allRings = probe.rings >= lv.rings.length;
    let stars = 1 + (allRings ? 1 : 0) + (burnsUsed <= lv.par ? 1 : 0);
    stars = Math.min(3, stars);
    AudioFX.win();
    if (isDaily) { save.daily[lv.daily] = Math.max(save.daily[lv.daily] || 0, stars); }
    else {
      save.stars[levelIdx] = Math.max(save.stars[levelIdx] || 0, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, levelIdx + 2));
    }
    persist();
    resultInfo = { win: true, stars, text: (allRings ? "All star rings collected. " : (lv.rings.length ? "Star rings: " + probe.rings + "/" + lv.rings.length + ". " : "")) + "Fuel used: " + burnsUsed + " (par " + lv.par + ")." };
    burst(probe.x, probe.y, "#ffe38a", 40);
  } else {
    const msg = { crash: "Your probe crashed into a world.", hole: "Your probe crossed the event horizon.", lost: "Your probe drifted out of the system." }[ev] || "Flight over.";
    if (ev === "hole") AudioFX.hole(); else AudioFX.crash();
    burst(probe.x, probe.y, ev === "hole" ? "#b48cff" : "#ff8a5d", 36);
    resultInfo = { win: false, stars: 0, text: msg + " Try a different angle, or use thruster burns mid-flight." };
  }
  setTimeout(showResult, ev === "win" ? 700 : 1000);
}
function showResult() {
  if (!resultInfo || mode !== "over") return;
  $("#resultTitle").textContent = resultInfo.win ? "Beacon reached!" : "Flight lost";
  $("#resultStars").innerHTML = [0, 1, 2].map(i => '<span class="' + (i < resultInfo.stars ? "on" : "off") + '">★</span>').join("");
  $("#resultText").textContent = resultInfo.text;
  const next = $("#resNext");
  if (isDaily) { next.textContent = "Menu"; }
  else if (levelIdx >= LEVELS.length - 1) next.textContent = "Menu";
  else next.textContent = "Next ▶";
  next.hidden = !resultInfo.win;
  $("#resultScreen").hidden = false;
  if (resultInfo.win) [0, 1, 2].slice(0, resultInfo.stars).forEach((v, i) => setTimeout(() => AudioFX.star(i), 200 + i * 180));
}
function burst(x, y, c, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 40 + Math.random() * 220; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.9, max: 0.9, c, s: 2 + Math.random() * 3 }); }
}

/* ---------------- update ---------------- */
let lastT = performance.now();
function frame(now) {
  const dtReal = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (mode === "fly") {
    flightClock += dtReal;
    const scale = slow ? 0.3 : 1;
    let acc = dtReal * scale;
    const h = PHYS.DT;
    let guard = 0;
    while (acc >= h && mode === "fly" && guard++ < 40) {
      const ev = stepProbe(lv, probe, h);
      acc -= h;
      for (const e of probe.events) {
        if (e.type === "ring") { AudioFX.ring(); burst(e.x, e.y, "#ffe38a", 18); }
        if (e.type === "warp") { AudioFX.warp(); burst(e.x, e.y, "#b48cff", 18); trail.push(null); }
      }
      probe.events.length = 0;
      trail.push({ x: probe.x, y: probe.y });
      if (trail.length > 1400) trail.shift();
      if (ev) { endFlight(ev); break; }
    }
    if (Math.random() < 0.6) particles.push({ x: probe.x, y: probe.y, vx: -probe.vx * 0.1 + (Math.random() - .5) * 20, vy: -probe.vy * 0.1 + (Math.random() - .5) * 20, life: 0.45, max: 0.45, c: "#8fd8ff", s: 2.5 });
    if (save.follow && !cam.user && mode === "fly") {
      cam.x += (probe.x - cam.x) * Math.min(1, dtReal * 2.5);
      cam.y += (probe.y - cam.y) * Math.min(1, dtReal * 2.5);
    }
    updateHud();
  } else if (lv) {
    // bodies keep moving while aiming so timing matters
    simTime += dtReal;
  }
  const tNow = mode === "fly" || mode === "over" ? probe.t : simTime;
  for (const p of particles) { p.life -= dtReal; p.x += p.vx * dtReal; p.y += p.vy * dtReal; }
  particles = particles.filter(p => p.life > 0);
  draw(tNow, now / 1000);
  requestAnimationFrame(frame);
}

/* ---------------- drawing ---------------- */
function draw(t, real) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = cx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#070a22"); g.addColorStop(1, "#0c0a2a");
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // stars parallax
  for (const s of starsBg) {
    const x = ((sx(s.x * 1.0) % W) + W) % W, y = ((sy(s.y) % H) + H) % H;
    cx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(real * 1.5 + s.p));
    cx.fillStyle = "#dfe6ff";
    cx.beginPath(); cx.arc(x, y, s.s, 0, TAU); cx.fill();
  }
  cx.globalAlpha = 1;
  if (!lv) return;
  // bounds frame
  cx.strokeStyle = "#3a469055"; cx.lineWidth = 2; cx.setLineDash([8, 10]);
  cx.strokeRect(sx(lv.bounds.x0 - 60), sy(lv.bounds.y0 - 60), (lv.bounds.x1 - lv.bounds.x0 + 120) * cam.z, (lv.bounds.y1 - lv.bounds.y0 + 120) * cam.z);
  cx.setLineDash([]);

  // orbit guides
  for (const b of lv.bodies) {
    if (b.orbit) {
      const c = b.parent ? bodyPos(b.parent, t) : b.orbit.c;
      cx.strokeStyle = "#ffffff1c"; cx.lineWidth = 1;
      cx.beginPath(); cx.arc(sx(b.parent ? c._x : c.x), sy(b.parent ? c._y : c.y), b.orbit.r * cam.z, 0, TAU); cx.stroke();
    }
  }
  // wormholes
  for (let i = 0; i < lv.wormholes.length; i++) {
    const w = lv.wormholes[i];
    const hue = (i >> 1) % 2 ? "#5dffd2" : "#b48cff";
    cx.save(); cx.translate(sx(w.x), sy(w.y));
    for (let k = 0; k < 3; k++) {
      cx.rotate(real * (k % 2 ? -1.2 : 0.9) + k);
      cx.strokeStyle = hue; cx.globalAlpha = 0.8 - k * 0.2; cx.lineWidth = Math.max(1.5, 3 * cam.z * 2);
      cx.beginPath(); cx.ellipse(0, 0, (w.r + k * 6) * cam.z, (w.r * 0.55 + k * 4) * cam.z, 0, 0, TAU); cx.stroke();
    }
    cx.globalAlpha = 1;
    const rg = cx.createRadialGradient(0, 0, 1, 0, 0, w.r * cam.z);
    rg.addColorStop(0, "#000"); rg.addColorStop(1, hue + "55");
    cx.fillStyle = rg; cx.beginPath(); cx.arc(0, 0, w.r * cam.z * 0.8, 0, TAU); cx.fill();
    cx.restore();
  }
  // rings
  for (const r of lv.rings) {
    cx.save(); cx.translate(sx(r.x), sy(r.y));
    if (r.got) { cx.globalAlpha = 0.18; }
    cx.strokeStyle = "#ffe38a"; cx.lineWidth = Math.max(2, 5 * cam.z);
    cx.shadowColor = "#ffc857"; cx.shadowBlur = r.got ? 0 : 14;
    cx.beginPath(); cx.ellipse(0, 0, r.r * cam.z, r.r * cam.z * (0.55 + 0.35 * Math.abs(Math.sin(real * 1.3 + r.x))), real * 0.4, 0, TAU); cx.stroke();
    cx.shadowBlur = 0;
    cx.fillStyle = "#fff6cf"; cx.font = Math.max(10, 22 * cam.z) + "px system-ui"; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.fillText(r.boost ? "»" : "✦", 0, 0);
    if (r.boost) { cx.strokeStyle = "#7dffc4"; cx.lineWidth = Math.max(1.5, 3 * cam.z); cx.beginPath(); cx.arc(0, 0, r.r * cam.z * 1.25, 0, TAU); cx.stroke(); }
    cx.restore();
  }
  cx.globalAlpha = 1;
  // bodies
  for (const b of lv.bodies) {
    bodyPos(b, t);
    const x = sx(b._x), y = sy(b._y), r = b.r * cam.z;
    if (b.type === "blackhole") {
      const dg = cx.createRadialGradient(x, y, r * 0.6, x, y, r * 4);
      dg.addColorStop(0, "#c9a4ffaa"); dg.addColorStop(0.3, "#7a4fd055"); dg.addColorStop(1, "#0000");
      cx.fillStyle = dg; cx.beginPath(); cx.arc(x, y, r * 4, 0, TAU); cx.fill();
      cx.save(); cx.translate(x, y); cx.rotate(real * 0.8);
      cx.strokeStyle = "#e0c8ff"; cx.lineWidth = Math.max(2, r * 0.18);
      cx.beginPath(); cx.ellipse(0, 0, r * 2.1, r * 0.7, 0, 0, TAU); cx.stroke(); cx.restore();
      cx.fillStyle = "#000"; cx.beginPath(); cx.arc(x, y, r * 0.8, 0, TAU); cx.fill();
      cx.strokeStyle = "#f2e6ff"; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, r * 0.8, 0, TAU); cx.stroke();
    }
    if (b.binary && b.type !== "well") { cx.save(); cx.strokeStyle = "#ffd86b"; cx.globalAlpha = 0.85; cx.lineWidth = Math.max(1.5, 2.2 * cam.z); cx.beginPath(); cx.arc(x + r * 1.15, y - r * 0.85, Math.max(3, r * 0.38), 0, TAU); cx.stroke(); cx.restore(); }
    if (b.type === "well") {
      cx.save(); cx.translate(x, y);
      for (let k = 0; k < 3; k++) {
        cx.strokeStyle = "#6fd3ff"; cx.globalAlpha = 0.35 - k * 0.08; cx.lineWidth = 2;
        cx.setLineDash([6, 8]);
        cx.beginPath(); cx.arc(0, 0, r * (0.6 + k * 0.45) * (1 + 0.04 * Math.sin(real * 2 + k)), 0, TAU); cx.stroke();
      }
      cx.setLineDash([]); cx.globalAlpha = 0.5; cx.rotate(-real);
      cx.strokeStyle = "#9fe3ff"; cx.beginPath();
      for (let a = 0; a < TAU * 2.2; a += 0.2) { const rr = r * 0.9 * a / (TAU * 2.2); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (a === 0) cx.moveTo(px, py); else cx.lineTo(px, py); }
      cx.stroke(); cx.restore(); cx.globalAlpha = 1;
    } else if (b.type === "asteroid") {
      cx.save(); cx.translate(x, y); cx.rotate(real * 0.5 + b.x);
      cx.fillStyle = "#7d756c"; cx.strokeStyle = "#a79e93"; cx.lineWidth = 1.5;
      cx.beginPath();
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = r * (0.82 + 0.18 * Math.sin(k * 2.7 + b.y)); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (k === 0) cx.moveTo(px, py); else cx.lineTo(px, py); }
      cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = "#5d564f"; cx.beginPath(); cx.arc(-r * 0.25, -r * 0.1, r * 0.22, 0, TAU); cx.fill();
      cx.restore();
    } else {
      const pal = PALETTES[(b.pal || 0) % PALETTES.length];
      const ag = cx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5);
      ag.addColorStop(0, pal[1] + "55"); ag.addColorStop(1, pal[1] + "00");
      cx.fillStyle = ag; cx.beginPath(); cx.arc(x, y, r * 1.5, 0, TAU); cx.fill();
      const pg = cx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      pg.addColorStop(0, pal[0]); pg.addColorStop(0.6, pal[1]); pg.addColorStop(1, pal[2]);
      cx.fillStyle = pg; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill();
      cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.clip();
      cx.globalAlpha = 0.18; cx.fillStyle = "#fff";
      for (let k = 0; k < 3; k++) { cx.beginPath(); cx.ellipse(x, y - r * 0.5 + k * r * 0.5, r * 1.1, r * 0.09, 0.1, 0, TAU); cx.fill(); }
      cx.restore(); cx.globalAlpha = 1;
    }
  }
  // goal beacon
  {
    const gx = sx(lv.goal.x), gy = sy(lv.goal.y), gr = lv.goal.r * cam.z;
    const pulse = 1 + 0.08 * Math.sin(real * 3);
    const gg = cx.createRadialGradient(gx, gy, gr * 0.2, gx, gy, gr * 2.2);
    gg.addColorStop(0, "#7dffb866"); gg.addColorStop(1, "#7dffb800");
    cx.fillStyle = gg; cx.beginPath(); cx.arc(gx, gy, gr * 2.2, 0, TAU); cx.fill();
    cx.strokeStyle = "#7dffb8"; cx.lineWidth = Math.max(2, 4 * cam.z);
    cx.setLineDash([10, 7]); cx.lineDashOffset = -real * 20;
    cx.beginPath(); cx.arc(gx, gy, gr * pulse, 0, TAU); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = "#d8ffe9"; cx.beginPath(); cx.arc(gx, gy, gr * 0.28, 0, TAU); cx.fill();
    cx.strokeStyle = "#7dffb888"; cx.beginPath(); cx.moveTo(gx, gy - gr * 1.6); cx.lineTo(gx, gy - gr * 1.05); cx.stroke();
  }
  // trail
  if (trail.length > 1) {
    cx.lineWidth = Math.max(1.5, 3 * cam.z); cx.strokeStyle = "#9fe3ffaa";
    cx.beginPath(); let pen = false;
    for (const p of trail) { if (!p) { pen = false; continue; } const x = sx(p.x), y = sy(p.y); if (!pen) { cx.moveTo(x, y); pen = true; } else cx.lineTo(x, y); }
    cx.stroke();
  }
  // start pad
  if (mode === "aim") {
    cx.strokeStyle = "#ffffff55"; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(sx(lv.start.x), sy(lv.start.y), 22 * Math.max(cam.z, 0.4), 0, TAU); cx.stroke();
  }
  // prediction
  if (mode === "aim" && aim && save.pred) {
    const pr = predict(lv, lv.start.x, lv.start.y, aim.vx, aim.vy, simTime, 240 * 7, 7);
    cx.fillStyle = proPreview ? "#ffd86b" : "#ffffff";
    pr.pts.forEach((p, i) => {
      cx.globalAlpha = clamp(1 - i / pr.pts.length, 0.2, 0.95);
      cx.beginPath(); cx.arc(sx(p.x), sy(p.y), Math.max(1.6, 3.2 * cam.z), 0, TAU); cx.fill();
    });
    cx.globalAlpha = 1;
    for (const e of pr.events) if (e.type === "warp") { cx.strokeStyle = "#b48cff"; cx.lineWidth = 2; cx.beginPath(); cx.arc(sx(e.x), sy(e.y), 14, 0, TAU); cx.stroke(); }
    if (pr.end === "win") { cx.strokeStyle = "#7dffb8"; cx.lineWidth = 3; cx.beginPath(); cx.arc(sx(lv.goal.x), sy(lv.goal.y), lv.goal.r * cam.z * 1.3, 0, TAU); cx.stroke(); }
    // power meter near probe
    const sp = Math.hypot(aim.vx, aim.vy);
    cx.fillStyle = "#ffffffcc"; cx.font = "12px system-ui"; cx.textAlign = "center";
    cx.fillText(Math.round(sp / PHYS.MAXV * 100) + "%", sx(lv.start.x), sy(lv.start.y) + 40);
  }
  // particles
  for (const p of particles) { cx.globalAlpha = clamp(p.life / p.max, 0, 1); cx.fillStyle = p.c; cx.beginPath(); cx.arc(sx(p.x), sy(p.y), p.s * Math.max(0.6, cam.z * 1.4), 0, TAU); cx.fill(); }
  cx.globalAlpha = 1;
  // probe
  if (!(mode === "over" && resultInfo && !resultInfo.win)) {
    const x = sx(probe.x), y = sy(probe.y);
    let ang = -Math.PI / 2;
    if (mode === "fly" || mode === "over") ang = Math.atan2(probe.vy, probe.vx);
    else if (aim) ang = Math.atan2(aim.vy, aim.vx);
    const s = Math.max(0.75, cam.z * 1.6);
    cx.save(); cx.translate(x, y); cx.rotate(ang); cx.scale(s, s);
    cx.shadowColor = "#8fd8ff"; cx.shadowBlur = 12;
    cx.fillStyle = (window.__osSkin && window.__osSkin.body) || "#f4f8ff"; cx.beginPath(); cx.moveTo(13, 0); cx.lineTo(-8, 8); cx.lineTo(-4, 0); cx.lineTo(-8, -8); cx.closePath(); cx.fill();
    cx.shadowBlur = 0;
    cx.fillStyle = (window.__osSkin && window.__osSkin.flame) || "#ff9f43"; cx.beginPath(); cx.moveTo(-5, 4); cx.lineTo(-5, -4); cx.lineTo(-11, 0); cx.closePath(); cx.fill();
    cx.fillStyle = (window.__osSkin && window.__osSkin.eye) || "#2f7bff"; cx.beginPath(); cx.arc(2, 0, 2.6, 0, TAU); cx.fill();
    cx.restore();
  }
  if (slow && mode === "fly") { cx.fillStyle = "#6fd3ff"; cx.font = "bold 13px system-ui"; cx.textAlign = "right"; cx.fillText("SLOW-MO", W - 12, 24); }
}

/* ---------------- input ---------------- */
const pointers = new Map();
let drag = null; // {kind:'aim'|'pan'|'pinch', ...}
let pinchStart = null;

function canvasPos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

cv.addEventListener("pointerdown", (e) => {
  if (mode === "menu" || !$("#menuScreen").hidden || !$("#levelsScreen").hidden) return;
  AudioFX.unlock();
  cv.setPointerCapture(e.pointerId);
  const p = canvasPos(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 2) {
    const [a, b] = Array.from(pointers.values());
    pinchStart = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y };
    drag = { kind: "pinch" };
    if (aim) aim = null;
    return;
  }
  const px = sx(probe.x), py = sy(probe.y);
  if (mode === "aim" && Math.hypot(p.x - px, p.y - py) < Math.max(60, 50 * cam.z * 2)) {
    drag = { kind: "aim" };
    updateAim(p);
  } else {
    drag = { kind: "pan", x: p.x, y: p.y, cx: cam.x, cy: cam.y, moved: false };
  }
});
function updateAim(p) {
  // Drag direction = launch direction; distance sets speed.
  const dx = p.x - sx(lv.start.x), dy = p.y - sy(lv.start.y);
  const d = Math.hypot(dx, dy);
  if (d < 8) { aim = null; return; }
  const maxD = Math.min(W, H) * 0.42;
  const power = clamp(d / maxD, 0.12, 1);
  const sp = 60 + power * (PHYS.MAXV - 60);
  aim = { vx: dx / d * sp, vy: dy / d * sp };
}
cv.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  const p = canvasPos(e);
  pointers.set(e.pointerId, p);
  if (drag && drag.kind === "pinch" && pointers.size >= 2 && pinchStart) {
    const [a, b] = Array.from(pointers.values());
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    cam.z = clamp(pinchStart.z * d / (pinchStart.d || 1), minZoom(), minZoom() * 4);
    cam.user = true;
    return;
  }
  if (!drag) return;
  if (drag.kind === "aim" && mode === "aim") updateAim(p);
  else if (drag.kind === "pan") {
    const dx = p.x - drag.x, dy = p.y - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; cam.user = true; }
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (drag && drag.kind === "aim" && mode === "aim") launch();
  if (pointers.size === 0) { drag = null; pinchStart = null; }
  else if (drag && drag.kind === "pinch") { const [a] = Array.from(pointers.values()); drag = { kind: "pan", x: a.x, y: a.y, cx: cam.x, cy: cam.y, moved: true }; }
}
cv.addEventListener("pointerup", endPointer);
cv.addEventListener("pointercancel", (e) => { pointers.delete(e.pointerId); if (drag && drag.kind === "aim") aim = null; drag = null; });
function minZoom() { return Math.min(W / 1080, H / 1580) * 0.8; }
cv.addEventListener("wheel", (e) => {
  e.preventDefault();
  const p = canvasPos(e);
  const before = { x: wx(p.x), y: wy(p.y) };
  cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.1 : 0.9), minZoom(), minZoom() * 4);
  cam.x += before.x - wx(p.x); cam.y += before.y - wy(p.y);
  cam.user = true;
}, { passive: false });

/* ---------------- screens & menus ---------------- */
function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }
function showMenu() {
  mode = "menu";
  $("#menuScreen").hidden = false; $("#levelsScreen").hidden = true; $("#resultScreen").hidden = true;
  $("#burnPad").hidden = true;
  const dk = dailyKey();
  const ds = save.daily[dk] || 0;
  $("#menuProgress").textContent = "★ " + totalStars() + " / " + LEVELS.length * 3 + " · Systems cleared " + Object.keys(save.stars).length + "/" + LEVELS.length + (ds ? " · Daily ★" + ds : "");
  $("#playBtn").textContent = save.unlocked > 1 || Object.keys(save.stars).length ? "▶ Continue · System " + Math.min(save.last, save.unlocked) : "▶ Play";
}
function renderLevels() {
  const list = $("#sectorList");
  list.innerHTML = "";
  SECTORS.forEach((s, si) => {
    const sec = document.createElement("div"); sec.className = "sector";
    const ids = Array.from({ length: 10 }, (_, k) => si * 10 + k).filter(i => i < LEVELS.length);
    const st = ids.reduce((a, i) => a + (save.stars[i] || 0), 0);
    sec.innerHTML = "<h3><span>" + s.name + "</span><span>★ " + st + "/" + (ids.length * 3) + "</span></h3>";
    const grid = document.createElement("div"); grid.className = "lvl-grid";
    ids.forEach(i => {
      const L = LEVELS[i];
      const locked = isLocked(i);
      const proLock = i >= FREE_LEVELS && !isPro();
      const b = document.createElement("button");
      b.type = "button"; b.className = "lvl-tile" + (locked ? " locked" : "") + (i === levelIdx ? " current" : "");
      const stars = save.stars[i] || 0;
      b.innerHTML = '<div class="n">' + (locked ? (proLock && i + 1 <= save.unlocked ? "✦" : "🔒") : i + 1) + '</div><div class="nm">' + L.name + '</div><div class="st">' + (locked ? "" : "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars)) + "</div>";
      b.addEventListener("click", () => {
        AudioFX.click();
        if (proLock) { openPaywall("Sector " + (si + 1) + " is part of OrbitalSlingshot Pro."); return; }
        if (locked) { toast("Clear the previous system to unlock this one."); return; }
        loadLevel(i);
      });
      grid.appendChild(b);
    });
    sec.appendChild(grid); list.appendChild(sec);
  });
  const daily = document.createElement("div"); daily.className = "sector";
  const dk = dailyKey();
  daily.innerHTML = '<h3><span>Daily Seeded Star System</span><span>' + (save.daily[dk] ? "★".repeat(save.daily[dk]) : "") + '</span></h3>';
  const db = document.createElement("button"); db.type = "button"; db.className = "btn primary"; db.textContent = "📅 Play today's system (" + dk + ")";
  db.addEventListener("click", () => loadLevel(0, dk));
  daily.appendChild(db); list.appendChild(daily);
  $("#totalStars").textContent = "★ " + totalStars() + "/" + LEVELS.length * 3;
}
function openLevels() { renderLevels(); $("#menuScreen").hidden = true; $("#levelsScreen").hidden = false; $("#resultScreen").hidden = true; mode = "menu"; }

/* ---------------- toast, dialogs ---------------- */
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800); }
$$("[data-close-dialog]").forEach(b => b.addEventListener("click", () => $("#" + b.dataset.closeDialog).close()));
$$("dialog.modal").forEach(d => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
function confirmBox(text, onYes) {
  $("#confirmText").textContent = text;
  const dlg = $("#confirmDialog"); dlg.showModal();
  $("#confirmYes").onclick = () => { dlg.close(); onYes(); };
  $("#confirmNo").onclick = () => dlg.close();
}

/* ---------------- monetization ---------------- */
function setProPreview(on) {
  proPreview = !!on;
  try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  $("#adSlot").hidden = proPreview;
  document.body.classList.toggle("has-ad", !proPreview);
  $("#proBtn").textContent = proPreview ? "★" : "✦";
  requestAnimationFrame(resize);
  if (!$("#levelsScreen").hidden) renderLevels();
}
let selectedPlan = "yearly";
function openPaywall(reason) {
  const r = $("#proReason");
  if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true;
  $("#proPreviewToggle2").checked = proPreview;
  $("#proDialog").showModal();
}
function restore() { toast("No previous purchases found in this web demo."); }
$$("#planCards .plan").forEach(p => p.addEventListener("click", () => {
  selectedPlan = p.dataset.plan;
  $$("#planCards .plan").forEach(q => q.setAttribute("aria-checked", String(q === p)));
  $("#planCta").textContent = "Continue with " + p.querySelector(".p-name").textContent;
}));
$("#planCta").addEventListener("click", () => {
  if (typeof window.JonidgeMonetization.onPurchase === "function") { window.JonidgeMonetization.onPurchase(selectedPlan); return; }
  toast("Purchases open in the store version. Use the Pro Preview switch to try Pro now.");
});
$("#proClose").addEventListener("click", () => $("#proDialog").close());
$("#proBtn").addEventListener("click", () => openPaywall());
$("#adUpgrade").addEventListener("click", () => openPaywall());
$("#restoreBtn").addEventListener("click", restore);
$("#restoreBtn2").addEventListener("click", restore);
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => {
  setProPreview(c.checked);
  toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier");
}));

/* ---------------- buttons ---------------- */
$("#menuBtn").addEventListener("click", () => { AudioFX.click(); if (!$("#levelsScreen").hidden) { if (lv && mode !== "menu") { hideScreens(); mode = probe && trail.length ? mode : "aim"; } else showMenu(); } else if ($("#menuScreen").hidden) showMenu(); else openLevels(); });
$("#playBtn").addEventListener("click", () => { AudioFX.unlock(); AudioFX.click(); const i = Math.min(save.last, save.unlocked) - 1; if (isLocked(i)) { openLevels(); return; } loadLevel(i); });
$("#levelsBtn").addEventListener("click", () => { AudioFX.click(); openLevels(); });
$("#dailyBtn").addEventListener("click", () => { AudioFX.unlock(); loadLevel(0, dailyKey()); });
$("#howBtn").addEventListener("click", () => $("#howDialog").showModal());
$("#settingsBtn").addEventListener("click", () => openSettings());
$("[data-close='levelsScreen']").addEventListener("click", () => showMenu());
function openSettings() {
  $("#soundToggle").checked = save.sound; $("#predToggle").checked = save.pred; $("#followToggle").checked = save.follow; $("#proPreviewToggle").checked = proPreview;
  $("#settingsDialog").showModal();
}
$("#soundToggle").addEventListener("change", (e) => { save.sound = e.target.checked; persist(); });
$("#predToggle").addEventListener("change", (e) => { save.pred = e.target.checked; persist(); });
$("#followToggle").addEventListener("change", (e) => { save.follow = e.target.checked; persist(); });
$("#resetProgressBtn").addEventListener("click", () => confirmBox("Reset all stars and unlocked systems?", () => { const s = { sound: save.sound, pred: save.pred, follow: save.follow }; save = Object.assign(DEFAULTS(), s); persist(); toast("Progress reset."); showMenu(); }));
$("#slowBtn").addEventListener("click", () => { slow = !slow; $("#slowBtn").setAttribute("aria-pressed", String(slow)); });
$("#zoomInBtn").addEventListener("click", () => { cam.z = clamp(cam.z * 1.25, minZoom(), minZoom() * 4); cam.user = true; });
$("#zoomOutBtn").addEventListener("click", () => { cam.z = clamp(cam.z * 0.8, minZoom(), minZoom() * 4); cam.user = true; });
$("#camBtn").addEventListener("click", () => fitCamera());
$("#retryBtn").addEventListener("click", () => { if (lv) { resetFlight(); fitCamera(); } });
$$(".burn").forEach(b => b.addEventListener("click", () => burn(b.dataset.dir)));
$("#resRetry").addEventListener("click", () => { resetFlight(); fitCamera(); });
$("#resLevels").addEventListener("click", () => openLevels());
$("#resNext").addEventListener("click", () => {
  if (isDaily || levelIdx >= LEVELS.length - 1) { showMenu(); return; }
  const n = levelIdx + 1;
  if (n >= FREE_LEVELS && !isPro()) { openLevels(); openPaywall("You've cleared the free sectors! Unlock the rest with Pro."); return; }
  loadLevel(n);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "r" && lv && mode !== "menu") { resetFlight(); }
  if (e.key === " ") { e.preventDefault(); slow = !slow; $("#slowBtn").setAttribute("aria-pressed", String(slow)); }
  if (mode === "fly") { const m = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (m) { e.preventDefault(); burn(m); } }
});
window.addEventListener("resize", resize);

window.JonidgeMonetization = {
  app: "orbitalslingshot",
  isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [
    { id: "monthly", price: "$2.99", period: "month" },
    { id: "yearly", price: "$14.99", period: "year", bestValue: true },
    { id: "lifetime", price: "$29.99", period: "once" }
  ],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.OrbitalSlingshot = {
  loadLevel: (i) => loadLevel(i),
  loadDaily: (k) => loadLevel(0, k || dailyKey()),
  state: () => ({ mode, levelIdx, isDaily, burnsUsed, rings: probe ? probe.rings : 0, probe: probe ? { x: probe.x, y: probe.y, vx: probe.vx, vy: probe.vy, t: probe.t } : null, result: resultInfo }),
  level: () => lv,
  // test helper: launch with a velocity in world units
  launchWith: (vx, vy) => { if (mode !== "aim") resetFlight(); aim = { vx, vy }; launch(); },
  findSolution: (i) => {
    const L = i == null ? lv : LEVELS[i];
    const sols = [];
    for (let a = 0; a < 360; a += 3) for (let sp = 80; sp <= PHYS.MAXV; sp += 15) {
      const rad = a * Math.PI / 180;
      const LC = mkLevel(serializeLevel(L));
      const r = predict(LC, L.start.x, L.start.y, Math.cos(rad) * sp, Math.sin(rad) * sp, 0, 240 * 20, 20);
      if (r.end === "win") sols.push({ a, sp, vx: Math.cos(rad) * sp, vy: Math.sin(rad) * sp });
    }
    return sols;
  },
  levels: LEVELS.length
};

window.__osPlayDef = function (def) {
  isDaily = false; levelIdx = -1;
  lv = mkLevel(JSON.parse(JSON.stringify(def)));
  lv.name = def.name || "Custom System"; lv.hint = def.hint;
  resetFlight(); fitCamera(); mode = "aim"; hideScreens(); updateHud();
};
window.__OSX = {
  LEVELS, SECTORS, mkLevel, serializeLevel, loadLevel, isPro, openPaywall, toast, $, $$, save: () => save, persist,
  findSolution: (i) => window.OrbitalSlingshot.findSolution(i)
};

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

/* ---------------- boot ---------------- */
makeStars();
setProPreview(proPreview);
resize();
showMenu();
requestAnimationFrame(frame);
})();
