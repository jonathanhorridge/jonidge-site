/* VectorCraft — Jonidge. Offline SVG vector illustration & icon design studio. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const G = window.VCGeom;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const SVGNS = "http://www.w3.org/2000/svg";
  const KEY_CUR = "jonidge.vectorcraft.current";
  const KEY_PRO = "jonidge.vectorcraft.proPreview";
  const FREE = { objects: 15 };
  const BLENDS = ["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion"];

  /* ================= model ================= */
  const solid = (c) => ({ type: "solid", color: c });
  function baseObj(o) {
    return Object.assign({ id: uid(), name: "Object", x: 0, y: 0, r: 0, sx: 1, sy: 1, opacity: 1, blend: "normal", visible: true, locked: false,
      fill: solid("#6c8cff"), stroke: { type: "none", color: "#1b1d2a" }, sw: 0, dash: "", cap: "butt", join: "miter", shadow: null }, o);
  }
  let doc = { name: "Untitled", artboard: { w: 512, h: 512, bg: "#ffffff", transparent: false }, objects: [] };
  let selection = []; // ids of top-level or nested objects
  let nodeSel = null; // { id, sub, idx }

  const clone = (o) => JSON.parse(JSON.stringify(o));
  function walk(list, fn, parent) { for (const o of list) { fn(o, list, parent); if (o.type === "group") walk(o.children, fn, o); } }
  function findObj(id, list) {
    if (!Array.isArray(list)) list = doc.objects;
    for (const o of list) { if (o.id === id) return o; if (o.type === "group") { const f = findObj(id, o.children); if (f) return f; } }
    return null;
  }
  function parentListOf(id, list) {
    if (!Array.isArray(list)) list = doc.objects;
    for (const o of list) { if (o.id === id) return list; if (o.type === "group") { const f = parentListOf(id, o.children); if (f) return f; } }
    return null;
  }
  function parentOf(id, list, parent) {
    if (!Array.isArray(list)) list = doc.objects;
    for (const o of list) { if (o.id === id) return parent || null; if (o.type === "group") { const f = parentOf(id, o.children, o); if (f !== undefined) return f; } }
    return undefined;
  }
  function countObjects(list) { let n = 0; for (const o of list || doc.objects) { if (o.type === "group") n += countObjects(o.children); else n++; } return n; }
  function worldMatrix(id) {
    // accumulate parent group matrices
    const chain = [];
    let cur = findObj(id);
    while (cur) { chain.unshift(cur); const p = parentOf(cur.id); cur = p || null; }
    let m = G.ident();
    for (const o of chain) m = G.mul(m, G.objMatrix(o));
    return m;
  }
  function topLevelId(id) { let cur = findObj(id); let p = parentOf(id); while (p) { cur = p; p = parentOf(p.id); } return cur ? cur.id : id; }

  /* ================= history ================= */
  const undoStack = [], redoStack = [];
  let pendingBefore = null;
  const snap = () => JSON.stringify({ doc, selection });
  function beginChange() { if (pendingBefore === null) pendingBefore = snap(); }
  function commitChange() {
    if (pendingBefore === null) return;
    const before = pendingBefore; pendingBefore = null;
    const after = snap();
    if (before === after) return;
    undoStack.push({ before, after });
    if (undoStack.length > 80) undoStack.shift();
    redoStack.length = 0;
    updateUndo(); scheduleSave();
  }
  function cancelChange() { if (pendingBefore !== null) { restore(pendingBefore); pendingBefore = null; } }
  function restore(s) { const o = JSON.parse(s); doc = o.doc; selection = o.selection.filter((id) => findObj(id)); nodeSel = null; renderAll(); }
  function change(fn) { beginChange(); fn(); commitChange(); renderAll(); }
  function undo() { if (pendingBefore !== null) commitChange(); const e = undoStack.pop(); if (!e) return; redoStack.push(e); restore(e.before); updateUndo(); scheduleSave(); toast("Undo"); }
  function redo() { const e = redoStack.pop(); if (!e) return; undoStack.push(e); restore(e.after); updateUndo(); scheduleSave(); toast("Redo"); }
  function updateUndo() { $("#undoBtn").disabled = !undoStack.length; $("#redoBtn").disabled = !redoStack.length; }

  /* ================= monetization ================= */
  let proPreview = false;
  try { proPreview = localStorage.getItem(KEY_PRO) === "1"; } catch (e) { /* ignore */ }
  const isPro = () => proPreview;
  function setProPreview(on) { proPreview = !!on; try { localStorage.setItem(KEY_PRO, proPreview ? "1" : "0"); } catch (e) { /* ignore */ } applyPlan(); }
  function applyPlan() {
    $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => { c.checked = proPreview; });
    const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.classList.toggle("pro", proPreview);
    document.body.classList.toggle("is-pro", proPreview);
    $("#adSlot").hidden = proPreview;
    document.body.classList.toggle("has-ad", !proPreview);
    $("#upgradeBtn").hidden = proPreview;
    $$("#pngScale option").forEach((o) => { o.textContent = o.value + "×" + (!isPro() && o.value !== "1" ? " (Pro)" : ""); });
    renderTemplates(); updateCount(); resizeStage();
  }
  function requirePro(reason) { if (isPro()) return true; openPaywall(reason); return false; }
  function canAdd(n) {
    if (isPro() || countObjects() + (n || 1) <= FREE.objects) return true;
    openPaywall("Free includes up to 15 objects. Upgrade to Pro for unlimited objects.");
    return false;
  }

  /* ================= view ================= */
  const svg = $("#canvas");
  const stage = $("#stage");
  const view = { zoom: 1, panX: 0, panY: 0, w: 0, h: 0 };
  const state = { tool: "select", grid: true, snap: true, rulers: true, polySides: 6, starPoints: 5, starInner: 0.45, rectRadius: 0, arrow: false, smooth: 6, alignArtboard: false };
  function resizeStage() {
    const r = stage.getBoundingClientRect();
    view.w = Math.max(1, r.width); view.h = Math.max(1, r.height);
    svg.setAttribute("width", view.w); svg.setAttribute("height", view.h);
    render();
  }
  function fitView() {
    const pad = 48;
    view.zoom = clamp(Math.min((view.w - pad * 2) / doc.artboard.w, (view.h - pad * 2) / doc.artboard.h), 0.02, 64);
    view.panX = (view.w - doc.artboard.w * view.zoom) / 2;
    view.panY = (view.h - doc.artboard.h * view.zoom) / 2;
    render();
  }
  const toWorld = (sx, sy) => ({ x: (sx - view.panX) / view.zoom, y: (sy - view.panY) / view.zoom });
  const toScreen = (p) => ({ x: p.x * view.zoom + view.panX, y: p.y * view.zoom + view.panY });
  function stagePoint(e) { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function zoomAt(nz, sx, sy) {
    nz = clamp(nz, 0.02, 64);
    if (sx === undefined) { sx = view.w / 2; sy = view.h / 2; }
    const w = toWorld(sx, sy);
    view.zoom = nz;
    view.panX = sx - w.x * nz; view.panY = sy - w.y * nz;
    render();
  }

  /* ================= bounds ================= */
  const measureCtx = document.createElement("canvas").getContext("2d");
  function localBounds(o) {
    switch (o.type) {
      case "rect": return { x: 0, y: 0, w: o.w, h: o.h };
      case "ellipse": case "polygon": case "star": return { x: 0, y: 0, w: o.rx * 2, h: o.ry * 2 };
      case "line": return { x: Math.min(0, o.x2), y: Math.min(0, o.y2), w: Math.abs(o.x2), h: Math.abs(o.y2) };
      case "path": return G.subpathBounds(o.subpaths);
      case "text": {
        measureCtx.font = (o.weight || 400) + " " + o.size + "px " + o.font;
        const m = measureCtx.measureText(o.text || "");
        const w = m.width + Math.max(0, (o.text || "").length - 1) * (o.spacing || 0);
        const x = o.align === "middle" ? -w / 2 : o.align === "end" ? -w : 0;
        return { x, y: -o.size * 0.8, w: Math.max(w, 1), h: o.size };
      }
      case "group": {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const c of o.children) {
          const b = localBounds(c); const m = G.objMatrix(c);
          for (const p of corners(b)) { const q = G.apply(m, p); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
        }
        if (x0 === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      }
    }
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  const corners = (b) => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }];
  function worldCorners(o) { const m = worldMatrix(o.id); return corners(localBounds(o)).map((p) => G.apply(m, p)); }
  function worldAABB(o) {
    const cs = worldCorners(o);
    const xs = cs.map((p) => p.x), ys = cs.map((p) => p.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  function selectionAABB() {
    const objs = selection.map(findObj).filter(Boolean);
    if (!objs.length) return null;
    const bs = objs.map(worldAABB);
    const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
    return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
  }

  /* ================= rendering ================= */
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function paintValue(paint, id, defs) {
    if (!paint || paint.type === "none") return "none";
    if (paint.type === "solid") return paint.color;
    const stops = (paint.stops || []).map((s) => '<stop offset="' + clamp(s.o, 0, 1) + '" stop-color="' + esc(s.c) + '"' + (s.a !== undefined && s.a < 1 ? ' stop-opacity="' + s.a + '"' : "") + "/>").join("");
    if (paint.type === "linear") {
      const a = ((paint.angle || 0) - 90) * Math.PI / 180;
      const x1 = 0.5 - Math.cos(a) / 2, y1 = 0.5 - Math.sin(a) / 2, x2 = 0.5 + Math.cos(a) / 2, y2 = 0.5 + Math.sin(a) / 2;
      defs.push('<linearGradient id="' + id + '" x1="' + G.r3(x1) + '" y1="' + G.r3(y1) + '" x2="' + G.r3(x2) + '" y2="' + G.r3(y2) + '">' + stops + "</linearGradient>");
    } else {
      defs.push('<radialGradient id="' + id + '" cx="0.5" cy="0.5" r="0.5">' + stops + "</radialGradient>");
    }
    return "url(#" + id + ")";
  }
  function renderObject(o, defs, forExport) {
    if (!o.visible && !forExport) return "";
    if (!o.visible && forExport) return "";
    let attrs = "";
    const m = G.objMatrix(o);
    if (m[0] !== 1 || m[1] !== 0 || m[2] !== 0 || m[3] !== 1 || m[4] !== 0 || m[5] !== 0) attrs += ' transform="' + G.matStr(m) + '"';
    if (o.opacity < 1) attrs += ' opacity="' + G.r3(o.opacity) + '"';
    if (o.blend && o.blend !== "normal") attrs += ' style="mix-blend-mode:' + o.blend + '"';
    if (o.shadow && o.shadow.on) {
      const fid = "sh-" + o.id;
      defs.push('<filter id="' + fid + '" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="' + (+o.shadow.dx || 0) + '" dy="' + (+o.shadow.dy || 0) + '" stdDeviation="' + Math.max(0, (+o.shadow.blur || 0) / 2) + '" flood-color="' + esc(o.shadow.color || "#000000") + '" flood-opacity="' + (o.shadow.opacity === undefined ? 0.45 : o.shadow.opacity) + '"/></filter>');
      attrs += ' filter="url(#' + fid + ')"';
    }
    if (o.type === "group") {
      return "<g" + attrs + ">" + o.children.map((c) => renderObject(c, defs, forExport)).join("") + "</g>";
    }
    const fill = o.type === "line" ? "none" : paintValue(o.fill, "f-" + o.id, defs);
    let strokePaint = o.stroke;
    if (o.type === "line" && (!strokePaint || strokePaint.type === "none")) strokePaint = solid("#1b1d2a");
    const stroke = paintValue(strokePaint, "s-" + o.id, defs);
    let style = ' fill="' + fill + '"';
    if (stroke !== "none" && o.sw > 0) {
      style += ' stroke="' + stroke + '" stroke-width="' + o.sw + '"';
      if (o.dash) style += ' stroke-dasharray="' + esc(o.dash) + '"';
      style += ' stroke-linecap="' + (o.cap || "butt") + '" stroke-linejoin="' + (o.join || "miter") + '"';
    } else if (o.type === "line") {
      style += ' stroke="#1b1d2a" stroke-width="' + (o.sw || 2) + '" stroke-linecap="' + (o.cap || "butt") + '"';
    }
    if (o.type === "path" && o.subpaths && o.subpaths.length > 1) style += ' fill-rule="evenodd"';
    const tag = (name, a) => "<" + name + attrs + a + style + (o.arrow && o.type === "line" ? ' marker-end="url(#arrow-' + o.id + ')"' : "") + "/>";
    if (o.arrow && o.type === "line") {
      const col = stroke !== "none" ? stroke : "#1b1d2a";
      defs.push('<marker id="arrow-' + o.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + col + '"/></marker>');
    }
    switch (o.type) {
      case "rect": return tag("rect", ' x="0" y="0" width="' + Math.max(0, o.w) + '" height="' + Math.max(0, o.h) + '"' + (o.rx ? ' rx="' + Math.min(o.rx, Math.min(o.w, o.h) / 2) + '"' : ""));
      case "ellipse": return tag("ellipse", ' cx="' + o.rx + '" cy="' + o.ry + '" rx="' + Math.max(0, o.rx) + '" ry="' + Math.max(0, o.ry) + '"');
      case "polygon": case "star": {
        const subs = G.shapeToSubpaths(o);
        return tag("polygon", ' points="' + subs[0].nodes.map((n) => G.r3(n.x) + "," + G.r3(n.y)).join(" ") + '"');
      }
      case "line": return tag("line", ' x1="0" y1="0" x2="' + G.r3(o.x2) + '" y2="' + G.r3(o.y2) + '"');
      case "path": return tag("path", ' d="' + G.subpathsToD(o.subpaths) + '"');
      case "text": return "<text" + attrs + ' x="0" y="0"' + style + ' font-family="' + esc(o.font) + '" font-weight="' + esc(o.weight) + '" font-size="' + o.size + '"' + (o.spacing ? ' letter-spacing="' + o.spacing + '"' : "") + ' text-anchor="' + (o.align || "start") + '" xml:space="preserve">' + esc(o.text) + "</text>";
    }
    return "";
  }
  function buildSVG(forExport) {
    const defs = [];
    const body = doc.objects.map((o) => renderObject(o, defs, true)).join("\n  ");
    const ab = doc.artboard;
    const bg = ab.transparent ? "" : '<rect width="' + ab.w + '" height="' + ab.h + '" fill="' + esc(ab.bg) + '"/>\n  ';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + ab.w + '" height="' + ab.h + '" viewBox="0 0 ' + ab.w + " " + ab.h + '">\n' +
      (defs.length ? "  <defs>" + defs.join("") + "</defs>\n  " : "") + bg + body + "\n</svg>\n";
  }

  let guides = []; // {x1,y1,x2,y2}
  function render() {
    if (!view.w) return;
    const z = view.zoom;
    const parts = [];
    parts.push('<defs><pattern id="checker" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#ffffff"/><rect width="8" height="8" fill="#e3e3e3"/><rect x="8" y="8" width="8" height="8" fill="#e3e3e3"/></pattern>' +
      '<pattern id="gridpat" width="' + 10 * z + '" height="' + 10 * z + '" patternUnits="userSpaceOnUse" x="' + view.panX + '" y="' + view.panY + '"><path d="M' + 10 * z + ' 0H0V' + 10 * z + '" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="1"/></pattern>' +
      '<pattern id="gridpat2" width="' + 50 * z + '" height="' + 50 * z + '" patternUnits="userSpaceOnUse" x="' + view.panX + '" y="' + view.panY + '"><path d="M' + 50 * z + ' 0H0V' + 50 * z + '" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1"/></pattern></defs>');
    const defs = [];
    const body = doc.objects.map((o) => renderObject(o, defs, false)).join("");
    if (defs.length) parts.push("<defs>" + defs.join("") + "</defs>");
    const ab = doc.artboard;
    parts.push('<g transform="translate(' + view.panX + " " + view.panY + ") scale(" + z + ')">');
    parts.push('<rect x="3" y="4" width="' + ab.w + '" height="' + ab.h + '" fill="rgba(0,0,0,0.35)"/>');
    parts.push('<rect width="' + ab.w + '" height="' + ab.h + '" fill="' + (ab.transparent ? "url(#checker)" : esc(ab.bg)) + '"/>');
    parts.push('<g clip-path="none">' + body + "</g>");
    if (state.grid && z > 0.3) {
      parts.push('<rect width="' + ab.w + '" height="' + ab.h + '" fill="url(#gridpat)" pointer-events="none"/>');
      if (z > 0.15) parts.push('<rect width="' + ab.w + '" height="' + ab.h + '" fill="url(#gridpat2)" pointer-events="none"/>');
    }
    parts.push('<rect width="' + ab.w + '" height="' + ab.h + '" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="' + 1 / z + '"/>');
    parts.push("</g>");
    parts.push(renderOverlay());
    svg.innerHTML = parts.join("");
    $("#zoomLabel").textContent = Math.round(z * 100) + "%";
    $("#stageHud").textContent = ab.w + "×" + ab.h + " · " + Math.round(z * 100) + "% · " + toolName(state.tool);
  }
  const toolName = (t) => ({ select: "Select", node: "Node edit", pen: "Pen", rect: "Rectangle", ellipse: "Ellipse", polygon: "Polygon", star: "Star", line: "Line", pencil: "Pencil", text: "Text", pan: "Pan" }[t] || t);

  function renderOverlay() {
    const out = [];
    const z = view.zoom;
    // rulers
    if (state.rulers) {
      const R = 18;
      out.push('<rect x="0" y="0" width="' + view.w + '" height="' + R + '" fill="#1d1f2e"/><rect x="0" y="0" width="' + R + '" height="' + view.h + '" fill="#1d1f2e"/>');
      let step = 10; while (step * z < 50) step *= step.toString()[0] === "1" ? 5 : 2;
      const startX = Math.floor(toWorld(R, 0).x / step) * step, endX = toWorld(view.w, 0).x;
      for (let x = startX; x <= endX; x += step) { const sx = x * z + view.panX; if (sx < R) continue; out.push('<line x1="' + sx + '" y1="' + (R - 6) + '" x2="' + sx + '" y2="' + R + '" stroke="#9a9db5"/><text x="' + (sx + 2) + '" y="10" fill="#9a9db5" font-size="9" font-family="system-ui">' + Math.round(x) + "</text>"); }
      const startY = Math.floor(toWorld(0, R).y / step) * step, endY = toWorld(0, view.h).y;
      for (let y = startY; y <= endY; y += step) { const sy = y * z + view.panY; if (sy < R) continue; out.push('<line x1="' + (R - 6) + '" y1="' + sy + '" x2="' + R + '" y2="' + sy + '" stroke="#9a9db5"/><text transform="translate(10 ' + (sy - 2) + ') rotate(-90)" fill="#9a9db5" font-size="9" font-family="system-ui">' + Math.round(y) + "</text>"); }
      out.push('<rect x="0" y="0" width="' + R + '" height="' + R + '" fill="#252839"/>');
    }
    // selection
    if (state.tool === "select" || state.tool === "node") {
      const objs = selection.map(findObj).filter(Boolean);
      for (const o of objs) {
        const cs = worldCorners(o).map(toScreen);
        out.push('<polygon points="' + cs.map((p) => p.x + "," + p.y).join(" ") + '" fill="none" stroke="#7c5cff" stroke-width="1.5"' + (objs.length > 1 ? ' stroke-dasharray="4 3"' : "") + "/>");
      }
      if (objs.length && state.tool === "select") {
        const hs = handlePositions();
        if (objs.length > 1) {
          const b = selectionAABB();
          const a = toScreen({ x: b.x, y: b.y }), c = toScreen({ x: b.x + b.w, y: b.y + b.h });
          out.push('<rect x="' + a.x + '" y="' + a.y + '" width="' + (c.x - a.x) + '" height="' + (c.y - a.y) + '" fill="none" stroke="#7c5cff" stroke-width="1"/>');
        }
        const rot = hs.find((h) => h.k === "rot");
        const top = hs.find((h) => h.k === "n");
        if (rot && top) out.push('<line x1="' + top.x + '" y1="' + top.y + '" x2="' + rot.x + '" y2="' + rot.y + '" stroke="#7c5cff"/>');
        for (const h of hs) {
          if (h.k === "rot") out.push('<circle cx="' + h.x + '" cy="' + h.y + '" r="6" fill="#ffd166" stroke="#1b1d2a" stroke-width="1.5"/>');
          else out.push('<rect x="' + (h.x - 5) + '" y="' + (h.y - 5) + '" width="10" height="10" fill="#fff" stroke="#7c5cff" stroke-width="1.5"/>');
        }
      }
    }
    if (state.tool === "node") out.push(renderNodes());
    if (pen.nodes.length) out.push(renderPenPreview());
    if (marquee) { const a = toScreen({ x: Math.min(marquee.x0, marquee.x1), y: Math.min(marquee.y0, marquee.y1) }); out.push('<rect x="' + a.x + '" y="' + a.y + '" width="' + Math.abs(marquee.x1 - marquee.x0) * z + '" height="' + Math.abs(marquee.y1 - marquee.y0) * z + '" fill="rgba(124,92,255,0.12)" stroke="#7c5cff" stroke-dasharray="4 3"/>'); }
    for (const g of guides) { const a = toScreen({ x: g.x1, y: g.y1 }), b = toScreen({ x: g.x2, y: g.y2 }); out.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#ff3f81" stroke-width="1"/>'); }
    return out.join("");
  }

  // handles for current selection in screen coords
  function handlePositions() {
    const objs = selection.map(findObj).filter(Boolean);
    if (!objs.length) return [];
    let pts; // local corners in a frame
    let toW;
    if (objs.length === 1) { const o = objs[0]; toW = worldMatrix(o.id); pts = localBounds(o); }
    else { const b = selectionAABB(); toW = G.ident(); pts = b; }
    const { x, y, w, h } = pts;
    const loc = { nw: [x, y], n: [x + w / 2, y], ne: [x + w, y], e: [x + w, y + h / 2], se: [x + w, y + h], s: [x + w / 2, y + h], sw: [x, y + h], w: [x, y + h / 2] };
    const hs = Object.keys(loc).map((k) => { const p = toScreen(G.apply(toW, { x: loc[k][0], y: loc[k][1] })); return { k, x: p.x, y: p.y }; });
    const n = hs.find((q) => q.k === "n");
    // rotation handle offset outward from n away from center
    const c = toScreen(G.apply(toW, { x: x + w / 2, y: y + h / 2 }));
    let dx = n.x - c.x, dy = n.y - c.y; const l = Math.hypot(dx, dy) || 1;
    hs.push({ k: "rot", x: n.x + dx / l * 26, y: n.y + dy / l * 26 });
    return hs;
  }

  /* ================= hit testing ================= */
  function hitTest(wp) {
    // topmost first
    const list = doc.objects;
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      if (!o.visible) continue;
      if (hitObject(o, wp)) return o;
    }
    return null;
  }
  function hitObject(o, wp) {
    const m = worldMatrix(o.id);
    const lp = G.apply(G.invert(m), wp);
    const b = localBounds(o);
    const tol = 6 / view.zoom + (o.sw || 0) / 2;
    if (o.type === "line" || (o.type === "path" && o.subpaths.every((s) => !s.closed) && (!o.fill || o.fill.type === "none"))) {
      const subs = o.type === "line" ? G.linePath(o.x2, o.y2) : o.subpaths;
      for (const sp of subs) { const pts = G.flattenSubpath(sp, 10); for (let i = 1; i < pts.length; i++) if (distSeg(lp, pts[i - 1], pts[i]) <= tol + 2 / view.zoom) return true; }
      return false;
    }
    if (lp.x < b.x - tol || lp.y < b.y - tol || lp.x > b.x + b.w + tol || lp.y > b.y + b.h + tol) return false;
    if (o.type === "ellipse") { const nx = (lp.x - o.rx) / (o.rx + tol), ny = (lp.y - o.ry) / (o.ry + tol); return nx * nx + ny * ny <= 1; }
    if (o.type === "group") {
      for (const c of o.children) if (c.visible && hitObject(c, wp)) return true;
      return lp.x >= b.x && lp.y >= b.y && lp.x <= b.x + b.w && lp.y <= b.y + b.h && o.children.length === 0;
    }
    if (o.type === "polygon" || o.type === "star" || o.type === "path") {
      const subs = G.shapeToSubpaths(o);
      let inside = false;
      for (const sp of subs) { const pts = G.flattenSubpath(sp, 10); if (pointInPoly(lp, pts)) inside = !inside; }
      if (inside) return true;
      for (const sp of subs) { const pts = G.flattenSubpath(sp, 10); for (let i = 1; i < pts.length; i++) if (distSeg(lp, pts[i - 1], pts[i]) <= tol) return true; }
      return false;
    }
    return true;
  }
  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y; const l2 = dx * dx + dy * dy;
    let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0; t = clamp(t, 0, 1);
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function pointInPoly(p, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }

  /* ================= snapping ================= */
  function snapPoint(p, exclude) {
    if (!state.snap) return p;
    const tol = 6 / view.zoom;
    let sx = null, sy = null;
    const xs = [0, doc.artboard.w / 2, doc.artboard.w], ys = [0, doc.artboard.h / 2, doc.artboard.h];
    for (const o of doc.objects) { if (exclude && exclude.has(o.id)) continue; const b = worldAABB(o); xs.push(b.x, b.x + b.w / 2, b.x + b.w); ys.push(b.y, b.y + b.h / 2, b.y + b.h); }
    for (const x of xs) if (Math.abs(p.x - x) < tol && (sx === null || Math.abs(p.x - x) < Math.abs(p.x - sx))) sx = x;
    for (const y of ys) if (Math.abs(p.y - y) < tol && (sy === null || Math.abs(p.y - y) < Math.abs(p.y - sy))) sy = y;
    let rx = sx !== null ? sx : p.x, ry = sy !== null ? sy : p.y;
    if (state.grid) { if (sx === null) rx = Math.round(p.x / 10) * 10; if (sy === null) ry = Math.round(p.y / 10) * 10; }
    guides = [];
    if (sx !== null) guides.push({ x1: sx, y1: -10000, x2: sx, y2: 10000 });
    if (sy !== null) guides.push({ x1: -10000, y1: sy, x2: 10000, y2: sy });
    return { x: rx, y: ry };
  }

  /* ================= pointer interaction ================= */
  let drag = null, marquee = null, spaceDown = false;
  const pointers = new Map();
  let pinch = null;
  const pen = { nodes: [], hover: null };
  let pencilPts = [];

  svg.addEventListener("pointerdown", (e) => {
    svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, stagePoint(e));
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, panX: view.panX, panY: view.panY };
      drag = null; marquee = null;
      return;
    }
    const sp = stagePoint(e);
    const wp = toWorld(sp.x, sp.y);
    if (state.tool === "pan" || spaceDown || e.button === 1) { drag = { kind: "pan", sx: sp.x, sy: sp.y, panX: view.panX, panY: view.panY }; return; }
    if (e.button === 2) return;
    switch (state.tool) {
      case "select": return selectDown(e, sp, wp);
      case "node": return nodeDown(e, sp, wp);
      case "pen": return penDown(e, sp, wp);
      case "rect": case "ellipse": case "polygon": case "star": case "line": {
        if (!canAdd(1)) return;
        const p = snapPoint(wp);
        drag = { kind: "create", tool: state.tool, x0: p.x, y0: p.y, x1: p.x, y1: p.y, id: null };
        return;
      }
      case "pencil": if (!canAdd(1)) return; pencilPts = [wp]; drag = { kind: "pencil" }; return;
      case "text": {
        if (!canAdd(1)) return;
        const t = promptText();
        if (t === null) return;
        change(() => { const o = baseObj({ type: "text", name: "Text", x: wp.x, y: wp.y, text: t || "Text", font: "system-ui, sans-serif", weight: "700", size: Math.round(doc.artboard.w / 10), spacing: 0, align: "start", fill: solid("#1b1d2a") }); doc.objects.push(o); selection = [o.id]; });
        setTool("select");
        return;
      }
    }
  });
  function promptText() { try { return window.prompt("Enter text", "Hello"); } catch (e) { return "Hello"; } }

  svg.addEventListener("pointermove", (e) => {
    const sp = stagePoint(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, sp);
    if (pinch && pointers.size >= 2) {
      const [a, b] = Array.from(pointers.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const nz = clamp(pinch.zoom * dist / Math.max(1, pinch.dist), 0.02, 64);
      const w = { x: (pinch.cx - pinch.panX) / pinch.zoom, y: (pinch.cy - pinch.panY) / pinch.zoom };
      view.zoom = nz; view.panX = cx - w.x * nz; view.panY = cy - w.y * nz;
      render(); return;
    }
    const wp = toWorld(sp.x, sp.y);
    if (state.tool === "pen" && pen.nodes.length) { pen.hover = wp; if (!drag) render(); }
    if (!drag) return;
    if (drag.kind === "pan") { view.panX = drag.panX + sp.x - drag.sx; view.panY = drag.panY + sp.y - drag.sy; render(); return; }
    if (drag.kind === "move") return moveDrag(e, wp);
    if (drag.kind === "resize") return resizeDrag(e, wp);
    if (drag.kind === "rotate") return rotateDrag(e, wp);
    if (drag.kind === "marquee") { marquee.x1 = wp.x; marquee.y1 = wp.y; render(); return; }
    if (drag.kind === "create") return createDrag(e, wp);
    if (drag.kind === "pencil") { const last = pencilPts[pencilPts.length - 1]; if (Math.hypot(wp.x - last.x, wp.y - last.y) > 1.5 / view.zoom) pencilPts.push(wp); drawPencilPreview(); return; }
    if (drag.kind === "pen") { drag.cur = wp; render(); return; }
    if (drag.kind === "node" || drag.kind === "handle") return nodeDrag(wp, e);
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!drag) return;
    const d = drag; drag = null;
    guides = [];
    if (d.kind === "marquee") {
      if (marquee) {
        const x0 = Math.min(marquee.x0, marquee.x1), x1 = Math.max(marquee.x0, marquee.x1), y0 = Math.min(marquee.y0, marquee.y1), y1 = Math.max(marquee.y0, marquee.y1);
        if (x1 - x0 > 2 / view.zoom || y1 - y0 > 2 / view.zoom) {
          const ids = doc.objects.filter((o) => { if (!o.visible || o.locked) return false; const b = worldAABB(o); return b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0; }).map((o) => o.id);
          selection = marquee.additive ? Array.from(new Set(selection.concat(ids))) : ids;
        }
      }
      marquee = null;
    } else if (d.kind === "create") finishCreate(d);
    else if (d.kind === "pencil") finishPencil();
    else if (d.kind === "pen") penUp(d);
    else if (d.kind === "move" || d.kind === "resize" || d.kind === "rotate" || d.kind === "node" || d.kind === "handle") commitChange();
    renderAll();
  }
  svg.addEventListener("pointerup", endPointer);
  svg.addEventListener("pointercancel", endPointer);
  svg.addEventListener("contextmenu", (e) => e.preventDefault());
  svg.addEventListener("dblclick", (e) => {
    if (state.tool === "pen") { finishPen(false); return; }
    const sp = stagePoint(e); const hit = hitTest(toWorld(sp.x, sp.y));
    if (hit && hit.type === "group") { // enter group: select child under pointer
      for (let i = hit.children.length - 1; i >= 0; i--) if (hitObject(hit.children[i], toWorld(sp.x, sp.y))) { selection = [hit.children[i].id]; renderAll(); return; }
    }
    if (hit && (hit.type === "path") && isPro()) { selection = [hit.id]; setTool("node"); }
    if (hit && hit.type === "text") { const t = window.prompt("Edit text", hit.text); if (t !== null) change(() => { hit.text = t; }); }
  });
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const sp = stagePoint(e);
    if (e.ctrlKey || e.metaKey || true) zoomAt(view.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), sp.x, sp.y);
  }, { passive: false });

  /* ---------- select tool ---------- */
  function selectDown(e, sp, wp) {
    // handles first
    if (selection.length) {
      for (const h of handlePositions()) {
        if (Math.hypot(h.x - sp.x, h.y - sp.y) <= 9) {
          if (selection.some((id) => { const o = findObj(id); return o && o.locked; })) { toast("Selection contains a locked object"); return; }
          beginChange();
          if (h.k === "rot") {
            const b = selectionAABB();
            drag = { kind: "rotate", cx: b.x + b.w / 2, cy: b.y + b.h / 2, a0: Math.atan2(wp.y - (b.y + b.h / 2), wp.x - (b.x + b.w / 2)), orig: selection.map((id) => ({ id, o: clone(findObj(id)), m: worldMatrix(id) })) };
          } else {
            drag = { kind: "resize", k: h.k, start: selectionSnapshot(), single: selection.length === 1 };
          }
          return;
        }
      }
    }
    const hit = hitTest(wp);
    if (hit) {
      const id = hit.id;
      if (e.shiftKey) { selection = selection.includes(id) ? selection.filter((x) => x !== id) : selection.concat([id]); renderAll(); return; }
      if (!selection.includes(id)) selection = [id];
      renderAll();
      if (hit.locked && selection.length === 1) return;
      beginChange();
      drag = { kind: "move", x0: wp.x, y0: wp.y, orig: selection.map((id2) => ({ id: id2, m: worldMatrix(id2), o: clone(findObj(id2)) })), startBox: selectionAABB() };
      return;
    }
    if (!e.shiftKey) selection = [];
    marquee = { x0: wp.x, y0: wp.y, x1: wp.x, y1: wp.y, additive: e.shiftKey };
    drag = { kind: "marquee" };
    renderAll();
  }
  function selectionSnapshot() {
    return selection.map((id) => ({ id, o: clone(findObj(id)), m: worldMatrix(id), b: localBounds(findObj(id)) }));
  }
  function moveByWorld(entry, dx, dy) {
    // move object by world delta: convert delta into parent space
    const o = findObj(entry.id);
    const parent = parentOf(entry.id);
    let pm = G.ident();
    if (parent) pm = worldMatrix(parent.id);
    const inv = G.invert(pm);
    const d = G.apply([inv[0], inv[1], inv[2], inv[3], 0, 0], { x: dx, y: dy });
    o.x = entry.o.x + d.x; o.y = entry.o.y + d.y;
  }
  function moveDrag(e, wp) {
    let dx = wp.x - drag.x0, dy = wp.y - drag.y0;
    if (state.snap && drag.startBox) {
      const b = drag.startBox;
      const cand = snapPoint({ x: b.x + dx, y: b.y + dy }, new Set(selection));
      const cand2 = snapPoint({ x: b.x + b.w + dx, y: b.y + b.h + dy }, new Set(selection));
      const candC = snapPoint({ x: b.x + b.w / 2 + dx, y: b.y + b.h / 2 + dy }, new Set(selection));
      // choose smallest adjustment among left/center/right
      const pick = (orig, a, c, cc) => { const opts = [[a - orig, a], [c - orig, c], [cc - orig, cc]].filter((q) => Math.abs(q[0]) > 1e-9); if (!opts.length) return orig; opts.sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])); return Math.abs(opts[0][0]) < 8 / view.zoom ? orig + opts[0][0] : orig; };
      const nx = pick(b.x + dx, cand.x, cand2.x - b.w, candC.x - b.w / 2);
      const ny = pick(b.y + dy, cand.y, cand2.y - b.h, candC.y - b.h / 2);
      dx = nx - b.x; dy = ny - b.y;
    }
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    for (const en of drag.orig) { const o = findObj(en.id); if (o && !o.locked) moveByWorld(en, dx, dy); }
    render();
  }
  function resizeDrag(e, wp) {
    const st = drag.start;
    if (drag.single) {
      const en = st[0];
      const o = findObj(en.id);
      const inv = G.invert(en.m);
      const lp = G.apply(inv, wp);
      const b = en.b;
      const k = drag.k;
      let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
      if (k.includes("w")) x0 = lp.x; if (k.includes("e")) x1 = lp.x;
      if (k.includes("n")) y0 = lp.y; if (k.includes("s")) y1 = lp.y;
      let nw = x1 - x0, nh = y1 - y0;
      if (e.shiftKey && k.length === 2 && b.w && b.h) { const s = Math.max(Math.abs(nw) / b.w, Math.abs(nh) / b.h); nw = Math.sign(nw || 1) * b.w * s; nh = Math.sign(nh || 1) * b.h * s; if (k.includes("w")) x0 = x1 - nw; if (k.includes("n")) y0 = y1 - nh; }
      const fx = b.w ? nw / b.w : 1, fy = b.h ? nh / b.h : 1;
      // new local transform: map old local bounds to new bounds: p' = (x0,y0) + (p - (b.x,b.y)) * (fx,fy)
      const L = G.mul(G.translate(x0 - b.x * fx, y0 - b.y * fy), G.scale(fx, fy));
      applyLocalMatrix(o, en.o, L);
    } else {
      // multi: scale in world space around opposite corner of selection AABB
      const bs = st.map((en) => { const cs = corners(en.b).map((p) => G.apply(en.m, p)); const xs = cs.map((p) => p.x), ys = cs.map((p) => p.y); return { x: Math.min(...xs), y: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; });
      const B = { x: Math.min(...bs.map((b) => b.x)), y: Math.min(...bs.map((b) => b.y)), x1: Math.max(...bs.map((b) => b.x1)), y1: Math.max(...bs.map((b) => b.y1)) };
      const k = drag.k;
      const ax = k.includes("w") ? B.x1 : B.x, ay = k.includes("n") ? B.y1 : B.y;
      let fx = 1, fy = 1;
      if (k.includes("e")) fx = (wp.x - ax) / ((B.x1 - B.x) || 1);
      if (k.includes("w")) fx = (ax - wp.x) / ((B.x1 - B.x) || 1);
      if (k.includes("s")) fy = (wp.y - ay) / ((B.y1 - B.y) || 1);
      if (k.includes("n")) fy = (ay - wp.y) / ((B.y1 - B.y) || 1);
      if (k === "n" || k === "s") fx = 1;
      if (k === "e" || k === "w") fy = 1;
      if (e.shiftKey) { const s = Math.max(Math.abs(fx), Math.abs(fy)); fx = Math.sign(fx || 1) * s; fy = Math.sign(fy || 1) * s; }
      const W = G.mul(G.translate(ax, ay), G.mul(G.scale(fx, fy), G.translate(-ax, -ay)));
      for (const en of st) applyWorldMatrix(en, W);
    }
    render();
  }
  // apply local-space matrix L (in object's local coords) on top of original object transform
  function applyLocalMatrix(o, orig, L) {
    const M0 = G.objMatrix(orig);
    decomposeInto(o, orig, G.mul(M0, L));
  }
  function applyWorldMatrix(en, W) {
    const o = findObj(en.id);
    const parent = parentOf(en.id);
    let pm = parent ? worldMatrix(parent.id) : G.ident();
    const newWorld = G.mul(W, en.m);
    const newLocal = G.mul(G.invert(pm), newWorld);
    decomposeInto(o, en.o, newLocal);
  }
  // Decompose matrix into translate/rotate/scale and store; geometry stays, scale absorbs size.
  function decomposeInto(o, orig, M) {
    const sx = Math.hypot(M[0], M[1]);
    let sy = Math.hypot(M[2], M[3]);
    const det = M[0] * M[3] - M[1] * M[2];
    if (det < 0) sy = -sy;
    const rot = Math.atan2(M[1], M[0]) * 180 / Math.PI;
    o.x = M[4]; o.y = M[5]; o.r = rot; o.sx = sx; o.sy = sy;
    void orig;
  }
  function rotateDrag(e, wp) {
    let a = Math.atan2(wp.y - drag.cy, wp.x - drag.cx) - drag.a0;
    let deg = a * 180 / Math.PI;
    if (e.shiftKey) deg = Math.round(deg / 15) * 15;
    const W = G.mul(G.translate(drag.cx, drag.cy), G.mul(G.rotate(deg), G.translate(-drag.cx, -drag.cy)));
    for (const en of drag.orig) applyWorldMatrix({ id: en.id, o: en.o, m: en.m }, W);
    render();
  }

  /* ---------- shape creation ---------- */
  function createDrag(e, wp) {
    let p = snapPoint(wp);
    if (e.shiftKey && drag.tool !== "line") { const d = Math.max(Math.abs(p.x - drag.x0), Math.abs(p.y - drag.y0)); p = { x: drag.x0 + Math.sign(p.x - drag.x0 || 1) * d, y: drag.y0 + Math.sign(p.y - drag.y0 || 1) * d }; }
    if (e.shiftKey && drag.tool === "line") { const a = Math.atan2(p.y - drag.y0, p.x - drag.x0); const s = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); const l = Math.hypot(p.x - drag.x0, p.y - drag.y0); p = { x: drag.x0 + Math.cos(s) * l, y: drag.y0 + Math.sin(s) * l }; }
    drag.x1 = p.x; drag.y1 = p.y;
    if (!drag.id) {
      if (Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0) < 2 / view.zoom) return;
      beginChange();
      const o = makeShape(drag.tool);
      doc.objects.push(o); drag.id = o.id; selection = [o.id];
    }
    updateShapeFromDrag(findObj(drag.id), drag);
    render();
  }
  function makeShape(tool) {
    const fill = solid(tool === "line" ? "#1b1d2a" : "#6c8cff");
    const common = { stroke: { type: "none", color: "#1b1d2a" }, sw: 0 };
    if (tool === "rect") return baseObj(Object.assign({ type: "rect", name: "Rectangle", w: 1, h: 1, rx: state.rectRadius, fill }, common));
    if (tool === "ellipse") return baseObj(Object.assign({ type: "ellipse", name: "Ellipse", rx: 1, ry: 1, fill }, common));
    if (tool === "polygon") return baseObj(Object.assign({ type: "polygon", name: "Polygon", sides: state.polySides, rx: 1, ry: 1, fill }, common));
    if (tool === "star") return baseObj(Object.assign({ type: "star", name: "Star", points: state.starPoints, inner: state.starInner, rx: 1, ry: 1, fill }, common));
    return baseObj({ type: "line", name: state.arrow ? "Arrow" : "Line", x2: 1, y2: 1, fill: { type: "none" }, stroke: solid("#1b1d2a"), sw: 4, cap: "round", arrow: state.arrow });
  }
  function updateShapeFromDrag(o, d) {
    if (!o) return;
    const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
    o.r = 0; o.sx = 1; o.sy = 1;
    if (o.type === "line") { o.x = d.x0; o.y = d.y0; o.x2 = d.x1 - d.x0; o.y2 = d.y1 - d.y0; return; }
    o.x = x; o.y = y;
    if (o.type === "rect") { o.w = w; o.h = h; }
    else { o.rx = w / 2; o.ry = h / 2; }
  }
  function finishCreate(d) {
    if (!d.id) {
      // click without drag: default size
      beginChange();
      const o = makeShape(d.tool);
      const s = Math.round(doc.artboard.w / 5);
      d.x1 = d.x0 + s; d.y1 = d.y0 + (d.tool === "line" ? 0 : s);
      updateShapeFromDrag(o, d);
      doc.objects.push(o); selection = [o.id];
    }
    commitChange();
    setTool("select");
  }

  /* ---------- pencil ---------- */
  let pencilPreview = null;
  function drawPencilPreview() { pencilPreview = pencilPts.slice(); render(); if (pencilPreview) { const pts = pencilPreview.map(toScreen); const p = document.createElementNS(SVGNS, "polyline"); p.setAttribute("points", pts.map((q) => q.x + "," + q.y).join(" ")); p.setAttribute("fill", "none"); p.setAttribute("stroke", "#ffd166"); p.setAttribute("stroke-width", "1.5"); svg.appendChild(p); } }
  function finishPencil() {
    if (pencilPts.length < 2) { pencilPts = []; return; }
    const simp = G.rdp(pencilPts, state.smooth / view.zoom * 1.2);
    const closed = simp.length > 3 && Math.hypot(simp[0].x - simp[simp.length - 1].x, simp[0].y - simp[simp.length - 1].y) < 12 / view.zoom;
    if (closed) simp.pop();
    const nodes = G.catmullRomToNodes(simp, closed);
    change(() => { const o = baseObj({ type: "path", name: "Pencil path", subpaths: [{ closed, nodes }], fill: closed ? solid("#6c8cff") : { type: "none" }, stroke: solid("#1b1d2a"), sw: closed ? 0 : 4, cap: "round", join: "round" }); doc.objects.push(o); selection = [o.id]; });
    pencilPts = []; pencilPreview = null;
  }

  /* ---------- pen tool ---------- */
  function penDown(e, sp, wp) {
    if (!pen.nodes.length && !canAdd(1)) return;
    if (pen.nodes.length > 1) {
      const f = toScreen(pen.nodes[0]);
      if (Math.hypot(f.x - sp.x, f.y - sp.y) < 10) { finishPen(true); return; }
    }
    const p = state.snap && state.grid ? { x: Math.round(wp.x / 10) * 10, y: Math.round(wp.y / 10) * 10 } : wp;
    pen.nodes.push({ x: p.x, y: p.y, ix: p.x, iy: p.y, ox: p.x, oy: p.y, s: false });
    drag = { kind: "pen", idx: pen.nodes.length - 1, start: p };
    render();
  }
  // pen drag handled in pointermove via drag.kind pen
  function penUp(d) {
    if (!d.cur) return;
    const n = pen.nodes[d.idx];
    const dx = d.cur.x - d.start.x, dy = d.cur.y - d.start.y;
    if (Math.hypot(dx, dy) * view.zoom > 4) { n.ox = n.x + dx; n.oy = n.y + dy; n.ix = n.x - dx; n.iy = n.y - dy; n.s = true; }
  }
  function renderPenPreview() {
    const out = [];
    const subs = [{ closed: false, nodes: pen.nodes }];
    const pts = pen.nodes.map(toScreen);
    const d = G.subpathsToD(subs);
    out.push('<g transform="translate(' + view.panX + " " + view.panY + ") scale(" + view.zoom + ')"><path d="' + d + '" fill="none" stroke="#7c5cff" stroke-width="' + 1.5 / view.zoom + '"/></g>');
    if (pen.hover && !drag) { const a = pts[pts.length - 1], b = toScreen(pen.hover); out.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#7c5cff" stroke-dasharray="3 3"/>'); }
    pen.nodes.forEach((n, i) => {
      const p = toScreen(n);
      if (n.s) { const a = toScreen({ x: n.ix, y: n.iy }), b = toScreen({ x: n.ox, y: n.oy }); out.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#ffd166"/><circle cx="' + a.x + '" cy="' + a.y + '" r="3.5" fill="#ffd166"/><circle cx="' + b.x + '" cy="' + b.y + '" r="3.5" fill="#ffd166"/>'); }
      out.push('<rect x="' + (p.x - 4) + '" y="' + (p.y - 4) + '" width="8" height="8" fill="' + (i === 0 ? "#ffd166" : "#fff") + '" stroke="#7c5cff" stroke-width="1.5"/>');
    });
    return out.join("");
  }
  function finishPen(closed) {
    if (pen.nodes.length < 2) { pen.nodes = []; render(); return; }
    const nodes = pen.nodes;
    pen.nodes = []; pen.hover = null;
    change(() => { const o = baseObj({ type: "path", name: "Path", subpaths: [{ closed: !!closed, nodes }], fill: closed ? solid("#6c8cff") : { type: "none" }, stroke: solid("#1b1d2a"), sw: closed ? 0 : 4, cap: "round", join: "round" }); doc.objects.push(o); selection = [o.id]; });
    setTool("select");
  }

  /* ---------- node tool ---------- */
  function editablePath() {
    if (selection.length !== 1) return null;
    const o = findObj(selection[0]);
    return o && o.type === "path" ? o : null;
  }
  function renderNodes() {
    const o = editablePath();
    if (!o) return "";
    const m = worldMatrix(o.id);
    const out = [];
    o.subpaths.forEach((sp, si) => {
      sp.nodes.forEach((n, i) => {
        const p = toScreen(G.apply(m, n));
        const sel = nodeSel && nodeSel.sub === si && nodeSel.idx === i;
        if (sel || true) {
          for (const h of ["i", "o"]) {
            const hx = n[h + "x"], hy = n[h + "y"];
            if (hx === n.x && hy === n.y) continue;
            const q = toScreen(G.apply(m, { x: hx, y: hy }));
            out.push('<line x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '" stroke="#ffd166" stroke-width="1"/><circle class="node-handle" cx="' + q.x + '" cy="' + q.y + '" r="4.5" fill="#ffd166" stroke="#1b1d2a"/>');
          }
        }
        if (n.s) out.push('<circle cx="' + p.x + '" cy="' + p.y + '" r="5" fill="' + (sel ? "#7c5cff" : "#fff") + '" stroke="#7c5cff" stroke-width="1.5"/>');
        else out.push('<rect x="' + (p.x - 4.5) + '" y="' + (p.y - 4.5) + '" width="9" height="9" fill="' + (sel ? "#7c5cff" : "#fff") + '" stroke="#7c5cff" stroke-width="1.5"/>');
      });
    });
    return out.join("");
  }
  function nodeDown(e, sp, wp) {
    const o = editablePath();
    if (o) {
      const m = worldMatrix(o.id);
      for (let si = 0; si < o.subpaths.length; si++) {
        const ns = o.subpaths[si].nodes;
        for (let i = 0; i < ns.length; i++) {
          const n = ns[i];
          for (const h of ["o", "i"]) {
            if (n[h + "x"] === n.x && n[h + "y"] === n.y) continue;
            const q = toScreen(G.apply(m, { x: n[h + "x"], y: n[h + "y"] }));
            if (Math.hypot(q.x - sp.x, q.y - sp.y) <= 8) { nodeSel = { sub: si, idx: i }; beginChange(); drag = { kind: "handle", h, id: o.id }; render(); return; }
          }
        }
      }
      for (let si = 0; si < o.subpaths.length; si++) {
        const ns = o.subpaths[si].nodes;
        for (let i = 0; i < ns.length; i++) {
          const q = toScreen(G.apply(m, ns[i]));
          if (Math.hypot(q.x - sp.x, q.y - sp.y) <= 8) { nodeSel = { sub: si, idx: i }; beginChange(); drag = { kind: "node", id: o.id, start: wp, orig: clone(ns[i]) }; render(); return; }
        }
      }
    }
    const hit = hitTest(wp);
    if (hit) {
      let target = hit;
      if (hit.type !== "path") { if (!requirePro("Pen and node editing are Pro features.")) return; convertToPath([hit.id]); target = findObj(selection[0]); }
      selection = [target.id]; nodeSel = null;
    } else selection = [];
    renderAll();
  }
  function nodeDrag(wp, e) {
    const o = findObj(drag.id); if (!o || !nodeSel) return;
    const n = o.subpaths[nodeSel.sub].nodes[nodeSel.idx];
    const inv = G.invert(worldMatrix(o.id));
    const lp = G.apply(inv, wp);
    if (drag.kind === "node") {
      const dx = lp.x - drag.orig.x, dy = lp.y - drag.orig.y;
      n.x = drag.orig.x + dx; n.y = drag.orig.y + dy;
      n.ix = drag.orig.ix + dx; n.iy = drag.orig.iy + dy;
      n.ox = drag.orig.ox + dx; n.oy = drag.orig.oy + dy;
    } else {
      const h = drag.h, other = h === "i" ? "o" : "i";
      n[h + "x"] = lp.x; n[h + "y"] = lp.y;
      const hasOther = !(n[other + "x"] === n.x && n[other + "y"] === n.y);
      if ((n.s || e.altKey === false && n.s) && hasOther) {
        const len = Math.hypot(n[other + "x"] - n.x, n[other + "y"] - n.y);
        const dx = n.x - lp.x, dy = n.y - lp.y; const l = Math.hypot(dx, dy) || 1;
        n[other + "x"] = n.x + dx / l * len; n[other + "y"] = n.y + dy / l * len;
      } else if (n.s) {
        n[other + "x"] = 2 * n.x - lp.x; n[other + "y"] = 2 * n.y - lp.y;
      }
    }
    render();
  }
  function setNodeType(smooth) {
    const o = editablePath(); if (!o || !nodeSel) { toast("Select a node first"); return; }
    change(() => {
      const sp = o.subpaths[nodeSel.sub];
      const n = sp.nodes[nodeSel.idx];
      n.s = smooth;
      if (smooth) {
        const prev = sp.nodes[nodeSel.idx - 1] || (sp.closed ? sp.nodes[sp.nodes.length - 1] : null);
        const next = sp.nodes[nodeSel.idx + 1] || (sp.closed ? sp.nodes[0] : null);
        const a = prev || n, b = next || n;
        let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const li = prev ? Math.hypot(n.x - prev.x, n.y - prev.y) / 3 : Math.hypot(next.x - n.x, next.y - n.y) / 3;
        const lo = next ? Math.hypot(next.x - n.x, next.y - n.y) / 3 : li;
        n.ix = n.x - dx * li; n.iy = n.y - dy * li; n.ox = n.x + dx * lo; n.oy = n.y + dy * lo;
      } else { n.ix = n.x; n.iy = n.y; n.ox = n.x; n.oy = n.y; }
    });
  }
  $("#nodeSmooth").addEventListener("click", () => setNodeType(true));
  $("#nodeCorner").addEventListener("click", () => setNodeType(false));
  $("#nodeDelete").addEventListener("click", () => {
    const o = editablePath(); if (!o || !nodeSel) { toast("Select a node first"); return; }
    change(() => { const sp = o.subpaths[nodeSel.sub]; if (sp.nodes.length > 2) sp.nodes.splice(nodeSel.idx, 1); nodeSel = null; });
  });
  $("#nodeAdd").addEventListener("click", () => {
    const o = editablePath(); if (!o || !nodeSel) { toast("Select a node first"); return; }
    change(() => {
      const sp = o.subpaths[nodeSel.sub];
      const a = sp.nodes[nodeSel.idx];
      const b = sp.nodes[(nodeSel.idx + 1) % sp.nodes.length];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      // de Casteljau split at t=0.5 for curves
      const p0 = { x: a.x, y: a.y }, p1 = { x: a.ox, y: a.oy }, p2 = { x: b.ix, y: b.iy }, p3 = { x: b.x, y: b.y };
      const lerp = (u, v) => ({ x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 });
      const q0 = lerp(p0, p1), q1 = lerp(p1, p2), q2 = lerp(p2, p3);
      const r0 = lerp(q0, q1), r1 = lerp(q1, q2);
      const sN = lerp(r0, r1);
      a.ox = q0.x; a.oy = q0.y; b.ix = q2.x; b.iy = q2.y;
      const nn = { x: sN.x, y: sN.y, ix: r0.x, iy: r0.y, ox: r1.x, oy: r1.y, s: true };
      void mid;
      sp.nodes.splice(nodeSel.idx + 1, 0, nn);
      nodeSel = { sub: nodeSel.sub, idx: nodeSel.idx + 1 };
    });
  });
  $("#penFinish").addEventListener("click", () => finishPen(false));

  /* ================= tools UI ================= */
  function setTool(t) {
    if ((t === "pen" || t === "node") && !requirePro("The Pen tool and Bezier node editing are Pro features.")) return;
    if (state.tool === "pen" && t !== "pen" && pen.nodes.length) finishPen(false);
    state.tool = t;
    $$(".tool").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === t)));
    $("#polyOpt").hidden = t !== "polygon";
    $("#starOpt").hidden = t !== "star"; $("#starOpt2").hidden = t !== "star";
    $("#rectOpt").hidden = t !== "rect";
    $("#lineOpt").hidden = t !== "line";
    $("#pencilOpt").hidden = t !== "pencil";
    $("#nodeOpt").hidden = t !== "node";
    $("#penOpt").hidden = t !== "pen";
    svg.style.cursor = t === "pan" ? "grab" : t === "select" ? "default" : "crosshair";
    renderAll();
  }
  $$(".tool").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));
  $("#polySides").addEventListener("change", (e) => { state.polySides = clamp(parseInt(e.target.value, 10) || 6, 3, 24); });
  $("#starPoints").addEventListener("change", (e) => { state.starPoints = clamp(parseInt(e.target.value, 10) || 5, 3, 24); });
  $("#starInner").addEventListener("change", (e) => { state.starInner = clamp(parseInt(e.target.value, 10) || 45, 5, 95) / 100; });
  $("#rectRadius").addEventListener("change", (e) => { state.rectRadius = Math.max(0, parseFloat(e.target.value) || 0); });
  $("#lineArrow").addEventListener("change", (e) => { state.arrow = e.target.checked; });
  $("#pencilSmooth").addEventListener("input", (e) => { state.smooth = +e.target.value; });
  $("#zoomIn").addEventListener("click", () => zoomAt(view.zoom * 1.25));
  $("#zoomOut").addEventListener("click", () => zoomAt(view.zoom / 1.25));
  $("#zoomFit").addEventListener("click", fitView);
  $("#gridToggle").addEventListener("change", (e) => { state.grid = e.target.checked; render(); });
  $("#snapToggle").addEventListener("change", (e) => { state.snap = e.target.checked; });
  $("#rulerToggle").addEventListener("change", (e) => { state.rulers = e.target.checked; render(); });
  $("#undoBtn").addEventListener("click", undo);
  $("#redoBtn").addEventListener("click", redo);
  function updateCount() { const n = countObjects(); $("#objCount").textContent = isPro() ? n + " objects" : n + " / " + FREE.objects + " objects"; }

  /* ================= style inspector ================= */
  BLENDS.forEach((b) => { const o = document.createElement("option"); o.value = b; o.textContent = b[0].toUpperCase() + b.slice(1); $("#objBlend").appendChild(o); });
  const selectedObjs = () => selection.map(findObj).filter(Boolean);
  function forSelected(fn) { const objs = selectedObjs(); if (!objs.length) return; change(() => objs.forEach((o) => { if (!o.locked) fn(o); })); }
  let selectedStop = 0;
  function renderStyle() {
    const objs = selectedObjs();
    const o = objs[0];
    $("#styleHint").hidden = !!o;
    const dis = !o;
    $$("#panelStyle input, #panelStyle select").forEach((el) => { el.disabled = dis; });
    if (!o) { $("#gradientEditor").hidden = true; $("#textOpts").hidden = true; $("#shapeOpts").hidden = true; return; }
    const f = o.fill || { type: "none" };
    $("#fillType").value = f.type || "none";
    const fc = f.type === "solid" ? f.color : (f.stops && f.stops[0] ? f.stops[0].c : "#6c8cff");
    $("#fillColor").value = fc; $("#fillHex").value = fc;
    const s = o.stroke || { type: "none" };
    $("#strokeType").value = o.sw > 0 ? (s.type || "solid") : "none";
    const sc = s.type === "solid" || !s.type ? (s.color || "#1b1d2a") : (s.stops && s.stops[0] ? s.stops[0].c : "#1b1d2a");
    $("#strokeColor").value = sc; $("#strokeHex").value = sc;
    $("#strokeWidth").value = o.sw || 0;
    $("#strokeDash").value = o.dash || "";
    $("#strokeCap").value = o.cap || "butt"; $("#strokeJoin").value = o.join || "miter";
    $("#objOpacity").value = Math.round(o.opacity * 100); $("#objOpacityOut").textContent = Math.round(o.opacity * 100) + "%";
    $("#objBlend").value = o.blend || "normal";
    $("#shadowOn").checked = !!(o.shadow && o.shadow.on);
    if (o.shadow) { $("#shadowX").value = o.shadow.dx; $("#shadowY").value = o.shadow.dy; $("#shadowBlur").value = o.shadow.blur; $("#shadowColor").value = o.shadow.color; }
    const grad = (f.type === "linear" || f.type === "radial") ? f : ((s.type === "linear" || s.type === "radial") && o.sw > 0 ? s : null);
    $("#gradientEditor").hidden = !grad;
    if (grad) renderGradient(grad);
    $("#textOpts").hidden = o.type !== "text";
    if (o.type === "text") { $("#textContent").value = o.text; $("#textFont").value = o.font; $("#textWeight").value = String(o.weight); $("#textSize").value = o.size; $("#textSpacing").value = o.spacing || 0; $("#textAlign").value = o.align || "start"; }
    const shapeTypes = ["rect", "polygon", "star"];
    $("#shapeOpts").hidden = !shapeTypes.includes(o.type);
    $("#shapeRadiusRow").hidden = o.type !== "rect";
    $("#shapeSidesRow").hidden = !(o.type === "polygon" || o.type === "star");
    $("#shapeInnerRow").hidden = o.type !== "star";
    if (o.type === "rect") $("#shapeRadius").value = o.rx || 0;
    if (o.type === "polygon") $("#shapeSides").value = o.sides;
    if (o.type === "star") { $("#shapeSides").value = o.points; $("#shapeInner").value = Math.round((o.inner || 0.45) * 100); }
    const b = worldAABB(o);
    $("#trX").value = Math.round(b.x * 10) / 10; $("#trY").value = Math.round(b.y * 10) / 10;
    $("#trW").value = Math.round(b.w * 10) / 10; $("#trH").value = Math.round(b.h * 10) / 10;
    $("#trR").value = Math.round((o.r || 0) * 10) / 10;
  }
  function renderGradient(g) {
    $("#gradAngleLbl").hidden = g.type !== "linear";
    $("#gradAngle").value = g.angle || 0;
    $("#gradBar").style.background = "linear-gradient(90deg," + g.stops.map((s) => s.c + " " + s.o * 100 + "%").join(",") + ")";
    const box = $("#gradStops"); box.innerHTML = "";
    g.stops.forEach((s, i) => {
      const row = document.createElement("div"); row.className = "stop";
      const c = document.createElement("input"); c.type = "color"; c.value = s.c; c.setAttribute("aria-label", "Stop color");
      const p = document.createElement("input"); p.type = "number"; p.min = 0; p.max = 100; p.value = Math.round(s.o * 100); p.setAttribute("aria-label", "Stop position");
      c.addEventListener("input", () => { s.c = c.value; render(); scheduleSave(); $("#gradBar").style.background = "linear-gradient(90deg," + g.stops.map((q) => q.c + " " + q.o * 100 + "%").join(",") + ")"; });
      c.addEventListener("change", () => commitChange());
      c.addEventListener("focus", () => beginChange());
      p.addEventListener("change", () => { beginChange(); s.o = clamp(+p.value / 100, 0, 1); g.stops.sort((a, b) => a.o - b.o); commitChange(); renderAll(); });
      row.addEventListener("click", () => { selectedStop = i; });
      row.append(c, p, document.createTextNode("%"));
      box.appendChild(row);
    });
  }
  function activeGradient() {
    const o = selectedObjs()[0]; if (!o) return null;
    if (o.fill && (o.fill.type === "linear" || o.fill.type === "radial")) return o.fill;
    if (o.stroke && (o.stroke.type === "linear" || o.stroke.type === "radial") && o.sw > 0) return o.stroke;
    return null;
  }
  $("#gradAddStop").addEventListener("click", () => { const g = activeGradient(); if (!g) return; change(() => { const last = g.stops[g.stops.length - 1]; g.stops.push({ o: Math.min(1, (last.o + (g.stops.length > 1 ? g.stops[g.stops.length - 2].o : 0)) / 2 + 0.001), c: last.c }); g.stops.sort((a, b) => a.o - b.o); }); });
  $("#gradDelStop").addEventListener("click", () => { const g = activeGradient(); if (!g || g.stops.length <= 2) return; change(() => { g.stops.splice(Math.min(selectedStop, g.stops.length - 1), 1); }); });
  $("#gradAngle").addEventListener("change", (e) => { const g = activeGradient(); if (g) change(() => { g.angle = +e.target.value || 0; }); });

  function makePaint(type, color, prev) {
    if (type === "none") return { type: "none", color };
    if (type === "solid") return solid(color);
    const base = prev && prev.type === "solid" ? prev.color : color;
    return { type, angle: 90, stops: [{ o: 0, c: base }, { o: 1, c: type === "linear" ? "#ff5ca8" : "#1b1d4a" }] };
  }
  $("#fillType").addEventListener("change", (e) => {
    const t = e.target.value;
    if ((t === "linear" || t === "radial") && !requirePro("Gradient fills are a Pro feature.")) { renderStyle(); return; }
    forSelected((o) => { o.fill = makePaint(t, $("#fillColor").value, o.fill); });
  });
  $("#strokeType").addEventListener("change", (e) => {
    const t = e.target.value;
    if ((t === "linear" || t === "radial") && !requirePro("Gradient strokes are a Pro feature.")) { renderStyle(); return; }
    forSelected((o) => { if (t === "none") { o.sw = 0; } else { o.stroke = makePaint(t, $("#strokeColor").value, o.stroke); if (!o.sw) o.sw = 2; } });
  });
  function setFillColor(c) { if (!/^#[0-9a-f]{6}$/i.test(c)) return; forSelected((o) => { if (!o.fill || o.fill.type === "none" || o.fill.type === "solid") o.fill = solid(c); else if (o.fill.stops) o.fill.stops[0].c = c; }); }
  function setStrokeColor(c) { if (!/^#[0-9a-f]{6}$/i.test(c)) return; forSelected((o) => { if (!o.stroke || o.stroke.type !== "linear" && o.stroke.type !== "radial") o.stroke = solid(c); else o.stroke.stops[0].c = c; if (!o.sw) o.sw = 2; }); }
  $("#fillColor").addEventListener("input", (e) => setFillColor(e.target.value));
  $("#fillHex").addEventListener("change", (e) => setFillColor(e.target.value.trim()));
  $("#strokeColor").addEventListener("input", (e) => setStrokeColor(e.target.value));
  $("#strokeHex").addEventListener("change", (e) => setStrokeColor(e.target.value.trim()));
  $("#strokeWidth").addEventListener("change", (e) => forSelected((o) => { o.sw = Math.max(0, +e.target.value || 0); if (o.sw && (!o.stroke || o.stroke.type === "none")) o.stroke = solid("#1b1d2a"); }));
  $("#strokeDash").addEventListener("change", (e) => forSelected((o) => { o.dash = e.target.value.replace(/[^0-9., ]/g, ""); }));
  $("#strokeCap").addEventListener("change", (e) => forSelected((o) => { o.cap = e.target.value; }));
  $("#strokeJoin").addEventListener("change", (e) => forSelected((o) => { o.join = e.target.value; }));
  $("#objOpacity").addEventListener("input", (e) => { beginChange(); selectedObjs().forEach((o) => { o.opacity = +e.target.value / 100; }); $("#objOpacityOut").textContent = e.target.value + "%"; render(); });
  $("#objOpacity").addEventListener("change", () => { commitChange(); renderAll(); });
  $("#objBlend").addEventListener("change", (e) => forSelected((o) => { o.blend = e.target.value; }));
  $("#shadowOn").addEventListener("change", (e) => {
    if (e.target.checked && !requirePro("Drop shadows are a Pro feature.")) { e.target.checked = false; return; }
    forSelected((o) => { o.shadow = { on: e.target.checked, dx: +$("#shadowX").value || 0, dy: +$("#shadowY").value || 0, blur: +$("#shadowBlur").value || 0, color: $("#shadowColor").value, opacity: 0.45 }; });
  });
  ["shadowX", "shadowY", "shadowBlur", "shadowColor"].forEach((id) => $("#" + id).addEventListener("change", () => forSelected((o) => { if (!o.shadow) o.shadow = { on: false, opacity: 0.45 }; o.shadow.dx = +$("#shadowX").value || 0; o.shadow.dy = +$("#shadowY").value || 0; o.shadow.blur = Math.max(0, +$("#shadowBlur").value || 0); o.shadow.color = $("#shadowColor").value; })));
  $("#textContent").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.text = e.target.value; }));
  $("#textFont").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.font = e.target.value; }));
  $("#textWeight").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.weight = e.target.value; }));
  $("#textSize").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.size = Math.max(1, +e.target.value || 12); }));
  $("#textSpacing").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.spacing = +e.target.value || 0; }));
  $("#textAlign").addEventListener("change", (e) => forSelected((o) => { if (o.type === "text") o.align = e.target.value; }));
  $("#shapeRadius").addEventListener("change", (e) => forSelected((o) => { if (o.type === "rect") o.rx = Math.max(0, +e.target.value || 0); }));
  $("#shapeSides").addEventListener("change", (e) => forSelected((o) => { const v = clamp(parseInt(e.target.value, 10) || 5, 3, 24); if (o.type === "polygon") o.sides = v; if (o.type === "star") o.points = v; }));
  $("#shapeInner").addEventListener("change", (e) => forSelected((o) => { if (o.type === "star") o.inner = clamp(+e.target.value || 45, 5, 95) / 100; }));
  // transform fields
  $("#trX").addEventListener("change", (e) => { const o = selectedObjs()[0]; if (!o) return; const b = worldAABB(o); const dx = (+e.target.value || 0) - b.x; change(() => moveByWorld({ id: o.id, o: clone(o) }, dx, 0)); });
  $("#trY").addEventListener("change", (e) => { const o = selectedObjs()[0]; if (!o) return; const b = worldAABB(o); const dy = (+e.target.value || 0) - b.y; change(() => moveByWorld({ id: o.id, o: clone(o) }, 0, dy)); });
  function resizeTo(dim, val) {
    const o = selectedObjs()[0]; if (!o || !(val > 0)) return;
    const b = localBounds(o);
    change(() => {
      const orig = clone(o);
      const fx = dim === "w" && b.w ? val / (b.w * Math.abs(o.sx || 1)) : 1;
      const fy = dim === "h" && b.h ? val / (b.h * Math.abs(o.sy || 1)) : 1;
      applyLocalMatrix(o, orig, G.scale(fx, fy));
    });
  }
  $("#trW").addEventListener("change", (e) => resizeTo("w", +e.target.value));
  $("#trH").addEventListener("change", (e) => resizeTo("h", +e.target.value));
  $("#trR").addEventListener("change", (e) => {
    const o = selectedObjs()[0]; if (!o) return;
    const deg = (+e.target.value || 0) - (o.r || 0);
    const cs = worldCorners(o); const cx = (cs[0].x + cs[2].x) / 2, cy = (cs[0].y + cs[2].y) / 2;
    const W = G.mul(G.translate(cx, cy), G.mul(G.rotate(deg), G.translate(-cx, -cy)));
    change(() => applyWorldMatrix({ id: o.id, o: clone(o), m: worldMatrix(o.id) }, W));
  });

  /* ================= layers panel ================= */
  function renderLayers() {
    const ul = $("#layerList"); ul.innerHTML = "";
    const add = (o, depth) => {
      const li = document.createElement("li");
      li.dataset.id = o.id;
      if (depth) li.classList.add("child");
      li.classList.toggle("active", selection.includes(o.id));
      const eye = document.createElement("button"); eye.type = "button"; eye.textContent = o.visible ? "👁" : "—"; eye.setAttribute("aria-label", (o.visible ? "Hide " : "Show ") + o.name);
      eye.addEventListener("click", (e) => { e.stopPropagation(); change(() => { o.visible = !o.visible; }); });
      const nm = document.createElement("span"); nm.className = "lname"; nm.textContent = (o.type === "group" ? "▸ " : "") + o.name;
      nm.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        const inp = document.createElement("input"); inp.className = "rename"; inp.value = o.name;
        nm.replaceWith(inp); inp.focus();
        const done = () => { const v = inp.value.trim(); if (v && v !== o.name) change(() => { o.name = v; }); else renderLayers(); };
        inp.addEventListener("blur", done); inp.addEventListener("keydown", (k) => { if (k.key === "Enter") inp.blur(); });
      });
      const lock = document.createElement("button"); lock.type = "button"; lock.textContent = o.locked ? "🔒" : "🔓"; lock.setAttribute("aria-label", (o.locked ? "Unlock " : "Lock ") + o.name);
      lock.addEventListener("click", (e) => { e.stopPropagation(); change(() => { o.locked = !o.locked; }); });
      li.append(eye, nm, lock);
      li.addEventListener("click", (e) => { if (e.shiftKey) selection = selection.includes(o.id) ? selection.filter((x) => x !== o.id) : selection.concat([o.id]); else selection = [o.id]; renderAll(); });
      ul.appendChild(li);
      if (o.type === "group") for (let i = o.children.length - 1; i >= 0; i--) add(o.children[i], depth + 1);
    };
    for (let i = doc.objects.length - 1; i >= 0; i--) add(doc.objects[i], 0);
    if (!doc.objects.length) { const li = document.createElement("li"); li.textContent = "No objects yet. Pick a shape tool and drag on the artboard."; ul.appendChild(li); }
  }

  function reorder(mode) {
    if (!selection.length) return;
    change(() => {
      const ids = new Set(selection.map(topLevelId));
      const list = doc.objects;
      if (mode === "front") { const sel = list.filter((o) => ids.has(o.id)); doc.objects = list.filter((o) => !ids.has(o.id)).concat(sel); }
      else if (mode === "back") { const sel = list.filter((o) => ids.has(o.id)); doc.objects = sel.concat(list.filter((o) => !ids.has(o.id))); }
      else if (mode === "forward") { for (let i = list.length - 2; i >= 0; i--) if (ids.has(list[i].id) && !ids.has(list[i + 1].id)) { [list[i], list[i + 1]] = [list[i + 1], list[i]]; } }
      else if (mode === "backward") { for (let i = 1; i < list.length; i++) if (ids.has(list[i].id) && !ids.has(list[i - 1].id)) { [list[i], list[i - 1]] = [list[i - 1], list[i]]; } }
    });
  }
  $("#lyUp").addEventListener("click", () => reorder("forward"));
  $("#lyDown").addEventListener("click", () => reorder("backward"));
  $("#lyFront").addEventListener("click", () => reorder("front"));
  $("#lyBack").addEventListener("click", () => reorder("back"));
  $("#arFront").addEventListener("click", () => reorder("front"));
  $("#arForward").addEventListener("click", () => reorder("forward"));
  $("#arBackward").addEventListener("click", () => reorder("backward"));
  $("#arBack").addEventListener("click", () => reorder("back"));

  function deleteSelection() {
    if (!selection.length) return;
    change(() => {
      for (const id of selection) { const list = parentListOf(id); if (!list) continue; const o = list.find((x) => x.id === id); if (o && o.locked) continue; const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
      // remove empty groups
      const clean = (list) => { for (let i = list.length - 1; i >= 0; i--) { if (list[i].type === "group") { clean(list[i].children); if (!list[i].children.length) list.splice(i, 1); } } };
      clean(doc.objects);
      selection = [];
    });
  }
  let clipboard = [];
  function copySelection() { clipboard = selection.map(findObj).filter(Boolean).map(clone); if (clipboard.length) toast("Copied " + clipboard.length); }
  function reid(o) { o.id = uid(); if (o.type === "group") o.children.forEach(reid); return o; }
  function pasteClipboard() {
    if (!clipboard.length) { toast("Nothing to paste"); return; }
    const n = clipboard.reduce((s, o) => s + (o.type === "group" ? countObjects(o.children) : 1), 0);
    if (!canAdd(n)) return;
    change(() => { const ids = []; clipboard.forEach((c) => { const o = reid(clone(c)); o.x += 20; o.y += 20; doc.objects.push(o); ids.push(o.id); }); selection = ids; });
  }
  function duplicateSelection() { copySelection(); pasteClipboard(); }
  $("#lyDel").addEventListener("click", deleteSelection);
  $("#lyDup").addEventListener("click", duplicateSelection);
  function groupSelection() {
    const ids = selection.filter((id) => doc.objects.some((o) => o.id === id));
    if (ids.length < 2) { toast("Select two or more top-level objects to group"); return; }
    change(() => {
      const items = doc.objects.filter((o) => ids.includes(o.id));
      const idx = Math.max(...items.map((o) => doc.objects.indexOf(o)));
      const g = baseObj({ type: "group", name: "Group", children: items, fill: { type: "none" } });
      doc.objects = doc.objects.filter((o) => !ids.includes(o.id));
      doc.objects.splice(Math.min(idx - items.length + 1, doc.objects.length), 0, g);
      selection = [g.id];
    });
  }
  function ungroupSelection() {
    change(() => {
      const out = [];
      for (const id of selection) {
        const o = findObj(id);
        if (!o || o.type !== "group" || parentOf(id)) continue;
        const gm = G.objMatrix(o);
        const idx = doc.objects.indexOf(o);
        const kids = o.children.map((c) => { const m = G.mul(gm, G.objMatrix(c)); decomposeInto(c, c, m); c.opacity *= o.opacity; return c; });
        doc.objects.splice(idx, 1, ...kids);
        out.push(...kids.map((k) => k.id));
      }
      if (out.length) selection = out;
    });
  }
  $("#lyGroup").addEventListener("click", groupSelection);
  $("#lyUngroup").addEventListener("click", ungroupSelection);

  /* ================= arrange ================= */
  function alignSel(mode) {
    const objs = selection.map(findObj).filter((o) => o && !o.locked);
    if (!objs.length) return;
    let ref;
    if (objs.length === 1 || state.alignArtboard) ref = { x: 0, y: 0, w: doc.artboard.w, h: doc.artboard.h };
    else ref = selectionAABB();
    change(() => {
      for (const o of objs) {
        const b = worldAABB(o);
        let dx = 0, dy = 0;
        if (mode === "left") dx = ref.x - b.x;
        if (mode === "hcenter") dx = ref.x + ref.w / 2 - (b.x + b.w / 2);
        if (mode === "right") dx = ref.x + ref.w - (b.x + b.w);
        if (mode === "top") dy = ref.y - b.y;
        if (mode === "middle") dy = ref.y + ref.h / 2 - (b.y + b.h / 2);
        if (mode === "bottom") dy = ref.y + ref.h - (b.y + b.h);
        moveByWorld({ id: o.id, o: clone(o) }, dx, dy);
      }
    });
  }
  $$("[data-align]").forEach((b) => b.addEventListener("click", () => alignSel(b.dataset.align)));
  $("#alignToArtboard").addEventListener("change", (e) => { state.alignArtboard = e.target.checked; });
  function distribute(axis) {
    const objs = selection.map(findObj).filter((o) => o && !o.locked);
    if (objs.length < 3) { toast("Select at least 3 objects to distribute"); return; }
    const items = objs.map((o) => ({ o, b: worldAABB(o) }));
    items.sort((a, b) => axis === "h" ? a.b.x - b.b.x : a.b.y - b.b.y);
    const first = items[0].b, last = items[items.length - 1].b;
    change(() => {
      if (axis === "h") {
        const total = items.reduce((s, it) => s + it.b.w, 0);
        const gap = (last.x + last.w - first.x - total) / (items.length - 1);
        let x = first.x;
        for (const it of items) { moveByWorld({ id: it.o.id, o: clone(it.o) }, x - it.b.x, 0); x += it.b.w + gap; }
      } else {
        const total = items.reduce((s, it) => s + it.b.h, 0);
        const gap = (last.y + last.h - first.y - total) / (items.length - 1);
        let y = first.y;
        for (const it of items) { moveByWorld({ id: it.o.id, o: clone(it.o) }, 0, y - it.b.y); y += it.b.h + gap; }
      }
    });
  }
  $("#distH").addEventListener("click", () => distribute("h"));
  $("#distV").addEventListener("click", () => distribute("v"));
  function flipSel(axis) {
    const objs = selection.map(findObj).filter((o) => o && !o.locked);
    if (!objs.length) return;
    const B = selectionAABB();
    const cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    const W = axis === "h" ? G.mul(G.translate(cx, 0), G.mul(G.scale(-1, 1), G.translate(-cx, 0))) : G.mul(G.translate(0, cy), G.mul(G.scale(1, -1), G.translate(0, -cy)));
    change(() => { for (const o of objs) applyWorldMatrix({ id: o.id, o: clone(o), m: worldMatrix(o.id) }, W); });
  }
  $("#flipH").addEventListener("click", () => flipSel("h"));
  $("#flipV").addEventListener("click", () => flipSel("v"));

  /* ---------- path operations ---------- */
  function bakeToPath(o) {
    // returns path object in same world placement with identity scale/rotation
    const subs = G.shapeToSubpaths(o);
    if (!subs) return null;
    const m = G.objMatrix(o);
    const p = baseObj(Object.assign({}, o, { type: "path", subpaths: G.transformSubpaths(subs, m), children: undefined }));
    p.x = 0; p.y = 0; p.r = 0; p.sx = 1; p.sy = 1;
    p.id = o.id;
    if (o.type !== "path") p.name = o.name;
    return p;
  }
  function convertToPath(ids) {
    const out = [];
    change(() => {
      for (const id of ids || selection) {
        const o = findObj(id);
        if (!o || o.type === "group" || o.type === "text" || o.locked) continue;
        const p = bakeToPath(o);
        const list = parentListOf(id);
        list.splice(list.indexOf(o), 1, p);
        out.push(p.id);
      }
      if (out.length) selection = out;
    });
    return out;
  }
  $("#opToPath").addEventListener("click", () => { if (!selection.length) return toast("Select a shape first"); convertToPath(); toast("Converted to editable path"); });
  $("#opCompound").addEventListener("click", () => {
    const objs = selection.map(findObj).filter((o) => o && o.type !== "group" && o.type !== "text" && !parentOf(o.id));
    if (objs.length < 2) { toast("Select two or more shapes to make a compound path"); return; }
    change(() => {
      const subs = [];
      for (const o of objs) { const s = G.shapeToSubpaths(o); if (s) subs.push(...G.transformSubpaths(s, G.objMatrix(o))); }
      const first = objs[0];
      const p = baseObj(Object.assign({}, first, { id: uid(), type: "path", name: "Compound path", subpaths: subs, x: 0, y: 0, r: 0, sx: 1, sy: 1 }));
      const idx = Math.min(...objs.map((o) => doc.objects.indexOf(o)));
      doc.objects = doc.objects.filter((o) => !objs.includes(o));
      doc.objects.splice(idx, 0, p);
      selection = [p.id];
    });
  });
  /* ---------- boolean operations ---------- */
  function docOrderIds() { const ids = []; walk(doc.objects, (o) => ids.push(o.id)); return ids; }
  function removeById(id) { const list = parentListOf(id); if (list) { const i = list.findIndex((o) => o.id === id); if (i >= 0) list.splice(i, 1); } }
  function shapeRingsWorld(o) {
    const rings = [];
    const collect = (obj, m) => {
      if (obj.visible === false) return;
      if (obj.type === "group") { for (const c of obj.children || []) collect(c, G.mul(m, G.objMatrix(c))); return; }
      if (obj.type === "text" || obj.type === "line") return;
      const subs = G.shapeToSubpaths(obj);
      if (!subs) return;
      const world = G.transformSubpaths(subs, m);
      for (const sp of world) {
        if (!sp.closed && sp.nodes.length < 3) continue;
        const pts = G.flattenSubpath(Object.assign({}, sp, { closed: true }), 32);
        if (pts.length >= 3) rings.push(pts);
      }
    };
    collect(o, worldMatrix(o.id));
    return rings;
  }
  const BOOL_NAMES = { union: "Union", subtract: "Subtract", intersect: "Intersect", exclude: "Exclude" };
  function runBoolean(op) {
    const order = docOrderIds();
    const picked = selectedObjs().filter((o) => o.type !== "text");
    // ignore objects whose ancestor is also selected (avoid double counting)
    const pickedIds = new Set(picked.map((o) => o.id));
    const objs = picked.filter((o) => { let p = parentOf(o.id); while (p) { if (pickedIds.has(p.id)) return false; p = parentOf(p.id); } return true; });
    objs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const shapes = objs.map((o) => ({ o, rings: shapeRingsWorld(o) })).filter((x) => x.rings.length);
    if (shapes.length < 2) { toast("Select two or more shapes to use " + BOOL_NAMES[op]); return; }
    const rings = G.booleanOp(shapes.map((x) => x.rings), op);
    if (!rings.length) { toast(op === "intersect" ? "The selected shapes do not overlap" : "The result is empty"); return; }
    const target = shapes[0].o; // bottom-most shape in stacking order lends its style
    const subs = rings.map((r) => ({ closed: true, nodes: r.map((p) => G.node(G.r3(p.x), G.r3(p.y))) }));
    change(() => {
      const targetTop = topLevelId(target.id);
      const idx = doc.objects.findIndex((o) => o.id === targetTop);
      const p = baseObj(Object.assign({}, target, { id: uid(), type: "path", name: BOOL_NAMES[op], subpaths: subs, x: 0, y: 0, r: 0, sx: 1, sy: 1 }));
      delete p.children;
      for (const x of shapes) removeById(x.o.id);
      // drop groups emptied by the operation
      const prune = (list) => { for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (o.type === "group") { prune(o.children); if (!o.children.length) list.splice(i, 1); } } };
      prune(doc.objects);
      const at = idx >= 0 ? Math.min(idx, doc.objects.length) : doc.objects.length;
      // if the target lived in a group that survived, keep result at top level anyway (world coordinates)
      doc.objects.splice(at, 0, p);
      selection = [p.id];
    });
    toast(BOOL_NAMES[op] + " applied");
  }
  $("#opUnion").addEventListener("click", () => runBoolean("union"));
  $("#opSubtract").addEventListener("click", () => runBoolean("subtract"));
  $("#opIntersect").addEventListener("click", () => runBoolean("intersect"));
  $("#opExclude").addEventListener("click", () => runBoolean("exclude"));

  $("#opRelease").addEventListener("click", () => {
    const o = selectedObjs()[0];
    if (!o || o.type !== "path" || o.subpaths.length < 2) { toast("Select a compound path"); return; }
    change(() => {
      const idx = doc.objects.indexOf(o);
      const parts = o.subpaths.map((sp, i) => baseObj(Object.assign({}, o, { id: uid(), name: "Path " + (i + 1), subpaths: G.transformSubpaths([sp], G.objMatrix(o)), x: 0, y: 0, r: 0, sx: 1, sy: 1 })));
      if (idx >= 0) doc.objects.splice(idx, 1, ...parts); else { const list = parentListOf(o.id); list.splice(list.indexOf(o), 1, ...parts); }
      selection = parts.map((p) => p.id);
    });
  });
  $("#opOutline").addEventListener("click", () => {
    const objs = selectedObjs().filter((o) => o.type !== "group" && o.type !== "text");
    if (!objs.length) { toast("Select a shape with a stroke"); return; }
    change(() => {
      const out = [];
      for (const o of objs) {
        const subs = G.shapeToSubpaths(o);
        const width = Math.max(1, o.sw || 2);
        const res = [];
        for (const sp of subs) res.push(...G.strokeOutline(G.flattenSubpath(sp, 12), width, sp.closed));
        const strokeColor = o.stroke && o.stroke.type !== "none" ? o.stroke : solid("#1b1d2a");
        const p = baseObj(Object.assign({}, o, { id: o.id, type: "path", name: o.name + " outline", subpaths: G.transformSubpaths(res, G.objMatrix(o)), fill: strokeColor, stroke: { type: "none", color: "#1b1d2a" }, sw: 0, x: 0, y: 0, r: 0, sx: 1, sy: 1 }));
        const list = parentListOf(o.id); list.splice(list.indexOf(o), 1, p);
        out.push(p.id);
      }
      selection = out;
    });
  });
  $("#opOffset").addEventListener("click", () => {
    const objs = selectedObjs().filter((o) => o.type !== "group" && o.type !== "text");
    if (!objs.length) { toast("Select a shape to offset"); return; }
    const amt = +$("#offsetAmount").value || 0;
    change(() => {
      const out = [];
      for (const o of objs) {
        const subs = G.shapeToSubpaths(o);
        const res = subs.map((sp) => ({ closed: true, nodes: G.offsetPolygon(G.flattenSubpath(sp, 12), amt, true).map((p) => G.node(p.x, p.y)) }));
        const p = baseObj(Object.assign({}, o, { id: o.id, type: "path", subpaths: G.transformSubpaths(res, G.objMatrix(o)), x: 0, y: 0, r: 0, sx: 1, sy: 1 }));
        const list = parentListOf(o.id); list.splice(list.indexOf(o), 1, p);
        out.push(p.id);
      }
      selection = out;
    });
  });

  /* ---------- artboard ---------- */
  function syncArtboardUI() {
    const ab = doc.artboard;
    $("#abW").value = ab.w; $("#abH").value = ab.h; $("#abBg").value = ab.bg; $("#abTransparent").checked = !!ab.transparent;
    const key = ab.w + "x" + ab.h;
    $("#artboardPreset").value = ["512x512", "1024x1024", "1200x630", "800x600"].includes(key) ? key : "custom";
  }
  $("#artboardPreset").addEventListener("change", (e) => {
    if (e.target.value === "custom") return;
    const [w, h] = e.target.value.split("x").map(Number);
    change(() => { doc.artboard.w = w; doc.artboard.h = h; });
    fitView();
  });
  $("#abApply").addEventListener("click", () => { const w = clamp(parseInt($("#abW").value, 10) || 512, 16, 8192), h = clamp(parseInt($("#abH").value, 10) || 512, 16, 8192); change(() => { doc.artboard.w = w; doc.artboard.h = h; }); fitView(); });
  $("#abBg").addEventListener("change", (e) => change(() => { doc.artboard.bg = e.target.value; }));
  $("#abTransparent").addEventListener("change", (e) => change(() => { doc.artboard.transparent = e.target.checked; }));

  /* ================= panels ================= */
  $$(".panel-tabs button").forEach((b) => b.addEventListener("click", () => {
    $$(".panel-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $$(".panel").forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.panel; });
  }));
  function renderAll() { selection = selection.filter((id) => findObj(id)); render(); renderStyle(); renderLayers(); updateCount(); syncArtboardUI(); }

  /* ================= save / load ================= */
  function serialize() { return { format: "vcraft", version: 1, app: "VectorCraft", name: doc.name, artboard: doc.artboard, objects: doc.objects }; }
  function deserialize(o) {
    if (!o || o.format !== "vcraft" || !Array.isArray(o.objects)) throw new Error("bad file");
    const ab = o.artboard || {};
    return { name: String(o.name || "Untitled").slice(0, 60), artboard: { w: clamp(+ab.w || 512, 16, 8192), h: clamp(+ab.h || 512, 16, 8192), bg: /^#[0-9a-f]{3,8}$/i.test(ab.bg) ? ab.bg : "#ffffff", transparent: !!ab.transparent }, objects: o.objects };
  }
  let saveTimer = 0;
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 350); }
  function saveNow() { try { localStorage.setItem(KEY_CUR, JSON.stringify(serialize())); } catch (e) { /* quota */ } }
  let lastDownload = null;
  function download(blob, filename) {
    const a = document.createElement("a"); const url = URL.createObjectURL(blob);
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    lastDownload = { blob, filename };
  }
  const safeName = () => (doc.name || "vectorcraft").replace(/[^a-z0-9\-_]+/gi, "-").replace(/^-+|-+$/g, "") || "vectorcraft";
  function loadDoc(d) { doc = d; selection = []; nodeSel = null; undoStack.length = 0; redoStack.length = 0; updateUndo(); renderAll(); fitView(); scheduleSave(); }

  /* ================= dialogs ================= */
  function openDialog(d) { if (!d.open) d.showModal(); }
  function closeDialog(d) { if (d.open) d.close(); }
  $$("dialog [data-close]").forEach((b) => b.addEventListener("click", () => closeDialog(b.closest("dialog"))));
  $$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));

  function templateDoc(t) { const b = t.build(); return { name: b.name, artboard: b.artboard, objects: b.objects.map((o) => Object.assign(baseObj({}), o, { id: uid() })), free: b.free }; }
  function renderTemplates() {
    const grid = $("#templateGrid"); grid.innerHTML = "";
    VCTemplates.forEach((t) => {
      const d = templateDoc(t);
      const b = document.createElement("button"); b.type = "button"; b.dataset.template = t.id;
      const save = doc; doc = d; const markup = buildSVG(true); doc = save;
      const holder = document.createElement("span"); holder.innerHTML = markup;
      const label = document.createElement("span"); label.textContent = d.name;
      b.append(holder, label);
      if (!d.free && !isPro()) { const tag = document.createElement("span"); tag.className = "pro-tag"; tag.textContent = "Pro"; b.appendChild(tag); }
      b.addEventListener("click", () => {
        if (!d.free && !requirePro(d.name + " is a Pro template.")) return;
        loadDoc({ name: d.name, artboard: d.artboard, objects: d.objects });
        closeDialog($("#projectDialog")); toast("Loaded template: " + d.name);
      });
      grid.appendChild(b);
    });
  }
  $("#projectBtn").addEventListener("click", () => { $("#projectName").value = doc.name; renderTemplates(); openDialog($("#projectDialog")); });
  $("#projectName").addEventListener("change", (e) => { doc.name = e.target.value.trim() || "Untitled"; scheduleSave(); });
  $("#newDocBtn").addEventListener("click", () => { loadDoc({ name: "Untitled", artboard: { w: 512, h: 512, bg: "#ffffff", transparent: false }, objects: [] }); closeDialog($("#projectDialog")); });
  $("#saveVc").addEventListener("click", () => { download(new Blob([JSON.stringify(serialize())], { type: "application/json" }), safeName() + ".vcraft"); toast("Project saved as .vcraft"); });
  $("#loadVc").addEventListener("click", () => $("#vcInput").click());
  $("#vcInput").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { loadDoc(deserialize(JSON.parse(r.result))); closeDialog($("#projectDialog")); toast("Project loaded"); } catch (err) { toast("This file is not a valid .vcraft project"); } };
    r.readAsText(f); e.target.value = "";
  });

  /* ================= export ================= */
  function showPreview(blob) { $("#exportPreviewImg").src = URL.createObjectURL(blob); $("#exportPreview").hidden = false; }
  $("#exportBtn").addEventListener("click", () => { $("#svgMarkup").value = buildSVG(true); openDialog($("#exportDialog")); });
  $("#svgExport").addEventListener("click", () => { const s = buildSVG(true); download(new Blob([s], { type: "image/svg+xml" }), safeName() + ".svg"); toast("SVG exported"); });
  $("#svgCopy").addEventListener("click", async () => {
    const s = buildSVG(true);
    $("#svgMarkup").value = s;
    try { await navigator.clipboard.writeText(s); toast("SVG markup copied"); }
    catch (e) { const ta = $("#svgMarkup"); ta.select(); try { document.execCommand("copy"); toast("SVG markup copied"); } catch (e2) { toast("Copy failed — markup is shown below"); } }
  });
  $("#pngScale").addEventListener("change", (e) => { if (e.target.value !== "1" && !requirePro("2× and 4× PNG export are Pro features.")) e.target.value = "1"; });
  $("#pngExport").addEventListener("click", () => {
    let s = +$("#pngScale").value;
    if (s !== 1 && !isPro()) s = 1;
    const ab = doc.artboard;
    let markup = buildSVG(true);
    if ($("#pngTransparent").checked && !ab.transparent) markup = markup.replace('<rect width="' + ab.w + '" height="' + ab.h + '" fill="' + esc(ab.bg) + '"/>', "");
    const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(ab.w * s); c.height = Math.round(ab.h * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((blob) => { download(blob, safeName() + "-" + s + "x.png"); showPreview(blob); toast("PNG exported at " + s + "×"); }, "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("PNG export failed"); };
    img.src = url;
  });

  /* ================= settings & paywall ================= */
  $("#settingsBtn").addEventListener("click", () => openDialog($("#settingsDialog")));
  function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); }
  $("#proBtn").addEventListener("click", () => openPaywall(""));
  $("#upgradeBtn").addEventListener("click", () => { closeDialog($("#settingsDialog")); openPaywall(""); });
  $("#adUpgrade").addEventListener("click", () => openPaywall("Pro removes the ad banner."));
  $("#proClose").addEventListener("click", () => closeDialog($("#proDialog")));
  $("#planCards").addEventListener("click", (e) => {
    const b = e.target.closest(".plan"); if (!b) return;
    $$("#planCards .plan").forEach((p) => p.setAttribute("aria-checked", String(p === b)));
    $("#planCta").textContent = "Continue with " + b.querySelector(".p-name").textContent;
  });
  $("#planCta").addEventListener("click", () => {
    const plan = $("#planCards .plan[aria-checked='true']");
    if (typeof window.JonidgeMonetization.onPurchase === "function") window.JonidgeMonetization.onPurchase(plan ? plan.dataset.plan : "yearly");
    else toast("Demo mode: purchases aren't available in the web preview. Use the Pro Preview switch to try Pro.");
  });
  function restorePurchasesFn() { toast("No previous purchases found in this web demo."); }
  $("#restoreBtn").addEventListener("click", restorePurchasesFn);
  $("#restoreBtn2").addEventListener("click", restorePurchasesFn);
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier"); }));

  /* ================= keyboard ================= */
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("button"); if (b) b.blur(); });
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    if (document.querySelector("dialog[open]")) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && k === "y") { e.preventDefault(); redo(); return; }
    if (mod && k === "c") { e.preventDefault(); copySelection(); return; }
    if (mod && k === "v") { e.preventDefault(); pasteClipboard(); return; }
    if (mod && k === "d") { e.preventDefault(); duplicateSelection(); return; }
    if (mod && k === "g") { e.preventDefault(); if (e.shiftKey) ungroupSelection(); else groupSelection(); return; }
    if (mod && k === "a") { e.preventDefault(); selection = doc.objects.filter((o) => !o.locked).map((o) => o.id); renderAll(); return; }
    if (mod) return;
    const map = { v: "select", a: "node", p: "pen", r: "rect", e: "ellipse", s: "star", l: "line", n: "pencil", t: "text", h: "pan" };
    if (map[k]) { setTool(map[k]); return; }
    if (k === " ") { spaceDown = true; e.preventDefault(); return; }
    if (k === "enter" && state.tool === "pen") { finishPen(false); return; }
    if (k === "escape") { if (pen.nodes.length) { pen.nodes = []; } if (drag) { cancelChange(); drag = null; } selection = []; marquee = null; renderAll(); return; }
    if (k === "delete" || k === "backspace") { e.preventDefault(); if (state.tool === "node" && nodeSel) $("#nodeDelete").click(); else deleteSelection(); return; }
    if (k.startsWith("arrow") && selection.length) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const dx = k === "arrowleft" ? -step : k === "arrowright" ? step : 0;
      const dy = k === "arrowup" ? -step : k === "arrowdown" ? step : 0;
      change(() => { for (const id of selection) { const o = findObj(id); if (o && !o.locked) moveByWorld({ id, o: clone(o) }, dx, dy); } });
    }
    if (e.key === "+" || e.key === "=") zoomAt(view.zoom * 1.25);
    if (e.key === "-") zoomAt(view.zoom / 1.25);
  });
  window.addEventListener("keyup", (e) => { if (e.key === " ") spaceDown = false; });

  /* ================= toast ================= */
  let toastTimer = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }

  /* ================= init ================= */
  try { const raw = localStorage.getItem(KEY_CUR); if (raw) doc = deserialize(JSON.parse(raw)); } catch (e) { /* ignore */ }
  setTool("select");
  applyPlan();
  updateUndo();
  requestAnimationFrame(() => { resizeStage(); fitView(); });
  window.addEventListener("resize", () => resizeStage());
  if (window.ResizeObserver) new ResizeObserver(() => resizeStage()).observe(stage);
  window.addEventListener("pagehide", saveNow);

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  window.JonidgeMonetization = {
    app: "vectorcraft", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restorePurchasesFn,
    plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
    onPurchase: null,
    showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resizeStage(); } },
    hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resizeStage(); }
  };
  window.VectorCraft = {
    getDoc: () => clone(serialize()),
    selection: () => selection.slice(),
    view: () => ({ zoom: view.zoom, panX: view.panX, panY: view.panY, rect: svg.getBoundingClientRect().toJSON() }),
    svg: () => buildSVG(true),
    undoDepth: () => undoStack.length,
    lastDownload: () => lastDownload,
    select: (ids) => { selection = ids.slice(); renderAll(); },
    handles: () => handlePositions()
  };
  /* Expansion bridge (used by expand.js) */
  window.VectorCraft.api = {
    $, $$, clamp, uid, clone, G, FREE, BLENDS, solid,
    doc: () => doc, selection: () => selection, setSelection: (ids) => { selection = ids.slice(); },
    selectedObjs: () => selectedObjs(),
    baseObj, change, beginChange, commitChange, undo, redo, renderAll, render, toast,
    isPro, requirePro, canAdd, loadDoc, serialize, deserialize, saveNow, download, buildSVG,
    bakeToPath, shapeRingsWorld, worldAABB, worldMatrix, findObj, parentListOf, removeById, topLevelId, docOrderIds, reid,
    fitView, svg: () => svg, view, countObjects, safeName
  };
})();
