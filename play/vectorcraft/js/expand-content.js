/* VectorCraft expansion content: 36 extra templates (4 -> 40). Jonidge. */
(function (root) {
  "use strict";
  if (!Array.isArray(root.VCTemplates)) return;
  const solid = (c) => ({ type: "solid", color: c });
  const lin = (a, b, angle) => ({ type: "linear", angle: angle === undefined ? 90 : angle, stops: [{ o: 0, c: a }, { o: 1, c: b }] });
  const rad = (a, b) => ({ type: "radial", stops: [{ o: 0, c: a }, { o: 1, c: b }] });
  const none = () => ({ type: "none", color: "#1b1d2a" });
  const base = (o) => Object.assign({ x: 0, y: 0, r: 0, sx: 1, sy: 1, opacity: 1, blend: "normal", visible: true, locked: false, fill: solid("#6c8cff"), stroke: none(), sw: 0, dash: "", cap: "butt", join: "miter", shadow: null }, o);
  let n = 0; const id = () => "vtx" + (++n);
  const rect = (x, y, w, h, fill, o) => base(Object.assign({ id: id(), type: "rect", x, y, w, h }, { fill }, o || {}));
  const ell = (cx, cy, rx, ry, fill, o) => base(Object.assign({ id: id(), type: "ellipse", x: cx - rx, y: cy - ry, rx, ry }, { fill }, o || {}));
  const star = (cx, cy, R, pts, fill, o) => base(Object.assign({ id: id(), type: "star", x: cx - R, y: cy - R, points: pts, rx: R, ry: R, inner: 0.5 }, { fill }, o || {}));
  const poly = (cx, cy, R, sides, fill, o) => base(Object.assign({ id: id(), type: "polygon", x: cx - R, y: cy - R, sides, rx: R, ry: R }, { fill }, o || {}));
  const text = (x, y, t, size, fill, o) => base(Object.assign({ id: id(), type: "text", x, y, text: t, font: "system-ui, sans-serif", weight: "800", size, spacing: 1, align: "middle" }, { fill }, o || {}));
  const path = (pts, fill, o) => base(Object.assign({ id: id(), type: "path", x: 0, y: 0, subpaths: [{ closed: true, nodes: pts.map(([x, y]) => ({ x, y, ix: x, iy: y, ox: x, oy: y })) }] }, { fill }, o || {}));
  const PAL = [["#ff6b6b", "#feca57"], ["#48dbfb", "#0abde3"], ["#1dd1a1", "#10ac84"], ["#5f27cd", "#341f97"], ["#ff9ff3", "#f368e0"], ["#54a0ff", "#2e86de"], ["#ff9f43", "#ee5253"], ["#00d2d3", "#01a3a4"], ["#c8d6e5", "#8395a7"], ["#f6e58d", "#f9ca24"]];
  const out = [];
  const push = (tid, cat, name, free, ab, objs) => out.push({ id: tid, cat, build: () => ({ name, artboard: ab, objects: objs, free }) });
  const AB = (w, h, bg) => ({ w, h, bg: bg || "#ffffff", transparent: false });

  // Icons (10)
  const iconNames = ["Heart icon", "Bolt icon", "Leaf icon", "Moon icon", "Home icon", "Chat icon", "Camera icon", "Music icon", "Compass icon", "Rocket icon"];
  iconNames.forEach((nm, i) => {
    const [a, b] = PAL[i % PAL.length];
    const objs = [rect(32, 32, 448, 448, lin(a, b, 135), { rx: 100, name: "Background" })];
    if (i === 0) { objs.push(ell(196, 210, 70, 70, solid("#fff")), ell(316, 210, 70, 70, solid("#fff")), path([[126, 230], [256, 380], [386, 230]], solid("#fff"))); }
    else if (i === 1) objs.push(path([[280, 90], [160, 280], [240, 280], [220, 420], [350, 220], [270, 220]], solid("#fff")));
    else if (i === 2) { objs.push(ell(256, 250, 120, 150, solid("#fff"), { r: -30 }), rect(250, 250, 12, 150, solid(b))); }
    else if (i === 3) { objs.push(ell(256, 256, 140, 140, solid("#fff")), ell(310, 220, 120, 120, lin(a, b, 135))); }
    else if (i === 4) { objs.push(path([[130, 260], [256, 140], [382, 260]], solid("#fff")), rect(170, 250, 172, 140, solid("#fff")), rect(232, 310, 48, 80, solid(b))); }
    else if (i === 5) { objs.push(rect(120, 140, 272, 190, solid("#fff"), { rx: 40 }), path([[170, 320], [170, 390], [240, 320]], solid("#fff"))); }
    else if (i === 6) { objs.push(rect(110, 170, 292, 200, solid("#fff"), { rx: 30 }), rect(200, 140, 112, 40, solid("#fff"), { rx: 10 }), ell(256, 270, 70, 70, solid(b)), ell(256, 270, 40, 40, solid("#fff"))); }
    else if (i === 7) { objs.push(ell(200, 340, 50, 36, solid("#fff")), ell(330, 310, 50, 36, solid("#fff")), rect(240, 140, 16, 200, solid("#fff")), rect(370, 120, 16, 190, solid("#fff")), path([[240, 140], [386, 120], [386, 170], [240, 190]], solid("#fff"))); }
    else if (i === 8) { objs.push(ell(256, 256, 150, 150, none(), { stroke: solid("#fff"), sw: 18 }), path([[256, 140], [290, 256], [256, 372], [222, 256]], solid("#fff"), { r: 35 })); }
    else { objs.push(path([[256, 90], [320, 230], [320, 340], [192, 340], [192, 230]], solid("#fff")), ell(256, 230, 30, 30, solid(b)), path([[192, 340], [160, 410], [220, 370]], solid("#feca57")), path([[320, 340], [352, 410], [292, 370]], solid("#feca57"))); }
    push("icon-" + i, "icons", nm, i < 3, AB(512, 512), objs);
  });

  // Posters (8)
  const posters = ["Sunrise poster", "Night sky poster", "Wave poster", "Mountain poster", "Bauhaus poster", "Festival poster", "Garden poster", "Orbit poster"];
  posters.forEach((nm, i) => {
    const [a, b] = PAL[(i + 3) % PAL.length];
    const objs = [rect(0, 0, 600, 850, lin(a, b, 160), { name: "Backdrop" })];
    if (i % 4 === 0) { objs.push(ell(300, 520, 170, 170, rad("#fff6d5", "#ffd166")), rect(0, 560, 600, 290, solid(b), { opacity: 0.85 })); }
    else if (i % 4 === 1) { for (let k = 0; k < 30; k++) objs.push(ell((k * 97) % 600, (k * 53) % 500, 2 + (k % 3), 2 + (k % 3), solid("#ffffff"), { opacity: 0.8 })); objs.push(ell(420, 180, 70, 70, solid("#fff6d5"))); }
    else if (i % 4 === 2) { for (let k = 0; k < 4; k++) objs.push(path([[0, 480 + k * 80], [150, 440 + k * 80], [300, 480 + k * 80], [450, 520 + k * 80], [600, 480 + k * 80], [600, 850], [0, 850]], solid(k % 2 ? "#ffffff" : b), { opacity: 0.35 + k * 0.15 })); }
    else { objs.push(path([[0, 650], [180, 380], [300, 540], [430, 330], [600, 650], [600, 850], [0, 850]], solid("#ffffff"), { opacity: 0.9 }), path([[0, 720], [220, 520], [420, 720], [600, 560], [600, 850], [0, 850]], solid(b))); }
    objs.push(text(300, 140, nm.split(" ")[0].toUpperCase(), 84, solid("#ffffff"), { spacing: 6 }));
    objs.push(text(300, 800, "JONIDGE", 28, solid("#ffffff"), { spacing: 10, opacity: 0.8 }));
    push("poster-" + i, "posters", nm, false, AB(600, 850), objs);
  });

  // Social (6)
  const socials = ["Quote card", "Announcement card", "Event card", "Tip card", "Launch card", "Thank-you card"];
  socials.forEach((nm, i) => {
    const [a, b] = PAL[(i + 6) % PAL.length];
    const objs = [rect(0, 0, 1200, 630, solid("#f7f7fb")), rect(40, 40, 1120, 550, lin(a, b, 120), { rx: 36 })];
    objs.push(ell(1040, 140, 90, 90, solid("#ffffff"), { opacity: 0.18 }), ell(160, 520, 120, 120, solid("#ffffff"), { opacity: 0.12 }));
    objs.push(text(600, 300, nm.replace(" card", "").toUpperCase(), 110, solid("#ffffff"), { spacing: 4 }));
    objs.push(rect(480, 350, 240, 8, solid("#ffffff"), { rx: 4 }));
    objs.push(text(600, 440, "Made with VectorCraft", 36, solid("#ffffff"), { weight: "500", opacity: 0.9 }));
    push("social-" + i, "social", nm, i === 0, AB(1200, 630), objs);
  });

  // Patterns & badges (6)
  for (let i = 0; i < 6; i++) {
    const [a, b] = PAL[(i + 1) % PAL.length];
    const objs = [rect(0, 0, 512, 512, solid(i % 2 ? "#101426" : "#ffffff"))];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = 64 + x * 128, cy = 64 + y * 128;
      if (i === 0) objs.push(ell(cx, cy, 40, 40, solid((x + y) % 2 ? a : b)));
      else if (i === 1) objs.push(poly(cx, cy, 48, 6, solid((x + y) % 2 ? a : b)));
      else if (i === 2) objs.push(star(cx, cy, 46, 5, solid((x + y) % 2 ? a : b)));
      else if (i === 3) objs.push(rect(cx - 40, cy - 40, 80, 80, solid((x + y) % 2 ? a : b), { r: 45 }));
      else if (i === 4) objs.push(path([[cx - 50, cy + 20], [cx, cy - 30], [cx + 50, cy + 20]], none(), { stroke: solid((x + y) % 2 ? a : b), sw: 12, cap: "round" }));
      else objs.push(ell(cx, cy, 44, 44, none(), { stroke: solid((x + y) % 2 ? a : b), sw: 10 }), ell(cx, cy, 16, 16, solid(b)));
    }
    push("pattern-" + i, "patterns", ["Dot pattern", "Hex pattern", "Star pattern", "Diamond pattern", "Chevron pattern", "Ring pattern"][i], i < 2, AB(512, 512), objs);
  }

  // Logos & badges (6)
  const logos = ["Shield emblem", "Ribbon badge", "Sun mark", "Peak logo", "Monogram circle", "Crown mark"];
  logos.forEach((nm, i) => {
    const [a, b] = PAL[(i + 4) % PAL.length];
    const objs = [];
    if (i === 0) { objs.push(path([[256, 60], [420, 120], [400, 320], [256, 450], [112, 320], [92, 120]], lin(a, b, 120)), star(256, 240, 80, 5, solid("#fff"))); }
    else if (i === 1) { objs.push(star(256, 230, 190, 16, lin(a, b, 90), { inner: 0.88 }), ell(256, 230, 140, 140, solid("#fff")), text(256, 250, "TOP", 64, solid(b)), rect(150, 360, 80, 110, solid(b)), rect(282, 360, 80, 110, solid(b))); }
    else if (i === 2) { objs.push(star(256, 256, 220, 12, solid(a), { inner: 0.7 }), ell(256, 256, 120, 120, rad("#fff6d5", b))); }
    else if (i === 3) { objs.push(poly(256, 256, 220, 3, lin(a, b, 90), { r: 180 }), path([[120, 360], [220, 200], [280, 290], [330, 230], [400, 360]], solid("#fff"))); }
    else if (i === 4) { objs.push(ell(256, 256, 210, 210, lin(a, b, 135)), ell(256, 256, 180, 180, none(), { stroke: solid("#fff"), sw: 6 }), text(256, 300, "VC", 150, solid("#fff"))); }
    else { objs.push(path([[110, 360], [130, 160], [200, 260], [256, 130], [312, 260], [382, 160], [402, 360]], lin(a, b, 90)), rect(110, 370, 292, 40, solid(b), { rx: 10 })); }
    push("logo-" + i, "logos", nm, false, AB(512, 512, "#ffffff", true), objs);
  });

  out.forEach((t) => { if (!root.VCTemplates.some((q) => q.id === t.id)) root.VCTemplates.push(t); });
  root.VCTemplateCats = {};
  out.forEach((t) => { root.VCTemplateCats[t.id] = t.cat; });
})(window);
