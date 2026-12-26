/* MindMesh — infinite-canvas mind map, flowchart & visual knowledge studio.
 * Vanilla JS, no dependencies. Modules: markdown.js, layouts.js, templates.js. */
(function () {
  "use strict";

  const MD = window.MindMeshMarkdown;
  const LAY = window.MindMeshLayouts;
  const TPL = window.MindMeshTemplates;
  const $ = (id) => document.getElementById(id);
  const SVGNS = "http://www.w3.org/2000/svg";
  const uid = TPL.uid;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const KEY = "mindmesh.workspace.v1";
  const PRO_KEY = "mindmesh.proPreview.v1";
  const PREFS_KEY = "mindmesh.prefs.v1";
  const SLUG = "mindmesh";
  const FREE_BOARDS = 2;
  const FREE_NODES = 25;
  const MIN_ZOOM = 0.15, MAX_ZOOM = 3;
  const GRID = 20;
  const HISTORY_LIMIT = 100;
  const COLORS = ["", "#8b7cf6", "#2dd4bf", "#38bdf8", "#a3e635", "#f5b942", "#fb923c", "#f472b6", "#94a3b8"];
  const TYPE_NAMES = { idea: "Idea card", process: "Process", decision: "Decision", startend: "Start / End", data: "Data", note: "Note", group: "Group frame", metric: "Metric" };
  const STATUS_LABEL = { planned: "Planned", active: "In progress", review: "In review", done: "Done", blocked: "Blocked", good: "Strong" };

  // ------------------------------------------------------------------ state
  let ws = null;          // { version, boards:[{id,name,nodes,edges,view}], activeBoardId }
  let prefs = { grid: true, snap: true, guides: true, minimap: true, routing: "bezier", arrows: "single" };
  let proPreview = false;
  const sel = new Set();  // selected node ids
  let selEdge = null;
  let clipboard = null;
  const undoStack = [], redoStack = [];
  let spaceDown = false;
  let panTool = false;
  let search = { q: "", matches: [], index: -1, tag: null, color: null };
  let present = null; // { order:[ids], index, branch:false }
  let layoutAnim = null;
  const pointers = new Map();

  const isPro = () => !!proPreview;
  const board = () => ws.boards.find((b) => b.id === ws.activeBoardId) || ws.boards[0];
  const nodeById = (id) => board().nodes.find((n) => n.id === id);
  const edgeById = (id) => board().edges.find((e) => e.id === id);

  function defaultBoard(name, content) {
    const c = content || { nodes: [], edges: [] };
    return { id: uid("b"), name: name || "Untitled board", nodes: c.nodes, edges: c.edges, view: null };
  }

  function loadAll() {
    try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
    try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || "{}")); } catch (e) {}
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && Array.isArray(raw.boards) && raw.boards.length) ws = raw;
    } catch (e) { ws = null; }
    if (!ws) {
      const b = defaultBoard("Study Concept Map", TPL.templates[1].build());
      ws = { version: 1, boards: [b], activeBoardId: b.id };
    }
    ws.boards.forEach(sanitizeBoard);
    if (!ws.boards.some((b) => b.id === ws.activeBoardId)) ws.activeBoardId = ws.boards[0].id;
  }
  function sanitizeBoard(b) {
    b.nodes = Array.isArray(b.nodes) ? b.nodes : [];
    b.edges = Array.isArray(b.edges) ? b.edges : [];
    b.nodes.forEach((n) => {
      n.w = +n.w || 180; n.h = +n.h || 80; n.x = +n.x || 0; n.y = +n.y || 0;
      n.title = n.title == null ? "" : String(n.title); n.body = n.body == null ? "" : String(n.body);
      n.tags = Array.isArray(n.tags) ? n.tags : []; n.type = TYPE_NAMES[n.type] ? n.type : "idea";
      if (n.type === "group" && n.collapsed) { /* keep */ }
    });
    const ids = new Set(b.nodes.map((n) => n.id));
    b.edges = b.edges.filter((e) => ids.has(e.from) && ids.has(e.to));
    b.nodes.forEach((n) => { if (n.groupId && !ids.has(n.groupId)) n.groupId = null; });
  }
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 150);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    try {
      const b = board(); b.view = { x: view.x, y: view.y, k: view.k };
      localStorage.setItem(KEY, JSON.stringify(ws));
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) { toast("Could not save: storage is full"); }
  }

  // ------------------------------------------------------------------ history
  function snapshot() { return JSON.stringify({ nodes: board().nodes, edges: board().edges, name: board().name }); }
  function pushHistory(before) {
    const s = before || snapshot();
    if (undoStack.length && undoStack[undoStack.length - 1].snap === s && undoStack[undoStack.length - 1].board === board().id) return;
    undoStack.push({ board: board().id, snap: s });
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
  }
  function restoreSnap(entry) {
    const b = ws.boards.find((x) => x.id === entry.board);
    if (!b) return;
    if (b.id !== ws.activeBoardId) { ws.activeBoardId = b.id; sel.clear(); selEdge = null; }
    const d = JSON.parse(entry.snap);
    b.nodes = d.nodes; b.edges = d.edges; b.name = d.name;
    [...sel].forEach((id) => { if (!b.nodes.some((n) => n.id === id)) sel.delete(id); });
    if (selEdge && !b.edges.some((e) => e.id === selEdge)) selEdge = null;
    renderAll(); save();
  }
  function undo() {
    if (!undoStack.length) { toast("Nothing to undo"); return; }
    const e = undoStack.pop();
    const b = ws.boards.find((x) => x.id === e.board);
    if (b) redoStack.push({ board: b.id, snap: JSON.stringify({ nodes: b.nodes, edges: b.edges, name: b.name }) });
    restoreSnap(e); updateHistoryButtons();
  }
  function redo() {
    if (!redoStack.length) { toast("Nothing to redo"); return; }
    const e = redoStack.pop();
    const b = ws.boards.find((x) => x.id === e.board);
    if (b) undoStack.push({ board: b.id, snap: JSON.stringify({ nodes: b.nodes, edges: b.edges, name: b.name }) });
    restoreSnap(e); updateHistoryButtons();
  }
  function updateHistoryButtons() {
    $("undoBtn").style.opacity = undoStack.length ? "1" : ".45";
    $("redoBtn").style.opacity = redoStack.length ? "1" : ".45";
  }

  // ------------------------------------------------------------------ view transform
  const view = { x: 0, y: 0, k: 1 };
  const stage = () => $("stage");
  function stageRect() { return stage().getBoundingClientRect(); }
  function screenToWorld(sx, sy) { const r = stageRect(); return { x: (sx - r.left - view.x) / view.k, y: (sy - r.top - view.y) / view.k }; }
  function worldToScreen(wx, wy) { return { x: wx * view.k + view.x, y: wy * view.k + view.y }; }
  function applyView() {
    $("world").style.transform = "translate(" + view.x + "px," + view.y + "px) scale(" + view.k + ")";
    const gs = GRID * view.k;
    const st = stage();
    st.style.backgroundSize = gs + "px " + gs + "px";
    st.style.backgroundPosition = view.x + "px " + view.y + "px";
    st.classList.toggle("no-grid", !prefs.grid || gs < 6);
    $("zoomLabel").textContent = Math.round(view.k * 100) + "%";
    drawMinimap();
    save();
  }
  function zoomAt(k, sx, sy) {
    k = clamp(k, MIN_ZOOM, MAX_ZOOM);
    const r = stageRect();
    const px = sx == null ? r.width / 2 : sx - r.left;
    const py = sy == null ? r.height / 2 : sy - r.top;
    const wx = (px - view.x) / view.k, wy = (py - view.y) / view.k;
    view.k = k; view.x = px - wx * k; view.y = py - wy * k;
    applyView();
  }
  function boundsOf(nodes) {
    if (!nodes.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    nodes.forEach((n) => { const s = effSize(n); x1 = Math.min(x1, n.x); y1 = Math.min(y1, n.y); x2 = Math.max(x2, n.x + s.w); y2 = Math.max(y2, n.y + s.h); });
    return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
  }
  function fitBounds(b, maxK) {
    if (!b) return;
    const r = stageRect();
    const pad = 60;
    const bottomPad = 80;
    const k = clamp(Math.min((r.width - pad * 2) / Math.max(1, b.w), (r.height - pad - bottomPad) / Math.max(1, b.h)), MIN_ZOOM, maxK || 1.5);
    view.k = k;
    view.x = (r.width - b.w * k) / 2 - b.x1 * k;
    view.y = (r.height - bottomPad - b.h * k) / 2 + pad / 2 - b.y1 * k;
    applyView();
  }
  // On phones, keep the initial / default view readable: if fitting everything would shrink nodes below
  // legibility, focus on the main connected component at a readable zoom instead.
  const READABLE_ZOOM = 0.5;
  function mainComponentNodes() {
    const ns = visibleNodes().filter((n) => n.type !== "group");
    if (ns.length < 2) return ns;
    const ids = new Set(ns.map((n) => n.id));
    const adj = new Map(ns.map((n) => [n.id, []]));
    board().edges.forEach((e) => { if (ids.has(e.from) && ids.has(e.to)) { adj.get(e.from).push(e.to); adj.get(e.to).push(e.from); } });
    const seen = new Set(); let best = [];
    ns.forEach((n) => {
      if (seen.has(n.id)) return;
      const comp = [n.id]; seen.add(n.id);
      for (let i = 0; i < comp.length; i++) adj.get(comp[i]).forEach((m) => { if (!seen.has(m)) { seen.add(m); comp.push(m); } });
      if (comp.length > best.length) best = comp;
    });
    const set = new Set(best);
    return ns.filter((n) => set.has(n.id));
  }
  function fitZoomFor(b) {
    if (!b) return 1;
    const r = stageRect();
    return Math.min((r.width - 120) / Math.max(1, b.w), (r.height - 140) / Math.max(1, b.h));
  }
  function fitReadable() {
    const all = boundsOf(visibleNodes()) || boundsOf(board().nodes);
    if (!all) return;
    const small = Math.min(window.innerWidth, window.innerHeight) <= 900 && window.innerWidth <= 900;
    if (small && fitZoomFor(all) < READABLE_ZOOM) {
      const main = boundsOf(mainComponentNodes());
      if (main && fitZoomFor(main) > fitZoomFor(all)) {
        fitBounds(main);
        if (view.k < READABLE_ZOOM) { const cx = (main.x1 + main.x2) / 2, cy = (main.y1 + main.y2) / 2; const r = stageRect(); view.k = READABLE_ZOOM; view.x = r.width / 2 - cx * view.k; view.y = (r.height - 60) / 2 - cy * view.k; applyView(); }
        return;
      }
      fitBounds(all);
      if (view.k < READABLE_ZOOM) { const cx = (all.x1 + all.x2) / 2, cy = (all.y1 + all.y2) / 2; const r = stageRect(); view.k = READABLE_ZOOM; view.x = r.width / 2 - cx * view.k; view.y = (r.height - 60) / 2 - cy * view.k; applyView(); }
      return;
    }
    fitBounds(all);
  }
  function fitAll() { fitReadable(); }
  function zoomSelection() {
    const ns = board().nodes.filter((n) => sel.has(n.id));
    if (!ns.length) { toast("Select nodes to zoom to"); return; }
    fitBounds(boundsOf(ns), 2);
  }
  function centerOn(n, k) {
    const r = stageRect();
    const s = effSize(n);
    if (k) view.k = clamp(k, MIN_ZOOM, MAX_ZOOM);
    view.x = r.width / 2 - (n.x + s.w / 2) * view.k;
    view.y = (r.height - 60) / 2 - (n.y + s.h / 2) * view.k;
    applyView();
  }

  // ------------------------------------------------------------------ groups & visibility
  function effSize(n) {
    if (n.type === "group" && n.collapsed) return { w: Math.min(n.w, Math.max(180, n.w)), h: 44 };
    return { w: n.w, h: n.h };
  }
  function isHidden(n) {
    let g = n.groupId, guard = 0;
    while (g && guard++ < 20) {
      const grp = nodeById(g);
      if (!grp) return false;
      if (grp.collapsed) return true;
      g = grp.groupId;
    }
    return false;
  }
  function visibleNodes() { return board().nodes.filter((n) => !isHidden(n)); }
  function descendants(groupId) {
    const out = [];
    const walk = (gid) => board().nodes.forEach((n) => { if (n.groupId === gid) { out.push(n); if (n.type === "group") walk(n.id); } });
    walk(groupId);
    return out;
  }
  function groupDepth(n) { let d = 0, g = n.groupId; while (g && d < 20) { d++; const p = nodeById(g); g = p && p.groupId; } return d; }

  // ------------------------------------------------------------------ rendering
  const nodeEls = new Map();
  function renderAll() {
    renderNodes();
    renderEdges();
    renderSelectionUI();
    renderOutline();
    updateBoardLabel();
    updateStatus();
    applySearchFilter();
    applyPresentation();
    drawMinimap();
  }
  function renderNodes() {
    const layer = $("nodeLayer");
    layer.innerHTML = "";
    nodeEls.clear();
    const nodes = board().nodes.slice().sort((a, b) => (a.type === "group" ? 0 : 1) - (b.type === "group" ? 0 : 1) || groupDepth(a) - groupDepth(b));
    nodes.forEach((n) => {
      const el = buildNodeEl(n);
      layer.appendChild(el);
      nodeEls.set(n.id, el);
    });
    updateNodeVisibility();
  }
  function updateNodeVisibility() {
    board().nodes.forEach((n) => { const el = nodeEls.get(n.id); if (el) el.style.display = isHidden(n) ? "none" : ""; });
  }
  function buildNodeEl(n) {
    const el = document.createElement("div");
    el.className = "node t-" + n.type + (n.collapsed && n.type === "group" ? " collapsed" : "");
    el.dataset.id = n.id;
    positionEl(el, n);
    if (n.color) el.style.setProperty("--nc", n.color);
    if (n.color && n.type !== "group" && n.type !== "note" && n.type !== "idea") el.style.borderColor = n.color;
    if (n.color && (n.type === "decision" || n.type === "data")) el.style.borderColor = "transparent";
    const inner = document.createElement("div");
    inner.className = "node-inner";
    if (n.type === "decision" || n.type === "data") {
      const svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("class", "shape"); svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none");
      const poly = document.createElementNS(SVGNS, "polygon");
      poly.setAttribute("points", n.type === "decision" ? "50,1 99,50 50,99 1,50" : "14,1 99,1 86,99 1,99");
      poly.setAttribute("fill", n.color ? mixColor(n.color, 0.22) : "#1c2138");
      poly.setAttribute("stroke", n.color || "#343b63"); poly.setAttribute("stroke-width", "1.6"); poly.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(poly); el.appendChild(svg);
    }
    if (n.type === "group") {
      const t = document.createElement("div"); t.className = "n-title";
      const cb = document.createElement("button"); cb.type = "button"; cb.className = "g-collapse"; cb.textContent = n.collapsed ? "▸" : "▾";
      cb.setAttribute("aria-label", n.collapsed ? "Expand group" : "Collapse group"); cb.dataset.collapse = n.id;
      t.appendChild(cb);
      const s = document.createElement("span"); s.textContent = n.title || "Group"; t.appendChild(s);
      if (n.collapsed) { const c = document.createElement("small"); c.className = "muted"; c.textContent = " (" + descendants(n.id).length + ")"; t.appendChild(c); }
      inner.appendChild(t);
    } else if (n.type === "metric") {
      const t = document.createElement("div"); t.className = "n-title"; t.textContent = n.title || "Metric"; inner.appendChild(t);
      const row = document.createElement("div"); row.className = "metric-row";
      const pct = clamp(Math.round(+n.progress || 0), 0, 100);
      row.innerHTML = '<span class="status-badge s-' + MD.esc(n.status || "planned") + '">' + MD.esc(STATUS_LABEL[n.status] || "Planned") + '</span><b>' + pct + "%</b>";
      inner.appendChild(row);
      const bar = document.createElement("div"); bar.className = "metric-bar"; bar.innerHTML = '<i style="width:' + pct + '%"></i>'; inner.appendChild(bar);
    } else {
      const t = document.createElement("div"); t.className = "n-title"; t.textContent = n.title || ""; inner.appendChild(t);
      if (n.body && n.type !== "process" && n.type !== "startend" && n.type !== "decision" && n.type !== "data") {
        const b = document.createElement("div"); b.className = "n-body"; b.innerHTML = MD.render(n.body); inner.appendChild(b);
      } else if (n.body) {
        const b = document.createElement("div"); b.className = "n-body"; b.textContent = MD.plain(n.body); inner.appendChild(b);
      }
      if (n.tags && n.tags.length && (n.type === "idea" || n.type === "note")) {
        const tg = document.createElement("div"); tg.className = "n-tags";
        n.tags.slice(0, 4).forEach((x) => { const s = document.createElement("span"); s.className = "n-tag"; s.textContent = "#" + x; tg.appendChild(s); });
        inner.appendChild(tg);
      }
    }
    el.appendChild(inner);
    if (n.type !== "group" || !n.collapsed) {
      ["n", "e", "s", "w"].forEach((p) => { const h = document.createElement("div"); h.className = "port p-" + p; h.dataset.port = p; h.dataset.node = n.id; el.appendChild(h); });
    }
    const rz = document.createElement("div"); rz.className = "resize"; rz.dataset.resize = n.id; el.appendChild(rz);
    if (sel.has(n.id)) el.classList.add("selected");
    return el;
  }
  function positionEl(el, n) {
    const s = effSize(n);
    el.style.left = n.x + "px"; el.style.top = n.y + "px"; el.style.width = s.w + "px"; el.style.height = s.h + "px";
  }
  function mixColor(hex, amt) {
    const c = hex.replace("#", "");
    const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
    const base = [28, 33, 56];
    const m = (v, i) => Math.round(base[i] + (v - base[i]) * amt);
    return "rgb(" + m(r, 0) + "," + m(g, 1) + "," + m(b, 2) + ")";
  }
  function refreshNode(n) {
    const old = nodeEls.get(n.id);
    if (!old) return renderNodes();
    const el = buildNodeEl(n);
    old.replaceWith(el); nodeEls.set(n.id, el);
    applySearchFilter(); applyPresentation();
  }

  // ---- geometry for connectors
  function portPoint(n, port) {
    const s = effSize(n);
    switch (port) {
      case "n": return { x: n.x + s.w / 2, y: n.y, nx: 0, ny: -1 };
      case "s": return { x: n.x + s.w / 2, y: n.y + s.h, nx: 0, ny: 1 };
      case "e": return { x: n.x + s.w, y: n.y + s.h / 2, nx: 1, ny: 0 };
      case "w": return { x: n.x, y: n.y + s.h / 2, nx: -1, ny: 0 };
    }
  }
  function autoPorts(a, b) {
    const sa = effSize(a), sb = effSize(b);
    const dx = (b.x + sb.w / 2) - (a.x + sa.w / 2), dy = (b.y + sb.h / 2) - (a.y + sa.h / 2);
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? ["e", "w"] : ["w", "e"];
    return dy > 0 ? ["s", "n"] : ["n", "s"];
  }
  function edgeGeometry(e, a, b) {
    const ap = autoPorts(a, b);
    const fp = e.fromPort && e.fromPort !== "auto" ? e.fromPort : ap[0];
    const tp = e.toPort && e.toPort !== "auto" ? e.toPort : ap[1];
    const p1 = portPoint(a, fp), p2 = portPoint(b, tp);
    const routing = e.routing || "bezier";
    let d, mid;
    if (routing === "straight") {
      d = "M" + p1.x + "," + p1.y + " L" + p2.x + "," + p2.y;
      mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    } else if (routing === "ortho") {
      const pts = orthoPoints(p1, p2);
      d = pts.map((p, i) => (i ? "L" : "M") + p.x + "," + p.y).join(" ");
      mid = polylineMid(pts);
    } else {
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const c = clamp(dist * 0.45, 30, 180);
      const c1 = { x: p1.x + p1.nx * c, y: p1.y + p1.ny * c }, c2 = { x: p2.x + p2.nx * c, y: p2.y + p2.ny * c };
      d = "M" + p1.x + "," + p1.y + " C" + c1.x + "," + c1.y + " " + c2.x + "," + c2.y + " " + p2.x + "," + p2.y;
      mid = { x: 0.125 * p1.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * p2.x, y: 0.125 * p1.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * p2.y };
    }
    return { d, mid, p1, p2 };
  }
  function orthoPoints(p1, p2) {
    const o = 22;
    const a = { x: p1.x + p1.nx * o, y: p1.y + p1.ny * o };
    const b = { x: p2.x + p2.nx * o, y: p2.y + p2.ny * o };
    const h1 = p1.nx !== 0, h2 = p2.nx !== 0;
    const pts = [p1, a];
    if (h1 && h2) {
      const sameDir = p1.nx === p2.nx;
      const between = p1.nx > 0 ? (a.x <= b.x) : (a.x >= b.x);
      if (!sameDir && between) { const mx = (a.x + b.x) / 2; pts.push({ x: mx, y: a.y }, { x: mx, y: b.y }); }
      else { const mx = sameDir ? (p1.nx > 0 ? Math.max(a.x, b.x) : Math.min(a.x, b.x)) : (p1.nx > 0 ? Math.max(a.x, b.x) + 20 : Math.min(a.x, b.x) - 20); pts.push({ x: mx, y: a.y }, { x: mx, y: b.y }); }
    } else if (!h1 && !h2) {
      const sameDir = p1.ny === p2.ny;
      const between = p1.ny > 0 ? (a.y <= b.y) : (a.y >= b.y);
      if (!sameDir && between) { const my = (a.y + b.y) / 2; pts.push({ x: a.x, y: my }, { x: b.x, y: my }); }
      else { const my = sameDir ? (p1.ny > 0 ? Math.max(a.y, b.y) : Math.min(a.y, b.y)) : (p1.ny > 0 ? Math.max(a.y, b.y) + 20 : Math.min(a.y, b.y) - 20); pts.push({ x: a.x, y: my }, { x: b.x, y: my }); }
    } else if (h1 && !h2) {
      pts.push({ x: b.x, y: a.y });
    } else {
      pts.push({ x: a.x, y: b.y });
    }
    pts.push(b, p2);
    return pts;
  }
  function polylineMid(pts) {
    let total = 0; const segs = [];
    for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); segs.push(l); total += l; }
    let half = total / 2;
    for (let i = 0; i < segs.length; i++) {
      if (half <= segs[i] || i === segs.length - 1) { const t = segs[i] ? half / segs[i] : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }; }
      half -= segs[i];
    }
    return pts[0];
  }

  const markerCache = new Set();
  function markerId(color, start) {
    const key = (start ? "s" : "e") + color.replace(/[^a-z0-9]/gi, "");
    if (!markerCache.has(key)) {
      markerCache.add(key);
      const m = document.createElementNS(SVGNS, "marker");
      m.setAttribute("id", "mk-" + key);
      m.setAttribute("viewBox", "0 0 10 10"); m.setAttribute("refX", start ? "1" : "9"); m.setAttribute("refY", "5");
      m.setAttribute("markerWidth", "7"); m.setAttribute("markerHeight", "7"); m.setAttribute("orient", "auto-start-reverse");
      m.setAttribute("markerUnits", "strokeWidth");
      const p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", start ? "M 10 0 L 0 5 L 10 10 z" : "M 0 0 L 10 5 L 0 10 z");
      p.setAttribute("fill", color);
      m.appendChild(p); $("edgeDefs").appendChild(m);
    }
    return "url(#mk-" + key + ")";
  }

  function renderEdges() {
    const g = $("edgeGroup");
    g.innerHTML = "";
    const hiddenCache = new Map();
    const hid = (n) => { if (!hiddenCache.has(n.id)) hiddenCache.set(n.id, isHidden(n)); return hiddenCache.get(n.id); };
    board().edges.forEach((e) => {
      const a = nodeById(e.from), b = nodeById(e.to);
      if (!a || !b || hid(a) || hid(b)) return;
      const geo = edgeGeometry(e, a, b);
      const color = e.color || "#8d95c4";
      const grp = document.createElementNS(SVGNS, "g");
      grp.dataset.edge = e.id;
      const path = document.createElementNS(SVGNS, "path");
      path.setAttribute("d", geo.d); path.setAttribute("class", "edge-path" + (selEdge === e.id ? " selected" : ""));
      path.setAttribute("stroke", selEdge === e.id ? "#8b7cf6" : color);
      if (e.dashed) path.setAttribute("stroke-dasharray", "7 6");
      const arrows = e.arrows || "single";
      if (arrows === "single" || arrows === "double") path.setAttribute("marker-end", markerId(selEdge === e.id ? "#8b7cf6" : color, false));
      if (arrows === "double") path.setAttribute("marker-start", markerId(selEdge === e.id ? "#8b7cf6" : color, true));
      const hit = document.createElementNS(SVGNS, "path");
      hit.setAttribute("d", geo.d); hit.setAttribute("class", "edge-hit"); hit.dataset.edge = e.id;
      grp.appendChild(path); grp.appendChild(hit);
      if (e.label) {
        const lg = document.createElementNS(SVGNS, "g"); lg.setAttribute("class", "edge-label"); lg.dataset.edge = e.id;
        const w = e.label.length * 6.6 + 14;
        const r = document.createElementNS(SVGNS, "rect");
        r.setAttribute("x", geo.mid.x - w / 2); r.setAttribute("y", geo.mid.y - 11); r.setAttribute("width", w); r.setAttribute("height", 22); r.setAttribute("rx", 6);
        const t = document.createElementNS(SVGNS, "text");
        t.setAttribute("x", geo.mid.x); t.setAttribute("y", geo.mid.y + 4); t.setAttribute("text-anchor", "middle"); t.textContent = e.label;
        lg.appendChild(r); lg.appendChild(t); grp.appendChild(lg);
      }
      if (present || searchActive()) {
        const dim = (present && present.dim && !(present.keep.has(e.from) && present.keep.has(e.to))) || (searchActive() && !(matchesNode(a) && matchesNode(b)));
        if (dim) grp.setAttribute("opacity", "0.12");
      }
      g.appendChild(grp);
    });
  }

  function renderSelectionUI() {
    nodeEls.forEach((el, id) => el.classList.toggle("selected", sel.has(id)));
    const bar = $("selBar");
    if (present) { bar.hidden = true; return; }
    if (sel.size >= 1 || selEdge) {
      bar.hidden = false;
      let html = "";
      if (selEdge) {
        html = '<button type="button" data-act="edge-label">Label</button><button type="button" data-act="style">Style</button><button type="button" data-act="delete">Delete</button>';
      } else {
        html = '<button type="button" data-act="edit">Edit</button>';
        if (sel.size === 1) html += '<button type="button" data-act="child">＋ Child</button>';
        html += '<button type="button" data-act="dup">Duplicate</button><button type="button" data-act="style">Style</button>';
        if (sel.size >= 2) html += '<button type="button" data-act="group">Group' + (isPro() ? "" : ' <span class="pro-badge">PRO</span>') + '</button><button type="button" data-act="align">Align</button>';
        html += '<button type="button" data-act="delete">Delete</button>';
      }
      bar.innerHTML = html;
    } else bar.hidden = true;
  }

  function updateBoardLabel() { $("boardName").textContent = board().name; document.title = "MindMesh · " + board().name; }
  function updateStatus() {
    const n = board().nodes.length;
    $("statusNodes").textContent = n + (n === 1 ? " node" : " nodes") + (isPro() ? "" : " / " + FREE_NODES) + " · " + board().edges.length + (board().edges.length === 1 ? " connector" : " connectors");
    $("statusPlan").textContent = isPro() ? "Pro preview" : "Free";
  }

  // ------------------------------------------------------------------ minimap
  let miniMap = null; // transform info
  function drawMinimap() {
    const wrap = $("minimapWrap");
    if (!prefs.minimap) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const cv = $("minimap");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = cv.clientWidth || 180, ch = cv.clientHeight || 120;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const r = stageRect();
    const vx1 = -view.x / view.k, vy1 = -view.y / view.k, vx2 = (r.width - view.x) / view.k, vy2 = (r.height - view.y) / view.k;
    const nb = boundsOf(board().nodes);
    let x1 = vx1, y1 = vy1, x2 = vx2, y2 = vy2;
    if (nb) { x1 = Math.min(x1, nb.x1); y1 = Math.min(y1, nb.y1); x2 = Math.max(x2, nb.x2); y2 = Math.max(y2, nb.y2); }
    const pad = 20;
    x1 -= pad; y1 -= pad; x2 += pad; y2 += pad;
    const s = Math.min(cw / Math.max(1, x2 - x1), ch / Math.max(1, y2 - y1));
    const ox = (cw - (x2 - x1) * s) / 2 - x1 * s, oy = (ch - (y2 - y1) * s) / 2 - y1 * s;
    miniMap = { s, ox, oy };
    board().nodes.forEach((n) => {
      if (isHidden(n)) return;
      const sz = effSize(n);
      ctx.fillStyle = n.type === "group" ? "rgba(139,124,246,.18)" : (n.color || "#6b73a8");
      ctx.fillRect(n.x * s + ox, n.y * s + oy, Math.max(2, sz.w * s), Math.max(2, sz.h * s));
    });
    ctx.strokeStyle = "#2dd4bf"; ctx.lineWidth = 1.5;
    ctx.strokeRect(vx1 * s + ox, vy1 * s + oy, (vx2 - vx1) * s, (vy2 - vy1) * s);
    ctx.fillStyle = "rgba(45,212,191,.10)";
    ctx.fillRect(vx1 * s + ox, vy1 * s + oy, (vx2 - vx1) * s, (vy2 - vy1) * s);
  }
  function minimapNavigate(ev) {
    if (!miniMap) return;
    const rect = $("minimap").getBoundingClientRect();
    const mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
    const wx = (mx - miniMap.ox) / miniMap.s, wy = (my - miniMap.oy) / miniMap.s;
    const r = stageRect();
    view.x = r.width / 2 - wx * view.k; view.y = r.height / 2 - wy * view.k;
    applyView();
  }

  // ------------------------------------------------------------------ toast / modals
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  }
  function openModal(id) { closePopovers(); $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }
  function closePopovers() { ["addMenu", "layoutMenu", "exportMenu", "boardMenu", "stylePanel"].forEach((id) => { $(id).hidden = true; }); }
  function placePopover(pop, anchor) {
    pop.hidden = false;
    const a = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = a.left + a.width / 2 - pw / 2;
    left = clamp(left, 8, window.innerWidth - pw - 8);
    let top = a.top - ph - 8;
    if (top < 8) top = Math.min(a.bottom + 8, window.innerHeight - ph - 8);
    pop.style.left = left + "px"; pop.style.top = Math.max(8, top) + "px";
  }

  // ------------------------------------------------------------------ gating
  function requirePro(reason) { if (isPro()) return true; openPaywall(reason); return false; }
  function canAddNodes(count) {
    if (isPro()) return true;
    if (board().nodes.length + count > FREE_NODES) { openPaywall("More than " + FREE_NODES + " nodes per board"); return false; }
    return true;
  }
  function canAddBoard() {
    if (isPro()) return true;
    if (ws.boards.length >= FREE_BOARDS) { openPaywall("More than " + FREE_BOARDS + " boards"); return false; }
    return true;
  }

  // ------------------------------------------------------------------ node creation & editing
  function viewportCenterWorld() {
    const r = stageRect();
    return { x: (r.width / 2 - view.x) / view.k, y: ((r.height - 60) / 2 - view.y) / view.k };
  }
  function snapVal(v) { return prefs.snap ? Math.round(v / GRID) * GRID : v; }
  function overlapsAny(n, x, y) {
    const pad = 12;
    const w = n.w || 200, h = n.h || 100;
    return board().nodes.some((o) => {
      if (o === n || o.type === "group" || isHidden(o)) return false;
      const s = effSize(o);
      return x < o.x + s.w + pad && x + w + pad > o.x && y < o.y + s.h + pad && y + h + pad > o.y;
    });
  }
  // Search candidate positions around the node's desired spot: rings of increasing radius, preferring right/below.
  function findFreeSpot(n, keepExact) {
    if (!overlapsAny(n, n.x, n.y)) return { x: n.x, y: n.y };
    const w = n.w || 200, h = n.h || 100;
    const stepX = w + 40, stepY = h + 40;
    const cx = n.x, cy = n.y;
    const dirs = [[1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1]];
    for (let ring = 1; ring < 60; ring++) {
      for (const [dx, dy] of dirs) {
        const x = cx + dx * stepX * ring, y = cy + dy * stepY * ring;
        if (!overlapsAny(n, x, y)) return { x, y };
      }
      // intermediate angles for dense boards
      for (let a = 0; a < 16; a++) {
        const ang = a * Math.PI / 8 + Math.PI / 16;
        const x = cx + Math.cos(ang) * stepX * ring, y = cy + Math.sin(ang) * stepY * ring;
        if (!overlapsAny(n, x, y)) return { x, y };
      }
    }
    void keepExact;
    return { x: cx + stepX, y: cy + stepY };
  }
  function addNode(type, at, extra) {
    if (type === "group" && !requirePro("Group frames")) return null;
    if (!canAddNodes(1)) return null;
    pushHistory();
    const size = TPL.SIZES[type] || [200, 100];
    let c = at || viewportCenterWorld();
    if (!at) {
      // Add-menu placement: start beside the selected node (or the viewport centre) and search for free space
      const anchorNode = sel.size === 1 ? nodeById([...sel][0]) : null;
      if (anchorNode && anchorNode.type !== "group") { const as = effSize(anchorNode); c = { x: anchorNode.x + as.w / 2, y: anchorNode.y + as.h / 2 }; }
      else if (!anchorNode && sel.size > 1) { const b = boundsOf(board().nodes.filter((o) => sel.has(o.id))); if (b) c = { x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 }; }
    }
    const n = TPL.makeNode(type, defaultTitle(type), snapVal(c.x - size[0] / 2), snapVal(c.y - size[1] / 2), extra || {});
    if (type === "metric") { n.progress = 25; n.status = "planned"; }
    if (type === "group") { n.w = 420; n.h = 300; n.x = snapVal(c.x - 210); n.y = snapVal(c.y - 150); n.color = "#8b7cf6"; adoptIntoGroup(n); }
    else n.groupId = groupAt(c.x, c.y, null);
    // never overlap an existing node: test full bounding boxes and spiral outwards through candidate spots
    const spot = findFreeSpot(n, !!at);
    n.x = snapVal(spot.x); n.y = snapVal(spot.y);
    if (overlapsAny(n, n.x, n.y)) { const again = findFreeSpot(n, false); n.x = again.x; n.y = again.y; }
    board().nodes.push(n);
    sel.clear(); sel.add(n.id); selEdge = null;
    renderAll(); save();
    return n;
  }
  function defaultTitle(type) {
    return { idea: "New idea", process: "Process", decision: "Decision?", startend: "Start", data: "Data", note: "Note", group: "Group", metric: "Progress" }[type] || "Node";
  }
  function groupAt(x, y, excludeId) {
    const groups = board().nodes.filter((g) => g.type === "group" && g.id !== excludeId && !g.collapsed && !isHidden(g));
    let best = null;
    groups.forEach((g) => { if (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) { if (!best || g.w * g.h < best.w * best.h) best = g; } });
    return best ? best.id : null;
  }
  function adoptIntoGroup(g) {
    board().nodes.forEach((n) => {
      if (n === g || n.groupId) return;
      const s = effSize(n);
      const cx = n.x + s.w / 2, cy = n.y + s.h / 2;
      if (cx >= g.x && cx <= g.x + g.w && cy >= g.y && cy <= g.y + g.h) {
        if (n.type === "group" && descendants(n.id).includes(g)) return;
        n.groupId = g.id;
      }
    });
  }
  function addChild() {
    if (sel.size !== 1) return;
    const p = nodeById([...sel][0]);
    if (!p || !canAddNodes(1)) return;
    pushHistory();
    const kids = board().edges.filter((e) => e.from === p.id).map((e) => nodeById(e.to)).filter(Boolean);
    const type = p.type === "group" ? "idea" : (p.type === "metric" ? "idea" : p.type);
    const size = TPL.SIZES[type];
    let x = p.x + p.w + 90, y = p.y + p.h / 2 - size[1] / 2;
    if (kids.length) { y = Math.max(...kids.map((k) => k.y + k.h)) + 30; x = kids[kids.length - 1].x; }
    const n = TPL.makeNode(type === "startend" ? "process" : type, "New idea", snapVal(x), snapVal(y), { color: p.color, groupId: p.groupId });
    if (n.type === "metric") { n.progress = 0; n.status = "planned"; }
    board().nodes.push(n);
    board().edges.push(TPL.makeEdge(p, n, { routing: prefs.routing, arrows: p.type === "idea" ? "none" : "single" }));
    sel.clear(); sel.add(n.id);
    renderAll(); save();
    openEditor(n.id);
  }
  function addSibling() {
    if (sel.size !== 1) return addNode("idea");
    const cur = nodeById([...sel][0]);
    const parentEdge = board().edges.find((e) => e.to === cur.id);
    if (!canAddNodes(1)) return;
    pushHistory();
    const n = TPL.makeNode(cur.type === "group" ? "idea" : cur.type, "New idea", snapVal(cur.x), snapVal(cur.y + effSize(cur).h + 30), { color: cur.color, groupId: cur.groupId });
    if (n.type === "metric") { n.progress = 0; n.status = "planned"; }
    board().nodes.push(n);
    if (parentEdge) { const p = nodeById(parentEdge.from); board().edges.push(TPL.makeEdge(p, n, { routing: parentEdge.routing, arrows: parentEdge.arrows })); }
    sel.clear(); sel.add(n.id);
    renderAll(); save();
    openEditor(n.id);
  }

  let editingId = null, editBefore = null;
  function openEditor(id) {
    const n = nodeById(id); if (!n) return;
    editingId = id; editBefore = snapshot();
    $("editTitle").textContent = "Edit " + (TYPE_NAMES[n.type] || "node").toLowerCase();
    $("editNodeTitle").value = n.title || "";
    $("editNodeBody").value = n.body || "";
    $("editBodyWrap").hidden = n.type === "group" || n.type === "metric";
    $("editMetricWrap").hidden = n.type !== "metric";
    $("editProgress").value = n.progress || 0;
    $("editStatus").value = n.status === "good" ? "done" : (n.status || "planned");
    $("editTags").value = (n.tags || []).join(", ");
    renderEditColors(n);
    updatePreview();
    openModal("editModal");
    setTimeout(() => { $("editNodeTitle").focus(); $("editNodeTitle").select(); }, 30);
  }
  function renderEditColors(n) {
    const box = $("editColors"); box.innerHTML = "";
    COLORS.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch";
      b.style.background = c || "linear-gradient(135deg,#1c2138 45%,#f87171 45% 55%,#1c2138 55%)";
      b.setAttribute("aria-pressed", String((n.color || "") === c)); b.setAttribute("aria-label", c ? "Color " + c : "Default color");
      b.addEventListener("click", () => { n.color = c; renderEditColors(n); refreshNode(n); renderEdges(); save(); });
      box.appendChild(b);
    });
  }
  function updatePreview() { const n = nodeById(editingId); $("editPreview").innerHTML = n && !$("editBodyWrap").hidden ? MD.render($("editNodeBody").value) : ""; }
  function commitEditor() {
    const n = nodeById(editingId); if (!n) return;
    n.title = $("editNodeTitle").value.trim() || defaultTitle(n.type);
    if (!$("editBodyWrap").hidden) n.body = $("editNodeBody").value;
    if (n.type === "metric") { n.progress = clamp(Math.round(+$("editProgress").value || 0), 0, 100); n.status = $("editStatus").value; }
    n.tags = $("editTags").value.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean).slice(0, 8);
    if (editBefore && editBefore !== snapshot()) pushHistory(editBefore);
    editingId = null; editBefore = null;
    renderAll(); save();
  }

  function deleteSelection() {
    if (selEdge) {
      pushHistory();
      board().edges = board().edges.filter((e) => e.id !== selEdge); selEdge = null;
      renderAll(); save(); return;
    }
    if (!sel.size) return;
    pushHistory();
    const ids = new Set(sel);
    sel.forEach((id) => { const n = nodeById(id); if (n && n.type === "group") board().nodes.forEach((c) => { if (c.groupId === id) c.groupId = n.groupId || null; }); });
    board().nodes = board().nodes.filter((n) => !ids.has(n.id));
    board().edges = board().edges.filter((e) => !ids.has(e.from) && !ids.has(e.to));
    sel.clear();
    renderAll(); save();
  }

  // ------------------------------------------------------------------ clipboard
  function copySelection() {
    if (!sel.size) return;
    const ids = new Set(sel);
    sel.forEach((id) => { const n = nodeById(id); if (n && n.type === "group") descendants(id).forEach((d) => ids.add(d.id)); });
    clipboard = { nodes: clone(board().nodes.filter((n) => ids.has(n.id))), edges: clone(board().edges.filter((e) => ids.has(e.from) && ids.has(e.to))), pastes: 0 };
    toast("Copied " + clipboard.nodes.length + (clipboard.nodes.length === 1 ? " node" : " nodes"));
  }
  function pasteClipboard(offset) {
    if (!clipboard || !clipboard.nodes.length) { toast("Clipboard is empty"); return; }
    if (!clipboard.nodes.every((n) => n.type !== "group") && !isPro() && !board().nodes.some((n) => n.type === "group")) { if (!requirePro("Group frames")) return; }
    if (!canAddNodes(clipboard.nodes.length)) return;
    pushHistory();
    clipboard.pastes = (clipboard.pastes || 0) + 1;
    const off = (offset == null ? 30 : offset) * clipboard.pastes;
    const map = new Map();
    const newNodes = clipboard.nodes.map((n) => { const c = clone(n); c.id = uid("n"); map.set(n.id, c.id); return c; });
    newNodes.forEach((c, i) => {
      const src = clipboard.nodes[i];
      c.x = src.x + off; c.y = src.y + off;
      c.groupId = src.groupId && map.has(src.groupId) ? map.get(src.groupId) : (src.groupId && nodeById(src.groupId) ? src.groupId : null);
    });
    const newEdges = clipboard.edges.map((e) => Object.assign(clone(e), { id: uid("e"), from: map.get(e.from), to: map.get(e.to) }));
    board().nodes.push(...newNodes); board().edges.push(...newEdges);
    sel.clear(); newNodes.forEach((n) => sel.add(n.id)); selEdge = null;
    renderAll(); save();
  }
  function duplicateSelection() { copySelection(); if (clipboard) clipboard.pastes = 0; pasteClipboard(30); }

  // ------------------------------------------------------------------ grouping
  function groupSelection() {
    if (!requirePro("Group frames")) return;
    const ns = board().nodes.filter((n) => sel.has(n.id) && n.type !== "group");
    if (ns.length < 1) { toast("Select nodes to group"); return; }
    pushHistory();
    const b = boundsOf(ns);
    const g = TPL.makeNode("group", "Group", b.x1 - 30, b.y1 - 50, { w: b.w + 60, h: b.h + 80, color: "#8b7cf6" });
    const parents = new Set(ns.map((n) => n.groupId || null));
    g.groupId = parents.size === 1 ? [...parents][0] : null;
    ns.forEach((n) => { n.groupId = g.id; });
    board().nodes.push(g);
    sel.clear(); sel.add(g.id);
    renderAll(); save();
  }
  function toggleCollapse(id) {
    const g = nodeById(id); if (!g) return;
    pushHistory(); g.collapsed = !g.collapsed;
    if (g.collapsed) descendants(id).forEach((d) => sel.delete(d.id));
    renderAll(); save();
  }

  // ------------------------------------------------------------------ layouts
  function layoutNodes() { return board().nodes.filter((n) => !isHidden(n)); }
  function applyPositions(pos, animate) {
    const nodes = board().nodes;
    const start = new Map(nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    // keep layout near original centre
    const target = nodes.filter((n) => pos[n.id]);
    if (!target.length) return;
    const before = boundsOf(target);
    let dx = 0, dy = 0;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    target.forEach((n) => { x1 = Math.min(x1, pos[n.id].x); y1 = Math.min(y1, pos[n.id].y); x2 = Math.max(x2, pos[n.id].x + n.w); y2 = Math.max(y2, pos[n.id].y + n.h); });
    dx = (before.x1 + before.x2) / 2 - (x1 + x2) / 2; dy = (before.y1 + before.y2) / 2 - (y1 + y2) / 2;
    const end = new Map();
    target.forEach((n) => end.set(n.id, { x: pos[n.id].x + dx, y: pos[n.id].y + dy }));
    // groups follow their children: handled by computing group bounds after
    const finish = () => { fitGroupsToChildren(); renderNodes(); renderEdges(); drawMinimap(); save(); };
    if (!animate) { end.forEach((p, id) => { const n = nodeById(id); n.x = p.x; n.y = p.y; }); finish(); return; }
    if (layoutAnim) cancelAnimationFrame(layoutAnim.raf);
    const t0 = performance.now(), dur = 450;
    const tick = (t) => {
      const u = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - u, 3);
      end.forEach((p, id) => { const n = nodeById(id); const s = start.get(id); n.x = s.x + (p.x - s.x) * e; n.y = s.y + (p.y - s.y) * e; const el = nodeEls.get(id); if (el) positionEl(el, n); });
      renderEdges(); drawMinimap();
      if (u < 1) layoutAnim = { raf: requestAnimationFrame(tick) }; else { layoutAnim = null; finish(); }
    };
    layoutAnim = { raf: requestAnimationFrame(tick) };
  }
  function fitGroupsToChildren() {
    const groups = board().nodes.filter((n) => n.type === "group" && !n.collapsed).sort((a, b) => groupDepth(b) - groupDepth(a));
    groups.forEach((g) => {
      const kids = board().nodes.filter((n) => n.groupId === g.id);
      if (!kids.length) return;
      const b = boundsOf(kids);
      g.x = b.x1 - 30; g.y = b.y1 - 50; g.w = b.w + 60; g.h = b.h + 80;
    });
  }
  function runForceLayout() {
    if (!requirePro("Force-directed layout")) return;
    const nodes = layoutNodes().filter((n) => n.type !== "group");
    if (nodes.length < 2) { toast("Add more nodes to lay out"); return; }
    pushHistory();
    const ids = new Set(nodes.map((n) => n.id));
    const edges = board().edges.filter((e) => ids.has(e.from) && ids.has(e.to));
    const sim = LAY.forceDirected(nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h })), edges);
    const packDisconnected = (pos) => LAY.packComponents(nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: effSize(n).w, h: effSize(n).h })), edges, pos);
    if (layoutAnim) cancelAnimationFrame(layoutAnim.raf);
    const tick = () => {
      const done = sim.step(2);
      let pos = sim.positions();
      if (done) pos = packDisconnected(pos);
      nodes.forEach((n) => { if (pos[n.id]) { n.x = pos[n.id].x; n.y = pos[n.id].y; const el = nodeEls.get(n.id); if (el) positionEl(el, n); } });
      renderEdges(); drawMinimap();
      if (!done) layoutAnim = { raf: requestAnimationFrame(tick) };
      else { layoutAnim = null; fitGroupsToChildren(); renderNodes(); renderEdges(); fitAll(); save(); toast("Force-directed layout settled"); }
    };
    layoutAnim = { raf: requestAnimationFrame(tick) };
  }
  function runRadialLayout() {
    const nodes = layoutNodes();
    if (nodes.length < 2) { toast("Add more nodes to lay out"); return; }
    pushHistory();
    const root = sel.size === 1 ? [...sel][0] : null;
    const pos = LAY.radial(nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, type: n.type })), board().edges, { root });
    applyPositions(pos, true); setTimeout(fitAll, 480);
  }
  function runHierLayout(dir) {
    const nodes = layoutNodes();
    if (nodes.length < 2) { toast("Add more nodes to lay out"); return; }
    pushHistory();
    const pos = LAY.hierarchical(nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, type: n.type })), board().edges, { direction: dir });
    // hierarchical flows read best with orthogonal connectors
    applyPositions(pos, true); setTimeout(fitAll, 480);
  }
  function runGridTidy() {
    const ns = sel.size >= 2 ? board().nodes.filter((n) => sel.has(n.id)) : layoutNodes().filter((n) => n.type !== "group");
    if (ns.length < 2) { toast("Add more nodes to tidy"); return; }
    pushHistory();
    applyPositions(LAY.gridTidy(ns), true);
  }
  function alignSelection(mode) {
    const ns = board().nodes.filter((n) => sel.has(n.id));
    if (ns.length < 2) { toast("Select at least 2 nodes"); return; }
    pushHistory(); applyPositions(LAY.align(ns, mode), true);
  }
  function distributeSelection(axis) {
    const ns = board().nodes.filter((n) => sel.has(n.id));
    if (ns.length < 3) { toast("Select at least 3 nodes"); return; }
    pushHistory(); applyPositions(LAY.distribute(ns, axis), true);
  }

  // ------------------------------------------------------------------ search & filter
  function searchActive() { return !!(search.q || search.tag || search.color); }
  function fuzzyScore(text, q) {
    text = text.toLowerCase(); q = q.toLowerCase();
    if (!q) return 0;
    const idx = text.indexOf(q);
    if (idx >= 0) return 100 - Math.min(50, idx) + (idx === 0 || /\W/.test(text[idx - 1]) ? 20 : 0);
    // subsequence
    let ti = 0, score = 0, streak = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi];
      let found = -1;
      for (let k = ti; k < text.length; k++) if (text[k] === c) { found = k; break; }
      if (found < 0) return -1;
      streak = found === ti ? streak + 1 : 0;
      score += 2 + streak;
      ti = found + 1;
    }
    return score;
  }
  function matchesNode(n) {
    if (search.tag && !(n.tags || []).includes(search.tag)) return false;
    if (search.color && (n.color || "") !== search.color) return false;
    if (search.q) {
      const hay = (n.title || "") + " " + MD.plain(n.body) + " " + (n.tags || []).join(" ");
      if (fuzzyScore(hay, search.q) < 0) return false;
    }
    return true;
  }
  function runSearch() {
    search.q = $("searchInput").value.trim();
    const scored = [];
    if (searchActive()) {
      board().nodes.forEach((n) => {
        if (!matchesNode(n)) return;
        const hay = (n.title || "") + " " + MD.plain(n.body) + " " + (n.tags || []).join(" ");
        scored.push({ id: n.id, s: search.q ? fuzzyScore(hay, search.q) + (fuzzyScore(n.title || "", search.q) > 0 ? 50 : 0) : 1 });
      });
      scored.sort((a, b) => b.s - a.s);
    }
    search.matches = scored.map((x) => x.id);
    search.index = search.matches.length ? 0 : -1;
    applySearchFilter();
    const active = searchActive();
    $("searchCount").hidden = !active;
    $("searchPrev").hidden = !search.q; $("searchNext").hidden = !search.q;
    $("searchCount").textContent = search.matches.length + (search.matches.length === 1 ? " match" : " matches");
    if (search.q && search.index >= 0) jumpToMatch(0);
    renderEdges();
  }
  function applySearchFilter() {
    const active = searchActive();
    const set = new Set(search.matches);
    nodeEls.forEach((el, id) => {
      el.classList.toggle("match", active && set.has(id) && !!search.q);
      el.classList.toggle("current-match", active && !!search.q && search.matches[search.index] === id);
      el.classList.toggle("filtered-out", active && !set.has(id));
    });
  }
  function jumpToMatch(i) {
    if (!search.matches.length) return;
    search.index = (i + search.matches.length) % search.matches.length;
    const n = nodeById(search.matches[search.index]);
    if (!n) return;
    // reveal if inside collapsed group
    let g = n.groupId, changed = false;
    while (g) { const grp = nodeById(g); if (!grp) break; if (grp.collapsed) { grp.collapsed = false; changed = true; } g = grp.groupId; }
    if (changed) renderAll();
    centerOn(n, Math.max(view.k, 0.8));
    sel.clear(); sel.add(n.id); selEdge = null;
    renderSelectionUI(); renderOutline(); applySearchFilter();
    $("searchCount").textContent = (search.index + 1) + "/" + search.matches.length;
  }
  function renderFilterBar() {
    const tags = new Set(), colors = new Set();
    board().nodes.forEach((n) => { (n.tags || []).forEach((t) => tags.add(t)); if (n.color) colors.add(n.color); });
    const tc = $("tagChips"); tc.innerHTML = "";
    if (!tags.size) tc.innerHTML = '<span class="muted small">No tags yet</span>';
    [...tags].sort().forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = "#" + t; b.dataset.tag = t;
      b.setAttribute("aria-pressed", String(search.tag === t));
      b.addEventListener("click", () => { search.tag = search.tag === t ? null : t; renderFilterBar(); runSearch(); });
      tc.appendChild(b);
    });
    const cc = $("colorChips"); cc.innerHTML = "";
    if (!colors.size) cc.innerHTML = '<span class="muted small">No colors yet</span>';
    [...colors].forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.color = c;
      b.innerHTML = '<i style="background:' + MD.esc(c) + '"></i>'; b.setAttribute("aria-label", "Color " + c);
      b.setAttribute("aria-pressed", String(search.color === c));
      b.addEventListener("click", () => { search.color = search.color === c ? null : c; renderFilterBar(); runSearch(); });
      cc.appendChild(b);
    });
  }

  // ------------------------------------------------------------------ outline (bidirectional)
  let outlineCollapsed = new Set();
  function outlineForest() {
    const nodes = board().nodes.filter((n) => n.type !== "group");
    return { trees: LAY.spanningForest(nodes, board().edges), nodes };
  }
  function renderOutline() {
    if ($("outlinePanel").hidden) return;
    const body = $("outlineBody");
    body.innerHTML = "";
    const { trees } = outlineForest();
    const byId = new Map(board().nodes.map((n) => [n.id, n]));
    const build = (id, tree, depth) => {
      const n = byId.get(id); if (!n) return null;
      const kids = tree.children.get(id) || [];
      const row = document.createElement("div");
      const item = document.createElement("div");
      item.className = "ol-item" + (sel.has(id) ? " active" : ""); item.dataset.id = id; item.setAttribute("role", "button"); item.tabIndex = 0;
      const tg = document.createElement("button"); tg.type = "button"; tg.className = "ol-toggle";
      tg.textContent = kids.length ? (outlineCollapsed.has(id) ? "▸" : "▾") : "";
      tg.addEventListener("click", (e) => { e.stopPropagation(); if (outlineCollapsed.has(id)) outlineCollapsed.delete(id); else outlineCollapsed.add(id); renderOutline(); });
      const dot = document.createElement("i"); dot.className = "ol-dot"; if (n.color) dot.style.background = n.color;
      const title = document.createElement("span"); title.className = "ol-title"; title.textContent = n.title || "(untitled)";
      item.appendChild(tg); item.appendChild(dot); item.appendChild(title);
      item.addEventListener("click", () => { selectFromOutline(id); });
      item.addEventListener("dblclick", () => startOutlineEdit(item, id));
      item.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); startOutlineEdit(item, id); } if (e.key === "F2") startOutlineEdit(item, id); });
      row.appendChild(item);
      if (kids.length && !outlineCollapsed.has(id)) {
        const ch = document.createElement("div"); ch.className = "ol-children";
        kids.forEach((k) => { const el = build(k, tree, depth + 1); if (el) ch.appendChild(el); });
        row.appendChild(ch);
      }
      return row;
    };
    trees.forEach((t) => { const el = build(t.root, t, 0); if (el) body.appendChild(el); });
    const groups = board().nodes.filter((n) => n.type === "group");
    if (groups.length) {
      const h = document.createElement("div"); h.className = "menu-title"; h.textContent = "Groups"; body.appendChild(h);
      groups.forEach((g) => {
        const item = document.createElement("div"); item.className = "ol-item" + (sel.has(g.id) ? " active" : ""); item.dataset.id = g.id;
        item.innerHTML = '<span class="ol-toggle"></span><i class="ol-dot"></i><span class="ol-title"></span>';
        item.querySelector(".ol-title").textContent = "▣ " + (g.title || "Group");
        if (g.color) item.querySelector(".ol-dot").style.background = g.color;
        item.addEventListener("click", () => selectFromOutline(g.id));
        body.appendChild(item);
      });
    }
    if (!board().nodes.length) body.innerHTML = '<p class="muted small" style="padding:8px">No nodes yet. Double-click the canvas to add one.</p>';
  }
  function selectFromOutline(id) {
    const n = nodeById(id); if (!n) return;
    let g = n.groupId, changed = false;
    while (g) { const grp = nodeById(g); if (!grp) break; if (grp.collapsed) { grp.collapsed = false; changed = true; } g = grp.groupId; }
    sel.clear(); sel.add(id); selEdge = null;
    if (changed) renderAll();
    centerOn(n);
    renderSelectionUI(); renderNodes(); renderEdges(); renderOutline(); applySearchFilter();
    if (present) { const i = present.order.indexOf(id); if (i >= 0) { present.index = i; applyPresentation(); } }
  }
  function startOutlineEdit(item, id) {
    const n = nodeById(id); if (!n) return;
    const span = item.querySelector(".ol-title");
    const inp = document.createElement("input"); inp.className = "ol-edit"; inp.value = n.title || "";
    span.replaceWith(inp); inp.focus(); inp.select();
    let done = false;
    const commit = (ok) => {
      if (done) return; done = true;
      if (ok && inp.value.trim() !== n.title) { pushHistory(); n.title = inp.value.trim(); refreshNode(n); save(); }
      renderOutline();
    };
    inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") commit(true); if (e.key === "Escape") commit(false); });
    inp.addEventListener("blur", () => commit(true));
    inp.addEventListener("click", (e) => e.stopPropagation());
  }
  function toggleOutline(force) {
    const p = $("outlinePanel");
    const show = force == null ? p.hidden : force;
    p.hidden = !show;
    $("outlineBtn").setAttribute("aria-pressed", String(show));
    renderOutline();
    drawMinimap();
  }

  // ------------------------------------------------------------------ presentation / focus
  function presentationOrder() {
    const { trees } = outlineForest();
    const order = [];
    const walk = (id, t) => { order.push(id); (t.children.get(id) || []).forEach((k) => walk(k, t)); };
    trees.forEach((t) => walk(t.root, t));
    return order.filter((id) => { const n = nodeById(id); return n && !isHidden(n); });
  }
  function startPresentation() {
    if (!requirePro("Presentation / Focus mode")) return;
    const order = presentationOrder();
    if (!order.length) { toast("Add nodes to present"); return; }
    let index = 0;
    if (sel.size === 1) { const i = order.indexOf([...sel][0]); if (i >= 0) index = i; }
    present = { order, index, branch: false, keep: new Set(), dim: false };
    $("presentBar").hidden = false;
    applyPresentation();
  }
  function stopPresentation() { present = null; $("presentBar").hidden = true; nodeEls.forEach((el) => el.classList.remove("dimmed", "present-current")); renderEdges(); renderSelectionUI(); fitAll(); }
  function presentStep(d) {
    if (!present) return;
    present.order = presentationOrder();
    present.index = clamp(present.index + d, 0, present.order.length - 1);
    applyPresentation();
  }
  function branchSet(id) {
    const { trees } = outlineForest();
    const keep = new Set([id]);
    for (const t of trees) {
      if (!t.members.includes(id)) continue;
      const walk = (x) => (t.children.get(x) || []).forEach((k) => { keep.add(k); walk(k); });
      walk(id);
      let p = t.parent.get(id);
      while (p) { keep.add(p); p = t.parent.get(p); }
      break;
    }
    return keep;
  }
  function applyPresentation() {
    if (!present) return;
    const id = present.order[present.index];
    const n = nodeById(id);
    if (!n) return;
    present.keep = present.branch ? branchSet(id) : new Set([id]);
    present.dim = true;
    nodeEls.forEach((el, nid) => {
      el.classList.toggle("dimmed", !present.keep.has(nid) && !(nodeById(nid) && nodeById(nid).type === "group"));
      el.classList.toggle("present-current", nid === id);
    });
    $("presLabel").textContent = (present.index + 1) + " / " + present.order.length;
    $("presBranch").setAttribute("aria-pressed", String(present.branch));
    sel.clear(); sel.add(id);
    if (present.branch) fitBounds(boundsOf(board().nodes.filter((x) => present.keep.has(x))), 1.2);
    else centerOn(n, Math.max(0.9, Math.min(1.4, view.k < 0.9 ? 1 : view.k)));
    renderEdges(); renderOutline();
  }

  // ------------------------------------------------------------------ export / import
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  const safeName = (s) => (s || "board").replace(/[^a-z0-9\-_ ]/gi, "").trim().replace(/\s+/g, "-").toLowerCase() || "board";

  function wrapText(text, maxChars) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = []; let cur = "";
    words.forEach((w) => {
      if ((cur + " " + w).trim().length <= maxChars) cur = (cur + " " + w).trim();
      else { if (cur) lines.push(cur); while (w.length > maxChars) { lines.push(w.slice(0, maxChars)); w = w.slice(maxChars); } cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function exportSVGString() {
    const nodes = visibleNodes();
    const b = boundsOf(nodes) || { x1: 0, y1: 0, x2: 800, y2: 600, w: 800, h: 600 };
    const pad = 40;
    const W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2);
    const ox = -b.x1 + pad, oy = -b.y1 + pad;
    const esc = MD.esc;
    const out = [];
    const markers = new Map();
    const mk = (color, start) => { const id = "m" + markers.size + (markers.has(color + start) ? "" : ""); if (!markers.has(color + start)) markers.set(color + start, { id: "mk" + markers.size, color, start }); return "url(#" + markers.get(color + start).id + ")"; };
    const edgeSvg = [];
    board().edges.forEach((e) => {
      const a = nodeById(e.from), c = nodeById(e.to);
      if (!a || !c || isHidden(a) || isHidden(c)) return;
      const geo = edgeGeometry(e, a, c);
      const color = e.color || "#8d95c4";
      let attrs = 'd="' + geo.d + '" fill="none" stroke="' + esc(color) + '" stroke-width="2"';
      if (e.dashed) attrs += ' stroke-dasharray="7 6"';
      const arrows = e.arrows || "single";
      if (arrows === "single" || arrows === "double") attrs += ' marker-end="' + mk(color, false) + '"';
      if (arrows === "double") attrs += ' marker-start="' + mk(color, true) + '"';
      edgeSvg.push("<path " + attrs + "/>");
      if (e.label) {
        const w = e.label.length * 6.6 + 14;
        edgeSvg.push('<rect x="' + (geo.mid.x - w / 2) + '" y="' + (geo.mid.y - 11) + '" width="' + w + '" height="22" rx="6" fill="#171b2e" stroke="#2c3254"/>');
        edgeSvg.push('<text x="' + geo.mid.x + '" y="' + (geo.mid.y + 4) + '" text-anchor="middle" font-size="12" fill="#e8eaf6">' + esc(e.label) + "</text>");
      }
    });
    const nodeSvg = [];
    const sorted = nodes.slice().sort((a, c) => (a.type === "group" ? 0 : 1) - (c.type === "group" ? 0 : 1));
    sorted.forEach((n) => {
      const s = effSize(n);
      const x = n.x, y = n.y, w = s.w, h = s.h;
      const col = n.color || "";
      const fill = "#1c2138", stroke = col || "#343b63";
      const title = n.title || "";
      if (n.type === "group") {
        const gc = col || "#8b7cf6";
        nodeSvg.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="18" fill="' + gc + '" fill-opacity="0.10" stroke="' + gc + '" stroke-opacity="0.6" stroke-width="2"' + (n.collapsed ? "" : ' stroke-dasharray="8 6"') + "/>");
        nodeSvg.push('<text x="' + (x + 14) + '" y="' + (y + 27) + '" font-size="15" font-weight="700" fill="' + gc + '">' + esc(title || "Group") + "</text>");
        return;
      }
      if (n.type === "decision") nodeSvg.push('<polygon points="' + (x + w / 2) + "," + y + " " + (x + w) + "," + (y + h / 2) + " " + (x + w / 2) + "," + (y + h) + " " + x + "," + (y + h / 2) + '" fill="' + (col ? mixColor(col, 0.22) : fill) + '" stroke="' + stroke + '" stroke-width="1.6"/>');
      else if (n.type === "data") { const k = w * 0.13; nodeSvg.push('<polygon points="' + (x + k) + "," + y + " " + (x + w) + "," + y + " " + (x + w - k) + "," + (y + h) + " " + x + "," + (y + h) + '" fill="' + (col ? mixColor(col, 0.22) : fill) + '" stroke="' + stroke + '" stroke-width="1.6"/>'); }
      else if (n.type === "note") nodeSvg.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + mixColor(col || "#f5b942", 0.26) + '" stroke="' + (col || "#f5b942") + '" stroke-opacity="0.6" stroke-width="1.5"/>');
      else if (n.type === "startend") nodeSvg.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '" fill="' + fill + '" stroke="' + (col || "#2dd4bf") + '" stroke-width="1.6"/>');
      else if (n.type === "process") nodeSvg.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6"/>');
      else {
        nodeSvg.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="' + fill + '" stroke="#343b63" stroke-width="1.5"/>');
        if (n.type === "idea") nodeSvg.push('<path d="M' + (x + 2) + "," + (y + 14) + " v" + (h - 28) + '" stroke="' + (col || "#8b7cf6") + '" stroke-width="5" stroke-linecap="round"/>');
      }
      const centered = ["process", "decision", "startend", "data"].includes(n.type);
      const inset = n.type === "decision" ? w * 0.26 : n.type === "data" ? w * 0.18 : 12;
      const maxChars = Math.max(6, Math.floor((w - inset * 2) / 7.6));
      const lines = wrapText(title, centered ? Math.max(6, Math.floor((w - inset * 2) / 8.2)) : maxChars);
      if (centered) {
        const bodyLines = n.body ? wrapText(MD.plain(n.body), maxChars).slice(0, 2) : [];
        const total = lines.length + bodyLines.length;
        let ty = y + h / 2 - (total - 1) * 9 + 5;
        lines.forEach((ln) => { nodeSvg.push('<text x="' + (x + w / 2) + '" y="' + ty + '" text-anchor="middle" font-size="15" font-weight="700" fill="#e8eaf6">' + esc(ln) + "</text>"); ty += 18; });
        bodyLines.forEach((ln) => { nodeSvg.push('<text x="' + (x + w / 2) + '" y="' + ty + '" text-anchor="middle" font-size="12" fill="#c9cde6">' + esc(ln) + "</text>"); ty += 16; });
        return;
      }
      let ty = y + 26;
      lines.slice(0, 2).forEach((ln) => { nodeSvg.push('<text x="' + (x + 14) + '" y="' + ty + '" font-size="15" font-weight="700" fill="#e8eaf6">' + esc(ln) + "</text>"); ty += 18; });
      if (n.type === "metric") {
        const pct = clamp(Math.round(+n.progress || 0), 0, 100);
        nodeSvg.push('<text x="' + (x + 14) + '" y="' + (y + h - 24) + '" font-size="12" fill="#9aa1c4">' + esc(STATUS_LABEL[n.status] || "Planned") + "</text>");
        nodeSvg.push('<text x="' + (x + w - 14) + '" y="' + (y + h - 24) + '" text-anchor="end" font-size="12" font-weight="700" fill="#9aa1c4">' + pct + "%</text>");
        nodeSvg.push('<rect x="' + (x + 14) + '" y="' + (y + h - 18) + '" width="' + (w - 28) + '" height="8" rx="4" fill="#ffffff" fill-opacity="0.1"/>');
        nodeSvg.push('<rect x="' + (x + 14) + '" y="' + (y + h - 18) + '" width="' + ((w - 28) * pct / 100) + '" height="8" rx="4" fill="#2dd4bf"/>');
        return;
      }
      if (n.body) {
        const maxLines = Math.max(0, Math.floor((y + h - 12 - ty) / 16));
        const bodyLines = [];
        String(n.body).split(/\r?\n/).forEach((raw) => {
          let t = raw.trim(); if (!t) return;
          let prefix = "";
          const task = /^[-*+]\s+\[( |x|X)\]\s?(.*)$/.exec(t);
          if (task) { prefix = task[1] === " " ? "[ ] " : "[x] "; t = task[2]; }
          else if (/^[-*+]\s+/.test(t)) { prefix = "• "; t = t.replace(/^[-*+]\s+/, ""); }
          t = MD.plain(t);
          wrapText(prefix + t, maxChars).forEach((ln) => bodyLines.push(ln));
        });
        bodyLines.slice(0, maxLines).forEach((ln) => { nodeSvg.push('<text x="' + (x + 14) + '" y="' + ty + '" font-size="12.5" fill="#c9cde6">' + esc(ln) + "</text>"); ty += 16; });
      }
    });
    let defs = "<defs>";
    markers.forEach((m) => { defs += '<marker id="' + m.id + '" viewBox="0 0 10 10" refX="' + (m.start ? 1 : 9) + '" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="' + (m.start ? "M 10 0 L 0 5 L 10 10 z" : "M 0 0 L 10 5 L 0 10 z") + '" fill="' + esc(m.color) + '"/></marker>'; });
    defs += "</defs>";
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">' +
      "<title>" + esc(board().name) + " · MindMesh</title>" + defs +
      '<rect width="100%" height="100%" fill="#0f1220"/>' +
      '<g transform="translate(' + ox + "," + oy + ')">' + nodeSvg.filter((_, i) => sorted[i] && sorted[i].type === "group").join("") + edgeSvg.join("") + nodeSvg.filter((_, i) => !(sorted[i] && sorted[i].type === "group")).join("") + "</g></svg>";
  }
  function exportSVG() {
    if (!requirePro("SVG export")) return;
    download(new Blob([exportSVGString()], { type: "image/svg+xml" }), safeName(board().name) + ".svg");
    toast("SVG exported");
  }
  function exportPNG(scale) {
    if (scale > 1 && !requirePro("2x PNG export")) return;
    const svg = exportSVGString();
    const m = /width="(\d+)" height="(\d+)"/.exec(svg);
    const W = +m[1], H = +m[2];
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = Math.min(16000, W * scale); cv.height = Math.min(16000, H * scale);
      const ctx = cv.getContext("2d");
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob((blob) => { if (blob) { download(blob, safeName(board().name) + (scale > 1 ? "@2x" : "") + ".png"); toast("PNG " + scale + "x exported (" + cv.width + "×" + cv.height + ")"); } else toast("PNG export failed"); }, "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("PNG export failed"); };
    img.src = url;
  }
  function exportMarkdown() {
    const { trees } = outlineForest();
    const byId = new Map(board().nodes.map((n) => [n.id, n]));
    const lines = ["# " + board().name, ""];
    const walk = (id, t, depth) => {
      const n = byId.get(id); if (!n) return;
      const ind = "  ".repeat(depth);
      let line = ind + "- " + (n.title || "(untitled)");
      if (n.type === "metric") line += " — " + clamp(Math.round(+n.progress || 0), 0, 100) + "% · " + (STATUS_LABEL[n.status] || "Planned");
      if (n.tags && n.tags.length) line += " " + n.tags.map((x) => "`#" + x + "`").join(" ");
      lines.push(line);
      if (n.body) String(n.body).split(/\r?\n/).forEach((bl) => { if (bl.trim()) lines.push(ind + "  " + bl.trim()); });
      (t.children.get(id) || []).forEach((k) => walk(k, t, depth + 1));
    };
    trees.forEach((t) => walk(t.root, t, 0));
    const groups = board().nodes.filter((n) => n.type === "group");
    if (groups.length) { lines.push("", "## Groups", ""); groups.forEach((g) => { lines.push("- " + (g.title || "Group") + ": " + descendants(g.id).map((d) => d.title).join(", ")); }); }
    lines.push("");
    download(new Blob([lines.join("\n")], { type: "text/markdown" }), safeName(board().name) + ".md");
    toast("Markdown outline exported");
    return lines.join("\n");
  }
  function exportJSON() {
    saveNow();
    const data = { format: "mindmesh", version: 1, exportedAt: new Date().toISOString(), board: { name: board().name, nodes: board().nodes, edges: board().edges } };
    download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), safeName(board().name) + ".mindmesh");
    toast("Board saved as .mindmesh");
  }
  function importJSONText(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { toast("That file is not valid JSON"); return false; }
    const src = data && data.board ? data.board : data;
    if (!src || !Array.isArray(src.nodes)) { toast("That file is not a MindMesh board"); return false; }
    if (!canAddBoard()) return false;
    const b = defaultBoard(src.name || "Imported board", { nodes: clone(src.nodes), edges: clone(Array.isArray(src.edges) ? src.edges : []) });
    sanitizeBoard(b);
    if (!isPro() && b.nodes.length > FREE_NODES) { openPaywall("Importing boards with more than " + FREE_NODES + " nodes"); return false; }
    saveNow();
    ws.boards.push(b);
    switchBoard(b.id);
    toast("Imported “" + b.name + "”");
    return true;
  }

  // ------------------------------------------------------------------ boards & templates
  function switchBoard(id) {
    saveNow();
    ws.activeBoardId = id;
    sel.clear(); selEdge = null; present = null; $("presentBar").hidden = true;
    search = { q: "", matches: [], index: -1, tag: null, color: null }; $("searchInput").value = ""; $("searchCount").hidden = true;
    const b = board();
    renderAll();
    if (b.view && isFinite(b.view.k)) { view.x = b.view.x; view.y = b.view.y; view.k = clamp(b.view.k, MIN_ZOOM, MAX_ZOOM); applyView(); }
    else fitAll();
    saveNow();
  }
  function newBoard(name, content) {
    if (!canAddBoard()) return null;
    if (!isPro() && content && content.nodes.length > FREE_NODES) { openPaywall("Templates with more than " + FREE_NODES + " nodes"); return null; }
    saveNow();
    const b = defaultBoard(name || "Board " + (ws.boards.length + 1), content);
    ws.boards.push(b);
    switchBoard(b.id);
    return b;
  }
  function renderBoardMenu() {
    const m = $("boardMenu");
    m.innerHTML = '<div class="menu-title">Boards' + (isPro() ? "" : " · " + ws.boards.length + "/" + FREE_BOARDS + " free") + "</div>";
    ws.boards.forEach((b) => {
      const row = document.createElement("div"); row.className = "board-row";
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "menu-item"; btn.dataset.board = b.id;
      btn.innerHTML = '<span class="mi-icon">' + (b.id === ws.activeBoardId ? "●" : "○") + '</span><span class="bn"></span><small style="margin-left:auto">' + b.nodes.length + "</small>";
      btn.querySelector(".bn").textContent = b.name;
      btn.addEventListener("click", () => { closePopovers(); if (b.id !== ws.activeBoardId) switchBoard(b.id); });
      row.appendChild(btn);
      const ren = document.createElement("button"); ren.type = "button"; ren.className = "icon-btn small"; ren.textContent = "✎"; ren.setAttribute("aria-label", "Rename " + b.name);
      ren.addEventListener("click", () => { const name = prompt("Rename board", b.name); if (name && name.trim()) { b.name = name.trim().slice(0, 60); updateBoardLabel(); renderBoardMenu(); save(); } });
      row.appendChild(ren);
      if (ws.boards.length > 1) {
        const del = document.createElement("button"); del.type = "button"; del.className = "icon-btn small"; del.textContent = "🗑"; del.setAttribute("aria-label", "Delete " + b.name);
        del.addEventListener("click", () => {
          if (!confirm("Delete board “" + b.name + "”? This cannot be undone.")) return;
          ws.boards = ws.boards.filter((x) => x.id !== b.id);
          undoStack.length = 0; redoStack.length = 0;
          if (ws.activeBoardId === b.id) switchBoard(ws.boards[0].id); else { renderBoardMenu(); save(); }
        });
        row.appendChild(del);
      }
      m.appendChild(row);
    });
    m.insertAdjacentHTML("beforeend", '<div class="menu-sep"></div>');
    const nb = document.createElement("button"); nb.type = "button"; nb.className = "menu-item"; nb.id = "newBoardBtn";
    nb.innerHTML = '<span class="mi-icon">＋</span><span>New blank board</span>';
    nb.addEventListener("click", () => { closePopovers(); newBoard(); });
    m.appendChild(nb);
    const tp = document.createElement("button"); tp.type = "button"; tp.className = "menu-item";
    tp.innerHTML = '<span class="mi-icon">▤</span><span>New from template…</span>';
    tp.addEventListener("click", () => { closePopovers(); openTemplates(); });
    m.appendChild(tp);
    const io = document.createElement("button"); io.type = "button"; io.className = "menu-item";
    io.innerHTML = '<span class="mi-icon">⇧</span><span>Import .mindmesh file…</span>';
    io.addEventListener("click", () => { closePopovers(); $("importFile").click(); });
    m.appendChild(io);
  }
  function openTemplates() {
    const g = $("tplGrid"); g.innerHTML = "";
    TPL.templates.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "tpl"; b.dataset.template = t.id;
      const locked = !t.free && !isPro();
      b.innerHTML = '<span class="tpl-icon">' + t.icon + "</span><b></b><small></small>" + (locked ? '<span class="pro-badge" style="align-self:flex-start">PRO</span>' : "");
      b.querySelector("b").textContent = t.name; b.querySelector("small").textContent = t.desc;
      b.addEventListener("click", () => {
        if (locked) { closeModal("templatesModal"); openPaywall("The " + t.name + " template"); return; }
        const nb = newBoard(t.name, t.build());
        if (nb) { closeModal("templatesModal"); toast("Created “" + t.name + "”"); }
      });
      g.appendChild(b);
    });
    openModal("templatesModal");
  }

  // ------------------------------------------------------------------ menus
  function buildAddMenu() {
    const m = $("addMenu");
    const items = [
      ["idea", "💡", "Idea card", "Mind-map card with Markdown body"],
      ["process", "▭", "Process", "Flowchart step"],
      ["decision", "◇", "Decision", "Diamond branch"],
      ["startend", "⬭", "Start / End", "Pill terminator"],
      ["data", "▱", "Data", "Parallelogram input/output"],
      ["note", "🗒", "Note", "Sticky note"],
      ["metric", "▮", "Metric / Progress", "Label, progress bar & status"],
      ["group", "▣", "Group frame", "Moves its children together"],
    ];
    m.innerHTML = '<div class="menu-title">Add node</div>';
    items.forEach(([type, icon, name, desc]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.dataset.add = type;
      b.innerHTML = '<span class="mi-icon">' + icon + '</span><span>' + name + (type === "group" && !isPro() ? ' <span class="pro-badge">PRO</span>' : "") + "<small>" + desc + "</small></span>";
      b.addEventListener("click", () => { closePopovers(); const n = addNode(type); if (n && type !== "group") openEditor(n.id); });
      m.appendChild(b);
    });
  }
  function buildLayoutMenu() {
    const m = $("layoutMenu");
    const items = [
      ["radial", "✺", "Radial mind map", "Tree arranged around the root", false],
      ["tb", "⇩", "Hierarchy · top-down", "Layered flowchart layout", false],
      ["lr", "⇨", "Hierarchy · left-right", "Layered flowchart layout", false],
      ["force", "⚛", "Force-directed", "Physics spring layout", true],
      ["grid", "▦", "Grid tidy", "Compact grid of selection or all", false],
    ];
    m.innerHTML = '<div class="menu-title">Auto layout</div>';
    items.forEach(([id, icon, name, desc, pro]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.dataset.layout = id;
      b.innerHTML = '<span class="mi-icon">' + icon + "</span><span>" + name + (pro && !isPro() ? ' <span class="pro-badge">PRO</span>' : "") + "<small>" + desc + "</small></span>";
      b.addEventListener("click", () => {
        closePopovers();
        if (id === "radial") runRadialLayout();
        else if (id === "tb") runHierLayout("TB");
        else if (id === "lr") runHierLayout("LR");
        else if (id === "force") runForceLayout();
        else runGridTidy();
      });
      m.appendChild(b);
    });
    m.insertAdjacentHTML("beforeend", '<div class="menu-sep"></div><div class="menu-title">Align selection</div>');
    const row = document.createElement("div"); row.className = "row"; row.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:4px";
    [["left", "⇤ Left"], ["hcenter", "↔ Center"], ["right", "⇥ Right"], ["top", "⤒ Top"], ["vcenter", "↕ Middle"], ["bottom", "⤓ Bottom"], ["disth", "⇹ Distribute H"], ["distv", "⇕ Distribute V"]].forEach(([id, label]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.align = id; b.textContent = label;
      b.addEventListener("click", () => { closePopovers(); if (id === "disth") distributeSelection("h"); else if (id === "distv") distributeSelection("v"); else alignSelection(id); });
      row.appendChild(b);
    });
    m.appendChild(row);
  }
  function buildExportMenu() {
    const m = $("exportMenu");
    m.innerHTML = '<div class="menu-title">Export</div>';
    const items = [
      ["svg", "SVG · vector", true, exportSVG],
      ["png1", "PNG · 1x", false, () => exportPNG(1)],
      ["png2", "PNG · 2x high-res", true, () => exportPNG(2)],
      ["md", "Markdown outline (.md)", false, exportMarkdown],
      ["json", "MindMesh file (.mindmesh)", false, exportJSON],
    ];
    items.forEach(([id, label, pro, fn]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.dataset.export = id;
      b.innerHTML = '<span class="mi-icon">⇩</span><span>' + label + (pro && !isPro() ? ' <span class="pro-badge">PRO</span>' : "") + "</span>";
      b.addEventListener("click", () => { closePopovers(); fn(); });
      m.appendChild(b);
    });
    m.insertAdjacentHTML("beforeend", '<div class="menu-sep"></div>');
    const imp = document.createElement("button"); imp.type = "button"; imp.className = "menu-item"; imp.dataset.export = "import";
    imp.innerHTML = '<span class="mi-icon">⇧</span><span>Import .mindmesh…</span>';
    imp.addEventListener("click", () => { closePopovers(); $("importFile").click(); });
    m.appendChild(imp);
  }
  function buildStylePanel() {
    const p = $("stylePanel");
    const edgesSel = selEdge ? [edgeById(selEdge)].filter(Boolean) : board().edges.filter((e) => sel.has(e.from) && sel.has(e.to));
    const nodesSel = board().nodes.filter((n) => sel.has(n.id));
    let html = "";
    if (nodesSel.length) {
      html += "<h4>Node color</h4><div class='row' id='styleNodeColors'></div>";
      if (nodesSel.length === 1) html += "<div class='row'><button class='btn small-btn' type='button' id='styleEditNode'>Edit content…</button></div>";
      if (nodesSel.length >= 2) html += "<h4>Connect selection</h4><div class='row'><button class='btn small-btn' type='button' id='styleChain'>Chain in order</button><button class='btn small-btn' type='button' id='styleGroup'>Group" + (isPro() ? "" : ' <span class="pro-badge">PRO</span>') + "</button></div>";
    }
    html += "<h4>Connectors" + (edgesSel.length ? " (" + edgesSel.length + " selected)" : " · default for new") + "</h4>";
    const ref = edgesSel[0] || { routing: prefs.routing, arrows: prefs.arrows, dashed: false, color: "" };
    html += "<div class='seg' id='styleRouting'>" + [["bezier", "Curved"], ["ortho", "Elbow"], ["straight", "Straight"]].map(([v, l]) => "<button type='button' data-v='" + v + "' aria-checked='" + ((ref.routing || "bezier") === v) + "'>" + l + "</button>").join("") + "</div>";
    html += "<div class='seg' id='styleArrows'>" + [["none", "No arrow"], ["single", "→ Single"], ["double", "↔ Double"]].map(([v, l]) => "<button type='button' data-v='" + v + "' aria-checked='" + ((ref.arrows || "single") === v) + "'>" + l + "</button>").join("") + "</div>";
    html += "<div class='seg' id='styleDash'><button type='button' data-v='solid' aria-checked='" + !ref.dashed + "'>Solid</button><button type='button' data-v='dashed' aria-checked='" + !!ref.dashed + "'>Dashed</button></div>";
    html += "<div class='row' id='styleEdgeColors'></div>";
    if (selEdge) html += "<div class='row'><button class='btn small-btn' type='button' id='styleEdgeLabel'>Edit label…</button><button class='btn small-btn btn-danger' type='button' id='styleEdgeDelete'>Delete connector</button></div>";
    if (!edgesSel.length && !selEdge) html += "<p class='muted small' style='margin:4px'>Select a connector or connected nodes to restyle existing connectors.</p>";
    p.innerHTML = html;
    const targetEdges = () => selEdge ? [edgeById(selEdge)].filter(Boolean) : board().edges.filter((e) => sel.has(e.from) && sel.has(e.to));
    const applyEdge = (fn) => {
      const list = targetEdges();
      if (list.length) { pushHistory(); list.forEach(fn); renderEdges(); save(); }
    };
    p.querySelectorAll("#styleRouting button").forEach((b) => b.addEventListener("click", () => { prefs.routing = b.dataset.v; applyEdge((e) => { e.routing = b.dataset.v; }); save(); buildStylePanel(); }));
    p.querySelectorAll("#styleArrows button").forEach((b) => b.addEventListener("click", () => { prefs.arrows = b.dataset.v; applyEdge((e) => { e.arrows = b.dataset.v; }); buildStylePanel(); }));
    p.querySelectorAll("#styleDash button").forEach((b) => b.addEventListener("click", () => { applyEdge((e) => { e.dashed = b.dataset.v === "dashed"; }); buildStylePanel(); }));
    const ec = p.querySelector("#styleEdgeColors");
    COLORS.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch"; b.style.background = c || "#8d95c4"; b.setAttribute("aria-label", "Connector color " + (c || "default"));
      b.setAttribute("aria-pressed", String((ref.color || "") === c));
      b.addEventListener("click", () => { applyEdge((e) => { e.color = c; }); buildStylePanel(); });
      ec.appendChild(b);
    });
    const nc = p.querySelector("#styleNodeColors");
    if (nc) COLORS.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch"; b.style.background = c || "linear-gradient(135deg,#1c2138 45%,#f87171 45% 55%,#1c2138 55%)"; b.setAttribute("aria-label", "Node color " + (c || "default"));
      b.addEventListener("click", () => { pushHistory(); nodesSel.forEach((n) => { n.color = c; }); renderNodes(); renderEdges(); applySearchFilter(); save(); buildStylePanel(); });
      nc.appendChild(b);
    });
    const en = p.querySelector("#styleEditNode"); if (en) en.addEventListener("click", () => { closePopovers(); openEditor(nodesSel[0].id); });
    const ch = p.querySelector("#styleChain"); if (ch) ch.addEventListener("click", () => {
      const ordered = nodesSel.slice().sort((a, b) => a.y - b.y || a.x - b.x);
      pushHistory();
      for (let i = 0; i + 1 < ordered.length; i++) if (!board().edges.some((e) => e.from === ordered[i].id && e.to === ordered[i + 1].id)) board().edges.push(TPL.makeEdge(ordered[i], ordered[i + 1], { routing: prefs.routing, arrows: prefs.arrows }));
      renderEdges(); save(); buildStylePanel();
    });
    const gp = p.querySelector("#styleGroup"); if (gp) gp.addEventListener("click", () => { closePopovers(); groupSelection(); });
    const el = p.querySelector("#styleEdgeLabel"); if (el) el.addEventListener("click", () => { closePopovers(); openEdgeEditor(selEdge); });
    const ed = p.querySelector("#styleEdgeDelete"); if (ed) ed.addEventListener("click", () => { closePopovers(); deleteSelection(); });
  }

  let edgeEditId = null, edgeBefore = null;
  function openEdgeEditor(id) {
    const e = edgeById(id); if (!e) return;
    edgeEditId = id; edgeBefore = snapshot();
    $("edgeLabel").value = e.label || "";
    openModal("edgeModal");
    setTimeout(() => $("edgeLabel").focus(), 30);
  }
  function commitEdgeEditor() {
    const e = edgeById(edgeEditId);
    if (e) { e.label = $("edgeLabel").value.trim(); if (edgeBefore !== snapshot()) pushHistory(edgeBefore); renderEdges(); save(); }
    edgeEditId = null;
  }

  // ------------------------------------------------------------------ pointer interaction
  let drag = null;
  function nodeFromEvent(e) { const el = e.target.closest && e.target.closest(".node"); return el ? nodeById(el.dataset.id) : null; }
  function hitNodeAt(sx, sy, excludeId) {
    const w = screenToWorld(sx, sy);
    const list = visibleNodes().slice().reverse().sort((a, b) => (a.type === "group" ? 1 : 0) - (b.type === "group" ? 1 : 0));
    for (const n of list) {
      if (n.id === excludeId) continue;
      const s = effSize(n);
      if (w.x >= n.x && w.x <= n.x + s.w && w.y >= n.y && w.y <= n.y + s.h) return n;
    }
    return null;
  }

  function onPointerDown(e) {
    if (e.button === 2) return;
    if (e.target.closest && e.target.closest(".toolbar,.zoombar,.minimap-wrap,.selbar,.present-bar,.hint")) return;
    closePopovers();
    stage().focus({ preventScroll: true });
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { stage().setPointerCapture(e.pointerId); } catch (err) {}
    if (pointers.size === 2) {
      // pinch start
      const pts = [...pointers.values()];
      drag = { type: "pinch", d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), k0: view.k, cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2, vx: view.x, vy: view.y };
      $("marquee").hidden = true;
      return;
    }
    const port = e.target.closest && e.target.closest(".port");
    if (port) {
      drag = { type: "connect", from: port.dataset.node, port: port.dataset.port, x: e.clientX, y: e.clientY };
      stage().classList.add("connecting");
      return;
    }
    const rz = e.target.closest && e.target.closest(".resize");
    if (rz) {
      const n = nodeById(rz.dataset.resize);
      drag = { type: "resize", id: n.id, sx: e.clientX, sy: e.clientY, w: n.w, h: n.h, before: snapshot(), moved: false };
      return;
    }
    const collapse = e.target.closest && e.target.closest("[data-collapse]");
    if (collapse) { toggleCollapse(collapse.dataset.collapse); drag = null; return; }
    const check = e.target.closest && e.target.closest(".md-check");
    if (check) {
      const n = nodeFromEvent(e);
      if (n) { pushHistory(); n.body = MD.toggleTask(n.body, +check.dataset.task); refreshNode(n); renderOutline(); save(); }
      drag = null; return;
    }
    if (e.target.closest && e.target.closest("a")) return;
    const edgeEl = e.target.closest && e.target.closest("[data-edge]");
    if (edgeEl) {
      selEdge = edgeEl.dataset.edge; sel.clear();
      renderEdges(); renderSelectionUI();
      if (e.detail >= 2) openEdgeEditor(selEdge);
      drag = null; return;
    }
    const n = nodeFromEvent(e);
    const panGesture = e.button === 1 || spaceDown || panTool;
    if (n && !panGesture) {
      if (e.shiftKey) { if (sel.has(n.id)) sel.delete(n.id); else sel.add(n.id); }
      else if (!sel.has(n.id)) { sel.clear(); sel.add(n.id); }
      selEdge = null;
      // collect moving nodes (groups carry children)
      const moving = new Set();
      sel.forEach((id) => { moving.add(id); const m = nodeById(id); if (m && m.type === "group") descendants(id).forEach((d) => moving.add(d.id)); });
      const start = new Map();
      moving.forEach((id) => { const m = nodeById(id); if (m) start.set(id, { x: m.x, y: m.y }); });
      drag = { type: "move", id: n.id, sx: e.clientX, sy: e.clientY, start, before: snapshot(), moved: false, shift: e.shiftKey };
      renderSelectionUI(); nodeEls.forEach((el, id) => el.classList.toggle("selected", sel.has(id))); renderEdges(); renderOutline();
      return;
    }
    if (panGesture || e.pointerType === "touch") {
      if (!panGesture && e.pointerType === "touch" && !n) {
        // touch on empty: pan (marquee via select tool is for mouse; touch uses pan)
      }
      drag = { type: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false, tapEmpty: !n };
      stage().classList.add("is-panning");
      return;
    }
    // mouse on empty: marquee
    const r = stageRect();
    drag = { type: "marquee", sx: e.clientX, sy: e.clientY, x0: e.clientX - r.left, y0: e.clientY - r.top, additive: e.shiftKey, moved: false };
  }

  function onPointerMove(e) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!drag) return;
    if (drag.type === "pinch") {
      if (pointers.size < 2) return;
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
      const r = stageRect();
      const k = clamp(drag.k0 * (d / (drag.d0 || 1)), MIN_ZOOM, MAX_ZOOM);
      const wx = (drag.cx - r.left - drag.vx) / drag.k0, wy = (drag.cy - r.top - drag.vy) / drag.k0;
      view.k = k; view.x = cx - r.left - wx * k; view.y = cy - r.top - wy * k;
      applyView();
      return;
    }
    const dxs = e.clientX - drag.sx, dys = e.clientY - drag.sy;
    if (drag.type === "pan") {
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 3) drag.moved = true;
      view.x = drag.vx + (e.clientX - drag.sx); view.y = drag.vy + (e.clientY - drag.sy);
      applyView();
      return;
    }
    if (drag.type === "move") {
      if (!drag.moved && Math.abs(dxs) + Math.abs(dys) < 3) return;
      drag.moved = true;
      let dx = dxs / view.k, dy = dys / view.k;
      const primary = nodeById(drag.id);
      const st = drag.start.get(drag.id);
      let nx = st.x + dx, ny = st.y + dy;
      if (prefs.snap && !e.altKey) { nx = snapVal(nx); ny = snapVal(ny); }
      const guides = [];
      if (prefs.guides && !e.altKey) {
        const snapped = alignmentSnap(primary, nx, ny, drag.start);
        nx = snapped.x; ny = snapped.y; guides.push(...snapped.guides);
      }
      dx = nx - st.x; dy = ny - st.y;
      drag.start.forEach((s, id) => { const m = nodeById(id); if (m) { m.x = s.x + dx; m.y = s.y + dy; const el = nodeEls.get(id); if (el) positionEl(el, m); } });
      drawGuides(guides);
      renderEdges(); drawMinimap();
      // highlight group under node
      const c = { x: primary.x + primary.w / 2, y: primary.y + primary.h / 2 };
      const gid = primary.type === "group" ? null : groupAt(c.x, c.y, null);
      nodeEls.forEach((el, id) => el.classList.toggle("drop-target", !!gid && id === gid && !drag.start.has(id)));
      return;
    }
    if (drag.type === "resize") {
      drag.moved = true;
      const n = nodeById(drag.id);
      let w = Math.max(n.type === "group" ? 120 : 80, drag.w + dxs / view.k), h = Math.max(n.type === "group" ? 60 : 40, drag.h + dys / view.k);
      if (prefs.snap) { w = Math.max(80, snapVal(w)); h = Math.max(40, snapVal(h)); }
      n.w = w; n.h = h;
      const el = nodeEls.get(n.id); if (el) positionEl(el, n);
      renderEdges();
      return;
    }
    if (drag.type === "marquee") {
      const r = stageRect();
      const x1 = Math.min(drag.x0, e.clientX - r.left), y1 = Math.min(drag.y0, e.clientY - r.top);
      const x2 = Math.max(drag.x0, e.clientX - r.left), y2 = Math.max(drag.y0, e.clientY - r.top);
      if (x2 - x1 + y2 - y1 > 4) drag.moved = true;
      const m = $("marquee");
      m.hidden = false; m.style.left = x1 + "px"; m.style.top = y1 + "px"; m.style.width = (x2 - x1) + "px"; m.style.height = (y2 - y1) + "px";
      drag.rect = { x1, y1, x2, y2 };
      return;
    }
    if (drag.type === "connect") {
      const a = nodeById(drag.from);
      const p1 = portPoint(a, drag.port);
      const w = screenToWorld(e.clientX, e.clientY);
      const target = hitNodeAt(e.clientX, e.clientY, a.id);
      nodeEls.forEach((el, id) => el.classList.toggle("drop-target", !!target && id === target.id));
      const c = clamp(Math.hypot(w.x - p1.x, w.y - p1.y) * 0.45, 30, 180);
      const d = "M" + p1.x + "," + p1.y + " C" + (p1.x + p1.nx * c) + "," + (p1.y + p1.ny * c) + " " + w.x + "," + w.y + " " + w.x + "," + w.y;
      $("tempEdge").innerHTML = '<path d="' + d + '" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-dasharray="6 5"/>';
      drag.target = target ? target.id : null;
      return;
    }
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (!drag) return;
    const d = drag;
    if (d.type === "pinch") { if (pointers.size < 2) drag = null; return; }
    drag = null;
    if (d.type === "pan") {
      stage().classList.remove("is-panning");
      if (!d.moved && d.tapEmpty) { sel.clear(); selEdge = null; renderSelectionUI(); nodeEls.forEach((el) => el.classList.remove("selected")); renderEdges(); renderOutline(); }
      return;
    }
    if (d.type === "move") {
      nodeEls.forEach((el) => el.classList.remove("drop-target"));
      drawGuides([]);
      if (d.moved) {
        pushHistory(d.before);
        // update group membership for moved non-group nodes
        d.start.forEach((_, id) => {
          const m = nodeById(id); if (!m) return;
          if (m.type === "group") return;
          // skip children whose parent group also moved
          if (m.groupId && d.start.has(m.groupId)) return;
          const s = effSize(m);
          m.groupId = groupAt(m.x + s.w / 2, m.y + s.h / 2, null);
        });
        // groups dragged over another group
        save();
      } else if (!d.shift && sel.size > 1) {
        sel.clear(); sel.add(d.id); renderSelectionUI(); nodeEls.forEach((el, id) => el.classList.toggle("selected", sel.has(id)));
      }
      renderEdges(); renderOutline();
      return;
    }
    if (d.type === "resize") { if (d.moved) { pushHistory(d.before); refreshNode(nodeById(d.id)); save(); } return; }
    if (d.type === "marquee") {
      $("marquee").hidden = true;
      if (!d.additive) { sel.clear(); selEdge = null; }
      if (d.moved && d.rect) {
        const w1 = { x: (d.rect.x1 - view.x) / view.k, y: (d.rect.y1 - view.y) / view.k };
        const w2 = { x: (d.rect.x2 - view.x) / view.k, y: (d.rect.y2 - view.y) / view.k };
        visibleNodes().forEach((n) => {
          const s = effSize(n);
          if (n.x < w2.x && n.x + s.w > w1.x && n.y < w2.y && n.y + s.h > w1.y) sel.add(n.id);
        });
      }
      renderSelectionUI(); nodeEls.forEach((el, id) => el.classList.toggle("selected", sel.has(id))); renderEdges(); renderOutline();
      return;
    }
    if (d.type === "connect") {
      stage().classList.remove("connecting");
      $("tempEdge").innerHTML = "";
      nodeEls.forEach((el) => el.classList.remove("drop-target"));
      const target = hitNodeAt(e.clientX, e.clientY, d.from);
      const a = nodeById(d.from);
      if (target) {
        if (board().edges.some((x) => x.from === a.id && x.to === target.id)) { toast("Already connected"); return; }
        pushHistory();
        const edge = TPL.makeEdge(a, target, { fromPort: d.port, routing: prefs.routing, arrows: prefs.arrows });
        board().edges.push(edge);
        selEdge = edge.id; sel.clear();
        renderEdges(); renderSelectionUI(); renderOutline(); save();
      } else {
        // dropped on empty canvas: create a connected node there
        const w = screenToWorld(e.clientX, e.clientY);
        const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12;
        if (!moved || !canAddNodes(1)) return;
        pushHistory();
        const type = a.type === "group" || a.type === "metric" ? "idea" : a.type;
        const size = TPL.SIZES[type];
        const n = TPL.makeNode(type, "New idea", snapVal(w.x - size[0] / 2), snapVal(w.y - size[1] / 2), { color: a.color, groupId: groupAt(w.x, w.y, null) });
        if (n.type === "metric") { n.progress = 0; n.status = "planned"; }
        board().nodes.push(n);
        board().edges.push(TPL.makeEdge(a, n, { fromPort: d.port, routing: prefs.routing, arrows: prefs.arrows }));
        sel.clear(); sel.add(n.id); selEdge = null;
        renderAll(); save();
      }
    }
  }

  function alignmentSnap(primary, nx, ny, movingSet) {
    const tol = 6 / view.k;
    const s = effSize(primary);
    const others = visibleNodes().filter((o) => !movingSet.has(o.id) && o.type !== "group");
    const guides = [];
    let bestX = null, bestY = null;
    const xs = [nx, nx + s.w / 2, nx + s.w], ys = [ny, ny + s.h / 2, ny + s.h];
    others.forEach((o) => {
      const os = effSize(o);
      const oxs = [o.x, o.x + os.w / 2, o.x + os.w], oys = [o.y, o.y + os.h / 2, o.y + os.h];
      xs.forEach((x, i) => oxs.forEach((ox) => { const diff = ox - x; if (Math.abs(diff) < tol && (!bestX || Math.abs(diff) < Math.abs(bestX.diff))) bestX = { diff, at: ox, o }; }));
      ys.forEach((y) => oys.forEach((oy) => { const diff = oy - y; if (Math.abs(diff) < tol && (!bestY || Math.abs(diff) < Math.abs(bestY.diff))) bestY = { diff, at: oy, o }; }));
    });
    if (bestX) { nx += bestX.diff; guides.push({ type: "v", at: bestX.at }); }
    if (bestY) { ny += bestY.diff; guides.push({ type: "h", at: bestY.at }); }
    return { x: nx, y: ny, guides };
  }
  function drawGuides(guides) {
    const ov = $("overlay");
    const r = stageRect();
    ov.innerHTML = guides.map((g) => {
      if (g.type === "v") { const x = g.at * view.k + view.x; return '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + r.height + '" stroke="#f472b6" stroke-width="1" stroke-dasharray="4 4"/>'; }
      const y = g.at * view.k + view.y;
      return '<line x1="0" y1="' + y + '" x2="' + r.width + '" y2="' + y + '" stroke="#f472b6" stroke-width="1" stroke-dasharray="4 4"/>';
    }).join("");
  }

  function onWheel(e) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      zoomAt(view.k * factor, e.clientX, e.clientY);
    }
    if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { view.x -= e.deltaX; applyView(); }
  }

  function onDoubleClick(e) {
    if (e.target.closest && e.target.closest(".toolbar,.zoombar,.minimap-wrap,.selbar,.present-bar")) return;
    if (e.target.closest(".port") || e.target.closest("[data-edge]")) return;
    const n = nodeFromEvent(e);
    if (n) { openEditor(n.id); return; }
    const w = screenToWorld(e.clientX, e.clientY);
    const nn = addNode("idea", w);
    if (nn) openEditor(nn.id);
  }

  // ------------------------------------------------------------------ keyboard
  function isTyping(e) { const t = e.target; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable); }
  function onKeyDown(e) {
    if (e.key === "Escape") {
      const open = [...document.querySelectorAll(".modal-backdrop")].filter((m) => !m.hidden);
      if (open.length) {
        open.forEach((m) => { if (m.id === "editModal") commitEditor(); if (m.id === "edgeModal") commitEdgeEditor(); m.hidden = true; });
        return;
      }
      closePopovers();
      if (present) stopPresentation();
      return;
    }
    if (isTyping(e)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (e.code === "Space") { spaceDown = true; stage().classList.add("panning"); e.preventDefault(); return; }
    if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === "c") { copySelection(); return; }
    if (mod && e.key.toLowerCase() === "v") { e.preventDefault(); pasteClipboard(); return; }
    if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSelection(); return; }
    if (mod && e.key.toLowerCase() === "a") { e.preventDefault(); sel.clear(); visibleNodes().forEach((n) => sel.add(n.id)); selEdge = null; renderSelectionUI(); nodeEls.forEach((el, id) => el.classList.toggle("selected", sel.has(id))); return; }
    if (mod && e.key.toLowerCase() === "f") { e.preventDefault(); $("searchInput").focus(); return; }
    if (mod && (e.key === "=" || e.key === "+")) { e.preventDefault(); zoomAt(view.k * 1.2); return; }
    if (mod && e.key === "-") { e.preventDefault(); zoomAt(view.k / 1.2); return; }
    if (e.key === "Delete" || e.key === "Backspace") { if (sel.size || selEdge) { e.preventDefault(); deleteSelection(); } return; }
    if (e.key === "Tab" && sel.size === 1) { e.preventDefault(); addChild(); return; }
    if (e.key === "Enter" && sel.size === 1) { e.preventDefault(); openEditor([...sel][0]); return; }
    if (e.key === "F2" && sel.size === 1) { openEditor([...sel][0]); return; }
    if (e.shiftKey && (e.key === "!" || e.code === "Digit1")) { fitAll(); return; }
    if (e.shiftKey && (e.key === "@" || e.code === "Digit2")) { zoomSelection(); return; }
    if (e.key === "v" || e.key === "V") { setPanTool(false); return; }
    if (e.key === "h" || e.key === "H") { setPanTool(true); return; }
    if (present && (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown")) { e.preventDefault(); presentStep(1); return; }
    if (present && (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp")) { e.preventDefault(); presentStep(-1); return; }
    if (sel.size && e.key.startsWith("Arrow")) {
      e.preventDefault();
      pushHistory();
      const step = e.shiftKey ? GRID * 5 : (prefs.snap ? GRID : 5);
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      const moving = new Set(sel);
      sel.forEach((id) => { const m = nodeById(id); if (m && m.type === "group") descendants(id).forEach((x) => moving.add(x.id)); });
      moving.forEach((id) => { const m = nodeById(id); if (m) { m.x += dx; m.y += dy; } });
      renderNodes(); renderEdges(); applySearchFilter(); drawMinimap(); save();
    }
  }
  function onKeyUp(e) { if (e.code === "Space") { spaceDown = false; stage().classList.remove("panning"); } }
  function setPanTool(on) {
    panTool = on;
    $("panTool").setAttribute("aria-pressed", String(on));
    $("selectTool").setAttribute("aria-pressed", String(!on));
    stage().classList.toggle("pan-tool", on);
  }

  // ------------------------------------------------------------------ monetization
  const PLANS = [
    { id: "monthly", name: "Monthly", price: "$2.99", period: "per month" },
    { id: "yearly", name: "Yearly", price: "$14.99", period: "per year", best: true },
    { id: "lifetime", name: "Lifetime", price: "$29.99", period: "one-time" },
  ];
  const purchaseListeners = [];
  let selectedPlan = "yearly";
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">MindMesh Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock unlimited boards and nodes, physics layouts, presentation mode and vector exports.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🗂️</span><div><b>Unlimited boards &amp; nodes</b><small>Free tier: ' + FREE_BOARDS + " boards, " + FREE_NODES + ' nodes per board</small></div></li>' +
      '<li><span>⚛️</span><div><b>Force-directed physics layout</b><small>Free tier includes radial and hierarchical layouts</small></div></li>' +
      '<li><span>▶️</span><div><b>Presentation &amp; Focus mode</b><small>Step through nodes and focus branches</small></div></li>' +
      '<li><span>🖼️</span><div><b>SVG &amp; 2x PNG export</b><small>Free tier includes JSON, Markdown and 1x PNG</small></div></li>' +
      '<li><span>▣</span><div><b>Group frames &amp; all 6 templates</b><small>Free tier includes 2 starter templates</small></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b><small>A clean canvas</small></div></li>' +
      "</ul>" +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      PLANS.map((p) => '<button type="button" class="plan' + (p.best ? " best" : "") + '" data-plan="' + p.id + '" role="radio" aria-checked="' + (p.id === selectedPlan) + '">' + (p.best ? "<em>Best Value</em>" : "") + "<b>" + p.name + '</b><span class="price">' + p.price + "</span><small>" + p.period + "</small></button>").join("") +
      "</div>" +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../mindmesh/privacy/">Privacy Policy</a> · <a href="../../mindmesh/terms/">Terms</a></p>';
    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);
  }
  function openPaywall(reason) {
    $("payLead").textContent = reason ? reason + " is part of MindMesh Pro." : "Unlock unlimited boards and nodes, physics layouts, presentation mode and vector exports.";
    $("demoPro").checked = isPro();
    openModal("proModal");
  }
  function closePaywall() { closeModal("proModal"); }
  function setPro(on, source) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
    applyProUI();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: proPreview, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    const ad = $("adSlot");
    if (ad) ad.hidden = pro || ad.dataset.hiddenByApi === "1";
    document.body.classList.toggle("has-ad", !(ad && ad.hidden));
    $("planLabel").textContent = pro ? "Pro (preview)" : "Free";
    $("boardCountLabel").textContent = ws.boards.length + (pro ? "" : " / " + FREE_BOARDS);
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    if (present && !pro) stopPresentation();
    updateStatus();
    setTimeout(drawMinimap, 0);
  }
  function restore() {
    let stored = false;
    try { stored = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
    return Promise.resolve({ pro: isPro(), demo: true });
  }
  function purchase(plan) {
    const detail = { app: SLUG, plan: plan || selectedPlan };
    window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail }));
    purchaseListeners.forEach((fn) => { try { fn(detail); } catch (e) {} });
    toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
    return Promise.resolve({ ok: false, demo: true, plan: detail.plan });
  }

  // ------------------------------------------------------------------ binding
  function bind() {
    const st = stage();
    st.addEventListener("pointerdown", onPointerDown);
    st.addEventListener("pointermove", onPointerMove);
    st.addEventListener("pointerup", onPointerUp);
    st.addEventListener("pointercancel", (e) => { pointers.delete(e.pointerId); drag = null; $("marquee").hidden = true; $("tempEdge").innerHTML = ""; st.classList.remove("connecting", "is-panning"); });
    st.addEventListener("wheel", onWheel, { passive: false });
    st.addEventListener("dblclick", onDoubleClick);
    st.addEventListener("contextmenu", (e) => { if (e.target.closest(".node") || e.target.closest("[data-edge]")) e.preventDefault(); });
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", () => { spaceDown = false; });
    window.addEventListener("resize", () => { drawMinimap(); });
    window.addEventListener("beforeunload", saveNow);
    document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });

    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => {
      if (e.target === m) { if (m.id === "editModal") commitEditor(); if (m.id === "edgeModal") commitEdgeEditor(); closeModal(m.id); }
    }));
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-close]");
      if (b) { if (b.dataset.close === "editModal") commitEditor(); if (b.dataset.close === "edgeModal") commitEdgeEditor(); closeModal(b.dataset.close); }
      if (!e.target.isConnected) return;
    if (!e.target.closest(".popover") && !e.target.closest("[aria-haspopup]") && !e.target.closest("#styleBtn") && !e.target.closest("#boardBtn") && !e.target.closest("#exportBtn")) closePopovers();
    });
    document.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".popover") && !e.target.closest(".toolbar") && !e.target.closest(".topbar") && !e.target.closest(".selbar")) closePopovers();
    }, true);

    $("undoBtn").addEventListener("click", undo);
    $("redoBtn").addEventListener("click", redo);
    $("outlineBtn").addEventListener("click", () => toggleOutline());
    $("outlineClose").addEventListener("click", () => toggleOutline(false));
    $("presentBtn").addEventListener("click", () => { if (present) stopPresentation(); else startPresentation(); });
    $("presPrev").addEventListener("click", () => presentStep(-1));
    $("presNext").addEventListener("click", () => presentStep(1));
    $("presBranch").addEventListener("click", () => { if (present) { present.branch = !present.branch; applyPresentation(); } });
    $("presExit").addEventListener("click", stopPresentation);
    $("settingsBtn").addEventListener("click", () => { $("gridToggle").checked = prefs.grid; $("snapToggle").checked = prefs.snap; $("guidesToggle").checked = prefs.guides; $("minimapToggle").checked = prefs.minimap; $("boardCountLabel").textContent = ws.boards.length + (isPro() ? "" : " / " + FREE_BOARDS); openModal("settingsModal"); });
    $("gridToggle").addEventListener("change", (e) => { prefs.grid = e.target.checked; applyView(); });
    $("snapToggle").addEventListener("change", (e) => { prefs.snap = e.target.checked; $("snapBtn").setAttribute("aria-pressed", String(prefs.snap)); save(); });
    $("guidesToggle").addEventListener("change", (e) => { prefs.guides = e.target.checked; save(); });
    $("minimapToggle").addEventListener("change", (e) => { prefs.minimap = e.target.checked; drawMinimap(); save(); });

    $("boardBtn").addEventListener("click", (e) => { e.stopPropagation(); const open = $("boardMenu").hidden; closePopovers(); if (open) { renderBoardMenu(); placePopover($("boardMenu"), $("boardBtn")); } });
    $("addBtn").addEventListener("click", (e) => { e.stopPropagation(); const open = $("addMenu").hidden; closePopovers(); if (open) { buildAddMenu(); placePopover($("addMenu"), $("addBtn")); } });
    $("layoutBtn").addEventListener("click", (e) => { e.stopPropagation(); const open = $("layoutMenu").hidden; closePopovers(); if (open) { buildLayoutMenu(); placePopover($("layoutMenu"), $("layoutBtn")); } });
    $("exportBtn").addEventListener("click", (e) => { e.stopPropagation(); const open = $("exportMenu").hidden; closePopovers(); if (open) { buildExportMenu(); placePopover($("exportMenu"), $("exportBtn")); } });
    $("styleBtn").addEventListener("click", (e) => { e.stopPropagation(); const open = $("stylePanel").hidden; closePopovers(); if (open) { buildStylePanel(); placePopover($("stylePanel"), $("styleBtn")); } });
    $("templatesBtn").addEventListener("click", openTemplates);
    $("snapBtn").addEventListener("click", () => { prefs.snap = !prefs.snap; $("snapBtn").setAttribute("aria-pressed", String(prefs.snap)); toast(prefs.snap ? "Snap to grid on" : "Snap to grid off"); save(); });
    $("selectTool").addEventListener("click", () => setPanTool(false));
    $("panTool").addEventListener("click", () => setPanTool(true));

    $("zoomIn").addEventListener("click", () => zoomAt(view.k * 1.25));
    $("zoomOut").addEventListener("click", () => zoomAt(view.k / 1.25));
    $("zoomLabel").addEventListener("click", () => zoomAt(1));
    $("fitBtn").addEventListener("click", fitAll);
    $("zoomSelBtn").addEventListener("click", zoomSelection);

    let searchTimer = null;
    $("searchInput").addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 120); });
    $("searchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); jumpToMatch(search.index + (e.shiftKey ? -1 : 1)); }
      if (e.key === "Escape") { $("searchInput").value = ""; runSearch(); $("searchInput").blur(); }
      e.stopPropagation();
    });
    $("searchNext").addEventListener("click", () => jumpToMatch(search.index + 1));
    $("searchPrev").addEventListener("click", () => jumpToMatch(search.index - 1));
    $("filterBtn").addEventListener("click", () => { const fb = $("filterBar"); fb.hidden = !fb.hidden; if (!fb.hidden) renderFilterBar(); });
    $("clearFilter").addEventListener("click", () => { search.tag = null; search.color = null; renderFilterBar(); runSearch(); });

    $("selBar").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const act = b.dataset.act;
      if (act === "edit") { if (sel.size === 1) openEditor([...sel][0]); else buildStylePanel(), placePopover($("stylePanel"), b); }
      else if (act === "child") addChild();
      else if (act === "dup") duplicateSelection();
      else if (act === "style") { buildStylePanel(); placePopover($("stylePanel"), b); }
      else if (act === "group") groupSelection();
      else if (act === "align") { buildLayoutMenu(); placePopover($("layoutMenu"), b); }
      else if (act === "delete") deleteSelection();
      else if (act === "edge-label") openEdgeEditor(selEdge);
    });

    // editor live updates
    $("editNodeTitle").addEventListener("input", () => { const n = nodeById(editingId); if (n) { n.title = $("editNodeTitle").value; refreshNode(n); renderOutline(); } });
    $("editNodeBody").addEventListener("input", () => { const n = nodeById(editingId); if (n) { n.body = $("editNodeBody").value; refreshNode(n); updatePreview(); } });
    $("editProgress").addEventListener("input", () => { const n = nodeById(editingId); if (n) { n.progress = clamp(Math.round(+$("editProgress").value || 0), 0, 100); refreshNode(n); } });
    $("editStatus").addEventListener("change", () => { const n = nodeById(editingId); if (n) { n.status = $("editStatus").value; refreshNode(n); } });
    $("editDone").addEventListener("click", () => { commitEditor(); closeModal("editModal"); });
    $("editDelete").addEventListener("click", () => { const id = editingId; editingId = null; closeModal("editModal"); if (id) { sel.clear(); sel.add(id); deleteSelection(); } });
    $("editPreview").addEventListener("click", (e) => { const c = e.target.closest(".md-check"); if (!c) return; const ta = $("editNodeBody"); ta.value = MD.toggleTask(ta.value, +c.dataset.task); ta.dispatchEvent(new Event("input")); });
    $("edgeLabel").addEventListener("input", () => { const ed = edgeById(edgeEditId); if (ed) { ed.label = $("edgeLabel").value; renderEdges(); } });
    $("edgeDelete").addEventListener("click", () => { edgeEditId = null; closeModal("edgeModal"); deleteSelection(); });

    $("importFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => importJSONText(String(reader.result));
      reader.readAsText(f);
      e.target.value = "";
    });

    // minimap
    const mm = $("minimap");
    let mmDrag = false;
    mm.addEventListener("pointerdown", (e) => { mmDrag = true; try { mm.setPointerCapture(e.pointerId); } catch (err) {} minimapNavigate(e); e.stopPropagation(); });
    mm.addEventListener("pointermove", (e) => { if (mmDrag) minimapNavigate(e); });
    mm.addEventListener("pointerup", () => { mmDrag = false; });
    mm.addEventListener("pointercancel", () => { mmDrag = false; });

    // monetization
    $("proBtn").addEventListener("click", () => openPaywall());
    $("infoPro").addEventListener("click", () => { closeModal("settingsModal"); openPaywall(); });
    $("infoRestore").addEventListener("click", restore);
    $("payCta").addEventListener("click", () => purchase(selectedPlan));
    $("restoreBtn").addEventListener("click", restore);
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
  }

  // ------------------------------------------------------------------ init
  const searchEl = $("searchInput");
  const syncSearchPlaceholder = () => { searchEl.placeholder = window.innerWidth <= 360 ? "Search..." : "Search nodes…"; };
  syncSearchPlaceholder();
  window.addEventListener("resize", syncSearchPlaceholder);
  loadAll();
  buildMonetizationUI();
  bind();
  $("snapBtn").setAttribute("aria-pressed", String(prefs.snap));
  renderAll();
  const b0 = board();
  if (b0.view && isFinite(b0.view.k)) { view.x = b0.view.x; view.y = b0.view.y; view.k = clamp(b0.view.k, MIN_ZOOM, MAX_ZOOM); applyView(); }
  else requestAnimationFrame(fitReadable);
  applyProUI();
  updateHistoryButtons();
  if (window.innerWidth >= 1100) toggleOutline(true);

  window.JonidgeMonetization = {
    app: SLUG,
    isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    showPaywall: () => openPaywall(),
    hidePaywall: () => closePaywall(),
    restorePurchases: () => restore(),
    plans: PLANS.map((p) => Object.assign({}, p)),
    onPurchase: (fn) => { if (typeof fn === "function") purchaseListeners.push(fn); return () => { const i = purchaseListeners.indexOf(fn); if (i >= 0) purchaseListeners.splice(i, 1); }; },
    purchase,
    showAdBanner: () => { const ad = $("adSlot"); ad.dataset.hiddenByApi = "0"; ad.hidden = isPro(); document.body.classList.toggle("has-ad", !ad.hidden); drawMinimap(); },
    hideAdBanner: () => { const ad = $("adSlot"); ad.dataset.hiddenByApi = "1"; ad.hidden = true; document.body.classList.remove("has-ad"); drawMinimap(); },
    adSlot: () => $("adSlot"),
  };

  window.MindMesh = {
    getBoard: () => clone(board()),
    getBoards: () => ws.boards.map((b) => ({ id: b.id, name: b.name, nodes: b.nodes.length })),
    getView: () => Object.assign({}, view),
    getSelection: () => [...sel],
    getSelectedEdge: () => selEdge,
    exportSVGString,
    exportMarkdownText: () => null,
    layouts: LAY,
    undoDepth: () => undoStack.length,
    isPresenting: () => !!present,
    importJSONText,
  };

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  /* Expansion bridge (used by expand.js) */
  window.MindMesh.api = {
    $, clamp, uid, clone, TPL, LAY, MD, TYPE_NAMES,
    ws: () => ws, board, nodeById, isPro, requirePro, toast, save, saveNow, pushHistory, renderAll, renderNodes, renderEdges,
    applyPositions, layoutNodes, fitAll, centerOn, newBoard, switchBoard, importJSONText, openModal, closeModal, openPaywall,
    download, exportSVGString, safeName, sel, view, canAddNodes, addNode, prefs: () => prefs
  };
})();
