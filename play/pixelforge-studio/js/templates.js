/* PixelForge Studio — starter templates drawn procedurally (original art) */
(function (root) {
  "use strict";
  function mk(w, h) { return { w, h, px: new Uint8ClampedArray(w * h * 4) }; }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16), 255]; }
  function set(L, x, y, c) { if (x < 0 || y < 0 || x >= L.w || y >= L.h) return; const i = (y * L.w + x) * 4; const v = hex(c); L.px[i] = v[0]; L.px[i + 1] = v[1]; L.px[i + 2] = v[2]; L.px[i + 3] = v[3]; }
  function rect(L, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(L, x + i, y + j, c); }
  function rows(L, ox, oy, art, map) { art.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch !== "." && map[ch]) set(L, ox + x, oy + y, map[ch]); } }); }
  function hash(x, y, s) { let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }

  function character() {
    const frames = [];
    const map = { k: "#1a1c2c", s: "#f0b48a", h: "#6b3a1f", b: "#3b5dc9", d: "#29366f", p: "#333c57", w: "#f4f4f4", r: "#b13e53" };
    const base = [
      "................",
      ".....kkkkkk.....",
      "....khhhhhhk....",
      "....khhhhhhk....",
      "....kssssssk....",
      "....kskssksk....",
      "....kssssssk....",
      ".....kssssk.....",
      "....kbbbbbbk....",
      "...ksbbbbbbsk...",
      "...ksbbbbbbsk...",
      "....kbbbbbbk....",
      "....kddddddk....",
      "....kppkkppk....",
      "....kppkkppk....",
      "....kkk..kkk...."
    ];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16);
      const art = base.map((r) => r.split(""));
      const bob = (f === 1 || f === 3) ? 1 : 0;
      // legs walk cycle
      if (f === 1) { art[13] = "....kppk.ppk....".split(""); art[14] = "...kppk..kppk...".split(""); art[15] = "...kkk....kkk...".split(""); }
      if (f === 3) { art[13] = "....kpp.kppk....".split(""); art[14] = "...kppk..kppk...".split(""); art[15] = "...kkk....kkk...".split(""); }
      const L2 = mk(16, 16);
      rows(L2, 0, 0, art.map((r) => r.join("")), map);
      if (bob) { // shift up by one pixel for bounce
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const sy = y + 1; const i = (y * 16 + x) * 4; if (sy < 16) { const j = (sy * 16 + x) * 4; L.px.set(L2.px.subarray(j, j + 4), i); } }
      } else L.px.set(L2.px);
      frames.push([L]);
    }
    return { name: "Animated character", w: 16, h: 16, fps: 8, frames, pro: true };
  }

  function grass() {
    const frames = [];
    for (let f = 0; f < 2; f++) {
      const g = mk(16, 16);
      rect(g, 0, 0, 16, 16, "#4c8a4a");
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const v = hash(x, y, 1);
        if (v > 0.82) set(g, x, y, "#7fb069");
        else if (v < 0.14) set(g, x, y, "#2f5d3a");
      }
      for (let i = 0; i < 5; i++) {
        const x = Math.floor(hash(i, 3, 7) * 16), y = Math.floor(hash(i, 9, 5) * 16);
        const sway = f === 1 ? 1 : 0;
        set(g, x, y, "#b5d99c"); set(g, (x + sway) % 16, (y + 15) % 16, "#b5d99c");
      }
      const stone = mk(16, 16);
      // stone pebbles on a second layer (transparent elsewhere)
      for (let i = 0; i < 3; i++) {
        const x = 2 + Math.floor(hash(i, 1, 11) * 11), y = 2 + Math.floor(hash(i, 2, 13) * 11);
        rect(stone, x, y, 3, 2, "#8c8c8c"); set(stone, x, y, "#d0d0d0"); set(stone, x + 2, y + 1, "#4a4a4a");
      }
      frames.push([g, stone]);
    }
    return { name: "Tileable grass & stone", w: 16, h: 16, fps: 3, frames, layerNames: [["Grass", "Stones"], ["Grass", "Stones"]], pro: true, tile: true };
  }

  function potion() {
    const map = { k: "#1a1c2c", g: "#73eff7", G: "#41a6f6", l: "#f4f4f4", c: "#a8703c", C: "#6b4226", p: "#d61c8c", P: "#7b1fa2", b: "#ff6ad5", s: "#ffffff" };
    const art = [
      "................",
      "......kkkk......",
      "......kccK......",
      "......kccK......",
      ".....kkkkkk.....",
      "....kgGGGGgk....",
      "...kgGGGGGGgk...",
      "...kgGppppGgk...",
      "..kgGppbpppGgk..",
      "..kgppppppppgk..",
      "..kgppPsppppGk..",
      "..kgPppppppPgk..",
      "..kGppppppppGk..",
      "...kPPPPPPPPk...",
      "....kkkkkkkk....",
      "................"
    ].map((r) => r.replace(/K/g, "C"));
    const frames = [];
    for (let f = 0; f < 3; f++) {
      const L = mk(16, 16);
      rows(L, 0, 0, art, map);
      // bubbles rising
      const by = 12 - f * 2;
      set(L, 6 + f, by, "#f29ca3");
      if (f > 0) set(L, 9, by + 3, "#f29ca3");
      frames.push([L]);
    }
    return { name: "Retro potion", w: 16, h: 16, fps: 5, frames, pro: true };
  }

  function ship() {
    const map = { k: "#1a1c2c", m: "#94b0c2", M: "#f4f4f4", d: "#566c86", c: "#41a6f6", r: "#b13e53", o: "#ef7d57", y: "#ffcd75", w: "#ffffff" };
    const art = [
      "................",
      ".......kk.......",
      "......kMMk......",
      "......kMck......",
      ".....kMccMk.....",
      ".....kMMMMk.....",
      "....kmMMMMmk....",
      "...kmmMMMMmmk...",
      "..krmmMMMMmmrk..",
      "..krkmMMMMkmrk..",
      "..kk.kmmmmdk.kk.",
      ".....kkddkk.....",
      "......k..k......",
      "................",
      "................",
      "................"
    ];
    const frames = [];
    for (let f = 0; f < 3; f++) {
      const L = mk(16, 16);
      rows(L, 0, 0, art, map);
      const flame = [["o", "y"], ["y", "w"], ["o", "o"]][f];
      const len = [2, 3, 1][f];
      for (let i = 0; i < len; i++) { set(L, 6, 12 + i, i === 0 ? flame[0] : flame[1]); set(L, 9, 12 + i, i === 0 ? flame[0] : flame[1]); }
      frames.push([L]);
    }
    return { name: "Spaceship", w: 16, h: 16, fps: 10, frames, pro: true };
  }

  root.PFTemplates = [
    { id: "character", build: character },
    { id: "grass", build: grass },
    { id: "potion", build: potion },
    { id: "ship", build: ship }
  ];
})(window);
