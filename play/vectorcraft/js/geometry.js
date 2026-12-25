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

  root.VCGeom = { K, ident, mul, apply, invert, translate, rotate, scale, matStr, objMatrix, node, rectPath, ellipsePath, polygonPath, starPath, linePath, shapeToSubpaths, subpathsToD, flattenSubpath, subpathBounds, transformSubpaths, rdp, catmullRomToNodes, offsetPolygon, strokeOutline, r3 };
})(window);
