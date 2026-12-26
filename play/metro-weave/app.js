/* MetroWeave — real-time transit network strategy. Self-contained. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;
const MW = 1000, MH = 700;

const KEY = "metroweave.v1", RUN_KEY = "metroweave.run", PRO_KEY = "metroweave.proPreview";
let save = { sound: true, showPax: true, records: {}, map: "alpine" };
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) {}
let proPreview = false; try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = Math.random;

/* ---------------- audio ---------------- */
const Snd = { ctx: null, master: null,
  init() { if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.4; this.master.connect(this.ctx.destination); },
  tone(f, d, type = "sine", v = 0.2, slide = 0, delay = 0) { if (!save.sound || !this.ctx) return; const t = this.ctx.currentTime + delay; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.03); },
  play(n) { if (!this.ctx) return; switch (n) {
    case "lay": this.tone(520, 0.08, "triangle", 0.2); this.tone(780, 0.1, "triangle", 0.18, 0, 0.06); break;
    case "bad": this.tone(180, 0.15, "square", 0.12, -40); break;
    case "deliver": this.tone(1200, 0.06, "sine", 0.08, 300); break;
    case "arrive": this.tone(660, 0.12, "sine", 0.06, -200); break;
    case "spawn": this.tone(440, 0.2, "triangle", 0.15, 220); this.tone(660, 0.25, "triangle", 0.12, 220, 0.12); break;
    case "week": [523, 659, 784].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.18, 0, i * 0.1)); break;
    case "warn": this.tone(880, 0.12, "square", 0.1); this.tone(880, 0.12, "square", 0.1, 0, 0.18); break;
    case "remove": this.tone(400, 0.12, "sawtooth", 0.12, -200); break;
    case "over": [392, 349, 330, 262].forEach((f, i) => this.tone(f, 0.35, "triangle", 0.2, 0, i * 0.25)); break;
  } }
};

/* ---------------- maps ---------------- */
// rivers: polylines in map coords, width; lakes: circles; islands: land circles (for island chain water is everywhere else)
const MAPS = [
  { id: "alpine", name: "Alpine Lake", pro: false, desc: "A calm lake in the middle of the valley.", bg: "#eef0dc", water: "#8fc6e0",
    lakes: [{ x: 520, y: 360, r: 120 }], rivers: [{ pts: [[520, 470], [560, 560], [520, 700]], w: 46 }, { pts: [[470, 250], [420, 140], [450, 0]], w: 40 }], bridges: 3, resName: "Bridges" },
  { id: "harbor", name: "Harbor Bay", pro: false, desc: "A wide bay splits the city north and south.", bg: "#efe9dc", water: "#79b8d8",
    rivers: [{ pts: [[0, 420], [220, 380], [420, 440], [640, 380], [1000, 430]], w: 120 }], lakes: [], bridges: 3, resName: "Bridges" },
  { id: "twin", name: "Twin Rivers", pro: true, desc: "Two rivers cross the city.", bg: "#eceadb", water: "#86c1dc",
    rivers: [{ pts: [[300, 0], [340, 200], [280, 420], [340, 700]], w: 60 }, { pts: [[700, 0], [660, 260], [740, 480], [690, 700]], w: 60 }], lakes: [], bridges: 4, resName: "Bridges" },
  { id: "mega", name: "Mega Grid", pro: true, desc: "A dense metropolis cut by a diagonal river.", bg: "#e8e6e0", water: "#7fb4d0",
    rivers: [{ pts: [[0, 120], [300, 300], [560, 380], [760, 560], [1000, 640]], w: 70 }], lakes: [{ x: 820, y: 140, r: 70 }], bridges: 4, resName: "Tunnels" },
  { id: "islands", name: "Island Chain", pro: true, desc: "Stations sit on islands across open water.", bg: "#8fc0da", water: "#8fc0da", islands: true,
    rivers: [], lakes: [], bridges: 6, resName: "Bridges" },
  { id: "delta", name: "River Delta", pro: false, desc: "A river forks into two branches near the coast.", bg: "#edf0dc", water: "#84bdd8",
    rivers: [{ pts: [[500, 0], [500, 260], [300, 460], [220, 700]], w: 56 }, { pts: [[500, 260], [720, 460], [800, 700]], w: 56 }], lakes: [], bridges: 4, resName: "Bridges" },
  { id: "crescent", name: "Crescent Bay", pro: true, desc: "A curved bay cuts into the eastern shore.", bg: "#f0eadc", water: "#78b4d4",
    rivers: [{ pts: [[1000, 120], [760, 200], [680, 380], [760, 560], [1000, 620]], w: 110 }], lakes: [], bridges: 3, resName: "Bridges" },
  { id: "mirror", name: "Mirror Lakes", pro: true, desc: "Two round lakes sit side by side.", bg: "#ecefdc", water: "#8cc4de",
    lakes: [{ x: 340, y: 340, r: 110 }, { x: 680, y: 360, r: 110 }], rivers: [], bridges: 3, resName: "Bridges" },
  { id: "gorge", name: "Northern Gorge", pro: true, desc: "A narrow gorge runs from north to south.", bg: "#e9e6da", water: "#7fb0cc",
    rivers: [{ pts: [[480, 0], [520, 180], [470, 360], [530, 540], [500, 700]], w: 44 }], lakes: [], bridges: 3, resName: "Bridges" },
  { id: "canal", name: "Old Canal", pro: true, desc: "A straight canal crosses the old town.", bg: "#efe8d8", water: "#80b8d0",
    rivers: [{ pts: [[0, 350], [1000, 350]], w: 50 }], lakes: [], bridges: 4, resName: "Bridges" },
  { id: "marsh", name: "Willow Marsh", pro: true, desc: "Shallow pools dot a green marsh.", bg: "#e4ecd2", water: "#8abfa8",
    lakes: [{ x: 260, y: 220, r: 70 }, { x: 700, y: 200, r: 80 }, { x: 480, y: 500, r: 90 }], rivers: [], bridges: 4, resName: "Bridges" },
  { id: "fjord", name: "Long Fjord", pro: true, desc: "A deep fjord reaches in from the west.", bg: "#e8ece4", water: "#6fa8c8",
    rivers: [{ pts: [[0, 300], [260, 320], [480, 300], [640, 340]], w: 120 }], lakes: [], bridges: 3, resName: "Bridges" },
  { id: "cross", name: "Cross Canal", pro: true, desc: "Two canals cross in the city centre.", bg: "#ece8dc", water: "#82b8d2",
    rivers: [{ pts: [[0, 340], [1000, 360]], w: 46 }, { pts: [[500, 0], [510, 700]], w: 46 }], lakes: [], bridges: 5, resName: "Tunnels" },
  { id: "ring", name: "Ring Lake", pro: true, desc: "A broad lake leaves a ring of land around it.", bg: "#edf0e0", water: "#86c0da",
    lakes: [{ x: 500, y: 350, r: 170 }], rivers: [], bridges: 3, resName: "Bridges" },
  { id: "terrace", name: "Terrace Coast", pro: true, desc: "Stepped coastline with a small inland lake.", bg: "#f0ebdd", water: "#7cb6d2",
    rivers: [{ pts: [[0, 600], [300, 560], [520, 640], [760, 560], [1000, 600]], w: 90 }], lakes: [{ x: 300, y: 180, r: 70 }], bridges: 4, resName: "Bridges" },
  { id: "valley", name: "Split Valley", pro: true, desc: "A river and a lake divide the valley.", bg: "#eaecd8", water: "#88c0d8",
    rivers: [{ pts: [[200, 0], [240, 240], [180, 480], [230, 700]], w: 54 }], lakes: [{ x: 720, y: 380, r: 120 }], bridges: 4, resName: "Bridges" },
  { id: "estuary", name: "Wide Estuary", pro: true, desc: "A wide estuary opens toward the south.", bg: "#eee9db", water: "#76b2d0",
    rivers: [{ pts: [[420, 0], [460, 240], [420, 420], [500, 700]], w: 80 }, { pts: [[420, 420], [200, 700]], w: 70 }], lakes: [], bridges: 4, resName: "Bridges" },
  { id: "ponds", name: "Three Ponds", pro: true, desc: "Three small ponds scattered across the plain.", bg: "#edf1de", water: "#8cc6c0",
    lakes: [{ x: 240, y: 360, r: 60 }, { x: 520, y: 200, r: 60 }, { x: 760, y: 460, r: 70 }], rivers: [], bridges: 3, resName: "Bridges" },
  { id: "ridge", name: "Ridge Reservoir", pro: true, desc: "A reservoir behind the ridge, fed by a stream.", bg: "#e8eadc", water: "#80b6d0",
    lakes: [{ x: 600, y: 260, r: 130 }], rivers: [{ pts: [[600, 380], [640, 540], [600, 700]], w: 36 }], bridges: 3, resName: "Tunnels" },
  { id: "archipelago", name: "Outer Isles", pro: true, desc: "Island stations spread across open water.", bg: "#86b8d4", water: "#86b8d4", islands: true,
    rivers: [], lakes: [], bridges: 7, resName: "Bridges" }
];
const SHAPES = ["circle", "triangle", "square", "star", "diamond"];
const LINE_COLORS = ["#e5484d", "#2f6fed", "#2fa84f", "#f2b01e", "#9b51e0", "#12a4a4", "#f06292"];

// island chain layout
const ISLAND_CENTERS = [[160, 180], [420, 120], [720, 180], [880, 400], [640, 520], [330, 520], [140, 420], [500, 330]];

function inWater(map, x, y) {
  if (map.islands) { return !ISLAND_CENTERS.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 110); }
  for (const l of map.lakes) if (Math.hypot(x - l.x, y - l.y) < l.r) return true;
  for (const r of map.rivers) { for (let i = 0; i < r.pts.length - 1; i++) { if (distSeg(x, y, r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1]) < r.w / 2) return true; } }
  return false;
}
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const L2 = dx * dx + dy * dy || 1; let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = clamp(t, 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function segInt(a, b, c, d) { const s1x = b[0] - a[0], s1y = b[1] - a[1], s2x = d[0] - c[0], s2y = d[1] - c[1]; const den = -s2x * s1y + s1x * s2y; if (Math.abs(den) < 1e-9) return false; const s = (-s1y * (a[0] - c[0]) + s1x * (a[1] - c[1])) / den; const t = (s2x * (a[1] - c[1]) - s2y * (a[0] - c[0])) / den; return s >= 0 && s <= 1 && t >= 0 && t <= 1; }
function crossesWater(map, a, b) {
  if (map.islands) { // sample
    for (let t = 0.05; t < 1; t += 0.05) { const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; if (inWater(map, x, y)) return true; }
    return false;
  }
  for (const l of map.lakes) { // segment-circle
    if (distSeg(l.x, l.y, a.x, a.y, b.x, b.y) < l.r) return true;
  }
  for (const r of map.rivers) for (let i = 0; i < r.pts.length - 1; i++) {
    const p = r.pts[i], q = r.pts[i + 1];
    if (segInt([a.x, a.y], [b.x, b.y], p, q)) return true;
    // thick river: endpoints near
    if (distSeg(a.x, a.y, p[0], p[1], q[0], q[1]) < r.w / 2 || distSeg(b.x, b.y, p[0], p[1], q[0], q[1]) < r.w / 2) return true;
    // parallel overlap inside width
    for (let t = 0.1; t < 1; t += 0.1) { const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; if (distSeg(x, y, p[0], p[1], q[0], q[1]) < r.w / 2) return true; }
  }
  return false;
}

/* ---------------- game ---------------- */
const G = { state: "menu", map: MAPS[0], stations: [], lines: [], week: 1, time: 0, weekTime: 0, delivered: 0, speed: 1, selLine: 0,
  bridges: 3, maxLines: 3, trainsPerLine: 1, capacity: 6, bullet: false, hubBonus: 0, spawnT: 0, stationT: 0, removeMode: false, drag: null,
  nextId: 1, msgT: 0, overStation: null, seed: 1, floats: [], pendingUpgrade: false };
const WEEK_LEN = 32;
const OVER_LIMIT = 40;

function stationCap(s) { return 7 + (s.hub ? 7 : 0) + G.hubBonus; }

function newCity(map) {
  G.map = map; G.seed = window.__mwSeed != null ? (window.__mwSeed >>> 0) : ((Math.random() * 1e9) | 0); window.__mwSeed = null; rng = mulberry32(G.seed);
  G.stations = []; G.lines = []; G.week = 1; G.time = 0; G.weekTime = 0; G.delivered = 0; G.speed = 1; G.selLine = 0; G.removeMode = false;
  G.bridges = map.bridges + (isPro() ? 1 : 0); G.maxLines = 3; G.trainsPerLine = 1; G.capacity = 6; G.bullet = false; G.hubBonus = 0;
  G.spawnT = 0; G.stationT = 8; G.nextId = 1; G.floats = []; G.pendingUpgrade = false; G.drag = null;
  for (let i = 0; i < G.maxLines; i++) G.lines.push(newLine(i));
  // start with 3 stations of different shapes
  const shapes = ["circle", "triangle", "square"];
  for (let i = 0; i < 3; i++) spawnStation(shapes[i]);
  G.state = "play";
  showScreen(null); setSpeed(1); renderLineButtons();
  showMsg(map.name.toUpperCase(), 1.5, "Drag between stations to draw your first line");
}
function newLine(i) { return { id: i, color: LINE_COLORS[i], stations: [], trains: [], unlocked: true }; }

function spawnStation(forceShape) {
  const map = G.map;
  for (let tries = 0; tries < 400; tries++) {
    let x, y;
    if (map.islands) { const c = ISLAND_CENTERS[Math.floor(rng() * ISLAND_CENTERS.length)]; const a = rng() * TAU, r = rng() * 70; x = c[0] + Math.cos(a) * r; y = c[1] + Math.sin(a) * r; }
    else { x = 70 + rng() * (MW - 140); y = 90 + rng() * (MH - 190); }
    if (inWater(map, x, y)) continue;
    if (G.stations.some((s) => Math.hypot(s.x - x, s.y - y) < (map.islands ? 62 : 105))) continue;
    let shape = forceShape;
    if (!shape) {
      const have = new Set(G.stations.map((s) => s.shape));
      const specials = SHAPES.filter((s) => s !== "circle");
      const missing = specials.filter((s) => !have.has(s));
      if (missing.length && G.stations.length >= 3) shape = missing[0];
      else if (rng() < 0.42) shape = "circle";
      else { const avail = specials.filter((s) => G.week >= 2 || s !== "diamond" && s !== "star" || G.stations.length > 6); shape = avail[Math.floor(rng() * avail.length)]; }
    }
    const s = { id: G.nextId++, x, y, shape, pax: [], crowd: 0, hub: false, born: G.time, pop: 0, spawnAcc: rng() * 2 };
    G.stations.push(s); Snd.play("spawn");
    return s;
  }
  return null;
}

/* ---------------- network & routing ---------------- */
function segments() {
  const segs = [];
  G.lines.forEach((ln) => { for (let i = 0; i < ln.stations.length - 1; i++) segs.push({ line: ln.id, a: ln.stations[i], b: ln.stations[i + 1] }); });
  return segs;
}
let routeCache = null;
function invalidateRoutes() { routeCache = null; }
function computeRoutes() {
  // For each shape: Dijkstra over (station, arrival line) with transfer costs. Returns next hop info.
  const N = G.stations.length; const idx = new Map(G.stations.map((s, i) => [s.id, i]));
  const L = G.lines.length;
  // adjacency per station: list of {to, line, cost}
  const adj = G.stations.map(() => []);
  G.lines.forEach((ln) => { for (let i = 0; i < ln.stations.length - 1; i++) { const a = idx.get(ln.stations[i]), b = idx.get(ln.stations[i + 1]); if (a === undefined || b === undefined) continue; const A = G.stations[a], B = G.stations[b]; const c = Math.hypot(A.x - B.x, A.y - B.y) / 100 + 1; adj[a].push({ to: b, line: ln.id, cost: c }); adj[b].push({ to: a, line: ln.id, cost: c }); } });
  const linesAt = G.stations.map(() => new Set());
  G.lines.forEach((ln) => ln.stations.forEach((sid) => { const i = idx.get(sid); if (i !== undefined) linesAt[i].add(ln.id); }));
  const routes = {};
  for (const shape of SHAPES) {
    // reverse Dijkstra: state = station * (L+1) + (line+1)
    const S = N * (L + 1);
    const dist = new Float64Array(S).fill(Infinity); const next = new Array(S).fill(null);
    const pq = [];
    const push = (st, d) => { pq.push([d, st]); let i = pq.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (pq[p][0] <= pq[i][0]) break; [pq[p], pq[i]] = [pq[i], pq[p]]; i = p; } };
    const pop = () => { const top = pq[0], last = pq.pop(); if (pq.length) { pq[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < pq.length && pq[l][0] < pq[m][0]) m = l; if (r < pq.length && pq[r][0] < pq[m][0]) m = r; if (m === i) break; [pq[m], pq[i]] = [pq[i], pq[m]]; i = m; } } return top; };
    // reverse edges: traveling backward. We'll compute from targets outward.
    for (let i = 0; i < N; i++) if (G.stations[i].shape === shape) { for (let l = 0; l <= L; l++) { const st = i * (L + 1) + l; dist[st] = 0; next[st] = "arrive"; push(st, 0); } }
    while (pq.length) {
      const [d, st] = pop(); if (d > dist[st]) continue;
      const i = Math.floor(st / (L + 1)), l = (st % (L + 1)) - 1;
      // predecessors: states that can move to (i, l)
      // 1) a neighbor j connected by line l, with state (j, l) -> rides line l to i
      if (l >= 0) {
        for (const e of adj[i]) if (e.line === l) {
          const pst = e.to * (L + 1) + (l + 1);
          const nd = d + e.cost; if (nd < dist[pst]) { dist[pst] = nd; next[pst] = { to: i, line: l }; push(pst, nd); }
        }
        // 2) boarding at station i: state (i, none) or (i, other line) can board line l with transfer cost
        for (let pl = -1; pl < L; pl++) {
          if (pl === l) continue;
          if (pl >= 0 && !linesAt[i].has(pl)) continue;
          const pst = i * (L + 1) + (pl + 1);
          const tc = pl < 0 ? 0.5 : (G.stations[i].hub ? 0.8 : 1.6);
          const nd = d + tc; if (nd < dist[pst]) { dist[pst] = nd; next[pst] = next[st]; push(pst, nd); }
        }
      }
    }
    routes[shape] = { dist, next, L, idx };
  }
  routeCache = routes;
}
// returns {line, to (station id), arrive:boolean} or null if unreachable
function nextHop(stationId, shape, arrivalLine) {
  if (!routeCache) computeRoutes();
  const R = routeCache[shape]; const i = R.idx.get(stationId); if (i === undefined) return null;
  const st = i * (R.L + 1) + ((arrivalLine === undefined || arrivalLine === null ? -1 : arrivalLine) + 1);
  const n = R.next[st];
  if (!n) { // try with no arrival line (transfer allowed)
    const n2 = R.next[i * (R.L + 1)]; if (!n2) return null; if (n2 === "arrive") return { arrive: true };
    return { line: n2.line, to: G.stations[n2.to].id };
  }
  if (n === "arrive") return { arrive: true };
  return { line: n.line, to: G.stations[n.to].id };
}

/* ---------------- building ---------------- */
const stById = (id) => G.stations.find((s) => s.id === id);
function bridgesUsedBy(line) { let n = 0; for (let i = 0; i < line.stations.length - 1; i++) { const a = stById(line.stations[i]), b = stById(line.stations[i + 1]); if (a && b && crossesWater(G.map, a, b)) n++; } return n; }
function bridgesUsed() { return G.lines.reduce((n, l) => n + bridgesUsedBy(l), 0); }
function bridgesLeft() { return G.bridges - bridgesUsed(); }

function connect(lineIdx, fromId, toId) {
  const ln = G.lines[lineIdx]; if (!ln || fromId === toId) return false;
  const a = stById(fromId), b = stById(toId); if (!a || !b) return false;
  const pos = ln.stations.indexOf(fromId);
  const need = crossesWater(G.map, a, b) ? 1 : 0;
  if (ln.stations.length === 0) {
    if (need > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left — choose one in a weekly upgrade"); Snd.play("bad"); return false; }
    ln.stations = [fromId, toId];
  } else if (pos === ln.stations.length - 1) {
    if (ln.stations.includes(toId) && ln.stations[ln.stations.length - 2] === toId) return false;
    if (need > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left"); Snd.play("bad"); return false; }
    ln.stations.push(toId);
  } else if (pos === 0) {
    if (ln.stations[1] === toId) return false;
    if (need > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left"); Snd.play("bad"); return false; }
    ln.stations.unshift(toId);
  } else if (pos > 0) {
    toast("Extend a line from one of its ends"); Snd.play("bad"); return false;
  } else {
    // fromId not on line: if toId is an end, start from there; else if line empty handled; else if from is end of nothing
    const tp = ln.stations.indexOf(toId);
    if (tp === ln.stations.length - 1) { if (need > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left"); Snd.play("bad"); return false; } ln.stations.push(fromId); }
    else if (tp === 0) { if (need > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left"); Snd.play("bad"); return false; } ln.stations.unshift(fromId); }
    else if (tp > 0) {
      // insert into segment: choose between neighbors
      toast("Drag from the end of the line, or onto a segment"); Snd.play("bad"); return false;
    } else { toast("Start from this line's end station, or pick another line"); Snd.play("bad"); return false; }
  }
  syncTrains(ln); invalidateRoutes(); Snd.play("lay"); renderLineButtons();
  return true;
}
function insertIntoSegment(lineIdx, segIdx, sid) {
  const ln = G.lines[lineIdx];
  if (ln.stations.includes(sid)) return false;
  const a = stById(ln.stations[segIdx]), b = stById(ln.stations[segIdx + 1]), s = stById(sid);
  const before = (crossesWater(G.map, a, b) ? 1 : 0);
  const after = (crossesWater(G.map, a, s) ? 1 : 0) + (crossesWater(G.map, s, b) ? 1 : 0);
  if (after - before > bridgesLeft()) { toast("No " + G.map.resName.toLowerCase() + " left"); Snd.play("bad"); return false; }
  ln.stations.splice(segIdx + 1, 0, sid); syncTrains(ln); invalidateRoutes(); Snd.play("lay"); renderLineButtons(); return true;
}
function removeStationFromLine(lineIdx, sid) {
  const ln = G.lines[lineIdx]; const pos = ln.stations.indexOf(sid); if (pos < 0) return false;
  // remove station and split: keep the longer side, drop the shorter part (simple & predictable)
  if (pos === 0) ln.stations.shift();
  else if (pos === ln.stations.length - 1) ln.stations.pop();
  else { const left = ln.stations.slice(0, pos), right = ln.stations.slice(pos + 1); ln.stations = left.length >= right.length ? left : right; }
  if (ln.stations.length < 2) { // refund passengers on trains
    ln.trains.forEach((t) => t.pax.forEach((p) => { const s = stById(sid) || G.stations[0]; }));
    ln.stations = []; ln.trains = [];
  }
  // drop passengers whose route vanished: recompute on next tick
  ln.trains.forEach((t) => { t.i = clamp(t.i, 0, Math.max(0, ln.stations.length - 2)); });
  syncTrains(ln); invalidateRoutes(); Snd.play("remove"); renderLineButtons(); return true;
}
function syncTrains(ln) {
  if (ln.stations.length < 2) { ln.trains = []; return; }
  while (ln.trains.length < G.trainsPerLine) { const i = Math.floor(rng() * (ln.stations.length - 1)); ln.trains.push({ i, t: rng(), dir: rng() < 0.5 ? 1 : -1, pax: [], dwell: 0, cap: G.capacity }); }
  while (ln.trains.length > G.trainsPerLine) { const t = ln.trains.pop(); const s = stById(ln.stations[t.i]); if (s) s.pax.push(...t.pax); }
  ln.trains.forEach((t) => { t.cap = G.capacity + (t.carriage || 0); });
}

/* ---------------- simulation ---------------- */
function spawnPassengers(dt) {
  const n = G.stations.length;
  for (const s of G.stations) {
    const rate = 0.11 + G.week * 0.018 + n * 0.004;
    s.spawnAcc += dt * rate * (s.shape === "circle" ? 1.25 : 0.9);
    while (s.spawnAcc >= 1) {
      s.spawnAcc -= 1;
      const others = SHAPES.filter((sh) => sh !== s.shape && G.stations.some((q) => q.shape === sh));
      if (!others.length) continue;
      // circle stations are common destinations too
      const dest = rng() < 0.35 && s.shape !== "circle" ? "circle" : others[Math.floor(rng() * others.length)];
      s.pax.push({ dest, born: G.time });
    }
  }
}
function deliver(p, s) { G.delivered++; G.floats.push({ x: s.x, y: s.y - 24, text: "+1", life: 0.9 }); if (G.delivered % 1 === 0 && Math.random() < 0.3) Snd.play("deliver"); }

function updateTrains(dt) {
  const speed = (G.bullet ? 130 : 85) * (G.express ? 1.25 : 1);
  for (const ln of G.lines) {
    if (ln.stations.length < 2) continue;
    for (const t of ln.trains) {
      if (t.dwell > 0) { t.dwell -= dt; continue; }
      const a = stById(ln.stations[t.i]), b = stById(ln.stations[t.i + 1]); if (!a || !b) { t.i = 0; t.t = 0; continue; }
      const len = Math.max(20, Math.hypot(b.x - a.x, b.y - a.y));
      t.t += t.dir * speed * dt / len;
      if (t.t >= 1 || t.t <= 0) {
        // arrive at station
        let atEnd = false; let sid;
        if (t.t >= 1) { t.t = 1; sid = ln.stations[t.i + 1]; if (t.i + 1 === ln.stations.length - 1) atEnd = true; }
        else { t.t = 0; sid = ln.stations[t.i]; if (t.i === 0) atEnd = true; }
        const s = stById(sid);
        if (s) {
          // unload
          const stay = [];
          for (const p of t.pax) {
            if (p.dest === s.shape) { deliver(p, s); continue; }
            const hop = nextHop(s.id, p.dest, ln.id);
            if (hop && !hop.arrive && hop.line === ln.id) {
              // continue if next stop is ahead
              const pos = ln.stations.indexOf(s.id); const np = ln.stations.indexOf(hop.to);
              const dirAfter = atEnd ? -t.dir : t.dir;
              if (np >= 0 && Math.sign(np - pos) === dirAfter) { stay.push(p); continue; }
            }
            s.pax.push(p); // transfer / wait
          }
          t.pax = stay;
          // board
          const dirAfter = atEnd ? -t.dir : t.dir;
          const pos = ln.stations.indexOf(s.id);
          const waiting = [];
          for (const p of s.pax) {
            if (t.pax.length >= t.cap) { waiting.push(p); continue; }
            const hop = nextHop(s.id, p.dest, null);
            if (hop && !hop.arrive && hop.line === ln.id) {
              const np = ln.stations.indexOf(hop.to);
              if (np >= 0 && Math.sign(np - pos) === dirAfter) { p.line = ln.id; t.pax.push(p); continue; }
              // maybe line loops back: if the hop station is on this line but behind, board anyway if going that way after reversal at end
            }
            waiting.push(p);
          }
          s.pax = waiting;
        }
        t.dwell = 0.7;
        if (atEnd) t.dir = -t.dir;
        if (t.t >= 1 && !atEnd) { t.i++; t.t = 0; }
        if (t.t <= 0 && t.dir === -1 && !atEnd) { t.i--; t.t = 1; }
        if (atEnd && t.dir === 1 && t.t <= 0) { /* moving forward after reversing at start */ }
      }
    }
  }
}
function updateCrowds(dt) {
  for (const s of G.stations) {
    const cap = stationCap(s);
    if (s.pax.length > cap) { s.crowd += dt * (1 + (s.pax.length - cap) * 0.08); if (s.crowd > OVER_LIMIT) { gameOver(s); return; } }
    else s.crowd = Math.max(0, s.crowd - dt * 1.5);
    // passengers already at destination (e.g. after route changes) leave on foot
    for (let i = s.pax.length - 1; i >= 0; i--) if (s.pax[i].dest === s.shape) { s.pax.splice(i, 1); }
  }
}
function update(dt) {
  if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) $("#msg").classList.remove("show"); }
  for (let i = G.floats.length - 1; i >= 0; i--) { const f = G.floats[i]; f.life -= dt; f.y -= 24 * dt; if (f.life <= 0) G.floats.splice(i, 1); }
  for (const s of G.stations) s.pop = Math.min(1, s.pop + dt * 3);
  if (G.state !== "play") return;
  const sdt = dt * G.speed;
  if (sdt <= 0) return;
  G.time += sdt; G.weekTime += sdt;
  spawnPassengers(sdt);
  G.stationT -= sdt;
  if (G.stationT <= 0 && G.stations.length < (G.map.islands ? 18 : 22)) { spawnStation(); G.stationT = Math.max(9, 20 - G.week * 0.8); }
  updateTrains(sdt);
  updateCrowds(sdt);
  if (G.state !== "play") return;
  if (G.weekTime >= WEEK_LEN) { G.weekTime -= WEEK_LEN; G.week++; weeklyUpgrade(); }
  updateHud();
}

/* ---------------- upgrades ---------------- */
const UPGRADES = [
  { id: "line", ic: "🌈", name: "Extra Line", desc: "Unlock a new line colour.", can: () => G.maxLines < LINE_COLORS.length, apply: () => { G.lines.push(newLine(G.maxLines)); G.maxLines++; G.selLine = G.maxLines - 1; } },
  { id: "bullet", ic: "🚄", name: "Bullet Train", desc: "All trains run 50% faster.", can: () => !G.bullet, apply: () => { G.bullet = true; } },
  { id: "carriage", ic: "🚃", name: "Extra Carriage", desc: "+3 passenger capacity on every train.", can: () => true, apply: () => { G.capacity += 3; G.lines.forEach(syncTrains); } },
  { id: "hub", ic: "🔄", name: "Interchange Hub", desc: "Every station holds 3 more commuters; transfers get quicker.", can: () => true, apply: () => { G.hubBonus += 3; invalidateRoutes(); } },
  { id: "train", ic: "🚆", name: "Extra Train", desc: "One more train on every line.", can: () => G.trainsPerLine < 4, apply: () => { G.trainsPerLine++; G.lines.forEach(syncTrains); } },
  { id: "bridge", ic: "🌉", name: "Bridge Kit", desc: "Build one more crossing over water.", can: () => true, apply: () => { G.bridges++; } },
  { id: "tunnel", ic: "🚇", name: "Tunnel Crew", desc: "Two more crossings under water.", can: () => true, apply: () => { G.bridges += 2; } },
  { id: "express", ic: "⏩", name: "Express Service", desc: "All trains run 25% faster.", can: () => !G.express, apply: () => { G.express = true; } },
  { id: "platform", ic: "🏟", name: "Longer Platforms", desc: "Every station holds 2 more commuters.", can: () => true, apply: () => { G.hubBonus += 2; } },
  { id: "depot", ic: "🏠", name: "Train Depot", desc: "One more train on every line.", can: () => G.trainsPerLine < 5, apply: () => { G.trainsPerLine++; G.lines.forEach(syncTrains); } },
  { id: "double", ic: "🚋", name: "Double Carriage", desc: "+2 passenger capacity on every train.", can: () => true, apply: () => { G.capacity += 2; G.lines.forEach(syncTrains); } },
  { id: "ferry", ic: "⛴", name: "Ferry Link", desc: "One more crossing over water.", can: () => true, apply: () => { G.bridges++; } },
  { id: "signal", ic: "🚦", name: "Signal Upgrade", desc: "Every station holds 1 more commuter and trains gain +1 capacity.", can: () => true, apply: () => { G.hubBonus += 1; G.capacity += 1; G.lines.forEach(syncTrains); } },
  { id: "grand", ic: "🏛", name: "Grand Station", desc: "Every station holds 4 more commuters.", can: () => true, apply: () => { G.hubBonus += 4; } }
];
function weeklyUpgrade() {
  const pool = UPGRADES.filter((u) => u.can());
  const opts = [];
  while (opts.length < 3 && pool.length) { const i = Math.floor(Math.random() * pool.length); opts.push(pool.splice(i, 1)[0]); }
  G.state = "upgrade"; Snd.play("week");
  $("#upgradeTitle").textContent = "Week " + G.week + " — choose an upgrade";
  const box = $("#upgradeList"); box.innerHTML = "";
  for (const u of opts) {
    const b = document.createElement("button"); b.type = "button";
    const nm = u.id === "bridge" || u.id === "tunnel" ? u.name : u.name;
    b.innerHTML = '<span class="ic">' + u.ic + '</span><span><strong>' + nm + '</strong><small>' + u.desc + '</small></span>';
    b.addEventListener("click", () => { u.apply(); G.state = "play"; showScreen(null); renderLineButtons(); updateHud(); saveRun(); });
    box.appendChild(b);
  }
  showScreen("upgradeScreen");
}

function gameOver(s) {
  G.state = "over"; G.overStation = s; Snd.play("over");
  $("#overText").textContent = G.map.name + " · " + G.delivered + " commuters delivered · survived " + G.week + " week" + (G.week > 1 ? "s" : "");
  const rec = save.records[G.map.id] || { delivered: 0, weeks: 0 };
  if (G.delivered > rec.delivered || G.week > rec.weeks) { save.records[G.map.id] = { delivered: Math.max(rec.delivered, G.delivered), weeks: Math.max(rec.weeks, G.week) }; persist(); }
  clearRun(); showScreen("overScreen");
}

/* ---------------- rendering ---------------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let view = { w: 1, h: 1, s: 1, ox: 0, oy: 0, dpr: 1 };
function resize() {
  const st = $("#stage"); const w = st.clientWidth, h = st.clientHeight; const dpr = Math.min(devicePixelRatio || 1, 2.5);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const top = w < 760 ? 104 : 58, bot = 64;
  const rot = h > w * 1.15; // portrait: rotate the city so it fills the tall screen
  const aw = rot ? MH : MW, ah = rot ? MW : MH;
  const s = Math.min(w / aw, (h - top - bot) / ah);
  view = { w, h, s, ox: (w - aw * s) / 2, oy: top + (h - top - bot - ah * s) / 2, dpr, rot };
}
window.addEventListener("resize", resize);

function drawShapePath(c, shape, x, y, r) {
  c.beginPath();
  switch (shape) {
    case "circle": c.arc(x, y, r, 0, TAU); break;
    case "square": c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
    case "triangle": c.moveTo(x, y - r * 1.1); c.lineTo(x + r, y + r * 0.75); c.lineTo(x - r, y + r * 0.75); c.closePath(); break;
    case "diamond": c.moveTo(x, y - r * 1.15); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r, y); c.closePath(); break;
    case "star": for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.5 : r * 1.15; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); break;
  }
}
function drawMapBackground(c, map, w, h) {
  c.fillStyle = map.islands ? map.water : map.bg; c.fillRect(0, 0, w, h);
  if (map.islands) {
    for (const [cx, cy] of ISLAND_CENTERS) { c.beginPath(); c.arc(cx, cy, 110, 0, TAU); c.fillStyle = "#efe6c8"; c.fill(); c.lineWidth = 6; c.strokeStyle = "#e0d2a8"; c.stroke();
      c.beginPath(); c.arc(cx - 20, cy - 10, 50, 0, TAU); c.fillStyle = "rgba(150,190,120,.35)"; c.fill(); }
    return;
  }
  // parks
  c.fillStyle = "rgba(140,180,110,.22)";
  for (let i = 0; i < 9; i++) { const x = (i * 173) % w, y = (i * 97 + 40) % h; c.beginPath(); c.ellipse(x, y, 60, 36, i, 0, TAU); c.fill(); }
  c.fillStyle = map.water; c.strokeStyle = map.water; c.lineCap = "round"; c.lineJoin = "round";
  for (const l of map.lakes) { c.beginPath(); c.arc(l.x, l.y, l.r, 0, TAU); c.fill(); }
  for (const r of map.rivers) { c.beginPath(); r.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = r.w; c.stroke(); }
  // subtle street grid
  c.strokeStyle = "rgba(0,0,0,.045)"; c.lineWidth = 3;
  for (let x = 40; x < w; x += 80) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 40; y < h; y += 80) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
}

// octilinear-ish path between two stations: straight if aligned, else diagonal + straight
function segPoints(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; const adx = Math.abs(dx), ady = Math.abs(dy);
  if (adx < 1 || ady < 1 || Math.abs(adx - ady) < 1) return [[a.x, a.y], [b.x, b.y]];
  const d = Math.min(adx, ady);
  const mx = a.x + Math.sign(dx) * (adx > ady ? adx - d : d) * (adx > ady ? 1 : 1);
  // bend point
  let bx, by;
  if (adx > ady) { bx = b.x - Math.sign(dx) * d; by = a.y; } else { bx = a.x; by = b.y - Math.sign(dy) * d; }
  return [[a.x, a.y], [bx, by], [b.x, b.y]];
}
function drawPolylineSmooth(c, pts, radius) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radius);
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  c.stroke();
}
function pointAlong(pts, t) {
  let total = 0; const lens = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); total += l; }
  let d = t * total;
  for (let i = 0; i < lens.length; i++) { if (d <= lens[i] || i === lens.length - 1) { const f = lens[i] ? d / lens[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])]; } d -= lens[i]; }
  return [pts[0][0], pts[0][1], 0];
}
function lineOffsetPoints(ln, i) {
  const a = stById(ln.stations[i]), b = stById(ln.stations[i + 1]); if (!a || !b) return null;
  const pts = segPoints(a, b);
  // parallel offset per line index
  const off = (ln.id - (G.maxLines - 1) / 2) * 5;
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; const nx = -dy / L * off, ny = dx / L * off;
  return pts.map((p) => [p[0] + nx, p[1] + ny]);
}

let menuMap = MAPS[0];
function draw() {
  const { w, h, s, ox, oy, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#dcd3c0"; ctx.fillRect(0, 0, w, h);
  const playing = G.state !== "menu" && G.stations.length;
  const map = playing ? G.map : menuMap;
  ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
  if (view.rot) { ctx.transform(0, 1, -1, 0, MH, 0); }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, MW, MH); ctx.clip();
  if (!playing) { drawMapBackground(ctx, map, MW, MH); drawMenuDecor(map); ctx.restore(); ctx.restore(); return; }
  drawMapBackground(ctx, map, MW, MH);
  // lines
  const segsList = [];
  for (const ln of G.lines) {
    if (ln.stations.length < 2) continue;
    for (let i = 0; i < ln.stations.length - 1; i++) {
      const pts = lineOffsetPoints(ln, i); if (!pts) continue;
      const a = stById(ln.stations[i]), b = stById(ln.stations[i + 1]);
      const water = crossesWater(map, a, b);
      if (water) { ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 16; ctx.setLineDash([]); drawPolylineSmooth(ctx, pts, 20); ctx.setLineDash([10, 8]); ctx.strokeStyle = "rgba(60,90,120,.5)"; ctx.lineWidth = 16; drawPolylineSmooth(ctx, pts, 20); ctx.setLineDash([]); }
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 11; ctx.save(); ctx.translate(2, 3); drawPolylineSmooth(ctx, pts, 20); ctx.restore();
      ctx.strokeStyle = ln.color; ctx.lineWidth = 9; drawPolylineSmooth(ctx, pts, 20);
    }
  }
  // drag preview
  if (G.drag && G.drag.from) {
    const a = G.drag.from; ctx.setLineDash([12, 10]); ctx.strokeStyle = G.lines[G.selLine] ? G.lines[G.selLine].color : "#333"; ctx.lineWidth = 7;
    drawPolylineSmooth(ctx, segPoints(a, { x: G.drag.x, y: G.drag.y }), 20); ctx.setLineDash([]);
    if (G.drag.hover) { ctx.beginPath(); ctx.arc(G.drag.hover.x, G.drag.hover.y, 30, 0, TAU); ctx.strokeStyle = "#222"; ctx.lineWidth = 3; ctx.stroke(); }
  }
  // trains
  for (const ln of G.lines) for (const t of ln.trains) {
    const pts = lineOffsetPoints(ln, t.i); if (!pts) continue;
    const [x, y, ang] = pointAlong(pts, t.t);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang + (t.dir < 0 ? Math.PI : 0));
    const cars = 1 + Math.floor((G.capacity - 6) / 3);
    for (let c = 0; c < cars; c++) { ctx.fillStyle = ln.color; roundRectC(ctx, -14 - c * 24, -8, 24, 16, 5); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = "#fff"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(t.pax.length), -2, 4);
    ctx.restore();
  }
  // stations
  for (const s of G.stations) drawStation(s);
  for (const f of G.floats) { ctx.globalAlpha = clamp(f.life * 1.2, 0, 1); ctx.fillStyle = "#1d7a3a"; ctx.font = "bold 20px system-ui"; ctx.textAlign = "center"; ctx.save(); ctx.translate(f.x, f.y); if (view.rot) ctx.transform(0, -1, 1, 0, 0, 0); ctx.fillText(f.text, 0, 0); ctx.restore(); }
  ctx.globalAlpha = 1;
  ctx.restore(); ctx.restore();
}
function roundRectC(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawMenuDecor(map) {
  // decorative lines
  const pts = map.islands ? ISLAND_CENTERS : [[150, 200], [380, 300], [600, 180], [820, 420], [480, 560], [220, 480]];
  ctx.strokeStyle = "rgba(229,72,77,.55)"; ctx.lineWidth = 10; ctx.beginPath(); pts.slice(0, 4).forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  ctx.strokeStyle = "rgba(47,111,237,.55)"; ctx.beginPath(); pts.slice(2).forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  pts.forEach((p, i) => { drawShapePath(ctx, SHAPES[i % 5], p[0], p[1], 18); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#2b2733"; ctx.stroke(); });
}
function drawStation(s) {
  const scale = 0.6 + 0.4 * (1 - Math.pow(1 - s.pop, 3));
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(scale, scale);
  if (view.rot) ctx.transform(0, -1, 1, 0, 0, 0);
  const r = 19;
  // overcrowding ring
  const cap = stationCap(s);
  if (s.pax.length > cap || s.crowd > 0.5) {
    const frac = clamp(s.crowd / OVER_LIMIT, 0, 1);
    ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, TAU); ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r + 12, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.strokeStyle = frac > 0.66 ? "#e02020" : frac > 0.33 ? "#f08a24" : "#f2c230"; ctx.lineWidth = 6; ctx.stroke();
  }
  if (s.hub) { ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, TAU); ctx.strokeStyle = "#9b51e0"; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.save(); ctx.translate(2, 3); drawShapePath(ctx, s.shape, 0, 0, r); ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fill(); ctx.restore();
  drawShapePath(ctx, s.shape, 0, 0, r); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 5.5; ctx.strokeStyle = s.pax.length > cap ? "#d02020" : "#2b2733"; ctx.stroke();
  // interchange markers: small dots for lines
  const serving = G.lines.filter((ln) => ln.stations.includes(s.id));
  serving.forEach((ln, i) => { ctx.beginPath(); ctx.arc(-((serving.length - 1) * 7) / 2 + i * 7, r + 9 + (s.pax.length > cap ? 8 : 0), 3.5, 0, TAU); ctx.fillStyle = ln.color; ctx.fill(); });
  ctx.restore();
  // passengers on platform
  if (save.showPax) {
    const n = s.pax.length; const per = 8;
    for (let i = 0; i < Math.min(n, 24); i++) {
      const col = i % per, row = Math.floor(i / per);
      const x = s.x + (view.rot ? 36 + row * 10 : -34 + col * 9.5), y = s.y + (view.rot ? -34 + col * 9.5 : -36 - row * 10);
      drawShapePath(ctx, s.pax[i].dest, x, y, 4); ctx.fillStyle = n > cap ? "#d9534f" : "#4a4560"; ctx.fill();
    }
    if (n > 24) { ctx.fillStyle = "#d02020"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "left"; if (view.rot) { ctx.save(); ctx.translate(s.x + 34, s.y + 44); ctx.transform(0, -1, 1, 0, 0, 0); ctx.fillText("+" + (n - 24), 0, 0); ctx.restore(); } else ctx.fillText("+" + (n - 24), s.x + 44, s.y - 34); }
  } else if (s.pax.length) { ctx.fillStyle = "#333"; ctx.font = "bold 14px system-ui"; ctx.fillText(String(s.pax.length), s.x + 26, s.y - 22); }
}

/* ---------------- HUD ---------------- */
function updateHud() {
  $("#hudWeek").textContent = G.week + " · " + Math.ceil(WEEK_LEN - G.weekTime) + "s";
  $("#hudScore").textContent = G.delivered;
  $("#hudResLbl").textContent = G.map.resName;
  $("#hudRes").textContent = Math.max(0, bridgesLeft()) + "/" + G.bridges;
}
function renderLineButtons() {
  const box = $("#lineButtons"); box.innerHTML = "";
  G.lines.forEach((ln, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "line-btn" + (i === G.selLine ? " sel" : ""); b.style.background = ln.color;
    b.setAttribute("aria-label", "Line " + (i + 1)); b.innerHTML = (i + 1) + '<span class="cnt">' + ln.stations.length + "</span>";
    b.addEventListener("click", () => { G.selLine = i; G.removeMode = false; $("#removeBtn").classList.remove("on"); renderLineButtons(); });
    box.appendChild(b);
  });
  if (G.maxLines < LINE_COLORS.length) { const b = document.createElement("button"); b.type = "button"; b.className = "line-btn locked"; b.style.background = LINE_COLORS[G.maxLines]; b.textContent = "+"; b.setAttribute("aria-label", "More lines via weekly upgrades"); b.addEventListener("click", () => toast("Unlock more lines with the Extra Line weekly upgrade")); box.appendChild(b); }
}
function setSpeed(v) { G.speed = v; ["spd0", "spd1", "spd2"].forEach((id, i) => $("#" + id).classList.toggle("on", i === v)); }

/* ---------------- input ---------------- */
function toMap(e) { const r = cv.getBoundingClientRect(); const u = (e.clientX - r.left - view.ox) / view.s, v = (e.clientY - r.top - view.oy) / view.s; return view.rot ? { x: v, y: MH - u } : { x: u, y: v }; }
function stationAt(p, rad = 34) { let best = null, bd = rad; for (const s of G.stations) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = s; } } return best; }
function segmentAt(p) {
  let best = null, bd = 16;
  for (const ln of G.lines) for (let i = 0; i < ln.stations.length - 1; i++) { const pts = lineOffsetPoints(ln, i); if (!pts) continue; for (let k = 0; k < pts.length - 1; k++) { const d = distSeg(p.x, p.y, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]); if (d < bd) { bd = d; best = { line: ln.id, seg: i }; } } }
  return best;
}
cv.addEventListener("pointerdown", (e) => {
  Snd.init(); if (G.state !== "play") return;
  const p = toMap(e); const s = stationAt(p);
  if (G.removeMode) { if (s) { const ln = G.lines[G.selLine]; if (ln.stations.includes(s.id)) removeStationFromLine(G.selLine, s.id); else { const other = G.lines.find((l) => l.stations.includes(s.id)); if (other) removeStationFromLine(other.id, s.id); } } return; }
  if (s) { G.drag = { from: s, x: p.x, y: p.y, hover: null, seg: null }; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }
});
cv.addEventListener("pointermove", (e) => { if (!G.drag) return; const p = toMap(e); G.drag.x = p.x; G.drag.y = p.y; const s = stationAt(p); G.drag.hover = s && s !== G.drag.from ? s : null; });
cv.addEventListener("pointerup", (e) => {
  if (!G.drag) return; const d = G.drag; G.drag = null;
  const p = toMap(e); const target = stationAt(p, 40);
  let lineIdx = G.selLine;
  const ln = G.lines[lineIdx];
  if (target && target !== d.from) { connect(lineIdx, d.from.id, target.id); return; }
  if (!target) {
    // dropped on a segment? if from is a station not on that line, insert? skip
    const seg = segmentAt(p);
    if (seg) {
      const L = G.lines[seg.line];
      // insert dragged station into that segment if not already on line
      if (!L.stations.includes(d.from.id)) { insertIntoSegment(seg.line, seg.seg, d.from.id); return; }
    }
  }
});
cv.addEventListener("pointercancel", () => G.drag = null);
window.addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "p") { if (G.state === "play") { setSpeed(G.speed === 0 ? 1 : 0); } }
  if (e.key >= "1" && e.key <= "7") { const i = Number(e.key) - 1; if (i < G.lines.length) { G.selLine = i; renderLineButtons(); } }
});

/* ---------------- screens ---------------- */
const screens = ["menuScreen", "pauseScreen", "upgradeScreen", "overScreen", "scoresScreen", "settingsScreen"];
let returnTo = "menuScreen", resumeSpeed = 1;
function showScreen(id) {
  screens.forEach((s) => $("#" + s).hidden = s !== id);
  const inGame = G.state === "play" || G.state === "paused" || G.state === "upgrade";
  $("#topbar").hidden = !inGame; $("#bottombar").hidden = !inGame;
}
function openPause() { if (G.state !== "play") return; resumeSpeed = G.speed || 1; G.state = "paused"; showScreen("pauseScreen"); }
function buildMapList() {
  const box = $("#mapList"); box.innerHTML = "";
  for (const m of MAPS) {
    const b = document.createElement("button"); b.type = "button"; b.className = "map-card"; b.dataset.id = m.id;
    b.setAttribute("aria-pressed", String(menuMap.id === m.id));
    const c = document.createElement("canvas"); c.width = 200; c.height = 128;
    const locked = m.pro && !isPro();
    const rec = save.records[m.id];
    b.appendChild(c); const t = document.createElement("strong"); t.textContent = m.name; b.appendChild(t);
    const sm = document.createElement("small"); sm.textContent = rec ? "Best: " + rec.delivered + " delivered · week " + rec.weeks : m.desc; b.appendChild(sm);
    if (m.pro) { const l = document.createElement("span"); l.className = "lock"; l.textContent = locked ? "✦ PRO" : "PRO ✓"; b.appendChild(l); }
    b.addEventListener("click", () => { if (locked) { openPaywall(m.name + " is part of MetroWeave Pro."); return; } menuMap = m; save.map = m.id; persist(); buildMapList(); });
    box.appendChild(b);
    const cc = c.getContext("2d"); cc.scale(200 / MW, 128 / MH * (MW / 200) * (128 / (MH * 200 / MW)) ); cc.save(); cc.setTransform(200 / MW, 0, 0, 128 / MH, 0, 0); drawMapBackground(cc, m, MW, MH); cc.restore();
  }
}
function quitToMenu() { if (G.state === "play" || G.state === "paused") saveRun(); G.state = "menu"; refreshMenu(); showScreen("menuScreen"); }

/* save */
function saveRun() {
  if (G.state === "over" || !G.stations.length) return;
  try { localStorage.setItem(RUN_KEY, JSON.stringify({ map: G.map.id, stations: G.stations, lines: G.lines, week: G.week, weekTime: G.weekTime, delivered: G.delivered, bridges: G.bridges, maxLines: G.maxLines, trainsPerLine: G.trainsPerLine, capacity: G.capacity, bullet: G.bullet, hubBonus: G.hubBonus, nextId: G.nextId })); } catch (e) {}
}
function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) {} }
function hasRun() { try { return !!localStorage.getItem(RUN_KEY); } catch (e) { return false; } }
function continueRun() {
  try { const d = JSON.parse(localStorage.getItem(RUN_KEY)); if (!d) return;
    Object.assign(G, { stations: d.stations, lines: d.lines, week: d.week, weekTime: d.weekTime, delivered: d.delivered, bridges: d.bridges, maxLines: d.maxLines, trainsPerLine: d.trainsPerLine, capacity: d.capacity, bullet: d.bullet, hubBonus: d.hubBonus, nextId: d.nextId });
    G.map = MAPS.find((m) => m.id === d.map) || MAPS[0]; G.state = "play"; G.selLine = 0; G.speed = 1; G.removeMode = false; G.time = 0; G.stationT = 10; invalidateRoutes();
    showScreen(null); setSpeed(1); renderLineButtons(); updateHud();
  } catch (e) { clearRun(); refreshMenu(); }
}
function refreshMenu() { $("#continueBtn").hidden = !hasRun(); buildMapList(); }

/* buttons */
$("#playBtn").addEventListener("click", () => { Snd.init(); if (menuMap.pro && !isPro()) { openPaywall(menuMap.name + " is part of MetroWeave Pro."); return; } clearRun(); newCity(menuMap); });
$("#continueBtn").addEventListener("click", () => { Snd.init(); continueRun(); });
$("#spd0").addEventListener("click", () => setSpeed(G.speed === 0 ? 1 : 0));
$("#spd1").addEventListener("click", () => setSpeed(1));
$("#spd2").addEventListener("click", () => setSpeed(2));
$("#menuBtn").addEventListener("click", openPause);
$("#resumeBtn").addEventListener("click", () => { G.state = "play"; showScreen(null); });
$("#restartBtn").addEventListener("click", () => { clearRun(); newCity(G.map); });
$("#quitBtn").addEventListener("click", quitToMenu);
$("#againBtn").addEventListener("click", () => newCity(G.map));
$("#overMenuBtn").addEventListener("click", () => { G.state = "menu"; refreshMenu(); showScreen("menuScreen"); });
$("#removeBtn").addEventListener("click", () => { G.removeMode = !G.removeMode; $("#removeBtn").classList.toggle("on", G.removeMode); if (G.removeMode) toast("Tap a station to detach it from its line"); });
$("#scoresBtn").addEventListener("click", () => { returnTo = "menuScreen"; showRecords(); });
$("#overScoresBtn").addEventListener("click", () => { returnTo = "overScreen"; showRecords(); });
$("#scoresBack").addEventListener("click", () => showScreen(returnTo));
$("#settingsBtn").addEventListener("click", () => showScreen("settingsScreen"));
$("#settingsBack").addEventListener("click", () => showScreen("menuScreen"));
function showRecords() {
  const body = $("#scoreBody"); body.innerHTML = "";
  for (const m of MAPS) { const r = save.records[m.id]; const tr = document.createElement("tr"); tr.innerHTML = "<td>" + m.name + "</td><td style='text-align:right;font-weight:700'>" + (r ? r.delivered + " delivered · week " + r.weeks : "—") + "</td>"; body.appendChild(tr); }
  showScreen("scoresScreen");
}
$("#soundToggle").addEventListener("change", (e) => { save.sound = e.target.checked; persist(); });
$("#paxToggle").addEventListener("change", (e) => { save.showPax = e.target.checked; persist(); });
function syncSettings() { $("#soundToggle").checked = save.sound; $("#paxToggle").checked = save.showPax; }
window.addEventListener("blur", () => { if (G.state === "play") saveRun(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (G.state === "play") openPause(); saveRun(); } });
window.addEventListener("contextmenu", (e) => e.preventDefault());

const msgEl = $("#msg");
function showMsg(text, dur = 1.5, sub = "") { msgEl.innerHTML = text + (sub ? '<div style="font-size:.85rem;font-weight:700;margin-top:4px;color:#333">' + sub + "</div>" : ""); msgEl.classList.add("show"); G.msgT = dur; }

/* monetization */
function openDialog(d) { if (typeof d.showModal === "function") { if (!d.open) d.showModal(); } else d.setAttribute("open", ""); }
function closeDialog(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); }
function setProPreview(on) { proPreview = !!on; try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {} applyPlan(); buildMapList(); }
function applyPlan() {
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.checked = proPreview);
  const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.style.background = proPreview ? "linear-gradient(135deg,#f6c453,#e0921a)" : ""; st.style.color = proPreview ? "#3a2600" : "";
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview; $("#proBtn").textContent = proPreview ? "✦ Pro active" : "✦ MetroWeave Pro";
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
$$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: every city unlocked" : "Pro Preview off: free tier"); }));
$$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2800); }
window.JonidgeMonetization = {
  app: "metro-weave", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.MetroWeave = { G, MAPS, connect, newCity, nextHop, spawnStation, weeklyUpgrade, UPGRADES, LINE_COLORS, buildMapList };

/* loop */
let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(frame); }
menuMap = MAPS.find((m) => m.id === save.map && (!m.pro || isPro())) || MAPS[0];
syncSettings(); applyPlan(); refreshMenu(); showScreen("menuScreen"); resize();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
})();
