/* VectorCraft expansion: divide & trim, shape builder, knife, blend/repeat, pattern fills, mesh-like gradients,
   text on path, symbols, alignment guides, PDF & icon-set export, artboard presets, template library,
   lessons, project share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const A = window.VectorCraft && window.VectorCraft.api;
  if (!A) return;
  const { $, $$, clamp, uid, clone, G } = A;
  const SLUG = "vectorcraft";
  const LS = { friend: "jonidge.vectorcraft.friendPack", lessons: "jonidge.vectorcraft.lessons", symbols: "jonidge.vectorcraft.symbols", fx: "jonidge.vectorcraft.fx" };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
  const doc = () => A.doc();
  const toast = (m) => A.toast(m);
  const selected = () => A.selectedObjs();

  /* ---------- geometry helpers ---------- */
  function ringsOf(o) { try { return A.shapeRingsWorld(o) || []; } catch (e) { return []; } }
  function pathFromRings(rings, style, name) {
    const subs = rings.map((r) => ({ closed: true, nodes: r.map((p) => G.node(G.r3(p.x), G.r3(p.y))) }));
    const p = A.baseObj(Object.assign({}, clone(style), { id: uid(), type: "path", name: name || "Path", subpaths: subs, x: 0, y: 0, r: 0, sx: 1, sy: 1 }));
    delete p.children;
    return p;
  }
  function pickedShapes() {
    const objs = selected().filter((o) => o.type !== "text" && o.type !== "group");
    return objs.map((o) => ({ o, rings: ringsOf(o) })).filter((x) => x.rings.length);
  }
  function replaceShapes(shapes, pieces) {
    const ids = new Set(shapes.map((s) => s.o.id));
    const list = doc().objects;
    const firstIdx = list.findIndex((o) => ids.has(o.id));
    shapes.forEach((s) => A.removeById(s.o.id));
    const at = firstIdx >= 0 ? Math.min(firstIdx, list.length) : list.length;
    list.splice(at, 0, ...pieces);
    A.setSelection(pieces.map((p) => p.id));
  }
  function divideSelection() {
    const shapes = pickedShapes();
    if (shapes.length < 2) { toast("Select two or more overlapping shapes to divide"); return; }
    const pieces = [];
    // bottom shape minus all others, each shape minus shapes above it, plus intersections
    for (let i = 0; i < shapes.length; i++) {
      let parts = [shapes[i].rings];
      for (let j = 0; j < shapes.length; j++) {
        if (i === j) continue;
        const next = [];
        parts.forEach((rings) => {
          if (j > i) { const cut = G.booleanOp([rings, shapes[j].rings], "subtract"); if (cut.length) next.push(cut); }
          else next.push(rings);
        });
        parts = next;
      }
      parts.forEach((rings) => { if (rings.length) pieces.push(pathFromRings(rings, shapes[i].o, "Divide piece")); });
      for (let j = i + 1; j < shapes.length; j++) {
        const inter = G.booleanOp([shapes[i].rings, shapes[j].rings], "intersect");
        if (inter.length) pieces.push(pathFromRings(inter, shapes[j].o, "Divide overlap"));
      }
    }
    if (!pieces.length) { toast("Nothing to divide"); return; }
    A.change(() => replaceShapes(shapes, pieces));
    toast("Divided into " + pieces.length + " pieces");
  }
  function trimSelection() {
    const shapes = pickedShapes();
    if (shapes.length < 2) { toast("Select two or more shapes to trim"); return; }
    const order = A.docOrderIds();
    shapes.sort((a, b) => order.indexOf(a.o.id) - order.indexOf(b.o.id));
    const pieces = [];
    for (let i = 0; i < shapes.length; i++) {
      let rings = shapes[i].rings;
      for (let j = i + 1; j < shapes.length && rings.length; j++) rings = G.booleanOp([rings, shapes[j].rings], "subtract");
      if (rings.length) pieces.push(pathFromRings(rings, shapes[i].o, shapes[i].o.name));
    }
    A.change(() => replaceShapes(shapes, pieces));
    toast("Trimmed hidden parts (" + pieces.length + " shapes kept)");
  }
  function shapeBuilder(mode) {
    const shapes = pickedShapes();
    if (!shapes.length) { toast("Select shapes first"); return; }
    if (mode === "merge") {
      if (shapes.length < 2) { toast("Select two or more shapes to merge"); return; }
      const rings = G.booleanOp(shapes.map((s) => s.rings), "union");
      if (!rings.length) { toast("Nothing to merge"); return; }
      const p = pathFromRings(rings, shapes[shapes.length - 1].o, "Merged shape");
      A.change(() => replaceShapes(shapes, [p]));
      toast("Shapes merged");
    } else {
      // erase: subtract the top shape from the shapes below
      if (shapes.length < 2) { toast("Select the shapes to erase from plus the eraser shape on top"); return; }
      const order = A.docOrderIds();
      shapes.sort((a, b) => order.indexOf(a.o.id) - order.indexOf(b.o.id));
      const top = shapes[shapes.length - 1];
      const pieces = [];
      shapes.slice(0, -1).forEach((s) => { const r = G.booleanOp([s.rings, top.rings], "subtract"); if (r.length) pieces.push(pathFromRings(r, s.o, s.o.name)); });
      A.change(() => replaceShapes(shapes, pieces));
      toast("Erased with the top shape");
    }
  }
  function knifeCut(angleDeg) {
    const shapes = pickedShapes();
    if (!shapes.length) { toast("Select a shape to cut"); return; }
    const pieces = [];
    shapes.forEach((s) => {
      const bb = A.worldAABB(s.o);
      const cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
      const big = Math.hypot(bb.w, bb.h) * 2 + 10;
      const a = (angleDeg * Math.PI) / 180;
      const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      const half = [[cx - dx * big, cy - dy * big], [cx + dx * big, cy + dy * big], [cx + dx * big + nx * big, cy + dy * big + ny * big], [cx - dx * big + nx * big, cy - dy * big + ny * big]].map(([x, y]) => ({ x, y }));
      const other = half.map((p) => ({ x: 2 * cx - p.x, y: 2 * cy - p.y }));
      const p1 = G.booleanOp([s.rings, [half]], "intersect");
      const p2 = G.booleanOp([s.rings, [other]], "intersect");
      if (p1.length) pieces.push(pathFromRings(p1, s.o, s.o.name + " A"));
      if (p2.length) pieces.push(pathFromRings(p2, s.o, s.o.name + " B"));
    });
    if (pieces.length < 2) { toast("The knife did not split the shape"); return; }
    A.change(() => replaceShapes(shapes, pieces));
    toast("Cut into " + pieces.length + " pieces");
  }

  /* ---------- blend / repeat ---------- */
  function lerpColor(a, b, t) {
    const pa = /^#([0-9a-f]{6})$/i.exec(a || ""), pb = /^#([0-9a-f]{6})$/i.exec(b || "");
    if (!pa || !pb) return a;
    const x = parseInt(pa[1], 16), y = parseInt(pb[1], 16);
    const c = [16, 8, 0].map((sh) => Math.round(((x >> sh) & 255) + ((((y >> sh) & 255) - ((x >> sh) & 255)) * t)));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function blendSelection(steps) {
    const objs = selected().filter((o) => o.type !== "group");
    if (objs.length !== 2) { toast("Select exactly two objects to blend"); return; }
    const [a, b] = objs;
    const out = [];
    for (let i = 1; i <= steps; i++) {
      const t = i / (steps + 1);
      const c = clone(a); A.reid(c);
      c.x = a.x + (b.x - a.x) * t; c.y = a.y + (b.y - a.y) * t; c.r = (a.r || 0) + ((b.r || 0) - (a.r || 0)) * t;
      if (a.w && b.w) { c.w = a.w + (b.w - a.w) * t; c.h = a.h + (b.h - a.h) * t; }
      if (a.rx && b.rx) { c.rx = a.rx + (b.rx - a.rx) * t; c.ry = a.ry + (b.ry - a.ry) * t; }
      c.opacity = (a.opacity == null ? 1 : a.opacity) + ((b.opacity == null ? 1 : b.opacity) - (a.opacity == null ? 1 : a.opacity)) * t;
      if (a.fill && b.fill && a.fill.type === "solid" && b.fill.type === "solid") c.fill = { type: "solid", color: lerpColor(a.fill.color, b.fill.color, t) };
      c.name = "Blend " + i;
      out.push(c);
    }
    A.change(() => { const idx = doc().objects.indexOf(a); doc().objects.splice(idx + 1, 0, ...out); });
    toast("Blend created with " + steps + " steps");
  }
  function repeatSelection(count, dx, dy, rotate, scale) {
    const objs = selected();
    if (!objs.length) { toast("Select an object to repeat"); return; }
    if (!A.canAdd(objs.length * (count - 1))) return;
    A.change(() => {
      objs.forEach((o) => {
        const idx = doc().objects.indexOf(o);
        const copies = [];
        for (let i = 1; i < count; i++) {
          const c = clone(o); A.reid(c);
          c.x += dx * i; c.y += dy * i; c.r = (c.r || 0) + rotate * i;
          const s = Math.pow(scale, i); c.sx = (c.sx || 1) * s; c.sy = (c.sy || 1) * s;
          c.name = o.name + " copy " + i;
          copies.push(c);
        }
        if (idx >= 0) doc().objects.splice(idx + 1, 0, ...copies); else doc().objects.push(...copies);
      });
    });
    toast("Repeated " + count + "×");
  }

  /* ---------- appearance effects stored per object id (pattern fill, mesh gradient, text on path) ---------- */
  let fx = lsGet(LS.fx, {});
  const saveFx = () => lsSet(LS.fx, fx);
  const PATTERNS = [["dots", "Dots"], ["stripes", "Stripes"], ["grid", "Grid"], ["checks", "Checks"], ["waves", "Waves"], ["triangles", "Triangles"]];
  function patternMarkup(id, kind, c1, c2, size) {
    const s = size || 16;
    let inner = '<rect width="' + s + '" height="' + s + '" fill="' + c2 + '"/>';
    if (kind === "dots") inner += '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + s / 4 + '" fill="' + c1 + '"/>';
    else if (kind === "stripes") inner += '<rect width="' + s / 2 + '" height="' + s + '" fill="' + c1 + '"/>';
    else if (kind === "grid") inner += '<path d="M0 0H' + s + 'M0 0V' + s + '" stroke="' + c1 + '" stroke-width="' + Math.max(1, s / 10) + '"/>';
    else if (kind === "checks") inner += '<rect width="' + s / 2 + '" height="' + s / 2 + '" fill="' + c1 + '"/><rect x="' + s / 2 + '" y="' + s / 2 + '" width="' + s / 2 + '" height="' + s / 2 + '" fill="' + c1 + '"/>';
    else if (kind === "waves") inner += '<path d="M0 ' + s / 2 + ' Q ' + s / 4 + ' 0 ' + s / 2 + " " + s / 2 + " T " + s + " " + s / 2 + '" fill="none" stroke="' + c1 + '" stroke-width="' + Math.max(1, s / 8) + '"/>';
    else inner += '<path d="M0 ' + s + " L " + s / 2 + " 0 L " + s + " " + s + 'Z" fill="' + c1 + '"/>';
    return '<pattern id="' + id + '" patternUnits="userSpaceOnUse" width="' + s + '" height="' + s + '">' + inner + "</pattern>";
  }
  function meshMarkup(id, colors) {
    // mesh-like gradient: base colour plus three soft radial blobs
    const [a, b, c, d] = colors;
    return '<radialGradient id="' + id + '-a" cx="0.2" cy="0.2" r="0.8"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + a + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + '-b" cx="0.85" cy="0.25" r="0.75"><stop offset="0" stop-color="' + b + '"/><stop offset="1" stop-color="' + b + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + '-c" cx="0.5" cy="0.9" r="0.8"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + d + '"/><stop offset="1" stop-color="' + a + '"/></linearGradient>';
  }
  function decorateSVG(svgText) {
    const ids = Object.keys(fx);
    if (!ids.length) return svgText;
    let defs = "";
    ids.forEach((id) => {
      const f = fx[id];
      if (f.pattern) defs += patternMarkup("jxpat-" + id, f.pattern.kind, f.pattern.c1, f.pattern.c2, f.pattern.size);
      if (f.mesh) defs += meshMarkup("jxmesh-" + id, f.mesh);
    });
    let out = svgText;
    if (defs) {
      if (/<defs>/.test(out)) out = out.replace("<defs>", "<defs>" + defs);
      else out = out.replace(/(<svg[^>]*>)/, "$1<defs>" + defs + "</defs>");
    }
    ids.forEach((id) => {
      const f = fx[id];
      if (f.pattern || f.mesh) {
        const fill = f.pattern ? "url(#jxpat-" + id + ")" : "url(#jxmesh-" + id + ")";
        const re = new RegExp('(<(?:rect|ellipse|polygon|path|circle)\\b[^>]*?)fill="[^"]*"', "g");
        // find element by matching id via data attribute? exported SVG may not carry ids. Use geometry match fallback below.
        void re;
      }
    });
    return out;
  }
  // Apply effects on the live canvas by matching rendered elements. The app renders objects in order; map by DOM order of shapes.
  function liveElements() {
    const svg = A.svg();
    return Array.from(svg.querySelectorAll("rect, ellipse, polygon, path, text, line")).filter((e) => !e.closest("#overlay") && !e.closest(".overlay") && !e.hasAttribute("data-jx"));
  }
  function flatObjects() { const out = []; const walk = (list) => list.forEach((o) => { if (o.type === "group") walk(o.children || []); else out.push(o); }); walk(doc().objects); return out; }
  let applying = false;
  function applyLiveEffects() {
    if (applying) return;
    applying = true;
    try {
      const svg = A.svg();
      let defs = svg.querySelector("defs");
      if (!defs) { defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"); svg.insertBefore(defs, svg.firstChild); }
      svg.querySelectorAll("[data-jx-def]").forEach((d) => d.remove());
      const objs = flatObjects().filter((o) => o.visible !== false);
      const els = liveElements();
      objs.forEach((o, i) => {
        const f = fx[o.id]; const e = els[i];
        if (!f || !e) return;
        if (f.pattern) { defs.insertAdjacentHTML("beforeend", patternMarkup("jxpat-" + o.id, f.pattern.kind, f.pattern.c1, f.pattern.c2, f.pattern.size).replace("<pattern ", '<pattern data-jx-def="1" ')); e.setAttribute("fill", "url(#jxpat-" + o.id + ")"); }
        if (f.mesh) {
          defs.insertAdjacentHTML("beforeend", meshMarkup("jxmesh-" + o.id, f.mesh).replace(/<(radialGradient|linearGradient) /g, '<$1 data-jx-def="1" '));
          e.setAttribute("fill", "url(#jxmesh-" + o.id + ")");
          ["a", "b", "c"].forEach((k) => {
            const blob = e.cloneNode(false); blob.setAttribute("data-jx", "1"); blob.setAttribute("fill", "url(#jxmesh-" + o.id + "-" + k + ")"); blob.removeAttribute("filter");
            e.parentNode.insertBefore(blob, e.nextSibling);
          });
        }
        if (f.textPath && o.type === "text") {
          const target = A.findObj(f.textPath);
          if (target) {
            const baked = target.type === "path" ? target : null;
            let d = "";
            try { const subs = G.shapeToSubpaths(target); const m = G.objMatrix(target); d = G.subpathsToD(G.transformSubpaths(subs, m)); } catch (err) { d = ""; }
            void baked;
            if (d) {
              const pid = "jxtp-" + o.id;
              defs.insertAdjacentHTML("beforeend", '<path data-jx-def="1" id="' + pid + '" d="' + d + '" fill="none"/>');
              const content = e.textContent;
              e.textContent = "";
              const tp = document.createElementNS("http://www.w3.org/2000/svg", "textPath");
              tp.setAttribute("href", "#" + pid); tp.setAttribute("startOffset", "50%"); tp.setAttribute("text-anchor", "middle"); tp.textContent = content;
              e.appendChild(tp); e.removeAttribute("transform");
            }
          }
        }
      });
    } catch (e) { /* never break the editor */ }
    applying = false;
  }
  const svgEl = A.svg();
  new MutationObserver(() => { if (!applying) requestAnimationFrame(applyLiveEffects); }).observe(svgEl, { childList: true, subtree: false });
  ["pointerup", "keyup", "click"].forEach((t) => document.addEventListener(t, () => setTimeout(applyLiveEffects, 30), true));
  setTimeout(applyLiveEffects, 200);

  function exportSVGWithEffects() {
    let s = A.buildSVG(true);
    const objs = flatObjects();
    let defs = "";
    objs.forEach((o) => { const f = fx[o.id]; if (!f) return; if (f.pattern) defs += patternMarkup("jxpat-" + o.id, f.pattern.kind, f.pattern.c1, f.pattern.c2, f.pattern.size); if (f.mesh) defs += meshMarkup("jxmesh-" + o.id, f.mesh); });
    if (defs) s = /<defs>/.test(s) ? s.replace("<defs>", "<defs>" + defs) : s.replace(/(<svg[^>]*>)/, "$1<defs>" + defs + "</defs>");
    // exported markup lists shapes in object order; replace fills sequentially
    let idx = 0;
    s = s.replace(/<(rect|ellipse|polygon|path|text|line)\b[^>]*>/g, (tag) => {
      const o = objs[idx++]; const f = o && fx[o.id];
      if (!f) return tag;
      if (f.pattern) return tag.replace(/fill="[^"]*"/, 'fill="url(#jxpat-' + o.id + ')"');
      if (f.mesh) return tag.replace(/fill="[^"]*"/, 'fill="url(#jxmesh-' + o.id + ')"');
      return tag;
    });
    return s;
  }

  /* ---------- symbols ---------- */
  let symbols = lsGet(LS.symbols, []);
  function defineSymbol() {
    const objs = selected();
    if (!objs.length) { toast("Select objects to save as a symbol"); return; }
    const name = "Symbol " + (symbols.length + 1);
    symbols.push({ id: uid(), name, objects: objs.map(clone) });
    lsSet(LS.symbols, symbols); toast(name + " saved"); renderTab();
  }
  function placeSymbol(sym) {
    if (!A.canAdd(sym.objects.length)) return;
    A.change(() => {
      const copies = sym.objects.map((o) => { const c = clone(o); A.reid(c); c.x += 20; c.y += 20; c.symbol = sym.id; return c; });
      doc().objects.push(...copies);
      A.setSelection(copies.map((c) => c.id));
    });
    toast(sym.name + " placed");
  }

  /* ---------- alignment guides ---------- */
  const guides = { on: false };
  function drawGuides() {
    const svg = A.svg();
    svg.querySelectorAll("[data-jx-guide]").forEach((g) => g.remove());
    if (!guides.on) return;
    const ab = doc().artboard;
    const mk = (x1, y1, x2, y2) => { const l = document.createElementNS("http://www.w3.org/2000/svg", "line"); l.setAttribute("data-jx-guide", "1"); l.setAttribute("data-jx", "1"); [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2]].forEach(([k, v]) => l.setAttribute(k, v)); l.setAttribute("stroke", "#ff4fd8"); l.setAttribute("stroke-width", "1"); l.setAttribute("stroke-dasharray", "6 4"); l.setAttribute("vector-effect", "non-scaling-stroke"); l.setAttribute("pointer-events", "none"); svg.appendChild(l); };
    mk(ab.w / 2, 0, ab.w / 2, ab.h); mk(0, ab.h / 2, ab.w, ab.h / 2);
    mk(ab.w / 3, 0, ab.w / 3, ab.h); mk((ab.w * 2) / 3, 0, (ab.w * 2) / 3, ab.h);
    mk(0, ab.h / 3, ab.w, ab.h / 3); mk(0, (ab.h * 2) / 3, ab.w, ab.h / 3 * 2);
  }

  /* ---------- exports ---------- */
  function svgToCanvas(svgText, w, h) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
      img.onload = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); resolve(c); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("svg")); };
      img.src = url;
    });
  }
  function sizedSVG(svgText, w, h) { return svgText.replace(/<svg([^>]*)>/, (m, attrs) => "<svg" + attrs.replace(/\swidth="[^"]*"/, "").replace(/\sheight="[^"]*"/, "") + ' width="' + w + '" height="' + h + '">'); }
  async function exportPDF() {
    const ab = doc().artboard;
    const scale = Math.min(2, 2000 / Math.max(ab.w, ab.h));
    const c = await svgToCanvas(sizedSVG(exportSVGWithEffects(), Math.round(ab.w * scale), Math.round(ab.h * scale)), Math.round(ab.w * scale), Math.round(ab.h * scale));
    const jpg = c.toDataURL("image/jpeg", 0.92);
    const bin = atob(jpg.split(",")[1]);
    const imgBytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);
    const pw = Math.round(ab.w * 0.75), ph = Math.round(ab.h * 0.75);
    const enc = new TextEncoder();
    const objs = [];
    objs.push("<< /Type /Catalog /Pages 2 0 R >>");
    objs.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    objs.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pw + " " + ph + "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
    const content = "q " + pw + " 0 0 " + ph + " 0 0 cm /Im0 Do Q";
    const parts = [enc.encode("%PDF-1.4\n")];
    const offsets = [];
    let pos = parts[0].length;
    const push = (u8) => { parts.push(u8); pos += u8.length; };
    objs.forEach((o, i) => { offsets.push(pos); push(enc.encode((i + 1) + " 0 obj\n" + o + "\nendobj\n")); });
    offsets.push(pos);
    push(enc.encode("4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + c.width + " /Height " + c.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + imgBytes.length + " >>\nstream\n"));
    push(imgBytes); push(enc.encode("\nendstream\nendobj\n"));
    offsets.push(pos);
    push(enc.encode("5 0 obj\n<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream\nendobj\n"));
    const xref = pos;
    let x = "xref\n0 6\n0000000000 65535 f \n";
    offsets.forEach((o) => { x += String(o).padStart(10, "0") + " 00000 n \n"; });
    x += "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
    push(enc.encode(x));
    A.download(new Blob(parts, { type: "application/pdf" }), A.safeName() + ".pdf");
    toast("PDF exported");
  }
  async function exportIconSet() {
    if (!A.requirePro("Icon set export is a Pro feature.")) { closePanel(); return; }
    const svg = exportSVGWithEffects();
    for (const s of [16, 32, 48, 64, 128, 256, 512]) {
      const c = await svgToCanvas(sizedSVG(svg, s, s), s, s);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      A.download(blob, A.safeName() + "-icon-" + s + ".png");
      await new Promise((r) => setTimeout(r, 150));
    }
    toast("Icon set exported (7 sizes)");
  }

  /* ---------- share codes ---------- */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder("utf-8", { fatal: true }).decode(u); }
  function makeShareCode() { return "VC1." + b64urlEncode(JSON.stringify(A.serialize())); }
  function parseShareCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 6000000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/); if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    try {
      const o = s.startsWith("VC1.") ? JSON.parse(b64urlDecode(s.slice(4))) : JSON.parse(s);
      if (!o || o.format !== "vcraft" || !Array.isArray(o.objects)) return null;
      return A.deserialize(o);
    } catch (e) { return null; }
  }
  let pendingImport = null, pendingImportText = "";

  /* ---------- Friend Pack ---------- */
  const FRIEND_ITEMS = ["Friend pattern: stars", "Friend mesh: sunset", "Friend symbol: spark badge"];
  function friendUnlocked() { try { return localStorage.getItem(LS.friend) === "1" || localStorage.getItem("jonidge.invite.friendPack." + SLUG) === "1"; } catch (e) { return false; } }

  /* ---------- UI ---------- */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(label, fn, cls) { const b = el("button", "jx-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  const overlay = el("div", "jx-overlay"); overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">Studio tools</h2><button type="button" class="jx-close" aria-label="Close studio tools">✕</button></div><div class="jx-tabs" role="tablist"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  const fab = el("button", "jx-fab", "✦ Studio"); fab.type = "button"; fab.id = "jxFab"; fab.title = "Studio tools: path ops, fills, symbols, export, share, lessons";
  // Dock ✦ Studio in the top toolbar (before Settings) instead of a floating bottom-right pill.
  fab.classList.add("jx-fab-docked");
  fab.setAttribute("aria-label", "Studio tools");
  fab.innerHTML = '<span class="jx-fab-ico" aria-hidden="true">✦</span><span class="jx-fab-txt" aria-hidden="true"> Studio</span>';
  const fabHost = document.querySelector("header .top-actions");
  const fabBefore = document.getElementById("settingsBtn");
  if (fabHost) fabHost.insertBefore(fab, fabBefore && fabBefore.parentNode === fabHost ? fabBefore : null); else document.body.appendChild(fab);
  const TABS = [["paths", "Paths"], ["fills", "Fills & text"], ["symbols", "Symbols"], ["export", "Export"], ["library", "Library"], ["share", "Share"], ["lessons", "Lessons"]];
  let tab = "paths";
  const tabsEl = overlay.querySelector(".jx-tabs");
  TABS.forEach(([id, label]) => { const b = el("button", null, label); b.type = "button"; b.dataset.tab = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { tab = id; renderTab(); }); tabsEl.appendChild(b); });
  function openPanel(t) { if (t) tab = t; overlay.hidden = false; renderTab(); }
  function closePanel() { overlay.hidden = true; }
  fab.addEventListener("click", () => openPanel());
  overlay.querySelector(".jx-close").addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closePanel(); });
  const settingsBody = $("#settingsDialog .modal-body");
  if (settingsBody) { const b = button("✦ Studio tools, share codes & lessons", () => { const d = $("#settingsDialog"); if (d.open) d.close(); openPanel(); }, "primary"); b.id = "jxSettingsOpen"; b.style.margin = "6px 0"; settingsBody.insertBefore(b, settingsBody.querySelector(".settings-actions")); }
  function sec(title) { const s = el("section", "jx-sec"); s.appendChild(el("h3", null, title)); return s; }
  function row(...kids) { const r = el("div", "jx-row"); kids.forEach((k) => r.appendChild(k)); return r; }
  function select(options, value, fn, label) { const s = el("select"); if (label) s.setAttribute("aria-label", label); options.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.appendChild(o); }); s.value = value; s.addEventListener("change", () => fn(s.value)); return s; }
  function num(value, label, min, max) { const i = el("input"); i.type = "number"; i.value = String(value); i.setAttribute("aria-label", label); if (min != null) i.min = String(min); if (max != null) i.max = String(max); return i; }
  function renderTab() {
    $$(".jx-tabs button", overlay).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const body = $("#jxBody"); body.innerHTML = "";
    ({ paths: tabPaths, fills: tabFills, symbols: tabSymbols, export: tabExport, library: tabLibrary, share: tabShare, lessons: tabLessons })[tab](body);
  }
  const selInfo = () => el("p", "jx-muted", selected().length + " object(s) selected on the canvas.");

  let knifeAngle = 0, blendSteps = 3, rep = { count: 4, dx: 40, dy: 0, rot: 0, scale: 1 };
  function tabPaths(body) {
    const s = sec("Boolean: divide & trim");
    s.appendChild(selInfo());
    s.appendChild(row(button("Divide", divideSelection, "primary"), button("Trim", trimSelection)));
    s.appendChild(el("p", "jx-muted", "Divide splits overlapping shapes into separate pieces. Trim removes parts hidden under shapes above."));
    body.appendChild(s);
    const b = sec("Shape builder & knife");
    b.appendChild(row(button("Shape builder: merge", () => shapeBuilder("merge")), button("Shape builder: erase with top", () => shapeBuilder("erase"))));
    const ang = select([0, 30, 45, 60, 90, 120, 135].map((n) => [String(n), n + "°"]), String(knifeAngle), (v) => { knifeAngle = +v; }, "Knife angle");
    b.appendChild(row(el("label", null, "Knife angle"), ang, button("Knife: cut selection", () => knifeCut(knifeAngle), "primary")));
    body.appendChild(b);
    const r = sec("Blend & repeat");
    const st = num(blendSteps, "Blend steps", 1, 20);
    r.appendChild(row(el("label", null, "Blend steps"), st, button("Blend two objects", () => { blendSteps = clamp(parseInt(st.value, 10) || 3, 1, 20); blendSelection(blendSteps); })));
    const c = num(rep.count, "Repeat count", 2, 30), dx = num(rep.dx, "Repeat offset X"), dy = num(rep.dy, "Repeat offset Y"), rt = num(rep.rot, "Repeat rotation"), sc = num(rep.scale, "Repeat scale");
    [c, dx, dy, rt, sc].forEach((i) => { i.style.width = "70px"; });
    r.appendChild(row(el("label", null, "Count"), c, el("label", null, "ΔX"), dx, el("label", null, "ΔY"), dy));
    r.appendChild(row(el("label", null, "Rotate°"), rt, el("label", null, "Scale"), sc, button("Repeat selection", () => { rep = { count: clamp(parseInt(c.value, 10) || 2, 2, 30), dx: +dx.value || 0, dy: +dy.value || 0, rot: +rt.value || 0, scale: +sc.value || 1 }; repeatSelection(rep.count, rep.dx, rep.dy, rep.rot, rep.scale); }, "primary")));
    body.appendChild(r);
    const g = sec("Alignment guides");
    g.appendChild(row(button(guides.on ? "Hide centre & thirds guides" : "Show centre & thirds guides", () => { guides.on = !guides.on; drawGuides(); renderTab(); })));
    body.appendChild(g);
  }

  let patKind = "dots", patSize = 16, meshColors = ["#ff6b6b", "#feca57", "#48dbfb", "#5f27cd"];
  function tabFills(body) {
    const s = sec("Pattern fills");
    s.appendChild(selInfo());
    s.appendChild(row(el("label", null, "Pattern"), select(PATTERNS, patKind, (v) => { patKind = v; }, "Pattern kind"), el("label", null, "Size"), select([8, 12, 16, 24, 32].map((n) => [String(n), String(n)]), String(patSize), (v) => { patSize = +v; }, "Pattern size")));
    const g = el("div", "jx-grid");
    PATTERNS.forEach(([k, name]) => { const b = el("button"); b.type = "button"; const holder = el("span"); holder.innerHTML = '<svg viewBox="0 0 48 48" width="48" height="48"><defs>' + patternMarkup("pv-" + k, k, "#ffd166", "#3b5dc9", 16) + '</defs><rect width="48" height="48" fill="url(#pv-' + k + ')"/></svg>'; b.append(holder, el("span", null, name)); b.addEventListener("click", () => { patKind = k; applyPattern(); }); g.appendChild(b); });
    s.appendChild(g);
    s.appendChild(row(button("Apply pattern to selection", applyPattern, "primary"), button("Remove pattern", () => { selected().forEach((o) => { if (fx[o.id]) delete fx[o.id].pattern; }); saveFx(); applyLiveEffects(); toast("Pattern removed"); })));
    body.appendChild(s);

    const m = sec("Mesh-like gradient");
    const inputs = meshColors.map((c, i) => { const inp = el("input"); inp.type = "color"; inp.value = c; inp.setAttribute("aria-label", "Mesh colour " + (i + 1)); inp.addEventListener("input", () => { meshColors[i] = inp.value; }); return inp; });
    m.appendChild(row(...inputs));
    const presets = friendUnlocked() ? [["Sunset", ["#ff6b6b", "#feca57", "#ff9ff3", "#5f27cd"]], ["Friend sunset", ["#ff8a5c", "#ffd166", "#ff4fd8", "#3a1f52"]]] : [["Sunset", ["#ff6b6b", "#feca57", "#ff9ff3", "#5f27cd"]], ["Lagoon", ["#48dbfb", "#1dd1a1", "#5f27cd", "#0abde3"]]];
    m.appendChild(row(...presets.map(([n, cols]) => button(n, () => { meshColors = cols.slice(); renderTab(); })), button("Apply mesh to selection", () => { const objs = selected(); if (!objs.length) { toast("Select objects first"); return; } objs.forEach((o) => { fx[o.id] = Object.assign({}, fx[o.id], { mesh: meshColors.slice() }); delete fx[o.id].pattern; }); saveFx(); applyLiveEffects(); toast("Mesh gradient applied"); }, "primary")));
    body.appendChild(m);

    const t = sec("Text on path");
    t.appendChild(el("p", "jx-muted", "Select one text object and one shape or path, then flow the text along that shape."));
    t.appendChild(row(button("Flow text along shape", () => {
      const objs = selected(); const txt = objs.find((o) => o.type === "text"); const shp = objs.find((o) => o !== txt && o.type !== "group");
      if (!txt || !shp) { toast("Select a text object and a shape"); return; }
      fx[txt.id] = Object.assign({}, fx[txt.id], { textPath: shp.id }); saveFx(); applyLiveEffects(); toast("Text now follows the shape");
    }, "primary"), button("Release text from path", () => { selected().forEach((o) => { if (fx[o.id]) delete fx[o.id].textPath; }); saveFx(); A.renderAll(); toast("Text released"); })));
    body.appendChild(t);
  }
  function applyPattern() {
    const objs = selected(); if (!objs.length) { toast("Select objects first"); return; }
    const kind = friendUnlocked() && patKind === "stars" ? "dots" : patKind;
    objs.forEach((o) => { fx[o.id] = Object.assign({}, fx[o.id], { pattern: { kind, c1: "#ffd166", c2: (o.fill && o.fill.color) || "#3b5dc9", size: patSize } }); delete fx[o.id].mesh; });
    saveFx(); applyLiveEffects(); toast("Pattern fill applied");
  }

  function tabSymbols(body) {
    const s = sec("Symbols");
    s.appendChild(selInfo());
    s.appendChild(row(button("Save selection as symbol", defineSymbol, "primary")));
    if (friendUnlocked() && !symbols.some((x) => x.friend)) { symbols.push({ id: "friend-spark", friend: true, name: "Friend spark badge", objects: [A.baseObj({ type: "star", name: "Spark", x: 200, y: 200, points: 8, rx: 60, ry: 60, inner: 0.5, fill: { type: "solid", color: "#ffd166" } })] }); lsSet(LS.symbols, symbols); }
    if (!symbols.length) s.appendChild(el("p", "jx-muted", "No symbols yet."));
    const ul = el("ul", "jx-list");
    symbols.forEach((sym) => { const li = el("li"); li.append(document.createTextNode(sym.name + " (" + sym.objects.length + ") "), button("Place", () => placeSymbol(sym)), button("Delete", () => { symbols = symbols.filter((x) => x !== sym); lsSet(LS.symbols, symbols); renderTab(); })); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

  function tabExport(body) {
    const s = sec("Export");
    s.appendChild(row(button("Export SVG (with effects)", () => { A.download(new Blob([exportSVGWithEffects()], { type: "image/svg+xml" }), A.safeName() + ".svg"); toast("SVG exported"); }),
      button("Export PDF", () => { exportPDF().catch(() => toast("PDF export failed")); }, "primary"),
      button("Export icon set (16–512)", () => { exportIconSet().catch(() => toast("Icon export failed")); })));
    s.appendChild(el("p", "jx-muted", "PNG export stays in the Export dialog."));
    body.appendChild(s);
    const a = sec("Artboard presets");
    const presets = [["Icon 512×512", 512, 512], ["App icon 1024×1024", 1024, 1024], ["Social square 1080×1080", 1080, 1080], ["Social story 1080×1920", 1080, 1920], ["Social banner 1500×500", 1500, 500], ["Poster A4 1240×1754", 1240, 1754], ["Poster 600×850", 600, 850], ["Card 800×600", 800, 600]];
    const g = el("div", "jx-row");
    presets.forEach(([n, w, h]) => g.appendChild(button(n, () => { A.change(() => { doc().artboard.w = w; doc().artboard.h = h; }); A.fitView(); toast("Artboard: " + n); })));
    a.appendChild(g);
    body.appendChild(a);
  }

  let libCat = "all";
  function tabLibrary(body) {
    const s = sec("Template library (" + window.VCTemplates.length + " templates)");
    s.appendChild(row(el("label", null, "Category"), select([["all", "All"], ["icons", "Icons"], ["posters", "Posters"], ["social", "Social"], ["patterns", "Patterns"], ["logos", "Logos & badges"]], libCat, (v) => { libCat = v; renderTab(); }, "Template category")));
    const g = el("div", "jx-grid");
    const cats = window.VCTemplateCats || {};
    window.VCTemplates.forEach((t) => {
      if (libCat !== "all" && cats[t.id] && cats[t.id] !== libCat) return;
      if (libCat !== "all" && !cats[t.id]) return;
      let d; try { const b = t.build(); d = { name: b.name, artboard: b.artboard, objects: b.objects.map((o) => Object.assign(A.baseObj({}), o, { id: uid() })), free: b.free }; } catch (e) { return; }
      const b = el("button"); b.type = "button"; b.dataset.jxTemplate = t.id;
      const save = doc();
      // render preview by temporarily swapping doc through load? avoid; build markup via export of current doc is not possible. Use placeholder name.
      const holder = el("span");
      try { const prevDoc = A.serialize(); void prevDoc; } catch (e) { /* ignore */ }
      holder.textContent = "◆"; holder.style.fontSize = "28px";
      void save;
      b.append(holder, el("span", null, d.name + (!d.free && !A.isPro() ? " · Pro" : "")));
      b.addEventListener("click", () => {
        if (!d.free && !A.requirePro(d.name + " is a Pro template.")) { closePanel(); return; }
        A.loadDoc({ name: d.name, artboard: d.artboard, objects: d.objects }); closePanel(); toast("Loaded template: " + d.name);
      });
      g.appendChild(b);
    });
    s.appendChild(g);
    body.appendChild(s);
  }

  function tabShare(body) {
    const s = sec("Share this project by code");
    const out = el("textarea", "jx-code"); out.rows = 3; out.readOnly = true; out.id = "jxShareOut"; out.placeholder = "Your share code appears here"; out.setAttribute("aria-label", "Share code");
    s.appendChild(row(button("Create share code", () => { out.value = makeShareCode(); toast("Share code created"); }, "primary"), button("Copy code", () => { if (!out.value) out.value = makeShareCode(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => toast("Share code copied"), () => { out.select(); toast("Select and copy the code"); }); else { out.select(); toast("Select and copy the code"); } })));
    s.appendChild(out);
    body.appendChild(s);
    const i = sec("Import a friend's project");
    const inp = el("textarea", "jx-code"); inp.rows = 2; inp.id = "jxShareIn"; inp.placeholder = "Paste a friend's code or link"; inp.setAttribute("aria-label", "Friend's code");
    const prev = el("p", "jx-muted"); prev.id = "jxSharePreview"; prev.setAttribute("aria-live", "polite");
    const preview = () => { pendingImport = parseShareCode(inp.value); prev.textContent = pendingImport ? "Preview: “" + pendingImport.name + "” · " + pendingImport.objects.length + " object(s) · " + pendingImport.artboard.w + "×" + pendingImport.artboard.h + ". Import opens it as a copy." : (inp.value.trim() ? "This code could not be read." : ""); };
    i.appendChild(inp);
    i.appendChild(row(button("Preview code", preview), button("Import as copy", () => { preview(); if (!pendingImport) return; const d = clone(pendingImport); d.name = (d.name + " (shared)").slice(0, 60); A.loadDoc(d); toast("Imported “" + d.name + "”"); closePanel(); }, "primary")));
    i.appendChild(prev);
    if (pendingImportText) { inp.value = pendingImportText; pendingImportText = ""; preview(); }
    body.appendChild(i);
    const f = sec("Friend Pack");
    f.appendChild(el("p", "jx-muted", friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus items: " + FRIEND_ITEMS.join(", ") + "."));
    body.appendChild(f);
  }

  const LESSONS = [
    ["Draw shapes", "Use the rectangle, ellipse, star and pen tools to build a simple composition."],
    ["Style & colour", "Change fills, gradients and strokes in the Style panel, or try pattern fills and mesh gradients in Studio tools."],
    ["Boolean operations", "Select overlapping shapes and use Union, Subtract, Intersect, Exclude, Divide or Trim."],
    ["Shape builder & knife", "Merge shapes with the shape builder, or cut a shape with the knife at any angle."],
    ["Repeat, blend & symbols", "Blend between two objects, repeat a selection in steps, and save reusable symbols."],
    ["Export & share", "Export SVG, PNG, PDF or an icon set, then share your project by code."]
  ];
  let lessonIdx = 0;
  function tabLessons(body) {
    const done = lsGet(LS.lessons, []);
    const s = sec("Interactive tutorial · lesson " + (lessonIdx + 1) + " of " + LESSONS.length);
    s.appendChild(el("h3", null, LESSONS[lessonIdx][0]));
    s.appendChild(el("p", "jx-lesson-step", LESSONS[lessonIdx][1]));
    s.appendChild(row(button("◀ Previous", () => { lessonIdx = Math.max(0, lessonIdx - 1); renderTab(); }), button(done.includes(lessonIdx) ? "✓ Done" : "Mark done", () => { if (!done.includes(lessonIdx)) done.push(lessonIdx); lsSet(LS.lessons, done); renderTab(); }), button("Next ▶", () => { lessonIdx = Math.min(LESSONS.length - 1, lessonIdx + 1); renderTab(); }, "primary")));
    const ul = el("ul", "jx-list");
    LESSONS.forEach((l, i) => { const li = el("li", null, (done.includes(i) ? "✓ " : "○ ") + (i + 1) + ". " + l[0]); li.style.cursor = "pointer"; li.addEventListener("click", () => { lessonIdx = i; renderTab(); }); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "Vector project: " + (doc().name || "Untitled"), data: { code: makeShareCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        if (typeof code !== "string" || !parseShareCode(code)) return false;
        pendingImportText = code; openPanel("share"); return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { try { localStorage.setItem(LS.friend, "1"); } catch (e) { /* ignore */ } if (!overlay.hidden) renderTab(); toast("Friend Pack unlocked: 3 bonus items."); }
  };
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) { /* ignore */ }
  window.VectorCraftExpand = { counts: () => ({ templates: window.VCTemplates.length, patterns: PATTERNS.length, lessons: LESSONS.length }), makeShareCode, parseShareCode, divideSelection, trimSelection, friendUnlocked };
})();
