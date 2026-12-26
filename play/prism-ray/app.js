/* PrismRay — Jonidge. Self-contained 2D optics puzzle. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

/* ---------------- storage ---------------- */
const KEY = "jonidge.prismray.v1";
const PRO_KEY = "jonidge.prismray.proPreview";
const ED_KEY = "jonidge.prismray.editor";
const DEFAULTS = () => ({ stars: {}, unlocked: 1, sound: true, snap: false, last: 1 });
let save = DEFAULTS();
try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") save = Object.assign(DEFAULTS(), raw); } catch (e) { /* ignore */ }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
const isPro = () => proPreview;

/* ---------------- colors ---------------- */
const R = 1, G = 2, B = 4, WHITE = 7;
const COL = { 1: [255, 60, 60], 2: [60, 255, 110], 4: [70, 110, 255], 3: [255, 235, 60], 5: [255, 70, 230], 6: [60, 235, 255], 7: [255, 255, 255] };
const CNAME = { 1: "Red", 2: "Green", 4: "Blue", 3: "Yellow", 5: "Magenta", 6: "Cyan", 7: "White" };
const css = (c, a = 1) => { const k = COL[c] || COL[7]; return "rgba(" + k[0] + "," + k[1] + "," + k[2] + "," + a + ")"; };
const IOR = { 1: 1.50, 2: 1.57, 4: 1.66 };
const GLASS = 1.52;

/* ---------------- geometry ---------------- */
// segment endpoints for an object with center x,y, length len, angle a (direction of the segment)
function segEnds(o) {
  const dx = Math.cos(o.a * D2R) * o.len / 2, dy = Math.sin(o.a * D2R) * o.len / 2;
  return [o.x - dx, o.y - dy, o.x + dx, o.y + dy];
}
function prismVerts(o) {
  const r = o.s / Math.sqrt(3);
  const v = [];
  for (let i = 0; i < 3; i++) { const a = (o.a - 90 + i * 120) * D2R; v.push([o.x + Math.cos(a) * r, o.y + Math.sin(a) * r]); }
  return v;
}
function lensVerts(o) {
  // local coordinates: lens axis vertical (height h). convex: thick middle; concave: thin middle.
  const h = o.h, t = o.th, N = 18, pts = [];
  const right = [], left = [];
  for (let i = 0; i <= N; i++) {
    const u = -1 + 2 * i / N; // -1..1 along height
    const y = u * h / 2;
    if (o.kind === "convex") { const x = (t / 2) * (1 - u * u) + 1.5; right.push([x, y]); }
    else { const x = (t * 0.18) + (t / 2) * u * u + 1; right.push([x, y]); }
  }
  for (let i = N; i >= 0; i--) left.push([-right[i][0], right[i][1]]);
  const all = right.concat(left);
  const ca = Math.cos(o.a * D2R), sa = Math.sin(o.a * D2R);
  return all.map(([x, y]) => [o.x + x * ca - y * sa, o.y + x * sa + y * ca]);
}
function raySeg(ox, oy, dx, dy, ax, ay, bx, by) {
  const ex = bx - ax, ey = by - ay;
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((ax - ox) * ey - (ay - oy) * ex) / den;
  const u = ((ax - ox) * dy - (ay - oy) * dx) / den;
  if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) return t;
  return null;
}
function pointInPoly(px, py, v) {
  let inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const xi = v[i][0], yi = v[i][1], xj = v[j][0], yj = v[j][1];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distPtSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let u = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; u = clamp(u, 0, 1);
  return Math.hypot(ax + u * dx - px, ay + u * dy - py);
}

/* ---------------- tracer ---------------- */
const BOUND = { w: 100, h: 150 };
let opticsTime = 0;
function moverAngle(o) { return o.a + (o.amp == null ? 22 : o.amp) * Math.sin(opticsTime * (o.spd || 0.7) + (o.ph || 0)); }
function buildPrims(objs) {
  const prims = [];
  objs.forEach((o, i) => {
    if (o.t === "mirror" || o.t === "wall" || o.t === "filter" || o.t === "portal" || o.t === "splitter" || o.t === "polarizer" || o.t === "fibre" || o.t === "mover") { const s = o.t === "mover" ? segEnds(Object.assign({}, o, { a: moverAngle(o) })) : segEnds(o); prims.push({ kind: o.t, o, i, s }); }
    else if (o.t === "prism" || o.t === "lens") { const v = o.t === "prism" ? prismVerts(o) : lensVerts(o); prims.push({ kind: "glass", o, i, v, disp: o.t === "prism" }); }
    else if (o.t === "target") prims.push({ kind: "target", o, i });
  });
  return prims;
}
function trace(objs) {
  const prims = buildPrims(objs);
  const segs = [];
  const hits = objs.map(() => 0);
  const queue = [];
  objs.forEach(o => { if (o.t === "source") queue.push({ x: o.x, y: o.y, dx: Math.cos(o.a * D2R), dy: Math.sin(o.a * D2R), c: o.c || WHITE, glass: null, depth: 0, ignore: null }); });
  let budget = 600;
  while (queue.length && budget-- > 0) {
    const r = queue.shift();
    if (r.depth > 40) continue;
    let best = Infinity, hitP = null, hitKind = null;
    for (const p of prims) {
      if (p === r.ignore) continue;
      if (p.kind === "glass") {
        const v = p.v;
        for (let k = 0; k < v.length; k++) {
          const a = v[k], b = v[(k + 1) % v.length];
          const t = raySeg(r.x, r.y, r.dx, r.dy, a[0], a[1], b[0], b[1]);
          if (t !== null && t < best) { best = t; hitP = p; hitKind = "glass"; }
        }
      } else if (p.kind === "target") {
        // handled separately below
      } else {
        const s = p.s;
        const t = raySeg(r.x, r.y, r.dx, r.dy, s[0], s[1], s[2], s[3]);
        if (t !== null && t < best) { best = t; hitP = p; hitKind = p.kind; }
      }
    }
    // bounds
    let tb = Infinity;
    if (r.dx > 0) tb = Math.min(tb, (BOUND.w - r.x) / r.dx); else if (r.dx < 0) tb = Math.min(tb, (0 - r.x) / r.dx);
    if (r.dy > 0) tb = Math.min(tb, (BOUND.h - r.y) / r.dy); else if (r.dy < 0) tb = Math.min(tb, (0 - r.y) / r.dy);
    const end = Math.min(best, tb);
    const ex = r.x + r.dx * end, ey = r.y + r.dy * end;
    // targets along segment
    for (const p of prims) {
      if (p.kind !== "target") continue;
      const o = p.o;
      const fx = o.x - r.x, fy = o.y - r.y;
      const proj = fx * r.dx + fy * r.dy;
      if (proj < -o.r || proj > end + o.r) continue;
      const cx = r.x + r.dx * clamp(proj, 0, end), cy = r.y + r.dy * clamp(proj, 0, end);
      if (Math.hypot(cx - o.x, cy - o.y) <= o.r) hits[p.i] |= r.c;
    }
    segs.push({ x1: r.x, y1: r.y, x2: ex, y2: ey, c: r.c, glass: !!r.glass });
    if (best === Infinity || best > tb) continue;
    const nx0 = ex, ny0 = ey;
    if (hitKind === "wall") continue;
    if (hitKind === "filter") {
      const nc = r.c & hitP.o.c;
      if (nc) queue.push({ x: nx0 + r.dx * 1e-4, y: ny0 + r.dy * 1e-4, dx: r.dx, dy: r.dy, c: nc, glass: r.glass, depth: r.depth + 1 });
      continue;
    }
    if (hitKind === "mover") {
      const s = hitP.s; let nx = -(s[3] - s[1]), ny = s[2] - s[0]; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const d = r.dx * nx + r.dy * ny;
      queue.push({ x: nx0, y: ny0, dx: r.dx - 2 * d * nx, dy: r.dy - 2 * d * ny, c: r.c, glass: r.glass, depth: r.depth + 1, ignore: hitP });
      continue;
    }
    if (hitKind === "splitter") {
      const s = hitP.s; let nx = -(s[3] - s[1]), ny = s[2] - s[0]; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const d = r.dx * nx + r.dy * ny;
      queue.push({ x: nx0, y: ny0, dx: r.dx - 2 * d * nx, dy: r.dy - 2 * d * ny, c: r.c, glass: r.glass, depth: r.depth + 1, ignore: hitP });
      queue.push({ x: nx0 + r.dx * 1e-4, y: ny0 + r.dy * 1e-4, dx: r.dx, dy: r.dy, c: r.c, glass: r.glass, depth: r.depth + 1, ignore: hitP });
      continue;
    }
    if (hitKind === "polarizer") {
      const ax = hitP.o.a * D2R;
      const diff = Math.atan2(r.dy, r.dx) - ax;
      const c = Math.abs(Math.cos(diff));
      if (c >= Math.cos(38 * D2R)) queue.push({ x: nx0 + r.dx * 1e-4, y: ny0 + r.dy * 1e-4, dx: r.dx, dy: r.dy, c: r.c, glass: r.glass, depth: r.depth + 1, ignore: hitP });
      continue;
    }
    if (hitKind === "fibre") {
      const p1 = hitP.o, p2 = objs[p1.link];
      if (!p2) continue;
      const outA = p2.a * D2R;
      const odx = Math.cos(outA), ody = Math.sin(outA);
      queue.push({ x: p2.x + odx * (p2.len / 2 + 0.1), y: p2.y + ody * (p2.len / 2 + 0.1), dx: odx, dy: ody, c: r.c, glass: null, depth: r.depth + 1, ignore: null });
      continue;
    }
    if (hitKind === "mirror") {
      const s = hitP.s; let nx = -(s[3] - s[1]), ny = s[2] - s[0]; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const d = r.dx * nx + r.dy * ny;
      const dx = r.dx - 2 * d * nx, dy = r.dy - 2 * d * ny;
      queue.push({ x: nx0, y: ny0, dx, dy, c: r.c, glass: r.glass, depth: r.depth + 1, ignore: hitP });
      continue;
    }
    if (hitKind === "portal") {
      const p1 = hitP.o, p2 = objs[p1.link];
      if (!p2) continue;
      const dA = p1.a * D2R, dB = p2.a * D2R;
      // local coords relative to portal direction
      const rx = nx0 - p1.x, ry = ny0 - p1.y;
      const along = rx * Math.cos(dA) + ry * Math.sin(dA);
      // map direction into local frame of p1 then to p2 with 180 flip if coming from back? Keep relative direction.
      const rel = Math.atan2(r.dy, r.dx) - dA;
      const outA = dB + rel; // exit from the opposite face
      let odx = Math.cos(outA), ody = Math.sin(outA);
      const px = p2.x - along * Math.cos(dB), py = p2.y - along * Math.sin(dB);
      queue.push({ x: px + odx * 0.05, y: py + ody * 0.05, dx: odx, dy: ody, c: r.c, glass: null, depth: r.depth + 1, portalOut: true });
      continue;
    }
    if (hitKind === "glass") {
      const inside = pointInPoly(nx0 - r.dx * 1e-3, ny0 - r.dy * 1e-3, hitP.v);
      // normal from polygon edge: compute using nearest edge normal
      const v = hitP.v;
      let nx = 0, ny = 0, bd = Infinity;
      // vertex hit: use the averaged normal of the two adjacent edges
      let vi = -1;
      for (let k = 0; k < v.length; k++) if (Math.hypot(v[k][0] - nx0, v[k][1] - ny0) < 0.05) vi = k;
      if (vi >= 0) {
        const pv = v[(vi - 1 + v.length) % v.length], cvv = v[vi], nv = v[(vi + 1) % v.length];
        nx = (cvv[1] - pv[1]) + (nv[1] - cvv[1]); ny = -(cvv[0] - pv[0]) - (nv[0] - cvv[0]);
      } else for (let k = 0; k < v.length; k++) {
        const a = v[k], b = v[(k + 1) % v.length];
        const d = distPtSeg(nx0, ny0, a[0], a[1], b[0], b[1]);
        if (d < bd) { bd = d; nx = b[1] - a[1]; ny = -(b[0] - a[0]); }
      }
      const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      // orient normal against incoming direction
      if (nx * r.dx + ny * r.dy > 0) { nx = -nx; ny = -ny; }
      const reflect = () => { const d = r.dx * nx + r.dy * ny; return [r.dx - 2 * d * nx, r.dy - 2 * d * ny]; };
      const refr = (n1, n2) => {
        const eta = n1 / n2; const cosI = -(nx * r.dx + ny * r.dy);
        const k = 1 - eta * eta * (1 - cosI * cosI);
        if (k < 0) return null;
        const c = eta * cosI - Math.sqrt(k);
        let dx = eta * r.dx + c * nx, dy = eta * r.dy + c * ny; const l = Math.hypot(dx, dy); return [dx / l, dy / l];
      };
      if (!inside) {
        if (hitP.disp && r.c === WHITE) {
          for (const ch of [R, G, B]) {
            const t = refr(1, IOR[ch]);
            if (t) queue.push({ x: nx0 + t[0] * 1e-4, y: ny0 + t[1] * 1e-4, dx: t[0], dy: t[1], c: ch, glass: hitP, depth: r.depth + 1 });
            else { const f = reflect(); queue.push({ x: nx0 + f[0] * 1e-4, y: ny0 + f[1] * 1e-4, dx: f[0], dy: f[1], c: ch, glass: null, depth: r.depth + 1 }); }
          }
        } else {
          const n2 = hitP.disp ? IOR[r.c] || GLASS : GLASS;
          const t = refr(1, n2);
          if (t) queue.push({ x: nx0 + t[0] * 1e-4, y: ny0 + t[1] * 1e-4, dx: t[0], dy: t[1], c: r.c, glass: hitP, depth: r.depth + 1 });
          else { const f = reflect(); queue.push({ x: nx0 + f[0] * 1e-4, y: ny0 + f[1] * 1e-4, dx: f[0], dy: f[1], c: r.c, glass: null, depth: r.depth + 1 }); }
        }
      } else {
        const n1 = hitP.disp ? IOR[r.c] || GLASS : GLASS;
        const t = refr(n1, 1);
        if (t) queue.push({ x: nx0 + t[0] * 1e-4, y: ny0 + t[1] * 1e-4, dx: t[0], dy: t[1], c: r.c, glass: null, depth: r.depth + 1 });
        else { const f = reflect(); queue.push({ x: nx0 + f[0] * 1e-4, y: ny0 + f[1] * 1e-4, dx: f[0], dy: f[1], c: r.c, glass: hitP, depth: r.depth + 1 }); }
      }
    }
  }
  return { segs, hits };
}
function checkWin(objs, hits) {
  let all = true, any = false;
  objs.forEach((o, i) => { if (o.t === "target") { any = true; if (hits[i] !== o.c) all = false; } });
  return any && all;
}

/* ---------------- levels ----------------
   Object fields: t, x, y, a (degrees), and per type:
   mirror/wall/filter/portal: len;  filter: c;  prism: s (side);  lens: h, t, kind;  target: r, c;  source: c
   movable: m (drag), rot (rotate). Default for mirror/prism/lens/filter: movable+rotatable.
*/
const CHAPTERS = [
  { name: "Chapter I · First Light", sub: "Mirrors and angles" },
  { name: "Chapter II · Spectrum", sub: "Prisms split white light" },
  { name: "Chapter III · Filters & Mix", sub: "Filters and color mixing" },
  { name: "Chapter IV · Lenses & Portals", sub: "Bend and teleport beams" },
  { name: "Chapter V · Split Beams", sub: "Splitters send light two ways" },
  { name: "Chapter VI · Polarised Paths", sub: "Align polarisers with the beam" },
  { name: "Chapter VII · Fibre Guides", sub: "Guide light through fibre pairs" },
  { name: "Chapter VIII · Moving Mirrors", sub: "Time your beam with moving mirrors" }
];
const chapterOf = (i) => i < 32 ? Math.floor(i / 8) : 4 + Math.min(3, Math.floor((i - 32) / 17));
const FREE_LEVELS = 40;
const M = (x, y, a, extra = {}) => Object.assign({ t: "mirror", x, y, a, len: 18, m: true, rot: true }, extra);
const SRC = (x, y, a, c = WHITE) => ({ t: "source", x, y, a, c });
const T = (x, y, c, r = 4) => ({ t: "target", x, y, c, r });
const PR = (x, y, a, extra = {}) => Object.assign({ t: "prism", x, y, a, s: 18, m: true, rot: true }, extra);
const F = (x, y, a, c, extra = {}) => Object.assign({ t: "filter", x, y, a, len: 16, c, m: true, rot: true }, extra);
const L = (x, y, a, kind, extra = {}) => Object.assign({ t: "lens", x, y, a, h: 30, th: 12, kind, m: true, rot: true }, extra);
const WALL = (x, y, a, len = 20) => ({ t: "wall", x, y, a, len });
const PO = (x, y, a) => ({ t: "portal", x, y, a, len: 16 });

const LEVELS = [
  // Chapter I
  { name: "First Beam", hint: "Turn the mirror so the beam bounces toward the crystal.", objs: [SRC(15, 120, -90), M(15, 60, 20), T(80, 60, WHITE)] },
  { name: "Turn Right", hint: "A mirror at 45° turns a beam by 90°.", objs: [SRC(50, 140, -90), M(50, 90, 10), T(88, 90, WHITE)] },
  { name: "Two Turns", objs: [SRC(15, 135, -90), M(15, 40, 0), M(80, 40, 80), T(80, 120, WHITE)] },
  { name: "Zigzag", objs: [SRC(10, 30, 0), M(50, 30, 30), M(50, 110, 140), T(90, 110, WHITE)] },
  { name: "Around the Wall", objs: [SRC(12, 130, -90), M(12, 50, 5), WALL(50, 90, 90, 60), M(85, 50, 100), T(85, 130, WHITE)] },
  { name: "Mirror Maze", objs: [SRC(10, 20, 0), M(40, 20, 60), M(40, 80, 30), M(80, 80, 120), T(80, 140, WHITE)] },
  { name: "Double Crystal", hint: "One beam can light a crystal and keep going? No — crystals absorb nothing, beams pass through.", objs: [SRC(50, 140, -90), M(50, 100, 20, { m: false }), T(50, 40, WHITE), SRC(10, 70, 0), M(90, 70, 100), T(90, 20, WHITE)] },
  { name: "Crossfire", objs: [SRC(10, 120, -45), M(50, 80, 0), M(50, 30, 45), T(90, 30, WHITE), WALL(70, 100, 0, 30)] },
  // Chapter II
  { name: "Split the Light", hint: "White light entering a prism splits into red, green and blue.", objs: [SRC(50, 140, -90), PR(50, 95, 0), T(78.5, 58.5, R), T(75.8, 70.9, G), T(77.9, 107.1, B)] },
  { name: "Color Fan", objs: [SRC(10, 75, 0), PR(45, 75, 90), T(79.9, 102.2, R), T(81.6, 117.6, G), T(26.4, 110.6, B)] },
  { name: "Prism Turn", objs: [SRC(50, 140, -90), PR(50, 100, 25), M(20, 40, 30), T(78.5, 63.5, R), T(75.8, 75.9, G), T(77.9, 112.1, B)] },
  { name: "Mirror the Rainbow", objs: [SRC(15, 140, -90), PR(15, 100, 10), M(60, 50, 45), T(69.7, 66.7, R), T(56.7, 64, G), T(53.6, 121.1, B)] },
  { name: "Three Paths", objs: [SRC(50, 140, -90), PR(50, 100, 20), M(80, 60, 30), T(70.7, 72.5, R), T(91.9, 63.8, G), T(77.9, 112.1, B)] },
  { name: "Prism & Wall", objs: [SRC(10, 120, -30), PR(45, 90, 0), WALL(60, 40, 90, 30), T(75.1, 39.2, R), T(70.8, 27.2, G), T(54.5, 52.6, B)] },
  { name: "Spectrum Gate", objs: [SRC(50, 140, -90), PR(50, 100, 0), F(25, 60, 90, R, { m: false, rot: false }), F(75, 60, 90, B, { m: false, rot: false }), T(68.1, 75.5, R), T(87.1, 67.4, G), T(77.9, 112.1, B)] },
  { name: "Twin Prisms", objs: [SRC(20, 140, -90), PR(20, 105, 0), PR(75, 105, 0), SRC(75, 140, -90), T(34.2, 50.6, R), T(36.6, 63.8, G), T(33.3, 73.8, B), T(25.6, 39.4, R)] },
  // Chapter III
  { name: "Red Filter", hint: "Filters only let their own color pass.", objs: [SRC(50, 140, -90), F(62, 90, 0, R), T(50, 30, R)] },
  { name: "Filter Choice", objs: [SRC(20, 140, -90), PR(20, 100, 0), F(60, 60, 40, G), T(73.6, 55.1, G), T(58.6, 121.1, B, 3.5)] },
  { name: "Make Yellow", hint: "Red and green together make yellow.", objs: [SRC(15, 140, -90), PR(15, 105, 0), M(60, 60, 0), T(50.6, 123.6, B, 3.5), T(23.2, 94.1, 3)] },
  { name: "Magenta Mix", hint: "Red and blue together make magenta.", objs: [SRC(15, 140, -90), PR(15, 105, 0), M(60, 60, 0), T(76, 84.1, G, 3.5), T(64.8, 135.5, 5)] },
  { name: "Cyan Mix", hint: "Green and blue together make cyan.", objs: [SRC(15, 140, -90), PR(15, 105, 0), M(60, 60, 0), T(48.9, 68.3, R, 3.5), T(27.1, 101.9, 6)] },
  { name: "White Again", hint: "Bring red, green and blue back together to make white.", objs: [SRC(50, 140, -90), PR(50, 110, 30), M(18, 60, 30), M(82, 60, 150), T(50, 60, WHITE)] },
  { name: "Filter Maze", objs: [SRC(20, 140, -90), PR(20, 100, 0), F(60, 60, 40, R), T(70.8, 37.9, R), T(44.4, 77, G, 3.5)] },
  { name: "Color Lock", objs: [SRC(20, 140, -90), PR(20, 100, 0), F(60, 60, 40, B), M(80, 30, 20), T(80, 100, B), T(85, 120, G, 3.5)] },
  // Chapter IV
  { name: "Focus", hint: "A convex lens bends beams toward its axis.", objs: [SRC(50, 140, -90), L(56, 95, 0, "convex"), T(50, 30, WHITE)] },
  { name: "Spread", hint: "A concave lens spreads beams apart.", objs: [SRC(40, 140, -90), SRC(60, 140, -90), L(50, 100, 0, "concave"), T(33.8, 50.3, WHITE), T(27.9, 42.1, WHITE)] },
  { name: "Portal Hop", hint: "A beam entering a portal exits its twin.", objs: [SRC(15, 130, -90), PO(15, 60, 0), Object.assign(PO(80, 100, 0), {}), M(80, 70, 10), T(30, 70, WHITE)] },
  { name: "Portal & Mirror", objs: [SRC(10, 75, 0), PO(40, 75, 90), PO(60, 120, 0), M(60, 50, 45), T(90, 50, WHITE)] },
  { name: "Lens Focus Colors", objs: [SRC(50, 140, -90), PR(50, 110, 25), L(50, 60, 35, "convex"), T(50, 20, WHITE)] },
  { name: "Portal Prism", objs: [SRC(15, 130, -90), PO(15, 60, 0), PO(50, 130, 0), PR(50, 95, 0), T(85, 49.3, R), T(85, 57.6, G), T(85, 67, B)] },
  { name: "Grand Optics", objs: [SRC(50, 140, -90), PR(50, 105, 0), L(50, 60, 35, "convex"), M(80, 40, 30), T(65.4, 68.5, WHITE), T(22, 64.9, B)] },
  { name: "Final Spectrum", objs: [SRC(50, 140, -90), PR(50, 110, 0), PO(15, 60, 90), PO(85, 120, 0), M(85, 50, 45), T(80.7, 82.3, G), T(79.9, 72, R), T(70, 115.5, B)] }
];
// link portals sequentially in pairs
LEVELS.forEach(L0 => {
  const ps = L0.objs.filter(o => o.t === "portal");
  for (let i = 0; i + 1 < ps.length; i += 2) { const a = L0.objs.indexOf(ps[i]), b = L0.objs.indexOf(ps[i + 1]); ps[i].link = b; ps[i + 1].link = a; }
  L0.par = L0.par || Math.max(2, L0.objs.filter(o => o.m || o.rot).length * 2);
});

/* ---------------- audio ---------------- */
const SFX = (() => {
  let ac = null;
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === "suspended") ac.resume().catch(() => {}); return ac; }
  function tone(f, d, type = "sine", vol = 0.12, slide = 0, delay = 0) {
    if (!save.sound) return; const c = ctx(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  }
  return {
    unlock: ctx,
    grab() { tone(600, 0.05, "triangle", 0.06); },
    drop() { tone(420, 0.08, "triangle", 0.07, -80); },
    lit() { tone(1200, 0.2, "sine", 0.1, 300); },
    win() { [659, 831, 988, 1319].forEach((f, i) => tone(f, 0.35, "sine", 0.12, 0, i * 0.1)); },
    click() { tone(700, 0.05, "square", 0.04); },
    hint() { tone(900, 0.2, "triangle", 0.1, 200); }
  };
})();

/* ---------------- state ---------------- */
const cv = $("#cv"), cx = cv.getContext("2d");
const stage = $("#stage");
let CW = 390, CH = 700, DPR = 1;
const view = { s: 1, ox: 0, oy: 0 };
let levelIdx = 0, level = null, objs = [];
let mode = "menu"; // menu | play | editor | test
let moves = 0, undoStack = [], hintsUsed = 0, hintObj = -1;
let selected = -1;
let traceRes = null;
let solved = false;
let editorObjs = [];
let edTool = "select", edSel = -1, edTesting = false;
let litPrev = [];

function resize() {
  const r = stage.getBoundingClientRect();
  CW = Math.max(200, r.width); CH = Math.max(200, r.height);
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR);
  const padTop = 8, padBottom = mode === "editor" && !edTesting ? 96 : 70;
  const s = Math.min((CW - 12) / BOUND.w, (CH - padTop - padBottom) / BOUND.h);
  view.s = s; view.ox = (CW - BOUND.w * s) / 2; view.oy = padTop + (CH - padTop - padBottom - BOUND.h * s) / 2;
}
const sx = x => view.ox + x * view.s, sy = y => view.oy + y * view.s;
const wx = x => (x - view.ox) / view.s, wy = y => (y - view.oy) / view.s;
const clone = (o) => JSON.parse(JSON.stringify(o));

function isLocked(i) { return (i >= FREE_LEVELS && !isPro()) || (i > 0 && i >= save.unlocked); }

function loadLevel(i) {
  levelIdx = clamp(i, 0, LEVELS.length - 1);
  level = LEVELS[levelIdx];
  objs = clone(level.objs);
  mode = "play"; edTesting = false;
  moves = 0; undoStack = []; hintsUsed = 0; hintObj = -1; selected = -1; solved = false; litPrev = [];
  stage.classList.remove("editing"); $("#editorBar").hidden = true;
  hideScreens(); $("#resultScreen").hidden = true;
  save.last = levelIdx + 1; persist();
  resize(); retrace(); updateHud();
  showHintBar(level.hint || "Drag pieces to move them. Use the handle or rotate buttons to turn.", 3800);
}
function retrace() {
  traceRes = trace(objs);
  const lit = objs.map((o, i) => o.t === "target" && traceRes.hits[i] === o.c);
  lit.forEach((l, i) => { if (l && litPrev[i] === false) SFX.lit(); });
  litPrev = lit;
  const strip = $("#targetStrip");
  strip.innerHTML = objs.map((o, i) => o.t === "target" ? '<span class="' + (lit[i] ? "lit" : "") + '" style="background:' + css(o.c, lit[i] ? 1 : 0.35) + ";color:" + css(o.c) + '"></span>' : "").join("");
  if (mode === "play" && !solved && checkWin(objs, traceRes.hits)) { solved = true; setTimeout(onSolved, 450); }
}
function onSolved() {
  if (!solved || mode !== "play") return;
  const stars = moves <= level.par ? 3 : moves <= level.par * 2 ? 2 : 1;
  save.stars[levelIdx] = Math.max(save.stars[levelIdx] || 0, stars);
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, levelIdx + 2));
  persist();
  SFX.win();
  $("#resultTitle").textContent = "All crystals lit!";
  $("#resultStars").innerHTML = [0, 1, 2].map(i => '<span class="' + (i < stars ? "on" : "off") + '">★</span>').join("");
  $("#resultText").textContent = "Solved in " + moves + " move" + (moves === 1 ? "" : "s") + " (par " + level.par + ")" + (hintsUsed ? " · hints used: " + hintsUsed : "") + ".";
  $("#resNext").textContent = levelIdx >= LEVELS.length - 1 ? "Menu" : "Next ▶";
  $("#resultScreen").hidden = false;
}
function updateHud() {
  if (mode === "editor" || mode === "test") {
    $("#lvlName").textContent = "Sandbox Editor" + (mode === "test" ? " · Testing" : "");
    $("#lvlSub").textContent = mode === "test" ? "Move pieces to solve your level" : "Tap a tool, then tap the field to place";
  } else if (level) {
    $("#lvlName").textContent = (levelIdx + 1) + ". " + level.name;
    const best = save.stars[levelIdx] || 0;
    $("#lvlSub").textContent = CHAPTERS[chapterOf(levelIdx)].name + " · Par " + level.par + (best ? " · Best " + "★".repeat(best) : "");
  }
  $("#moveVal").textContent = moves;
  $("#undoBtn").disabled = !undoStack.length;
  $("#rotatePad").hidden = !(selected >= 0 && objs[selected] && objs[selected].rot && mode !== "editor");
}
let hintTimer = 0;
function showHintBar(text, ms) { const h = $("#hintBar"); h.textContent = text; h.hidden = false; clearTimeout(hintTimer); if (ms) hintTimer = setTimeout(() => { h.hidden = true; }, ms); }
function hideScreens() { $("#menuScreen").hidden = true; $("#levelsScreen").hidden = true; }

function pushUndo() { undoStack.push({ objs: clone(objs), moves }); if (undoStack.length > 60) undoStack.shift(); }
function undo() { const u = undoStack.pop(); if (!u) return; objs = u.objs; moves = u.moves; selected = -1; solved = false; retrace(); updateHud(); }
function resetLevel() { if (mode === "test") { objs = clone(editorObjs); } else { objs = clone(level.objs); } moves = 0; undoStack = []; selected = -1; solved = false; $("#resultScreen").hidden = true; retrace(); updateHud(); }

/* ---------------- drawing ---------------- */
function drawBeam(s) {
  const x1 = sx(s.x1), y1 = sy(s.y1), x2 = sx(s.x2), y2 = sy(s.y2);
  cx.globalCompositeOperation = "lighter";
  cx.lineCap = "round";
  cx.strokeStyle = css(s.c, 0.16); cx.lineWidth = Math.max(6, view.s * 2.2);
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
  cx.strokeStyle = css(s.c, 0.45); cx.lineWidth = Math.max(3, view.s * 1.0);
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
  cx.strokeStyle = s.c === WHITE ? "rgba(255,255,255,.95)" : css(s.c, 0.95); cx.lineWidth = Math.max(1.2, view.s * 0.35);
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
  cx.globalCompositeOperation = "source-over";
}
let time0 = performance.now();
function draw(now) {
  const t = (now - time0) / 1000;
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cx.fillStyle = "#070812"; cx.fillRect(0, 0, CW, CH);
  // board
  const bx = sx(0), by = sy(0), bw = BOUND.w * view.s, bh = BOUND.h * view.s;
  const g = cx.createLinearGradient(bx, by, bx, by + bh); g.addColorStop(0, "#0e1130"); g.addColorStop(1, "#0a0c22");
  cx.fillStyle = g; cx.fillRect(bx, by, bw, bh);
  cx.strokeStyle = "#2a2f60"; cx.lineWidth = 1;
  cx.strokeRect(bx, by, bw, bh);
  cx.strokeStyle = "#ffffff08";
  for (let x = 10; x < BOUND.w; x += 10) { cx.beginPath(); cx.moveTo(sx(x), by); cx.lineTo(sx(x), by + bh); cx.stroke(); }
  for (let y = 10; y < BOUND.h; y += 10) { cx.beginPath(); cx.moveTo(bx, sy(y)); cx.lineTo(bx + bw, sy(y)); cx.stroke(); }
  if (!objs.length && mode !== "editor") { requestAnimationFrame(draw); return; }
  const S = view.s;
  // objects under beams
  objs.forEach((o, i) => {
    if (o.t === "prism" || o.t === "lens") {
      const v = o.t === "prism" ? prismVerts(o) : lensVerts(o);
      cx.beginPath(); v.forEach((p, k) => k ? cx.lineTo(sx(p[0]), sy(p[1])) : cx.moveTo(sx(p[0]), sy(p[1]))); cx.closePath();
      const gg = cx.createLinearGradient(sx(o.x - 10), sy(o.y - 10), sx(o.x + 10), sy(o.y + 10));
      gg.addColorStop(0, "rgba(200,240,255,.28)"); gg.addColorStop(1, "rgba(120,170,255,.12)");
      cx.fillStyle = gg; cx.fill();
      cx.strokeStyle = "rgba(190,230,255,.85)"; cx.lineWidth = Math.max(1.5, S * 0.35); cx.stroke();
    }
  });
  if (traceRes) traceRes.segs.forEach(drawBeam);
  objs.forEach((o, i) => {
    const x = sx(o.x), y = sy(o.y);
    if (o.t === "mirror") {
      const s = segEnds(o);
      cx.strokeStyle = "#dfe8ff"; cx.lineWidth = Math.max(3, S * 1.1); cx.lineCap = "round";
      cx.shadowColor = "#9fc0ff"; cx.shadowBlur = 8;
      cx.beginPath(); cx.moveTo(sx(s[0]), sy(s[1])); cx.lineTo(sx(s[2]), sy(s[3])); cx.stroke();
      cx.shadowBlur = 0;
      // back side hatching
      const nx = -Math.sin(o.a * D2R), ny = Math.cos(o.a * D2R);
      cx.strokeStyle = "#7c86c0"; cx.lineWidth = 1;
      for (let k = -3; k <= 3; k++) { const px = x + Math.cos(o.a * D2R) * k * S * 2, py = y + Math.sin(o.a * D2R) * k * S * 2; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + (nx - Math.cos(o.a * D2R)) * S * 1.2, py + (ny - Math.sin(o.a * D2R)) * S * 1.2); cx.stroke(); }
    } else if (o.t === "splitter" || o.t === "mover" || o.t === "polarizer" || o.t === "fibre") {
      const s = o.t === "mover" ? segEnds(Object.assign({}, o, { a: moverAngle(o) })) : segEnds(o);
      const col = o.t === "splitter" ? "#9ff3ff" : o.t === "mover" ? "#ffd86b" : o.t === "polarizer" ? "#c8ff9f" : "#ff9ad5";
      cx.strokeStyle = col; cx.lineWidth = Math.max(3, S * 1.0); cx.lineCap = "round";
      if (o.t === "splitter" || o.t === "fibre") cx.setLineDash([S * 1.4, S * 0.9]);
      cx.shadowColor = col; cx.shadowBlur = 8;
      cx.beginPath(); cx.moveTo(sx(s[0]), sy(s[1])); cx.lineTo(sx(s[2]), sy(s[3])); cx.stroke();
      cx.shadowBlur = 0; cx.setLineDash([]);
      if (o.t === "polarizer") { cx.strokeStyle = col; cx.lineWidth = 1; const aa = o.a * D2R; cx.beginPath(); cx.moveTo(x - Math.cos(aa) * S * 3, y - Math.sin(aa) * S * 3); cx.lineTo(x + Math.cos(aa) * S * 3, y + Math.sin(aa) * S * 3); cx.stroke(); }
      if (o.t === "fibre") { cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, Math.max(3, S * 1.1), 0, TAU); cx.fill(); }
    } else if (o.t === "wall") {
      const s = segEnds(o);
      cx.strokeStyle = "#5a5f80"; cx.lineWidth = Math.max(5, S * 1.8); cx.lineCap = "butt";
      cx.beginPath(); cx.moveTo(sx(s[0]), sy(s[1])); cx.lineTo(sx(s[2]), sy(s[3])); cx.stroke();
      cx.strokeStyle = "#8b90b8"; cx.lineWidth = 1; cx.stroke();
    } else if (o.t === "filter") {
      const s = segEnds(o);
      cx.strokeStyle = css(o.c, 0.55); cx.lineWidth = Math.max(5, S * 1.6); cx.lineCap = "butt";
      cx.shadowColor = css(o.c); cx.shadowBlur = 10;
      cx.beginPath(); cx.moveTo(sx(s[0]), sy(s[1])); cx.lineTo(sx(s[2]), sy(s[3])); cx.stroke();
      cx.shadowBlur = 0;
      cx.strokeStyle = css(o.c); cx.lineWidth = 1.5; cx.setLineDash([4, 3]); cx.stroke(); cx.setLineDash([]);
    } else if (o.t === "portal") {
      const s = segEnds(o);
      const hue = (Math.min(i, o.link == null ? i : o.link) % 2) ? "#5dffd2" : "#c79bff";
      cx.save(); cx.strokeStyle = hue; cx.lineWidth = Math.max(4, S * 1.2); cx.lineCap = "round";
      cx.shadowColor = hue; cx.shadowBlur = 14;
      cx.setLineDash([S * 2, S * 1.2]); cx.lineDashOffset = -t * S * 4;
      cx.beginPath(); cx.moveTo(sx(s[0]), sy(s[1])); cx.lineTo(sx(s[2]), sy(s[3])); cx.stroke();
      cx.restore(); cx.setLineDash([]);
    } else if (o.t === "source") {
      cx.save(); cx.translate(x, y); cx.rotate(o.a * D2R);
      cx.fillStyle = "#3a3f70"; cx.strokeStyle = "#aab2f0"; cx.lineWidth = 1.5;
      cx.beginPath(); cx.roundRect ? cx.roundRect(-S * 5, -S * 3, S * 6, S * 6, 3) : cx.rect(-S * 5, -S * 3, S * 6, S * 6); cx.fill(); cx.stroke();
      cx.fillStyle = css(o.c || WHITE); cx.beginPath(); cx.arc(S * 1, 0, S * 1.4, 0, TAU); cx.fill();
      cx.restore();
      const gg = cx.createRadialGradient(x, y, 1, x, y, S * 6); gg.addColorStop(0, css(o.c || WHITE, 0.5)); gg.addColorStop(1, css(o.c || WHITE, 0));
      cx.fillStyle = gg; cx.beginPath(); cx.arc(x, y, S * 6, 0, TAU); cx.fill();
    } else if (o.t === "target") {
      const lit = traceRes && traceRes.hits[i] === o.c;
      const partial = traceRes && traceRes.hits[i] && !lit;
      const r = o.r * S;
      const gg = cx.createRadialGradient(x, y, 1, x, y, r * (lit ? 3 : 1.8));
      gg.addColorStop(0, css(lit ? traceRes.hits[i] : o.c, lit ? 0.9 : 0.25)); gg.addColorStop(1, css(o.c, 0));
      cx.fillStyle = gg; cx.beginPath(); cx.arc(x, y, r * (lit ? 3 : 1.8), 0, TAU); cx.fill();
      // crystal
      cx.save(); cx.translate(x, y); cx.rotate(Math.PI / 4 + (lit ? t * 0.4 : 0));
      cx.fillStyle = css(lit ? traceRes.hits[i] : o.c, lit ? 0.95 : 0.35);
      cx.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
      cx.restore();
      cx.strokeStyle = css(o.c); cx.lineWidth = Math.max(2, S * 0.5);
      cx.beginPath(); cx.arc(x, y, r * (1 + 0.06 * Math.sin(t * 3)), 0, TAU); cx.stroke();
      if (partial) { cx.strokeStyle = css(traceRes.hits[i], 0.8); cx.setLineDash([3, 3]); cx.beginPath(); cx.arc(x, y, r * 1.35, 0, TAU); cx.stroke(); cx.setLineDash([]); }
      if (lit) { cx.fillStyle = "#fff"; cx.font = "bold " + Math.max(9, S * 2.4) + "px system-ui"; cx.textAlign = "center"; cx.textBaseline = "middle"; }
    }
    // selection + rotate handle
    const sel = (mode === "editor" ? edSel : selected) === i;
    if (sel) {
      cx.strokeStyle = "#ffd86b"; cx.lineWidth = 1.5; cx.setLineDash([4, 4]);
      const rr = objRadius(o) * S + 6;
      cx.beginPath(); cx.arc(x, y, rr, 0, TAU); cx.stroke(); cx.setLineDash([]);
      if (o.rot && mode !== "editor") {
        const h = handlePos(o);
        cx.strokeStyle = "#ffd86b88"; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(sx(h.x), sy(h.y)); cx.stroke();
        cx.fillStyle = "#ffd86b"; cx.beginPath(); cx.arc(sx(h.x), sy(h.y), Math.max(9, S * 2.2), 0, TAU); cx.fill();
        cx.fillStyle = "#2a1a00"; cx.font = "bold " + Math.max(10, S * 2.4) + "px system-ui"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("⟳", sx(h.x), sy(h.y));
      }
    }
    if (i === hintObj) {
      cx.strokeStyle = "#ffd86b"; cx.lineWidth = 3;
      cx.beginPath(); cx.arc(x, y, (objRadius(o) + 4 + 2 * Math.sin(t * 5)) * S, 0, TAU); cx.stroke();
    }
    if ((o.m || o.rot) && mode === "play" && !sel) { cx.fillStyle = "#ffffff55"; cx.beginPath(); cx.arc(x, y, Math.max(1.5, S * 0.45), 0, TAU); cx.fill(); }
  });
  requestAnimationFrame(draw);
}
function objRadius(o) {
  if (o.t === "mirror" || o.t === "wall" || o.t === "filter" || o.t === "portal" || o.t === "splitter" || o.t === "polarizer" || o.t === "fibre" || o.t === "mover") return o.len / 2;
  if (o.t === "prism") return o.s / Math.sqrt(3);
  if (o.t === "lens") return o.h / 2;
  if (o.t === "target") return o.r;
  return 4;
}
function handlePos(o) { const rr = objRadius(o) + 7; const a = (o.a - 90) * D2R; return { x: o.x + Math.cos(a) * rr, y: o.y + Math.sin(a) * rr }; }

/* ---------------- input ---------------- */
let drag = null;
function cpos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function pickObj(x, y) {
  let best = -1, bd = Infinity;
  objs.forEach((o, i) => {
    if (!(o.m || o.rot || mode === "editor")) return;
    let d = Math.hypot(o.x - x, o.y - y);
    if (o.t === "mirror" || o.t === "filter" || o.t === "wall" || o.t === "portal" || o.t === "splitter" || o.t === "polarizer" || o.t === "fibre" || o.t === "mover") { const s = segEnds(o); d = distPtSeg(x, y, s[0], s[1], s[2], s[3]); }
    const tol = Math.max(4, 16 / view.s);
    if (d < tol + (o.t === "lens" || o.t === "prism" ? objRadius(o) * 0.6 : 1) && d < bd) { bd = d; best = i; }
  });
  return best;
}
cv.addEventListener("pointerdown", (e) => {
  if (!$("#menuScreen").hidden || !$("#levelsScreen").hidden) return;
  SFX.unlock();
  cv.setPointerCapture(e.pointerId);
  const p = cpos(e), x = wx(p.x), y = wy(p.y);
  if (mode === "editor" && !edTesting) { editorDown(x, y); return; }
  if (solved) return;
  // rotate handle
  if (selected >= 0 && objs[selected] && objs[selected].rot) {
    const h = handlePos(objs[selected]);
    if (Math.hypot(h.x - x, h.y - y) < Math.max(4, 18 / view.s)) {
      pushUndo();
      drag = { kind: "rot", i: selected, start: clone(objs[selected]), a0: Math.atan2(y - objs[selected].y, x - objs[selected].x) * 180 / Math.PI, oa: objs[selected].a, moved: false };
      return;
    }
  }
  const i = pickObj(x, y);
  if (i >= 0) {
    selected = i;
    const o = objs[i];
    if (o.m || mode === "test" && o.m) { pushUndo(); drag = { kind: "move", i, dx: o.x - x, dy: o.y - y, start: clone(o), moved: false }; }
    else drag = { kind: "tap", i };
    SFX.grab();
  } else { selected = -1; drag = null; }
  updateHud();
});
cv.addEventListener("pointermove", (e) => {
  if (mode === "editor" && !edTesting) { editorMove(e); return; }
  if (!drag) return;
  const p = cpos(e), x = wx(p.x), y = wy(p.y);
  const o = objs[drag.i];
  if (drag.kind === "move") {
    const nx = clamp(x + drag.dx, 3, BOUND.w - 3), ny = clamp(y + drag.dy, 3, BOUND.h - 3);
    if (Math.hypot(nx - drag.start.x, ny - drag.start.y) > 0.6) drag.moved = true;
    o.x = nx; o.y = ny; retrace();
  } else if (drag.kind === "rot") {
    const a = Math.atan2(y - o.y, x - o.x) * 180 / Math.PI;
    let na = drag.oa + (a - drag.a0);
    if (save.snap) na = Math.round(na / 5) * 5;
    na = ((na % 360) + 360) % 360;
    if (Math.abs(na - drag.oa) > 0.5) drag.moved = true;
    o.a = na; retrace();
  }
});
function pointerUp() {
  if (mode === "editor" && !edTesting) { edDrag = null; return; }
  if (drag && (drag.kind === "move" || drag.kind === "rot")) {
    if (drag.moved) { moves++; SFX.drop(); hintObj = -1; }
    else undoStack.pop();
    retrace(); updateHud();
  }
  drag = null;
}
cv.addEventListener("pointerup", pointerUp);
cv.addEventListener("pointercancel", pointerUp);
// mouse wheel rotates selected
cv.addEventListener("wheel", (e) => {
  if (selected < 0 || !objs[selected] || !objs[selected].rot || mode === "editor") return;
  e.preventDefault();
  pushUndo(); objs[selected].a = ((objs[selected].a + (e.deltaY > 0 ? 5 : -5)) % 360 + 360) % 360; moves++; retrace(); updateHud();
}, { passive: false });
function rotateSelected(d) {
  if (selected < 0 || !objs[selected] || !objs[selected].rot) return;
  pushUndo();
  objs[selected].a = ((objs[selected].a + d) % 360 + 360) % 360;
  moves++; hintObj = -1; SFX.drop(); retrace(); updateHud();
}
$$(".rb").forEach(b => b.addEventListener("click", () => rotateSelected(+b.dataset.rot)));

/* ---------------- hint ---------------- */
function useHint() {
  if (mode !== "play" || solved) return;
  if (!isPro() && hintsUsed >= 3) { openPaywall("You've used all 3 free hints for this level."); return; }
  hintsUsed++;
  SFX.hint();
  // find a movable piece that lies closest to an unlit target's vicinity or simply cycle through movable pieces
  const movable = objs.map((o, i) => i).filter(i => objs[i].m || objs[i].rot);
  if (!movable.length) { showHintBar("Nothing to move here.", 2500); return; }
  const unlit = objs.map((o, i) => i).filter(i => objs[i].t === "target" && traceRes.hits[i] !== objs[i].c);
  let best = movable[0], bd = Infinity;
  movable.forEach(i => { unlit.forEach(j => { const d = Math.hypot(objs[i].x - objs[j].x, objs[i].y - objs[j].y); if (d < bd) { bd = d; best = i; } }); });
  // cycle if same as last
  if (best === hintObj) { const k = movable.indexOf(best); best = movable[(k + 1) % movable.length]; }
  hintObj = best; selected = best;
  const o = objs[best];
  const nm = { mirror: "mirror", prism: "prism", lens: "lens", filter: "filter" }[o.t] || o.t;
  showHintBar((level.hint ? level.hint + " " : "") + "Try adjusting the highlighted " + nm + ".", 6000);
  updateHud();
}

/* ---------------- editor ---------------- */
const ED_TOOLS = [["select", "↖ Select"], ["source", "🔦 Source"], ["mirror", "╱ Mirror"], ["prism", "△ Prism"], ["lens+", "◗ Convex"], ["lens-", "◖ Concave"], ["filterR", "▮ Red filter"], ["filterG", "▮ Green filter"], ["filterB", "▮ Blue filter"], ["portal", "◎ Portal"], ["wall", "▬ Wall"], ["target", "◆ Target"], ["erase", "⌫ Erase"]];
function buildEditorTools() {
  const el = $("#edTools"); el.innerHTML = "";
  ED_TOOLS.forEach(([k, n]) => { const b = document.createElement("button"); b.type = "button"; b.className = "ed-tool" + (k === edTool ? " on" : ""); b.textContent = n; b.addEventListener("click", () => { edTool = k; buildEditorTools(); }); el.appendChild(b); });
}
function openEditor() {
  mode = "editor"; edTesting = false; edSel = -1;
  try { const raw = JSON.parse(localStorage.getItem(ED_KEY) || "null"); editorObjs = Array.isArray(raw) ? raw : null; } catch (e) { editorObjs = null; }
  if (!editorObjs) editorObjs = [SRC(10, 75, 0), PR(45, 75, 90), T(85, 75, G)];
  objs = editorObjs;
  stage.classList.add("editing"); $("#editorBar").hidden = false;
  buildEditorTools(); hideScreens(); $("#resultScreen").hidden = true;
  resize(); retrace(); updateHud();
  showHintBar("Sandbox: pick a tool and tap to place. Drag to move. Portals link in pairs.", 4500);
}
function saveEditor() { try { localStorage.setItem(ED_KEY, JSON.stringify(editorObjs)); } catch (e) { /* ignore */ } }
let edDrag = null;
function editorDown(x, y) {
  if (window.__prTool && mode === "editor") {
    const Xc = clamp(x, 3, 97), Yc = clamp(y, 3, 147);
    const o = window.__prEditorPlace && window.__prEditorPlace(window.__prTool, Xc, Yc);
    if (o) { objs.push(o); edSel = objs.length - 1; if (o.t === "fibre") { const fs = objs.map((q, i) => q.t === "fibre" ? i : -1).filter(i => i >= 0); fs.forEach(i => { objs[i].link = undefined; }); for (let k = 0; k + 1 < fs.length; k += 2) { objs[fs[k]].link = fs[k + 1]; objs[fs[k + 1]].link = fs[k]; } } saveEditor(); retrace(); }
    return;
  }
  if (edTool === "select") {
    const i = pickObj(x, y);
    edSel = i;
    if (i >= 0) edDrag = { i, dx: objs[i].x - x, dy: objs[i].y - y };
    return;
  }
  if (edTool === "erase") { const i = pickObj(x, y); if (i >= 0) deleteObj(i); return; }
  let o = null;
  const X = clamp(x, 3, 97), Y = clamp(y, 3, 147);
  if (edTool === "source") o = SRC(X, Y, 0);
  else if (edTool === "mirror") o = M(X, Y, 45);
  else if (edTool === "prism") o = PR(X, Y, 0);
  else if (edTool === "lens+") o = L(X, Y, 0, "convex");
  else if (edTool === "lens-") o = L(X, Y, 0, "concave");
  else if (edTool.startsWith("filter")) o = F(X, Y, 90, { filterR: R, filterG: G, filterB: B }[edTool]);
  else if (edTool === "portal") o = PO(X, Y, 90);
  else if (edTool === "wall") o = Object.assign(WALL(X, Y, 0, 20), { rot: true, m: true });
  else if (edTool === "target") o = T(X, Y, WHITE);
  else if (window.__prEditorPlace) o = window.__prEditorPlace(edTool, X, Y);
  if (o) { objs.push(o); edSel = objs.length - 1; relinkPortals(objs); SFX.grab(); saveEditor(); retrace(); }
}
function deleteObj(i) { objs.splice(i, 1); edSel = -1; relinkPortals(objs); saveEditor(); retrace(); }
function relinkPortals(list) {
  const ps = list.map((o, i) => o.t === "portal" ? i : -1).filter(i => i >= 0);
  ps.forEach(i => { list[i].link = undefined; });
  for (let k = 0; k + 1 < ps.length; k += 2) { list[ps[k]].link = ps[k + 1]; list[ps[k + 1]].link = ps[k]; }
}
function editorMove(e) {
  if (!edDrag) return;
  const p = cpos(e), x = wx(p.x), y = wy(p.y);
  const o = objs[edDrag.i]; if (!o) return;
  o.x = clamp(x + edDrag.dx, 3, 97); o.y = clamp(y + edDrag.dy, 3, 147);
  retrace();
}
cv.addEventListener("pointerup", () => { if (mode === "editor" && !edTesting && edDrag) { edDrag = null; saveEditor(); } });
$("#edRotate").addEventListener("click", () => { if (edSel < 0) { toast("Select an object first."); return; } const o = objs[edSel]; o.a = ((o.a + 15) % 360); saveEditor(); retrace(); });
$("#edColor").addEventListener("click", () => {
  if (edSel < 0) { toast("Select an object first."); return; }
  const o = objs[edSel];
  if (!["target", "filter", "source"].includes(o.t)) { toast("Only sources, filters and targets have colors."); return; }
  const order = o.t === "filter" ? [R, G, B, 3, 5, 6] : [WHITE, R, G, B, 3, 5, 6];
  o.c = order[(order.indexOf(o.c) + 1) % order.length];
  if (o.t === "source" && o.c !== WHITE && false) o.c = WHITE;
  saveEditor(); retrace(); toast(CNAME[o.c]);
});
$("#edDelete").addEventListener("click", () => { if (edSel < 0) { toast("Select an object first."); return; } deleteObj(edSel); });
$("#edClear").addEventListener("click", () => confirmBox("Clear the editor board?", () => { editorObjs = []; objs = editorObjs; edSel = -1; saveEditor(); retrace(); }));
$("#edTest").addEventListener("click", () => {
  if (!edTesting) {
    saveEditor();
    if (!editorObjs.some(o => o.t === "source") || !editorObjs.some(o => o.t === "target")) { toast("Add at least one source and one target."); return; }
    edTesting = true; mode = "test"; objs = clone(editorObjs); moves = 0; undoStack = []; selected = -1; solved = false;
    stage.classList.remove("editing"); $("#editorBar").hidden = true; resize(); retrace(); updateHud();
    showHintBar("Testing: solve it like a player. Tap 🗺? Use menu to return.", 3500);
  }
});
function exitTest() { edTesting = false; mode = "editor"; objs = editorObjs; selected = -1; stage.classList.add("editing"); $("#editorBar").hidden = false; resize(); retrace(); updateHud(); }
function encodeLevel(list) { return "PR1." + btoa(unescape(encodeURIComponent(JSON.stringify(list.map(o => { const c = Object.assign({}, o); for (const k in c) if (typeof c[k] === "number") c[k] = Math.round(c[k] * 10) / 10; return c; }))))).replace(/=+$/, ""); }
function decodeLevel(code) {
  code = code.trim();
  if (!code.startsWith("PR1.")) throw new Error("bad");
  let b = code.slice(4); while (b.length % 4) b += "=";
  const arr = JSON.parse(decodeURIComponent(escape(atob(b))));
  if (!Array.isArray(arr) || arr.length > 80) throw new Error("bad");
  arr.forEach(o => { if (!o || typeof o.t !== "string" || typeof o.x !== "number" || typeof o.y !== "number") throw new Error("bad"); if (typeof o.a !== "number") o.a = 0; });
  relinkPortals(arr);
  return arr;
}
$("#edExport").addEventListener("click", () => {
  $("#codeTitle").textContent = "Share your level";
  $("#codeHelp").textContent = "Copy this code and send it to a friend. They can load it with “Load code”.";
  $("#codeText").value = encodeLevel(editorObjs); $("#codeText").readOnly = true;
  $("#codeLoad").hidden = true; $("#codeCopy").hidden = false;
  $("#codeDialog").showModal();
});
$("#edImport").addEventListener("click", () => {
  $("#codeTitle").textContent = "Load a level code";
  $("#codeHelp").textContent = "Paste a PrismRay level code.";
  $("#codeText").value = ""; $("#codeText").readOnly = false;
  $("#codeLoad").hidden = false; $("#codeCopy").hidden = true;
  $("#codeDialog").showModal();
});
$("#codeCopy").addEventListener("click", async () => {
  const ta = $("#codeText");
  try { await navigator.clipboard.writeText(ta.value); toast("Code copied."); } catch (e) { ta.select(); try { document.execCommand("copy"); toast("Code copied."); } catch (e2) { toast("Select the code and copy it manually."); } }
});
$("#codeLoad").addEventListener("click", () => {
  try { editorObjs = decodeLevel($("#codeText").value); objs = editorObjs; edSel = -1; saveEditor(); retrace(); $("#codeDialog").close(); toast("Level loaded."); }
  catch (e) { toast("That code isn't valid."); }
});
$("#edExit").addEventListener("click", () => { saveEditor(); showMenu(); });

/* ---------------- menus ---------------- */
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
function showMenu() {
  mode = "menu"; edTesting = false;
  stage.classList.remove("editing"); $("#editorBar").hidden = true; $("#rotatePad").hidden = true;
  $("#menuScreen").hidden = false; $("#levelsScreen").hidden = true; $("#resultScreen").hidden = true;
  objs = []; traceRes = null; $("#targetStrip").innerHTML = "";
  $("#menuProgress").textContent = "★ " + totalStars() + " / " + LEVELS.length * 3 + " · Levels solved " + Object.keys(save.stars).length + "/" + LEVELS.length;
  $("#playBtn").textContent = Object.keys(save.stars).length ? "▶ Continue · Level " + Math.min(save.last, save.unlocked) : "▶ Play";
  $("#lvlName").textContent = "PrismRay"; $("#lvlSub").textContent = "Light-bending puzzle";
}
function renderLevels() {
  const list = $("#chapterList"); list.innerHTML = "";
  CHAPTERS.forEach((c, ci) => {
    const sec = document.createElement("div"); sec.className = "sector";
    const ids = LEVELS.map((_, i) => i).filter(i => chapterOf(i) === ci);
    const st = ids.reduce((a, i) => a + (save.stars[i] || 0), 0);
    sec.innerHTML = "<h3><span>" + c.name + "</span><span>★ " + st + "/" + ids.length * 3 + "</span></h3>";
    const grid = document.createElement("div"); grid.className = "lvl-grid";
    ids.forEach(i => {
      const locked = isLocked(i), proLock = i >= FREE_LEVELS && !isPro();
      const b = document.createElement("button"); b.type = "button";
      b.className = "lvl-tile" + (locked ? " locked" : "") + (i === levelIdx && mode === "play" ? " current" : "");
      const stars = save.stars[i] || 0;
      b.innerHTML = '<div class="n">' + (locked ? (proLock ? "✦" : "🔒") : i + 1) + '</div><div class="nm">' + LEVELS[i].name + '</div><div class="st">' + (locked ? "" : "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars)) + "</div>";
      b.addEventListener("click", () => {
        SFX.click();
        if (proLock) { openPaywall(c.name + " is part of PrismRay Pro."); return; }
        if (locked) { toast("Solve the previous level to unlock this one."); return; }
        loadLevel(i);
      });
      grid.appendChild(b);
    });
    sec.appendChild(grid); list.appendChild(sec);
  });
  $("#totalStars").textContent = "★ " + totalStars() + "/" + LEVELS.length * 3;
}
function openLevels() { renderLevels(); $("#menuScreen").hidden = true; $("#levelsScreen").hidden = false; $("#resultScreen").hidden = true; }

/* ---------------- toast / dialogs ---------------- */
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800); }
$$("[data-close-dialog]").forEach(b => b.addEventListener("click", () => $("#" + b.dataset.closeDialog).close()));
$$("dialog.modal").forEach(d => d.addEventListener("click", (e) => { if (e.target === d && d.id !== "confirmDialog") d.close(); }));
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
  requestAnimationFrame(() => { resize(); });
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
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier"); }));

/* ---------------- buttons ---------------- */
$("#menuBtn").addEventListener("click", () => {
  SFX.click();
  if (mode === "test") { exitTest(); return; }
  if (mode === "editor") { saveEditor(); showMenu(); return; }
  if (!$("#levelsScreen").hidden) { showMenu(); return; }
  if ($("#menuScreen").hidden) showMenu(); else openLevels();
});
$("#playBtn").addEventListener("click", () => { SFX.unlock(); const i = Math.min(save.last, save.unlocked) - 1; if (isLocked(i)) { openLevels(); return; } loadLevel(i); });
$("#levelsBtn").addEventListener("click", openLevels);
$("#levelsBtn2").addEventListener("click", () => { if (mode === "test") { exitTest(); return; } openLevels(); });
$("#editorBtn").addEventListener("click", () => { SFX.unlock(); openEditor(); });
$("#howBtn").addEventListener("click", () => $("#howDialog").showModal());
$("#settingsBtn").addEventListener("click", () => { $("#soundToggle").checked = save.sound; $("#snapToggle").checked = save.snap; $("#proPreviewToggle").checked = proPreview; $("#settingsDialog").showModal(); });
$("[data-close='levelsScreen']").addEventListener("click", showMenu);
$("#soundToggle").addEventListener("change", (e) => { save.sound = e.target.checked; persist(); });
$("#snapToggle").addEventListener("change", (e) => { save.snap = e.target.checked; persist(); });
$("#resetProgressBtn").addEventListener("click", () => confirmBox("Reset all stars and unlocked levels?", () => { const s = { sound: save.sound, snap: save.snap }; save = Object.assign(DEFAULTS(), s); persist(); toast("Progress reset."); }));
$("#undoBtn").addEventListener("click", undo);
$("#resetBtn").addEventListener("click", resetLevel);
$("#hintBtn").addEventListener("click", useHint);
$("#resRetry").addEventListener("click", resetLevel);
$("#resLevels").addEventListener("click", openLevels);
$("#resNext").addEventListener("click", () => {
  if (mode === "test") { exitTest(); return; }
  if (levelIdx >= LEVELS.length - 1) { showMenu(); return; }
  const n = levelIdx + 1;
  if (n >= FREE_LEVELS && !isPro()) { openLevels(); openPaywall("You've finished the free chapters! Unlock the rest with Pro."); return; }
  loadLevel(n);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "z" && (e.ctrlKey || e.metaKey)) undo();
  if (selected >= 0 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) rotateSelected(e.key === "ArrowLeft" ? -1 : 1);
});
window.addEventListener("resize", () => { resize(); });

window.JonidgeMonetization = {
  app: "prismray", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resize(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resize(); }
};
window.PrismRay = {
  loadLevel: (i) => loadLevel(i),
  levels: LEVELS.length,
  objects: () => objs,
  setObj: (i, props) => { Object.assign(objs[i], props); retrace(); },
  result: () => ({ solved, moves, hits: traceRes ? traceRes.hits : [], segs: traceRes ? traceRes.segs.length : 0 }),
  trace: (o) => trace(o),
  checkWin: (o) => { const r = trace(o); return checkWin(o, r.hits); },
  levelData: (i) => clone(LEVELS[i].objs),
  openEditor, encodeLevel, decodeLevel,
  mode: () => mode
};

window.__PRX = {
  LEVELS, CHAPTERS, get objs() { return objs; }, get mode() { return mode; }, get levelIdx() { return levelIdx; }, get solved() { return solved; },
  trace, checkWin, loadLevel, clone, isPro, openPaywall, toast, $, $$, save: () => save, persist, showMenu, renderLevels,
  setOpticsTime: (t) => { opticsTime = t; }, getOpticsTime: () => opticsTime, retrace, encodeLevel, decodeLevel, openEditor
};

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

/* ---------------- boot ---------------- */
setProPreview(proPreview);
resize();
showMenu();
requestAnimationFrame(draw);
})();
