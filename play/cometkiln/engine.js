/* Cometkiln — economy engine (shared by the browser UI and tools/sim.js). Jonidge. */
(function (root) {
  "use strict";

  var RES = ["ice", "dust", "alloy", "gleam"];
  var RES_NAME = { ice: "Ice", dust: "Dust", alloy: "Alloy", gleam: "Gleam" };
  var RES_ICON = { ice: "❄", dust: "✦", alloy: "▰", gleam: "◈" };

  /* ---------------- generators (18) ---------------- */
  var GENS = [
    { id: "drone",    name: "Tether Drone",     icon: "🛰", cost: { ice: 15 },    g: 1.21, prod: { ice: 0.5 },  desc: "Your first helper. Flies out on a tether and chips ice from passing comets." },
    { id: "scoop",    name: "Ice Scoop",        icon: "🥄", cost: { ice: 120 },   g: 1.22, prod: { ice: 3 },    desc: "A wide scoop that skims frost from comet tails." },
    { id: "sieve",    name: "Dust Sieve",       icon: "🕸", cost: { ice: 400 },   g: 1.22, prod: { dust: 0.6 }, desc: "Catches the fine dust comets leave behind.", unlock: { stat: "iceAll", n: 250 } },
    { id: "net",      name: "Catch Net",        icon: "🥅", cost: { ice: 1500, dust: 40 }, g: 1.22, prod: { ice: 8, dust: 1.2 }, desc: "A drifting net that snares small comets whole.", unlock: { stat: "dustAll", n: 30 } },
    { id: "smelter",  name: "Smelter",          icon: "🔥", cost: { ice: 3000, dust: 300 }, g: 1.23, prod: { alloy: 0.25 }, desc: "Melts dust and ice into bright alloy bars.", unlock: { stat: "dustAll", n: 150 } },
    { id: "cryo",     name: "Cryo Vat",         icon: "🧊", cost: { ice: 12000, dust: 900 }, g: 1.22, prod: { ice: 60 }, desc: "Keeps caught ice frozen solid so none boils away.", unlock: { gen: "smelter", n: 1 } },
    { id: "kiln",     name: "Dust Kiln",        icon: "🏺", cost: { dust: 4000, alloy: 60 }, g: 1.23, prod: { dust: 12, alloy: 0.6 }, desc: "Bakes comet dust into dense, useful grains.", unlock: { stat: "alloyAll", n: 20 } },
    { id: "ring",     name: "Orbit Ring",       icon: "🪐", cost: { alloy: 250, ice: 40000 }, g: 1.24, prod: { alloy: 2 }, global: 0.03, desc: "A ring of rails around the forge. Each ring adds +3% to all production.", unlock: { stat: "alloyAll", n: 120 } },
    { id: "sail",     name: "Solar Sail",       icon: "⛵", cost: { alloy: 900, dust: 20000 }, g: 1.23, prod: { ice: 150, dust: 25 }, charge: 1, desc: "Catches sunlight and slowly charges the sail battery.", unlock: { stat: "alloyAll", n: 400 } },
    { id: "drill",    name: "Core Drill",       icon: "⛏", cost: { alloy: 3000, ice: 250000 }, g: 1.23, prod: { gleam: 0.08, dust: 60 }, desc: "Bores into comet cores where rare elements hide.", unlock: { stat: "alloyAll", n: 1500 } },
    { id: "crucible", name: "Element Crucible", icon: "⚗", cost: { alloy: 12000, gleam: 15 }, g: 1.24, prod: { gleam: 0.4, alloy: 15 }, desc: "Separates rare elements from molten rock.", unlock: { stat: "gleamAll", n: 10 } },
    { id: "grav",     name: "Gravity Tether",   icon: "🌀", cost: { alloy: 40000, gleam: 60 }, g: 1.23, prod: { ice: 2500, dust: 400 }, desc: "Bends a comet's path so it circles the forge.", unlock: { gen: "crucible", n: 1 } },
    { id: "beacon",   name: "Shower Beacon",    icon: "📡", cost: { gleam: 250, alloy: 150000 }, g: 1.24, prod: { alloy: 60, gleam: 1.2 }, shower: 0.04, desc: "Calls comets closer. Each beacon makes comet showers come 4% sooner.", unlock: { stat: "showers", n: 1 } },
    { id: "scaffold", name: "Moon Scaffold",    icon: "🏗", cost: { gleam: 900, alloy: 600000 }, g: 1.24, prod: { alloy: 250, gleam: 4 }, moon: 0.02, desc: "Framework for a new moon. Each scaffold adds +2% forged moons.", unlock: { moons: 1 } },
    { id: "crane",    name: "Lunar Crane",      icon: "🏗", cost: { alloy: 3e6, gleam: 3000 }, g: 1.23, prod: { ice: 60000, dust: 9000 }, desc: "Lifts whole comet fragments into the forge.", unlock: { moons: 1 } },
    { id: "heart",    name: "Foundry Heart",    icon: "💠", cost: { gleam: 12000, alloy: 2e7 }, g: 1.25, prod: { alloy: 1500, gleam: 20 }, global: 0.05, desc: "The glowing core of the orbital forge. +5% all production each.", unlock: { moons: 3 } },
    { id: "rforge",   name: "Ring Foundry",     icon: "🏭", cost: { gleam: 60000, alloy: 1.5e8 }, g: 1.25, prod: { alloy: 9000, gleam: 90 }, desc: "A factory built along an orbit ring.", unlock: { moons: 5 } },
    { id: "loom",     name: "Star Loom",        icon: "🌟", cost: { gleam: 400000, alloy: 2e9 }, g: 1.25, prod: { ice: 4e6, dust: 6e5, alloy: 50000, gleam: 600 }, global: 0.08, desc: "Weaves starlight into matter. +8% all production each.", unlock: { seals: 1 } }
  ];
  var GEN = {}; GENS.forEach(function (g) { GEN[g.id] = g; });

  /* ---------------- upgrades (50) ---------------- */
  var UPS = [];
  function up(id, name, cost, req, desc, eff) { UPS.push({ id: id, name: name, cost: cost, req: req, desc: desc, eff: eff }); }
  // generator boosts (18)
  var GEN_UP_COST = {
    drone: { ice: 150 }, scoop: { ice: 1500 }, sieve: { ice: 4000, dust: 60 }, net: { dust: 400, ice: 12000 },
    smelter: { dust: 2500, alloy: 30 }, cryo: { dust: 6000, ice: 60000 }, kiln: { alloy: 500, dust: 30000 }, ring: { alloy: 2000 },
    sail: { alloy: 6000 }, drill: { alloy: 20000, gleam: 20 }, crucible: { alloy: 80000, gleam: 120 }, grav: { alloy: 250000, gleam: 400 },
    beacon: { gleam: 1500 }, scaffold: { gleam: 5000 }, crane: { alloy: 2e7, gleam: 15000 }, heart: { gleam: 60000 },
    rforge: { gleam: 300000 }, loom: { gleam: 2e6 }
  };
  GENS.forEach(function (g) {
    up("g_" + g.id, g.name + " Tuning", GEN_UP_COST[g.id], { gen: g.id, n: 10 }, g.name + "s produce twice as much.", { genMul: g.id, x: 2 });
  });
  // tap / catch (6)
  up("t_grip", "Firm Grip", { ice: 50 }, { stat: "catches", n: 5 }, "Caught comets give twice as much.", { tapMul: 2 });
  up("t_hook", "Barbed Hook", { ice: 600 }, { stat: "catches", n: 30 }, "Caught comets give three times as much.", { tapMul: 3 });
  up("t_twin", "Twin Tether", { ice: 8000, dust: 200 }, { stat: "catches", n: 80 }, "Caught comets give three times as much.", { tapMul: 3 });
  up("t_golden", "Golden Comets", { dust: 3000, alloy: 100 }, { flag: "dust" }, "Golden comets appear more often (1 in 8).", { golden: 0.125 });
  up("t_wide", "Wide Window", { ice: 20000, dust: 1500 }, { flag: "dust" }, "Comets stay in reach 40% longer.", { window: 1.4 });
  up("t_auto", "Auto-Catcher", { alloy: 1500, dust: 40000 }, { flag: "alloy" }, "Drones catch comets on their own when they are about to leave.", { auto: true });
  // global production (6)
  up("p_polish", "Polished Mirrors", { ice: 5000 }, { stat: "iceAll", n: 3000 }, "All production +25%.", { global: 0.25 });
  up("p_coolant", "Coolant Lines", { dust: 8000, alloy: 200 }, { flag: "alloy" }, "All production +25%.", { global: 0.25 });
  up("p_alloy", "Alloy Girders", { alloy: 5000 }, { stat: "alloyAll", n: 3000 }, "All production +50%.", { global: 0.5 });
  up("p_gleam", "Gleam Lenses", { gleam: 800 }, { stat: "gleamAll", n: 500 }, "All production +50%.", { global: 0.5 });
  up("p_harmony", "Orbital Harmony", { alloy: 2e6, gleam: 4000 }, { moons: 1 }, "All production +100%.", { global: 1 });
  up("p_chorus", "Star Chorus", { gleam: 1e6 }, { seals: 1 }, "All production +200%.", { global: 2 });
  // smelting (3)
  up("s_hot", "Hotter Furnace", { dust: 1500, alloy: 20 }, { gen: "smelter", n: 1 }, "Smelters, Dust Kilns and crucibles make twice as much alloy.", { alloyMul: 2 });
  up("s_mold", "Moon Molds", { alloy: 8000 }, { stat: "alloyAll", n: 5000 }, "Alloy production doubled.", { alloyMul: 2 });
  up("s_cast", "Continuous Casting", { alloy: 400000, gleam: 1000 }, { moons: 1 }, "Alloy production tripled.", { alloyMul: 3 });
  // orbit (4)
  up("o_rings", "Resonance Rings", { alloy: 3000 }, { flag: "orbit" }, "Orbit slot bonuses are 50% stronger.", { slotMul: 1.5 });
  up("o_outer", "Outer Ring", { alloy: 60000, gleam: 300 }, { flag: "orbit" }, "Unlocks 4 more orbit slots on an outer ring.", { outer: true });
  up("o_pair", "Paired Orbits", { alloy: 500000, gleam: 2000 }, { flag: "orbit" }, "Opposite matching modules give double alignment bonus.", { pair: 2 });
  up("o_cheap", "Light Fittings", { alloy: 15000 }, { flag: "orbit" }, "Orbit modules cost 40% less.", { fitCost: 0.6 });
  // sails (3)
  up("l_big", "Broad Sails", { alloy: 4000, dust: 60000 }, { gen: "sail", n: 1 }, "Sails charge twice as fast.", { chargeMul: 2 });
  up("l_store", "Sunstone Cells", { alloy: 30000 }, { gen: "sail", n: 3 }, "Sail flare is 50% stronger.", { flareMul: 1.5 });
  up("l_auto", "Auto-Unfurl", { gleam: 2000, alloy: 1e6 }, { moons: 1 }, "The sail battery releases its flare automatically when full.", { autoFlare: true });
  // showers (3)
  up("w_early", "Shower Charts", { alloy: 20000, gleam: 100 }, { flag: "shower" }, "Comet showers arrive 20% sooner.", { showerSoon: 0.8 });
  up("w_rich", "Rich Showers", { gleam: 1500 }, { flag: "shower" }, "Showers last 50% longer.", { showerLen: 1.5 });
  up("w_call", "Beacon Chorus", { gleam: 20000 }, { gen: "beacon", n: 1 }, "Comet showers arrive 25% sooner.", { showerSoon: 0.75 });
  // offline (2)
  up("f_sleep", "Night Shift", { dust: 10000, alloy: 300 }, { flag: "alloy" }, "Offline progress works at 75% efficiency (was 50%).", { offline: 0.75 });
  up("f_long", "Long Watch", { gleam: 5000 }, { moons: 1 }, "Offline progress works at 100% efficiency.", { offline: 1 });
  // prestige (3)
  up("m_mass", "Dense Cores", { gleam: 3000 }, { moons: 1 }, "Forged moons are worth 25% more.", { moonMul: 1.25 });
  up("m_tide", "Lunar Tides", { gleam: 50000 }, { moons: 2 }, "Each forged moon gives +2% more production.", { moonBonus: 0.02 });
  up("m_seal", "Bright Seals", { gleam: 5e6 }, { seals: 1 }, "Star seals are 25% stronger.", { sealMul: 1.25 });
  // rare (2)
  up("r_deep", "Deep Veins", { gleam: 300, alloy: 50000 }, { stat: "gleamAll", n: 100 }, "Gleam production doubled.", { gleamMul: 2 });
  up("r_pure", "Pure Crystals", { gleam: 100000 }, { moons: 3 }, "Gleam production tripled.", { gleamMul: 3 });
  var UP = {}; UPS.forEach(function (u) { UP[u.id] = u; });

  /* ---------------- orbit fittings ---------------- */
  var FITS = [
    { id: "sail",   name: "Sail Module",   icon: "⛵", desc: "+6% all production. +4% more for each neighbouring module of another kind." },
    { id: "kiln",   name: "Kiln Module",   icon: "🔥", desc: "+14% alloy." },
    { id: "magnet", name: "Magnet Module", icon: "🧲", desc: "+25% from caught comets, and ice +5%." },
    { id: "drill",  name: "Drill Module",  icon: "⛏", desc: "+18% gleam." },
    { id: "mirror", name: "Mirror Module", icon: "🪞", desc: "Boosts the module opposite it by 50%." }
  ];
  var FIT = {}; FITS.forEach(function (f) { FIT[f.id] = f; });
  var FIT_BASE = { alloy: 400 };
  var SLOTS = 12; // 0-3 inner, 4-7 middle, 8-11 outer (outer needs upgrade)

  /* ---------------- moon traits (prestige 1 shop) ---------------- */
  var TRAITS = [
    { id: "head",   name: "Head Start",      max: 5, base: 1, desc: "Start each forge with 5 Tether Drones per level." },
    { id: "cold",   name: "Cold Stores",     max: 5, base: 1, desc: "Ice production +20% per level." },
    { id: "dusty",  name: "Dust Memory",     max: 5, base: 1, desc: "Dust production +20% per level." },
    { id: "temper", name: "Tempered Alloy",  max: 5, base: 2, desc: "Alloy production +25% per level." },
    { id: "rare",   name: "Rare Seams",      max: 5, base: 2, desc: "Gleam production +25% per level." },
    { id: "hands",  name: "Steady Hands",    max: 5, base: 1, desc: "Caught comets give +50% per level." },
    { id: "rest",   name: "Long Rest",       max: 3, base: 3, desc: "Offline cap +2 hours per level." },
    { id: "slots",  name: "Extra Berth",     max: 1, base: 6, desc: "Orbit modules stay in place when you forge a moon." }
  ];
  function traitCost(t, lvl) { return Math.ceil(t.base * Math.pow(2.2, lvl)); }

  /* ---------------- star chart (prestige 2 shop) ---------------- */
  var STARS = [
    { id: "bright", name: "Bright Star",    max: 10, base: 1, desc: "All production +50% per level." },
    { id: "keep",   name: "Lasting Traits", max: 1,  base: 3, desc: "Keep your moon traits when you chart a system." },
    { id: "swift",  name: "Swift Comets",   max: 5,  base: 2, desc: "Comets arrive 10% more often per level." },
    { id: "cache",  name: "Star Cache",     max: 5,  base: 2, desc: "Start each forge with alloy and dust." },
    { id: "giant",  name: "Giant Moons",    max: 5,  base: 3, desc: "Forged moons +20% per level." }
  ];
  function starCost(s, lvl) { return Math.ceil(s.base * Math.pow(1.8, lvl)); }

  /* ---------------- achievements (40) ---------------- */
  var ACH = [];
  function ach(id, name, desc, test) { ACH.push({ id: id, name: name, desc: desc, test: test }); }
  ach("c1", "First Catch", "Catch your first comet.", function (s) { return s.stats.catches >= 1; });
  ach("c2", "Comet Wrangler", "Catch 100 comets.", function (s) { return s.stats.catches >= 100; });
  ach("c3", "Sky Sweeper", "Catch 1,000 comets.", function (s) { return s.stats.catches >= 1000; });
  ach("c4", "Golden Touch", "Catch 10 golden comets.", function (s) { return s.stats.golden >= 10; });
  ach("c5", "No Escape", "Catch 25 comets in a row without missing one.", function (s) { return s.stats.bestStreak >= 25; });
  ach("d1", "First Drone", "Buy a Tether Drone.", function (s) { return s.stats.gensBought >= 1; });
  ach("d2", "Drone Swarm", "Own 25 Tether Drones.", function (s) { return s.gens.drone >= 25; });
  ach("d3", "Busy Orbit", "Own 100 generators in total.", function (s) { return totalGens(s) >= 100; });
  ach("d4", "Foundry Fleet", "Own 400 generators in total.", function (s) { return totalGens(s) >= 400; });
  ach("d5", "Every Machine", "Own at least one of every generator.", function (s) { return GENS.every(function (g) { return s.gens[g.id] >= 1; }); });
  ach("i1", "Ice Bucket", "Gather 1,000 ice.", function (s) { return s.stats.iceAll >= 1000; });
  ach("i2", "Ice Moon", "Gather 1 million ice.", function (s) { return s.stats.iceAll >= 1e6; });
  ach("i3", "Frozen Sea", "Gather 1 billion ice.", function (s) { return s.stats.iceAll >= 1e9; });
  ach("u1", "Dusty Hands", "Gather 1,000 dust.", function (s) { return s.stats.dustAll >= 1000; });
  ach("u2", "Dust Cloud", "Gather 1 million dust.", function (s) { return s.stats.dustAll >= 1e6; });
  ach("a1", "First Bar", "Smelt your first alloy.", function (s) { return s.stats.alloyAll >= 1; });
  ach("a2", "Alloy Stockpile", "Smelt 1 million alloy.", function (s) { return s.stats.alloyAll >= 1e6; });
  ach("a3", "Alloy Ocean", "Smelt 1 billion alloy.", function (s) { return s.stats.alloyAll >= 1e9; });
  ach("g1", "Rare Find", "Find your first gleam.", function (s) { return s.stats.gleamAll >= 1; });
  ach("g2", "Gleam Hoard", "Find 100,000 gleam.", function (s) { return s.stats.gleamAll >= 1e5; });
  ach("o1", "In Orbit", "Place your first orbit module.", function (s) { return s.stats.placed >= 1; });
  ach("o2", "Full Ring", "Fill every open orbit slot.", function (s) { var n = openSlots(s); for (var i = 0; i < n; i++) if (!s.orbit[i]) return false; return n > 0 && s.flags.orbit; });
  ach("o3", "Alignment", "Have 2 aligned opposite pairs at once.", function (s) { return alignedPairs(s) >= 2; });
  ach("o4", "Resonance", "Have a sail module with 2 different neighbours.", function (s) { return bestResonance(s) >= 2; });
  ach("l1", "Full Sail", "Release a sail flare.", function (s) { return s.stats.flares >= 1; });
  ach("l2", "Solar Sailor", "Release 25 sail flares.", function (s) { return s.stats.flares >= 25; });
  ach("w1", "Shower Watcher", "See a comet shower.", function (s) { return s.stats.showers >= 1; });
  ach("w2", "Shower Chaser", "Catch 50 comets during showers.", function (s) { return s.stats.showerCatches >= 50; });
  ach("b1", "Upgrader", "Buy 10 upgrades.", function (s) { return Object.keys(s.ups).length >= 10; });
  ach("b2", "Engineer", "Buy 30 upgrades.", function (s) { return Object.keys(s.ups).length >= 30; });
  ach("m1", "Moon Maker", "Forge your first moon.", function (s) { return s.stats.forges >= 1; });
  ach("m2", "Moon Keeper", "Forge 5 moons in total.", function (s) { return s.moonsEver >= 5; });
  ach("m3", "Moon Belt", "Forge 50 moons in total.", function (s) { return s.moonsEver >= 50; });
  ach("m4", "Trait Buyer", "Buy 5 moon trait levels.", function (s) { return traitLevels(s) >= 5; });
  ach("s1", "System Charter", "Chart a star system.", function (s) { return s.stats.charts >= 1; });
  ach("s2", "Star Cartographer", "Earn 25 star seals in total.", function (s) { return s.sealsEver >= 25; });
  ach("f1", "Welcome Back", "Collect offline progress.", function (s) { return s.stats.offlineCollects >= 1; });
  ach("f2", "Night Owl", "Play for 1 hour in total.", function (s) { return s.stats.played >= 3600; });
  ach("p1", "Helping Hand", "Use a solar boost.", function (s) { return s.stats.boosts >= 1; });
  ach("p2", "Good Neighbour", "Unlock the Friend Pack.", function (s) { return !!s.friend; });

  /* ---------------- milestones (gameplay changes) ---------------- */
  var MILESTONES = [
    { id: "dust",   name: "Dust Sifting",   text: "Comets carry dust too. Dust Sieve unlocked." },
    { id: "alloy",  name: "Smelting",       text: "The Smelter turns dust into alloy, the metal of bigger machines." },
    { id: "orbit",  name: "Orbit Slots",    text: "Place modules in orbit slots. Neighbours and opposite pairs give bonuses." },
    { id: "gleam",  name: "Rare Elements",  text: "Core Drills find gleam, a rare element for advanced machines." },
    { id: "sail",   name: "Solar Sails",    text: "Sails charge a battery. Release a flare for a burst of production." },
    { id: "shower", name: "Comet Showers",  text: "Every so often a comet shower arrives: fast, rich comets." },
    { id: "moon",   name: "Moon Forging",   text: "Forge your alloy into a new moon for permanent bonuses and traits." },
    { id: "system", name: "Star Chart",     text: "Chart your moons into a star system for star seals." }
  ];

  var MOON_REQ = 600000;       // alloy earned this forge to forge the first moon
  var SYSTEM_REQ = 12;       // moons earned since last chart

  /* ---------------- state ---------------- */
  function freshRun() {
    var gens = {}; GENS.forEach(function (g) { gens[g.id] = 0; });
    return { res: { ice: 0, dust: 0, alloy: 0, gleam: 0 }, gens: gens, ups: {}, orbit: new Array(SLOTS).fill(null), fits: 0,
      runAlloy: 0, runGleam: 0, charge: 0, flare: 0, showerT: 0, showerIn: 150, cometIn: 1.2, cometLeft: 0, cometKind: "ice" };
  }
  function newState() {
    var s = freshRun();
    s.v = 1;
    s.moons = 0; s.moonsEver = 0; s.moonsSinceChart = 0; s.forgedMoons = 0;
    s.seals = 0; s.sealsEver = 0;
    s.traits = {}; s.stars = {};
    s.flags = {}; s.seen = {};
    s.ach = {};
    s.stats = { catches: 0, golden: 0, streak: 0, bestStreak: 0, gensBought: 0, iceAll: 0, dustAll: 0, alloyAll: 0, gleamAll: 0,
      placed: 0, flares: 0, showers: 0, showerCatches: 0, forges: 0, charts: 0, offlineCollects: 0, played: 0, boosts: 0, taps: 0 };
    s.settings = { sound: true, notation: "letters", motion: "auto", theme: "night" };
    s.tutorial = 0; s.pro = false; s.friend = false; s.boost = 0;
    s.lastSave = 0; s.created = 0;
    return s;
  }
  function totalGens(s) { var n = 0; for (var k in s.gens) n += s.gens[k]; return n; }
  function traitLevels(s) { var n = 0; for (var k in s.traits) n += s.traits[k]; return n; }
  function T(s, id) { return s.traits[id] || 0; }
  function S2(s, id) { return s.stars[id] || 0; }
  function has(s, id) { return !!s.ups[id]; }

  /* ---------------- unlocks ---------------- */
  function reqMet(s, r) {
    if (!r) return true;
    if (r.stat && !(s.stats[r.stat] >= r.n)) return false;
    if (r.gen && !(s.gens[r.gen] >= r.n)) return false;
    if (r.flag && !s.flags[r.flag]) return false;
    if (r.moons && !(s.moonsEver >= r.moons)) return false;
    if (r.seals && !(s.sealsEver >= r.seals)) return false;
    return true;
  }
  function genVisible(s, g) { return reqMet(s, g.unlock) || s.gens[g.id] > 0 || !!s.seen["gen_" + g.id]; }
  function upVisible(s, u) { return !!s.ups[u.id] || reqMet(s, u.req); }

  function refreshFlags(s) {
    var f = s.flags, st = s.stats;
    if (!f.dust && st.iceAll >= 250) f.dust = 1;
    if (!f.alloy && (st.dustAll >= 150 || s.gens.smelter > 0)) f.alloy = 1;
    if (!f.orbit && st.alloyAll >= 120) f.orbit = 1;
    if (!f.gleam && st.alloyAll >= 1500) f.gleam = 1;
    if (!f.sail && s.gens.sail > 0) f.sail = 1;
    if (!f.shower && (st.alloyAll >= 400 || st.showers > 0)) f.shower = 1;
    if (!f.moon && (s.runAlloy >= MOON_REQ * 0.4 || s.stats.forges > 0)) f.moon = 1;
    if (!f.system && (s.moonsEver >= 5 || s.stats.charts > 0)) f.system = 1;
    GENS.forEach(function (g) { if (reqMet(s, g.unlock)) s.seen["gen_" + g.id] = 1; });
  }

  /* ---------------- orbit ---------------- */
  function openSlots(s) { return has(s, "o_outer") ? 12 : 8; }
  function ringOf(i) { return Math.floor(i / 4); }
  function neighbours(i) { var r = ringOf(i) * 4, k = i % 4; return [r + (k + 3) % 4, r + (k + 1) % 4]; }
  function opposite(i) { var r = ringOf(i) * 4; return r + (i % 4 + 2) % 4; }
  function slotBonus(s) {
    var out = { all: 0, alloy: 0, gleam: 0, ice: 0, tap: 0 };
    if (!s.flags.orbit) return out;
    var n = openSlots(s), str = (has(s, "o_rings") ? 1.5 : 1) * (s.pro ? 1.1 : 1), pairMul = has(s, "o_pair") ? 2 : 1;
    var ringBonus = [1.25, 1, 1.15];
    for (var i = 0; i < n; i++) {
      var m = s.orbit[i]; if (!m) continue;
      var eff = ringBonus[ringOf(i)];
      var op = opposite(i);
      if (s.orbit[op] === "mirror" && m !== "mirror") eff *= 1.5;
      if (m === "sail") {
        var nb = neighbours(i), diff = 0;
        nb.forEach(function (j) { if (j < n && s.orbit[j] && s.orbit[j] !== "sail") diff++; });
        out.all += (0.06 + 0.04 * diff) * eff * str;
      } else if (m === "kiln") out.alloy += 0.14 * eff * str;
      else if (m === "magnet") { out.tap += 0.25 * eff * str; out.ice += 0.05 * eff * str; }
      else if (m === "drill") out.gleam += 0.18 * eff * str;
      else if (m === "mirror") out.all += 0.02 * eff * str;
      // alignment: opposite matching modules (count once per pair)
      if (m !== "mirror" && op > i && op < n && s.orbit[op] === m) out.all += 0.08 * pairMul * str;
    }
    return out;
  }
  function alignedPairs(s) {
    var n = openSlots(s), c = 0;
    for (var i = 0; i < n; i++) { var op = opposite(i); if (op > i && s.orbit[i] && s.orbit[i] !== "mirror" && s.orbit[op] === s.orbit[i]) c++; }
    return c;
  }
  function bestResonance(s) {
    var n = openSlots(s), best = 0;
    for (var i = 0; i < n; i++) if (s.orbit[i] === "sail") {
      var d = 0; neighbours(i).forEach(function (j) { if (j < n && s.orbit[j] && s.orbit[j] !== "sail") d++; });
      best = Math.max(best, d);
    }
    return best;
  }
  function fitCost(s) {
    var placed = s.orbit.filter(function (x) { return !!x; }).length;
    var c = FIT_BASE.alloy * Math.pow(1.6, placed);
    if (has(s, "o_cheap")) c *= 0.6;
    return { alloy: c };
  }

  /* ---------------- production ---------------- */
  function multipliers(s) {
    var m = { ice: 1, dust: 1, alloy: 1, gleam: 1, all: 1, tap: 1 };
    UPS.forEach(function (u) {
      if (!s.ups[u.id]) return;
      var e = u.eff;
      if (e.global) m.all *= 1 + e.global;
      if (e.tapMul) m.tap *= e.tapMul;
    });
    var moonBonus = 0.12 + (has(s, "m_tide") ? 0.03 : 0);
    m.all *= 1 + moonBonus * Math.log2(1 + s.forgedMoons) * 2;
    var sealPow = 0.5 * (has(s, "m_seal") ? 1.25 : 1);
    m.all *= 1 + sealPow * Math.log2(1 + s.sealsEver) * 1.5;
    m.all *= 1 + 0.5 * S2(s, "bright");
    m.ice *= 1 + 0.2 * T(s, "cold");
    m.dust *= 1 + 0.2 * T(s, "dusty");
    m.alloy *= 1 + 0.25 * T(s, "temper");
    m.gleam *= 1 + 0.25 * T(s, "rare");
    m.tap *= 1 + 0.5 * T(s, "hands");
    GENS.forEach(function (g) { if (g.global) m.all *= 1 + g.global * Math.pow(s.gens[g.id], 0.6); });
    var ob = slotBonus(s);
    m.all *= 1 + ob.all; m.alloy *= 1 + ob.alloy; m.gleam *= 1 + ob.gleam; m.ice *= 1 + ob.ice; m.tap *= 1 + ob.tap;
    if (s.flare > 0) m.all *= 1 + 1.0 * (has(s, "l_store") ? 1.5 : 1);
    if (s.showerT > 0) m.all *= 3;
    if (s.boost > 0) m.all *= 2;
    var achN = Object.keys(s.ach).length;
    m.all *= 1 + 0.01 * achN;
    return m;
  }
  function genMul(s, id) {
    var x = 1;
    if (s.ups["g_" + id]) x *= 2;
    return x;
  }
  function rates(s) {
    var m = multipliers(s);
    var r = { ice: 0, dust: 0, alloy: 0, gleam: 0 };
    GENS.forEach(function (g) {
      var n = s.gens[g.id]; if (!n) return;
      var gm = genMul(s, g.id);
      for (var k in g.prod) {
        var v = g.prod[k] * n * gm;
        if (k === "alloy" && (has(s, "s_hot") && (g.id === "smelter" || g.id === "kiln" || g.id === "crucible"))) v *= 2;
        r[k] += v;
      }
    });
    if (has(s, "s_mold")) r.alloy *= 2;
    if (has(s, "s_cast")) r.alloy *= 3;
    if (has(s, "r_deep")) r.gleam *= 2;
    if (has(s, "r_pure")) r.gleam *= 3;
    RES.forEach(function (k) { r[k] *= m[k] * m.all; });
    return r;
  }

  /* ---------------- costs & buying ---------------- */
  function genCost(s, id, count) {
    var g = GEN[id], owned = s.gens[id];
    count = count || 1;
    var out = {};
    for (var k in g.cost) out[k] = g.cost[k] * Math.pow(g.g, owned) * (Math.pow(g.g, count) - 1) / (g.g - 1);
    return out;
  }
  function canAfford(s, cost) { for (var k in cost) if (!(s.res[k] >= cost[k])) return false; return true; }
  function pay(s, cost) { for (var k in cost) s.res[k] -= cost[k]; }
  function maxAffordable(s, id) {
    var g = GEN[id], owned = s.gens[id], best = Infinity;
    for (var k in g.cost) {
      var next = g.cost[k] * Math.pow(g.g, owned);
      var n = Math.floor(Math.log(1 + (s.res[k] * (g.g - 1)) / next) / Math.log(g.g) + 1e-9);
      best = Math.min(best, Math.max(0, n));
    }
    // guard rounding
    while (best > 0 && !canAfford(s, genCost(s, id, best))) best--;
    if (canAfford(s, genCost(s, id, best + 1))) best++;
    return best === Infinity ? 0 : best;
  }
  function buyGen(s, id, mode) {
    var g = GEN[id]; if (!g || !genVisible(s, g)) return 0;
    var n = mode === "max" ? maxAffordable(s, id) : Math.max(1, mode | 0);
    if (n <= 0) return 0;
    var c = genCost(s, id, n);
    if (!canAfford(s, c)) return 0;
    pay(s, c); s.gens[id] += n; s.stats.gensBought += n;
    refreshFlags(s);
    return n;
  }
  function buyUp(s, id) {
    var u = UP[id]; if (!u || s.ups[id] || !reqMet(s, u.req)) return false;
    if (!canAfford(s, u.cost)) return false;
    pay(s, u.cost); s.ups[id] = 1; return true;
  }
  function buyFit(s, kind) {
    if (!s.flags.orbit || !FIT[kind]) return false;
    var n = openSlots(s), slot = -1;
    for (var i = 0; i < n; i++) if (!s.orbit[i]) { slot = i; break; }
    if (slot < 0) return false;
    var c = fitCost(s); if (!canAfford(s, c)) return false;
    pay(s, c); s.orbit[slot] = kind; s.stats.placed++; s.fits++;
    return slot;
  }
  function placeFit(s, slot, kind) {
    if (!s.flags.orbit || slot < 0 || slot >= openSlots(s) || !FIT[kind]) return false;
    if (s.orbit[slot]) return false;
    var c = fitCost(s); if (!canAfford(s, c)) return false;
    pay(s, c); s.orbit[slot] = kind; s.stats.placed++; s.fits++;
    return true;
  }
  function removeFit(s, slot) {
    if (!s.orbit[slot]) return false;
    s.orbit[slot] = null; return true; // removed modules are scrapped (no refund) to keep placement a choice
  }
  function moveFit(s, from, to) {
    if (from === to || !s.orbit[from] || s.orbit[to] || to >= openSlots(s) || to < 0) return false;
    s.orbit[to] = s.orbit[from]; s.orbit[from] = null; return true;
  }

  /* ---------------- comets ---------------- */
  function cometInterval(s) {
    var base = 2.6;
    if (s.showerT > 0) base = 0.55;
    base *= Math.pow(0.9, S2(s, "swift"));
    return base;
  }
  function cometWindow(s) { return (s.showerT > 0 ? 2.2 : 3.2) * (has(s, "t_wide") ? 1.4 : 1); }
  function goldenChance(s) { return has(s, "t_golden") ? 0.125 : 0.05; }
  function spawnComet(s, rng) {
    var r = rng();
    var kind = "ice";
    if (s.flags.gleam && r < 0.08) kind = "gleam";
    else if (s.flags.dust && r < 0.38) kind = "dust";
    if (rng() < goldenChance(s)) kind = "golden";
    s.cometKind = kind;
    s.cometLeft = cometWindow(s);
    s.cometMax = s.cometLeft;
  }
  function catchValue(s) {
    var m = multipliers(s);
    var rt = rates(s);
    var base = { ice: 2 + 0.02 * 0, dust: 0, alloy: 0, gleam: 0 };
    // early flat reward, grows slowly with upgrades only
    var tap = 2 * m.tap;
    var out = { ice: tap, dust: 0, alloy: 0, gleam: 0 };
    var kind = s.cometKind;
    if (kind === "dust") { out.ice = tap * 0.5; out.dust = tap * 0.35 * m.dust; }
    if (kind === "gleam") { out.ice = tap * 0.5; out.gleam = Math.max(0.2, tap * 0.02) * m.gleam; }
    if (kind === "golden") { out.ice = tap * 8; out.dust = s.flags.dust ? tap * 2 * m.dust : 0; out.alloy = s.flags.alloy ? tap * 0.5 * m.alloy : 0; }
    if (s.showerT > 0) { out.ice *= 2; out.dust *= 2; out.gleam *= 2; }
    // late game: caught comets also carry a few seconds of current production so catching stays a pleasant bonus, never the main engine
    out.ice += rt.ice * 0.6; out.dust += rt.dust * 0.6; out.alloy += rt.alloy * 0.3; out.gleam += rt.gleam * 0.3;
    return out;
  }
  function gain(s, got) {
    RES.forEach(function (k) {
      var v = got[k] || 0; if (!v) return;
      s.res[k] += v;
      s.stats[k + "All"] += v;
      if (k === "alloy") s.runAlloy += v;
      if (k === "gleam") s.runGleam += v;
    });
  }
  function catchComet(s, rng) {
    if (!(s.cometLeft > 0)) return null;
    var got = catchValue(s);
    gain(s, got);
    s.stats.catches++; s.stats.streak++;
    if (s.stats.streak > s.stats.bestStreak) s.stats.bestStreak = s.stats.streak;
    if (s.cometKind === "golden") s.stats.golden++;
    if (s.showerT > 0) s.stats.showerCatches++;
    var kind = s.cometKind;
    s.cometLeft = 0;
    s.cometIn = cometInterval(s) * (0.7 + 0.6 * rng());
    refreshFlags(s);
    return { got: got, kind: kind };
  }

  /* ---------------- sails, showers ---------------- */
  function flareReady(s) { return s.flags.sail && s.charge >= 100; }
  function releaseFlare(s) {
    if (!flareReady(s)) return false;
    s.charge = 0; s.flare = 20; s.stats.flares++; return true;
  }
  function showerInterval(s) {
    var t = 150;
    if (has(s, "w_early")) t *= 0.8;
    if (has(s, "w_call")) t *= 0.75;
    t *= Math.pow(0.96, s.gens.beacon);
    return Math.max(45, t);
  }
  function showerLength(s) { return 15 * (has(s, "w_rich") ? 1.5 : 1); }

  /* ---------------- tick ---------------- */
  function tick(s, dt, rng) {
    rng = rng || Math.random;
    var r = rates(s);
    var got = {}; RES.forEach(function (k) { got[k] = r[k] * dt; });
    gain(s, got);
    s.stats.played += dt;
    if (s.boost > 0) s.boost = Math.max(0, s.boost - dt);
    if (s.flare > 0) s.flare = Math.max(0, s.flare - dt);
    if (s.gens.sail > 0) {
      var cs = 2.2 * Math.pow(s.gens.sail, 0.5) * (has(s, "l_big") ? 2 : 1);
      s.charge = Math.min(100, s.charge + cs * dt);
      if (s.charge >= 100 && has(s, "l_auto")) releaseFlare(s);
    }
    if (s.flags.shower) {
      if (s.showerT > 0) s.showerT = Math.max(0, s.showerT - dt);
      else {
        s.showerIn -= dt;
        if (s.showerIn <= 0) { s.showerT = showerLength(s); s.showerIn = showerInterval(s); s.stats.showers++; }
      }
    }
    // comets
    if (s.cometLeft > 0) {
      s.cometLeft -= dt;
      if (s.cometLeft <= 0.35 && has(s, "t_auto") && s.gens.drone > 0) catchComet(s, rng);
      else if (s.cometLeft <= 0) { s.cometLeft = 0; s.stats.streak = 0; s.cometIn = cometInterval(s) * (0.7 + 0.6 * rng()); }
    } else {
      s.cometIn -= dt;
      if (s.cometIn <= 0) spawnComet(s, rng);
    }
    refreshFlags(s);
  }

  /* ---------------- prestige 1: forge a moon ---------------- */
  function moonGain(s) {
    if (s.runAlloy < MOON_REQ) return 0;
    var g = Math.floor(Math.pow(s.runAlloy / MOON_REQ, 0.4));
    g *= 1 + 0.02 * s.gens.scaffold;
    if (has(s, "m_mass")) g *= 1.25;
    g *= 1 + 0.2 * S2(s, "giant");
    return Math.floor(g);
  }
  function startRun(s) {
    var keepOrbit = T(s, "slots") > 0 ? s.orbit.slice() : null;
    var f = freshRun();
    for (var k in f) s[k] = f[k];
    if (keepOrbit) s.orbit = keepOrbit;
    s.gens.drone = Math.max(s.stats.forges > 0 ? 1 : 0, 5 * T(s, "head"));
    var cache = S2(s, "cache");
    if (cache) { s.res.alloy = 200 * Math.pow(10, cache - 1); s.res.dust = 2000 * Math.pow(10, cache - 1); s.res.ice = 5000 * Math.pow(10, cache - 1); }
    s.showerIn = 120;
  }
  function forgeMoon(s) {
    var g = moonGain(s); if (g < 1) return 0;
    s.moons += g; s.moonsEver += g; s.moonsSinceChart += g; s.forgedMoons += g;
    s.stats.forges++;
    startRun(s);
    refreshFlags(s);
    return g;
  }
  function buyTrait(s, id) {
    var t = TRAITS.filter(function (x) { return x.id === id; })[0]; if (!t) return false;
    var lvl = T(s, id); if (lvl >= t.max) return false;
    var c = traitCost(t, lvl); if (s.moons < c) return false;
    s.moons -= c; s.traits[id] = lvl + 1;
    if (id === "head" && s.gens.drone < 5 * (lvl + 1) && s.stats.forges > 0) s.gens.drone = 5 * (lvl + 1);
    return true;
  }

  /* ---------------- prestige 2: chart a system ---------------- */
  function sealGain(s) {
    var req = SYSTEM_REQ * (1 + s.stats.charts);
    if (s.moonsSinceChart < req) return 0;
    return Math.floor(Math.pow(s.moonsSinceChart / 3, 0.6));
  }
  function chartSystem(s) {
    var g = sealGain(s); if (g < 1) return 0;
    s.seals += g; s.sealsEver += g; s.stats.charts++;
    s.moons = 0; s.moonsSinceChart = 0; s.forgedMoons = 0;
    if (!S2(s, "keep")) s.traits = {};
    s.orbit = new Array(SLOTS).fill(null);
    startRun(s);
    s.flags = {}; s.seen = {};
    refreshFlags(s);
    return g;
  }
  function buyStar(s, id) {
    var t = STARS.filter(function (x) { return x.id === id; })[0]; if (!t) return false;
    var lvl = S2(s, id); if (lvl >= t.max) return false;
    var c = starCost(t, lvl); if (s.seals < c) return false;
    s.seals -= c; s.stars[id] = lvl + 1; return true;
  }

  /* ---------------- offline ---------------- */
  function offlineCap(s) { return (4 + 2 * T(s, "rest") + (s.pro ? 8 : 0)) * 3600; }
  function offlineEff(s) { return has(s, "f_long") ? 1 : has(s, "f_sleep") ? 0.75 : 0.5; }
  function offline(s, seconds) {
    var cap = offlineCap(s);
    var used = Math.min(Math.max(0, seconds), cap);
    if (used < 60) return null;
    var r = rates(s), eff = offlineEff(s), got = {};
    RES.forEach(function (k) { got[k] = r[k] * used * eff; });
    gain(s, got);
    s.stats.offlineCollects++;
    refreshFlags(s);
    return { seconds: seconds, used: used, capped: seconds > cap, eff: eff, got: got };
  }

  /* ---------------- achievements ---------------- */
  function checkAch(s) {
    var got = [];
    ACH.forEach(function (a) { if (!s.ach[a.id]) { var ok = false; try { ok = a.test(s); } catch (e) {} if (ok) { s.ach[a.id] = 1; got.push(a); } } });
    return got;
  }

  /* ---------------- save ---------------- */
  function sanitize(s) {
    var d = newState();
    if (!s || typeof s !== "object") return d;
    var out = Object.assign(d, s);
    out.res = Object.assign({ ice: 0, dust: 0, alloy: 0, gleam: 0 }, s.res || {});
    out.gens = Object.assign(d.gens, s.gens || {});
    out.stats = Object.assign(d.stats, s.stats || {});
    out.settings = Object.assign(d.settings, s.settings || {});
    out.ups = s.ups || {}; out.flags = s.flags || {}; out.seen = s.seen || {}; out.ach = s.ach || {};
    out.traits = s.traits || {}; out.stars = s.stars || {};
    if (!Array.isArray(out.orbit) || out.orbit.length !== SLOTS) out.orbit = new Array(SLOTS).fill(null);
    RES.forEach(function (k) { if (!isFinite(out.res[k]) || out.res[k] < 0) out.res[k] = 0; });
    return out;
  }

  /* ---------------- formatting ---------------- */
  var UNITS = ["", "K", "M", "B", "T"];
  function format(n, mode) {
    if (n === Infinity) return "∞";
    if (!isFinite(n)) return "0";
    if (n < 0) return "-" + format(-n, mode);
    if (n < 1000) {
      if (n < 10 && Math.abs(n - Math.round(n)) > 0.049) return n.toFixed(1);
      return Math.floor(n).toString();
    }
    var exp = Math.floor(Math.log10(n) + 1e-9);
    if (mode === "sci") { var m = n / Math.pow(10, exp); if (m >= 9.995) { m /= 10; exp++; } return m.toFixed(2) + "e" + exp; }
    var tier = Math.floor(exp / 3);
    var v = n / Math.pow(10, tier * 3);
    if (v >= 999.5) { tier++; v /= 1000; }
    var suf;
    if (tier < UNITS.length) suf = UNITS[tier];
    else if (mode === "sci") suf = "";
    else {
      var i = tier - UNITS.length;
      var a = Math.floor(i / 26), b = i % 26;
      suf = a < 26 ? String.fromCharCode(97 + a) + String.fromCharCode(97 + b) : "e" + (tier * 3);
    }
    var str = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
    return str + suf;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return h + "h " + m + "m";
    if (m) return m + "m " + s + "s";
    return s + "s";
  }

  var api = {
    RES: RES, RES_NAME: RES_NAME, RES_ICON: RES_ICON, GENS: GENS, GEN: GEN, UPS: UPS, UP: UP, FITS: FITS, FIT: FIT,
    TRAITS: TRAITS, STARS: STARS, ACH: ACH, MILESTONES: MILESTONES, SLOTS: SLOTS, MOON_REQ: MOON_REQ, SYSTEM_REQ: SYSTEM_REQ,
    newState: newState, sanitize: sanitize, tick: tick, rates: rates, multipliers: multipliers, catchComet: catchComet, catchValue: catchValue,
    buyGen: buyGen, buyUp: buyUp, genCost: genCost, maxAffordable: maxAffordable, canAfford: canAfford, genVisible: genVisible, upVisible: upVisible,
    buyFit: buyFit, placeFit: placeFit, removeFit: removeFit, moveFit: moveFit, fitCost: fitCost, openSlots: openSlots, slotBonus: slotBonus,
    neighbours: neighbours, opposite: opposite, ringOf: ringOf, alignedPairs: alignedPairs,
    releaseFlare: releaseFlare, flareReady: flareReady, moonGain: moonGain, forgeMoon: forgeMoon, buyTrait: buyTrait, traitCost: traitCost,
    sealGain: sealGain, chartSystem: chartSystem, buyStar: buyStar, starCost: starCost, offline: offline, offlineCap: offlineCap, offlineEff: offlineEff,
    checkAch: checkAch, refreshFlags: refreshFlags, format: format, fmtTime: fmtTime, totalGens: totalGens, showerInterval: showerInterval
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Cometkiln = api;
})(typeof window !== "undefined" ? window : globalThis);
