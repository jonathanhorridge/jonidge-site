/* VectorCraft — original starter templates */
(function (root) {
  "use strict";
  const solid = (c) => ({ type: "solid", color: c });
  const lin = (a, b, angle) => ({ type: "linear", angle: angle === undefined ? 90 : angle, stops: [{ o: 0, c: a }, { o: 1, c: b }] });
  const base = (o) => Object.assign({ x: 0, y: 0, r: 0, sx: 1, sy: 1, opacity: 1, blend: "normal", visible: true, locked: false, fill: solid("#6c8cff"), stroke: { type: "none", color: "#1b1d2a" }, sw: 0, dash: "", cap: "butt", join: "miter", shadow: null }, o);
  let n = 0;
  const id = () => "tpl" + (++n);

  function badge() {
    n = 0;
    const objs = [];
    objs.push(base({ id: id(), type: "star", name: "Badge star", x: 256 - 220, y: 256 - 220, points: 12, rx: 220, ry: 220, inner: 0.86, fill: lin("#ffb347", "#ff5e62", 120) }));
    objs.push(base({ id: id(), type: "ellipse", name: "Outer ring", x: 256 - 170, y: 256 - 170, rx: 170, ry: 170, fill: solid("#ffffff") }));
    objs.push(base({ id: id(), type: "ellipse", name: "Inner disc", x: 256 - 150, y: 256 - 150, rx: 150, ry: 150, fill: lin("#3a2f8f", "#6c4bd8", 90) }));
    objs.push(base({ id: id(), type: "star", name: "Centre star", x: 256 - 80, y: 236 - 80, points: 5, rx: 80, ry: 80, inner: 0.45, fill: solid("#ffd166") }));
    objs.push(base({ id: id(), type: "rect", name: "Ribbon left", x: 120, y: 380, w: 110, h: 70, r: -12, fill: solid("#ef476f") }));
    objs.push(base({ id: id(), type: "rect", name: "Ribbon right", x: 282, y: 380, w: 110, h: 70, r: 12, fill: solid("#ef476f") }));
    objs.push(base({ id: id(), type: "text", name: "Label", x: 256, y: 372, text: "STUDIO", font: "system-ui, sans-serif", weight: "900", size: 44, spacing: 6, align: "middle", fill: solid("#ffffff") }));
    return { name: "Geometric badge", artboard: { w: 512, h: 512, bg: "#ffffff", transparent: true }, objects: objs, free: true };
  }

  function appIcon() {
    n = 0;
    const objs = [];
    objs.push(base({ id: id(), type: "rect", name: "Icon background", x: 32, y: 32, w: 448, h: 448, rx: 100, fill: lin("#22c1c3", "#5b4bff", 135) }));
    objs.push(base({ id: id(), type: "path", name: "Mountain", x: 0, y: 0, fill: solid("#ffffff"), subpaths: [{ closed: true, nodes: [
      { x: 110, y: 360, ix: 110, iy: 360, ox: 110, oy: 360 }, { x: 220, y: 200, ix: 220, iy: 200, ox: 220, oy: 200 }, { x: 290, y: 290, ix: 290, iy: 290, ox: 290, oy: 290 },
      { x: 340, y: 230, ix: 340, iy: 230, ox: 340, oy: 230 }, { x: 410, y: 360, ix: 410, iy: 360, ox: 410, oy: 360 }] }] }));
    objs.push(base({ id: id(), type: "ellipse", name: "Sun", x: 320, y: 110, rx: 40, ry: 40, fill: solid("#ffd166") }));
    objs.push(base({ id: id(), type: "path", name: "Wave", x: 0, y: 0, fill: solid("#b8f2ff"), opacity: 0.9, subpaths: [{ closed: false, nodes: [
      { x: 110, y: 392, ix: 110, iy: 392, ox: 160, oy: 372, s: true }, { x: 256, y: 392, ix: 206, iy: 412, ox: 306, oy: 372, s: true }, { x: 402, y: 392, ix: 352, iy: 412, ox: 402, oy: 392, s: true }] }] , stroke: solid("#b8f2ff"), sw: 14, cap: "round" }));
    return { name: "App icon", artboard: { w: 512, h: 512, bg: "#ffffff", transparent: true }, objects: objs, free: true };
  }

  function landscape() {
    n = 0;
    const objs = [];
    objs.push(base({ id: id(), type: "rect", name: "Sky", x: 0, y: 0, w: 800, h: 600, fill: lin("#ffd6a5", "#fdffb6", 90) }));
    objs.push(base({ id: id(), type: "ellipse", name: "Sun", x: 540, y: 90, rx: 70, ry: 70, fill: solid("#ff9f1c") }));
    objs.push(base({ id: id(), type: "path", name: "Far hills", x: 0, y: 0, fill: solid("#9d8df1"), subpaths: [{ closed: true, nodes: [
      { x: 0, y: 420, ix: 0, iy: 420, ox: 0, oy: 420 }, { x: 180, y: 250, ix: 90, iy: 330, ox: 250, oy: 200, s: true }, { x: 420, y: 330, ix: 330, iy: 300, ox: 500, oy: 360, s: true },
      { x: 640, y: 240, ix: 560, iy: 280, ox: 720, oy: 210, s: true }, { x: 800, y: 330, ix: 800, iy: 330, ox: 800, oy: 330 }, { x: 800, y: 600, ix: 800, iy: 600, ox: 800, oy: 600 }, { x: 0, y: 600, ix: 0, iy: 600, ox: 0, oy: 600 }] }] }));
    objs.push(base({ id: id(), type: "path", name: "Near hills", x: 0, y: 0, fill: lin("#3a7d44", "#2b9348", 90), subpaths: [{ closed: true, nodes: [
      { x: 0, y: 470, ix: 0, iy: 470, ox: 120, oy: 420, s: true }, { x: 300, y: 440, ix: 200, iy: 470, ox: 420, oy: 400, s: true }, { x: 600, y: 470, ix: 520, iy: 440, ox: 700, oy: 500, s: true },
      { x: 800, y: 430, ix: 800, iy: 430, ox: 800, oy: 430 }, { x: 800, y: 600, ix: 800, iy: 600, ox: 800, oy: 600 }, { x: 0, y: 600, ix: 0, iy: 600, ox: 0, oy: 600 }] }] }));
    objs.push(base({ id: id(), type: "rect", name: "Tree trunk", x: 150, y: 400, w: 18, h: 90, fill: solid("#6f4e37") }));
    objs.push(base({ id: id(), type: "ellipse", name: "Tree crown", x: 110, y: 320, rx: 50, ry: 60, fill: solid("#52b788") }));
    objs.push(base({ id: id(), type: "ellipse", name: "Cloud", x: 120, y: 90, rx: 70, ry: 28, fill: solid("#ffffff"), opacity: 0.85 }));
    objs.push(base({ id: id(), type: "ellipse", name: "Cloud puff", x: 160, y: 70, rx: 45, ry: 32, fill: solid("#ffffff"), opacity: 0.85 }));
    return { name: "Landscape illustration", artboard: { w: 800, h: 600, bg: "#ffffff", transparent: false }, objects: objs, free: false };
  }

  function uiKit() {
    n = 0;
    const objs = [];
    const tile = (x, y, c1, c2) => base({ id: id(), type: "rect", name: "Tile", x, y, w: 120, h: 120, rx: 28, fill: lin(c1, c2, 135) });
    const glyph = (name, d, x, y, stroke) => base({ id: id(), type: "path", name, x, y, subpaths: d, fill: stroke ? { type: "none" } : solid("#ffffff"), stroke: stroke ? solid("#ffffff") : { type: "none", color: "#fff" }, sw: stroke ? 10 : 0, cap: "round", join: "round" });
    const P = (pts, closed) => [{ closed: closed !== false, nodes: pts.map((p) => ({ x: p[0], y: p[1], ix: p[0], iy: p[1], ox: p[0], oy: p[1] })) }];
    // row 1
    objs.push(tile(40, 40, "#ff7a59", "#ff3f81"));
    objs.push(glyph("Home", P([[60, 100], [100, 64], [140, 100], [140, 140], [112, 140], [112, 116], [88, 116], [88, 140], [60, 140]]), 0, 0));
    objs.push(tile(196, 40, "#4cc9f0", "#4361ee"));
    objs.push(glyph("Search ring", P([[0, 0]]), 0, 0));
    objs[objs.length - 1] = base({ id: id(), type: "ellipse", name: "Search ring", x: 222, y: 66, rx: 28, ry: 28, fill: { type: "none" }, stroke: solid("#ffffff"), sw: 10 });
    objs.push(glyph("Search handle", P([[276, 120], [300, 144]], false), 0, 0, true));
    objs.push(tile(352, 40, "#80ed99", "#38b000"));
    objs.push(glyph("Check", P([[376, 102], [398, 124], [446, 74]], false), 0, 0, true));
    // row 2
    objs.push(tile(40, 196, "#ffd166", "#f4a261"));
    objs.push(base({ id: id(), type: "star", name: "Star", x: 64, y: 220, points: 5, rx: 36, ry: 36, fill: solid("#ffffff") }));
    objs.push(tile(196, 196, "#b388ff", "#7b2cbf"));
    objs.push(glyph("Heart", [{ closed: true, nodes: [
      { x: 256, y: 290, ix: 256, iy: 290, ox: 236, oy: 270, s: true }, { x: 216, y: 236, ix: 216, iy: 256, ox: 216, oy: 216, s: true }, { x: 256, y: 226, ix: 236, iy: 206, ox: 256, oy: 236, s: true },
      { x: 296, y: 236, ix: 296, iy: 236, ox: 296, oy: 216, s: true }, { x: 256, y: 290, ix: 276, oy: 270, iy: 256, ox: 256, oy: 290, s: true }] }], 0, 0));
    objs.push(tile(352, 196, "#ff8fab", "#c9184a"));
    objs.push(glyph("Menu", P([[378, 232], [446, 232]], false), 0, 0, true));
    objs.push(glyph("Menu", P([[378, 256], [446, 256]], false), 0, 0, true));
    objs.push(glyph("Menu", P([[378, 280], [446, 280]], false), 0, 0, true));
    // row 3
    objs.push(tile(40, 352, "#90e0ef", "#0077b6"));
    objs.push(glyph("Play", P([[84, 382], [124, 412], [84, 442]]), 0, 0));
    objs.push(tile(196, 352, "#f8f9fa", "#ced4da"));
    objs.push(base({ id: id(), type: "star", name: "Gear", x: 222, y: 378, points: 8, rx: 34, ry: 34, inner: 0.74, fill: solid("#495057") }));
    objs.push(base({ id: id(), type: "ellipse", name: "Gear hole", x: 244, y: 400, rx: 12, ry: 12, fill: solid("#e9ecef") }));
    objs.push(tile(352, 352, "#ffc6ff", "#b5179e"));
    objs.push(glyph("Plus", P([[412, 376], [412, 448]], false), 0, 0, true));
    objs.push(glyph("Plus", P([[376, 412], [448, 412]], false), 0, 0, true));
    return { name: "UI kit icons", artboard: { w: 512, h: 512, bg: "#ffffff", transparent: true }, objects: objs, free: false };
  }

  root.VCTemplates = [
    { id: "badge", build: badge },
    { id: "appicon", build: appIcon },
    { id: "landscape", build: landscape },
    { id: "uikit", build: uiKit }
  ];
})(window);
