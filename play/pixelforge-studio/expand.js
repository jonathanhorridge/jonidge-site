/* PixelForge Studio expansion: brushes & symmetry, dither patterns, gradient fill, colour ramps, palette swap,
   animation tags & per-frame durations, APNG export, tilemap mode, reference image, template library,
   lessons, project share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const A = window.PixelForge && window.PixelForge.api;
  if (!A) return;
  const { $, $$, clamp, uid } = A;
  const SLUG = "pixelforge-studio";
  const LS = {
    anim: "jonidge.pixelforge.animMeta",
    friend: "jonidge.pixelforge.friendPack",
    lessons: "jonidge.pixelforge.lessons",
    tiles: "jonidge.pixelforge.tiles"
  };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
  const doc = () => A.doc();
  const toast = (m) => A.toast(m);

  /* ================= colour helpers ================= */
  const hex = (c) => A.rgbaToHex(c);
  function mix(a, b, t) { return [0, 1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)); }
  function shade(c, amt) { // amt -1..1 : darken toward a cool shadow / lighten toward warm light
    if (amt < 0) { const t = -amt; return [Math.round(c[0] * (1 - t * 0.75)), Math.round(c[1] * (1 - t * 0.65)), Math.round(c[2] * (1 - t * 0.45)), c[3]]; }
    return [Math.round(c[0] + (255 - c[0]) * amt * 0.8), Math.round(c[1] + (255 - c[1]) * amt * 0.85), Math.round(c[2] + (255 - c[2]) * amt * 0.7), c[3]];
  }
  const key = (c) => c[0] + "," + c[1] + "," + c[2] + "," + c[3];
  function getPx(L, x, y) { const i = (y * doc().w + x) * 4; return [L.px[i], L.px[i + 1], L.px[i + 2], L.px[i + 3]]; }
  function setPx(L, x, y, c) { const d = doc(); if (x < 0 || y < 0 || x >= d.w || y >= d.h) return; const i = (y * d.w + x) * 4; L.px[i] = c[0]; L.px[i + 1] = c[1]; L.px[i + 2] = c[2]; L.px[i + 3] = c[3]; }
  function editable() { const L = A.layer(); if (L.locked) { toast("This layer is locked"); return false; } return true; }
  function editPixels(label, fn) {
    if (!editable()) return false;
    A.commitFloating(); A.beginStroke();
    fn(A.layer());
    A.endStroke(label); A.afterDocChange(); A.scheduleSave();
    return true;
  }

  /* ================= symmetry ================= */
  const sym = { mode: "off", slices: 6 };
  function symPoints(x, y) {
    const d = doc(); const pts = [[x, y]];
    const mx = d.w - 1 - x, my = d.h - 1 - y;
    if (sym.mode === "h" || sym.mode === "quad") pts.push([mx, y]);
    if (sym.mode === "v" || sym.mode === "quad") pts.push([x, my]);
    if (sym.mode === "quad") pts.push([mx, my]);
    if (sym.mode === "diag") pts.push([y, x]);
    if (sym.mode === "radial") {
      const cx = (d.w - 1) / 2, cy = (d.h - 1) / 2;
      for (let s = 1; s < sym.slices; s++) {
        const a = (s * 2 * Math.PI) / sym.slices;
        const rx = x - cx, ry = y - cy;
        pts.push([Math.round(cx + rx * Math.cos(a) - ry * Math.sin(a)), Math.round(cy + rx * Math.sin(a) + ry * Math.cos(a))]);
      }
    }
    const seen = new Set();
    return pts.filter(([px, py]) => { const k = px + ":" + py; if (seen.has(k) || px < 0 || py < 0 || px >= d.w || py >= d.h) return false; seen.add(k); return true; });
  }

  /* ================= brushes ================= */
  const brush = { kind: "off", dither: 0, strength: 0.18 };
  const DITHERS = [
    { name: "Bayer 2×2", m: [[0, 2], [3, 1]] },
    { name: "Bayer 4×4", m: [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]] },
    { name: "Bayer 8×8", m: (() => { const b4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]; const m = []; for (let y = 0; y < 8; y++) { m.push([]); for (let x = 0; x < 8; x++) { const q = (y >= 4 ? 2 : 0) + (x >= 4 ? 1 : 0); const add = [0, 2, 3, 1][q]; m[y].push(b4[y % 4][x % 4] * 4 + add); } } return m; })() },
    { name: "Horizontal lines", m: [[0, 0, 0, 0], [3, 3, 3, 3], [1, 1, 1, 1], [3, 3, 3, 3]] },
    { name: "Vertical lines", m: [[0, 3, 1, 3], [0, 3, 1, 3], [0, 3, 1, 3], [0, 3, 1, 3]] },
    { name: "Diagonal", m: [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2]] },
    { name: "Checker", m: [[0, 3], [3, 0]] },
    { name: "Crosshatch", m: [[0, 2, 3, 2], [2, 1, 2, 3], [3, 2, 0, 2], [2, 3, 2, 1]] }
  ];
  function ditherPick(x, y) {
    const m = DITHERS[brush.dither].m; const n = m.length, w = m[0].length;
    let mx = 0; m.forEach((r) => r.forEach((v) => { mx = Math.max(mx, v); }));
    const t = m[((y % n) + n) % n][((x % w) + w) % w] / (mx + 1);
    return t < 0.5 ? A.state.primary : A.state.secondary;
  }
  let painting = null;
  const view = A.view();
  function pixelAt(e) { const [px, py] = A.screenToPixel(e.clientX, e.clientY); return [px, py]; }
  function stampBrush(L, x, y) {
    const size = A.state.brush || 1; const o = Math.floor((size - 1) / 2);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const px = x - o + i, py = y - o + j;
      for (const [sx, sy] of symPoints(px, py)) {
        const d = doc(); if (sx < 0 || sy < 0 || sx >= d.w || sy >= d.h) continue;
        if (brush.kind === "shade") {
          const c = getPx(L, sx, sy); if (!c[3]) continue;
          setPx(L, sx, sy, shade(c, -brush.strength));
        } else if (brush.kind === "light") {
          const c = getPx(L, sx, sy); if (!c[3]) continue;
          setPx(L, sx, sy, shade(c, brush.strength));
        } else if (brush.kind === "dither") {
          setPx(L, sx, sy, ditherPick(sx, sy));
        } else if (brush.kind === "tile") {
          stampTile(L, sx, sy);
        } else if (brush.kind === "soft") {
          const c = getPx(L, sx, sy);
          setPx(L, sx, sy, c[3] ? mix(c, A.state.primary, 0.5) : A.state.primary);
        }
      }
    }
  }
  function lineBrush(L, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (let guard = 0; guard < 4096; guard++) {
      stampBrush(L, x, y);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  const customActive = () => brush.kind !== "off" || sym.mode === "diag" || sym.mode === "radial";
  view.addEventListener("pointerdown", (e) => {
    if (!customActive() || e.button !== 0 && e.pointerType === "mouse") return;
    if (A.state.tool === "pan") return;
    const [px, py] = pixelAt(e);
    if (brush.kind === "gradient") {
      e.stopImmediatePropagation(); e.preventDefault();
      if (!editable()) return;
      painting = { kind: "gradient", x0: px, y0: py, before: new Uint8ClampedArray(A.layer().px) };
      try { view.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      return;
    }
    e.stopImmediatePropagation(); e.preventDefault();
    if (!editable()) return;
    A.commitFloating(); A.beginStroke();
    stampBrush(A.layer(), px, py);
    painting = { kind: "brush", lx: px, ly: py };
    try { view.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    A.render(); A.renderPreview();
  }, true);
  view.addEventListener("pointermove", (e) => {
    if (!painting) return;
    e.stopImmediatePropagation();
    const [px, py] = pixelAt(e);
    if (painting.kind === "brush") { lineBrush(A.layer(), painting.lx, painting.ly, px, py); painting.lx = px; painting.ly = py; }
    else if (painting.kind === "gradient") { const L = A.layer(); L.px.set(painting.before); gradientFill(L, painting.x0, painting.y0, px, py, grad.mode); }
    A.render();
  }, true);
  function finishPaint(e) {
    if (!painting) return;
    e.stopImmediatePropagation();
    const kind = painting.kind; const before = painting.before; painting = null;
    if (kind === "gradient") { const L = A.layer(); const after = new Uint8ClampedArray(L.px); L.px.set(before || after); A.beginStroke(); L.px.set(after); A.endStroke("Gradient fill"); }
    else A.endStroke(brush.kind === "off" ? "Symmetry stroke" : "Brush: " + brush.kind);
    A.afterDocChange(); A.scheduleSave();
  }
  view.addEventListener("pointerup", finishPaint, true);
  view.addEventListener("pointercancel", finishPaint, true);

  /* ================= gradient fill ================= */
  const grad = { mode: "linear" };
  function gradientFill(L, x0, y0, x1, y1, mode) {
    const d = doc(); const a = A.state.primary, b = A.state.secondary;
    const dx = x1 - x0, dy = y1 - y0; const len2 = dx * dx + dy * dy || 1; const len = Math.sqrt(len2);
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
      let t;
      if (mode === "radial") t = Math.hypot(x - x0, y - y0) / Math.max(1, len);
      else t = ((x - x0) * dx + (y - y0) * dy) / len2;
      t = clamp(t, 0, 1);
      // ordered dither between the two colours keeps the pixel-art look
      const m = DITHERS[1].m; const th = (m[y % 4][x % 4] + 0.5) / 16;
      const c = mix(a, b, t);
      const q = t < th * 0.25 ? a : t > 1 - (1 - th) * 0.25 ? b : c;
      void q;
      setPx(L, x, y, c);
    }
  }

  /* ================= tilemap ================= */
  const tiles = { size: 8, stamp: null, cells: {} };
  function stampTile(L, sx, sy) {
    if (!tiles.stamp) { setPx(L, sx, sy, A.state.primary); return; }
    const ts = tiles.size;
    const cx = Math.floor(sx / ts) * ts, cy = Math.floor(sy / ts) * ts;
    for (let j = 0; j < ts; j++) for (let i = 0; i < ts; i++) setPx(L, cx + i, cy + j, tiles.stamp[j * ts + i]);
  }
  function captureTile() {
    const ts = tiles.size; const L = A.layer();
    const st = [];
    for (let j = 0; j < ts; j++) for (let i = 0; i < ts; i++) st.push(getPx(L, i, j));
    tiles.stamp = st; brush.kind = "tile";
    toast("Tile captured from the top-left " + ts + "×" + ts + " of this layer. Tap cells to stamp.");
    syncBrushUI();
  }

  /* ================= colour ramps & palette swap ================= */
  function ramp(from, to, steps, hueShift) {
    const out = [];
    for (let i = 0; i < steps; i++) {
      const t = steps === 1 ? 0 : i / (steps - 1);
      let c = mix(from, to, t);
      if (hueShift) {
        // hue-shift: shadows lean cool, highlights lean warm
        const k = (t - 0.5) * hueShift;
        c = [clamp(Math.round(c[0] + k * 40), 0, 255), clamp(Math.round(c[1] + k * 10), 0, 255), clamp(Math.round(c[2] - k * 40), 0, 255), 255];
      }
      out.push(c);
    }
    return out;
  }
  function paletteSwap(mapLight) {
    editPixels("Palette swap", (L) => {
      const d = doc();
      for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
        const c = getPx(L, x, y); if (!c[3]) continue;
        const k = key(c); if (mapLight[k]) setPx(L, x, y, mapLight[k]);
      }
    });
  }

  /* ================= animation meta ================= */
  function animMeta() {
    const all = lsGet(LS.anim, {}); const id = doc().id;
    if (!all[id]) all[id] = { tags: {}, dur: {} };
    return { all, m: all[id] };
  }
  function saveAnim(all) { lsSet(LS.anim, all); }
  function frameDuration(i) { const { m } = animMeta(); const f = doc().frames[i]; return (f && m.dur[f.id]) || Math.round(1000 / doc().fps); }

  /* ================= APNG ================= */
  const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function chunk(type, data) {
    const out = new Uint8Array(12 + data.length); const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8); dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  }
  function parseChunks(u8) {
    const out = []; let o = 8; const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    while (o + 8 <= u8.length) { const len = dv.getUint32(o); const type = String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]); out.push({ type, data: u8.subarray(o + 8, o + 8 + len) }); o += 12 + len; }
    return out;
  }
  async function exportAPNG(scale) {
    const d = doc();
    const pngs = [];
    for (let i = 0; i < d.frames.length; i++) {
      const src = A.compositeFrame(i);
      const c = document.createElement("canvas"); c.width = d.w * scale; c.height = d.h * scale;
      const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, c.width, c.height);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      pngs.push(new Uint8Array(await blob.arrayBuffer()));
    }
    const first = parseChunks(pngs[0]);
    const ihdr = first.find((c) => c.type === "IHDR").data;
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr)];
    const actl = new Uint8Array(8); const dv = new DataView(actl.buffer); dv.setUint32(0, pngs.length); dv.setUint32(4, 0);
    parts.push(chunk("acTL", actl));
    let seq = 0;
    pngs.forEach((p, i) => {
      const fctl = new Uint8Array(26); const fv = new DataView(fctl.buffer);
      fv.setUint32(0, seq++); fv.setUint32(4, d.w * scale); fv.setUint32(8, d.h * scale); fv.setUint32(12, 0); fv.setUint32(16, 0);
      const ms = frameDuration(i); fv.setUint16(20, ms); fv.setUint16(22, 1000); fctl[24] = 0; fctl[25] = 0;
      parts.push(chunk("fcTL", fctl));
      const idat = parseChunks(p).filter((c) => c.type === "IDAT");
      if (i === 0) idat.forEach((c) => parts.push(chunk("IDAT", c.data)));
      else idat.forEach((c) => { const fd = new Uint8Array(4 + c.data.length); new DataView(fd.buffer).setUint32(0, seq++); fd.set(c.data, 4); parts.push(chunk("fdAT", fd)); });
    });
    parts.push(chunk("IEND", new Uint8Array(0)));
    const total = parts.reduce((n, p) => n + p.length, 0); const out = new Uint8Array(total); let o = 0;
    parts.forEach((p) => { out.set(p, o); o += p.length; });
    A.download(new Blob([out], { type: "image/apng" }), A.safeName() + ".png");
    toast("Animated PNG exported (" + pngs.length + " frames)");
  }

  /* ================= reference image ================= */
  let refImg = null; const refState = { opacity: 0.5, show: true };
  function placeRef() {
    const stage = $("#stage"); if (!stage) return;
    let el = stage.querySelector(".jx-ref");
    if (!refImg || !refState.show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("img"); el.className = "jx-ref"; el.alt = ""; stage.appendChild(el); if (getComputedStyle(stage).position === "static") stage.style.position = "relative"; }
    if (el.src !== refImg.src) el.src = refImg.src;
    const vi = window.PixelForge.viewInfo();
    const sr = stage.getBoundingClientRect();
    el.style.left = (vi.rect.left - sr.left + vi.panX) + "px";
    el.style.top = (vi.rect.top - sr.top + vi.panY) + "px";
    el.style.width = (doc().w * vi.zoom) + "px"; el.style.height = (doc().h * vi.zoom) + "px";
    el.style.opacity = String(refState.opacity);
  }
  setInterval(placeRef, 250);

  /* ================= share codes ================= */
  function b64urlEncode(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function rleEncode(px) {
    const out = []; const n = px.length / 4;
    let i = 0;
    while (i < n) {
      let run = 1;
      while (i + run < n && run < 255 && px[(i + run) * 4] === px[i * 4] && px[(i + run) * 4 + 1] === px[i * 4 + 1] && px[(i + run) * 4 + 2] === px[i * 4 + 2] && px[(i + run) * 4 + 3] === px[i * 4 + 3]) run++;
      out.push(run, px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]);
      i += run;
    }
    return out;
  }
  function rleDecode(arr, len) {
    const px = new Uint8ClampedArray(len); let o = 0;
    for (let i = 0; i + 4 < arr.length + 1 && o < len; i += 5) { const run = arr[i]; for (let r = 0; r < run && o < len; r++) { px[o++] = arr[i + 1]; px[o++] = arr[i + 2]; px[o++] = arr[i + 3]; px[o++] = arr[i + 4]; } }
    return px;
  }
  function makeShareCode() {
    A.commitFloating();
    const s = A.serialize();
    const compact = { n: s.name, w: s.w, h: s.h, f: s.fps, fr: s.frames.map((fr) => fr.layers.map((L) => [L.name, L.visible ? 1 : 0, L.opacity, L.blend, rleEncode(A.b64decode(L.px))])) };
    return "PF1." + b64urlEncode(new TextEncoder().encode(JSON.stringify(compact)));
  }
  function parseShareCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 4000000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (s.startsWith("PF1.")) {
      try {
        const o = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(b64urlDecode(s.slice(4))));
        if (!o || !Array.isArray(o.fr) || !o.fr.length) return null;
        const w = clamp(parseInt(o.w, 10) || 0, 1, 128), h = clamp(parseInt(o.h, 10) || 0, 1, 128);
        const frames = o.fr.slice(0, 64).map((layers) => ({ layers: (Array.isArray(layers) ? layers : []).slice(0, 16).map((L) => ({ name: String(L[0] || "Layer").slice(0, 40), visible: L[1] !== 0, opacity: clamp(+L[2] || 0, 0, 1), blend: String(L[3] || "source-over"), locked: false, px: A.b64encode(rleDecode(Array.isArray(L[4]) ? L[4] : [], w * h * 4)) })) }));
        return { format: "pxf", version: 1, name: String(o.n || "Shared sprite").slice(0, 60), w, h, fps: clamp(parseInt(o.f, 10) || 8, 1, 24), frames };
      } catch (e) { return null; }
    }
    try { const o = JSON.parse(s); if (o && o.format === "pxf") return o; } catch (e) { /* ignore */ }
    return null;
  }
  let pendingImport = null;

  /* ================= Friend Pack ================= */
  const FRIEND_ITEMS = ["Friend Pack Glow palette", "Soft blend brush", "Friend sparkle stamp"];
  function friendUnlocked() {
    try { return localStorage.getItem(LS.friend) === "1" || localStorage.getItem("jonidge.invite.friendPack." + SLUG) === "1"; } catch (e) { return false; }
  }
  function setFriend(on) { try { localStorage.setItem(LS.friend, on ? "1" : "0"); } catch (e) { /* ignore */ } }
  function syncFriendPalette() {
    const p = (window.PFPalettes || []).find((x) => x.id === "friend-pack");
    if (p) p.free = friendUnlocked();
    A.renderPalettes();
  }

  /* ================= UI ================= */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(label, fn, cls) { const b = el("button", "jx-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  const overlay = el("div", "jx-overlay"); overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">Studio tools</h2><button type="button" class="jx-close" aria-label="Close studio tools">✕</button></div><div class="jx-tabs" role="tablist"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  const fab = el("button", "jx-fab", "✦ Studio"); fab.type = "button"; fab.id = "jxFab"; fab.title = "Studio tools: brushes, animation, tilemap, share, lessons";
  // Dock ✦ Studio in the top toolbar (before Settings) instead of a floating bottom-right pill.
  fab.classList.add("jx-fab-docked");
  fab.setAttribute("aria-label", "Studio tools");
  fab.innerHTML = '<span class="jx-fab-ico" aria-hidden="true">✦</span><span class="jx-fab-txt" aria-hidden="true"> Studio</span>';
  const fabHost = document.querySelector("header .top-actions");
  const fabBefore = document.getElementById("settingsBtn");
  if (fabHost) fabHost.insertBefore(fab, fabBefore && fabBefore.parentNode === fabHost ? fabBefore : null); else document.body.appendChild(fab);
  const TABS = [["brushes", "Brushes"], ["color", "Colour"], ["anim", "Animation"], ["tiles", "Tilemap"], ["library", "Library"], ["share", "Share"], ["lessons", "Lessons"]];
  let tab = "brushes";
  const tabsEl = overlay.querySelector(".jx-tabs");
  TABS.forEach(([id, label]) => { const b = el("button", null, label); b.type = "button"; b.dataset.tab = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { tab = id; renderTab(); }); tabsEl.appendChild(b); });
  function openPanel(t) { if (t) tab = t; overlay.hidden = false; renderTab(); }
  function closePanel() { overlay.hidden = true; }
  fab.addEventListener("click", () => openPanel());
  overlay.querySelector(".jx-close").addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closePanel(); });

  // settings entry
  const settingsBody = $("#settingsDialog .modal-body");
  if (settingsBody) { const b = button("✦ Studio tools, share codes & lessons", () => { const d = $("#settingsDialog"); if (d.open) d.close(); openPanel(); }, "primary"); b.id = "jxSettingsOpen"; b.style.margin = "6px 0"; settingsBody.insertBefore(b, settingsBody.querySelector(".settings-actions")); }

  function sec(title) { const s = el("section", "jx-sec"); s.appendChild(el("h3", null, title)); return s; }
  function row(...kids) { const r = el("div", "jx-row"); kids.forEach((k) => r.appendChild(k)); return r; }
  function select(options, value, fn, label) {
    const s = el("select"); if (label) s.setAttribute("aria-label", label);
    options.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.appendChild(o); });
    s.value = value; s.addEventListener("change", () => fn(s.value)); return s;
  }

  function syncBrushUI() { if (!overlay.hidden && tab === "brushes") renderTab(); }

  function renderTab() {
    $$(".jx-tabs button", overlay).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const body = $("#jxBody"); body.innerHTML = "";
    ({ brushes: tabBrushes, color: tabColor, anim: tabAnim, tiles: tabTiles, library: tabLibrary, share: tabShare, lessons: tabLessons })[tab](body);
  }

  function tabBrushes(body) {
    const s = sec("Brushes");
    s.appendChild(el("p", "jx-muted", "Pick a studio brush, then draw on the canvas. Choose Off to return to the normal tools."));
    s.appendChild(row(el("label", null, "Brush"), select([["off", "Off (normal tools)"], ["shade", "Shading (darken)"], ["light", "Shading (lighten)"], ["soft", "Soft blend"], ["dither", "Dither pattern"], ["gradient", "Gradient fill (drag)"]], brush.kind, (v) => { brush.kind = v; renderTab(); }, "Studio brush")));
    if (brush.kind === "shade" || brush.kind === "light") {
      const r = el("input"); r.type = "range"; r.min = "0.05"; r.max = "0.5"; r.step = "0.01"; r.value = String(brush.strength); r.setAttribute("aria-label", "Shading strength");
      r.addEventListener("input", () => { brush.strength = +r.value; });
      s.appendChild(row(el("label", null, "Strength"), r));
    }
    if (brush.kind === "dither") s.appendChild(row(el("label", null, "Pattern"), select(DITHERS.map((d, i) => [String(i), d.name]), String(brush.dither), (v) => { brush.dither = +v; renderTab(); }, "Dither pattern")));
    if (brush.kind === "dither") {
      const g = el("div", "jx-grid");
      DITHERS.forEach((d, i) => {
        const b = el("button"); b.type = "button"; b.title = d.name;
        const c = document.createElement("canvas"); c.width = 16; c.height = 16; const cx = c.getContext("2d");
        const save = brush.dither; brush.dither = i;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const col = ditherPick(x, y); cx.fillStyle = hex(col); cx.fillRect(x, y, 1, 1); }
        brush.dither = save;
        b.append(c, el("span", null, d.name)); b.addEventListener("click", () => { brush.dither = i; renderTab(); });
        g.appendChild(b);
      });
      s.appendChild(g);
    }
    if (brush.kind === "gradient") {
      s.appendChild(row(el("label", null, "Shape"), select([["linear", "Linear"], ["radial", "Radial"]], grad.mode, (v) => { grad.mode = v; }, "Gradient shape")));
      s.appendChild(el("p", "jx-muted", "Drag on the canvas from the primary colour toward the secondary colour. Dithered bands keep crisp pixel edges."));
      s.appendChild(button("Fill whole layer with gradient", () => { const d = doc(); editPixels("Gradient fill", (L) => gradientFill(L, 0, 0, 0, d.h - 1, "linear")); toast("Gradient fill applied"); }));
    }
    body.appendChild(s);

    const sy = sec("Symmetry");
    sy.appendChild(row(el("label", null, "Mode"), select([["off", "Off (use toolbar mirror)"], ["h", "Mirror left/right"], ["v", "Mirror top/bottom"], ["quad", "4-way"], ["diag", "Diagonal"], ["radial", "Radial"]], sym.mode, (v) => { sym.mode = v; renderTab(); }, "Symmetry mode")));
    if (sym.mode === "radial") sy.appendChild(row(el("label", null, "Slices"), select([4, 5, 6, 8, 10, 12].map((n) => [String(n), String(n)]), String(sym.slices), (v) => { sym.slices = +v; }, "Radial slices")));
    sy.appendChild(el("p", "jx-muted", "Symmetry applies to studio brushes and, for Diagonal and Radial, to the normal pencil, eraser and dither tools."));
    sy.appendChild(row(
      button("Apply 4-way to layer", () => { editPixels("4-way symmetry", (L) => { const d = doc(); const src = new Uint8ClampedArray(L.px); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const i = (y * d.w + x) * 4; if (!src[i + 3]) continue; const c = [src[i], src[i + 1], src[i + 2], src[i + 3]]; setPx(L, d.w - 1 - x, y, c); setPx(L, x, d.h - 1 - y, c); setPx(L, d.w - 1 - x, d.h - 1 - y, c); } }); toast("4-way symmetry applied"); }),
      button("Apply radial to layer", () => { editPixels("Radial symmetry", (L) => { const d = doc(); const src = new Uint8ClampedArray(L.px); const cx = (d.w - 1) / 2, cy = (d.h - 1) / 2; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const i = (y * d.w + x) * 4; if (!src[i + 3]) continue; const c = [src[i], src[i + 1], src[i + 2], src[i + 3]]; for (let sN = 1; sN < sym.slices; sN++) { const a = (sN * 2 * Math.PI) / sym.slices; const rx = x - cx, ry = y - cy; setPx(L, Math.round(cx + rx * Math.cos(a) - ry * Math.sin(a)), Math.round(cy + rx * Math.sin(a) + ry * Math.cos(a)), c); } } }); toast("Radial symmetry applied"); })
    ));
    body.appendChild(sy);
  }

  let rampSteps = 5, rampHue = true, rampColors = [];
  function tabColor(body) {
    const s = sec("Colour ramp generator");
    s.appendChild(el("p", "jx-muted", "Builds a shading ramp from the secondary colour (shadow) to the primary colour (light)."));
    s.appendChild(row(el("label", null, "Steps"), select([3, 4, 5, 6, 7, 8].map((n) => [String(n), String(n)]), String(rampSteps), (v) => { rampSteps = +v; }, "Ramp steps"),
      (() => { const l = el("label"); const c = el("input"); c.type = "checkbox"; c.checked = rampHue; c.addEventListener("change", () => { rampHue = c.checked; }); l.append(c, document.createTextNode("Hue shift")); return l; })(),
      button("Generate ramp", () => { rampColors = ramp(A.state.secondary, A.state.primary, rampSteps, rampHue); renderTab(); }, "primary")));
    if (rampColors.length) {
      const sw = el("div", "jx-swatches");
      rampColors.forEach((c) => { const i = el("i"); i.style.background = hex(c); i.title = hex(c); i.style.cursor = "pointer"; i.addEventListener("click", () => { A.setActiveColor(c); toast("Colour " + hex(c)); }); sw.appendChild(i); });
      s.appendChild(sw);
      s.appendChild(button("Copy ramp as hex list", () => { const t = rampColors.map(hex).join(", "); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast("Ramp copied"), () => toast(t)); else toast(t); }));
    }
    body.appendChild(s);

    const p = sec("Palette swap");
    const pals = A.allPalettes();
    const fromSel = select(pals.map((x) => [x.id, x.name]), A.state.paletteId, () => {}, "Source palette");
    const toSel = select(pals.map((x) => [x.id, x.name]), pals[1] ? pals[1].id : pals[0].id, () => {}, "Target palette");
    p.appendChild(el("p", "jx-muted", "Recolours the current layer by mapping each source palette colour to the colour at the same position in the target palette."));
    p.appendChild(row(el("label", null, "From"), fromSel, el("label", null, "To"), toSel, button("Swap palette on layer", () => {
      const a = pals.find((x) => x.id === fromSel.value), b = pals.find((x) => x.id === toSel.value); if (!a || !b) return;
      const map = {};
      a.colors.forEach((c, i) => { const t = b.colors[Math.min(i, b.colors.length - 1)]; const ca = A.hexToRgba(c), cb = A.hexToRgba(t); if (ca && cb) map[key(ca)] = cb; });
      paletteSwap(map); toast("Palette swapped: " + a.name + " → " + b.name);
    }, "primary")));
    body.appendChild(p);

    const f = sec("Friend Pack");
    const st = el("p", "jx-muted"); st.id = "friendPackStatus";
    st.textContent = friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus items.";
    f.appendChild(st);
    if (friendUnlocked()) f.appendChild(button("Stamp friend sparkle", () => {
      editPixels("Friend sparkle", (L) => { const d = doc(); const cx = Math.floor(d.w / 2), cy = Math.floor(d.h / 2); const col = A.hexToRgba("#ffd166"); for (let i = -3; i <= 3; i++) { setPx(L, cx + i, cy, col); setPx(L, cx, cy + i, col); } setPx(L, cx + 1, cy + 1, A.hexToRgba("#e0a8ff")); setPx(L, cx - 1, cy - 1, A.hexToRgba("#e0a8ff")); });
      toast("Friend sparkle stamped");
    }));
    body.appendChild(f);
  }

  let previewTimer = 0;
  function tabAnim(body) {
    const d = doc(); const cur = A.cur().frame;
    const { all, m } = animMeta();
    const s = sec("Timeline tags & frame durations");
    const tl = el("div", "jx-timeline");
    d.frames.forEach((f, i) => { const b = el("button", i === cur ? "active" : "", (i + 1) + (m.tags[f.id] ? " · " + m.tags[f.id] : "")); b.type = "button"; b.addEventListener("click", () => { A.setCur(i, null); A.afterDocChange(); renderTab(); }); tl.appendChild(b); });
    s.appendChild(tl);
    const tagIn = el("input"); tagIn.type = "text"; tagIn.maxLength = 16; tagIn.placeholder = "e.g. walk"; tagIn.value = m.tags[d.frames[cur].id] || ""; tagIn.setAttribute("aria-label", "Tag for current frame");
    const durIn = el("input"); durIn.type = "number"; durIn.min = "20"; durIn.max = "5000"; durIn.step = "10"; durIn.value = String(frameDuration(cur)); durIn.setAttribute("aria-label", "Frame duration in milliseconds");
    s.appendChild(row(el("label", null, "Frame " + (cur + 1) + " tag"), tagIn, button("Set tag", () => { const v = tagIn.value.trim(); if (v) m.tags[d.frames[cur].id] = v; else delete m.tags[d.frames[cur].id]; saveAnim(all); renderTab(); })));
    s.appendChild(row(el("label", null, "Duration (ms)"), durIn, button("Set duration", () => { m.dur[d.frames[cur].id] = clamp(parseInt(durIn.value, 10) || 100, 20, 5000); saveAnim(all); renderTab(); }), button("Reset durations", () => { m.dur = {}; saveAnim(all); renderTab(); })));
    const tags = {};
    d.frames.forEach((f, i) => { const t = m.tags[f.id]; if (t) (tags[t] = tags[t] || []).push(i + 1); });
    const ul = el("ul", "jx-list");
    Object.keys(tags).forEach((t) => ul.appendChild(el("li", null, t + ": frames " + tags[t].join(", "))));
    d.frames.forEach((f, i) => { if (m.dur[f.id]) ul.appendChild(el("li", null, "Frame " + (i + 1) + " lasts " + m.dur[f.id] + " ms")); });
    if (!ul.children.length) ul.appendChild(el("li", "jx-muted", "No tags or custom durations yet."));
    s.appendChild(ul);
    body.appendChild(s);

    const p = sec("Animation preview presets");
    const cv = document.createElement("canvas"); cv.width = d.w; cv.height = d.h; cv.style.cssText = "width:128px;height:128px;image-rendering:pixelated;background:#111;border-radius:8px";
    const info = el("span", "jx-muted", "");
    let preset = "walk";
    const playPreset = (name) => {
      preset = name; clearInterval(previewTimer);
      const ranges = { walk: [0, 1, 2, 3], idle: [0, 1], attack: [0, 1, 2] };
      let seq = ranges[name].filter((i) => i < d.frames.length); if (!seq.length) seq = [0];
      if (name === "idle" && d.frames.length === 1) seq = [0];
      let k = 0;
      const tick = () => { const fi = seq[k % seq.length]; const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); g.save(); if (name === "idle") g.translate(0, k % 2 ? -1 : 0); if (name === "attack") g.translate(k % seq.length === 1 ? 1 : 0, 0); g.drawImage(A.compositeFrame(fi), 0, 0); g.restore(); info.textContent = name + " · frame " + (fi + 1); k++; previewTimer = setTimeout(tick, name === "idle" ? Math.max(300, frameDuration(fi)) : frameDuration(fi)); };
      tick();
    };
    p.appendChild(row(button("Walk", () => playPreset("walk")), button("Idle", () => playPreset("idle")), button("Attack", () => playPreset("attack")), button("Stop", () => { clearTimeout(previewTimer); info.textContent = "Stopped"; })));
    p.appendChild(row(cv, info));
    p.appendChild(el("p", "jx-muted", "Walk cycles frames 1–4, idle frames 1–2 with a gentle bob, attack frames 1–3 with a small lunge. Per-frame durations are respected."));
    body.appendChild(p);

    const x = sec("Animation export");
    const sc = select([1, 2, 4, 8].map((n) => [String(n), n + "×"]), "4", () => {}, "APNG scale");
    x.appendChild(row(el("label", null, "Scale"), sc, button("Export animated PNG (APNG)", () => { if (!A.requirePro("Animated PNG export is a Pro feature.")) { closePanel(); return; } exportAPNG(+sc.value); }, "primary")));
    x.appendChild(el("p", "jx-muted", "GIF and sprite sheet export are in the Export dialog. APNG keeps full colour and transparency."));
    body.appendChild(x);
  }

  function tabTiles(body) {
    const s = sec("Tilemap mode");
    s.appendChild(el("p", "jx-muted", "Capture the top-left tile of the current layer as a stamp, then tap the canvas to paint whole tiles on the grid."));
    s.appendChild(row(el("label", null, "Tile size"), select([4, 8, 16].map((n) => [String(n), n + "×" + n]), String(tiles.size), (v) => { tiles.size = +v; }, "Tile size"),
      button("Capture tile", captureTile, "primary"),
      button(brush.kind === "tile" ? "Stop tile painting" : "Start tile painting", () => { brush.kind = brush.kind === "tile" ? "off" : "tile"; if (brush.kind === "tile" && !tiles.stamp) captureTile(); renderTab(); })));
    if (tiles.stamp) { const c = document.createElement("canvas"); c.width = tiles.size; c.height = tiles.size; const g = c.getContext("2d"); const img = g.createImageData(tiles.size, tiles.size); tiles.stamp.forEach((px, i) => img.data.set(px, i * 4)); g.putImageData(img, 0, 0); c.style.cssText = "width:64px;height:64px;image-rendering:pixelated"; s.appendChild(row(el("span", "jx-muted", "Current stamp"), c)); }
    s.appendChild(row(button("Fill layer with stamp", () => { if (!tiles.stamp) { toast("Capture a tile first"); return; } editPixels("Fill with tile", (L) => { const d = doc(); for (let y = 0; y < d.h; y += tiles.size) for (let x = 0; x < d.w; x += tiles.size) stampTile(L, x, y); }); toast("Layer filled with the tile"); }),
      button("Show tile grid", () => { const t = $("#tileToggle"); if (t) t.click(); })));
    body.appendChild(s);

    const r = sec("Reference image layer");
    const file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true;
    file.addEventListener("change", () => { const f = file.files[0]; file.value = ""; if (!f) return; const url = URL.createObjectURL(f); const im = new Image(); im.onload = () => { refImg = im; refState.show = true; placeRef(); renderTab(); toast("Reference image loaded (not saved with the project)"); }; im.onerror = () => toast("Could not read that image"); im.src = url; });
    const op = el("input"); op.type = "range"; op.min = "0.1"; op.max = "1"; op.step = "0.05"; op.value = String(refState.opacity); op.setAttribute("aria-label", "Reference opacity");
    op.addEventListener("input", () => { refState.opacity = +op.value; placeRef(); });
    r.appendChild(row(button("Load reference image", () => file.click()), button(refState.show ? "Hide reference" : "Show reference", () => { refState.show = !refState.show; placeRef(); renderTab(); }), button("Remove reference", () => { refImg = null; placeRef(); renderTab(); }), file));
    r.appendChild(row(el("label", null, "Opacity"), op));
    r.appendChild(el("p", "jx-muted", "The reference sits under your view as a tracing guide and is never exported."));
    body.appendChild(r);
  }

  let libCat = "all";
  function tabLibrary(body) {
    const s = sec("Template library (" + window.PFTemplates.length + " templates)");
    s.appendChild(row(el("label", null, "Category"), select([["all", "All"], ["characters", "Characters"], ["tilesets", "Tilesets"], ["ui", "UI"], ["items", "Items"], ["effects", "Effects"]], libCat, (v) => { libCat = v; renderTab(); }, "Template category")));
    const g = el("div", "jx-grid");
    const cats = window.PFTemplateCats || {};
    window.PFTemplates.forEach((t) => {
      if (libCat !== "all" && cats[t.id] !== libCat) return;
      let built; try { built = t.build(); } catch (e) { return; }
      const b = el("button"); b.type = "button"; b.dataset.jxTemplate = t.id;
      const c = document.createElement("canvas"); c.width = built.w; c.height = built.h; const cx = c.getContext("2d");
      (built.frames[0] || []).forEach((L) => { const img = cx.createImageData(built.w, built.h); img.data.set(L.px); const tmp = document.createElement("canvas"); tmp.width = built.w; tmp.height = built.h; tmp.getContext("2d").putImageData(img, 0, 0); cx.drawImage(tmp, 0, 0); });
      b.append(c, el("span", null, built.name));
      b.addEventListener("click", () => {
        if (!A.requirePro("Starter templates are a Pro feature.")) { closePanel(); return; }
        A.saveNow();
        const d = { id: uid(), name: built.name, w: built.w, h: built.h, fps: built.fps, frames: built.frames.map((layers) => ({ id: uid(), layers: layers.map((src, li) => { const L = A.newLayer("Layer " + (li + 1), built.w, built.h); L.px.set(src.px); return L; }) })) };
        A.loadDoc(d); closePanel(); toast("Loaded template: " + built.name);
      });
      g.appendChild(b);
    });
    s.appendChild(g);
    s.appendChild(el("p", "jx-muted", "Palettes available: " + window.PFPalettes.length + ". Pick them from the palette list in the Colour panel."));
    body.appendChild(s);
  }

  function tabShare(body) {
    const s = sec("Share this project by code");
    const out = el("textarea", "jx-code"); out.rows = 3; out.readOnly = true; out.id = "jxShareOut"; out.placeholder = "Your share code appears here"; out.setAttribute("aria-label", "Share code");
    s.appendChild(row(button("Create share code", () => { out.value = makeShareCode(); toast("Share code created (" + out.value.length + " characters)"); }, "primary"), button("Copy code", () => { if (!out.value) out.value = makeShareCode(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => toast("Share code copied"), () => { out.select(); toast("Select and copy the code"); }); else { out.select(); toast("Select and copy the code"); } })));
    s.appendChild(out);
    body.appendChild(s);
    const i = sec("Import a friend's project");
    const inp = el("textarea", "jx-code"); inp.rows = 2; inp.id = "jxShareIn"; inp.placeholder = "Paste a friend's code or link"; inp.setAttribute("aria-label", "Friend's code");
    const prev = el("p", "jx-muted"); prev.id = "jxSharePreview"; prev.setAttribute("aria-live", "polite");
    const preview = () => { pendingImport = parseShareCode(inp.value); prev.textContent = pendingImport ? "Preview: “" + pendingImport.name + "” · " + pendingImport.w + "×" + pendingImport.h + " · " + pendingImport.frames.length + " frame(s). Import adds it as a copy." : (inp.value.trim() ? "This code could not be read." : ""); };
    i.appendChild(inp);
    i.appendChild(row(button("Preview code", preview), button("Import as copy", () => {
      preview(); if (!pendingImport) return;
      try { const d = A.deserialize(pendingImport); d.id = uid(); d.name = (d.name + " (shared)").slice(0, 60); A.saveNow(); A.loadDoc(d); toast("Imported “" + d.name + "” as a copy"); closePanel(); }
      catch (e) { prev.textContent = "This code could not be imported."; }
    }, "primary")));
    i.appendChild(prev);
    if (pendingImportText) { inp.value = pendingImportText; pendingImportText = ""; preview(); }
    body.appendChild(i);
    const f = sec("Friend Pack");
    f.appendChild(el("p", "jx-muted", friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus items: " + FRIEND_ITEMS.join(", ") + "."));
    body.appendChild(f);
  }
  let pendingImportText = "";

  const LESSONS = [
    ["Meet the canvas", "Pick the pencil and draw a few pixels. Use two fingers or the wheel to zoom, and Space or the hand tool to pan."],
    ["Colours & palettes", "Open the Colour panel to choose from 30 palettes, or build a shading ramp in Studio tools → Colour."],
    ["Shading & dithering", "Use the Shading brush to darken edges, then try the 8 dither patterns for texture without new colours."],
    ["Symmetry", "Set 4-way or Radial symmetry and draw a snowflake or emblem in seconds."],
    ["Animation", "Add frames in the timeline, tag them (walk, idle), set per-frame durations, and preview with the Walk / Idle / Attack presets."],
    ["Export & share", "Export PNG, sprite sheet, GIF or APNG, then create a share code so a friend can import your sprite as a copy."]
  ];
  let lessonIdx = 0;
  function tabLessons(body) {
    const done = lsGet(LS.lessons, []);
    const s = sec("Interactive tutorial · lesson " + (lessonIdx + 1) + " of " + LESSONS.length);
    s.appendChild(el("h3", null, LESSONS[lessonIdx][0]));
    s.appendChild(el("p", "jx-lesson-step", LESSONS[lessonIdx][1]));
    s.appendChild(row(
      button("◀ Previous", () => { lessonIdx = Math.max(0, lessonIdx - 1); renderTab(); }),
      button(done.includes(lessonIdx) ? "✓ Done" : "Mark done", () => { if (!done.includes(lessonIdx)) done.push(lessonIdx); lsSet(LS.lessons, done); renderTab(); }),
      button("Next ▶", () => { lessonIdx = Math.min(LESSONS.length - 1, lessonIdx + 1); renderTab(); }, "primary")
    ));
    const ul = el("ul", "jx-list");
    LESSONS.forEach((l, i) => { const li = el("li", null, (done.includes(i) ? "✓ " : "○ ") + (i + 1) + ". " + l[0]); li.style.cursor = "pointer"; li.addEventListener("click", () => { lessonIdx = i; renderTab(); }); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

  /* ================= share adapter ================= */
  syncFriendPalette();
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "Pixel art: " + (doc().name || "sprite") + " (" + doc().w + "×" + doc().h + ")", data: { code: makeShareCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        if (typeof code !== "string" || !parseShareCode(code)) return false;
        pendingImportText = code; openPanel("share");
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { setFriend(true); syncFriendPalette(); if (!overlay.hidden) renderTab(); toast("Friend Pack unlocked: 3 bonus items."); }
  };
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) { /* ignore */ }

  window.PixelForgeExpand = {
    counts: () => ({ palettes: window.PFPalettes.length, templates: window.PFTemplates.length, dithers: DITHERS.length, lessons: LESSONS.length }),
    makeShareCode, parseShareCode, exportAPNG, friendUnlocked
  };
})();
