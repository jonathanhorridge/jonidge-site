/* Sporeknit — economy core (shared by the browser game and tools/sim.js). No DOM access. */
(function (root) {
"use strict";

const VERSION = "1.0.0";

/* ---------------- generators (colonies) ---------------- */
// kind: fungus | moss | critter | glow | rain | root
const GENS = [
  { id: "puff",    name: "Puffball Tuft",      icon: "⚪", kind: "fungus",  cost: 15,    rate: 0.5,   g: 1.12, desc: "Little round puffballs that sigh out spores." },
  { id: "moss",    name: "Moss Cushion",       icon: "🟢", kind: "moss",    cost: 120,   rate: 2.2,   g: 1.13, desc: "Soft green cushions. Neighbours love moss." },
  { id: "ink",     name: "Inkcap Cluster",     icon: "🖋️", kind: "fungus",  cost: 1.1e3, rate: 9,     g: 1.13, desc: "Inky caps that drip dark, rich spores." },
  { id: "chant",   name: "Chanterelle Ring",   icon: "🎺", kind: "fungus",  cost: 1.1e4, rate: 38,    g: 1.14, desc: "Golden trumpets that fruit best in autumn." },
  { id: "fern",    name: "Dewdrop Fern",       icon: "🌿", kind: "moss",    cost: 1.2e5, rate: 160,   g: 1.14, desc: "Ferns that bead dew along every frond." },
  { id: "fly",     name: "Firefly Lantern",    icon: "✨", kind: "glow",    cost: 1.3e6, rate: 700,   g: 1.14, desc: "Fireflies that light up glowing neighbours." },
  { id: "hedge",   name: "Hedgehog Forager",   icon: "🦔", kind: "critter", cost: 1.5e7, rate: 3.1e3, g: 1.15, desc: "A snuffling helper carrying spores on its spines." },
  { id: "squ",     name: "Squirrel Cache",     icon: "🐿️", kind: "critter", cost: 1.8e8, rate: 1.4e4, g: 1.15, desc: "Buried nuts feed the mycelium all year." },
  { id: "barrel",  name: "Rain-Barrel Stump",  icon: "🪵", kind: "rain",    cost: 2.2e9, rate: 6.5e4, g: 1.15, desc: "A hollow stump that stores rain for dry spells." },
  { id: "runner",  name: "Mycelium Runner",    icon: "🕸️", kind: "root",    cost: 3e10,  rate: 3e5,   g: 1.15, desc: "Pale threads racing under the leaf litter." },
  { id: "glow",    name: "Glowcap Colony",     icon: "🍄", kind: "glow",    cost: 4.5e11,rate: 1.5e6, g: 1.15, desc: "Caps that shine teal after dusk." },
  { id: "choir",   name: "Toadstool Choir",    icon: "🎶", kind: "fungus",  cost: 7e12,  rate: 7.5e6, g: 1.16, desc: "Red caps that hum when the wind passes." },
  { id: "beetle",  name: "Beetle Gardener",    icon: "🪲", kind: "critter", cost: 1.2e14,rate: 4e7,   g: 1.16, desc: "Shiny beetles that prune and plant." },
  { id: "owl",     name: "Owl Hollow",         icon: "🦉", kind: "glow",    cost: 2.2e15,rate: 2.2e8, g: 1.16, desc: "A watchful owl keeping the night grove safe." },
  { id: "fairy",   name: "Fairy-Ring Circle",  icon: "⭕", kind: "fungus",  cost: 4.5e16,rate: 1.2e9, g: 1.16, desc: "A perfect circle of caps, old as the oak." },
  { id: "cellar",  name: "Root Cellar",        icon: "🏺", kind: "root",    cost: 1e18,  rate: 7e9,   g: 1.17, desc: "Cool stores of roots and sleeping spores." },
  { id: "shrine",  name: "Season Shrine",      icon: "🍂", kind: "root",    cost: 2.5e19,rate: 4.5e10,g: 1.17, desc: "Stones that remember every turning year." },
  { id: "oak",     name: "Elder Oak Heart",    icon: "🌳", kind: "root",    cost: 7e20,  rate: 3e11,  g: 1.17, desc: "The old oak whose roots knit the whole grove." }
];
const NG = GENS.length;
const KIND_SEASON = { moss: 0, critter: 1, fungus: 2, glow: 3, rain: -1, root: -1 };
const SEASONS = [
  { name: "Spring", icon: "🌱", text: "Moss and ferns flourish (+60%)." },
  { name: "Summer", icon: "☀️", text: "Critters are busy (+60%)." },
  { name: "Autumn", icon: "🍂", text: "Fruiting season for fungi (+70%)." },
  { name: "Winter", icon: "❄️", text: "Glowing life shines (+80%), others rest (−10%)." }
];
const SYMBIOSIS = [["chant", "oak"], ["fern", "moss"], ["ink", "beetle"], ["glow", "fly"], ["puff", "hedge"], ["choir", "fairy"], ["runner", "cellar"], ["squ", "shrine"]];

/* ---------------- upgrades (bought with spores, reset on Fruiting) ---------------- */
// effect kinds handled in multipliers()
const UPGRADES = [];
function U(id, name, cost, desc, eff, req) { UPGRADES.push({ id, name, cost, desc, eff, req: req || null }); }
U("t1", "Soft Puff", 25, "Tapping releases twice the spores.", { tap: 2 });
U("t2", "Twin Caps", 300, "Tapping releases twice the spores.", { tap: 2 }, { taps: 25 });
U("t3", "Spore Burst", 6e3, "Tapping releases three times the spores.", { tap: 3 }, { taps: 80 });
U("t4", "Thumb of Moss", 2e5, "Each tap also gathers 2% of your spores per second.", { tapSps: 0.02 }, { taps: 150 });
U("t5", "Dewy Fingers", 5e6, "Each tap also gathers a little dew.", { tapDew: 1 }, { dew: true });
U("t6", "Echo Puff", 4e8, "Tapping releases four times the spores.", { tap: 4 }, { taps: 300 });
U("t7", "Hollow Drum", 3e11, "Each tap also gathers 5% of your spores per second.", { tapSps: 0.05 }, { taps: 500 });
U("t8", "Spore Storm", 2e15, "Tapping releases five times the spores.", { tap: 5 }, { taps: 800 });
U("g1", "Rich Humus", 500, "All colonies produce twice as much.", { all: 2 });
U("g2", "Warm Soil", 4e4, "All colonies produce twice as much.", { all: 2 }, { gens: 15 });
U("g3", "Leaf Litter Blanket", 8e6, "All colonies produce twice as much.", { all: 2 }, { gens: 40 });
U("g4", "Grove Chorus", 2e9, "All colonies produce twice as much.", { all: 2 }, { gens: 70 });
U("g5", "Deep Loam", 6e11, "All colonies produce three times as much.", { all: 3 }, { gens: 100 });
U("g6", "Sunfleck Canopy", 3e14, "All colonies produce twice as much.", { all: 2 }, { gens: 130 });
U("g7", "Old Growth Calm", 2e17, "All colonies produce twice as much.", { all: 2 }, { gens: 160 });
U("g8", "Heartwood Hymn", 5e20, "All colonies produce three times as much.", { all: 3 }, { gens: 190 });
for (let i = 0; i < NG; i++) {
  const g = GENS[i];
  U("c" + i + "a", g.name + ": Rich Spores", g.cost * 12, g.name + " produces twice as much.", { gen: i, mult: 2 }, { genOwned: [i, 1] });
  U("c" + i + "b", g.name + ": Deep Roots", g.cost * 900, g.name + " produces three times as much.", { gen: i, mult: 3 }, { genOwned: [i, 10] });
}
U("c0c", "Puffball Tuft: Cloud Puff", 2e7, "Puffball Tufts produce four times as much.", { gen: 0, mult: 4 }, { genOwned: [0, 25] });
U("c1c", "Moss Cushion: Velvet Weave", 3e8, "Moss Cushions produce four times as much.", { gen: 1, mult: 4 }, { genOwned: [1, 25] });
U("c2c", "Inkcap Cluster: Midnight Ink", 4e9, "Inkcap Clusters produce four times as much.", { gen: 2, mult: 4 }, { genOwned: [2, 25] });
U("c3c", "Chanterelle Ring: Golden Horn", 6e10, "Chanterelle Rings produce four times as much.", { gen: 3, mult: 4 }, { genOwned: [3, 25] });
U("s1", "Spring Song", 3e4, "Spring bonuses are 50% stronger.", { seasonBoost: 0 }, { seasons: true });
U("s2", "Summer Hum", 3e5, "Summer bonuses are 50% stronger.", { seasonBoost: 1 }, { seasons: true });
U("s3", "Autumn Basket", 3e6, "Autumn bonuses are 50% stronger.", { seasonBoost: 2 }, { seasons: true });
U("s4", "Winter Lanterns", 3e7, "Winter no longer slows other colonies.", { winterWarm: true }, { seasons: true });
U("s5", "Turning Year", 5e9, "Every season change leaves a lasting +4% (up to 10 stacks) this run.", { yearStack: true }, { seasons: true });
U("r1", "Fuller Clouds", 2e4, "Clouds gather 40% faster.", { cloud: 1.4 }, { rain: true });
U("r2", "Long Drizzle", 4e5, "Rain showers last 50% longer.", { showerLen: 1.5 }, { rain: true });
U("r3", "Sweet Rain", 9e6, "Rain showers are twice as strong.", { showerPow: 2 }, { rain: true });
U("r4", "Puddle Mirrors", 7e8, "Rain-Barrel Stumps boost neighbours twice as much during showers.", { puddle: 2 }, { rain: true });
U("n1", "Tight Knit", 1.5e3, "Matching neighbours give 50% more bonus.", { same: 1.5 }, { grid: true });
U("n2", "Mossy Edges", 6e4, "Moss neighbours give twice the bonus.", { mossN: 2 }, { grid: true });
U("n3", "Good Neighbours", 2e6, "Symbiotic pairs give twice the bonus.", { sym: 2 }, { grid: true });
U("n4", "Corner Hollows", 8e7, "Colonies in corner plots gain +25%.", { corner: 0.25 }, { grid: true });
U("n5", "Firefly Paths", 3e9, "Firefly Lanterns boost glowing neighbours twice as much.", { flyN: 2 }, { grid: true });
U("n6", "Woven Canopy", 4e12, "All network bonuses are 50% stronger.", { netAll: 1.5 }, { grid: true });
U("d1", "Dew Well", 2e3, "Dew gathers twice as fast.", { dewRate: 2 }, { dew: true });
U("d2", "Dew Infusion", 1e6, "Dew boosts all production more strongly.", { dewPow: 2 }, { dew: true });
U("d3", "Fern Drip", 3e8, "Dewdrop Ferns gather four times as much dew.", { fernDew: 4 }, { dew: true });
U("o1", "Owl Watch", 5e5, "Offline progress is 25% more efficient.", { offEff: 0.25 }, { offline: true });
U("o2", "Root Sleep", 4e8, "Offline progress is 25% more efficient.", { offEff: 0.25 }, { offline: true });
U("k1", "Hedgehog Sweep", 2e6, "Hedgehogs puff the hollow 2 times per second.", { autoTap: 2 }, { critters: true });
U("k2", "Squirrel Planting", 5e10, "Squirrels puff the hollow 6 times per second.", { autoTap: 6 }, { critters: true });
U("a1", "Tidy Burrow", 1e9, "Unlocks auto-buy for colonies.", { autoBuy: true }, { gens: 60 });
U("a2", "Patient Owl", 1e11, "Unlocks auto-shower when clouds are full.", { autoRain: true }, { rain: true });

/* ---------------- milestones (persistent gameplay unlocks) ---------------- */
const MILESTONES = [
  { id: "dew",      name: "Dewdrops",        desc: "Moss gathers dew, a second resource that boosts production.", test: s => owned(s, 1) >= 1 },
  { id: "grid",     name: "Mycelium Network",desc: "Weave colonies onto a 3×3 network. Neighbours change output.", test: s => totalGens(s) >= 8 },
  { id: "seasons",  name: "Turning Seasons", desc: "Seasons cycle and favour different kinds of colony.", test: s => s.lifeSpores >= 2e4 },
  { id: "rain",     name: "Rain Showers",    desc: "Clouds fill up. Call a shower for a burst of growth.", test: s => s.lifeSpores >= 1.2e5 },
  { id: "grid4",    name: "Wider Network",   desc: "The network grows to 4×4 plots.", test: s => s.lifeSpores >= 3e6 },
  { id: "critters", name: "Forest Helpers",  desc: "Critters can puff the hollow for you.", test: s => owned(s, 6) >= 1 },
  { id: "fruit",    name: "The Great Fruiting", desc: "Let the grove fruit to gain Amber Rings.", test: s => pendingRings(s) >= 1 || s.fruitings > 0 },
  { id: "offline",  name: "Night Rest",      desc: "The grove keeps growing while you are away.", test: s => s.playTime >= 300 || s.fruitings > 0 },
  { id: "grid5",    name: "Elder Network",   desc: "The network grows to 5×5 plots.", test: s => s.fruitings >= 1 && s.lifeSpores >= 1e12 },
  { id: "roots",    name: "Deep Roots",      desc: "Sink the grove's rings into Deep Roots for Heartseeds.", test: s => s.fruitings >= 2 || s.roots > 0 }
];

/* ---------------- ring upgrades (Amber Rings) ---------------- */
const RING_UPS = [
  { id: "rm", name: "Ring Mycelium",   max: 20, base: 1,  g: 1.6, desc: "+25% spores per level." },
  { id: "rt", name: "Ring of Taps",    max: 10, base: 2,  g: 1.8, desc: "Taps ×2 per level." },
  { id: "rr", name: "Ring of Rain",    max: 8,  base: 3,  g: 2.0, desc: "Showers +25% stronger per level." },
  { id: "ro", name: "Ring of Rest",    max: 6,  base: 3,  g: 2.2, desc: "+2 h offline cap per level." },
  { id: "rd", name: "Ring of Dew",     max: 8,  base: 2,  g: 1.9, desc: "Dew boost +50% per level." },
  { id: "rs", name: "Ring of Seasons", max: 6,  base: 4,  g: 2.1, desc: "Season bonuses 20% stronger per level." },
  { id: "rn", name: "Ring of Weaving", max: 6,  base: 5,  g: 2.2, desc: "Network bonuses +15% per level." },
  { id: "rb", name: "Seed Stock",      max: 5,  base: 6,  g: 2.5, desc: "Start each Fruiting with 5 Puffball Tufts per level." }
];

/* ---------------- root perks (Heartseeds) ---------------- */
const ROOT_PERKS = [
  { id: "hp", name: "Heartwood Pulse", max: 10, base: 1, g: 1.7, desc: "+50% spores per level." },
  { id: "hr", name: "Ring Memory",     max: 5,  base: 2, g: 2.0, desc: "Amber Rings are 20% stronger per level." },
  { id: "hs", name: "Stored Sun",      max: 3,  base: 3, g: 2.4, desc: "Keep 10% of colonies through Fruiting per level." },
  { id: "ho", name: "Long Slumber",    max: 3,  base: 2, g: 2.2, desc: "+4 h offline cap per level." },
  { id: "hd", name: "Dew Reservoir",   max: 5,  base: 1, g: 1.8, desc: "Dew gathers twice as fast per level." },
  { id: "hn", name: "Ancient Weave",   max: 5,  base: 2, g: 1.9, desc: "Network bonuses +20% per level." },
  { id: "ha", name: "Amber Sap",       max: 5,  base: 3, g: 2.0, desc: "Gain 15% more Amber Rings per level." },
  { id: "hc", name: "Cloud Keeper",    max: 3,  base: 2, g: 2.0, desc: "Clouds gather 30% faster per level." }
];

/* ---------------- achievements ---------------- */
const ACH = [];
function A(id, name, desc, test) { ACH.push({ id, name, desc, test }); }
A("tap1", "First Puff", "Tap the hollow once.", s => s.taps >= 1);
A("tap100", "Busy Thumb", "Tap 100 times.", s => s.taps >= 100);
A("tap1000", "Hollow Drummer", "Tap 1,000 times.", s => s.taps >= 1000);
A("sp1k", "Pocketful", "Earn 1K spores in total.", s => s.lifeSpores >= 1e3);
A("sp1m", "Basketful", "Earn 1M spores in total.", s => s.lifeSpores >= 1e6);
A("sp1b", "Cartful", "Earn 1B spores in total.", s => s.lifeSpores >= 1e9);
A("sp1t", "Hillful", "Earn 1T spores in total.", s => s.lifeSpores >= 1e12);
A("sp1qa", "Forestful", "Earn 1Qa spores in total.", s => s.lifeSpores >= 1e15);
A("sp1sx", "Worldful", "Earn 1Sx spores in total.", s => s.lifeSpores >= 1e21);
A("gen1", "First Colony", "Grow your first colony.", s => totalGens(s) >= 1);
A("gen50", "Spreading Patch", "Own 50 colonies.", s => totalGens(s) >= 50);
A("gen200", "Busy Floor", "Own 200 colonies.", s => totalGens(s) >= 200);
A("gen500", "Sprawling Grove", "Own 500 colonies.", s => totalGens(s) >= 500);
A("allkinds", "Every Neighbour", "Own every kind of colony.", s => s.gens.every(n => n >= 1) || s.seenAll);
A("oak1", "Elder Roots", "Grow an Elder Oak Heart.", s => owned(s, 17) >= 1);
A("moss25", "Moss Carpet", "Own 25 Moss Cushions.", s => owned(s, 1) >= 25);
A("up10", "Curious Grower", "Buy 10 upgrades.", s => s.ups.length >= 10);
A("up30", "Grove Scholar", "Buy 30 upgrades.", s => s.ups.length >= 30);
A("upall", "Full Almanac", "Own 50 upgrades at once.", s => s.ups.length >= 50);
A("dew1", "First Dewdrop", "Unlock dew.", s => !!s.ms.dew);
A("dew1k", "Dew Pond", "Gather 1K dew in total.", s => s.lifeDew >= 1e3);
A("grid1", "First Thread", "Place a colony on the network.", s => s.plots.some(p => p >= 0));
A("gridfull", "Woven Floor", "Fill every open network plot.", s => gridFull(s));
A("net3", "Good Company", "Reach a ×3 network bonus on any colony.", s => bestNet(s) >= 3);
A("season4", "Full Year", "See all four seasons.", s => s.seasonsSeen >= 4);
A("season20", "Many Rings", "See 20 season changes.", s => s.seasonChanges >= 20);
A("rain1", "First Shower", "Call a rain shower.", s => s.rains >= 1);
A("rain25", "Rain Friend", "Call 25 rain showers.", s => s.rains >= 25);
A("fruit1", "First Fruiting", "Complete the Great Fruiting.", s => s.fruitings >= 1);
A("fruit5", "Ring Bearer", "Fruit 5 times.", s => s.fruitings >= 5);
A("fruit15", "Grove Elder", "Fruit 15 times.", s => s.fruitings >= 15);
A("rings50", "Amber Hoard", "Hold 50 Amber Rings at once.", s => s.rings >= 50);
A("root1", "Deep Roots", "Reach the Deep Roots.", s => s.roots >= 1);
A("root5", "Heartseed Grove", "Reach the Deep Roots 5 times.", s => s.roots >= 5);
A("heart25", "Old Heartwood", "Earn 25 Heartseeds in total.", s => s.lifeHearts >= 25);
A("off1", "Welcome Back", "Return to offline progress.", s => s.offlineReturns >= 1);
A("auto1", "Helping Paws", "Unlock a critter helper.", s => has(s, "k1"));
A("msall", "Grove Keeper", "Unlock every milestone.", s => MILESTONES.every(m => s.ms[m.id]));
A("play1h", "Cozy Hour", "Spend 1 hour in the grove.", s => s.playTime >= 3600);
A("friend", "Forest Friends", "Unlock the Friend Pack.", s => !!s.friend);

/* ---------------- helpers ---------------- */
function owned(s, i) { return s.gens[i] || 0; }
function totalGens(s) { return s.gens.reduce((a, b) => a + b, 0); }
function has(s, id) { return s.ups.indexOf(id) >= 0; }
function gridSize(s) { return s.ms.grid5 ? 5 : s.ms.grid4 ? 4 : 3; }
function openPlots(s) { const n = gridSize(s); const out = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out.push(y * 5 + x); return out; }
function gridFull(s) { if (!s.ms.grid) return false; return openPlots(s).every(i => s.plots[i] >= 0); }

function fresh() {
  return {
    v: 1, spores: 0, dew: 0, gens: new Array(NG).fill(0), ups: [],
    plots: new Array(25).fill(-1),
    seasonT: 0, seasonsSeen: 1, seasonChanges: 0, yearStacks: 0,
    cloud: 0, shower: 0, rains: 0,
    rings: 0, ringBank: 0, ringLv: {}, hearts: 0, rootLv: {}, lifeHearts: 0,
    fruitings: 0, roots: 0,
    runSpores: 0, lifeSpores: 0, lifeDew: 0,
    taps: 0, playTime: 0, offlineReturns: 0,
    ms: {}, ach: [], seenAll: false, friend: false,
    boost: 0, lastSeen: Date.now(),
    settings: { sound: true, notation: "short", motion: true, autoBuy: false, autoRain: false, buy: 1 },
    pro: false, tutorial: 0, stats: { bestSps: 0 }
  };
}

/* ---------------- costs ---------------- */
function genCost(s, i, n) {
  const g = GENS[i], k = s.gens[i];
  if (n === 1) return g.cost * Math.pow(g.g, k);
  return g.cost * Math.pow(g.g, k) * (Math.pow(g.g, n) - 1) / (g.g - 1);
}
function genMax(s, i) {
  const g = GENS[i], k = s.gens[i];
  const first = g.cost * Math.pow(g.g, k);
  if (s.spores < first) return 0;
  const n = Math.floor(Math.log(1 + s.spores * (g.g - 1) / first) / Math.log(g.g));
  return Math.max(0, n);
}
function genUnlocked(s, i) {
  if (i === 0) return true;
  if (s.gens[i] > 0 || s.gens[i - 1] > 0) return true;
  return s.spores >= GENS[i].cost * 0.25 || s.runSpores >= GENS[i].cost * 0.25;
}
function upCost(u) { return u.cost; }
function upAvailable(s, u) {
  if (has(s, u.id)) return false;
  const r = u.req; if (!r) return true;
  if (r.taps && s.taps < r.taps) return false;
  if (r.gens && totalGens(s) < r.gens) return false;
  if (r.genOwned && owned(s, r.genOwned[0]) < r.genOwned[1]) return false;
  if (r.dew && !s.ms.dew) return false;
  if (r.grid && !s.ms.grid) return false;
  if (r.seasons && !s.ms.seasons) return false;
  if (r.rain && !s.ms.rain) return false;
  if (r.offline && !s.ms.offline) return false;
  if (r.critters && !s.ms.critters) return false;
  return true;
}
function ringCost(s, u) { return Math.ceil(u.base * Math.pow(u.g, s.ringLv[u.id] || 0)); }
function rootCost(s, p) { return Math.ceil(p.base * Math.pow(p.g, s.rootLv[p.id] || 0)); }

/* ---------------- network ---------------- */
const IDX = {}; GENS.forEach((g, i) => IDX[g.id] = i);
const SYM = SYMBIOSIS.map(([a, b]) => [IDX[a], IDX[b]]);
function isSym(a, b) { return SYM.some(([x, y]) => (x === a && y === b) || (x === b && y === a)); }

function networkBonus(s) {
  const bonus = new Array(NG).fill(0), count = new Array(NG).fill(0);
  if (!s.ms.grid) return { mult: new Array(NG).fill(1), bonus };
  const n = gridSize(s);
  const same = 0.12 * (has(s, "n1") ? 1.5 : 1);
  const mossN = 0.10 * (has(s, "n2") ? 2 : 1);
  const flyN = 0.15 * (has(s, "n5") ? 2 : 1);
  const sym = 0.22 * (has(s, "n3") ? 2 : 1);
  const puddle = 0.25 * (has(s, "r4") ? 2 : 1);
  const netAll = (has(s, "n6") ? 1.5 : 1) * (1 + 0.15 * (s.ringLv.rn || 0)) * (1 + 0.2 * (s.rootLv.hn || 0));
  const shower = s.shower > 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const me = s.plots[y * 5 + x];
    if (me < 0) continue;
    count[me]++;
    let b = 0;
    const nb = [];
    if (x > 0) nb.push(s.plots[y * 5 + x - 1]);
    if (x < n - 1) nb.push(s.plots[y * 5 + x + 1]);
    if (y > 0) nb.push(s.plots[(y - 1) * 5 + x]);
    if (y < n - 1) nb.push(s.plots[(y + 1) * 5 + x]);
    for (const o of nb) {
      if (o < 0) continue;
      if (o === me) b += same;
      if (GENS[o].kind === "moss" && o !== me) b += mossN;
      if (GENS[o].id === "fly" && GENS[me].kind === "glow" && o !== me) b += flyN;
      if (isSym(o, me)) b += sym;
      if (GENS[o].id === "barrel" && shower && o !== me) b += puddle;
    }
    if (has(s, "n4") && (x === 0 || x === n - 1) && (y === 0 || y === n - 1)) b += 0.25;
    bonus[me] += b * netAll;
  }
  const mult = bonus.map((b, i) => count[i] ? 1 + b / Math.sqrt(count[i]) : 1);
  return { mult, bonus, count };
}
function bestNet(s) { return Math.max.apply(null, networkBonus(s).mult); }

/* ---------------- seasons & multipliers ---------------- */
const SEASON_LEN = 90;
function seasonIndex(s) { return Math.floor(s.seasonT / SEASON_LEN) % 4; }
function seasonProgress(s) { return (s.seasonT % SEASON_LEN) / SEASON_LEN; }

function multipliers(s) {
  const up = id => has(s, id);
  let all = 1;
  for (const u of UPGRADES) if (u.eff.all && up(u.id)) all *= u.eff.all;
  const ringPow = 1 + 0.2 * (s.rootLv.hr || 0);
  all *= 1 + 0.10 * s.rings * ringPow;
  all *= 1 + 0.5 * (s.rootLv.hp || 0);
  // achievements: +1% each
  all *= 1 + 0.01 * s.ach.length;
  // dew boost
  const dewPow = (up("d2") ? 2 : 1) * (1 + 0.5 * (s.ringLv.rd || 0));
  const dewBoost = 1 + Math.log10(1 + s.dew) * 0.25 * dewPow;
  all *= dewBoost;
  // year stacks
  if (up("s5")) all *= 1 + 0.04 * Math.min(10, s.yearStacks);
  // shower
  let shower = 1;
  if (s.shower > 0) {
    let p = 3 * (up("r3") ? 2 : 1) * (1 + 0.25 * (s.ringLv.rr || 0));
    shower = p;
  }
  const boost = s.boost > 0 ? 2 : 1;
  const friend = s.friend ? 1.05 : 1;
  all *= shower * boost * friend;

  const season = seasonIndex(s);
  const sBoost = (1 + 0.2 * (s.ringLv.rs || 0));
  const net = networkBonus(s).mult;
  const gen = [];
  for (let i = 0; i < NG; i++) {
    let m = all * net[i];
    for (const u of UPGRADES) if (u.eff.gen === i && up(u.id)) m *= u.eff.mult;
    const fav = KIND_SEASON[GENS[i].kind];
    if (s.ms.seasons) {
      if (fav === season) {
        let b = season === 2 ? 0.7 : season === 3 ? 0.8 : 0.6;
        if (up("s" + (season + 1)) && season < 3) b *= 1.5;
        m *= 1 + b * sBoost;
      } else if (season === 3 && fav !== 3 && !up("s4")) m *= 0.9;
    }
    gen.push(m);
  }
  let tap = 1;
  for (const u of UPGRADES) if (u.eff.tap && up(u.id)) tap *= u.eff.tap;
  tap *= Math.pow(2, s.ringLv.rt || 0);
  if (s.ms.seasons && season === 0) tap *= 1.25;
  let tapSps = 0;
  for (const u of UPGRADES) if (u.eff.tapSps && up(u.id)) tapSps += u.eff.tapSps;
  return { gen, tap, tapSps, all, dewBoost, shower, season };
}

function rates(s) {
  const m = multipliers(s);
  const per = [];
  let sps = 0;
  for (let i = 0; i < NG; i++) { const r = s.gens[i] * GENS[i].rate * m.gen[i]; per.push(r); sps += r; }
  let autoTap = 0;
  for (const u of UPGRADES) if (u.eff.autoTap && has(s, u.id)) autoTap += u.eff.autoTap;
  const tapValue = tapAmount(s, m);
  sps += autoTap * tapValue;
  let dew = 0;
  if (s.ms.dew) {
    dew = s.gens[1] * 0.02 + s.gens[4] * 0.08 * (has(s, "d3") ? 4 : 1) + s.gens[8] * 0.3;
    dew *= (has(s, "d1") ? 2 : 1) * Math.pow(2, s.rootLv.hd || 0);
    if (s.shower > 0) dew *= 3;
  }
  return { sps, per, dew, tapValue, autoTap, m };
}
function tapAmount(s, m) {
  m = m || multipliers(s);
  let base = 1;
  // taps scale gently with colonies so tapping stays a small but visible bonus early
  return base * m.tap * (s.boost > 0 ? 2 : 1) + m.tapSps * colonySps(s, m);
}
function colonySps(s, m) { let t = 0; for (let i = 0; i < NG; i++) t += s.gens[i] * GENS[i].rate * m.gen[i]; return t; }

/* ---------------- prestige ---------------- */
const FRUIT_BASE = 1.2e11;
function pendingRings(s) {
  if (s.runSpores < FRUIT_BASE) return 0;
  let r = Math.floor(Math.pow(s.runSpores / FRUIT_BASE, 0.5) * 3);
  r = Math.floor(r * (1 + 0.15 * (s.rootLv.ha || 0)));
  return Math.max(0, r);
}
function pendingHearts(s) {
  if (s.fruitings < 2 && s.roots === 0) return 0;
  const total = s.ringBank || 0;
  if (total < 10) return 0;
  return Math.floor(Math.pow(total / 10, 0.6) * 2);
}

function resetRun(s, keepFrac) {
  const keep = s.gens.map(n => Math.floor(n * keepFrac));
  s.spores = 0; s.dew = 0; s.gens = keep; s.ups = [];
  s.runSpores = 0; s.shower = 0; s.yearStacks = 0;
  s.gens[0] += 5 * (s.ringLv.rb || 0);
  // plots holding species with 0 colonies are cleared
  s.plots = s.plots.map(p => (p >= 0 && s.gens[p] > 0) ? p : -1);
}
function fruit(s) {
  const gain = pendingRings(s);
  if (gain < 1) return 0;
  s.rings += gain; s.ringBank = (s.ringBank || 0) + gain;
  s.fruitings++;
  resetRun(s, 0.1 * (s.rootLv.hs || 0));
  checkMilestones(s); checkAch(s);
  return gain;
}
function deepRoots(s) {
  const gain = pendingHearts(s);
  if (gain < 1) return 0;
  s.hearts += gain; s.lifeHearts += gain;
  s.roots++;
  s.rings = 0; s.ringBank = 0; s.ringLv = {};
  s.fruitings = Math.max(s.fruitings, 2);
  resetRun(s, 0);
  s.plots = new Array(25).fill(-1);
  checkMilestones(s); checkAch(s);
  return gain;
}

/* ---------------- actions ---------------- */
function gain(s, n) { if (!(n > 0)) return; s.spores += n; s.runSpores += n; s.lifeSpores += n; }
function tap(s) {
  const m = multipliers(s);
  const amt = tapAmount(s, m);
  gain(s, amt);
  s.taps++;
  if (has(s, "t5") && s.ms.dew) { const d = 0.05 * (1 + Math.log10(1 + s.lifeDew)); s.dew += d; s.lifeDew += d; }
  return amt;
}
function buyGen(s, i, mode) {
  let n = mode === "max" ? genMax(s, i) : (mode | 0) || 1;
  if (n <= 0) return 0;
  const c = genCost(s, i, n);
  if (s.spores < c) return 0;
  s.spores -= c; s.gens[i] += n;
  if (s.gens.every(x => x >= 1)) s.seenAll = true;
  return n;
}
function buyUp(s, id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || !upAvailable(s, u) || s.spores < u.cost) return false;
  s.spores -= u.cost; s.ups.push(id);
  return true;
}
function buyRing(s, id) {
  const u = RING_UPS.find(x => x.id === id); if (!u) return false;
  const lv = s.ringLv[id] || 0; if (lv >= u.max) return false;
  const c = ringCost(s, u); if (s.rings < c) return false;
  s.rings -= c; s.ringLv[id] = lv + 1; return true;
}
function buyRoot(s, id) {
  const p = ROOT_PERKS.find(x => x.id === id); if (!p) return false;
  const lv = s.rootLv[id] || 0; if (lv >= p.max) return false;
  const c = rootCost(s, p); if (s.hearts < c) return false;
  s.hearts -= c; s.rootLv[id] = lv + 1; return true;
}
function place(s, plot, gen) {
  if (!s.ms.grid) return false;
  if (openPlots(s).indexOf(plot) < 0) return false;
  if (gen >= 0 && !(s.gens[gen] > 0)) return false;
  s.plots[plot] = gen;
  return true;
}
function showerLen(s) { return 20 * (has(s, "r2") ? 1.5 : 1); }
function callRain(s) {
  if (!s.ms.rain || s.cloud < 1 || s.shower > 0) return false;
  s.cloud = 0; s.shower = showerLen(s); s.rains++;
  return true;
}
function autoWeave(s) {
  if (!s.ms.grid) return;
  const plots = openPlots(s);
  const ownedIdx = [];
  for (let i = 0; i < NG; i++) if (s.gens[i] > 0) ownedIdx.push(i);
  if (!ownedIdx.length) return;
  // rank by current contribution
  const r = rates(s);
  ownedIdx.sort((a, b) => r.per[b] - r.per[a]);
  const top = ownedIdx.slice(0, Math.max(2, Math.min(6, Math.ceil(plots.length / 3))));
  // include synergy helpers if owned
  for (const helper of [1, 5, 8]) if (s.gens[helper] > 0 && top.indexOf(helper) < 0 && top.length < plots.length) top.push(helper);
  // try several block layouts? simple: group same species in rows
  const n = gridSize(s);
  const order = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) order.push(y * 5 + (y % 2 ? n - 1 - x : x));
  const saved = s.plots.slice();
  let best = null, bestScore = -1;
  const evalScore = () => { const rr = rates(s); return rr.sps; };
  // layout A: contiguous blocks of each top species
  const per = Math.max(1, Math.floor(order.length / top.length));
  order.forEach((p, k) => { s.plots[p] = top[Math.min(top.length - 1, Math.floor(k / per))]; });
  bestScore = evalScore(); best = s.plots.slice();
  // layout B: checker of best + moss/firefly
  const a = top[0], b = top.find(x => x !== a && (GENS[x].kind === "moss" || GENS[x].id === "fly")) ?? top[1] ?? a;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) s.plots[y * 5 + x] = ((x + y) % 2 === 0) ? a : b;
  if (evalScore() > bestScore) { bestScore = evalScore(); best = s.plots.slice(); }
  // layout C: rows alternating best and second
  const c = top[1] ?? a;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) s.plots[y * 5 + x] = (y % 2 === 0) ? a : c;
  if (evalScore() > bestScore) { bestScore = evalScore(); best = s.plots.slice(); }
  // keep current if better
  s.plots = saved;
  if (evalScore() >= bestScore) return;
  s.plots = best;
}

/* ---------------- time ---------------- */
function tick(s, dt) {
  if (!(dt > 0)) return;
  const r = rates(s);
  gain(s, r.sps * dt);
  if (r.dew > 0) { s.dew += r.dew * dt; s.lifeDew += r.dew * dt; }
  s.playTime += dt;
  if (s.boost > 0) s.boost = Math.max(0, s.boost - dt);
  if (s.shower > 0) s.shower = Math.max(0, s.shower - dt);
  if (s.ms.seasons) {
    const before = Math.floor(s.seasonT / SEASON_LEN);
    s.seasonT += dt;
    const after = Math.floor(s.seasonT / SEASON_LEN);
    if (after > before) {
      s.seasonChanges += after - before;
      s.seasonsSeen = Math.min(4, s.seasonsSeen + (after - before));
      if (has(s, "s5")) s.yearStacks = Math.min(10, s.yearStacks + (after - before));
    }
  }
  if (s.ms.rain && s.shower <= 0) {
    const speed = (has(s, "r1") ? 1.4 : 1) * (1 + 0.3 * (s.rootLv.hc || 0));
    s.cloud = Math.min(1, s.cloud + dt * speed / 60);
    if (s.settings.autoRain && has(s, "a2") && s.cloud >= 1) callRain(s);
  }
  checkMilestones(s);
}
function checkMilestones(s) {
  const newly = [];
  for (const m of MILESTONES) if (!s.ms[m.id] && m.test(s)) { s.ms[m.id] = true; newly.push(m); }
  return newly;
}
function checkAch(s) {
  const newly = [];
  for (const a of ACH) if (s.ach.indexOf(a.id) < 0 && a.test(s)) { s.ach.push(a.id); newly.push(a); }
  return newly;
}

function offlineCap(s) {
  let h = 8 + 2 * (s.ringLv.ro || 0) + 4 * (s.rootLv.ho || 0);
  if (s.pro) h += 16;
  return h * 3600;
}
function offlineEff(s) {
  let e = 0.5;
  if (has(s, "o1")) e += 0.25;
  if (has(s, "o2")) e += 0.25;
  return Math.min(1, e);
}
function applyOffline(s, seconds) {
  const cap = offlineCap(s);
  const used = Math.min(seconds, cap);
  if (used < 60) return null;
  const before = s.spores, dewBefore = s.dew;
  const eff = offlineEff(s);
  // simulate in chunks so seasons/rain averages are roughly represented
  const step = 5;
  let left = used * eff;
  const rainAuto = s.settings.autoRain;
  while (left > 0) { const d = Math.min(step, left); tick(s, d); left -= d; }
  s.settings.autoRain = rainAuto;
  s.lastSeen = Date.now();
  const gainedSpores = s.spores - before, gainedDew = s.dew - dewBefore;
  if (gainedSpores > 0 || gainedDew > 0) s.offlineReturns++;
  checkAch(s);
  return { seconds, used, capped: seconds > cap, spores: gainedSpores, dew: gainedDew, eff };
}

/* ---------------- save ---------------- */
function sanitize(s) {
  const f = fresh();
  const out = Object.assign(f, s || {});
  out.gens = Array.isArray(out.gens) ? out.gens.slice(0, NG).map(n => Math.max(0, Math.floor(+n || 0))) : f.gens;
  while (out.gens.length < NG) out.gens.push(0);
  out.plots = Array.isArray(out.plots) ? out.plots.slice(0, 25).map(n => { n = Math.floor(+n); return n >= 0 && n < NG ? n : -1; }) : f.plots;
  while (out.plots.length < 25) out.plots.push(-1);
  out.ups = Array.isArray(out.ups) ? out.ups.filter(id => UPGRADES.some(u => u.id === id)) : [];
  out.ach = Array.isArray(out.ach) ? out.ach.filter(id => ACH.some(a => a.id === id)) : [];
  out.ms = out.ms && typeof out.ms === "object" ? out.ms : {};
  out.ringLv = out.ringLv && typeof out.ringLv === "object" ? out.ringLv : {};
  out.rootLv = out.rootLv && typeof out.rootLv === "object" ? out.rootLv : {};
  out.settings = Object.assign(f.settings, out.settings || {});
  for (const k of ["spores", "dew", "rings", "ringBank", "hearts", "runSpores", "lifeSpores", "lifeDew", "seasonT", "cloud", "shower", "playTime", "boost"]) {
    if (!isFinite(out[k]) || out[k] < 0) out[k] = 0;
  }
  return out;
}

/* ---------------- number formatting ---------------- */
const SHORT = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function fmt(n, mode) {
  if (Number.isNaN(n)) return "0";
  if (!isFinite(n)) return "∞";
  if (n < 0) return "-" + fmt(-n, mode);
  if (n < 1000) return n < 10 && n !== Math.floor(n) ? n.toFixed(1) : String(Math.floor(n));
  const e = Math.floor(Math.log10(n));
  if (mode === "sci") return (n / Math.pow(10, e)).toFixed(2) + "e" + e;
  const tier = Math.floor(e / 3);
  let suffix;
  if (tier < SHORT.length) suffix = SHORT[tier];
  else { const k = tier - SHORT.length; suffix = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + k % 26); }
  const m = n / Math.pow(10, tier * 3);
  return (m >= 100 ? m.toFixed(0) : m >= 10 ? m.toFixed(1) : m.toFixed(2)) + suffix;
}
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  if (h) return h + "h " + m + "m";
  if (m) return m + "m " + s + "s";
  return s + "s";
}

const api = {
  VERSION, GENS, UPGRADES, MILESTONES, RING_UPS, ROOT_PERKS, ACH, SEASONS, NG, SEASON_LEN,
  fresh, sanitize, genCost, genMax, genUnlocked, upAvailable, ringCost, rootCost,
  networkBonus, multipliers, rates, tap, buyGen, buyUp, buyRing, buyRoot, place, callRain, autoWeave,
  tick, checkMilestones, checkAch, fruit, deepRoots, pendingRings, pendingHearts,
  offlineCap, offlineEff, applyOffline, seasonIndex, seasonProgress, gridSize, openPlots, totalGens,
  fmt, fmtTime, has
};
root.Sporeknit = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
