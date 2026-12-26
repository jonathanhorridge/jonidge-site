/* PixelForge Studio expansion content: 21 extra built-in palettes (9 -> 30) and 36 extra templates (4 -> 40). Jonidge. */
(function (root) {
  "use strict";
  const P = (id, name, free, colors) => ({ id, name, free, colors });
  const EXTRA_PALETTES = [
    P("meadow", "Meadow", true, ["#1b2a1a", "#2f5d2a", "#4f8a3a", "#86b84f", "#c6e07a", "#f4f1c8", "#8a5a2b", "#d9a45b"]),
    P("harbour", "Harbour", true, ["#0d1b2a", "#1b3a4b", "#2e6171", "#4f8ea3", "#8fc1cf", "#e0f2f1", "#f2c14e", "#e07a5f"]),
    P("orchard", "Orchard", true, ["#2a1a1f", "#5a2a3a", "#9c3d4f", "#d9645f", "#f2a07b", "#f7d9a0", "#6b8e23", "#b5c95a"]),
    P("slate", "Slate Steps", true, ["#11151c", "#232a36", "#3a4556", "#56657a", "#7b8aa0", "#a8b4c6", "#d6dde8", "#f7f9fc"]),
    P("candy", "Candy Shop", false, ["#3b1f4a", "#7b2d8e", "#c23b9e", "#f25fa8", "#ff9fcf", "#ffd6ec", "#5ad2f4", "#fff7a8", "#ffffff"]),
    P("desert", "Desert Dusk", false, ["#2b1d2e", "#5a2e3c", "#8f4540", "#c46a3c", "#e89a4a", "#f6c76a", "#fbe3a1", "#7a5c8a", "#b79ad1"]),
    P("glacier", "Glacier", false, ["#071a2c", "#0e3354", "#17527d", "#2a7aa8", "#4fa3c7", "#86c9df", "#c3e8f2", "#f1fbff"]),
    P("moss", "Moss Stone", false, ["#1a1f16", "#2e3824", "#465433", "#647548", "#879a63", "#aebf8a", "#6e6a5e", "#a39d8c", "#d6d0bf"]),
    P("lava", "Lava Flow", false, ["#140a0a", "#2e1010", "#541616", "#84201a", "#b8351c", "#e05a1e", "#f58b2a", "#ffc04a", "#fff0a8"]),
    P("royal", "Royal Velvet", false, ["#160c2e", "#2c1654", "#4a2380", "#6f36a8", "#9a55c9", "#c98ae0", "#f0c6f2", "#f5d77a", "#fff4c2"]),
    P("copper", "Copper Patina", false, ["#1f1410", "#4a2a1c", "#7a4528", "#a8663a", "#cf8c52", "#e8b57e", "#2f6f66", "#4f9c8c", "#8fc9b8"]),
    P("autumn", "Autumn Walk", false, ["#261a12", "#4d2e18", "#7a4520", "#a8642a", "#d08a36", "#e8b04e", "#f2d27a", "#8a2f2a", "#c2543a"]),
    P("arcade", "Arcade Night", false, ["#05050f", "#14143a", "#2a2a6e", "#4444b0", "#6f6fe0", "#ff3f7f", "#ff9f3f", "#3fffa0", "#f8f8ff"]),
    P("sepia", "Sepia Sketch", false, ["#2a2018", "#4a3a2a", "#6e5840", "#92785a", "#b59a78", "#d4be9c", "#efe2c8", "#fff8ea"]),
    P("coral", "Coral Reef", false, ["#062a3a", "#0b4a5e", "#137a86", "#2fb0a8", "#7fd8c4", "#ff7f6e", "#ffb199", "#ffd9c2", "#fff4ea"]),
    P("storm", "Storm Front", false, ["#0c0f14", "#1c222c", "#2f3946", "#475566", "#64768a", "#8a9aae", "#b8c4d2", "#e6ecf2", "#f6e27a"]),
    P("berry", "Berry Jam", false, ["#230a1e", "#45143a", "#6e1f55", "#9c2f6e", "#c74a86", "#e87aa6", "#f7b0c8", "#fde0ea"]),
    P("pine", "Pine Cabin", false, ["#0e1a14", "#1c3326", "#2d5238", "#43764c", "#649c62", "#96c084", "#c9dfae", "#7a5230", "#b98a52"]),
    P("sand", "Sand Castle", false, ["#3a2e1e", "#6b5536", "#9c7e50", "#c4a46e", "#e0c894", "#f4e6c0", "#4a7c9c", "#86b8cc"]),
    P("mono-blue", "Blueprint Mono", false, ["#061a33", "#0c2f5c", "#154a8a", "#2a6cb8", "#4f92d6", "#86b8ea", "#bcd8f5", "#eaf4ff"]),
    P("friend-pack", "Friend Pack Glow", false, ["#1a0f2e", "#3d1f6e", "#6e3fb0", "#a86fe0", "#e0a8ff", "#ffd166", "#3ef0c8", "#ffffff"])
  ];
  // Friend Pack palette is only listed once unlocked (handled by expand.js).
  if (Array.isArray(root.PFPalettes)) EXTRA_PALETTES.forEach((p) => { if (!root.PFPalettes.some((q) => q.id === p.id)) root.PFPalettes.push(p); });

  /* ---------- templates ---------- */
  function mk(w, h) { return { w, h, px: new Uint8ClampedArray(w * h * 4) }; }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16), 255]; }
  function set(L, x, y, c) { if (x < 0 || y < 0 || x >= L.w || y >= L.h) return; const i = (y * L.w + x) * 4; const v = hex(c); L.px[i] = v[0]; L.px[i + 1] = v[1]; L.px[i + 2] = v[2]; L.px[i + 3] = v[3]; }
  function rect(L, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(L, x + i, y + j, c); }
  function rows(L, ox, oy, art, map) { art.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch !== "." && map[ch]) set(L, ox + x, oy + y, map[ch]); } }); }
  function hash(x, y, s) { let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
  function shift(art, dx, dy) {
    const h = art.length, w = art[0].length;
    const out = [];
    for (let y = 0; y < h; y++) { let row = ""; for (let x = 0; x < w; x++) { const sx = x - dx, sy = y - dy; row += (sx >= 0 && sy >= 0 && sx < w && sy < h) ? art[sy][sx] : "."; } out.push(row); }
    return out;
  }
  function mirrorArt(art) { return art.map((r) => r.split("").reverse().join("")); }
  // Build frames from ASCII art; frames can be arrays of art (one per layer) or single art.
  function artTemplate(name, art, map, opts) {
    opts = opts || {};
    const h = art.length, w = art[0].length;
    return function () {
      const variants = opts.frames || [art];
      const frames = variants.map((a) => { const L = mk(w, h); rows(L, 0, 0, a, map); if (opts.bg) { const B = mk(w, h); rect(B, 0, 0, w, h, opts.bg); return [B, L]; } return [L]; });
      return { name, w, h, fps: opts.fps || 6, frames, pro: true };
    };
  }
  const K = "#1a1c2c";
  const T = [];
  const add = (id, cat, build) => T.push({ id, cat, build });

  // Characters
  const knight = ["................", ".....kkkkkk.....", "....kssssssk....", "....kssssssk....", "....ks.ss.sk....", "....kssssssk....", ".....kkkkkk.....", "....kbbbbbbk....", "...kbbbbbbbbk...", "...k.bbyybb.k...", "...k.bbbbbb.k...", ".....bbbbbb.....", ".....bb..bb.....", ".....bb..bb.....", "....kkk..kkk....", "................"];
  const knightMap = { k: K, s: "#b8c4d6", b: "#3b5dc9", y: "#ffcd75" };
  add("knight", "characters", artTemplate("Knight", knight, knightMap, { frames: [knight, shift(knight, 0, -1), knight, shift(knight, 0, -1)] }));
  const slime = ["................", "................", "................", "......kkkk......", "....kkggggkk....", "...kggwgggggk...", "..kggwgggggggk..", "..kggggkggkggk..", ".kggggggggggggk.", ".kgdggggggggdgk.", ".kgggggkkkkgggk.", ".kdggggggggggdk.", "..kddddddddddk..", "...kkkkkkkkkk...", "................", "................"];
  const slimeMap = { k: "#0f3d2e", g: "#38b764", w: "#a7f070", d: "#257179" };
  const slimeSq = slime.map((r, i) => i < 4 ? "................" : r);
  add("slime", "characters", artTemplate("Bouncy slime", slime, slimeMap, { frames: [slime, slimeSq, slime], fps: 5 }));
  const ghost = ["................", ".....kkkkkk.....", "...kkwwwwwwkk...", "..kwwwwwwwwwwk..", "..kwwkwwwwkwwk..", "..kwwkwwwwkwwk..", "..kwwwwwwwwwwk..", "..kwwwwkkwwwwk..", "..kwwwwwwwwwwk..", "..kwwwwwwwwwwk..", "..kwwwwwwwwwwk..", "..kwwwwwwwwwwk..", "..kwkwwkkwkwwk..", "..kk.kk..kk.kk..", "................", "................"];
  add("ghost", "characters", artTemplate("Little ghost", ghost, { k: "#566c86", w: "#f4f4f4" }, { frames: [ghost, shift(ghost, 0, -1)] }));
  const robot = ["................", ".......kk.......", ".......kr.......", "....kkkkkkkk....", "....kcccccck....", "....kc.kk.ck....", "....kcccccck....", "....kkkkkkkk....", "...kmmmmmmmmk...", "..kmkmmmmm kmk..".replace(" ", "m"), "..kmkmmbbmmkmk..", "...kkmmmmmmkk...", ".....mm..mm.....", ".....mm..mm.....", "....kkk..kkk....", "................"];
  add("robot", "characters", artTemplate("Tin robot", robot, { k: K, c: "#73eff7", r: "#ef7d57", m: "#94b0c2", b: "#ffcd75" }));
  const cat = ["................", "..kk........kk..", "..kok......kok..", "..kookkkkk kook.".replace(" ", "o"), "..koooooooooo k.".replace(" ", "o"), ".koookoooookoo k".replace(" ", "o"), ".koooooooooooo k".replace(" ", "o"), ".kooookoooookok.", ".koooooooooooo k".replace(" ", "o"), "..kooo kk ooo k.".replace(/ /g, "o"), "..kkoooooooookk.", "...koooooooook..", "...koookkkoook..", "...koook.koook..", "...kkkk...kkkk..", "................"];
  add("cat", "characters", artTemplate("Ginger cat", cat, { k: "#3a2416", o: "#e8762d" }));
  const wizard = ["................", ".......kk.......", "......kppk......", ".....kppppk.....", "....kppyyppk....", "...kppppppppk...", "..kkkkkkkkkkkk..", "....kssssssk....", "....ks.ss.sk....", ".....ssssss.....", "....kwwwwwwk....", "...kppppppppk...", "...kppppppppk...", "..kppppppppppk..", "..kkkkkkkkkkkk..", "................"];
  add("wizard", "characters", artTemplate("Star wizard", wizard, { k: K, p: "#5d275d", y: "#ffcd75", s: "#f0b48a", w: "#d0d0d0" }));

  // Tilesets
  function tileSet(name, painter) {
    return function () {
      const L = mk(32, 32);
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) painter(L, tx * 16, ty * 16, ty * 2 + tx);
      return { name, w: 32, h: 32, fps: 6, frames: [[L]], pro: true };
    };
  }
  add("tiles-grass", "tilesets", tileSet("Tileset · meadow", (L, ox, oy, i) => {
    rect(L, ox, oy, 16, 16, "#4c8a4a");
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = hash(x, y, i + 3); if (v > 0.85) set(L, ox + x, oy + y, "#7fb069"); else if (v < 0.1) set(L, ox + x, oy + y, "#2f5d3a"); }
    if (i === 1) { rect(L, ox, oy + 10, 16, 6, "#8a5a2b"); for (let x = 0; x < 16; x += 4) set(L, ox + x, oy + 12, "#6b4a2b"); }
    if (i === 2) { rect(L, ox + 2, oy + 2, 12, 12, "#3aa7c4"); rect(L, ox + 4, oy + 4, 4, 1, "#c3eef0"); }
    if (i === 3) { for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) { rect(L, ox + x, oy + y, 3, 3, "#94b0c2"); set(L, ox + x, oy + y, "#d0d0d0"); } }
  }));
  add("tiles-dungeon", "tilesets", tileSet("Tileset · dungeon", (L, ox, oy, i) => {
    rect(L, ox, oy, 16, 16, i === 0 ? "#333c57" : "#29366f");
    for (let y = 0; y < 16; y += 4) { rect(L, ox, oy + y, 16, 1, K); const off = (y / 4) % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) rect(L, ox + x, oy + y, 1, 4, K); }
    if (i === 2) { rect(L, ox + 6, oy + 2, 4, 10, "#6b4a2b"); set(L, ox + 8, oy + 2, "#ffcd75"); set(L, ox + 8, oy + 1, "#ef7d57"); }
    if (i === 3) { rect(L, ox + 3, oy + 3, 10, 12, "#1a1c2c"); rect(L, ox + 4, oy + 4, 8, 11, "#6b4a2b"); set(L, ox + 10, oy + 9, "#ffcd75"); }
  }));
  add("tiles-water", "tilesets", function () {
    const frames = [];
    for (let f = 0; f < 3; f++) {
      const L = mk(32, 32); rect(L, 0, 0, 32, 32, "#2e6171");
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = hash((x + f * 2) % 32, y, 11); if (v > 0.9) { set(L, x, y, "#8fc1cf"); set(L, x + 1, y, "#8fc1cf"); } else if (v < 0.06) set(L, x, y, "#1b3a4b"); }
      frames.push([L]);
    }
    return { name: "Tileset · animated water", w: 32, h: 32, fps: 4, frames, pro: true };
  });
  add("tiles-platform", "tilesets", tileSet("Tileset · platforms", (L, ox, oy, i) => {
    rect(L, ox, oy, 16, 16, "#7a4520");
    for (let y = 0; y < 16; y += 5) rect(L, ox, oy + y, 16, 1, "#4d2e18");
    if (i < 2) { rect(L, ox, oy, 16, 4, "#4f8a3a"); rect(L, ox, oy + 4, 16, 1, "#2f5d2a"); }
    if (i === 3) { rect(L, ox + 2, oy + 2, 12, 12, "#f6a93b"); rect(L, ox + 4, oy + 4, 8, 8, "#ffd166"); }
  }));
  add("tiles-snow", "tilesets", tileSet("Tileset · snow", (L, ox, oy, i) => {
    rect(L, ox, oy, 16, 16, "#d6dde8");
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = hash(x, y, i + 21); if (v > 0.9) set(L, ox + x, oy + y, "#ffffff"); else if (v < 0.08) set(L, ox + x, oy + y, "#a8b4c6"); }
    if (i === 1) { rect(L, ox + 6, oy + 8, 4, 8, "#6b4a2b"); for (let y = 0; y < 9; y++) { const wdt = Math.max(1, 9 - y); rect(L, ox + 8 - Math.floor(wdt / 2), oy + y, wdt, 1, "#2d5238"); } }
    if (i === 2) { rect(L, ox + 1, oy + 6, 14, 9, "#8fc1cf"); rect(L, ox + 3, oy + 8, 4, 1, "#f1fbff"); }
  }));

  // UI
  add("ui-buttons", "ui", function () {
    const L = mk(32, 32);
    const btn = (x, y, w, h, c, hi) => { rect(L, x, y, w, h, K); rect(L, x + 1, y + 1, w - 2, h - 2, c); rect(L, x + 1, y + 1, w - 2, 1, hi); };
    btn(1, 2, 14, 7, "#3b5dc9", "#41a6f6"); btn(17, 2, 14, 7, "#b13e53", "#ef7d57");
    btn(1, 12, 30, 7, "#257179", "#38b764");
    rect(L, 1, 23, 30, 6, K); rect(L, 2, 24, 28, 4, "#333c57"); rect(L, 2, 24, 18, 4, "#a7f070");
    return { name: "UI · buttons & bar", w: 32, h: 32, fps: 6, frames: [[L]], pro: true };
  });
  add("ui-hearts", "ui", artTemplate("UI · hearts", ["................", ".kkk....kkk.....", "krrrk..krrrk....", "krwrrkkrwrrk....", "krrrrrrrrrrk....", ".krrrrrrrrk.....", "..krrrrrrk......", "...krrrrk.......", "....krrk........", ".....kk.........", "................", ".kkk....kkk.....", "kwwwk..kgggk....", "kwwwwkkggggk....", "kwwwwwwggggk....", "................"], { k: K, r: "#ef476f", w: "#ffd6e0", g: "#566c86" }));
  add("ui-dialog", "ui", function () {
    const L = mk(32, 16); rect(L, 0, 0, 32, 16, "#f4f4f4"); rect(L, 1, 1, 30, 14, K); rect(L, 2, 2, 28, 12, "#29366f");
    for (let y = 5; y < 12; y += 3) rect(L, 4, y, y === 11 ? 14 : 24, 1, "#94b0c2");
    set(L, 27, 12, "#ffcd75"); set(L, 26, 12, "#ffcd75");
    return { name: "UI · dialog box", w: 32, h: 16, fps: 6, frames: [[L]], pro: true };
  });
  add("ui-cursor", "ui", artTemplate("UI · cursors", ["k...............", "kwk.............", "kwwk.....kkk....", "kwwwk...kwwwk...", "kwwwwk..kwkwk...", "kwwwwwk.kwwwk...", "kwwwwwwk.kkk....", "kwwwwwwwk.......", "kwwwwkkkk.......", "kwwkwk..........", "kwk.kwk.........", "kk..kwk.........", ".....kwk........", "......kk........", "................", "................"], { k: K, w: "#ffffff" }));
  add("ui-icons", "ui", function () {
    const L = mk(32, 32);
    const gear = ["...kk..kk...", "..kggkkggk..", ".kggggggggk.", "kgggkkkkgggk", ".kgkk..kkgk.", ".kgk....kgk.", ".kgk....kgk.", ".kgkk..kkgk.", "kgggkkkkgggk", ".kggggggggk.", "..kggkkggk..", "...kk..kk..."];
    rows(L, 2, 2, gear, { k: K, g: "#94b0c2" });
    const star = [".....kk.....", "....kyyk....", "....kyyk....", "kkkkkyykkkkk", ".kyyyyyyyyk.", "..kyyyyyyk..", "...kyyyyk...", "..kyykkyyk..", ".kyk....kyk.", ".kk......kk.", "............", "............"];
    rows(L, 18, 2, star, { k: K, y: "#ffcd75" });
    rect(L, 4, 19, 10, 9, K); rect(L, 5, 20, 8, 7, "#b5472f"); rect(L, 7, 17, 4, 3, K); rect(L, 8, 18, 2, 1, "#ffcd75");
    rows(L, 18, 18, ["....kkkk....", "...k....k...", "..k......k..", ".kkkkkkkkkk.", ".k........k.", ".k...kk...k.", ".k...kk...k.", ".k........k.", ".kkkkkkkkkk.", "............", "............", "............"], { k: "#ffcd75" });
    return { name: "UI · icon set", w: 32, h: 32, fps: 6, frames: [[L]], pro: true };
  });

  // Items
  const items = {
    coin: [["................", ".....kkkk.......", "....kyyyyk......", "...kyywyyyk.....", "...kyywyyyk.....", "...kyyyyyyk.....", "...kyyyyyyk.....", "....kyyyyk......", ".....kkkk.......", "................"], { k: "#7a4b12", y: "#ffcd75", w: "#fff1b8" }],
    gem: [["................", "....kkkkkk......", "...kcwwccck.....", "..kccwccccck....", "...kcccccck.....", "....kcccck......", ".....kcck.......", "......kk........", "................"], { k: "#1b3a4b", c: "#41a6f6", w: "#c3eef0" }],
    key: [["................", "...kkk..........", "..kyyk..........", "..ky.yk.........", "..kyyk..........", "...kyk..........", "...kyk..........", "...kyyk.........", "...kyk..........", "...kyyk.........", "...kkk..........", "................"], { k: "#7a4b12", y: "#f6a93b" }],
    sword: [["..........kk....", ".........kwwk...", "........kwwk....", ".......kwwk.....", "......kwwk......", ".....kwwk.......", "....kwwk........", ".k.kwwk.........", ".kkkwk..........", "..kkk...........", ".kbbkk..........", ".kk..k..........", "................"], { k: K, w: "#d6dde8", b: "#6b4a2b" }],
    shield: [["................", "..kkkkkkkkkk....", "..kbbbbbbbbk....", "..kbbbyybbbk....", "..kbbbyybbbk....", "..kbyyyyyybk....", "..kbbbyybbbk....", "..kbbbyybbbk....", "...kbbbbbbk.....", "....kbbbbk......", ".....kbbk.......", "......kk........", "................"], { k: K, b: "#3b5dc9", y: "#ffcd75" }],
    chest: [["................", "..kkkkkkkkkkkk..", ".kbbbbbbbbbbbbk.", ".kbbybbbbbbybbk.", ".kkkkkkkkkkkkkk.", ".kbbybbkkbbybbk.", ".kbbybbkykbybbk.", ".kbbbbbkkbbbbbk.", ".kbbbbbbbbbbbbk.", ".kkkkkkkkkkkkkk.", "................"], { k: "#2b1b17", b: "#a8642a", y: "#ffcd75" }],
    apple: [["................", ".......kk.......", "......kgk.......", "...kkkkgkkkk....", "..krrrrkrrrrk...", ".krrwrrrrrrrrk..", ".krrwrrrrrrrrk..", ".krrrrrrrrrrrk..", ".krrrrrrrrrrrk..", "..krrrrrrrrrk...", "...kkrrrrkk.....", ".....kkkk.......", "................"], { k: "#3a0f14", r: "#d93a3a", w: "#ff9f9f", g: "#4c8a4a" }],
    scroll: [["................", "..kkkkkkkkkkk...", ".kwwwwwwwwwwwk..", ".kwkkkkkkkkkwk..", ".kwwwwwwwwwwwk..", ".kwkkkkkkkwwk...", ".kwwwwwwwwwwwk..", ".kwkkkkkkkkkwk..", ".kwwwwwwwwwwwk..", "..kkkkkkkkkkk...", "................"], { k: "#6b4a2b", w: "#f4e6c0" }]
  };
  Object.keys(items).forEach((id) => {
    const [art, map] = items[id];
    const w = 16, h = 16;
    const padded = [];
    const top = Math.floor((h - art.length) / 2);
    for (let y = 0; y < h; y++) { const src = art[y - top]; padded.push(src ? src.padEnd(w, ".").slice(0, w) : ".".repeat(w)); }
    add("item-" + id, "items", artTemplate("Item · " + id[0].toUpperCase() + id.slice(1), padded, map));
  });

  // Effects
  add("fx-explosion", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16); const rad = [2, 4, 6, 7][f];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5) + hash(x, y, f) * 1.5;
        if (d < rad * 0.45 && f < 3) set(L, x, y, "#fff1b8");
        else if (d < rad * 0.75) set(L, x, y, "#ffcd75");
        else if (d < rad) set(L, x, y, f === 3 ? "#566c86" : "#ef7d57");
        else if (f === 3 && d < rad + 1 && hash(x, y, 9) > 0.5) set(L, x, y, "#94b0c2");
      }
      frames.push([L]);
    }
    return { name: "Effect · explosion", w: 16, h: 16, fps: 10, frames, pro: true };
  });
  add("fx-sparkle", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16); const s = [1, 3, 5, 2][f];
      for (let i = -s; i <= s; i++) { const c = Math.abs(i) < s / 2 ? "#ffffff" : "#73eff7"; set(L, 8 + i, 8, c); set(L, 8, 8 + i, c); }
      if (f > 0) { set(L, 7, 7, "#41a6f6"); set(L, 9, 9, "#41a6f6"); set(L, 7, 9, "#41a6f6"); set(L, 9, 7, "#41a6f6"); }
      frames.push([L]);
    }
    return { name: "Effect · sparkle", w: 16, h: 16, fps: 8, frames, pro: true };
  });
  add("fx-fire", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16);
      for (let y = 2; y < 15; y++) for (let x = 3; x < 13; x++) {
        const t = (15 - y) / 13; const sway = Math.sin((y + f * 2) * 0.7) * 1.5 * t;
        const d = Math.abs(x - 8 - sway) / (5 * (1 - t * 0.8));
        if (d < 0.35) set(L, x, y, "#fff1b8"); else if (d < 0.7) set(L, x, y, "#ffcd75"); else if (d < 1) set(L, x, y, "#ef7d57"); else if (d < 1.2) set(L, x, y, "#b13e53");
      }
      frames.push([L]);
    }
    return { name: "Effect · campfire", w: 16, h: 16, fps: 8, frames, pro: true };
  });
  add("fx-smoke", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16); const cy = 11 - f * 2; const rad = 2 + f;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 8, y - cy); if (d < rad && !(f === 3 && hash(x, y, 4) > 0.6)) set(L, x, y, d < rad * 0.6 ? "#d6dde8" : "#94b0c2"); }
      frames.push([L]);
    }
    return { name: "Effect · smoke puff", w: 16, h: 16, fps: 6, frames, pro: true };
  });
  add("fx-lightning", "effects", function () {
    const bolt = ["................", ".........kkk....", "........kyyk....", ".......kyyk.....", "......kyyk......", ".....kyyykk.....", "....kyyyyyyk....", "....kkkyyyk.....", "......kyyk......", ".....kyyk.......", ".....kyk........", "....kyk.........", "....kk..........", "................", "................", "................"];
    return artTemplate("Effect · lightning", bolt, { k: "#f6a93b", y: "#fff1b8" }, { frames: [bolt, mirrorArt(bolt), bolt.map(() => "................"), bolt] })();
  });
  add("fx-splash", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const rr = 2 + f * 2; const x = Math.round(8 + Math.cos(a) * rr), y = Math.round(10 + Math.sin(a) * rr * 0.6 - f); set(L, x, y, i % 2 ? "#73eff7" : "#41a6f6"); }
      if (f < 2) rect(L, 6, 11, 5, 2, "#c3eef0");
      frames.push([L]);
    }
    return { name: "Effect · splash", w: 16, h: 16, fps: 8, frames, pro: true };
  });
  add("fx-portal", "effects", function () {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const L = mk(16, 16);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = (x - 7.5) / 5, dy = (y - 7.5) / 7; const d = Math.hypot(dx, dy); const a = Math.atan2(dy, dx) + f * 0.8 + d * 4; if (d < 1) set(L, x, y, d < 0.3 ? "#f0c6f2" : Math.sin(a * 2) > 0 ? "#9a55c9" : "#4a2380"); else if (d < 1.15) set(L, x, y, "#160c2e"); }
      frames.push([L]);
    }
    return { name: "Effect · portal", w: 16, h: 16, fps: 8, frames, pro: true };
  });
  // More characters / scenes to reach 36 extras
  add("tree", "tilesets", artTemplate("Oak tree", ["................", ".....kkkkkk.....", "...kkggggggkk...", "..kgglgggggggk..", ".kgglgggggglggk.", ".kggggggggggggk.", ".kggggglgggggdk.", ".kdgggggggggddk.", "..kdgggggggddk..", "...kkddggddkk...", ".....kb bbk.....".replace(" ", "b"), "......kbbk......", "......kbbk......", ".....kkbbkk.....", "....kkkkkkkk....", "................"], { k: "#0f1f17", g: "#4c8a4a", l: "#7fb069", d: "#2f5d3a", b: "#6b4a2b" }));
  add("house", "tilesets", artTemplate("Cottage", ["................", ".......kk.......", "......krrk......", ".....krrrrk.....", "....krrrrrrk....", "...krrrrrrrrk...", "..krrrrrrrrrrk..", ".kkkkkkkkkkkkkk.", "..kwwwwwwwwwwk..", "..kwwkkwwkkwwk..", "..kwwkcwwkcwwk..", "..kwwkkwwkkwwk..", "..kwwwwbbwwwwk..", "..kwwwwbbwwwwk..", "..kkkkkbbkkkkk..", "................"], { k: K, r: "#b13e53", w: "#f4e6c0", c: "#73eff7", b: "#6b4a2b" }));
  add("cloud", "effects", function () {
    const frames = [];
    const art = ["................", "................", "................", "......kkkk......", "....kkwwwwkk....", "..kkwwwwwwwwk...", ".kwwwwwwwwwwwkk.", "kwwwwwwwwwwwwwwk", "kwwwwwwwwwwwwwwk", ".kkkkkkkkkkkkkk.", "................", "................", "................", "................", "................", "................"];
    for (let f = 0; f < 3; f++) { const L = mk(16, 16); rows(L, 0, 0, shift(art, f === 1 ? 1 : 0, 0), { k: "#94b0c2", w: "#f4f4f4" }); frames.push([L]); }
    return { name: "Drifting cloud", w: 16, h: 16, fps: 3, frames, pro: true };
  });
  add("fish", "characters", function () {
    const art = ["................", "................", "................", ".....kkkkk......", "....koookkk.....", ".k.koowookook...", "kokkoooooooook..", "kkkoooooooooook.", ".k.koooookoook..", "....koookkk.....", ".....kkkkk......", "................", "................", "................", "................", "................"];
    const frames = [art, mirrorArt(art)].map((a) => { const L = mk(16, 16); rows(L, 0, 0, a, { k: "#7a3e22", o: "#f6a93b", w: "#ffffff" }); return [L]; });
    return { name: "Swimming fish", w: 16, h: 16, fps: 3, frames, pro: true };
  });
  add("bird", "characters", function () {
    const up = ["................", "................", "..kk............", ".kbbk.......k...", ".kbbbk.....kbk..", "..kbbbk...kbbk..", "..kbbbbkkbbbbk..", "...kbbbbbbbbk...", "....kbbbbbbk....", ".....kkkkkk.....", "................", "................", "................", "................", "................", "................"];
    const down = shift(up, 0, 2).map((r, i) => i > 9 ? r : r);
    const frames = [up, down, up].map((a) => { const L = mk(16, 16); rows(L, 0, 0, a, { k: "#1b3a4b", b: "#41a6f6" }); return [L]; });
    return { name: "Flapping bird", w: 16, h: 16, fps: 6, frames, pro: true };
  });

  if (Array.isArray(root.PFTemplates)) {
    root.PFTemplateCats = { character: "characters", grass: "tilesets", potion: "items", ship: "characters" };
    T.forEach((t) => { if (!root.PFTemplates.some((q) => q.id === t.id)) { root.PFTemplates.push({ id: t.id, build: t.build }); root.PFTemplateCats[t.id] = t.cat; } });
  }
  root.PFExpansionContent = { extraPalettes: EXTRA_PALETTES.length, extraTemplates: T.length };
})(window);
