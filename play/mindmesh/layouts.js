/* MindMesh layout engines — written from scratch, no dependencies.
 * Pure functions: they take plain node/edge arrays and return new positions.
 * Exposed as window.MindMeshLayouts (browser) or module.exports (node tests). */
(function (root) {
  "use strict";

  const byId = (nodes) => { const m = new Map(); nodes.forEach((n) => m.set(n.id, n)); return m; };
  const center = (n) => ({ x: n.x + n.w / 2, y: n.y + n.h / 2 });

  // Valid edges only (both endpoints exist, no self loops)
  function cleanEdges(nodes, edges) {
    const m = byId(nodes);
    return edges.filter((e) => e.from !== e.to && m.has(e.from) && m.has(e.to));
  }

  /* ------------------------------------------------------------------
   * Barnes–Hut quadtree for O(n log n) repulsion
   * ---------------------------------------------------------------- */
  function buildQuad(points, bounds) {
    const make = (x, y, size) => ({ x, y, size, mass: 0, cx: 0, cy: 0, body: null, kids: null });
    const root = make(bounds.x, bounds.y, bounds.size);
    function insert(q, p, depth) {
      if (depth > 40) { // coincident points: accumulate mass
        q.cx = (q.cx * q.mass + p.x) / (q.mass + 1); q.cy = (q.cy * q.mass + p.y) / (q.mass + 1); q.mass += 1; return;
      }
      if (q.mass === 0 && !q.kids) { q.body = p; q.mass = 1; q.cx = p.x; q.cy = p.y; return; }
      if (!q.kids) {
        const old = q.body; q.body = null;
        const h = q.size / 2;
        q.kids = [make(q.x, q.y, h), make(q.x + h, q.y, h), make(q.x, q.y + h, h), make(q.x + h, q.y + h, h)];
        if (old) insert(childFor(q, old), old, depth + 1);
      }
      q.cx = (q.cx * q.mass + p.x) / (q.mass + 1); q.cy = (q.cy * q.mass + p.y) / (q.mass + 1); q.mass += 1;
      insert(childFor(q, p), p, depth + 1);
    }
    function childFor(q, p) {
      const h = q.size / 2;
      const ix = p.x >= q.x + h ? 1 : 0, iy = p.y >= q.y + h ? 1 : 0;
      return q.kids[iy * 2 + ix];
    }
    points.forEach((p) => insert(root, p, 0));
    return root;
  }

  function repulsion(q, p, k, theta, out) {
    if (!q || q.mass === 0) return;
    if (q.body === p && q.mass === 1) return;
    let dx = p.x - q.cx, dy = p.y - q.cy;
    let d2 = dx * dx + dy * dy;
    if (!q.kids || q.size / Math.sqrt(d2 || 1e-9) < theta) {
      if (d2 < 1e-6) { dx = (Math.random() - 0.5) * 0.1; dy = (Math.random() - 0.5) * 0.1; d2 = dx * dx + dy * dy + 1e-6; }
      const d = Math.sqrt(d2);
      const f = (k * k * q.mass) / d; // FR repulsion
      out.fx += (dx / d) * f; out.fy += (dy / d) * f;
      return;
    }
    for (let i = 0; i < 4; i++) repulsion(q.kids[i], p, k, theta, out);
  }

  /* ------------------------------------------------------------------
   * Force-directed layout (Fruchterman–Reingold + Barnes–Hut)
   * Returns a stepper so the UI can animate the settling.
   * ---------------------------------------------------------------- */
  function forceDirected(nodes, edges, opts) {
    opts = opts || {};
    const E = cleanEdges(nodes, edges);
    const n = nodes.length;
    const bodies = nodes.map((nd, i) => {
      const c = center(nd);
      // jitter stacked nodes so they can separate
      return { id: nd.id, i, x: c.x + (Math.random() - 0.5) * 0.5, y: c.y + (Math.random() - 0.5) * 0.5, w: nd.w, h: nd.h, dx: 0, dy: 0, fx: 0, fy: 0, fixed: !!nd.pinned };
    });
    const idx = new Map(bodies.map((b) => [b.id, b]));
    const avgSize = n ? nodes.reduce((s, nd) => s + Math.max(nd.w, nd.h), 0) / n : 100;
    const k = opts.k || Math.max(140, avgSize * 1.15);
    const area = Math.max(1, n) * k * k * 4;
    const iterations = opts.iterations || Math.min(400, 120 + n * 2);
    let temp = opts.temperature || Math.sqrt(area) / 8;
    const cool = temp / (iterations + 1);
    let iter = 0;
    // connected components: disconnected clusters get gentle separation via gravity only
    function step(count) {
      for (let s = 0; s < (count || 1) && iter < iterations; s++, iter++) {
        if (!n) break;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, gx = 0, gy = 0;
        bodies.forEach((b) => { minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x); maxY = Math.max(maxY, b.y); gx += b.x; gy += b.y; });
        gx /= n; gy /= n;
        const size = Math.max(maxX - minX, maxY - minY, 1) + 10;
        const quad = buildQuad(bodies, { x: minX - 5, y: minY - 5, size });
        bodies.forEach((b) => { b.fx = 0; b.fy = 0; repulsion(quad, b, k, 0.8, b); b.dx = b.fx; b.dy = b.fy; });
        E.forEach((e) => {
          const a = idx.get(e.from), b = idx.get(e.to);
          let dx = a.x - b.x, dy = a.y - b.y;
          let d = Math.sqrt(dx * dx + dy * dy) || 0.01;
          // subtract node radii so big cards don't overlap their neighbours
          const ra = (a.w + a.h) / 4, rb = (b.w + b.h) / 4;
          const eff = Math.max(1, d - (ra + rb) * 0.6);
          const f = (eff * eff) / k;
          dx = (dx / d) * f; dy = (dy / d) * f;
          a.dx -= dx; a.dy -= dy; b.dx += dx; b.dy += dy;
        });
        bodies.forEach((b) => {
          // gravity toward centroid keeps components together
          // (scaled by k so distant, weakly-repelled nodes are still pulled back in)
          b.dx += (gx - b.x) * 0.06; b.dy += (gy - b.y) * 0.06;
          if (b.fixed) return;
          const d = Math.sqrt(b.dx * b.dx + b.dy * b.dy) || 1e-9;
          const lim = Math.min(d, temp);
          b.x += (b.dx / d) * lim; b.y += (b.dy / d) * lim;
        });
        separateOverlaps(bodies, 1);
        temp = Math.max(0.5, temp - cool);
      }
      return iter >= iterations;
    }
    function separateOverlaps(bs, passes) {
      const pad = 18;
      for (let p = 0; p < passes; p++) {
        for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
          const a = bs[i], b = bs[j];
          const ox = (a.w + b.w) / 2 + pad - Math.abs(a.x - b.x);
          const oy = (a.h + b.h) / 2 + pad - Math.abs(a.y - b.y);
          if (ox > 0 && oy > 0) {
            if (ox < oy) { const s = (a.x < b.x ? -1 : 1) * ox / 2; if (!a.fixed) a.x += s; if (!b.fixed) b.x -= s; }
            else { const s = (a.y < b.y ? -1 : 1) * oy / 2; if (!a.fixed) a.y += s; if (!b.fixed) b.y -= s; }
          }
        }
      }
    }
    function positions() {
      separateOverlaps(bodies, 6);
      const out = {};
      bodies.forEach((b) => { out[b.id] = { x: b.x - b.w / 2, y: b.y - b.h / 2 }; });
      return out;
    }
    return { step, positions, get done() { return iter >= iterations; }, get progress() { return iter / iterations; }, iterations };
  }

  /* ------------------------------------------------------------------
   * Spanning forest from a (possibly cyclic) graph.
   * Roots: nodes with no incoming edge; otherwise highest out-degree.
   * ---------------------------------------------------------------- */
  function spanningForest(nodes, edges, preferredRoot) {
    const E = cleanEdges(nodes, edges);
    const m = byId(nodes);
    const adj = new Map(nodes.map((n) => [n.id, []]));
    const indeg = new Map(nodes.map((n) => [n.id, 0]));
    const deg = new Map(nodes.map((n) => [n.id, 0]));
    E.forEach((e) => { adj.get(e.from).push(e.to); adj.get(e.to).push(e.from); indeg.set(e.to, indeg.get(e.to) + 1); deg.set(e.from, deg.get(e.from) + 1); deg.set(e.to, deg.get(e.to) + 1); });
    const order = new Map(nodes.map((n, i) => [n.id, i]));
    const visited = new Set();
    const trees = [];
    const candidates = nodes.slice().sort((a, b) => {
      if (preferredRoot) { if (a.id === preferredRoot) return -1; if (b.id === preferredRoot) return 1; }
      const ra = indeg.get(a.id) === 0 ? 1 : 0, rb = indeg.get(b.id) === 0 ? 1 : 0;
      if (ra !== rb) return rb - ra;
      if (deg.get(a.id) !== deg.get(b.id)) return deg.get(b.id) - deg.get(a.id);
      return order.get(a.id) - order.get(b.id);
    });
    // groups are containers, not tree members, unless they are the only nodes
    const isGroup = (id) => m.get(id).type === "group";
    candidates.forEach((root) => {
      if (visited.has(root.id)) return;
      if (isGroup(root.id) && nodes.some((n) => !isGroup(n.id) && !visited.has(n.id))) return;
      const parent = new Map(), children = new Map(nodes.map((n) => [n.id, []]));
      const queue = [root.id]; visited.add(root.id);
      const members = [];
      while (queue.length) {
        const id = queue.shift(); members.push(id);
        adj.get(id).forEach((nb) => {
          if (visited.has(nb) || isGroup(nb)) return;
          visited.add(nb); parent.set(nb, id); children.get(id).push(nb); queue.push(nb);
        });
      }
      trees.push({ root: root.id, parent, children, members });
    });
    // leftover groups become single-node trees
    nodes.forEach((n) => { if (!visited.has(n.id)) { visited.add(n.id); trees.push({ root: n.id, parent: new Map(), children: new Map([[n.id, []]]), members: [n.id] }); } });
    return trees;
  }

  /* ------------------------------------------------------------------
   * Radial mind-map layout: root at centre, subtrees in angular wedges
   * proportional to their leaf counts.
   * ---------------------------------------------------------------- */
  function radial(nodes, edges, opts) {
    opts = opts || {};
    const m = byId(nodes);
    const trees = spanningForest(nodes, edges, opts.root);
    const out = {};
    let offsetX = 0;
    trees.forEach((t) => {
      const leaves = new Map();
      const countLeaves = (id) => {
        const ch = t.children.get(id) || [];
        if (!ch.length) { leaves.set(id, 1); return 1; }
        let s = 0; ch.forEach((c) => { s += countLeaves(c); }); leaves.set(id, s); return s;
      };
      countLeaves(t.root);
      const depthR = [];
      const place = (id, depth, a0, a1, parentR) => {
        const nd = m.get(id);
        let r;
        if (depth === 0) r = 0;
        else {
          const prev = depthR[depth - 1] || 0;
          const need = prev + (depth === 1 ? 0 : 0) + Math.max(nd.w, 160) * 0.9 + 120;
          depthR[depth] = Math.max(depthR[depth] || 0, need);
          r = depthR[depth];
        }
        const ang = (a0 + a1) / 2;
        const cx = depth === 0 ? 0 : Math.cos(ang) * r;
        const cy = depth === 0 ? 0 : Math.sin(ang) * r;
        out[id] = { cx, cy, depth, ang };
        const ch = t.children.get(id) || [];
        if (!ch.length) return;
        const total = leaves.get(id);
        let a = depth === 0 ? -Math.PI / 2 : a0;
        ch.forEach((c) => {
          const span = (a1 - a0) * (leaves.get(c) / total);
          place(c, depth + 1, a, a + span, r);
          a += span;
        });
      };
      // First pass computes depth radii using max node extent per depth; do a dry run for ring spacing
      const maxExtent = new Map();
      const walk = (id, d) => { const nd = m.get(id); maxExtent.set(d, Math.max(maxExtent.get(d) || 0, Math.max(nd.w, nd.h))); (t.children.get(id) || []).forEach((c) => walk(c, d + 1)); };
      walk(t.root, 0);
      const ringR = [0];
      for (let d = 1; maxExtent.has(d); d++) {
        const gap = d === 1 ? 90 : 70;
        ringR[d] = ringR[d - 1] + (maxExtent.get(d - 1) || 100) / 2 + (maxExtent.get(d) || 100) / 2 + gap + (d > 1 ? 40 : 0);
      }
      const place2 = (id, depth, a0, a1) => {
        const nd = m.get(id);
        const r = ringR[depth];
        const ang = (a0 + a1) / 2;
        const cx = depth === 0 ? 0 : Math.cos(ang) * r;
        const cy = depth === 0 ? 0 : Math.sin(ang) * r;
        out[id] = { x: cx - nd.w / 2 + offsetX, y: cy - nd.h / 2, ang, depth };
        const ch = t.children.get(id) || [];
        if (!ch.length) return;
        const total = leaves.get(id) || 1;
        // ensure wedges are wide enough at this radius for children: handled by leaf weighting
        let a = depth === 0 ? -Math.PI / 2 : a0;
        ch.forEach((c) => {
          const span = (a1 - a0) * ((leaves.get(c) || 1) / total);
          place2(c, depth + 1, a, a + span);
          a += span;
        });
      };
      // If a ring is crowded, scale ring radii outward
      let maxDepth = 0; maxExtent.forEach((_, d) => { maxDepth = Math.max(maxDepth, d); });
      for (let d = 1; d <= maxDepth; d++) {
        const count = t.members.filter((id) => { let dd = 0, cur = id; while (t.parent.has(cur)) { cur = t.parent.get(cur); dd++; } return dd === d; }).length;
        const widest = Math.max(...t.members.map((id) => m.get(id).h)) + 30;
        const need = (count * widest) / (2 * Math.PI);
        if (ringR[d] < need) { const delta = need - ringR[d]; for (let q = d; q <= maxDepth; q++) ringR[q] += delta; }
      }
      place2(t.root, 0, 0, Math.PI * 2);
      // shift next tree to the right
      let minX = Infinity, maxX = -Infinity;
      t.members.forEach((id) => { minX = Math.min(minX, out[id].x); maxX = Math.max(maxX, out[id].x + m.get(id).w); });
      const shift = offsetX - minX;
      t.members.forEach((id) => { out[id].x += shift; });
      offsetX += (maxX - minX) + shift + 160;
    });
    const res = {};
    Object.keys(out).forEach((id) => { res[id] = { x: out[id].x, y: out[id].y }; });
    return res;
  }

  /* ------------------------------------------------------------------
   * Hierarchical layout (Sugiyama-style):
   *  1. cycle removal (DFS back-edge reversal)
   *  2. layer assignment (longest path) + dummy nodes for long edges
   *  3. crossing reduction (median + adjacent transpose sweeps)
   *  4. coordinate assignment (priority median alignment, 4 sweeps)
   *  direction: "TB" (top-down) or "LR" (left-right)
   * ---------------------------------------------------------------- */
  function hierarchical(nodes, edges, opts) {
    opts = opts || {};
    const dir = opts.direction === "LR" ? "LR" : "TB";
    const m = byId(nodes);
    const real = nodes.filter((n) => n.type !== "group");
    const groups = nodes.filter((n) => n.type === "group");
    const ids = new Set(real.map((n) => n.id));
    const E = [];
    const seen = new Set();
    cleanEdges(nodes, edges).forEach((e) => {
      if (!ids.has(e.from) || !ids.has(e.to)) return;
      const key = e.from + ">" + e.to; if (seen.has(key)) return; seen.add(key);
      E.push({ from: e.from, to: e.to });
    });

    // 1. cycle removal
    const outAdj = new Map(real.map((n) => [n.id, []]));
    E.forEach((e) => outAdj.get(e.from).push(e));
    const state = new Map();
    const reversed = new Set();
    const dfs = (id) => {
      state.set(id, 1);
      outAdj.get(id).forEach((e) => {
        const s = state.get(e.to) || 0;
        if (s === 1) reversed.add(e);
        else if (s === 0) dfs(e.to);
      });
      state.set(id, 2);
    };
    real.forEach((n) => { if (!state.get(n.id)) dfs(n.id); });
    const dag = E.map((e) => reversed.has(e) ? { from: e.to, to: e.from } : { from: e.from, to: e.to });

    // 2. layer assignment: longest path from sources
    const layer = new Map(real.map((n) => [n.id, 0]));
    const inAdj = new Map(real.map((n) => [n.id, []]));
    const outD = new Map(real.map((n) => [n.id, []]));
    dag.forEach((e) => { inAdj.get(e.to).push(e.from); outD.get(e.from).push(e.to); });
    const indeg = new Map(real.map((n) => [n.id, inAdj.get(n.id).length]));
    const q = real.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
    const topo = [];
    while (q.length) {
      const id = q.shift(); topo.push(id);
      outD.get(id).forEach((t) => { layer.set(t, Math.max(layer.get(t), layer.get(id) + 1)); indeg.set(t, indeg.get(t) - 1); if (indeg.get(t) === 0) q.push(t); });
    }
    // pull leaves/isolated? keep longest-path layers (sources at top)

    // Build layered graph with dummies
    const L = []; // L[rank] = array of vertex ids in order
    const V = new Map(); // id -> {id, rank, w, h, dummy, real}
    const sizeOf = (n) => dir === "TB" ? { w: n.w, h: n.h } : { w: n.h, h: n.w }; // work in TB space; swap for LR
    real.forEach((n) => { const s = sizeOf(n); V.set(n.id, { id: n.id, rank: layer.get(n.id), w: s.w, h: s.h, dummy: false }); });
    const chains = []; // edges as chains of vertices
    let dummyCount = 0;
    dag.forEach((e) => {
      const a = layer.get(e.from), b = layer.get(e.to);
      const chain = [e.from];
      for (let r = a + 1; r < b; r++) {
        const id = "__d" + (dummyCount++);
        V.set(id, { id, rank: r, w: 12, h: 1, dummy: true });
        chain.push(id);
      }
      chain.push(e.to);
      chains.push(chain);
    });
    let maxRank = 0; V.forEach((v) => { maxRank = Math.max(maxRank, v.rank); });
    for (let r = 0; r <= maxRank; r++) L.push([]);
    // initial order: DFS order from sources for stability
    const placed = new Set();
    const visit = (id) => { if (placed.has(id)) return; placed.add(id); L[V.get(id).rank].push(id); outD.get(id).forEach(visit); };
    real.filter((n) => inAdj.get(n.id).length === 0).forEach((n) => visit(n.id));
    real.forEach((n) => visit(n.id));
    V.forEach((v) => { if (v.dummy) L[v.rank].push(v.id); });

    const up = new Map(), down = new Map();
    V.forEach((v) => { up.set(v.id, []); down.set(v.id, []); });
    chains.forEach((ch) => { for (let i = 0; i + 1 < ch.length; i++) { down.get(ch[i]).push(ch[i + 1]); up.get(ch[i + 1]).push(ch[i]); } });

    const posIndex = () => { const p = new Map(); L.forEach((row) => row.forEach((id, i) => p.set(id, i))); return p; };
    const crossings = () => {
      let total = 0;
      for (let r = 0; r + 1 < L.length; r++) {
        const p = posIndex();
        const pairs = [];
        L[r].forEach((id) => down.get(id).forEach((t) => pairs.push([p.get(id), p.get(t)])));
        for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
          if ((pairs[i][0] - pairs[j][0]) * (pairs[i][1] - pairs[j][1]) < 0) total++;
        }
      }
      return total;
    };
    const median = (id, neigh, p) => {
      const arr = neigh.get(id).map((x) => p.get(x)).sort((a, b) => a - b);
      if (!arr.length) return -1;
      const mid = Math.floor(arr.length / 2);
      if (arr.length % 2 === 1) return arr[mid];
      if (arr.length === 2) return (arr[0] + arr[1]) / 2;
      const left = arr[mid - 1] - arr[0], right = arr[arr.length - 1] - arr[mid];
      return (left + right) === 0 ? (arr[mid - 1] + arr[mid]) / 2 : (arr[mid - 1] * right + arr[mid] * left) / (left + right);
    };
    const snapshot = () => L.map((row) => row.slice());
    let best = snapshot(), bestC = crossings();
    for (let sweep = 0; sweep < 12; sweep++) {
      const downward = sweep % 2 === 0;
      const p = posIndex();
      if (downward) {
        for (let r = 1; r < L.length; r++) {
          const med = new Map(L[r].map((id) => [id, median(id, up, p)]));
          L[r] = stableSortMedian(L[r], med);
        }
      } else {
        for (let r = L.length - 2; r >= 0; r--) {
          const med = new Map(L[r].map((id) => [id, median(id, down, p)]));
          L[r] = stableSortMedian(L[r], med);
        }
      }
      transpose();
      const c = crossings();
      if (c < bestC) { bestC = c; best = snapshot(); }
      if (bestC === 0) break;
    }
    for (let r = 0; r < L.length; r++) L[r] = best[r];

    function stableSortMedian(row, med) {
      const fixed = row.map((id, i) => ({ id, i, m: med.get(id) }));
      // vertices with no neighbours keep their position
      const movable = fixed.filter((x) => x.m >= 0).sort((a, b) => a.m - b.m || a.i - b.i);
      const res = row.slice();
      let k = 0;
      fixed.forEach((x, i) => { if (x.m >= 0) res[i] = movable[k++].id; });
      return res;
    }
    function transpose() {
      let improved = true, guard = 0;
      while (improved && guard++ < 8) {
        improved = false;
        for (let r = 0; r < L.length; r++) {
          for (let i = 0; i + 1 < L[r].length; i++) {
            const a = L[r][i], b = L[r][i + 1];
            const before = localCross(r, a, b);
            L[r][i] = b; L[r][i + 1] = a;
            const after = localCross(r, b, a);
            if (after < before) improved = true; else { L[r][i] = a; L[r][i + 1] = b; }
          }
        }
      }
    }
    function localCross(r, a, b) {
      let c = 0;
      const p = posIndex();
      const count = (neighA, neighB) => {
        const A = neighA.map((x) => p.get(x)), B = neighB.map((x) => p.get(x));
        let s = 0; A.forEach((x) => B.forEach((y) => { if (x > y) s++; })); return s;
      };
      if (r > 0) c += count(up.get(a), up.get(b));
      if (r + 1 < L.length) c += count(down.get(a), down.get(b));
      return c;
    }

    // 4. coordinate assignment (horizontal positions in TB space)
    const nodeSep = opts.nodeSep || 40;
    const rankSep = opts.rankSep || 80;
    const X = new Map();
    // initial: pack left to right
    L.forEach((row) => { let x = 0; row.forEach((id) => { const v = V.get(id); X.set(id, x + v.w / 2); x += v.w + nodeSep; }); });
    const sep = (a, b) => (V.get(a).w + V.get(b).w) / 2 + (V.get(a).dummy && V.get(b).dummy ? nodeSep / 2 : nodeSep);
    function alignSweep(rowOrder, neigh) {
      rowOrder.forEach((r) => {
        const row = L[r];
        const desired = row.map((id) => {
          const ns = neigh.get(id).map((x) => X.get(x)).sort((a, b) => a - b);
          if (!ns.length) return X.get(id);
          const mid = Math.floor(ns.length / 2);
          return ns.length % 2 ? ns[mid] : (ns[mid - 1] + ns[mid]) / 2;
        });
        // place greedily, then resolve by pushing; use left-to-right then right-to-left averaging
        const left = desired.slice();
        for (let i = 1; i < row.length; i++) left[i] = Math.max(left[i], left[i - 1] + sep(row[i - 1], row[i]));
        const right = desired.slice();
        for (let i = row.length - 2; i >= 0; i--) right[i] = Math.min(right[i], right[i + 1] - sep(row[i], row[i + 1]));
        row.forEach((id, i) => X.set(id, (left[i] + right[i]) / 2));
      });
    }
    const downRows = L.map((_, r) => r), upRows = downRows.slice().reverse();
    for (let s = 0; s < 6; s++) {
      if (s % 2 === 0) { alignSweep(downRows.slice(1), up); alignSweep(upRows.slice(1), down); }
      else { alignSweep(upRows.slice(0, -1), down); alignSweep(downRows.slice(0, -1), up); }
    }
    // straighten dummy chains (long edges become straight lines)
    chains.forEach((ch) => {
      if (ch.length < 3) return;
      const x0 = X.get(ch[0]), x1 = X.get(ch[ch.length - 1]);
      for (let i = 1; i + 1 < ch.length; i++) {
        const t = i / (ch.length - 1);
        const want = x0 + (x1 - x0) * t;
        // only move if it doesn't collide
        const r = V.get(ch[i]).rank, row = L[r], idx = row.indexOf(ch[i]);
        const prev = idx > 0 ? X.get(row[idx - 1]) + sep(row[idx - 1], ch[i]) : -Infinity;
        const next = idx + 1 < row.length ? X.get(row[idx + 1]) - sep(ch[i], row[idx + 1]) : Infinity;
        if (want >= prev && want <= next) X.set(ch[i], want);
      }
    });

    // rank positions
    const rankY = [];
    let y = 0;
    for (let r = 0; r <= maxRank; r++) {
      const hmax = Math.max(1, ...L[r].filter((id) => !V.get(id).dummy).map((id) => V.get(id).h));
      rankY[r] = { y, h: hmax };
      y += hmax + rankSep;
    }
    const res = {};
    real.forEach((n) => {
      const v = V.get(n.id);
      const cx = X.get(n.id);
      const cy = rankY[v.rank].y + rankY[v.rank].h / 2;
      if (dir === "TB") res[n.id] = { x: cx - n.w / 2, y: cy - n.h / 2 };
      else res[n.id] = { x: cy - n.w / 2, y: cx - n.h / 2 };
    });
    // park groups to the side
    if (groups.length) {
      let maxB = -Infinity, minA = Infinity;
      real.forEach((n) => { if (dir === "TB") { maxB = Math.max(maxB, res[n.id].x + n.w); minA = Math.min(minA, res[n.id].y); } else { maxB = Math.max(maxB, res[n.id].y + n.h); minA = Math.min(minA, res[n.id].x); } });
      let off = 0;
      groups.forEach((g) => {
        if (dir === "TB") { res[g.id] = { x: maxB + 80, y: minA + off }; off += g.h + 40; }
        else { res[g.id] = { x: minA + off, y: maxB + 80 }; off += g.w + 40; }
      });
    }
    // normalise to start near origin of original bounds (keep graph roughly where it was)
    return res;
  }

  /* ------------------------------------------------------------------
   * Grid tidy: arrange nodes on a compact grid ordered by reading order.
   * ---------------------------------------------------------------- */
  function gridTidy(nodes, opts) {
    opts = opts || {};
    const list = nodes.slice().sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : a.x - b.x));
    const cols = opts.cols || Math.max(1, Math.ceil(Math.sqrt(list.length)));
    const gapX = opts.gapX || 40, gapY = opts.gapY || 40;
    const originX = Math.min(...list.map((n) => n.x)), originY = Math.min(...list.map((n) => n.y));
    const colW = [], rowH = [];
    list.forEach((n, i) => { const c = i % cols, r = Math.floor(i / cols); colW[c] = Math.max(colW[c] || 0, n.w); rowH[r] = Math.max(rowH[r] || 0, n.h); });
    const colX = [originX], rowY = [originY];
    for (let c = 1; c < colW.length; c++) colX[c] = colX[c - 1] + colW[c - 1] + gapX;
    for (let r = 1; r < rowH.length; r++) rowY[r] = rowY[r - 1] + rowH[r - 1] + gapY;
    const res = {};
    list.forEach((n, i) => { const c = i % cols, r = Math.floor(i / cols); res[n.id] = { x: colX[c] + (colW[c] - n.w) / 2, y: rowY[r] }; });
    return res;
  }

  /* Align: mode in left|hcenter|right|top|vcenter|bottom */
  function align(nodes, mode) {
    const res = {};
    if (nodes.length < 2) return res;
    const L = Math.min(...nodes.map((n) => n.x)), R = Math.max(...nodes.map((n) => n.x + n.w));
    const T = Math.min(...nodes.map((n) => n.y)), B = Math.max(...nodes.map((n) => n.y + n.h));
    nodes.forEach((n) => {
      const p = { x: n.x, y: n.y };
      if (mode === "left") p.x = L;
      else if (mode === "right") p.x = R - n.w;
      else if (mode === "hcenter") p.x = (L + R) / 2 - n.w / 2;
      else if (mode === "top") p.y = T;
      else if (mode === "bottom") p.y = B - n.h;
      else if (mode === "vcenter") p.y = (T + B) / 2 - n.h / 2;
      res[n.id] = p;
    });
    return res;
  }

  /* Distribute with equal gaps: axis h|v */
  function distribute(nodes, axis) {
    const res = {};
    if (nodes.length < 3) return res;
    const horiz = axis === "h";
    const list = nodes.slice().sort((a, b) => horiz ? a.x - b.x : a.y - b.y);
    const start = horiz ? list[0].x : list[0].y;
    const end = horiz ? Math.max(...list.map((n) => n.x + n.w)) : Math.max(...list.map((n) => n.y + n.h));
    const total = list.reduce((s, n) => s + (horiz ? n.w : n.h), 0);
    const gap = (end - start - total) / (list.length - 1);
    let cur = start;
    list.forEach((n) => { res[n.id] = horiz ? { x: cur, y: n.y } : { x: n.x, y: cur }; cur += (horiz ? n.w : n.h) + gap; });
    return res;
  }

  const api = { packComponents, forceDirected, radial, hierarchical, gridTidy, align, distribute, spanningForest, buildQuad };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  /* ------------------------------------------------------------------
   * Pack disconnected components: keeps the largest connected component in place
   * and arranges every other component (including lone nodes) in tidy rows
   * directly below it, so the whole graph stays compact and readable.
   * pos: { id: { x, y } } top-left positions (falls back to node x/y).
   * Returns a new position map.
   * ---------------------------------------------------------------- */
  function packComponents(nodes, edges, pos, opts) {
    opts = opts || {};
    const gap = opts.gap || 60;
    const out = {};
    nodes.forEach((n) => { const p = pos && pos[n.id]; out[n.id] = { x: p ? p.x : n.x, y: p ? p.y : n.y }; });
    if (nodes.length < 2) return out;
    const ids = new Set(nodes.map((n) => n.id));
    const adj = new Map(nodes.map((n) => [n.id, []]));
    (edges || []).forEach((e) => { if (ids.has(e.from) && ids.has(e.to) && e.from !== e.to) { adj.get(e.from).push(e.to); adj.get(e.to).push(e.from); } });
    const seen = new Set(), comps = [];
    nodes.forEach((n) => {
      if (seen.has(n.id)) return;
      const comp = [], stack = [n.id];
      seen.add(n.id);
      while (stack.length) { const id = stack.pop(); comp.push(id); adj.get(id).forEach((m) => { if (!seen.has(m)) { seen.add(m); stack.push(m); } }); }
      comps.push(comp);
    });
    if (comps.length < 2) return out;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const box = (comp) => {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      comp.forEach((id) => { const n = byId.get(id), p = out[id]; x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y); x2 = Math.max(x2, p.x + (n.w || 100)); y2 = Math.max(y2, p.y + (n.h || 60)); });
      return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
    };
    comps.sort((a, b) => b.length - a.length);
    const main = box(comps[0]);
    const rowWidth = Math.max(main.w, 600);
    let cx = main.x1, cy = main.y2 + gap, rowH = 0;
    for (let c = 1; c < comps.length; c++) {
      const comp = comps[c], b = box(comp);
      if (cx > main.x1 && cx + b.w > main.x1 + rowWidth) { cx = main.x1; cy += rowH + gap / 2; rowH = 0; }
      const dx = cx - b.x1, dy = cy - b.y1;
      comp.forEach((id) => { out[id] = { x: out[id].x + dx, y: out[id].y + dy }; });
      cx += b.w + gap / 2;
      rowH = Math.max(rowH, b.h);
    }
    return out;
  }

  root.MindMeshLayouts = api;
})(typeof window !== "undefined" ? window : globalThis);
