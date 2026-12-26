/* PixelForge Studio — Jonidge. Offline pixel art & sprite animation studio. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const KEY_CUR = "jonidge.pixelforge.current";
  const KEY_GAL = "jonidge.pixelforge.gallery";
  const KEY_PRO = "jonidge.pixelforge.proPreview";
  const KEY_RECENT = "jonidge.pixelforge.recent";
  const KEY_CUSTOM_PAL = "jonidge.pixelforge.customPalettes";
  const FREE = { layers: 3, frames: 6, size: 32, pngScale: 4 };

  /* ================= color helpers ================= */
  function hexToRgba(h) {
    h = String(h || "").trim().replace(/^#/, "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 6) h += "ff";
    if (!/^[0-9a-f]{8}$/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), parseInt(h.slice(6, 8), 16)];
  }
  const h2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  function rgbaToHex(c, alpha) { return "#" + h2(c[0]) + h2(c[1]) + h2(c[2]) + (alpha && c[3] !== 255 ? h2(c[3]) : ""); }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx ? d / mx : 0, mx];
  }
  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function b64encode(u8) { let s = ""; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  function b64decode(str) { const bin = atob(str); const u8 = new Uint8ClampedArray(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; }

  /* ================= document model ================= */
  const BLENDS = [["source-over", "Normal"], ["multiply", "Multiply"], ["screen", "Screen"], ["overlay", "Overlay"], ["darken", "Darken"], ["lighten", "Lighten"], ["color-dodge", "Color Dodge"], ["color-burn", "Color Burn"], ["hard-light", "Hard Light"], ["soft-light", "Soft Light"], ["difference", "Difference"], ["exclusion", "Exclusion"], ["lighter", "Add"]];

  function newLayer(name, w, h) { return { id: uid(), name, visible: true, opacity: 1, blend: "source-over", locked: false, px: new Uint8ClampedArray(w * h * 4) }; }
  function newDoc(w, h, name) {
    return { id: uid(), name: name || "Untitled", w, h, fps: 8, frames: [{ id: uid(), layers: [newLayer("Layer 1", w, h)] }] };
  }
  let doc = newDoc(32, 32, "My sprite");
  let curFrame = 0, curLayer = 0;
  const frame = () => doc.frames[curFrame];
  const layer = () => frame().layers[curLayer];

  /* ================= monetization ================= */
  let proPreview = false;
  try { proPreview = localStorage.getItem(KEY_PRO) === "1"; } catch (e) { /* ignore */ }
  const isPro = () => proPreview;
  function setProPreview(on) {
    proPreview = !!on;
    try { localStorage.setItem(KEY_PRO, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
    applyPlan();
  }
  function applyPlan() {
    $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => { c.checked = proPreview; });
    const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.classList.toggle("pro", proPreview);
    document.body.classList.toggle("is-pro", proPreview);
    $("#adSlot").hidden = proPreview;
    document.body.classList.toggle("has-ad", !proPreview);
    $("#upgradeBtn").hidden = proPreview;
    if (!proPreview && state.tile) { state.tile = false; $("#tileToggle").checked = false; }
    if (!proPreview && Math.max(doc.w, doc.h) > FREE.size) { /* keep existing art viewable; editing still allowed */ }
    fillScaleSelects();
    renderPalettes(); renderTemplates(); renderLayers(); renderFrames(); render(); resizeStage();
  }
  function requirePro(reason) { if (isPro()) return true; openPaywall(reason); return false; }

  /* ================= editor state ================= */
  const state = {
    tool: "pencil", brush: 1, shapeFilled: false, fillMode: "contiguous", dither: 2, ditherMix: 2,
    mirror: "none", zoom: 8, panX: 0, panY: 0, grid: true, tile: false, onion: false,
    primary: [255, 205, 117, 255], secondary: [26, 28, 44, 255], activeSlot: "primary",
    playing: false, playMode: "loop", previewScale: 2,
    paletteId: "picoglow", customPalettes: [], recent: []
  };
  let selection = null; // {x,y,w,h}
  let floating = null; // {px, w, h, x, y}
  let clipboard = null; // {px, w, h}

  /* ================= history (memory-efficient: per-layer before/after) ================= */
  const undoStack = [], redoStack = [];
  const HISTORY_LIMIT = 80;
  let pending = null; // stroke capture
  function beginStroke() { const L = layer(); pending = { f: curFrame, l: curLayer, layerId: L.id, before: new Uint8ClampedArray(L.px) }; }
  function endStroke(label) {
    if (!pending) return;
    const p = pending; pending = null;
    const fr = doc.frames[p.f]; if (!fr) return;
    const L = fr.layers.find((x) => x.id === p.layerId); if (!L) return;
    if (L.px.length === p.before.length && L.px.every((v, i) => v === p.before[i])) return;
    pushHistory({ type: "pixels", label, frameId: fr.id, layerId: L.id, before: p.before, after: new Uint8ClampedArray(L.px) });
  }
  function snapshotDoc() {
    return { w: doc.w, h: doc.h, fps: doc.fps, name: doc.name, curFrame, curLayer,
      frames: doc.frames.map((f) => ({ id: f.id, layers: f.layers.map((L) => Object.assign({}, L, { px: new Uint8ClampedArray(L.px) })) })) };
  }
  function restoreDoc(s) {
    doc.w = s.w; doc.h = s.h; doc.fps = s.fps; doc.name = s.name;
    doc.frames = s.frames.map((f) => ({ id: f.id, layers: f.layers.map((L) => Object.assign({}, L, { px: new Uint8ClampedArray(L.px) })) }));
    curFrame = clamp(s.curFrame, 0, doc.frames.length - 1);
    curLayer = clamp(s.curLayer, 0, frame().layers.length - 1);
  }
  function pushHistory(entry) {
    undoStack.push(entry);
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    updateUndoButtons(); scheduleSave();
  }
  function commitDocChange(label, fn) {
    const before = snapshotDoc();
    fn();
    pushHistory({ type: "doc", label, before, after: snapshotDoc() });
    afterDocChange();
  }
  function applyEntry(entry, dir) {
    if (entry.type === "pixels") {
      const fr = doc.frames.find((f) => f.id === entry.frameId); if (!fr) return;
      const L = fr.layers.find((l) => l.id === entry.layerId); if (!L) return;
      L.px.set(dir === "undo" ? entry.before : entry.after);
      curFrame = doc.frames.indexOf(fr); curLayer = fr.layers.indexOf(L);
    } else restoreDoc(dir === "undo" ? entry.before : entry.after);
  }
  function undo() { commitFloating(); const e = undoStack.pop(); if (!e) return; applyEntry(e, "undo"); redoStack.push(e); afterDocChange(); scheduleSave(); toast("Undo: " + (e.label || "")); }
  function redo() { commitFloating(); const e = redoStack.pop(); if (!e) return; applyEntry(e, "redo"); undoStack.push(e); afterDocChange(); scheduleSave(); toast("Redo: " + (e.label || "")); }
  function updateUndoButtons() { $("#undoBtn").disabled = !undoStack.length; $("#redoBtn").disabled = !redoStack.length; }
  function afterDocChange() {
    curFrame = clamp(curFrame, 0, doc.frames.length - 1);
    curLayer = clamp(curLayer, 0, frame().layers.length - 1);
    selection = null; floating = null;
    updateUndoButtons(); renderLayers(); renderFrames(); render(); renderPreview();
  }

  /* ================= pixel operations ================= */
  function setPx(L, x, y, c) {
    if (x < 0 || y < 0 || x >= doc.w || y >= doc.h) return;
    const i = (y * doc.w + x) * 4;
    L.px[i] = c[0]; L.px[i + 1] = c[1]; L.px[i + 2] = c[2]; L.px[i + 3] = c[3];
  }
  function getPx(L, x, y) { const i = (y * doc.w + x) * 4; return [L.px[i], L.px[i + 1], L.px[i + 2], L.px[i + 3]]; }
  const sameColor = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

  function mirrorPoints(x, y) {
    const pts = [[x, y]];
    const mx = doc.w - 1 - x, my = doc.h - 1 - y;
    if (state.mirror === "h" || state.mirror === "quad") pts.push([mx, y]);
    if (state.mirror === "v" || state.mirror === "quad") pts.push([x, my]);
    if (state.mirror === "quad") pts.push([mx, my]);
    return pts;
  }
  // stamp a square brush centered on (x,y)
  function stamp(L, x, y, size, colorFn) {
    const o = Math.floor((size - 1) / 2);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const px = x - o + i, py = y - o + j;
      for (const [sx, sy] of mirrorPoints(px, py)) {
        const c = colorFn(sx, sy);
        if (c) setPx(L, sx, sy, c);
      }
    }
  }
  const BAYER2 = [[0, 2], [3, 1]], BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  function ditherColor(x, y) {
    const m = state.dither === 4 ? BAYER4 : BAYER2;
    const n = m.length;
    const t = m[((y % n) + n) % n][((x % n) + n) % n];
    return t < state.ditherMix ? state.primary : state.secondary;
  }
  function paintDot(L, x, y, erase) {
    if (state.tool === "dither" && !erase) stamp(L, x, y, state.brush, (sx, sy) => ditherColor(sx, sy));
    else stamp(L, x, y, state.brush, () => (erase ? [0, 0, 0, 0] : state.primary));
  }
  function linePoints(x0, y0, x1, y1) {
    const pts = [];
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      pts.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return pts;
  }
  function drawLine(L, x0, y0, x1, y1, erase) { for (const [x, y] of linePoints(x0, y0, x1, y1)) paintDot(L, x, y, erase); }

  function drawRect(L, x0, y0, x1, y1, filled) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1);
    const put = (x, y) => { for (const [sx, sy] of mirrorPoints(x, y)) setPx(L, sx, sy, state.primary); };
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      if (filled || x === xa || x === xb || y === ya || y === yb) put(x, y);
    }
  }

  // Midpoint ellipse algorithm (outline), with horizontal spans for filled mode.
  function ellipsePoints(cx, cy, rx, ry) {
    const pts = [];
    const plot = (x, y) => { pts.push([cx + x, cy + y], [cx - x, cy + y], [cx + x, cy - y], [cx - x, cy - y]); };
    if (rx === 0 && ry === 0) return [[cx, cy]];
    if (rx === 0) { for (let y = -ry; y <= ry; y++) pts.push([cx, cy + y]); return pts; }
    if (ry === 0) { for (let x = -rx; x <= rx; x++) pts.push([cx + x, cy]); return pts; }
    let x = 0, y = ry;
    const rx2 = rx * rx, ry2 = ry * ry;
    let dx = 2 * ry2 * x, dy = 2 * rx2 * y;
    let d1 = ry2 - rx2 * ry + 0.25 * rx2;
    plot(x, y);
    while (dx < dy) {
      x++; dx += 2 * ry2;
      if (d1 < 0) d1 += dx + ry2;
      else { y--; dy -= 2 * rx2; d1 += dx - dy + ry2; }
      plot(x, y);
    }
    let d2 = ry2 * (x + 0.5) * (x + 0.5) + rx2 * (y - 1) * (y - 1) - rx2 * ry2;
    while (y > 0) {
      y--; dy -= 2 * rx2;
      if (d2 > 0) d2 += rx2 - dy;
      else { x++; dx += 2 * ry2; d2 += dx - dy + rx2; }
      plot(x, y);
    }
    return pts;
  }
  function drawEllipse(L, x0, y0, x1, y1, filled) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1);
    const put = (x, y) => { for (const [sx, sy] of mirrorPoints(x, y)) setPx(L, sx, sy, state.primary); };
    const w = xb - xa + 1, h = yb - ya + 1;
    if (w === 1 || h === 1) { for (const [x, y] of linePoints(xa, ya, xb, yb)) put(x, y); return; }
    // Midpoint ellipse on integer radii; even sizes use twin centres so the outline stays symmetric.
    const rx = Math.floor((w - 1) / 2), ry = Math.floor((h - 1) / 2);
    const cxl = xa + rx, cxr = xb - rx, cyt = ya + ry, cyb = yb - ry;
    const spans = new Map();
    for (const [dx, dy] of ellipsePoints(0, 0, rx, ry)) {
      const X = dx <= 0 ? cxl + dx : cxr + dx;
      const Y = dy <= 0 ? cyt + dy : cyb + dy;
      const xs = dx === 0 && cxl !== cxr ? [cxl, cxr] : [X];
      const ys = dy === 0 && cyt !== cyb ? [cyt, cyb] : [Y];
      for (const yy of ys) for (const xx of xs) {
        if (xx < xa || xx > xb || yy < ya || yy > yb) continue;
        const s = spans.get(yy);
        if (!s) spans.set(yy, [xx, xx]); else { s[0] = Math.min(s[0], xx); s[1] = Math.max(s[1], xx); }
        if (!filled) put(xx, yy);
      }
    }
    if (filled) for (const [yy, [sx, ex]] of spans) for (let xx = sx; xx <= ex; xx++) put(xx, yy);
  }

  function floodFill(L, x, y) {
    if (x < 0 || y < 0 || x >= doc.w || y >= doc.h) return;
    const target = getPx(L, x, y);
    const repl = state.primary;
    if (sameColor(target, repl)) return;
    if (state.fillMode === "global") {
      for (let j = 0; j < doc.h; j++) for (let i = 0; i < doc.w; i++) if (sameColor(getPx(L, i, j), target)) setPx(L, i, j, repl);
      return;
    }
    const stack = [[x, y]];
    const seen = new Uint8Array(doc.w * doc.h);
    while (stack.length) {
      const [cx, cy] = stack.pop();
      if (cx < 0 || cy < 0 || cx >= doc.w || cy >= doc.h) continue;
      const k = cy * doc.w + cx;
      if (seen[k]) continue;
      seen[k] = 1;
      if (!sameColor(getPx(L, cx, cy), target)) continue;
      setPx(L, cx, cy, repl);
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  }

  /* ================= compositing ================= */
  const comp = document.createElement("canvas");
  const cctx = comp.getContext("2d");
  const tmp = document.createElement("canvas");
  const tctx = tmp.getContext("2d");
  function compositeFrame(fi, opts) {
    opts = opts || {};
    const fr = doc.frames[fi];
    comp.width = doc.w; comp.height = doc.h;
    cctx.clearRect(0, 0, doc.w, doc.h);
    tmp.width = doc.w; tmp.height = doc.h;
    fr.layers.forEach((L, li) => {
      if (!L.visible) return;
      tctx.clearRect(0, 0, doc.w, doc.h);
      const img = tctx.createImageData(doc.w, doc.h);
      img.data.set(L.px);
      if (opts.floating && fi === curFrame && li === curLayer && floating) blitFloating(img.data);
      tctx.putImageData(img, 0, 0);
      cctx.globalAlpha = L.opacity;
      cctx.globalCompositeOperation = L.blend === "source-over" && li === 0 ? "source-over" : L.blend;
      cctx.drawImage(tmp, 0, 0);
    });
    cctx.globalAlpha = 1; cctx.globalCompositeOperation = "source-over";
    const out = document.createElement("canvas");
    out.width = doc.w; out.height = doc.h;
    out.getContext("2d").drawImage(comp, 0, 0);
    return out;
  }
  function framePixels(fi) { const c = compositeFrame(fi); return c.getContext("2d").getImageData(0, 0, doc.w, doc.h).data; }
  function blitFloating(data) {
    for (let j = 0; j < floating.h; j++) for (let i = 0; i < floating.w; i++) {
      const s = (j * floating.w + i) * 4;
      if (floating.px[s + 3] === 0) continue;
      const x = floating.x + i, y = floating.y + j;
      if (x < 0 || y < 0 || x >= doc.w || y >= doc.h) continue;
      const d = (y * doc.w + x) * 4;
      data[d] = floating.px[s]; data[d + 1] = floating.px[s + 1]; data[d + 2] = floating.px[s + 2]; data[d + 3] = floating.px[s + 3];
    }
  }

  /* ================= view rendering ================= */
  const view = $("#view");
  const vctx = view.getContext("2d");
  const stage = $("#stage");
  let viewW = 0, viewH = 0, dpr = 1;
  function resizeStage() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = stage.getBoundingClientRect();
    viewW = Math.max(1, Math.floor(r.width)); viewH = Math.max(1, Math.floor(r.height));
    view.width = Math.floor(viewW * dpr); view.height = Math.floor(viewH * dpr);
    render();
  }
  function fitZoom() {
    const tiles = state.tile ? 3 : 1;
    const z = Math.floor(Math.min((viewW - 24) / (doc.w * tiles), (viewH - 24) / (doc.h * tiles)));
    state.zoom = clamp(z, 1, 32);
    centerView();
  }
  function centerView() {
    const tiles = state.tile ? 3 : 1;
    state.panX = Math.round((viewW - doc.w * tiles * state.zoom) / 2);
    state.panY = Math.round((viewH - doc.h * tiles * state.zoom) / 2);
  }
  function screenToPixel(cx, cy) {
    const r = view.getBoundingClientRect();
    const x = cx - r.left, y = cy - r.top;
    let px = Math.floor((x - state.panX) / state.zoom), py = Math.floor((y - state.panY) / state.zoom);
    if (state.tile) { px = ((px % doc.w) + doc.w) % doc.w; py = ((py % doc.h) + doc.h) % doc.h; }
    return [px, py, x, y];
  }
  function tinted(srcCanvas, color) {
    const c = document.createElement("canvas"); c.width = doc.w; c.height = doc.h;
    const g = c.getContext("2d");
    g.drawImage(srcCanvas, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = color; g.fillRect(0, 0, doc.w, doc.h);
    return c;
  }
  function render() {
    if (!viewW) return;
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.fillStyle = "#0e0f17"; vctx.fillRect(0, 0, viewW, viewH);
    const z = state.zoom;
    const tiles = state.tile ? 3 : 1;
    const cur = compositeFrame(curFrame, { floating: true });
    vctx.imageSmoothingEnabled = false;
    const offsets = [];
    for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) offsets.push([tx, ty]);
    for (const [tx, ty] of offsets) {
      const ox = state.panX + tx * doc.w * z, oy = state.panY + ty * doc.h * z;
      const center = tiles === 1 || (tx === 1 && ty === 1);
      // checkerboard
      const cs = Math.max(2, Math.min(8, z));
      vctx.save(); vctx.beginPath(); vctx.rect(ox, oy, doc.w * z, doc.h * z); vctx.clip();
      for (let y = 0; y < doc.h * z; y += cs) for (let x = 0; x < doc.w * z; x += cs) {
        vctx.fillStyle = ((x / cs + y / cs) & 1) ? "#2a2c3d" : "#222433";
        vctx.fillRect(ox + x, oy + y, cs, cs);
      }
      vctx.restore();
      if (center && state.onion && doc.frames.length > 1) {
        const n = doc.frames.length;
        const prev = compositeFrame((curFrame - 1 + n) % n);
        const next = compositeFrame((curFrame + 1) % n);
        vctx.globalAlpha = 0.35;
        vctx.drawImage(tinted(prev, "#ff4060"), ox, oy, doc.w * z, doc.h * z);
        if (n > 2) vctx.drawImage(tinted(next, "#40a0ff"), ox, oy, doc.w * z, doc.h * z);
        vctx.globalAlpha = 1;
      }
      vctx.globalAlpha = center ? 1 : 0.85;
      vctx.drawImage(cur, ox, oy, doc.w * z, doc.h * z);
      vctx.globalAlpha = 1;
      if (state.grid && z >= 4) {
        vctx.strokeStyle = "rgba(255,255,255,0.12)"; vctx.lineWidth = 1; vctx.beginPath();
        for (let x = 0; x <= doc.w; x++) { const sx = Math.round(ox + x * z) + 0.5; vctx.moveTo(sx, oy); vctx.lineTo(sx, oy + doc.h * z); }
        for (let y = 0; y <= doc.h; y++) { const sy = Math.round(oy + y * z) + 0.5; vctx.moveTo(ox, sy); vctx.lineTo(ox + doc.w * z, sy); }
        vctx.stroke();
      }
      if (state.mirror !== "none" && center) {
        vctx.strokeStyle = "rgba(255,122,89,0.7)"; vctx.setLineDash([4, 4]); vctx.beginPath();
        if (state.mirror === "h" || state.mirror === "quad") { const sx = ox + (doc.w * z) / 2; vctx.moveTo(sx, oy); vctx.lineTo(sx, oy + doc.h * z); }
        if (state.mirror === "v" || state.mirror === "quad") { const sy = oy + (doc.h * z) / 2; vctx.moveTo(ox, sy); vctx.lineTo(ox + doc.w * z, sy); }
        vctx.stroke(); vctx.setLineDash([]);
      }
      vctx.strokeStyle = center ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)";
      vctx.strokeRect(ox - 0.5, oy - 0.5, doc.w * z + 1, doc.h * z + 1);
      if (center && (selection || floating)) {
        const s = floating ? { x: floating.x, y: floating.y, w: floating.w, h: floating.h } : selection;
        vctx.strokeStyle = "#000"; vctx.setLineDash([4, 3]); vctx.lineWidth = 1;
        vctx.strokeRect(ox + s.x * z + 0.5, oy + s.y * z + 0.5, s.w * z - 1, s.h * z - 1);
        vctx.strokeStyle = "#fff"; vctx.lineDashOffset = 4;
        vctx.strokeRect(ox + s.x * z + 0.5, oy + s.y * z + 0.5, s.w * z - 1, s.h * z - 1);
        vctx.setLineDash([]); vctx.lineDashOffset = 0;
      }
    }
    $("#zoomOut2").textContent = z + "×";
    $("#stageHud").textContent = doc.w + "×" + doc.h + " · " + z + "× · Frame " + (curFrame + 1) + "/" + doc.frames.length + (state.tile ? " · Tile 3×3" : "");
  }

  /* ================= preview & playback ================= */
  const pv = $("#previewCanvas");
  let playIndex = 0, playDir = 1, playTimer = 0;
  function renderPreview() {
    const fi = state.playing ? playIndex : curFrame;
    const s = state.previewScale;
    const maxSide = 128;
    const scale = Math.max(1, Math.min(s * 2, Math.floor(maxSide / Math.max(doc.w, doc.h)) || 1));
    pv.width = doc.w * scale; pv.height = doc.h * scale;
    const g = pv.getContext("2d"); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, pv.width, pv.height);
    g.drawImage(compositeFrame(clamp(fi, 0, doc.frames.length - 1)), 0, 0, pv.width, pv.height);
  }
  function playTick() {
    const n = doc.frames.length;
    if (state.playMode === "pingpong" && n > 1) {
      playIndex += playDir;
      if (playIndex >= n - 1) { playIndex = n - 1; playDir = -1; }
      else if (playIndex <= 0) { playIndex = 0; playDir = 1; }
    } else playIndex = (playIndex + 1) % n;
    renderPreview();
  }
  function setPlaying(on) {
    state.playing = on;
    clearInterval(playTimer);
    if (on) { playIndex = curFrame; playDir = 1; playTimer = setInterval(playTick, 1000 / doc.fps); }
    $("#playBtn").textContent = on ? "❚❚" : "▶";
    $("#tlPlay").textContent = on ? "❚❚" : "▶";
    renderPreview();
  }

  /* ================= pointer interaction ================= */
  const pointers = new Map();
  let drag = null; // {kind, ...}
  let spaceDown = false;
  let pinch = null;
  function canEdit() {
    const L = layer();
    if (L.locked) { toast("This layer is locked"); return false; }
    if (!L.visible) { toast("This layer is hidden"); return false; }
    return true;
  }
  view.addEventListener("pointerdown", (e) => {
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      // pinch start: cancel current stroke
      if (drag && drag.kind === "draw" && pending) { layer().px.set(pending.before); pending = null; }
      drag = null;
      const [a, b] = Array.from(pointers.values());
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: state.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, panX: state.panX, panY: state.panY };
      return;
    }
    if (pointers.size > 2) return;
    const [px, py, sx, sy] = screenToPixel(e.clientX, e.clientY);
    const panMode = state.tool === "pan" || spaceDown || e.button === 1 || e.button === 2;
    if (panMode) { drag = { kind: "pan", sx, sy, panX: state.panX, panY: state.panY }; return; }
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const tool = state.tool;
    if (tool === "picker") { pickColor(px, py); return; }
    if (tool === "select") { selectDown(px, py); return; }
    if (!canEdit()) return;
    commitFloating();
    if (tool === "fill") { beginStroke(); floodFill(layer(), px, py); endStroke("Fill"); render(); renderPreview(); renderLayers(); addRecent(state.primary); return; }
    beginStroke();
    if (tool === "pencil" || tool === "eraser" || tool === "dither") {
      paintDot(layer(), px, py, tool === "eraser");
      drag = { kind: "draw", lx: px, ly: py, erase: tool === "eraser" };
    } else if (tool === "line" || tool === "rect" || tool === "ellipse") {
      drag = { kind: "shape", tool, x0: px, y0: py, before: new Uint8ClampedArray(layer().px), shift: e.shiftKey };
    }
    addRecent(state.primary);
    render();
  });
  view.addEventListener("pointermove", (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2) {
      const [a, b] = Array.from(pointers.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const nz = clamp(Math.round(pinch.zoom * dist / Math.max(1, pinch.dist)), 1, 32);
      const r = view.getBoundingClientRect();
      const wx = (pinch.cx - r.left - pinch.panX) / pinch.zoom, wy = (pinch.cy - r.top - pinch.panY) / pinch.zoom;
      state.zoom = nz;
      state.panX = Math.round(cx - r.left - wx * nz); state.panY = Math.round(cy - r.top - wy * nz);
      render(); return;
    }
    const [px, py, sx, sy] = screenToPixel(e.clientX, e.clientY);
    if (!drag) { if (px >= 0 && py >= 0 && px < doc.w && py < doc.h) $("#stageHud").textContent = px + ", " + py + " · " + doc.w + "×" + doc.h + " · " + state.zoom + "×"; return; }
    if (drag.kind === "pan") { state.panX = drag.panX + (sx - drag.sx); state.panY = drag.panY + (sy - drag.sy); render(); return; }
    if (drag.kind === "draw") {
      if (px !== drag.lx || py !== drag.ly) { drawLine(layer(), drag.lx, drag.ly, px, py, drag.erase); drag.lx = px; drag.ly = py; render(); }
      return;
    }
    if (drag.kind === "shape") {
      const L = layer(); L.px.set(drag.before);
      let x1 = px, y1 = py;
      if (e.shiftKey && drag.tool !== "rect") { const d = Math.max(Math.abs(px - drag.x0), Math.abs(py - drag.y0)); x1 = drag.x0 + Math.sign(px - drag.x0 || 1) * d; y1 = drag.y0 + Math.sign(py - drag.y0 || 1) * d; }
      if (drag.tool === "line") drawLine(L, drag.x0, drag.y0, x1, y1, false);
      else if (drag.tool === "rect") drawRect(L, drag.x0, drag.y0, x1, y1, state.shapeFilled);
      else drawEllipse(L, drag.x0, drag.y0, x1, y1, state.shapeFilled);
      render(); return;
    }
    if (drag.kind === "marquee") {
      selection = normRect(drag.x0, drag.y0, px, py);
      render(); return;
    }
    if (drag.kind === "moveSel") {
      floating.x = drag.fx + (px - drag.x0); floating.y = drag.fy + (py - drag.y0);
      render(); return;
    }
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === "draw") { endStroke(d.erase ? "Erase" : "Draw"); renderLayers(); renderFrames(); renderPreview(); }
    else if (d.kind === "shape") { endStroke(d.tool === "line" ? "Line" : d.tool === "rect" ? "Rectangle" : "Ellipse"); renderLayers(); renderFrames(); renderPreview(); }
    else if (d.kind === "marquee") { if (selection && (selection.w === 0 || selection.h === 0)) selection = null; render(); }
    render();
  }
  view.addEventListener("pointerup", endPointer);
  view.addEventListener("pointercancel", endPointer);
  view.addEventListener("contextmenu", (e) => e.preventDefault());
  view.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [px, py, sx, sy] = screenToPixel(e.clientX, e.clientY);
    void px; void py;
    zoomAt(state.zoom + (e.deltaY < 0 ? 1 : -1) * Math.max(1, Math.round(state.zoom / 6)), sx, sy);
  }, { passive: false });
  function zoomAt(nz, sx, sy) {
    nz = clamp(nz, 1, 32);
    if (sx === undefined) { sx = viewW / 2; sy = viewH / 2; }
    const wx = (sx - state.panX) / state.zoom, wy = (sy - state.panY) / state.zoom;
    state.zoom = nz;
    state.panX = Math.round(sx - wx * nz); state.panY = Math.round(sy - wy * nz);
    render();
  }

  /* ================= selection ================= */
  function normRect(x0, y0, x1, y1) {
    const xa = clamp(Math.min(x0, x1), 0, doc.w - 1), xb = clamp(Math.max(x0, x1), 0, doc.w - 1);
    const ya = clamp(Math.min(y0, y1), 0, doc.h - 1), yb = clamp(Math.max(y0, y1), 0, doc.h - 1);
    return { x: xa, y: ya, w: xb - xa + 1, h: yb - ya + 1 };
  }
  function inRect(s, x, y) { return s && x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h; }
  function selectDown(px, py) {
    if (floating && inRect(floating, px, py)) { drag = { kind: "moveSel", x0: px, y0: py, fx: floating.x, fy: floating.y }; return; }
    if (floating) commitFloating();
    if (selection && inRect(selection, px, py)) { if (!canEdit()) return; liftSelection(); drag = { kind: "moveSel", x0: px, y0: py, fx: floating.x, fy: floating.y }; return; }
    selection = { x: clamp(px, 0, doc.w - 1), y: clamp(py, 0, doc.h - 1), w: 1, h: 1 };
    drag = { kind: "marquee", x0: selection.x, y0: selection.y };
    render();
  }
  function copyRegion(L, s) {
    const px = new Uint8ClampedArray(s.w * s.h * 4);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const x = s.x + i, y = s.y + j;
      if (x < 0 || y < 0 || x >= doc.w || y >= doc.h) continue;
      const a = (y * doc.w + x) * 4, b = (j * s.w + i) * 4;
      px[b] = L.px[a]; px[b + 1] = L.px[a + 1]; px[b + 2] = L.px[a + 2]; px[b + 3] = L.px[a + 3];
    }
    return px;
  }
  function liftSelection() {
    if (!selection) return;
    const L = layer();
    beginStroke();
    const px = copyRegion(L, selection);
    for (let j = 0; j < selection.h; j++) for (let i = 0; i < selection.w; i++) setPx(L, selection.x + i, selection.y + j, [0, 0, 0, 0]);
    floating = { px, w: selection.w, h: selection.h, x: selection.x, y: selection.y, lifted: true };
  }
  function commitFloating() {
    if (!floating) return;
    const L = layer();
    for (let j = 0; j < floating.h; j++) for (let i = 0; i < floating.w; i++) {
      const s = (j * floating.w + i) * 4;
      if (floating.px[s + 3] === 0) continue;
      setPx(L, floating.x + i, floating.y + j, [floating.px[s], floating.px[s + 1], floating.px[s + 2], floating.px[s + 3]]);
    }
    selection = { x: floating.x, y: floating.y, w: floating.w, h: floating.h };
    const wasLifted = floating.lifted;
    floating = null;
    if (wasLifted) endStroke("Move selection"); else { /* pasted content: stroke began at paste */ endStroke("Paste"); }
    renderLayers(); renderFrames(); renderPreview(); scheduleSave();
  }
  function copySelection() {
    if (floating) { clipboard = { px: new Uint8ClampedArray(floating.px), w: floating.w, h: floating.h }; toast("Selection copied"); return; }
    const s = selection || { x: 0, y: 0, w: doc.w, h: doc.h };
    clipboard = { px: copyRegion(layer(), s), w: s.w, h: s.h };
    toast(selection ? "Selection copied" : "Layer copied");
  }
  function pasteClipboard() {
    if (!clipboard) { toast("Nothing to paste"); return; }
    if (!canEdit()) return;
    commitFloating();
    beginStroke();
    floating = { px: new Uint8ClampedArray(clipboard.px), w: clipboard.w, h: clipboard.h, x: selection ? selection.x : 0, y: selection ? selection.y : 0, lifted: false };
    setTool("select");
    render(); toast("Pasted — drag to position");
  }
  function transformSelection(kind) {
    if (!selection && !floating) { // whole layer
      if (!canEdit()) return;
      const L = layer();
      const s = { x: 0, y: 0, w: doc.w, h: doc.h };
      const src = copyRegion(L, s);
      const t = transformPixels(src, doc.w, doc.h, kind);
      if (t.w !== doc.w || t.h !== doc.h) { toast("Rotate needs a square canvas or a selection"); return; }
      beginStroke();
      for (let y = 0; y < doc.h; y++) for (let x = 0; x < doc.w; x++) { const b = (y * doc.w + x) * 4; setPx(L, x, y, [t.px[b], t.px[b + 1], t.px[b + 2], t.px[b + 3]]); }
      endStroke("Transform layer"); render(); renderLayers(); renderFrames(); renderPreview();
      return;
    }
    if (!floating) { if (!canEdit()) return; liftSelection(); }
    const t = transformPixels(floating.px, floating.w, floating.h, kind);
    floating.px = t.px; floating.w = t.w; floating.h = t.h;
    render();
  }
  function transformPixels(px, w, h, kind) {
    let nw = w, nh = h;
    if (kind === "rot") { nw = h; nh = w; }
    const out = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let nx = x, ny = y;
      if (kind === "flipH") nx = w - 1 - x;
      else if (kind === "flipV") ny = h - 1 - y;
      else if (kind === "rot") { nx = h - 1 - y; ny = x; } // 90° clockwise
      const a = (y * w + x) * 4, b = (ny * nw + nx) * 4;
      out[b] = px[a]; out[b + 1] = px[a + 1]; out[b + 2] = px[a + 2]; out[b + 3] = px[a + 3];
    }
    return { px: out, w: nw, h: nh };
  }
  function deleteSelection() {
    if (floating) { floating = null; pending = null; selection = null; undo(); return; }
    if (!selection || !canEdit()) return;
    beginStroke();
    for (let j = 0; j < selection.h; j++) for (let i = 0; i < selection.w; i++) setPx(layer(), selection.x + i, selection.y + j, [0, 0, 0, 0]);
    endStroke("Delete selection"); render(); renderLayers(); renderFrames();
  }

  /* ================= tools UI ================= */
  function setTool(t) {
    if (t !== "select") commitFloating();
    state.tool = t;
    $$(".tool").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === t)));
    $("#shapeFillOpt").hidden = !(t === "rect" || t === "ellipse");
    $("#fillModeOpt").hidden = t !== "fill";
    $("#ditherOpt").hidden = t !== "dither";
    $("#ditherOpt2").hidden = t !== "dither";
    $("#selOps").hidden = t !== "select";
    view.style.cursor = t === "pan" ? "grab" : "crosshair";
  }
  $$(".tool").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));
  $("#brushSize").addEventListener("input", (e) => { state.brush = +e.target.value; $("#brushSizeOut").textContent = state.brush; });
  $("#shapeFilled").addEventListener("change", (e) => { state.shapeFilled = e.target.checked; });
  $("#fillMode").addEventListener("change", (e) => { state.fillMode = e.target.value; });
  $("#ditherMatrix").addEventListener("change", (e) => { state.dither = +e.target.value; state.ditherMix = state.dither === 4 ? 8 : 2; $("#ditherMix").max = state.dither === 4 ? 15 : 3; $("#ditherMix").value = state.ditherMix; });
  $("#ditherMix").addEventListener("input", (e) => { state.ditherMix = +e.target.value; });
  $("#mirrorMode").addEventListener("change", (e) => { state.mirror = e.target.value; render(); });
  $("#zoomIn").addEventListener("click", () => zoomAt(state.zoom + Math.max(1, Math.round(state.zoom / 4))));
  $("#zoomOut").addEventListener("click", () => zoomAt(state.zoom - Math.max(1, Math.round(state.zoom / 4))));
  $("#zoomFit").addEventListener("click", () => { fitZoom(); render(); });
  $("#gridToggle").addEventListener("change", (e) => { state.grid = e.target.checked; render(); });
  $("#tileToggle").addEventListener("change", (e) => {
    if (e.target.checked && !requirePro("The seamless tilemap 3×3 preview is a Pro feature.")) { e.target.checked = false; return; }
    state.tile = e.target.checked; fitZoom(); render();
  });
  const setOnion = (on) => { state.onion = on; $("#onionToggle").checked = on; $("#onionToggle2").checked = on; render(); };
  $("#onionToggle").addEventListener("change", (e) => setOnion(e.target.checked));
  $("#onionToggle2").addEventListener("change", (e) => setOnion(e.target.checked));
  $("#selCopy").addEventListener("click", copySelection);
  $("#selPaste").addEventListener("click", pasteClipboard);
  $("#selFlipH").addEventListener("click", () => transformSelection("flipH"));
  $("#selFlipV").addEventListener("click", () => transformSelection("flipV"));
  $("#selRot").addEventListener("click", () => transformSelection("rot"));
  $("#selDelete").addEventListener("click", deleteSelection);
  $("#undoBtn").addEventListener("click", undo);
  $("#redoBtn").addEventListener("click", redo);

  /* ================= color & palette studio ================= */
  const sv = $("#svCanvas"), hue = $("#hueCanvas");
  let hsv = [40, 0.54, 1, 1];
  function activeColor() { return state.activeSlot === "primary" ? state.primary : state.secondary; }
  function setActiveColor(c, fromPicker) {
    if (state.activeSlot === "primary") state.primary = c.slice(); else state.secondary = c.slice();
    if (!fromPicker) { const [h, s, v] = rgbToHsv(c[0], c[1], c[2]); hsv = [s === 0 ? hsv[0] : h, s, v, c[3] / 255]; }
    updateColorUI();
  }
  function updateColorUI() {
    $("#primarySwatch").style.background = rgbaToHex(state.primary, true) + (state.primary[3] < 255 ? "" : "");
    $("#primarySwatch").style.backgroundColor = "rgba(" + state.primary.join(",") + ")";
    $("#secondarySwatch").style.backgroundColor = "rgba(" + state.secondary.join(",") + ")";
    $("#primarySwatch").style.outline = state.activeSlot === "primary" ? "2px solid var(--accent)" : "none";
    $("#secondarySwatch").style.outline = state.activeSlot === "secondary" ? "2px solid var(--accent)" : "none";
    const c = activeColor();
    $("#hexInput").value = rgbaToHex(c, true);
    $("#hsvH").value = Math.round(hsv[0]); $("#hsvS").value = Math.round(hsv[1] * 100); $("#hsvV").value = Math.round(hsv[2] * 100); $("#hsvA").value = Math.round(c[3] / 255 * 100);
    drawPicker();
    $$("#paletteGrid button, #recentGrid button").forEach((b) => b.classList.toggle("active", b.dataset.hex === rgbaToHex(state.primary)));
  }
  function drawPicker() {
    const g = sv.getContext("2d");
    const w = sv.width, h = sv.height;
    const [r, gg, b] = hsvToRgb(hsv[0], 1, 1);
    g.fillStyle = "rgb(" + r + "," + gg + "," + b + ")"; g.fillRect(0, 0, w, h);
    const wg = g.createLinearGradient(0, 0, w, 0); wg.addColorStop(0, "#fff"); wg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = wg; g.fillRect(0, 0, w, h);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "rgba(0,0,0,0)"); bg.addColorStop(1, "#000"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const cx = hsv[1] * w, cy = (1 - hsv[2]) * h;
    g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#000"; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.stroke();
    const hg = hue.getContext("2d");
    const grad = hg.createLinearGradient(0, 0, hue.width, 0);
    for (let i = 0; i <= 6; i++) grad.addColorStop(i / 6, "hsl(" + i * 60 + ",100%,50%)");
    hg.fillStyle = grad; hg.fillRect(0, 0, hue.width, hue.height);
    const hx = hsv[0] / 360 * hue.width;
    hg.strokeStyle = "#fff"; hg.lineWidth = 3; hg.strokeRect(hx - 2, 0, 4, hue.height);
  }
  function applyHsv() { const [r, g, b] = hsvToRgb(hsv[0], hsv[1], hsv[2]); setActiveColor([r, g, b, Math.round(hsv[3] * 255)], true); }
  function bindDrag(el, fn) {
    let on = false;
    el.addEventListener("pointerdown", (e) => { on = true; el.setPointerCapture(e.pointerId); fn(e); });
    el.addEventListener("pointermove", (e) => { if (on) fn(e); });
    el.addEventListener("pointerup", () => { on = false; });
    el.addEventListener("pointercancel", () => { on = false; });
  }
  bindDrag(sv, (e) => { const r = sv.getBoundingClientRect(); hsv[1] = clamp((e.clientX - r.left) / r.width, 0, 1); hsv[2] = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); applyHsv(); });
  bindDrag(hue, (e) => { const r = hue.getBoundingClientRect(); hsv[0] = clamp((e.clientX - r.left) / r.width, 0, 1) * 359.99; applyHsv(); });
  ["hsvH", "hsvS", "hsvV", "hsvA"].forEach((id) => $("#" + id).addEventListener("change", () => {
    hsv = [clamp(+$("#hsvH").value || 0, 0, 360), clamp(+$("#hsvS").value || 0, 0, 100) / 100, clamp(+$("#hsvV").value || 0, 0, 100) / 100, clamp(+$("#hsvA").value || 0, 0, 100) / 100];
    applyHsv();
  }));
  $("#hexInput").addEventListener("change", (e) => { const c = hexToRgba(e.target.value); if (c) { setActiveColor(c); addRecent(c); } else updateColorUI(); });
  $("#primarySwatch").addEventListener("click", () => { state.activeSlot = "primary"; const c = state.primary; const [h, s, v] = rgbToHsv(c[0], c[1], c[2]); hsv = [s === 0 ? hsv[0] : h, s, v, c[3] / 255]; updateColorUI(); });
  $("#secondarySwatch").addEventListener("click", () => { state.activeSlot = "secondary"; const c = state.secondary; const [h, s, v] = rgbToHsv(c[0], c[1], c[2]); hsv = [s === 0 ? hsv[0] : h, s, v, c[3] / 255]; updateColorUI(); });
  $("#swapColors").addEventListener("click", () => { const t = state.primary; state.primary = state.secondary; state.secondary = t; updateColorUI(); });
  function pickColor(x, y) {
    if (x < 0 || y < 0 || x >= doc.w || y >= doc.h) return;
    const d = framePixels(curFrame);
    const i = (y * doc.w + x) * 4;
    const c = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    if (c[3] === 0) { toast("Transparent pixel"); return; }
    state.activeSlot = "primary"; setActiveColor(c); addRecent(c);
  }
  function addRecent(c) {
    const hex = rgbaToHex(c);
    state.recent = [hex].concat(state.recent.filter((x) => x !== hex)).slice(0, 16);
    try { localStorage.setItem(KEY_RECENT, JSON.stringify(state.recent)); } catch (e) { /* ignore */ }
    renderRecent();
  }
  function allPalettes() { return PFPalettes.concat(state.customPalettes); }
  function currentPalette() { return allPalettes().find((p) => p.id === state.paletteId) || PFPalettes[0]; }
  function renderPalettes() {
    const sel = $("#paletteSelect");
    sel.innerHTML = "";
    allPalettes().forEach((p) => {
      const o = document.createElement("option");
      o.value = p.id; o.textContent = p.name + (!p.free && !p.custom && !isPro() ? " (Pro)" : "");
      sel.appendChild(o);
    });
    if (!allPalettes().some((p) => p.id === state.paletteId)) state.paletteId = "picoglow";
    sel.value = state.paletteId;
    const grid = $("#paletteGrid"); grid.innerHTML = "";
    currentPalette().colors.forEach((hex, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.style.background = hex; b.dataset.hex = hex.toLowerCase(); b.title = hex; b.setAttribute("aria-label", "Color " + hex);
      b.dataset.index = i;
      b.addEventListener("click", () => { const c = hexToRgba(hex); setActiveColor(c); addRecent(c); });
      grid.appendChild(b);
    });
    renderRecent(); updateColorUI();
  }
  function renderRecent() {
    const grid = $("#recentGrid"); grid.innerHTML = "";
    state.recent.forEach((hex) => {
      const b = document.createElement("button");
      b.type = "button"; b.style.background = hex; b.dataset.hex = hex; b.title = hex; b.setAttribute("aria-label", "Recent color " + hex);
      b.addEventListener("click", () => setActiveColor(hexToRgba(hex)));
      grid.appendChild(b);
    });
  }
  $("#paletteSelect").addEventListener("change", (e) => {
    const p = allPalettes().find((x) => x.id === e.target.value);
    if (p && !p.free && !p.custom && !requirePro(p.name + " is a Pro palette. Free includes PicoGlow, Sunburst and Forest8.")) { e.target.value = state.paletteId; return; }
    if (p && p.custom && !requirePro("Custom palettes are a Pro feature.")) { e.target.value = state.paletteId; return; }
    state.paletteId = e.target.value; renderPalettes();
  });
  function saveCustomPalettes() { try { localStorage.setItem(KEY_CUSTOM_PAL, JSON.stringify(state.customPalettes)); } catch (e) { /* ignore */ } }
  $("#palAddColor").addEventListener("click", () => {
    const p = currentPalette();
    if (!p.custom) { if (!requirePro("Editing palettes creates a custom palette, a Pro feature.")) return; duplicateAsCustom(); }
    const cp = currentPalette();
    const hex = rgbaToHex(activeColor());
    if (!cp.colors.includes(hex)) cp.colors.push(hex);
    saveCustomPalettes(); renderPalettes();
  });
  $("#palRemoveColor").addEventListener("click", () => {
    const p = currentPalette();
    if (!p.custom) { if (!requirePro("Editing palettes creates a custom palette, a Pro feature.")) return; duplicateAsCustom(); }
    const cp = currentPalette();
    const hex = rgbaToHex(activeColor());
    const i = cp.colors.indexOf(hex);
    cp.colors.splice(i >= 0 ? i : cp.colors.length - 1, 1);
    saveCustomPalettes(); renderPalettes();
  });
  function duplicateAsCustom() {
    const p = currentPalette();
    const cp = { id: "custom-" + uid(), name: p.name + " copy", custom: true, colors: p.colors.slice() };
    state.customPalettes.push(cp); state.paletteId = cp.id;
  }
  $("#palNew").addEventListener("click", () => {
    if (!requirePro("Custom palettes are a Pro feature.")) return;
    const cp = { id: "custom-" + uid(), name: "Custom " + (state.customPalettes.length + 1), custom: true, colors: [rgbaToHex(state.primary)] };
    state.customPalettes.push(cp); state.paletteId = cp.id;
    saveCustomPalettes(); renderPalettes(); toast("Custom palette created");
  });
  $("#harmonyGen").addEventListener("click", () => {
    const type = $("#harmonyType").value;
    const c = state.primary;
    const [h, s, v] = rgbToHsv(c[0], c[1], c[2]);
    let cols = [];
    const mk = (hh, ss, vv) => "#" + hsvToRgb(hh, clamp(ss, 0, 1), clamp(vv, 0, 1)).map(h2).join("");
    if (type === "complementary") cols = [mk(h, s, v), mk(h + 180, s, v), mk(h + 180, s * 0.6, Math.min(1, v * 1.1)), mk(h, s * 0.5, v * 0.6)];
    else if (type === "analogous") cols = [-60, -30, 0, 30, 60].map((d) => mk(h + d, s, v));
    else if (type === "triadic") cols = [0, 120, 240].map((d) => mk(h + d, s, v));
    else { for (let i = 0; i < 6; i++) { const t = i / 5; cols.push(mk(h + (t - 0.5) * 24, s + (0.5 - t) * 0.25 + 0.1 * (1 - t), 0.18 + t * 0.8)); } }
    const grid = $("#harmonyGrid"); grid.innerHTML = "";
    cols.forEach((hex) => {
      const b = document.createElement("button");
      b.type = "button"; b.style.background = hex; b.title = hex; b.setAttribute("aria-label", "Harmony color " + hex);
      b.addEventListener("click", () => { setActiveColor(hexToRgba(hex)); addRecent(hexToRgba(hex)); });
      grid.appendChild(b);
    });
  });

  /* ================= layers ================= */
  function renderLayers() {
    const ul = $("#layerList"); ul.innerHTML = "";
    const layers = frame().layers;
    for (let i = layers.length - 1; i >= 0; i--) {
      const L = layers[i];
      const li = document.createElement("li");
      li.classList.toggle("active", i === curLayer);
      li.dataset.index = i;
      const eye = document.createElement("button");
      eye.type = "button"; eye.textContent = L.visible ? "👁" : "—"; eye.title = "Toggle visibility"; eye.setAttribute("aria-label", (L.visible ? "Hide " : "Show ") + L.name);
      eye.addEventListener("click", (e) => { e.stopPropagation(); commitDocChange("Layer visibility", () => { L.visible = !L.visible; }); });
      const th = document.createElement("canvas"); th.width = doc.w; th.height = doc.h;
      const tg = th.getContext("2d"); const img = tg.createImageData(doc.w, doc.h); img.data.set(L.px); tg.putImageData(img, 0, 0);
      const nm = document.createElement("span"); nm.className = "lname"; nm.textContent = L.name;
      const lock = document.createElement("button");
      lock.type = "button"; lock.textContent = L.locked ? "🔒" : "🔓"; lock.title = "Lock layer"; lock.setAttribute("aria-label", (L.locked ? "Unlock " : "Lock ") + L.name);
      lock.addEventListener("click", (e) => { e.stopPropagation(); commitDocChange("Layer lock", () => { L.locked = !L.locked; }); });
      li.append(eye, th, nm, lock);
      li.addEventListener("click", () => { commitFloating(); curLayer = i; renderLayers(); });
      ul.appendChild(li);
    }
    const L = layer();
    $("#layerName").value = L.name;
    $("#layerOpacity").value = Math.round(L.opacity * 100);
    $("#layerOpacityOut").textContent = Math.round(L.opacity * 100) + "%";
    $("#layerBlend").value = L.blend;
    $("#layerLimitHint").textContent = isPro() ? layers.length + " layers" : layers.length + " / " + FREE.layers + " layers on Free";
  }
  function layerCountMax() { return Math.max(...doc.frames.map((f) => f.layers.length)); }
  $("#layerAdd").addEventListener("click", () => {
    commitFloating();
    if (!isPro() && layerCountMax() >= FREE.layers) { requirePro("Free includes up to 3 layers."); return; }
    commitDocChange("Add layer", () => {
      const idx = curLayer + 1;
      doc.frames.forEach((f) => f.layers.splice(Math.min(idx, f.layers.length), 0, newLayer("Layer " + (f.layers.length + 1), doc.w, doc.h)));
      curLayer = idx;
    });
  });
  $("#layerDup").addEventListener("click", () => {
    commitFloating();
    if (!isPro() && layerCountMax() >= FREE.layers) { requirePro("Free includes up to 3 layers."); return; }
    commitDocChange("Duplicate layer", () => {
      const idx = curLayer;
      doc.frames.forEach((f) => { const src = f.layers[Math.min(idx, f.layers.length - 1)]; const c = Object.assign({}, src, { id: uid(), name: src.name + " copy", px: new Uint8ClampedArray(src.px) }); f.layers.splice(idx + 1, 0, c); });
      curLayer = idx + 1;
    });
  });
  $("#layerDel").addEventListener("click", () => {
    commitFloating();
    if (frame().layers.length <= 1) { toast("A frame needs at least one layer"); return; }
    commitDocChange("Delete layer", () => {
      const idx = curLayer;
      doc.frames.forEach((f) => { if (f.layers.length > 1) f.layers.splice(Math.min(idx, f.layers.length - 1), 1); });
      curLayer = Math.max(0, idx - 1);
    });
  });
  function blendPixels(dst, src, opacity, mode) {
    tmp.width = doc.w; tmp.height = doc.h;
    const a = tctx.createImageData(doc.w, doc.h); a.data.set(dst); tctx.putImageData(a, 0, 0);
    const c = document.createElement("canvas"); c.width = doc.w; c.height = doc.h;
    const cg = c.getContext("2d"); const b = cg.createImageData(doc.w, doc.h); b.data.set(src); cg.putImageData(b, 0, 0);
    tctx.globalAlpha = opacity; tctx.globalCompositeOperation = mode; tctx.drawImage(c, 0, 0);
    tctx.globalAlpha = 1; tctx.globalCompositeOperation = "source-over";
    return new Uint8ClampedArray(tctx.getImageData(0, 0, doc.w, doc.h).data);
  }
  $("#layerMerge").addEventListener("click", () => {
    commitFloating();
    if (curLayer === 0) { toast("No layer below to merge into"); return; }
    commitDocChange("Merge down", () => {
      const idx = curLayer;
      doc.frames.forEach((f) => {
        if (idx >= f.layers.length || idx < 1) return;
        const top = f.layers[idx], bot = f.layers[idx - 1];
        bot.px = top.visible ? blendPixels(bot.px, top.px, top.opacity, top.blend) : bot.px;
        f.layers.splice(idx, 1);
      });
      curLayer = idx - 1;
    });
  });
  function moveLayer(dir) {
    const idx = curLayer, to = idx + dir;
    if (to < 0 || to >= frame().layers.length) return;
    commitDocChange("Reorder layer", () => {
      doc.frames.forEach((f) => { if (to < f.layers.length && idx < f.layers.length) { const [L] = f.layers.splice(idx, 1); f.layers.splice(to, 0, L); } });
      curLayer = to;
    });
  }
  $("#layerUp").addEventListener("click", () => moveLayer(1));
  $("#layerDown").addEventListener("click", () => moveLayer(-1));
  $("#layerName").addEventListener("change", (e) => { const v = e.target.value.trim() || "Layer"; const idx = curLayer; commitDocChange("Rename layer", () => { doc.frames.forEach((f) => { if (f.layers[idx]) f.layers[idx].name = v; }); }); });
  let opacityBefore = null;
  $("#layerOpacity").addEventListener("input", (e) => {
    if (!opacityBefore) opacityBefore = snapshotDoc();
    const idx = curLayer, v = +e.target.value / 100;
    doc.frames.forEach((f) => { if (f.layers[idx]) f.layers[idx].opacity = v; });
    $("#layerOpacityOut").textContent = e.target.value + "%"; render(); renderPreview();
  });
  $("#layerOpacity").addEventListener("change", () => { if (opacityBefore) { pushHistory({ type: "doc", label: "Layer opacity", before: opacityBefore, after: snapshotDoc() }); opacityBefore = null; } renderLayers(); renderFrames(); });
  $("#layerBlend").addEventListener("change", (e) => { const idx = curLayer, v = e.target.value; commitDocChange("Layer blend", () => { doc.frames.forEach((f) => { if (f.layers[idx]) f.layers[idx].blend = v; }); }); });
  BLENDS.forEach(([v, n]) => { const o = document.createElement("option"); o.value = v; o.textContent = n; $("#layerBlend").appendChild(o); });

  /* ================= frames ================= */
  function renderFrames() {
    const strip = $("#frameStrip"); strip.innerHTML = "";
    doc.frames.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.classList.toggle("active", i === curFrame); b.setAttribute("aria-label", "Frame " + (i + 1));
      const c = document.createElement("canvas"); c.width = doc.w; c.height = doc.h;
      c.getContext("2d").drawImage(compositeFrame(i), 0, 0);
      const n = document.createElement("span"); n.className = "fnum"; n.textContent = i + 1;
      b.append(c, n);
      b.addEventListener("click", () => { commitFloating(); curFrame = i; curLayer = clamp(curLayer, 0, frame().layers.length - 1); selection = null; renderFrames(); renderLayers(); render(); renderPreview(); });
      strip.appendChild(b);
    });
    $("#fpsRange").value = doc.fps; $("#fpsOut").textContent = doc.fps;
    $("#frameLimitHint").textContent = isPro() ? doc.frames.length + " frames" : doc.frames.length + " / " + FREE.frames + " frames on Free";
  }
  function cloneFrame(f) { return { id: uid(), layers: f.layers.map((L) => Object.assign({}, L, { px: new Uint8ClampedArray(L.px) })) }; }
  function addFrame(dup) {
    commitFloating();
    if (!isPro() && doc.frames.length >= FREE.frames) { requirePro("Free includes up to 6 frames."); return; }
    commitDocChange(dup ? "Duplicate frame" : "Add frame", () => {
      const nf = dup ? cloneFrame(frame()) : { id: uid(), layers: frame().layers.map((L) => newLayer(L.name, doc.w, doc.h)) };
      doc.frames.splice(curFrame + 1, 0, nf); curFrame++;
    });
  }
  $("#frameAdd").addEventListener("click", () => addFrame(false));
  $("#tlAdd").addEventListener("click", () => addFrame(false));
  $("#frameDup").addEventListener("click", () => addFrame(true));
  $("#frameDel").addEventListener("click", () => {
    commitFloating();
    if (doc.frames.length <= 1) { toast("A project needs at least one frame"); return; }
    commitDocChange("Delete frame", () => { doc.frames.splice(curFrame, 1); curFrame = Math.max(0, curFrame - 1); });
  });
  function moveFrame(dir) {
    const to = curFrame + dir;
    if (to < 0 || to >= doc.frames.length) return;
    commitDocChange("Reorder frame", () => { const [f] = doc.frames.splice(curFrame, 1); doc.frames.splice(to, 0, f); curFrame = to; });
  }
  $("#frameLeft").addEventListener("click", () => moveFrame(-1));
  $("#frameRight").addEventListener("click", () => moveFrame(1));
  let fpsBefore = null;
  $("#fpsRange").addEventListener("input", (e) => { if (!fpsBefore) fpsBefore = snapshotDoc(); doc.fps = +e.target.value; $("#fpsOut").textContent = doc.fps; if (state.playing) setPlaying(true); });
  $("#fpsRange").addEventListener("change", () => { if (fpsBefore) { pushHistory({ type: "doc", label: "FPS", before: fpsBefore, after: snapshotDoc() }); fpsBefore = null; } scheduleSave(); });
  $("#playBtn").addEventListener("click", () => setPlaying(!state.playing));
  $("#tlPlay").addEventListener("click", () => setPlaying(!state.playing));
  $("#playMode").addEventListener("change", (e) => { state.playMode = e.target.value; });
  $("#previewScale").addEventListener("change", (e) => { state.previewScale = +e.target.value; renderPreview(); });

  /* Preview window visibility: hidden by default on narrow screens (<= 640 px) and short landscape; user choice wins. */
  let previewChoice = null; // null = automatic, true/false = explicit user choice
  const previewAutoHidden = () => window.innerWidth <= 640 && window.innerHeight > window.innerWidth || (window.innerHeight <= 480 && window.innerWidth > window.innerHeight);
  function previewVisible() { return previewChoice === null ? !previewAutoHidden() : previewChoice; }
  function applyPreviewVisibility() {
    const vis = previewVisible();
    const win = $("#previewWin");
    win.classList.toggle("pv-open", vis);
    win.classList.toggle("pv-closed", !vis);
    win.setAttribute("aria-hidden", String(!vis));
    const tb = $("#previewToggle");
    tb.setAttribute("aria-pressed", String(vis));
    tb.classList.toggle("active", vis);
    if (vis) renderPreview();
  }
  $("#previewToggle").addEventListener("click", () => { previewChoice = !previewVisible(); applyPreviewVisibility(); });
  $("#previewClose").addEventListener("click", () => { previewChoice = false; applyPreviewVisibility(); $("#previewToggle").focus({ preventScroll: true }); });
  window.addEventListener("resize", applyPreviewVisibility);
  applyPreviewVisibility();

  /* ================= panel tabs ================= */
  $$(".panel-tabs button").forEach((b) => b.addEventListener("click", () => {
    $$(".panel-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $$(".panel").forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.panel; });
  }));

  /* ================= serialization, save, gallery ================= */
  function serialize() {
    return { format: "pxf", version: 1, app: "PixelForge Studio", name: doc.name, id: doc.id, w: doc.w, h: doc.h, fps: doc.fps, playMode: state.playMode,
      frames: doc.frames.map((f) => ({ layers: f.layers.map((L) => ({ name: L.name, visible: L.visible, opacity: L.opacity, blend: L.blend, locked: L.locked, px: b64encode(L.px) })) })) };
  }
  function deserialize(o) {
    if (!o || o.format !== "pxf" || !Array.isArray(o.frames) || !o.frames.length) throw new Error("Not a PixelForge project");
    const w = clamp(parseInt(o.w, 10) || 32, 1, 128), h = clamp(parseInt(o.h, 10) || 32, 1, 128);
    const d = { id: o.id || uid(), name: String(o.name || "Untitled").slice(0, 60), w, h, fps: clamp(parseInt(o.fps, 10) || 8, 1, 24), frames: [] };
    o.frames.forEach((f) => {
      const layers = (f.layers || []).map((L) => {
        const nl = newLayer(String(L.name || "Layer"), w, h);
        try { const px = b64decode(L.px || ""); if (px.length === nl.px.length) nl.px = px; } catch (e) { /* ignore */ }
        nl.visible = L.visible !== false; nl.opacity = clamp(+L.opacity || 0, 0, 1); if (L.opacity === undefined) nl.opacity = 1;
        nl.blend = BLENDS.some((b) => b[0] === L.blend) ? L.blend : "source-over"; nl.locked = !!L.locked;
        return nl;
      });
      d.frames.push({ id: uid(), layers: layers.length ? layers : [newLayer("Layer 1", w, h)] });
    });
    return d;
  }
  function loadDoc(d, playMode) {
    doc = d; curFrame = 0; curLayer = 0; selection = null; floating = null;
    if (playMode) { state.playMode = playMode; $("#playMode").value = playMode; }
    undoStack.length = 0; redoStack.length = 0;
    $("#projectName").value = doc.name;
    afterDocChange(); fitZoom(); render(); scheduleSave();
  }
  let saveTimer = 0;
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
  function saveNow() {
    try {
      const data = serialize();
      localStorage.setItem(KEY_CUR, JSON.stringify(data));
      const gal = readGallery().filter((g) => g.id !== doc.id);
      gal.unshift({ id: doc.id, name: doc.name, updated: Date.now(), data });
      localStorage.setItem(KEY_GAL, JSON.stringify(gal.slice(0, 24)));
    } catch (e) { /* quota */ }
  }
  function readGallery() { try { const g = JSON.parse(localStorage.getItem(KEY_GAL) || "[]"); return Array.isArray(g) ? g : []; } catch (e) { return []; } }
  function download(blob, filename) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    lastDownload = { blob, filename };
  }
  let lastDownload = null;

  /* ================= projects dialog ================= */
  function openDialog(d) { if (!d.open) d.showModal(); }
  function closeDialog(d) { if (d.open) d.close(); }
  $$("dialog [data-close]").forEach((b) => b.addEventListener("click", () => closeDialog(b.closest("dialog"))));
  $$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));
  $("#projectBtn").addEventListener("click", () => { saveNow(); $("#projectName").value = doc.name; $("#resizeW").value = doc.w; $("#resizeH").value = doc.h; renderGallery(); renderTemplates(); openDialog($("#projectDialog")); });
  $("#projectName").addEventListener("change", (e) => { doc.name = e.target.value.trim() || "Untitled"; scheduleSave(); });
  function checkSize(w, h) {
    if (!(w >= 1 && h >= 1 && w <= 128 && h <= 128)) { toast("Size must be between 1 and 128"); return false; }
    if (!isPro() && Math.max(w, h) > FREE.size) { requirePro("Free canvases go up to 32×32. Pro unlocks up to 128×128."); return false; }
    return true;
  }
  function createCanvas(w, h) {
    if (!checkSize(w, h)) return;
    saveNow();
    loadDoc(newDoc(w, h, "Untitled"));
    closeDialog($("#projectDialog")); toast("New " + w + "×" + h + " canvas");
  }
  $$("#sizePresets button").forEach((b) => b.addEventListener("click", () => { const s = +b.dataset.size; createCanvas(s, s); }));
  $("#newCustom").addEventListener("click", () => createCanvas(parseInt($("#newW").value, 10), parseInt($("#newH").value, 10)));
  $("#resizeBtn").addEventListener("click", () => {
    const w = parseInt($("#resizeW").value, 10), h = parseInt($("#resizeH").value, 10);
    if (!checkSize(w, h)) return;
    commitFloating();
    commitDocChange("Resize canvas", () => {
      doc.frames.forEach((f) => f.layers.forEach((L) => {
        const np = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < Math.min(h, doc.h); y++) for (let x = 0; x < Math.min(w, doc.w); x++) { const a = (y * doc.w + x) * 4, b = (y * w + x) * 4; np.set(L.px.subarray(a, a + 4), b); }
        L.px = np;
      }));
      doc.w = w; doc.h = h;
    });
    fitZoom(); render(); closeDialog($("#projectDialog"));
  });
  function templateDoc(t) {
    const built = t.build();
    const d = { id: uid(), name: built.name, w: built.w, h: built.h, fps: built.fps, frames: [] };
    built.frames.forEach((layers, fi) => {
      d.frames.push({ id: uid(), layers: layers.map((src, li) => { const L = newLayer((built.layerNames && built.layerNames[fi] && built.layerNames[fi][li]) || "Layer " + (li + 1), built.w, built.h); L.px.set(src.px); return L; }) });
    });
    return d;
  }
  function renderTemplates() {
    const grid = $("#templateGrid"); grid.innerHTML = "";
    PFTemplates.forEach((t) => {
      const d = templateDoc(t);
      const b = document.createElement("button"); b.type = "button"; b.dataset.template = t.id;
      const c = document.createElement("canvas"); c.width = d.w; c.height = d.h;
      const save = doc; doc = d; c.getContext("2d").drawImage(compositeFrame(0), 0, 0); doc = save;
      const label = document.createElement("span"); label.textContent = d.name;
      b.append(c, label);
      if (!isPro()) { const tag = document.createElement("span"); tag.className = "pro-tag"; tag.textContent = "Pro"; b.appendChild(tag); }
      b.addEventListener("click", () => {
        if (!requirePro("Starter templates are a Pro feature.")) return;
        saveNow(); loadDoc(templateDoc(t)); closeDialog($("#projectDialog")); toast("Loaded template: " + d.name);
      });
      grid.appendChild(b);
    });
  }
  function renderGallery() {
    const ul = $("#gallery"); ul.innerHTML = "";
    const gal = readGallery();
    if (!gal.length) { const li = document.createElement("li"); li.textContent = "No saved projects yet."; ul.appendChild(li); return; }
    gal.forEach((g) => {
      const li = document.createElement("li");
      const c = document.createElement("canvas"); c.width = 32; c.height = 32;
      try { const d = deserialize(g.data); const save = doc; doc = d; const img = compositeFrame(0); doc = save; const cg = c.getContext("2d"); cg.imageSmoothingEnabled = false; cg.drawImage(img, 0, 0, 32, 32); } catch (e) { /* ignore */ }
      const nm = document.createElement("span"); nm.className = "gname"; nm.textContent = g.name + " · " + g.data.w + "×" + g.data.h + (g.id === doc.id ? " (open)" : "");
      const open = document.createElement("button"); open.type = "button"; open.className = "sbtn"; open.textContent = "Open";
      open.addEventListener("click", () => { try { saveNow(); loadDoc(deserialize(g.data), g.data.playMode); closeDialog($("#projectDialog")); } catch (e) { toast("Could not open project"); } });
      const del = document.createElement("button"); del.type = "button"; del.className = "sbtn"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete " + g.name);
      del.addEventListener("click", () => { try { localStorage.setItem(KEY_GAL, JSON.stringify(readGallery().filter((x) => x.id !== g.id))); } catch (e) { /* ignore */ } renderGallery(); });
      li.append(c, nm, open, del);
      ul.appendChild(li);
    });
  }
  $("#savePxf").addEventListener("click", () => { commitFloating(); download(new Blob([JSON.stringify(serialize())], { type: "application/json" }), safeName() + ".pxf"); toast("Project saved as .pxf"); });
  $("#loadPxf").addEventListener("click", () => $("#pxfInput").click());
  $("#pxfInput").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { saveNow(); const o = JSON.parse(r.result); loadDoc(deserialize(o), o.playMode); closeDialog($("#projectDialog")); toast("Project loaded"); } catch (err) { toast("This file is not a valid .pxf project"); } };
    r.readAsText(f); e.target.value = "";
  });
  const safeName = () => (doc.name || "pixelforge").replace(/[^a-z0-9\-_]+/gi, "-").replace(/^-+|-+$/g, "") || "pixelforge";

  /* ================= export ================= */
  function fillScaleSelects() {
    [["#pngScale", false], ["#sheetScale", true], ["#gifScale", true]].forEach(([sel, pro]) => {
      const el = $(sel); const prev = el.value; el.innerHTML = "";
      for (let s = 1; s <= 16; s++) {
        const o = document.createElement("option"); o.value = s;
        const locked = !isPro() && (pro || s > FREE.pngScale);
        o.textContent = s + "×" + (locked ? " (Pro)" : "");
        el.appendChild(o);
      }
      el.value = prev || (sel === "#pngScale" ? "4" : "4");
    });
  }
  function scaledCanvas(src, s) {
    const c = document.createElement("canvas"); c.width = src.width * s; c.height = src.height * s;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function canvasBlob(c) { return new Promise((res) => c.toBlob(res, "image/png")); }
  function showExportPreview(blob) {
    const img = $("#exportPreviewImg"); img.src = URL.createObjectURL(blob); $("#exportPreview").hidden = false;
  }
  $("#exportBtn").addEventListener("click", () => { commitFloating(); openDialog($("#exportDialog")); });
  $("#pngScale").addEventListener("change", (e) => { if (!isPro() && +e.target.value > FREE.pngScale) { e.target.value = String(FREE.pngScale); requirePro("Free PNG export goes up to 4×. Pro unlocks up to 16×."); } });
  $("#pngExport").addEventListener("click", async () => {
    let s = +$("#pngScale").value;
    if (!isPro() && s > FREE.pngScale) s = FREE.pngScale;
    const all = $("#pngAllFrames").checked;
    const list = all ? doc.frames.map((_, i) => i) : [curFrame];
    let first = null;
    for (const i of list) {
      const blob = await canvasBlob(scaledCanvas(compositeFrame(i), s));
      if (!first) first = blob;
      download(blob, safeName() + (all ? "-frame" + (i + 1) : "") + "-" + s + "x.png");
    }
    if (first) showExportPreview(first);
    toast("PNG exported at " + s + "×");
  });
  $("#sheetExport").addEventListener("click", async () => {
    if (!requirePro("Sprite sheet export is a Pro feature.")) return;
    const s = +$("#sheetScale").value;
    const n = doc.frames.length;
    const grid = $("#sheetLayout").value === "grid";
    const cols = grid ? Math.ceil(Math.sqrt(n)) : n;
    const rows = Math.ceil(n / cols);
    const fw = doc.w * s, fh = doc.h * s;
    const c = document.createElement("canvas"); c.width = cols * fw; c.height = rows * fh;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    const meta = { frames: [], meta: { app: "PixelForge Studio", image: safeName() + "-sheet.png", format: "RGBA8888", size: { w: c.width, h: c.height }, scale: s, fps: doc.fps, layout: grid ? "grid" : "horizontal" } };
    for (let i = 0; i < n; i++) {
      const x = (i % cols) * fw, y = Math.floor(i / cols) * fh;
      g.drawImage(compositeFrame(i), x, y, fw, fh);
      meta.frames.push({ filename: "frame_" + i, frame: { x, y, w: fw, h: fh }, duration: Math.round(1000 / doc.fps) });
    }
    const blob = await canvasBlob(c);
    download(blob, safeName() + "-sheet.png");
    setTimeout(() => download(new Blob([JSON.stringify(meta, null, 2)], { type: "application/json" }), safeName() + "-sheet.json"), 300);
    showExportPreview(blob);
    toast("Sprite sheet + JSON exported");
  });
  $("#gifExport").addEventListener("click", () => {
    if (!requirePro("Animated GIF export is a Pro feature.")) return;
    const s = +$("#gifScale").value;
    const frames = doc.frames.map((_, i) => {
      const c = scaledCanvas(compositeFrame(i), s);
      return { data: c.getContext("2d").getImageData(0, 0, c.width, c.height).data, delayCs: Math.round(100 / doc.fps) };
    });
    if (state.playMode === "pingpong" && frames.length > 2) { for (let i = frames.length - 2; i >= 1; i--) frames.push(frames[i]); }
    const bytes = PFGif.encode(doc.w * s, doc.h * s, frames, { loop: true });
    const blob = new Blob([bytes], { type: "image/gif" });
    download(blob, safeName() + ".gif");
    showExportPreview(blob);
    toast("Animated GIF exported (" + frames.length + " frames)");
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
  function restore() { toast("No previous purchases found in this web demo."); }
  $("#restoreBtn").addEventListener("click", restore);
  $("#restoreBtn2").addEventListener("click", restore);
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier"); }));

  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("button"); if (b) b.blur(); });

  /* ================= keyboard ================= */
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && k === "y") { e.preventDefault(); redo(); return; }
    if (mod && k === "c") { e.preventDefault(); copySelection(); return; }
    if (mod && k === "v") { e.preventDefault(); pasteClipboard(); return; }
    if (mod && k === "a") { e.preventDefault(); commitFloating(); selection = { x: 0, y: 0, w: doc.w, h: doc.h }; setTool("select"); render(); return; }
    if (mod) return;
    const map = { b: "pencil", e: "eraser", g: "fill", i: "picker", l: "line", r: "rect", o: "ellipse", d: "dither", m: "select", h: "pan" };
    if (map[k]) { setTool(map[k]); return; }
    if (k === "x") { $("#swapColors").click(); return; }
    if (k === " ") { spaceDown = true; e.preventDefault(); return; }
    if (k === "[") { state.brush = clamp(state.brush - 1, 1, 8); $("#brushSize").value = state.brush; $("#brushSizeOut").textContent = state.brush; }
    if (k === "]") { state.brush = clamp(state.brush + 1, 1, 8); $("#brushSize").value = state.brush; $("#brushSizeOut").textContent = state.brush; }
    if (e.key === "+" || e.key === "=") zoomAt(state.zoom + 1);
    if (e.key === "-" || e.key === "_") zoomAt(state.zoom - 1);
    if (k === "delete" || k === "backspace") { if (selection || floating) { e.preventDefault(); deleteSelection(); } }
    if (k === "escape") { if (floating) { floating = null; pending = null; } selection = null; render(); }
    if (k === "enter" && floating) { commitFloating(); render(); }
  });
  window.addEventListener("keyup", (e) => { if (e.key === " ") spaceDown = false; });

  /* ================= toast ================= */
  let toastTimer = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }

  /* ================= init ================= */
  try { state.recent = JSON.parse(localStorage.getItem(KEY_RECENT) || "[]") || []; } catch (e) { state.recent = []; }
  try { const cp = JSON.parse(localStorage.getItem(KEY_CUSTOM_PAL) || "[]"); if (Array.isArray(cp)) state.customPalettes = cp.filter((p) => p && p.custom && Array.isArray(p.colors)); } catch (e) { /* ignore */ }
  let restored = false;
  try { const raw = localStorage.getItem(KEY_CUR); if (raw) { const o = JSON.parse(raw); doc = deserialize(o); if (o.playMode === "pingpong") { state.playMode = "pingpong"; $("#playMode").value = "pingpong"; } restored = true; } } catch (e) { /* ignore */ }

  setTool("pencil");
  applyPlan();
  renderLayers(); renderFrames(); updateUndoButtons();
  $("#projectName").value = doc.name;
  requestAnimationFrame(() => { resizeStage(); fitZoom(); render(); renderPreview(); });
  window.addEventListener("resize", () => { resizeStage(); });
  if (window.ResizeObserver) new ResizeObserver(() => resizeStage()).observe(stage);
  void restored;

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  window.JonidgeMonetization = {
    app: "pixelforge-studio", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
    plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
    onPurchase: null,
    showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resizeStage(); } },
    hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resizeStage(); }
  };
  window.PixelForge = {
    getDoc: () => serialize(),
    pixel: (x, y, fi) => { const d = framePixels(fi === undefined ? curFrame : fi); const i = (y * doc.w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; },
    viewInfo: () => ({ zoom: state.zoom, panX: state.panX, panY: state.panY, rect: view.getBoundingClientRect().toJSON(), w: doc.w, h: doc.h, tile: state.tile }),
    undoDepth: () => undoStack.length,
    lastDownload: () => lastDownload,
    setPrimary: (hex) => { state.activeSlot = "primary"; setActiveColor(hexToRgba(hex)); },
    ellipsePoints
  };
  /* Expansion bridge (used by expand.js) */
  window.PixelForge.api = {
    $, $$, clamp, uid, state, FREE, BLENDS,
    doc: () => doc, setDocRef: null,
    cur: () => ({ frame: curFrame, layer: curLayer }),
    setCur: (f, l) => { if (f != null) curFrame = clamp(f, 0, doc.frames.length - 1); if (l != null) curLayer = clamp(l, 0, doc.frames[curFrame].layers.length - 1); },
    layer: () => layer(), frame: () => frame(),
    isPro, requirePro, toast, newLayer, cloneFrame,
    beginStroke, endStroke, commitDocChange, snapshotDoc, afterDocChange, commitFloating,
    render, renderPreview, renderLayers, renderFrames, renderPalettes, renderTemplates,
    serialize, deserialize, loadDoc, saveNow, scheduleSave, compositeFrame, framePixels, download,
    hexToRgba, rgbaToHex, b64encode, b64decode, activeColor, setActiveColor, addRecent,
    undo, redo, safeName, openDialog, closeDialog, allPalettes, currentPalette, setPlaying,
    view: () => view, screenToPixel
  };
})();
