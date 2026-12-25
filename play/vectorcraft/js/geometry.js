/* VectorCraft — geometry helpers: matrices, shape-to-path conversion, Bezier math, smoothing, offsets */
(function (root) {
  "use strict";
  const K = 0.5522847498307936;
  const r3 = (v) => Math.round(v * 1000) / 1000;

  /* ---------- matrices [a b c d e f] ---------- */
  const ident = () => [1, 0, 0, 1, 0, 0];
  function mul(m, n) { // m then n? returns m * n (apply n first, then m)
    return [
      m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]
    ];
  }
  function apply(m, p) { return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] }; }
  function invert(m) {
    const det = m[0] * m[3] - m[1] * m[2];
    if (!det) return ident();
    return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
  }
  function translate(x, y) { return [1, 0, 0, 1, x, y]; }
  function rotate(deg) { const a = deg * Math.PI / 180; return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]; }
  function scale(sx, sy) { return [sx, 0, 0, sy, 0, 0]; }
  function matStr(m) { return "matrix(" + m.map(r3).join(" ") + ")"; }
  // object local matrix: translate(x,y) rotate(r) scale(sx,sy)
  function objMatrix(o) {
    let m = translate(o.x || 0, o.y || 0);
    if (o.r) m = mul(m, rotate(o.r));
    if ((o.sx !== undefined && o.sx !== 1) || (o.sy !== undefined && o.sy !== 1)) m = mul(m, scale(o.sx === undefined ? 1 : o.sx, o.sy === undefined ? 1 : o.sy));
    return m;
  }

  /* ---------- shape -> subpaths (local coordinates) ---------- */
  const node = (x, y, ix, iy, ox, oy, smooth) => ({ x, y, ix: ix === undefined ? x : ix, iy: iy === undefined ? y : iy, ox: ox === undefined ? x : ox, oy: oy === undefined ? y : oy, s: !!smooth });

  function rectPath(w, h, rx) {
    rx = Math.max(0, Math.min(rx || 0, Math.min(w, h) / 2));
    if (!rx) return [{ closed: true, nodes: [node(0, 0), node(w, 0), node(w, h), node(0, h)] }];
    const c = rx * K;
    return [{ closed: true, nodes: [
      node(rx, 0, rx, 0, rx, 0), node(w - rx, 0), node(w, rx, w, rx - c, w, rx), node(w, h - rx, w, h - rx, w, h - rx + c),
      node(w - rx, h), node(rx, h, rx + c, h, rx, h), node(0, h - rx, 0, h - rx + c, 0, h - rx), node(0, rx, 0, rx, 0, rx - c)
    ] }];
  }
  function ellipsePath(rx, ry) {
    const cx = rx, cy = ry, ox = rx * K, oy = ry * K;
    return [{ closed: true, nodes: [
      node(cx, 0, cx - ox, 0, cx + ox, 0, true),
      node(cx + rx, cy, cx + rx, cy - oy, cx + rx, cy + oy, true),
      node(cx, cy + ry, cx + ox, cy + ry, cx - ox, cy + ry, true),
      node(cx - rx, cy, cx - rx, cy + oy, cx - rx, cy - oy, true)
    ] }];
  }
  function polygonPath(sides, rx, ry) {
    const n = Math.max(3, Math.round(sides || 6));
    const nodes = [];
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; nodes.push(node(rx + rx * Math.cos(a), ry + ry * Math.sin(a))); }
    return [{ closed: true, nodes }];
  }
  function starPath(points, rx, ry, inner) {
    const n = Math.max(3, Math.round(points || 5));
    const k = Math.max(0.05, Math.min(0.95, inner === undefined ? 0.45 : inner));
    const nodes = [];
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n; const f = i % 2 ? k : 1; nodes.push(node(rx + rx * f * Math.cos(a), ry + ry * f * Math.sin(a))); }
    return [{ closed: true, nodes }];
  }
  function linePath(x2, y2) { return [{ closed: false, nodes: [node(0, 0), node(x2, y2)] }]; }

  function shapeToSubpaths(o) {
    switch (o.type) {
      case "rect": return rectPath(o.w, o.h, o.rx);
      case "ellipse": return ellipsePath(o.rx, o.ry);
      case "polygon": return polygonPath(o.sides, o.rx, o.ry);
      case "star": return starPath(o.points, o.rx, o.ry, o.inner);
      case "line": return linePath(o.x2, o.y2);
      case "path": return o.subpaths;
      default: return null;
    }
  }

  /* ---------- path serialization ---------- */
  function subpathsToD(subs) {
    let d = "";
    for (const sp of subs || []) {
      const ns = sp.nodes;
      if (!ns.length) continue;
      d += "M" + r3(ns[0].x) + " " + r3(ns[0].y);
      const seg = (a, b) => {
        const straight = a.ox === a.x && a.oy === a.y && b.ix === b.x && b.iy === b.y;
        if (straight) d += "L" + r3(b.x) + " " + r3(b.y);
        else d += "C" + r3(a.ox) + " " + r3(a.oy) + " " + r3(b.ix) + " " + r3(b.iy) + " " + r3(b.x) + " " + r3(b.y);
      };
      for (let i = 1; i < ns.length; i++) seg(ns[i - 1], ns[i]);
      if (sp.closed && ns.length > 1) { seg(ns[ns.length - 1], ns[0]); d += "Z"; }
    }
    return d;
  }

  /* ---------- Bezier sampling ---------- */
  function cubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y };
  }
  function flattenSubpath(sp, steps) {
    steps = steps || 16;
    const ns = sp.nodes, out = [];
    if (!ns.length) return out;
    out.push({ x: ns[0].x, y: ns[0].y });
    const count = sp.closed ? ns.length : ns.length - 1;
    for (let i = 0; i < count; i++) {
      const a = ns[i], b = ns[(i + 1) % ns.length];
      const straight = a.ox === a.x && a.oy === a.y && b.ix === b.x && b.iy === b.y;
      if (straight) out.push({ x: b.x, y: b.y });
      else for (let s = 1; s <= steps; s++) out.push(cubic({ x: a.x, y: a.y }, { x: a.ox, y: a.oy }, { x: b.ix, y: b.iy }, { x: b.x, y: b.y }, s / steps));
    }
    return out;
  }

  function subpathBounds(subs) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const sp of subs || []) for (const p of flattenSubpath(sp, 12)) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    if (x0 === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function transformSubpaths(subs, m) {
    return subs.map((sp) => ({ closed: sp.closed, nodes: sp.nodes.map((n) => {
      const p = apply(m, n), i = apply(m, { x: n.ix, y: n.iy }), o = apply(m, { x: n.ox, y: n.oy });
      return { x: p.x, y: p.y, ix: i.x, iy: i.y, ox: o.x, oy: o.y, s: n.s };
    }) }));
  }

  /* ---------- freehand smoothing ---------- */
  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let maxD = 0, idx = -1;
      const A = pts[a], B = pts[b];
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1e-9;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((pts[i].x - A.x) * dy - (pts[i].y - A.y) * dx) / len;
        if (d > maxD) { maxD = d; idx = i; }
      }
      if (maxD > eps && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }

  // Catmull-Rom through points -> cubic Bezier nodes
  function catmullRomToNodes(pts, closed) {
    const n = pts.length;
    if (n < 2) return pts.map((p) => node(p.x, p.y));
    const nodes = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const prev = i === 0 ? (closed ? pts[n - 1] : pts[0]) : pts[i - 1];
      const next = i === n - 1 ? (closed ? pts[0] : pts[n - 1]) : pts[i + 1];
      const tx = (next.x - prev.x) / 6, ty = (next.y - prev.y) / 6;
      const nd = node(p.x, p.y, p.x - tx, p.y - ty, p.x + tx, p.y + ty, true);
      if (!closed && i === 0) { nd.ix = p.x; nd.iy = p.y; }
      if (!closed && i === n - 1) { nd.ox = p.x; nd.oy = p.y; }
      nodes.push(nd);
    }
    return nodes;
  }

  /* ---------- offset / outline ---------- */
  function signedArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a / 2; }

  // Offset a polygon by distance d (positive = outward for the visible shape)
  function offsetPolygon(pts, d, closed) {
    let p = pts.slice();
    if (closed && p.length > 2 && Math.hypot(p[0].x - p[p.length - 1].x, p[0].y - p[p.length - 1].y) < 1e-6) p.pop();
    const n = p.length;
    if (n < 2) return p;
    // Ensure consistent orientation: for closed shapes make them clockwise in screen coords (positive area in y-down)
    let sign = 1;
    if (closed && signedArea(p) < 0) sign = -1;
    const normals = [];
    const segCount = closed ? n : n - 1;
    for (let i = 0; i < segCount; i++) {
      const a = p[i], b = p[(i + 1) % n];
      let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1e-9;
      dx /= l; dy /= l;
      // right-hand normal (outward for positive area)
      normals.push({ x: dy * sign, y: -dx * sign });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      let nPrev, nNext;
      if (closed) { nPrev = normals[(i - 1 + segCount) % segCount]; nNext = normals[i % segCount]; }
      else { nPrev = normals[Math.max(0, i - 1)]; nNext = normals[Math.min(segCount - 1, i)]; }
      let mx = nPrev.x + nNext.x, my = nPrev.y + nNext.y;
      const ml = Math.hypot(mx, my);
      if (ml < 1e-6) { mx = nNext.x; my = nNext.y; } else { mx /= ml; my /= ml; }
      const cos = mx * nNext.x + my * nNext.y;
      const miter = Math.min(4, 1 / Math.max(0.25, Math.abs(cos)));
      out.push({ x: p[i].x + mx * d * miter, y: p[i].y + my * d * miter });
    }
    return out;
  }

  function strokeOutline(pts, width, closed) {
    const hw = width / 2;
    if (closed) {
      const outer = offsetPolygon(pts, hw, true), inner = offsetPolygon(pts, -hw, true).reverse();
      return [{ closed: true, nodes: outer.map((p) => node(p.x, p.y)) }, { closed: true, nodes: inner.map((p) => node(p.x, p.y)) }];
    }
    const left = offsetPolygon(pts, hw, false), right = offsetPolygon(pts, -hw, false).reverse();
    return [{ closed: true, nodes: left.concat(right).map((p) => node(p.x, p.y)) }];
  }


  /* ---------- boolean path operations (union / subtract / intersect / exclude) ----------
   * Shapes are given as lists of rings (flattened polygons, any orientation).
   * Each shape is rasterised with the even-odd rule at high resolution, the boolean is
   * evaluated per sample, and the boundary is extracted with marching squares, linked into
   * closed loops, simplified (Douglas-Peucker) and returned as polygons.
   * ------------------------------------------------------------------------------------ */
  function ringArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a / 2; }

  function cleanRing(pts) {
    const out = [];
    for (const p of pts) {
      if (!isFinite(p.x) || !isFinite(p.y)) continue;
      const l = out[out.length - 1];
      if (l && Math.abs(l.x - p.x) < 1e-9 && Math.abs(l.y - p.y) < 1e-9) continue;
      out.push({ x: p.x, y: p.y });
    }
    while (out.length > 1 && Math.abs(out[0].x - out[out.length - 1].x) < 1e-9 && Math.abs(out[0].y - out[out.length - 1].y) < 1e-9) out.pop();
    return out;
  }

  function rasterShape(rings, ox, oy, scale, W, H) {
    const mask = new Uint8Array(W * H);
    const edges = [];
    for (const ring of rings) {
      const r = cleanRing(ring);
      if (r.length < 3) continue;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length];
        const y0 = (a.y - oy) * scale, y1 = (b.y - oy) * scale;
        if (y0 === y1) continue;
        edges.push([(a.x - ox) * scale, y0, (b.x - ox) * scale, y1]);
      }
    }
    const xs = [];
    for (let j = 0; j < H; j++) {
      const yc = j + 0.5;
      xs.length = 0;
      for (const e of edges) {
        const y0 = e[1], y1 = e[3];
        if ((yc >= y0 && yc < y1) || (yc >= y1 && yc < y0)) xs.push(e[0] + (yc - y0) * (e[2] - e[0]) / (y1 - y0));
      }
      if (xs.length < 2) continue;
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        let xa = Math.ceil(xs[k] - 0.5), xb = Math.floor(xs[k + 1] - 0.5);
        xa = Math.max(0, xa); xb = Math.min(W - 1, xb);
        for (let i = xa; i <= xb; i++) mask[j * W + i] = 1;
      }
    }
    return mask;
  }

  function combineMasks(a, b, op) {
    const out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = b[i];
      out[i] = op === "union" ? (x | y) : op === "intersect" ? (x & y) : op === "subtract" ? (x & (1 - y)) : (x ^ y);
    }
    return out;
  }

  // Marching squares on sample grid; returns closed loops in grid coordinates (sample centres at integers).
  function traceContours(mask, W, H) {
    const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : mask[j * W + i];
    const segs = []; // [x1, y1, x2, y2]
    for (let j = -1; j < H; j++) {
      for (let i = -1; i < W; i++) {
        const tl = at(i, j), tr = at(i + 1, j), br = at(i + 1, j + 1), bl = at(i, j + 1);
        const c = tl | (tr << 1) | (br << 2) | (bl << 3);
        if (c === 0 || c === 15) continue;
        const T = [i + 0.5, j], R = [i + 1, j + 0.5], B = [i + 0.5, j + 1], L = [i, j + 0.5];
        const add = (p, q) => segs.push([p[0], p[1], q[0], q[1]]);
        switch (c) {
          case 1: add(L, T); break;
          case 2: add(T, R); break;
          case 3: add(L, R); break;
          case 4: add(R, B); break;
          case 5: add(L, T); add(R, B); break;
          case 6: add(T, B); break;
          case 7: add(L, B); break;
          case 8: add(B, L); break;
          case 9: add(B, T); break;
          case 10: add(T, R); add(B, L); break;
          case 11: add(B, R); break;
          case 12: add(R, L); break;
          case 13: add(R, T); break;
          case 14: add(T, L); break;
        }
      }
    }
    const key = (x, y) => Math.round(x * 2) + "," + Math.round(y * 2);
    const startMap = new Map();
    segs.forEach((s, k) => { const kk = key(s[0], s[1]); if (!startMap.has(kk)) startMap.set(kk, []); startMap.get(kk).push(k); });
    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let k = 0; k < segs.length; k++) {
      if (used[k]) continue;
      const loop = [];
      let cur = k;
      let guard = 0;
      while (cur !== -1 && !used[cur] && guard++ < segs.length + 2) {
        used[cur] = 1;
        const s = segs[cur];
        loop.push({ x: s[0], y: s[1] });
        const kk = key(s[2], s[3]);
        const cands = (startMap.get(kk) || []).filter((n) => !used[n]);
        if (!cands.length) {
          // closed?
          cur = -1;
          break;
        }
        if (cands.length === 1) { cur = cands[0]; continue; }
        // saddle: prefer the candidate that keeps the filled side consistent (turn toward the previous direction)
        const dx = s[2] - s[0], dy = s[3] - s[1];
        let best = cands[0], bestScore = -Infinity;
        for (const n of cands) {
          const t = segs[n];
          const ex = t[2] - t[0], ey = t[3] - t[1];
          const cross = dx * ey - dy * ex;
          if (cross > bestScore) { bestScore = cross; best = n; }
        }
        cur = best;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return loops;
  }

  function removeCollinear(pts) {
    const n = pts.length;
    if (n < 3) return pts;
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
      if (Math.abs(cross) < 1e-9 && dot > 0) continue;
      out.push(b);
    }
    return out;
  }

  function rdpClosed(pts, eps) {
    if (pts.length <= 4) return pts;
    // split closed ring at two extreme points so RDP works on open chains
    let i0 = 0;
    for (let i = 1; i < pts.length; i++) if (pts[i].x < pts[i0].x || (pts[i].x === pts[i0].x && pts[i].y < pts[i0].y)) i0 = i;
    const rot = pts.slice(i0).concat(pts.slice(0, i0));
    let i1 = 0, far = -1;
    for (let i = 1; i < rot.length; i++) { const d = Math.hypot(rot[i].x - rot[0].x, rot[i].y - rot[0].y); if (d > far) { far = d; i1 = i; } }
    const a = rdp(rot.slice(0, i1 + 1), eps);
    const b = rdp(rot.slice(i1).concat([rot[0]]), eps);
    return a.slice(0, -1).concat(b.slice(0, -1));
  }

  /**
   * booleanOp(shapes, op)
   *  shapes: array of shapes; each shape is an array of rings [{x,y}...]
   *  op: "union" | "subtract" | "intersect" | "exclude"
   *  For subtract, shapes[0] is the target and every later shape is removed from it.
   *  Returns an array of rings in the same coordinate space.
   */
  function booleanOp(shapes, op, opts) {
    opts = opts || {};
    const clean = shapes.map((sh) => (sh || []).map(cleanRing).filter((r) => r.length >= 3)).filter((sh) => sh.length);
    if (!clean.length) return [];
    if (clean.length === 1 && op !== "subtract") {
      // nothing to combine: return the shape as is
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const sh of clean) for (const r of sh) for (const p of r) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const span = Math.max(x1 - x0, y1 - y0, 1e-6);
    const RES = opts.resolution || 1400;
    const scale = RES / span;
    const pad = 3;
    const ox = x0 - pad / scale, oy = y0 - pad / scale;
    const W = Math.ceil((x1 - x0) * scale) + pad * 2 + 1, H = Math.ceil((y1 - y0) * scale) + pad * 2 + 1;
    let acc = rasterShape(clean[0], ox, oy, scale, W, H);
    if (clean.length === 1) {
      if (op === "intersect") acc = new Uint8Array(W * H);
    }
    for (let s = 1; s < clean.length; s++) acc = combineMasks(acc, rasterShape(clean[s], ox, oy, scale, W, H), op);
    let any = false;
    for (let i = 0; i < acc.length; i++) if (acc[i]) { any = true; break; }
    if (!any) return [];
    const loops = traceContours(acc, W, H);
    const eps = opts.epsilon === undefined ? 0.6 : opts.epsilon; // in samples (~0.04% of span)
    const out = [];
    for (let lp of loops) {
      lp = removeCollinear(lp);
      lp = rdpClosed(lp, eps);
      lp = removeCollinear(lp);
      if (lp.length < 3) continue;
      const world = lp.map((p) => ({ x: ox + p.x / scale, y: oy + p.y / scale }));
      if (Math.abs(ringArea(world)) < (span * span) * 1e-7) continue;
      out.push(world);
    }
    return out;
  }

  root.VCGeom = { K, ident, mul, apply, invert, translate, rotate, scale, matStr, objMatrix, node, rectPath, ellipsePath, polygonPath, starPath, linePath, shapeToSubpaths, subpathsToD, flattenSubpath, subpathBounds, transformSubpaths, rdp, catmullRomToNodes, offsetPolygon, strokeOutline, booleanOp, ringArea, r3 };
})(window);
