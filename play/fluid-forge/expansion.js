/* FluidForge expansion — 80 levels in 8 worlds, daily puzzle, puzzle editor with share codes, sandbox challenges, hints, achievements, cosmetics, Friend Pack. Jonidge. */
(() => {
"use strict";
const X = window.__FFX;
if (!X) return;
const { LEVELS, S, GW, GH } = X;
const $ = X.$, $$ = X.$$;
const I = X.ids;
const slug = "fluid-forge";
const XK = "jonidge.fluidforge.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FREE = 10;
const defaults = () => ({ daily: {}, streak: 0, bestStreak: 0, ach: {}, cos: "classic", custom: [], solvedCustom: 0, hints: 0, editorPlays: 0, dailyDone: 0 });
let xs = defaults();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(defaults(), JSON.parse(raw)); } catch (e) {}
function xpersist() { try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }
const friendUnlocked = () => { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1" || (window.JonidgeInvite && JonidgeInvite.isFriendPackUnlocked(slug)); } catch (e) { return false; } };
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ---------------- worlds ---------------- */
const WORLDS = ["First Steps", "Heat & Pressure", "Acid Works", "Frost & Flame", "Spark Circuit", "Green Gardens", "Powder & Timber", "Grand Alchemy"];

/* ---------------- 60 new levels (each with a verified solution script) ---------------- */
// solution ops: { e: element, line: [x1,y1,x2,y2] } or { e, pts: [[x,y],...] }, brush index
const NEW = [];
const floor = () => ["stone", 0, 205, 160, 6];
function basinAt(x, w, y = 188, h = 17) { return [["basin", x, y, w, h], ["stone", x - 4, y, 4, 205 - y], ["stone", x + w, y, 4, 205 - y]]; }
function add(world, name, goal, elems, hint, draw, sol, brush = 1) {
  const total = Object.values(elems).reduce((a, b) => a + b, 0);
  NEW.push({ world, lv: { name, goal, elems, star2: Math.round(total * 0.75), star3: Math.round(total * 0.45), hint, draw }, sol, brush });
}
const linePts = (x1, y1, x2, y2) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); const o = []; for (let k = 0; k <= n; k++) o.push([Math.round(x1 + (x2 - x1) * k / (n || 1)), Math.round(y1 + (y2 - y1) * k / (n || 1))]); return o; };

// World 3 — Acid Works (levels 21–30)
for (let v = 0; v < 10; v++) {
  const tx = 24 + (v % 5) * 6, tw = 70 + (v % 3) * 8, top = 36 + (v % 4) * 6;
  const floorY = top + 70, bx = 40 + (v % 4) * 12;
  if (v < 5) {
    add(2, ["Acid Gate", "Stone Plug", "Drip Chamber", "Etched Floor", "Caustic Well"][v], { type: "basin", need: 60 }, { [I.ACID]: 90 },
      "Acid dissolves stone. Paint acid under the tank floor so the water drops into the basin.",
      [floor(), ["stone", tx, top, 5, floorY - top], ["stone", tx + tw, top, 5, floorY - top], ["water", tx + 5, top + 8, tw - 5, floorY - top - 8], ["stone", tx + 5, floorY, tw - 5, 7], ...basinAt(bx, 60)],
      [{ e: I.ACID, line: [tx + 10, floorY + 9, tx + tw - 8, floorY + 9] }]);
  } else if (v < 8) {
    const k = v - 5;
    add(2, ["Sand Vault", "Buried Basin", "Grit Lock"][k], { type: "basin", need: 50 }, { [I.ACID]: 160, [I.WATER]: 200 },
      "Sand buries the basin. Dissolve the sand with acid, then pour water into the cleared basin.",
      [["wall", 0, 205, 160, 6], ["sand", 30, 140, 100, 65], ["basin", 62, 190, 36, 15], ["wall", 58, 140, 4, 50], ["wall", 98, 140, 4, 50]],
      [{ e: I.ACID, line: [64, 136, 96, 136] }, { e: I.ACID, line: [64, 132, 96, 132] }, { sim: 1500 }, { e: I.WATER, line: [66, 120, 94, 120] }, { e: I.WATER, line: [66, 112, 94, 112] }], 2);
  } else {
    const k = v - 8;
    add(2, ["Twin Tanks", "Double Drain"][k], { type: "basin", need: 90 }, { [I.ACID]: 120 },
      "Two tanks, two stone floors. Dissolve both floors so all the water reaches the basin.",
      [floor(), ["stone", 14, 40, 5, 70], ["stone", 70, 40, 5, 70], ["water", 19, 50, 51, 60], ["stone", 19, 110, 51, 6],
        ["stone", 86, 40, 5, 70], ["stone", 142, 40, 5, 70], ["water", 91, 50, 51, 60], ["stone", 91, 110, 51, 6], ...basinAt(30 + k * 10, 90)],
      [{ e: I.ACID, line: [22, 118, 66, 118] }, { e: I.ACID, line: [94, 118, 138, 118] }]);
  }
}

// World 4 — Frost & Flame (levels 31–40)
for (let v = 0; v < 10; v++) {
  if (v < 4) {
    const tx = 36 + v * 4;
    add(3, ["Ice Plug", "Frozen Hatch", "Cold Seal", "Glacier Door"][v], { type: "basin", need: 70 }, { [I.FIRE]: 40, [I.LAVA]: 20 },
      "Melt the ice plug with fire or lava so the water above can fall into the basin.",
      [floor(), ["stone", tx, 60, 5, 90], ["stone", tx + 75, 60, 5, 90], ["water", tx + 5, 70, 70, 70], ["ice", tx + 5, 140, 70, 10], ["stone", tx, 150, 5, 55], ["stone", tx + 75, 150, 5, 55], ...basinAt(tx + 6, 64)],
      [{ e: I.FIRE, line: [tx + 10, 152, tx + 70, 152] }, { e: I.LAVA, line: [tx + 12, 136, tx + 68, 136] }]);
  } else if (v < 7) {
    const k = v - 4, ix = 20 + k * 8;
    add(3, ["Frozen Falls", "Ice Stair", "Meltwater"][k], { type: "basin", need: 60 }, { [I.LAVA]: 40, [I.FIRE]: 40 },
      "The water is frozen. Melt the ice block and the ice plug so the meltwater can reach the basin.",
      [floor(), ["ice", ix, 40, 50, 30], ["stone", ix - 4, 70, 18, 4], ["ice", ix + 14, 70, 12, 4], ["stone", ix + 26, 70, 18, 4], ...basinAt(ix + 4, 60)],
      [{ e: I.FIRE, line: [ix + 4, 36, ix + 46, 36] }, { e: I.LAVA, line: [ix + 15, 76, ix + 25, 76] }]);
  } else {
    const k = v - 7, lx = 34 + k * 3;
    add(3, ["Lava Bridge", "Molten Crossing", "Stone Path"][k], { type: "basin", need: 40 }, {  [I.STONE]: 700, [I.WATER]: 600 },
      "Water turns lava into stone. Pour plenty of water onto the lava lake until it cools, then the water flows across to the basin.",
      [floor(), ["lava", lx, 170, 80, 35], ["stone", lx - 4, 170, 4, 35], ["stone", lx + 80, 170, 4, 35], ...basinAt(lx + 84, 34)],
      [{ e: I.WATER, line: [lx + 4, 166, lx + 76, 166] }, { e: I.WATER, line: [lx + 4, 162, lx + 76, 162] }, { e: I.WATER, line: [lx + 4, 158, lx + 76, 158] }, { e: I.WATER, line: [lx + 4, 154, lx + 76, 154] }, { e: I.WATER, line: [4, 190, 26, 190] }, { e: I.WATER, line: [4, 180, 26, 180] }], 2);
  }
}

// World 5 — Spark Circuit (levels 41–50)
for (let v = 0; v < 10; v++) {
  if (v < 4) {
    const gap = 14 + v * 4, gx = 124;
    add(4, ["Broken Line", "Open Circuit", "Gap Spark", "Lost Current"][v], { type: "gate" }, { [I.SPARK]: 12, [I.METAL]: 400, [I.WATER]: 80 },
      "Sparks travel through metal and water. Bridge the gap in the metal line and spark it to open the gate.",
      [floor(), ["metal", 16, 140, 60, 6], ["metal", 76 + gap, 140, gx + 8 - 76 - gap, 6], ["gate", gx, 124, 12, 16], ["stone", gx - 4, 146, 30, 5]],
      [{ e: I.METAL, line: [70, 142, 118, 142] }, { e: I.SPARK, pts: [[14, 142]] }]);
  } else if (v < 7) {
    const k = v - 4, wx = 30 + k * 6;
    add(4, ["Water Wire", "Liquid Lead", "Pool Conductor"][k], { type: "gate" }, { [I.WATER]: 200, [I.SPARK]: 8, [I.METAL]: 30 },
      "Water conducts sparks too. Fill the gap between the metal plates with water, then spark the left plate.",
      [floor(), ["metal", 10, 180, wx + 20, 6], ["metal", wx + 70, 180, 150 - wx - 70 + 6, 6], ["stone", wx + 20, 186, 50, 19], ["gate", 146, 160, 12, 20], ["stone", 4, 160, 6, 26]],
      [{ e: I.WATER, line: [wx + 26, 183, wx + 68, 183] }, { e: I.WATER, line: [wx + 26, 181, wx + 68, 181] }, { e: I.WATER, line: [wx + 26, 179, wx + 68, 179] }, { sim: 150 }, { e: I.SPARK, pts: [[30, 179]] }], 1);
  } else {
    const k = v - 7, cx = 40 + k * 8;
    add(4, ["Crystal Path", "Growing Lead", "Crystal Vein"][k], { type: "gate" }, { [I.CRYSTAL]: 80, [I.SPARK]: 6, [I.METAL]: 20 },
      "Crystals grow through water and conduct sparks. Seed a crystal in the pool and spark it once it has grown down to the gate.",
      [floor(), ["water", cx, 120, 80, 60], ["stone", cx - 4, 120, 4, 85], ["stone", cx + 80, 120, 4, 85], ["gate", cx + 30, 186, 20, 14]],
      [{ e: I.CRYSTAL, pts: [[cx + 30, 170], [cx + 50, 170]] }, { sim: 3500 }, { e: I.SPARK, pts: [[cx + 20, 140], [cx + 40, 140], [cx + 60, 140]] }]);
  }
}

// World 6 — Green Gardens (levels 51–60)
for (let v = 0; v < 10; v++) {
  if (v < 4) {
    const px = 20 + v * 4, pw = 100 + (v % 2) * 10;
    add(5, ["Seed Bed", "Sprout Pool", "Moss Garden", "Fern Pond"][v], { type: "plant", need: 150 }, { [I.SEED]: 30, [I.PLANT]: 20 },
      "Seeds sprout into plants when wet, and plants grow into touching water. Drop seeds into the pool.",
      [floor(), ["stone", px, 150, 5, 55], ["stone", px + pw, 150, 5, 55], ["water", px + 5, 160, pw - 5, 45]],
      [{ e: I.SEED, line: [px + 10, 150, px + pw - 10, 150] }, { e: I.PLANT, line: [px + 10, 144, px + pw - 10, 144] }]);
  } else if (v < 7) {
    const k = v - 4, wx = 76 + k * 3;
    add(5, ["Garden Wall", "Divided Beds", "Over the Wall"][k], { type: "plant", need: 120 }, { [I.SEED]: 40, [I.WATER]: 140, [I.PLANT]: 20 },
      "Plants spread through touching water. Pour water over the wall to the dry side, then plant seeds there.",
      [floor(), ["stone", wx, 120, 6, 85], ["water", 10, 180, wx - 16, 25], ["plant", 10, 176, 8, 4]],
      [{ e: I.WATER, line: [wx + 12, 170, 150, 170] }, { e: I.WATER, line: [wx + 12, 160, 150, 160] }, { e: I.SEED, line: [wx + 14, 150, 148, 150] }], 2);
  } else {
    const k = v - 7;
    add(5, ["Clone Bloom", "Copy Grove", "Echo Garden"][k], { type: "plant", need: 100 }, { [I.WATER]: 200, [I.SEED]: 30 },
      "A clone copies the first element that touches it. Touch it with a seed or plant, then give the copied plants water.",
      [floor(), ["clone", 76, 60, 8, 8], ["stone", 20, 170, 5, 35], ["stone", 135, 170, 5, 35]],
      [{ e: I.SEED, pts: [[79, 70]] }, { e: I.WATER, line: [30, 150, 130, 150] }, { e: I.WATER, line: [30, 140, 130, 140] }], 2);
  }
}

// World 7 — Powder & Timber (levels 61–70)
for (let v = 0; v < 10; v++) {
  if (v < 4) {
    const wx = 20 + v * 3;
    add(6, ["Timber Chain", "Woodpile", "Burn Line", "Kindling"][v], { type: "clear", target: I.WOOD }, { [I.FIRE]: 12 },
      "One flame can burn a whole wooden structure if it is connected. Light the wood and wait.",
      [floor(), ["wood", wx, 180, 120, 6], ["wood", wx, 120, 6, 60], ["wood", wx + 40, 100, 6, 80], ["wood", wx + 80, 130, 6, 50], ["wood", wx + 40, 100, 80, 6], ["wood", wx + 114, 100, 6, 86]],
      [{ e: I.FIRE, pts: [[wx + 2, 176]] }]);
  } else if (v < 7) {
    const k = v - 4, tx = 34 + k * 5;
    add(6, ["Powder Keg", "Blast Ice", "Fuse Box"][k], { type: "basin", need: 70 }, { [I.FIRE]: 40, [I.LAVA]: 30 },
      "Melt the ice plug with fire or lava so the water stored above can fall into the basin.",
      [floor(), ["stone", tx, 60, 5, 90], ["stone", tx + 75, 60, 5, 90], ["water", tx + 5, 70, 70, 70], ["ice", tx + 5, 140, 70, 10], ["stone", tx, 150, 5, 55], ["stone", tx + 75, 150, 5, 55], ["gunpowder", tx + 20, 30, 30, 8], ...basinAt(tx + 6, 64)],
      [{ e: I.FIRE, line: [tx + 10, 152, tx + 70, 152] }, { e: I.LAVA, line: [tx + 12, 136, tx + 68, 136] }]);
  } else {
    const k = v - 7;
    add(6, ["Blast Doors", "Timber Tank", "Powder Hatch"][k], { type: "basin", need: 80 }, { [I.FIRE]: 16, [I.SPARK]: 8 },
      "Blow up the gunpowder so the wooden tank holding the water gives way.",
      [floor(), ["wood", 30, 90, 100, 6], ["water", 30, 40, 100, 50], ["stone", 26, 40, 4, 56], ["stone", 130, 40, 4, 56], ["gunpowder", 40 + k * 4, 96, 20, 10], ["gunpowder", 100 - k * 4, 96, 20, 10], ["wood", 40, 106, 6, 99], ["wood", 114, 106, 6, 99], ...basinAt(50, 60)],
      [{ e: I.FIRE, pts: [[46 + k * 4, 100]] }, { e: I.FIRE, pts: [[106 - k * 4, 100]] }]);
  }
}

// World 8 — Grand Alchemy (levels 71–80)
for (let v = 0; v < 10; v++) {
  if (v < 3) {
    const k = v, cx = 70 + k * 4;
    add(7, ["Copy Cat", "Water Mirror", "Clone Well"][k], { type: "basin", need: 150 }, { [I.WATER]: 30, [I.STONE]: 40 },
      "A clone copies the first element that touches it and keeps producing it. Give it water.",
      [floor(), ["clone", cx, 40, 8, 8], ...basinAt(30, 100, 180, 25)],
      [{ e: I.WATER, pts: [[cx - 2, 44]] }], 2);
  } else if (v < 6) {
    const k = v - 3, lx = 46 + k * 3;
    add(7, ["Hot and Cold", "Thaw and Cool", "Frost Boiler"][k], { type: "basin", need: 40 }, { [I.LAVA]: 30, [I.WATER]: 80, [I.STONE]: 60, [I.FIRE]: 20 },
      "Melt the ice and cool the lava with water so the meltwater can reach the basin.",
      [floor(), ["lava", lx, 176, 60, 12], ["stone", lx - 4, 172, 4, 16], ["stone", lx + 60, 172, 4, 16], ["stone", lx - 4, 188, 68, 4], ["ice", 20, 40, 40, 30], ["stone", 16, 70, 18, 4], ["ice", 34, 70, 12, 4], ["stone", 46, 70, 18, 4], ["basin", lx + 66, 188, 40, 17], ["stone", lx + 106, 188, 4, 17]],
      [{ e: I.FIRE, line: [22, 36, 58, 36] }, { e: I.LAVA, line: [35, 76, 45, 76] }], 1);
  } else if (v < 8) {
    const k = v - 6;
    add(7, ["Grand Alchemy", "Twin Goals"][k], { type: "multi", goals: [{ type: "gate" }, { type: "basin", need: 45 }] }, { [I.FIRE]: 20, [I.SPARK]: 10, [I.WATER]: 80, [I.ACID]: 30, [I.METAL]: 60 },
      "Melt the ice to fill the basin and connect the metal line to power the gate.",
      [floor(), ["metal", 10, 100, 6, 60], ["ice", 60, 80, 40, 30], ["water", 60, 40, 40, 40], ["stone", 56, 30, 4, 85], ["stone", 100, 30, 4, 85], ["ice", 60, 110, 40, 5], ...basinAt(56, 50, 186, 19), ["gate", 130, 150, 14, 55], ["metal", 10, 160, 6, 45], ["metal", 16, 196, 100, 5]],
      [{ e: I.FIRE, line: [62, 112, 98, 112] }, { e: I.FIRE, line: [62, 116, 98, 116] }, { e: I.METAL, line: [116, 198, 128, 198] }, { e: I.METAL, line: [128, 196, 128, 204] }, { e: I.SPARK, pts: [[12, 98]] }], 0);
  } else {
    const k = v - 8, ox = 30 + k * 6;
    add(7, ["Oil Burn", "Slick Escape"][k], { type: "basin", need: 70 }, { [I.FIRE]: 30 },
      "Burn the oil layer away, then let the water flow out to the basin.",
      [floor(), ["stone", ox, 60, 5, 145], ["stone", ox + 95, 60, 5, 125], ["water", ox + 5, 130, 90, 60], ["oil", ox + 5, 100, 90, 30], ...basinAt(ox + 102, 26)],
      [{ e: I.FIRE, line: [ox + 8, 98, ox + 92, 98] }, { e: I.FIRE, line: [ox + 8, 104, ox + 92, 104] }]);
  }
}
const BASE_COUNT = LEVELS.length;
NEW.forEach(n => LEVELS.push(n.lv));
const SOLS = {};
NEW.forEach((n, i) => { SOLS[BASE_COUNT + i] = { sol: n.sol, brush: n.brush }; });

/* ---------------- session modes (daily / custom / guest) ---------------- */
let session = null; // { kind: "daily"|"custom"|"guest", ... }
let guestSnap = null;
function beginGuest() { if (!guestSnap) guestSnap = JSON.stringify(X.save.stars); }
function endGuest() { if (guestSnap) { const s = X.save; s.stars = JSON.parse(guestSnap); X.persist(); guestSnap = null; } }
function customLevelObj(c) { return { name: c.name, goal: c.goal, elems: c.elems, star2: c.star2, star3: c.star3, hint: c.hint || "A community puzzle.", draw: c.draw, custom: true }; }

/* ---------------- achievements ---------------- */
const ACH = [];
const ach = (id, icon, name, desc, test) => ACH.push({ id, icon, name, desc, test });
const starsTotal = () => Object.values(X.save.stars).reduce((a, b) => a + b, 0);
const solvedCount = () => Object.keys(X.save.stars).filter(k => +k < LEVELS.length).length;
const threeCount = () => Object.values(X.save.stars).filter(v => v >= 3).length;
[1, 5, 10, 20, 30, 40, 50, 60, 70, 80].forEach(n => ach("solve" + n, "🧩", "Solver " + n, "Solve " + n + " campaign level" + (n === 1 ? "" : "s") + ".", () => solvedCount() >= n));
[10, 30, 60, 90, 120, 150, 180, 210, 240].forEach(n => ach("stars" + n, "★", n + " Stars", "Earn " + n + " stars in the campaign.", () => starsTotal() >= n));
[5, 15, 30, 50, 80].forEach(n => ach("three" + n, "🌟", "Perfectionist " + n, "Earn 3 stars on " + n + " levels.", () => threeCount() >= n));
WORLDS.forEach((w, wi) => ach("world" + wi, "🗺", w + " cleared", "Solve every level in " + w + ".", () => { for (let i = wi * 10; i < wi * 10 + 10; i++) if (!X.save.stars[i]) return false; return true; }));
ach("steam", "♨", "Steam Engineer", "Solve Steam Lift.", () => !!X.save.stars[9]);
[1, 3, 7, 14, 30].forEach(n => ach("streak" + n, "🔥", "Daily streak " + n, "Solve the Daily Puzzle " + n + " days in a row.", () => xs.bestStreak >= n));
[1, 5, 20].forEach(n => ach("daily" + n, "📅", "Daily regular " + n, "Solve " + n + " Daily Puzzles.", () => xs.dailyDone >= n));
[1, 3, 10].forEach(n => ach("custom" + n, "🛠", "Puzzle maker " + n, "Save " + n + " puzzles in the editor.", () => xs.custom.length >= n));
ach("hint", "💡", "Curious mind", "Use a hint.", () => xs.hints >= 1);
ach("sandbox", "⚗", "Sandbox scientist", "Complete a sandbox challenge.", () => (xs.sandboxDone || 0) >= 1);
ach("friend", "🎁", "Friendly alchemist", "Unlock the Friend Pack.", () => friendUnlocked());
ach("cos", "🎨", "New look", "Use a cosmetic theme.", () => !!xs.cosUsed);

function checkAch(silent) {
  let fresh = [];
  for (const a of ACH) if (!xs.ach[a.id] && a.test()) { xs.ach[a.id] = Date.now(); fresh.push(a); }
  if (fresh.length) { xpersist(); if (!silent) X.toast("🏅 Achievement: " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) : "")); }
}

/* ---------------- cosmetics ---------------- */
const COSMETICS = [
  { id: "classic", name: "Classic", filter: "" },
  { id: "sunset", name: "Sunset Glass", filter: "hue-rotate(-18deg) saturate(1.25)" },
  { id: "mint", name: "Mint Lab", filter: "hue-rotate(60deg) saturate(1.1)" },
  { id: "mono", name: "Blueprint", filter: "grayscale(.6) hue-rotate(180deg)" },
  { id: "neon", name: "Neon Night", filter: "saturate(1.8) contrast(1.15)" },
  { id: "f_ember", name: "Friend Ember", filter: "hue-rotate(-35deg) saturate(1.5) brightness(1.05)", friend: true },
  { id: "f_crystal", name: "Friend Crystal", filter: "hue-rotate(140deg) brightness(1.1)", friend: true },
  { id: "f_gold", name: "Friend Gold", filter: "sepia(.55) saturate(1.6)", friend: true }
];
function applyCos() { const c = COSMETICS.find(q => q.id === xs.cos) || COSMETICS[0]; const cv = $("#sim"); if (cv) cv.style.filter = c.filter; }

/* ---------------- overlay panel ---------------- */
let overlay = null, curTab = "daily";
function ensureOverlay() {
  if (overlay) return overlay;
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.id = "jxOverlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">FluidForge Extras</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  $("#jxClose", overlay).addEventListener("click", closePanel);
  return overlay;
}
const TABS = [["worlds", "🗺 Worlds"], ["daily", "📅 Daily"], ["editor", "🛠 Editor"], ["sandbox", "⚗ Challenges"], ["ach", "🏅 Awards"], ["cos", "🎨 Looks"]];
function openPanel(tab) { ensureOverlay(); curTab = tab || curTab; overlay.hidden = false; renderPanel(); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderPanel() {
  const tabs = $("#jxTabs", overlay); tabs.innerHTML = TABS.map(([t, l]) => '<button type="button" data-t="' + t + '" class="' + (t === curTab ? "on" : "") + '">' + l + "</button>").join("");
  $$("button", tabs).forEach(b => b.addEventListener("click", () => { curTab = b.dataset.t; renderPanel(); }));
  const body = $("#jxBody", overlay);
  if (curTab === "worlds") renderWorlds(body);
  else if (curTab === "daily") renderDaily(body);
  else if (curTab === "editor") renderEditor(body);
  else if (curTab === "sandbox") renderChallenges(body);
  else if (curTab === "ach") renderAch(body);
  else renderCos(body);
}
const lockedLevel = (i) => i >= FREE && !X.isPro();

function renderWorlds(body) {
  let h = '<p class="jx-muted">' + LEVELS.length + ' puzzles in ' + WORLDS.length + ' worlds. World 1 is free; the other worlds are part of Pro.</p>';
  WORLDS.forEach((w, wi) => {
    h += "<h3>" + (wi + 1) + ". " + esc(w) + "</h3><div class=\"jx-grid\">";
    for (let i = wi * 10; i < wi * 10 + 10 && i < LEVELS.length; i++) {
      const st = X.save.stars[i] || 0, lk = lockedLevel(i);
      h += '<button type="button" class="jx-card' + (lk ? " locked" : "") + '" data-lv="' + i + '"><b>' + (lk ? "🔒 " : "") + (i + 1) + ". " + esc(LEVELS[i].name) + '</b><small>' + (st ? "★★★".slice(0, st) + "☆☆☆".slice(0, 3 - st) : "☆☆☆") + "</small></button>";
    }
    h += "</div>";
  });
  body.innerHTML = h;
  $$("[data-lv]", body).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.lv; if (lockedLevel(i)) { closePanel(); X.openPaywall("Worlds 2–8 are part of FluidForge Pro."); return; } playLevel(i, null); }));
}
function playLevel(i, sess) {
  endGuest(); session = sess; closePanel();
  S.playerCells = new Set(); X.startLevel(i); applyCos(); updatePlayExtras();
}

/* daily */
function dailyIndex() { const day = todayStr(); const pool = X.isPro() ? LEVELS.length : FREE; return hashStr("fluidforge-daily-" + day) % pool; }
function renderDaily(body) {
  const day = todayStr(), i = dailyIndex(), rec = xs.daily[day];
  body.innerHTML = '<h3>Daily Puzzle · ' + esc(day) + '</h3><p>Today\'s puzzle: <b>' + (i + 1) + ". " + esc(LEVELS[i].name) + '</b> (' + esc(WORLDS[Math.floor(i / 10)]) + ')</p>' +
    '<p>Streak: <b>' + xs.streak + '</b> day' + (xs.streak === 1 ? "" : "s") + ' · Best: <b>' + xs.bestStreak + '</b>' + (rec ? ' · <span class="jx-pill">Solved today ' + "★".repeat(rec) + "</span>" : "") + "</p>" +
    '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxDailyGo">▶ Play today\'s puzzle</button><button type="button" class="jx-btn" id="jxDailyShare">👋 Challenge a friend</button></div>' +
    '<p class="jx-muted">Everyone gets the same daily puzzle. Solve it on consecutive days to grow your streak.</p><h3>Recent days</h3><ul class="jx-list" id="jxDailyList"></ul>';
  const ul = $("#jxDailyList", body);
  const days = Object.keys(xs.daily).sort().reverse().slice(0, 10);
  ul.innerHTML = days.length ? days.map(d => '<li class="done"><span class="jx-ico">📅</span><span>' + esc(d) + "<small>" + "★".repeat(xs.daily[d]) + "</small></span></li>").join("") : '<li><span class="jx-muted">No daily puzzles solved yet.</span></li>';
  $("#jxDailyGo", body).addEventListener("click", () => playLevel(i, { kind: "daily", day }));
  $("#jxDailyShare", body).addEventListener("click", () => { if (window.JonidgeInvite) JonidgeInvite.openModal(); });
}
function recordDaily(day, stars) {
  if (xs.daily[day]) { xs.daily[day] = Math.max(xs.daily[day], stars); xpersist(); return; }
  xs.daily[day] = stars; xs.dailyDone++;
  const prev = new Date(day + "T12:00:00"); prev.setDate(prev.getDate() - 1);
  const pk = prev.getFullYear() + "-" + String(prev.getMonth() + 1).padStart(2, "0") + "-" + String(prev.getDate()).padStart(2, "0");
  xs.streak = xs.daily[pk] ? xs.streak + 1 : 1;
  xs.bestStreak = Math.max(xs.bestStreak, xs.streak);
  xpersist();
}

/* editor */
const ED_ELEMS = [["stone", "Stone"], ["wall", "Wall"], ["sand", "Sand"], ["water", "Water"], ["ice", "Ice"], ["wood", "Wood"], ["oil", "Oil"], ["lava", "Lava"], ["basin", "Basin"], ["gate", "Gate"], ["metal", "Metal"], ["gunpowder", "Gunpowder"], ["plant", "Plant"], ["clone", "Clone"], ["crystal", "Crystal"], ["gap", "Eraser"]];
const ED_BUDGET = [[I.WATER, "Water"], [I.SAND, "Sand"], [I.STONE, "Stone"], [I.WOOD, "Wood"], [I.FIRE, "Fire"], [I.LAVA, "Lava"], [I.OIL, "Oil"], [I.ACID, "Acid"], [I.ICE, "Ice"], [I.PLANT, "Plant"], [I.SEED, "Seed"], [I.GUNPOWDER, "Gunpowder"], [I.METAL, "Metal"], [I.SPARK, "Spark"], [I.CRYSTAL, "Crystal"], [I.CLONE, "Clone"]];
let ed = null;
function newEd() { return { name: "My Puzzle", draw: [["stone", 0, 205, 160, 6]], goalType: "basin", need: 60, elems: { [I.WATER]: 150 }, sel: "stone" }; }
const GOAL_TYPES = [["basin", "Fill the basin with water"], ["gate", "Power the gate"], ["plant", "Grow plants"], ["ice", "Melt all ice"], ["wood", "Burn all wood"]];
function goalFromEd(e) { if (e.goalType === "basin") return { type: "basin", need: e.need }; if (e.goalType === "plant") return { type: "plant", need: e.need }; if (e.goalType === "gate") return { type: "gate" }; if (e.goalType === "ice") return { type: "ice" }; return { type: "clear", target: I.WOOD }; }
function edIssues(e) {
  const bad = [];
  if (!Object.keys(e.elems).length) bad.push("Give the player at least one element.");
  const has = (k) => e.draw.some(d => d[0] === k);
  if (e.goalType === "basin" && !has("basin")) bad.push("Place a basin for the fill goal.");
  if (e.goalType === "gate" && !has("gate")) bad.push("Place a gate for the gate goal.");
  if (e.goalType === "ice" && !has("ice")) bad.push("Place some ice for the melt goal.");
  if (e.goalType === "wood" && !has("wood")) bad.push("Place some wood for the burn goal.");
  return bad;
}
function drawEdCanvas() {
  const c = $("#jxEdCanvas"); if (!c || !ed) return;
  const g = c.getContext("2d"); const sx = c.width / GW, sy = c.height / GH;
  g.fillStyle = "#0c1016"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#464c5c"; g.fillRect(0, 0, c.width, 1 * sy); g.fillRect(0, (GH - 1) * sy, c.width, sy); g.fillRect(0, 0, sx, c.height); g.fillRect((GW - 1) * sx, 0, sx, c.height);
  for (const [k, x, y, w, h] of ed.draw) {
    if (k === "gap") { g.fillStyle = "#0c1016"; g.fillRect(x * sx, y * sy, w * sx, h * sy); continue; }
    const id = { stone: I.STONE, wall: I.WALL, sand: I.SAND, water: I.WATER, ice: I.ICE, wood: I.WOOD, oil: I.OIL, lava: I.LAVA, basin: I.BASIN, gate: I.GATE, metal: I.METAL, gunpowder: I.GUNPOWDER, plant: I.PLANT, clone: I.CLONE, crystal: I.CRYSTAL }[k];
    const col = X.EL[id].color; g.fillStyle = "rgb(" + col.join(",") + ")"; g.fillRect(x * sx, y * sy, Math.max(1, w * sx), Math.max(1, h * sy));
  }
}
function renderEditor(body) {
  if (!ed) ed = newEd();
  let h = '<div class="jx-row"><input class="jx-input" id="jxEdName" maxlength="24" value="' + esc(ed.name) + '" aria-label="Puzzle name"><label>Goal <select class="jx-input" id="jxEdGoal">' + GOAL_TYPES.map(([k, l]) => '<option value="' + k + '"' + (ed.goalType === k ? " selected" : "") + ">" + l + "</option>").join("") + '</select></label><label>Amount <input class="jx-input" id="jxEdNeed" type="number" min="5" max="600" value="' + ed.need + '" style="width:80px"></label></div>';
  h += '<div class="jx-row" id="jxEdPal">' + ED_ELEMS.map(([k, l]) => '<button type="button" class="jx-btn' + (ed.sel === k ? " primary" : "") + '" data-el="' + k + '">' + l + "</button>").join("") + "</div>";
  h += '<canvas class="jx-canvas" id="jxEdCanvas" width="320" height="440" aria-label="Puzzle editor canvas"></canvas><p class="jx-muted">Drag on the canvas to draw rectangles of the selected material.</p>';
  h += '<h3>Player elements</h3><div class="jx-row">' + ED_BUDGET.map(([k, l]) => '<label><input type="checkbox" data-bud="' + k + '"' + (ed.elems[k] ? " checked" : "") + "> " + l + '</label>').join("") + "</div>";
  h += '<div class="jx-row"><button type="button" class="jx-btn" id="jxEdUndo">↶ Undo</button><button type="button" class="jx-btn" id="jxEdClear">✖ Clear</button><button type="button" class="jx-btn primary" id="jxEdTest">▶ Test play</button><button type="button" class="jx-btn" id="jxEdSave">💾 Save</button><button type="button" class="jx-btn" id="jxEdExport">🔗 Copy share code</button></div>';
  h += '<div class="jx-row"><input class="jx-input" id="jxEdCode" placeholder="Paste a puzzle share code" aria-label="Puzzle share code" style="flex:1"><button type="button" class="jx-btn" id="jxEdImport">📥 Import</button></div><p class="jx-muted" id="jxEdMsg"></p>';
  h += "<h3>My puzzles (" + xs.custom.length + ")</h3><div class=\"jx-grid\">" + xs.custom.map((c, i) => '<div class="jx-card" style="cursor:default"><b>' + esc(c.name) + "</b><small>" + c.draw.length + ' shapes</small><div class="jx-row"><button type="button" class="jx-btn" data-play="' + i + '">▶</button><button type="button" class="jx-btn" data-edit="' + i + '">✎</button><button type="button" class="jx-btn" data-code="' + i + '">🔗</button><button type="button" class="jx-btn" data-del="' + i + '">🗑</button></div></div>').join("") + "</div>";
  body.innerHTML = h;
  drawEdCanvas();
  const msg = (t) => { $("#jxEdMsg", body).textContent = t; };
  $("#jxEdName", body).addEventListener("input", (e) => { ed.name = e.target.value.slice(0, 24) || "My Puzzle"; });
  $("#jxEdGoal", body).addEventListener("change", (e) => { ed.goalType = e.target.value; });
  $("#jxEdNeed", body).addEventListener("change", (e) => { ed.need = Math.max(5, Math.min(600, +e.target.value || 60)); });
  $$("[data-el]", body).forEach(b => b.addEventListener("click", () => { ed.sel = b.dataset.el; renderPanel(); }));
  $$("[data-bud]", body).forEach(c => c.addEventListener("change", () => { const k = +c.dataset.bud; if (c.checked) ed.elems[k] = 150; else delete ed.elems[k]; }));
  const cv = $("#jxEdCanvas", body); let start = null, preview = null;
  const pos = (ev) => { const r = cv.getBoundingClientRect(); return [Math.max(1, Math.min(GW - 2, Math.floor((ev.clientX - r.left) / r.width * GW))), Math.max(1, Math.min(GH - 2, Math.floor((ev.clientY - r.top) / r.height * GH)))]; };
  cv.addEventListener("pointerdown", (ev) => { start = pos(ev); cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener("pointermove", (ev) => { if (!start) return; const p = pos(ev); preview = p; drawEdCanvas(); const g = cv.getContext("2d"); g.strokeStyle = "#fff"; g.strokeRect(Math.min(start[0], p[0]) * 2, Math.min(start[1], p[1]) * 2, (Math.abs(p[0] - start[0]) + 1) * 2, (Math.abs(p[1] - start[1]) + 1) * 2); });
  cv.addEventListener("pointerup", (ev) => { if (!start) return; const p = pos(ev); const x = Math.min(start[0], p[0]), y = Math.min(start[1], p[1]); const w = Math.max(2, Math.abs(p[0] - start[0]) + 1), hh = Math.max(2, Math.abs(p[1] - start[1]) + 1); if (ed.draw.length < 120) ed.draw.push([ed.sel, x, y, w, hh]); start = null; preview = null; drawEdCanvas(); });
  $("#jxEdUndo", body).addEventListener("click", () => { ed.draw.pop(); drawEdCanvas(); });
  $("#jxEdClear", body).addEventListener("click", () => { ed.draw = [["stone", 0, 205, 160, 6]]; drawEdCanvas(); });
  $("#jxEdTest", body).addEventListener("click", () => { const bad = edIssues(ed); if (bad.length) { msg(bad.join(" ")); return; } playCustom(edToCustom(ed), "custom"); });
  $("#jxEdSave", body).addEventListener("click", () => { const bad = edIssues(ed); if (bad.length) { msg(bad.join(" ")); return; } if (xs.custom.length >= 30) { msg("You can save up to 30 puzzles."); return; } xs.custom.push(edToCustom(ed)); xpersist(); checkAch(); renderPanel(); });
  $("#jxEdExport", body).addEventListener("click", async () => { const code = encodeCustom(edToCustom(ed)); try { await navigator.clipboard.writeText(code); msg("Share code copied."); } catch (e) { $("#jxEdCode", body).value = code; msg("Copy the code from the field."); } });
  $("#jxEdImport", body).addEventListener("click", () => { const c = decodeCustom($("#jxEdCode", body).value.trim()); if (!c) { msg("This share code could not be read."); return; } ed = customToEd(c); renderPanel(); });
  $$("[data-play]", body).forEach(b => b.addEventListener("click", () => playCustom(xs.custom[+b.dataset.play], "custom")));
  $$("[data-edit]", body).forEach(b => b.addEventListener("click", () => { ed = customToEd(xs.custom[+b.dataset.edit]); renderPanel(); }));
  $$("[data-code]", body).forEach(b => b.addEventListener("click", async () => { const code = encodeCustom(xs.custom[+b.dataset.code]); try { await navigator.clipboard.writeText(code); X.toast("Share code copied"); } catch (e) { X.toast("Code: " + code.slice(0, 40) + "…"); } }));
  $$("[data-del]", body).forEach(b => b.addEventListener("click", () => { xs.custom.splice(+b.dataset.del, 1); xpersist(); renderPanel(); }));
}
function edToCustom(e) { const total = Object.values(e.elems).reduce((a, b) => a + b, 0) || 100; return { name: e.name, draw: e.draw.map(d => d.slice()), goal: goalFromEd(e), elems: Object.assign({}, e.elems), star2: Math.round(total * 0.75), star3: Math.round(total * 0.45), hint: "Community puzzle: " + (GOAL_TYPES.find(g => g[0] === e.goalType) || ["", ""])[1] }; }
function customToEd(c) { const gt = c.goal.type === "clear" ? "wood" : c.goal.type; return { name: c.name, draw: c.draw.map(d => d.slice()), goalType: gt, need: c.goal.need || 60, elems: Object.assign({}, c.elems), sel: "stone" }; }
const B64 = { enc: (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), dec: (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))) };
function encodeCustom(c) { return "FFP1." + B64.enc(JSON.stringify({ n: c.name, d: c.draw, g: c.goal, e: c.elems })); }
const DRAW_KEYS = new Set(ED_ELEMS.map(e => e[0]));
function decodeCustom(code) {
  try {
    if (typeof code !== "string" || !code.startsWith("FFP1.") || code.length > 6000) return null;
    const o = JSON.parse(B64.dec(code.slice(5)));
    if (!o || typeof o !== "object" || !Array.isArray(o.d) || o.d.length > 120 || !o.g || !o.e) return null;
    const draw = [];
    for (const r of o.d) { if (!Array.isArray(r) || r.length !== 5 || !DRAW_KEYS.has(r[0])) return null; const nums = r.slice(1).map(Number); if (nums.some(n => !Number.isFinite(n) || n < 0 || n > 220)) return null; draw.push([r[0], ...nums.map(n => Math.round(n))]); }
    const gt = o.g.type; if (!["basin", "gate", "plant", "ice", "clear"].includes(gt)) return null;
    const goal = { type: gt }; if (o.g.need) goal.need = Math.max(1, Math.min(2000, Math.round(+o.g.need) || 50)); if (gt === "clear") goal.target = I.WOOD;
    const elems = {}; for (const k in o.e) { const id = +k; if (X.PALETTE.includes(id)) elems[id] = Math.max(1, Math.min(2000, Math.round(+o.e[k]) || 50)); }
    if (!Object.keys(elems).length) return null;
    const total = Object.values(elems).reduce((a, b) => a + b, 0);
    return { name: String(o.n || "Shared Puzzle").slice(0, 24), draw, goal, elems, star2: Math.round(total * 0.75), star3: Math.round(total * 0.45), hint: "Shared community puzzle." };
  } catch (e) { return null; }
}
let customIdx = -1;
function playCustom(c, kind) {
  if (!c) return;
  endGuest(); if (kind === "guest") beginGuest();
  if (customIdx < 0) { LEVELS.push(customLevelObj(c)); customIdx = LEVELS.length - 1; } else LEVELS[customIdx] = customLevelObj(c);
  session = { kind, custom: c }; closePanel();
  S.playerCells = new Set(); X.startLevel(customIdx); applyCos(); updatePlayExtras();
  xs.editorPlays++; xpersist();
}

/* sandbox challenges */
const CHALLENGES = [
  { id: "garden", icon: "🌱", name: "Pocket Garden", desc: "Grow 300 plant cells in the sandbox.", test: () => X.countType(I.PLANT) >= 300 },
  { id: "glass", icon: "🔷", name: "Glassblower", desc: "Turn 150 sand cells into glass with lava.", test: () => { let c = 0; for (let i = 0; i < X.N; i++) if (X.type[i] === I.STONE && X.aux[i] === 77) c++; return c >= 150; } },
  { id: "lake", icon: "💧", name: "Reservoir", desc: "Hold 4,000 water cells at once.", test: () => X.countType(I.WATER) >= 4000 },
  { id: "crystal", icon: "🔮", name: "Crystal Grotto", desc: "Grow 250 crystal cells.", test: () => X.countType(I.CRYSTAL) >= 250 },
  { id: "stone", icon: "🪨", name: "Stonewright", desc: "Cool lava into 200 stone cells.", test: () => { let c = 0; for (let i = 0; i < X.N; i++) if (X.type[i] === I.STONE && X.aux[i] !== 77 && X.aux[i] !== 55) c++; return c >= 200; } },
  { id: "fire", icon: "🔥", name: "Bonfire", desc: "Have 120 wood or plant cells burning at once.", test: () => { let c = 0; for (let i = 0; i < X.N; i++) if (X.aux[i] === 3 && (X.type[i] === I.WOOD || X.type[i] === I.PLANT)) c++; return c >= 120; } }
];
let activeChallenge = null;
function renderChallenges(body) {
  body.innerHTML = '<p class="jx-muted">Open-ended goals for the Alchemy Sandbox. Start one, experiment, and the challenge completes when its goal is met.</p><div class="jx-grid">' + CHALLENGES.map(c => '<button type="button" class="jx-card' + ((xs.challenges || {})[c.id] ? " sel" : "") + '" data-ch="' + c.id + '"><b>' + c.icon + " " + esc(c.name) + '</b><small>' + esc(c.desc) + ((xs.challenges || {})[c.id] ? " · ✓ done" : "") + "</small></button>").join("") + "</div>";
  $$("[data-ch]", body).forEach(b => b.addEventListener("click", () => { activeChallenge = CHALLENGES.find(c => c.id === b.dataset.ch); closePanel(); session = null; X.startSandbox(); applyCos(); updatePlayExtras(); X.toast(activeChallenge.icon + " " + activeChallenge.name + ": " + activeChallenge.desc); }));
}
setInterval(() => {
  if (!activeChallenge || S.mode !== "sandbox" || S.screen !== "play") return;
  try { if (activeChallenge.test()) { xs.challenges = xs.challenges || {}; const first = !xs.challenges[activeChallenge.id]; xs.challenges[activeChallenge.id] = 1; if (first) xs.sandboxDone = (xs.sandboxDone || 0) + 1; xpersist(); X.toast("✅ Challenge complete: " + activeChallenge.name); activeChallenge = null; checkAch(); } } catch (e) {}
}, 800);

function renderAch(body) {
  checkAch(true);
  const done = ACH.filter(a => xs.ach[a.id]).length;
  body.innerHTML = '<p><b>' + done + " / " + ACH.length + '</b> achievements unlocked</p><ul class="jx-list">' + ACH.map(a => '<li class="' + (xs.ach[a.id] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a.id] ? a.icon : "🔒") + "</span><span>" + esc(a.name) + "<small>" + esc(a.desc) + "</small></span></li>").join("") + "</ul>";
}
function renderCos(body) {
  const fu = friendUnlocked();
  body.innerHTML = '<p class="jx-muted">Cosmetic looks for the simulation view. Earn them by playing, or unlock the Friend Pack by inviting a friend.</p><div class="jx-grid">' + COSMETICS.map(c => {
    const unlocked = c.friend ? fu : true;
    return '<button type="button" class="jx-card' + (xs.cos === c.id ? " sel" : "") + (unlocked ? "" : " locked") + '" data-cos="' + c.id + '"><b>' + (unlocked ? "" : "🔒 ") + esc(c.name) + "</b><small>" + (c.friend ? "Friend Pack" : "Free") + "</small></button>";
  }).join("") + '</div><p class="jx-muted" id="jxFriendStatus">' + (fu ? "🎁 Friend Pack unlocked: 3 bonus looks" : "🎁 Friend Pack: invite a friend or redeem a friend code to unlock 3 bonus looks.") + "</p>";
  $$("[data-cos]", body).forEach(b => b.addEventListener("click", () => { const c = COSMETICS.find(q => q.id === b.dataset.cos); if (c.friend && !fu) { X.toast("Unlock the Friend Pack by inviting a friend."); return; } xs.cos = c.id; if (c.id !== "classic") xs.cosUsed = 1; xpersist(); applyCos(); checkAch(); renderPanel(); }));
}

/* ---------------- play screen extras: hint + share ---------------- */
function updatePlayExtras() {
  const tb = $("#toolBar"); if (!tb) return;
  let hb = $("#jxHintBtn");
  if (!hb) { hb = document.createElement("button"); hb.type = "button"; hb.className = "tool"; hb.id = "jxHintBtn"; hb.title = "Hint"; hb.textContent = "💡"; tb.insertBefore(hb, $("#runBtn")); hb.addEventListener("click", showLevelHint); }
  hb.hidden = S.mode !== "puzzle";
  const pt = $("#playTitle");
  if (pt && session && S.mode === "puzzle") { if (session.kind === "daily") pt.textContent = "📅 Daily · " + LEVELS[S.level].name; else if (session.kind === "custom" || session.kind === "guest") pt.textContent = "🛠 " + LEVELS[S.level].name; }
  if (pt && S.mode === "puzzle" && !session && S.level >= BASE_COUNT && S.level < BASE_COUNT + NEW.length) pt.textContent = (S.level + 1) + ". " + LEVELS[S.level].name;
}
function showLevelHint() {
  if (S.mode !== "puzzle") return;
  const lv = LEVELS[S.level]; xs.hints++; xpersist(); checkAch();
  const h = $("#hint"); h.textContent = "💡 " + lv.hint; h.hidden = false; clearTimeout(showLevelHint.t); showLevelHint.t = setTimeout(() => { h.hidden = true; }, 5000);
}

/* ---------------- win hook ---------------- */
const winDlg = $("#winDialog");
if (winDlg) new MutationObserver(() => { if (winDlg.open) onWin(); }).observe(winDlg, { attributes: true, attributeFilter: ["open"] });
function onWin() {
  const lv = LEVELS[S.level]; const used = X.usedCount();
  const stars = used <= lv.star3 ? 3 : used <= lv.star2 ? 2 : 1;
  if (session && session.kind === "daily") recordDaily(session.day, stars);
  if (session && (session.kind === "guest" || session.kind === "custom")) { endGuest(); if (session.kind === "guest") beginGuest(); }
  const nx = $("#winNext");
  if (session && session.kind !== "campaign") nx.hidden = true; else nx.hidden = S.level >= BASE_COUNT + NEW.length - 1 || S.level === customIdx;
  let extra = $("#jxWinExtra");
  if (!extra) { extra = document.createElement("div"); extra.id = "jxWinExtra"; extra.className = "jx-row"; extra.style.justifyContent = "center"; winDlg.querySelector(".modal-actions, .row") ? winDlg.querySelector(".modal-actions, .row").after(extra) : winDlg.appendChild(extra); }
  extra.innerHTML = '<button type="button" class="jx-btn" id="jxWinShare">👋 Challenge a friend</button>' + (session && session.kind !== "campaign" ? '<button type="button" class="jx-btn" id="jxWinBack">↩ Back to extras</button>' : "");
  $("#jxWinShare", extra).addEventListener("click", () => { if (window.JonidgeInvite) JonidgeInvite.openModal(); });
  const bk = $("#jxWinBack", extra); if (bk) bk.addEventListener("click", () => { winDlg.close(); const k = session.kind; session = null; endGuest(); X.showScreen("menu"); openPanel(k === "daily" ? "daily" : "editor"); });
  checkAch();
  if (window.JonidgeInvite && JonidgeInvite.maybePrompt) { try { JonidgeInvite.maybePrompt("Challenge a friend"); } catch (e) {} }
}
$("#winNext").addEventListener("click", () => { setTimeout(() => { if (S.level >= FREE && !X.isPro() && S.screen !== "play") { /* paywall already shown by base game */ } updatePlayExtras(); }, 0); }, true);

/* ---------------- level select headings & counters ---------------- */
function refreshCounters() {
  const solved = Object.keys(X.save.stars).filter(k => +k < BASE_COUNT + NEW.length).length;
  const cp = $("#campProgress"); if (cp) cp.textContent = solved + "/" + (BASE_COUNT + NEW.length) + " solved";
  const ls = $("#lvlStars"); if (ls) ls.textContent = "★ " + starsTotal() + "/" + (BASE_COUNT + NEW.length) * 3;
  const grid = $("#levelGrid");
  if (grid && !grid.dataset.jxWorlds) {
    grid.dataset.jxWorlds = "1";
  }
}
const lg = $("#levelGrid");
if (lg) new MutationObserver(() => { refreshCounters(); decorateGrid(); }).observe(lg, { childList: true });
function decorateGrid() {
  const grid = $("#levelGrid"); if (!grid) return;
  const btns = $$("button.lvl", grid);
  btns.forEach((b, i) => { if (i === customIdx) { b.querySelector("small").textContent = "Custom"; } });
}
const camp = $("#campProgress"); if (camp) new MutationObserver(() => { const want = Object.keys(X.save.stars).filter(k => +k < BASE_COUNT + NEW.length).length + "/" + (BASE_COUNT + NEW.length) + " solved"; if (camp.textContent !== want) camp.textContent = want; }).observe(camp, { childList: true, characterData: true, subtree: true });
refreshCounters();

/* menu */
function addMenu() {
  const col = $("#scrMenu .menu-col"); if (!col || $("#jxMenu")) return;
  const wrap = document.createElement("div"); wrap.className = "jx-menu"; wrap.id = "jxMenu";
  wrap.innerHTML = [["worlds", "🗺 Worlds"], ["daily", "📅 Daily"], ["editor", "🛠 Editor"], ["sandbox", "⚗ Challenges"], ["ach", "🏅 Awards"], ["cos", "🎨 Looks"]].map(([t, l]) => '<button type="button" class="btn" data-jx="' + t + '">' + l + "</button>").join("");
  const anchor = $("#menuPro"); col.insertBefore(wrap, anchor);
  $$("[data-jx]", wrap).forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
}
addMenu();
applyCos();
checkAch(true);

/* ---------------- share adapter ---------------- */
function sharePayload() {
  if (S.mode === "puzzle" && S.screen === "play") {
    if (session && (session.kind === "custom" || session.kind === "guest") && session.custom) return { label: "Puzzle · " + session.custom.name, data: { t: "custom", code: encodeCustom(session.custom) } };
    if (S.level !== customIdx && S.level < BASE_COUNT + NEW.length) return { label: "Level " + (S.level + 1) + " · " + LEVELS[S.level].name + (X.save.stars[S.level] ? " · beat " + X.save.stars[S.level] + "★" : ""), data: { t: "level", id: S.level, stars: X.save.stars[S.level] || 0 } };
  }
  const day = todayStr(); return { label: "Daily Puzzle · " + day, data: { t: "daily", day } };
}
function applyChallenge(p) {
  try {
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (d.t === "custom" && typeof d.code === "string") { const c = decodeCustom(d.code); if (!c) return false; playCustom(c, "guest"); return true; }
    if (d.t === "level") { const id = d.id; if (!Number.isInteger(id) || id < 0 || id >= BASE_COUNT + NEW.length) return false; beginGuest(); session = { kind: "guest" }; closePanel(); S.playerCells = new Set(); X.startLevel(id); applyCos(); updatePlayExtras(); return true; }
    if (d.t === "daily") { const day = typeof d.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.day) ? d.day : todayStr(); const i = hashStr("fluidforge-daily-" + day) % LEVELS.length; if (i === customIdx) return false; beginGuest(); session = { kind: "guest", day }; closePanel(); S.playerCells = new Set(); X.startLevel(i); applyCos(); updatePlayExtras(); return true; }
    return false;
  } catch (e) { return false; }
}
window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: ["Friend Ember look", "Friend Crystal look", "Friend Gold look"],
  onFriendPackUnlocked: () => { xpersist(); checkAch(); X.toast("🎁 Friend Pack unlocked: 3 bonus looks"); }
};

/* ---------------- verification helpers ---------------- */
function runSolution(i, maxSteps = 4000) {
  const s = SOLS[i]; if (!s) return { i, skip: true };
  endGuest(); session = null;
  X.startLevel(i); S.playerCells = new Set(); S.brush = s.brush;
  const run = (n) => { S.running = true; for (let k = 0; k < n; k++) { X.step(); S.simSteps++; const g = X.goalStatus(); if (g.done && S.simSteps > 30) return true; } S.running = false; return false; };
  S.simSteps = 0; S.basinTotal = X.countType(I.BASIN); S.ice0 = X.countType(I.ICE); S.wood0 = X.countType(I.WOOD);
  for (const op of s.sol) {
    if (op.sim) { if (run(op.sim)) return { i, name: LEVELS[i].name, solved: true, steps: S.simSteps, used: X.usedCount() }; continue; }
    const pts = op.line ? linePts(...op.line) : op.pts;
    for (const [x, y] of pts) { S.elem = op.e; S.tool = "draw"; X.paint(x, y); }
  }
  if (run(maxSteps)) return { i, name: LEVELS[i].name, solved: true, steps: S.simSteps, used: X.usedCount() };
  S.running = false;
  return { i, name: LEVELS[i].name, solved: false, goal: X.goalStatus().text, used: X.usedCount() };
}
window.FluidForgeExpand = {
  counts: () => ({ levels: BASE_COUNT + NEW.length, worlds: WORLDS.length, achievements: ACH.length, cosmetics: COSMETICS.filter(c => !c.friend).length, friendPack: COSMETICS.filter(c => c.friend).length, challenges: CHALLENGES.length }),
  verifyOne: (i) => runSolution(i), verifyAll: (trials = 1) => { const out = []; for (let i = BASE_COUNT; i < BASE_COUNT + NEW.length; i++) { let wins = 0, last = null; for (let t = 0; t < trials; t++) { last = runSolution(i); if (last.solved) wins++; } out.push(Object.assign({}, last, { wins, trials })); } return out; },
  solutions: () => SOLS,
  decodeCustom, encodeCustom,
  level: (i) => LEVELS[i]
};
})();
