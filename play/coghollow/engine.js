/* Coghollow engine: pure game logic, no DOM. Works in the browser and in Node (tools/sim.js). */
(function (root) {
"use strict";

const VERSION = "1.0.0";
const SAVE_KEY = "coghollow.save.v1";

/* ---------------- content ---------------- */

// Stations (generators). prod = cogs per second each, at full tension, before multipliers.
const STATIONS = [
  { id: "bench",    name: "Tinker Bench",       icon: "🪚", base: 10,    prod: 0.4,   growth: 1.12, desc: "A scarred oak bench where every spring begins." },
  { id: "winder",   name: "Spring Winder",      icon: "🌀", base: 110,   prod: 2.2,   growth: 1.13, desc: "Coils fresh mainsprings from ribbon steel." },
  { id: "lathe",    name: "Gear Lathe",         icon: "⚙️", base: 1300,  prod: 11,    growth: 1.13, desc: "Cuts brass blanks into toothed wheels." },
  { id: "press",    name: "Pin Press",          icon: "📌", base: 14000, prod: 52,    growth: 1.14, desc: "Presses pivot pins into brass plates." },
  { id: "escape",   name: "Escapement Bench",   icon: "⏱️", base: 1.6e5, prod: 240,   growth: 1.14, desc: "Fits the tick and tock that keep time." },
  { id: "foundry",  name: "Brass Foundry",      icon: "🔥", base: 1.9e6, prod: 1100,  growth: 1.15, desc: "Pours molten brass into gear moulds." },
  { id: "cradle",   name: "Automaton Cradle",   icon: "🤖", base: 2.2e7, prod: 5000,  growth: 1.15, desc: "Where little wind-up helpers are assembled." },
  { id: "assembly", name: "Assembly Line",      icon: "🏭", base: 2.6e8, prod: 23000, growth: 1.15, desc: "Helpers pass parts down a rattling belt." },
  { id: "pendulum", name: "Pendulum Hall",      icon: "🕰️", base: 3.2e9, prod: 1.05e5,growth: 1.16, desc: "Long pendulums swing in patient rows." },
  { id: "mill",     name: "Gear Mill",          icon: "🛞", base: 4e10,  prod: 4.8e5, growth: 1.16, desc: "A water-driven mill that turns out gears by the crate." },
  { id: "loom",     name: "Spring Loom",        icon: "🧵", base: 5e11,  prod: 2.2e6, growth: 1.16, desc: "Weaves fine spring wire into coils." },
  { id: "courier",  name: "Courier Workshop",   icon: "📦", base: 6.5e12,prod: 1e7,   growth: 1.17, desc: "Wind-up couriers carry finished clocks to market." },
  { id: "bell",     name: "Bell Foundry",       icon: "🔔", base: 8.5e13,prod: 4.6e7, growth: 1.17, desc: "Casts the bells that ring the hours." },
  { id: "works",    name: "Tower Works",        icon: "🏗️", base: 1.1e15,prod: 2.1e8, growth: 1.17, desc: "Raises the frame of the town clock tower." },
  { id: "gallery",  name: "Grand Gallery",      icon: "🏛️", base: 1.5e16,prod: 9.6e8, growth: 1.18, desc: "A hall of showpiece automatons for visitors." },
  { id: "orrery",   name: "Orrery Floor",       icon: "🪐", base: 2e17,  prod: 4.4e9, growth: 1.18, desc: "Geared models of the sky turn overhead." },
  { id: "carillon", name: "Carillon Loft",      icon: "🎶", base: 2.7e18,prod: 2e10,  growth: 1.18, desc: "A keyboard of bells played by a pinned drum." },
  { id: "atelier",  name: "Master Atelier",     icon: "👑", base: 3.6e19,prod: 9.2e10,growth: 1.19, desc: "The master tinkerer's private workshop." }
];

// Gear train. Sizes are tooth counts.
const GEARS = [
  { id: "pinion",   name: "Pinion",   teeth: 8,  cost: 400 },
  { id: "spur",     name: "Spur",     teeth: 16, cost: 2500 },
  { id: "crown",    name: "Crown",    teeth: 32, cost: 20000 },
  { id: "flywheel", name: "Flywheel", teeth: 64, cost: 250000 }
];
const TRAIN_SLOTS_BASE = 3;
const TRAIN_SLOTS_MAX = 6;

// Automaton jobs
const JOBS = [
  { id: "station", name: "Station hand", desc: "+30% output to its station, per helper." },
  { id: "winder",  name: "Winder",       desc: "Winds the mainspring by itself." },
  { id: "oiler",   name: "Oiler",        desc: "Slows how fast the spring unwinds." },
  { id: "courier", name: "Courier",      desc: "Raises the value of every commission." }
];

const UPGRADES = [];
function up(id, name, desc, cost, opts) { UPGRADES.push(Object.assign({ id, name, desc, cost, kind: "run" }, opts || {})); }

// Tap / winding
up("grip1", "Leather Grip", "Each wind gives twice as many cogs.", 25, { tap: 2, unlock: 0 });
up("grip2", "Knurled Key", "Winding gives ×3 cogs.", 600, { tap: 3, unlock: 1 });
up("grip3", "Twin-Handled Key", "Winding gives ×4 cogs.", 4e4, { tap: 4, unlock: 3 });
up("grip4", "Ratchet Wrench", "Winding gives ×5 cogs.", 6e6, { tap: 5, unlock: 5 });
up("grip5", "Master's Key", "Winding gives ×8 cogs.", 2e9, { tap: 8, unlock: 8 });
up("grip6", "Jeweled Crank", "Winding gives ×10 cogs.", 4e12, { tap: 10, unlock: 11 });
up("grip7", "Tower Key", "Winding gives ×15 cogs.", 8e15, { tap: 15, unlock: 14 });
up("sync1", "Geared Wrist", "Winding also earns 2% of your cogs per second.", 8e3, { tapSync: 0.02, unlock: 2 });
up("sync2", "Flywheel Wrist", "Winding also earns 5% of your cogs per second.", 5e7, { tapSync: 0.05, unlock: 6 });
up("sync3", "Tower Wrist", "Winding also earns 10% of your cogs per second.", 3e11, { tapSync: 0.10, unlock: 10 });
up("wind1", "Long Ribbon", "Each wind stores 50% more tension.", 300, { windPow: 1.5, unlock: 1 });
up("wind2", "Double Barrel", "Each wind stores twice as much tension.", 9e4, { windPow: 2, unlock: 3 });
up("wind3", "Triple Barrel", "Each wind stores three times as much tension.", 7e8, { windPow: 3, unlock: 7 });

// Tension
up("spring1", "Tempered Spring", "Mainspring holds 25% more tension.", 1500, { capMul: 1.25, unlock: 1 });
up("spring2", "Blue Steel Spring", "Mainspring holds 50% more tension.", 2e6, { capMul: 1.5, unlock: 5 });
up("spring3", "Laminated Spring", "Mainspring holds twice as much tension.", 1e10, { capMul: 2, unlock: 9 });
up("oil1", "Whale Oil", "The spring unwinds 15% slower.", 900, { decayMul: 0.85, unlock: 1 });
up("oil2", "Jeweled Bearings", "The spring unwinds 20% slower.", 3e5, { decayMul: 0.8, unlock: 4 });
up("oil3", "Sealed Gearbox", "The spring unwinds 25% slower.", 4e8, { decayMul: 0.75, unlock: 7 });
up("oil4", "Perpetual Oil Bath", "The spring unwinds 30% slower.", 2e12, { decayMul: 0.7, unlock: 11 });
up("slack1", "Slack Spring Trick", "Stations keep 35% output even when the spring is slack.", 5e4, { slack: 0.35, unlock: 3 });
up("slack2", "Reserve Barrel", "Stations keep 55% output even when the spring is slack.", 8e8, { slack: 0.55, unlock: 7 });
up("slack3", "Fusee Drive", "Stations keep 75% output even when the spring is slack.", 6e12, { slack: 0.75, unlock: 11 });

// Station upgrades: two per station
const ST_NAMES_A = ["Sharp Files", "Spring Gauge", "True Centers", "Hardened Dies", "Pallet Stones", "Hotter Crucible", "Soft Padding", "Belt Tensioners", "Longer Rods", "Millrace Gate", "Finer Wire", "Satchel Racks", "Tuned Moulds", "Scaffold Winch", "Velvet Ropes", "Brass Planets", "Pinned Drum", "Velvet Bench"];
const ST_NAMES_B = ["Oiled Vice", "Coil Counter", "Diamond Cutter", "Twin Press", "Deadbeat Escapement", "Sand Moulds", "Keywind Crew", "Night Shift", "Synchronized Swing", "Iron Gears", "Silver Thread", "Express Routes", "Great Bell", "Stone Footings", "Guided Tours", "Zodiac Ring", "Carillon Score", "Master Seal"];
STATIONS.forEach((s, i) => {
  up("st" + i + "a", ST_NAMES_A[i], s.name + " output ×2.", Math.ceil(s.base * 12), { station: i, mul: 2, unlockStation: i });
  up("st" + i + "b", ST_NAMES_B[i], s.name + " output ×3.", Math.ceil(s.base * 140), { station: i, mul: 3, unlockStation: i, needOwned: 10 });
});

// Global
up("glob1", "Workshop Lamp", "All stations ×1.5.", 2e3, { global: 1.5, unlock: 2 });
up("glob2", "Town Charter", "All stations ×2.", 1.2e6, { global: 2, unlock: 5 });
up("glob3", "Synchronized Ticks", "All stations ×2.", 9e8, { global: 2, unlock: 8 });
up("glob4", "Golden Escapement", "All stations ×3.", 7e11, { global: 3, unlock: 11 });
up("glob5", "Tower Standard Time", "All stations ×3.", 5e14, { global: 3, unlock: 13 });
up("glob6", "Grand Orrery", "All stations ×4.", 4e17, { global: 4, unlock: 15 });
up("mile1", "Bench Brotherhood", "Each station gains +1% output per station you own of that kind.", 3e4, { synergy: 0.01, unlock: 3 });
up("mile2", "Guild Marks", "Station synergy rises to +2% per owned station.", 6e7, { synergy: 0.02, unlock: 6 });
up("mile3", "Hallmarks", "Station synergy rises to +3% per owned station.", 5e10, { synergy: 0.03, unlock: 9 });

// Gear train
up("train1", "Hardened Teeth", "Gear train bonus ×1.5.", 3e4, { trainMul: 1.5, unlockFlag: "train" });
up("train2", "Herringbone Cut", "Gear train bonus ×2.", 8e7, { trainMul: 2, unlockFlag: "train" });
up("train3", "Planetary Gears", "Gear train bonus ×2.5.", 6e11, { trainMul: 2.5, unlockFlag: "train" });
up("slot4", "Fourth Arbor", "Adds a 4th slot to the gear train.", 2e5, { slot: 4, unlockFlag: "train" });
up("slot5", "Fifth Arbor", "Adds a 5th slot to the gear train.", 4e8, { slot: 5, unlockFlag: "train" });
up("slot6", "Sixth Arbor", "Adds a 6th slot to the gear train.", 9e11, { slot: 6, unlockFlag: "train" });
up("mesh1", "Close Mesh", "Speed-up links give 25% more bonus.", 1e6, { mesh: 1.25, unlockFlag: "train" });
up("mesh2", "Ground Teeth", "Speed-up links give 50% more bonus.", 2e9, { mesh: 1.5, unlockFlag: "train" });
up("brake1", "Smooth Braking", "Step-down links slow the unwinding 50% more.", 5e6, { brake: 1.5, unlockFlag: "train" });

// Automatons
up("auto1", "Better Servos", "Station hands give +45% instead of +30%.", 4e6, { handBonus: 0.45, unlockFlag: "autos" });
up("auto2", "Clockwork Hearts", "Station hands give +60% instead of +30%.", 3e9, { handBonus: 0.6, unlockFlag: "autos" });
up("auto3", "Eager Winders", "Winders wind 60% faster.", 2e7, { winderMul: 1.6, unlockFlag: "autos" });
up("auto4", "Patient Oilers", "Oilers slow unwinding twice as much.", 5e7, { oilerMul: 2, unlockFlag: "autos" });
up("auto5", "Polite Couriers", "Couriers raise commission value twice as much.", 1e8, { courierMul: 2, unlockFlag: "autos" });
up("crew1", "Bigger Cradle", "Room for 2 more automatons.", 6e7, { crew: 2, unlockFlag: "autos" });
up("crew2", "Loft Quarters", "Room for 3 more automatons.", 5e10, { crew: 3, unlockFlag: "autos" });

// Commissions & offline
up("comm1", "Neat Ledger", "Commissions pay 25% more.", 2e6, { commMul: 1.25, unlockFlag: "comm" });
up("comm2", "Wax Seals", "Commissions pay 50% more.", 4e9, { commMul: 1.5, unlockFlag: "comm" });
up("off1", "Night Watchman", "Offline progress runs at 60% efficiency.", 1e5, { offline: 0.6, unlock: 3 });
up("off2", "Clockwork Watchman", "Offline progress runs at 80% efficiency.", 5e8, { offline: 0.8, unlock: 7 });

// Blueprint shop (prestige 1 currency: Blueprints). Persist through Strike the Hour.
const BP_UPGRADES = [
  { id: "bp_start", name: "Apprentice Notes", desc: "Start each run with a Tinker Bench already built.", cost: 1, max: 1 },
  { id: "bp_prod",  name: "Standard Parts",   desc: "All stations +25% per level.", cost: 1, max: 1e9, growth: 1.6 },
  { id: "bp_tap",   name: "Heirloom Key",     desc: "Winding gives +50% cogs per level.", cost: 2, max: 15, growth: 1.7 },
  { id: "bp_spring",name: "Spare Mainspring", desc: "Spring unwinds 6% slower per level.", cost: 2, max: 10, growth: 1.8 },
  { id: "bp_off",   name: "Night Shift Plans",desc: "+1 hour of offline progress per level.", cost: 3, max: 8, growth: 1.9 },
  { id: "bp_bp",    name: "Drafting Table",   desc: "Earn 10% more Blueprints per level.", cost: 4, max: 10, growth: 2.0 },
  { id: "bp_keep",  name: "Locked Cabinet",   desc: "Keep your gear train through Strike the Hour.", cost: 6, max: 1 },
  { id: "bp_auto",  name: "Helper Manual",    desc: "Automatons are 30% cheaper per level.", cost: 3, max: 5, growth: 2.0 },
  { id: "bp_comm",  name: "Guild Contacts",   desc: "Commissions pay 20% more per level.", cost: 3, max: 8, growth: 1.8 }
];

// Master Springs shop (prestige 2). Persist forever.
const MS_UPGRADES = [
  { id: "ms_prod",  name: "Master Escapement", desc: "All stations ×1.5 per level.", cost: 1, max: 1e9, growth: 1.8 },
  { id: "ms_bp",    name: "Archive of Plans",  desc: "Earn 50% more Blueprints per level.", cost: 2, max: 15, growth: 1.9 },
  { id: "ms_chime", name: "Tower Bells",       desc: "Earn 25% more Chimes per level.", cost: 2, max: 10, growth: 2.0 },
  { id: "ms_keep",  name: "Foundation Stone",  desc: "Keep Blueprint upgrades through Rebuild the Tower.", cost: 8, max: 1 },
  { id: "ms_auto",  name: "Clockwork Guild",   desc: "Start with 2 automatons after every reset.", cost: 3, max: 1 },
  { id: "ms_train", name: "Tower Gear",        desc: "Gear train bonus ×1.5 per level.", cost: 3, max: 6, growth: 2.2 }
];

// Town projects bought with Chimes (second meta system). Persist forever.
const PROJECTS = [
  { id: "pr_square",  name: "Market Square",   desc: "All stations ×1.5.", cost: 3, max: 40, growth: 1.35, global: 1.5 },
  { id: "pr_school",  name: "Tinker School",   desc: "Winding gives ×1.5 cogs.", cost: 4, max: 25, growth: 1.4, tap: 1.5 },
  { id: "pr_canal",   name: "Brass Canal",     desc: "Offline progress +10% efficiency.", cost: 5, max: 4, growth: 2.0, offline: 0.1 },
  { id: "pr_bells",   name: "Hour Bells",      desc: "Commissions arrive 10% sooner.", cost: 6, max: 5, growth: 2.0, commSpeed: 0.1 },
  { id: "pr_garden",  name: "Gear Garden",     desc: "Gear train bonus ×1.25.", cost: 8, max: 20, growth: 1.5, train: 1.25 },
  { id: "pr_inn",     name: "Helper Inn",      desc: "Room for 1 more automaton.", cost: 10, max: 4, growth: 2.3, crew: 1 },
  { id: "pr_library", name: "Pattern Library", desc: "Earn 15% more Blueprints.", cost: 12, max: 20, growth: 1.5, bp: 0.15 },
  { id: "pr_tower",   name: "Clock Tower",     desc: "All stations ×2.", cost: 25, max: 25, growth: 1.6, global: 2 }
];

const ACHIEVEMENTS = [];
function ach(id, name, desc, test) { ACHIEVEMENTS.push({ id, name, desc, test }); }

/* ---------------- helpers ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function levelCost(def, lvl) { return Math.ceil(def.cost * Math.pow(def.growth || 1, lvl)); }

function newState() {
  return {
    v: 1,
    cogs: 0,
    runCogs: 0,          // earned this run
    lifeCogs: 0,         // earned all time
    tension: 0,
    stations: STATIONS.map(() => 0),
    bought: STATIONS.map(() => 0),
    upgrades: {},
    train: [null, null, null, null, null, null],
    gearsMade: 0,
    autos: [],           // { job, station }
    bp: 0, bpTotal: 0, bpUp: {},
    strikes: 0,
    ms: 0, msTotal: 0, msUp: {},
    rebuilds: 0,
    chimes: 0, chimesTotal: 0, projects: {},
    commissions: [],
    commDone: 0,
    ach: {},
    stats: { winds: 0, playTime: 0, gearsPlaced: 0, offlineEarned: 0, boosts: 0 },
    flags: { train: false, autos: false, comm: false, strike: false, tower: false, rebuild: false },
    settings: { sound: true, notation: "standard", reducedMotion: false, buy: 1 },
    tutorial: 0,
    proPreview: false,
    boostUntil: 0,
    lastSeen: Date.now(),
    cosmetics: { theme: "walnut", friend: false }
  };
}

/* ---------------- derived values ---------------- */
function has(s, id) { return !!s.upgrades[id]; }
function lvl(map, id) { return map[id] || 0; }
function isPro(s) { return !!s.proPreview; }

function projectLevel(s, id) { return lvl(s.projects, id); }

function tensionCap(s) {
  let cap = 100;
  for (const u of UPGRADES) if (u.capMul && has(s, u.id)) cap *= u.capMul;
  return cap;
}

function trainSlots(s) {
  let n = TRAIN_SLOTS_BASE;
  if (has(s, "slot4")) n = 4;
  if (has(s, "slot5")) n = 5;
  if (has(s, "slot6")) n = 6;
  return n;
}

// Gear train: each link between neighbours. Bigger driving smaller = speed up (more output).
// Smaller driving bigger = step down (slower output, but the spring unwinds slower).
function trainInfo(s) {
  const n = trainSlots(s);
  let out = 1, decay = 1;
  const mesh = has(s, "mesh2") ? 1.5 : has(s, "mesh1") ? 1.25 : 1;
  const brake = has(s, "brake1") ? 1.5 : 1;
  const links = [];
  for (let i = 0; i < n - 1; i++) {
    const a = s.train[i], b = s.train[i + 1];
    if (a == null || b == null) { links.push(null); continue; }
    const ta = GEARS[a].teeth, tb = GEARS[b].teeth;
    if (ta > tb) {
      const steps = Math.log2(ta / tb);
      const bonus = 0.35 * steps * mesh;
      out *= 1 + bonus;
      decay *= 1 + 0.06 * steps;
      links.push({ kind: "speed", bonus });
    } else if (ta < tb) {
      const steps = Math.log2(tb / ta);
      out *= Math.pow(0.94, steps);
      decay *= Math.pow(1 - 0.10 * brake, steps);
      links.push({ kind: "brake", steps });
    } else {
      out *= 1.05;
      links.push({ kind: "even" });
    }
  }
  let mul = 1;
  if (has(s, "train1")) mul *= 1.5;
  if (has(s, "train2")) mul *= 2;
  if (has(s, "train3")) mul *= 2.5;
  mul *= Math.pow(1.5, lvl(s.msUp, "ms_train"));
  mul *= Math.pow(1.25, projectLevel(s, "pr_garden"));
  // The bonus part scales with upgrades; the base 1 stays.
  const bonus = Math.max(0, out - 1) * mul;
  return { output: 1 + bonus, decay: Math.max(0.35, decay), links, slots: n };
}

function countJob(s, job) { let c = 0; for (const a of s.autos) if (a.job === job) c++; return c; }

function decayRate(s) {
  // tension lost per second, as a fraction of capacity
  let d = 0.9; // points per second at cap 100 -> ~110 s from full (scaled by cap)
  for (const u of UPGRADES) if (u.decayMul && has(s, u.id)) d *= u.decayMul;
  d *= Math.pow(0.94, lvl(s.bpUp, "bp_spring"));
  const oilers = countJob(s, "oiler");
  const oilerEach = has(s, "auto4") ? 0.16 : 0.08;
  d *= Math.pow(1 - oilerEach, oilers);
  d *= trainInfo(s).decay;
  return d * (tensionCap(s) / 100);
}

function winderRate(s) {
  const w = countJob(s, "winder");
  if (!w) return 0;
  let r = 1.6 * w;
  if (has(s, "auto3")) r *= 1.6;
  for (const u of UPGRADES) if (u.windPow && has(s, u.id)) r *= u.windPow;
  return r * (tensionCap(s) / 100);
}

function tensionFactor(s) {
  const cap = tensionCap(s);
  const t = clamp(s.tension / cap, 0, 1);
  let slack = 0.2;
  for (const u of UPGRADES) if (u.slack && has(s, u.id)) slack = Math.max(slack, u.slack);
  return slack + (1 - slack) * Math.sqrt(t);
}

function globalMul(s) {
  let m = 1;
  for (const u of UPGRADES) if (u.global && has(s, u.id)) m *= u.global;
  m *= 1 + 0.25 * lvl(s.bpUp, "bp_prod");
  m *= Math.pow(1.5, lvl(s.msUp, "ms_prod"));
  for (const p of PROJECTS) if (p.global) m *= Math.pow(p.global, projectLevel(s, p.id));
  // Blueprints themselves give a small permanent bonus: +2% each ever earned
  m *= 1 + 0.06 * Math.sqrt(s.bpTotal);
  m *= 1 + 0.20 * Math.sqrt(s.msTotal);
  const achCount = Object.keys(s.ach).length;
  m *= 1 + 0.01 * achCount;
  if (Date.now() < s.boostUntil || s._simBoost) m *= 2;
  return m;
}

const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
function stationMilestoneMul(n) {
  let m = 1;
  for (const k of MILESTONES) if (n >= k) m *= 2;
  if (n >= 1100) m *= Math.pow(2, Math.floor((n - 1000) / 100));
  return m;
}
function nextMilestone(n) {
  for (const k of MILESTONES) if (n < k) return k;
  return (Math.floor((n - 1000) / 100) + 1) * 100 + 1000;
}
function stationMul(s, i) {
  let m = 1;
  for (const u of UPGRADES) if (u.station === i && has(s, u.id)) m *= u.mul;
  let syn = 0;
  for (const u of UPGRADES) if (u.synergy && has(s, u.id)) syn = Math.max(syn, u.synergy);
  if (syn) m *= 1 + syn * s.stations[i];
  let hands = 0;
  for (const a of s.autos) if (a.job === "station" && a.station === i) hands++;
  if (hands) {
    const each = has(s, "auto2") ? 0.6 : has(s, "auto1") ? 0.45 : 0.3;
    m *= 1 + each * hands;
  }
  return m;
}

function baseProduction(s) {
  let p = 0;
  for (let i = 0; i < STATIONS.length; i++) if (s.stations[i]) p += STATIONS[i].prod * s.stations[i] * stationMul(s, i);
  return p;
}

function production(s) {
  return baseProduction(s) * globalMul(s) * trainInfo(s).output * tensionFactor(s);
}

function tapValue(s) {
  let v = 1;
  for (const u of UPGRADES) if (u.tap && has(s, u.id)) v *= u.tap;
  v *= 1 + 0.5 * lvl(s.bpUp, "bp_tap");
  v *= Math.pow(1.5, projectLevel(s, "pr_school"));
  let sync = 0;
  for (const u of UPGRADES) if (u.tapSync && has(s, u.id)) sync += u.tapSync;
  v += production(s) * sync;
  // tapping scales a little with global multipliers so it stays relevant longer
  let g = 1;
  for (const u of UPGRADES) if (u.global && has(s, u.id)) g *= u.global;
  v *= Math.sqrt(g) * (1 + 0.06 * Math.sqrt(s.bpTotal));
  return v;
}

function windAmount(s) {
  let w = 9;
  for (const u of UPGRADES) if (u.windPow && has(s, u.id)) w *= u.windPow;
  return w * (tensionCap(s) / 100);
}

function stationCost(s, i, n) {
  const st = STATIONS[i];
  const owned = s.bought[i];
  if (n === "max") {
    let count = 0, total = 0;
    while (count < 10000) {
      const c = st.base * Math.pow(st.growth, owned + count);
      if (total + c > s.cogs) break;
      total += c; count++;
    }
    return { count, cost: total };
  }
  let total = 0;
  for (let k = 0; k < n; k++) total += st.base * Math.pow(st.growth, owned + k);
  return { count: n, cost: total };
}

function stationUnlocked(s, i) {
  if (i === 0) return true;
  if (s.bought[i] > 0 || s.stations[i] > 0) return true;
  return s.bought[i - 1] > 0 || s.runCogs >= STATIONS[i].base;
}

function upgradeVisible(s, u) {
  if (has(s, u.id)) return false;
  if (u.unlockFlag) return !!s.flags[u.unlockFlag];
  if (u.unlockStation != null) {
    if (s.stations[u.unlockStation] < (u.needOwned || 1)) return false;
    return true;
  }
  if (u.unlock != null) return s.bought[u.unlock] > 0 || s.runCogs >= STATIONS[u.unlock].base * 0.5 || s.strikes > 0;
  return true;
}

function crewCap(s) {
  let c = 3;
  if (has(s, "crew1")) c += 2;
  if (has(s, "crew2")) c += 3;
  c += projectLevel(s, "pr_inn");
  if (isPro(s)) c += 2;
  return c;
}

function autoCost(s) {
  const n = s.autos.length;
  let c = 2e5 * Math.pow(2.2, n);
  c *= Math.pow(0.7, lvl(s.bpUp, "bp_auto"));
  return c;
}

function gearCost(s, gi) {
  return GEARS[gi].cost * Math.pow(1.08, s.gearsMade);
}

/* ---------------- actions ---------------- */
function earn(s, amount) {
  if (!(amount > 0)) return;
  s.cogs += amount;
  s.runCogs += amount;
  s.lifeCogs += amount;
}

function wind(s) {
  const cap = tensionCap(s);
  s.tension = Math.min(cap, s.tension + windAmount(s));
  const v = tapValue(s);
  earn(s, v);
  s.stats.winds++;
  return v;
}

function buyStation(s, i, mode) {
  const n = mode === "max" ? "max" : (mode || 1);
  const q = stationCost(s, i, n);
  if (q.count <= 0 || q.cost > s.cogs) return 0;
  s.cogs -= q.cost;
  s.stations[i] += q.count;
  s.bought[i] += q.count;
  return q.count;
}

function buyUpgrade(s, id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || has(s, id) || s.cogs < u.cost) return false;
  s.cogs -= u.cost;
  s.upgrades[id] = 1;
  return true;
}

function makeGear(s, gi, slot) {
  const c = gearCost(s, gi);
  if (s.cogs < c) return false;
  if (slot < 0 || slot >= trainSlots(s)) return false;
  s.cogs -= c;
  s.train[slot] = gi;
  s.gearsMade++;
  s.stats.gearsPlaced++;
  return true;
}
function clearSlot(s, slot) { s.train[slot] = null; }
function moveGear(s, from, to) {
  const n = trainSlots(s);
  if (from < 0 || to < 0 || from >= n || to >= n) return;
  const t = s.train[from]; s.train[from] = s.train[to]; s.train[to] = t;
}

function hireAuto(s) {
  if (s.autos.length >= crewCap(s)) return false;
  const c = autoCost(s);
  if (s.cogs < c) return false;
  s.cogs -= c;
  s.autos.push({ job: "station", station: 0 });
  return true;
}
function assignAuto(s, idx, job, station) {
  const a = s.autos[idx];
  if (!a) return;
  a.job = job;
  if (station != null) a.station = station;
}

/* ---------------- prestige ---------------- */
const STRIKE_AT = 2.5e7;
function bpGain(s) {
  if (s.runCogs < STRIKE_AT) return 0;
  let g = Math.floor(6 * Math.log10(s.runCogs / STRIKE_AT) + 1);
  g *= 1 + 0.10 * lvl(s.bpUp, "bp_bp");
  g *= 1 + 0.5 * lvl(s.msUp, "ms_bp");
  g *= 1 + 0.15 * projectLevel(s, "pr_library");
  return Math.floor(g);
}
function msGain(s) {
  if (s.bpTotal < 150) return 0;
  return Math.floor(Math.pow(s.bpTotal / 150, 0.5));
}

function resetRun(s, keepTrain) {
  s.cogs = 0;
  s.runCogs = 0;
  s.tension = 0;
  s.stations = STATIONS.map(() => 0);
  s.bought = STATIONS.map(() => 0);
  s.upgrades = {};
  if (!keepTrain) { s.train = [null, null, null, null, null, null]; s.gearsMade = 0; }
  const keepAutos = lvl(s.msUp, "ms_auto") ? 2 : 0;
  s.autos = [];
  for (let i = 0; i < keepAutos; i++) s.autos.push({ job: "winder", station: 0 });
  if (lvl(s.bpUp, "bp_start")) { s.stations[0] = 1; s.bought[0] = 1; }
  s.flags.train = false; s.flags.autos = false; s.flags.comm = false;
  // Commissions survive a reset; rebase their counters so "build stations" never goes negative.
  for (const c of s.commissions) {
    const done = Math.max(0, commissionProgress(s, c));
    if (c.kind === 0) c.start = s.lifeCogs - done;
    else if (c.kind === 1) c.start = s.stats.playTime - done;
    else c.start = s.bought.reduce((x, y) => x + y, 0) - done;
  }
  if (keepAutos) s.flags.autos = true;
}

function strikeHour(s) {
  const g = bpGain(s);
  if (g < 1) return 0;
  s.bp += g; s.bpTotal += g; s.strikes++;
  resetRun(s, !!lvl(s.bpUp, "bp_keep"));
  s.flags.strike = true;
  return g;
}

function rebuildTower(s) {
  const g = msGain(s);
  if (g < 1) return 0;
  s.ms += g; s.msTotal += g; s.rebuilds++;
  const keepBp = !!lvl(s.msUp, "ms_keep");
  resetRun(s, false);
  if (!keepBp) s.bpUp = {};
  s.bp = 0; s.bpTotal = 0; s.strikes = 0;
  s.flags.rebuild = true;
  return g;
}

function buyBp(s, id) {
  const d = BP_UPGRADES.find(x => x.id === id); if (!d) return false;
  const l = lvl(s.bpUp, id); if (l >= d.max) return false;
  const c = levelCost(d, l); if (s.bp < c) return false;
  s.bp -= c; s.bpUp[id] = l + 1; return true;
}
function buyMs(s, id) {
  const d = MS_UPGRADES.find(x => x.id === id); if (!d) return false;
  const l = lvl(s.msUp, id); if (l >= d.max) return false;
  const c = levelCost(d, l); if (s.ms < c) return false;
  s.ms -= c; s.msUp[id] = l + 1; return true;
}
function buyProject(s, id) {
  const d = PROJECTS.find(x => x.id === id); if (!d) return false;
  const l = lvl(s.projects, id); if (l >= d.max) return false;
  const c = levelCost(d, l); if (s.chimes < c) return false;
  s.chimes -= c; s.projects[id] = l + 1; return true;
}

/* ---------------- commissions (clock tower) ---------------- */
const COMM_NAMES = ["Village baker", "Harbour master", "Toy shop", "Night watch", "Bell ringer", "Orrery keeper", "Market guild", "Lamplighter"];
function commReward(s, tier) {
  let r = 1 + tier;
  r *= 1 + 0.25 * (has(s, "comm1") ? 1 : 0) + 0.5 * (has(s, "comm2") ? 1 : 0);
  r *= 1 + 0.2 * lvl(s.bpUp, "bp_comm");
  const couriers = countJob(s, "courier");
  r *= 1 + (has(s, "auto5") ? 0.5 : 0.25) * couriers;
  r *= 1 + 0.25 * lvl(s.msUp, "ms_chime");
  return Math.max(1, Math.round(r));
}
function newCommission(s, tier) {
  const names = COMM_NAMES;
  const kind = tier % 3;
  const c = { name: names[(s.commDone + tier) % names.length], tier, kind, progress: 0 };
  if (kind === 0) { c.goal = Math.max(500, production(s) * (60 + tier * 30)); c.text = "Deliver cogs"; c.start = s.lifeCogs; }
  else if (kind === 1) { c.goal = 150 + tier * 60; c.text = "Keep the workshop running (seconds)"; c.start = s.stats.playTime; }
  else { c.goal = Math.max(5, 8 + tier * 4); c.text = "Build stations"; c.start = s.bought.reduce((a, b) => a + b, 0); }
  c.reward = commReward(s, tier);
  return c;
}
function refreshCommissions(s) {
  if (!s.flags.comm) return;
  while (s.commissions.length < 3) {
    // Keep the three slots on different kinds so one slow kind never blocks all commissions.
    const used = s.commissions.map(c => c.kind);
    let tier = s.commissions.length + (s.commDone % 3);
    for (let k = 0; k < 3 && used.includes(tier % 3); k++) tier++;
    s.commissions.push(newCommission(s, tier));
  }
}
function commissionProgress(s, c) {
  if (c.kind === 0) return s.lifeCogs - c.start;
  if (c.kind === 1) return s.stats.playTime - c.start;
  return s.bought.reduce((a, b) => a + b, 0) - c.start;
}
// Free reroll: swap a commission for a new one of the same slot (no cost, no penalty).
function rerollCommission(s, idx) {
  const c = s.commissions[idx];
  if (!c) return false;
  s.commissions[idx] = newCommission(s, (c.tier + 1) % 6);
  return true;
}
function claimCommission(s, idx) {
  const c = s.commissions[idx];
  if (!c || commissionProgress(s, c) < c.goal) return 0;
  const r = commReward(s, c.tier);
  s.chimes += r; s.chimesTotal += r; s.commDone++;
  const used = s.commissions.filter((x, j) => j !== idx).map(x => x.kind);
  let tier = (c.tier + 1) % 6;
  for (let k = 0; k < 3 && used.includes(tier % 3); k++) tier = (tier + 1) % 6;
  s.commissions[idx] = newCommission(s, tier);
  return r;
}

/* ---------------- milestones / flags ---------------- */
function updateFlags(s) {
  const f = s.flags;
  if (!f.train && (s.runCogs >= 1.5e4 || s.strikes > 0)) f.train = true;
  if (!f.autos && (s.runCogs >= 1.2e5 || s.autos.length > 0)) f.autos = true;
  if (!f.comm && (s.strikes > 0 || s.chimesTotal > 0)) f.comm = true;
  if (!f.strike && (s.runCogs >= STRIKE_AT * 0.25 || s.bpTotal > 0)) f.strike = true;
  if (!f.tower && s.chimesTotal > 0) f.tower = true;
  if (!f.rebuild && (s.bpTotal >= 60 || s.msTotal > 0)) f.rebuild = true;
}

/* ---------------- achievements ---------------- */
ach("wind1", "First Turn", "Wind the spring once.", s => s.stats.winds >= 1);
ach("wind2", "Steady Hand", "Wind the spring 100 times.", s => s.stats.winds >= 100);
ach("wind3", "Tireless Wrist", "Wind the spring 1,000 times.", s => s.stats.winds >= 1000);
ach("wind4", "Key to the Town", "Wind the spring 10,000 times.", s => s.stats.winds >= 10000);
ach("cogs1", "Pocket Change", "Earn 100 cogs.", s => s.lifeCogs >= 100);
ach("cogs2", "Jar of Cogs", "Earn 100,000 cogs.", s => s.lifeCogs >= 1e5);
ach("cogs3", "Cogs by the Crate", "Earn 1 billion cogs.", s => s.lifeCogs >= 1e9);
ach("cogs4", "Brass Fortune", "Earn 1 trillion cogs.", s => s.lifeCogs >= 1e12);
ach("cogs5", "Clockwork Treasury", "Earn 1e18 cogs.", s => s.lifeCogs >= 1e18);
ach("cogs6", "Beyond Counting", "Earn 1e24 cogs.", s => s.lifeCogs >= 1e24);
ach("st1", "Open for Business", "Own a Tinker Bench.", s => s.bought[0] >= 1 || s.lifeCogs > 10);
ach("st2", "Ten Benches", "Own 10 Tinker Benches.", s => s.stations[0] >= 10);
ach("st3", "Full Shelf", "Own 50 of any one station.", s => s.stations.some(n => n >= 50));
ach("st4", "Hundred Strong", "Own 100 of any one station.", s => s.stations.some(n => n >= 100));
ach("st5", "Lathe Operator", "Own a Gear Lathe.", s => s.bought[2] >= 1);
ach("st6", "Foundry Day", "Own a Brass Foundry.", s => s.bought[5] >= 1);
ach("st7", "Cradle Song", "Own an Automaton Cradle.", s => s.bought[6] >= 1);
ach("st8", "Pendulum Hall", "Own a Pendulum Hall.", s => s.bought[8] >= 1);
ach("st9", "Bell Founder", "Own a Bell Foundry.", s => s.bought[12] >= 1);
ach("st10", "Sky Mechanic", "Own an Orrery Floor.", s => s.bought[15] >= 1);
ach("st11", "Master's Bench", "Own a Master Atelier.", s => s.bought[17] >= 1);
ach("st12", "Every Station", "Own at least one of every station.", s => s.stations.every(n => n >= 1));
ach("up1", "Tinkering", "Buy 5 upgrades.", s => Object.keys(s.upgrades).length >= 5);
ach("up2", "Well Equipped", "Buy 20 upgrades.", s => Object.keys(s.upgrades).length >= 20);
ach("up3", "Fully Fitted", "Buy 40 upgrades in one run.", s => Object.keys(s.upgrades).length >= 40);
ach("tension", "Wound Tight", "Fill the mainspring completely.", s => s.tension >= tensionCap(s) - 0.01 && s.stats.winds > 0);
ach("gear1", "Meshed", "Place a gear in the train.", s => s.stats.gearsPlaced >= 1);
ach("gear2", "Full Train", "Fill every open gear slot.", s => { const n = trainSlots(s); for (let i = 0; i < n; i++) if (s.train[i] == null) return false; return s.stats.gearsPlaced > 0; });
ach("gear3", "Gear Collector", "Place 25 gears.", s => s.stats.gearsPlaced >= 25);
ach("auto1", "Hello, Helper", "Hire an automaton.", s => s.autos.length >= 1 || s.msTotal > 0);
ach("auto2", "Small Crew", "Have 4 automatons.", s => s.autos.length >= 4);
ach("auto3", "Full Crew", "Fill every automaton slot.", s => s.autos.length >= crewCap(s) && s.autos.length > 0);
ach("strike1", "Strike the Hour", "Prestige for the first time.", s => s.strikes >= 1 || s.rebuilds >= 1);
ach("strike2", "Regular Chimes", "Strike the Hour 5 times.", s => s.strikes >= 5 || s.rebuilds >= 1);
ach("bp1", "Blueprint Book", "Earn 10 Blueprints in total.", s => s.bpTotal >= 10 || s.msTotal > 0);
ach("bp2", "Master Drafter", "Earn 100 Blueprints in total.", s => s.bpTotal >= 100 || s.msTotal > 0);
ach("comm1", "First Commission", "Complete a clock tower commission.", s => s.commDone >= 1);
ach("comm2", "Town Favourite", "Complete 25 commissions.", s => s.commDone >= 25);
ach("proj1", "Town Planner", "Build a town project.", s => Object.values(s.projects).some(v => v > 0));
ach("proj2", "Clock Tower Raised", "Build the Clock Tower project.", s => projectLevel(s, "pr_tower") >= 1);
ach("ms1", "Rebuild the Tower", "Perform the second prestige.", s => s.rebuilds >= 1);
ach("off1", "While You Were Away", "Collect offline progress.", s => s.stats.offlineEarned > 0);
ach("time1", "A Day in the Shop", "Play for 1 hour in total.", s => s.stats.playTime >= 3600);
ach("boost", "Overwound", "Use a workshop boost.", s => s.stats.boosts >= 1);

function checkAchievements(s) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!s.ach[a.id] && a.test(s)) { s.ach[a.id] = 1; fresh.push(a); }
  return fresh;
}

/* ---------------- tick ---------------- */
function tick(s, dt) {
  if (!(dt > 0)) return 0;
  const cap = tensionCap(s);
  s.tension = clamp(s.tension + (winderRate(s) - decayRate(s)) * dt, 0, cap);
  const p = production(s);
  earn(s, p * dt);
  s.stats.playTime += dt;
  updateFlags(s);
  return p * dt;
}

/* ---------------- offline ---------------- */
function offlineCapHours(s) {
  let h = isPro(s) ? 12 : 4;
  h += lvl(s.bpUp, "bp_off");
  return h;
}
function offlineEff(s) {
  let e = has(s, "off2") ? 0.8 : has(s, "off1") ? 0.6 : 0.5;
  e += 0.1 * projectLevel(s, "pr_canal");
  return Math.min(1, e);
}
// Simulate offline in coarse steps so tension behaves realistically.
function applyOffline(s, seconds) {
  const cap = offlineCapHours(s) * 3600;
  const used = Math.min(seconds, cap);
  if (used < 60) return null;
  const eff = offlineEff(s);
  const before = s.cogs;
  const steps = Math.min(600, Math.max(10, Math.ceil(used / 30)));
  const dt = used / steps;
  let gained = 0;
  for (let i = 0; i < steps; i++) {
    const c = tensionCap(s);
    s.tension = clamp(s.tension + (winderRate(s) - decayRate(s)) * dt, 0, c);
    gained += production(s) * dt * eff;
  }
  earn(s, gained);
  s.stats.offlineEarned += gained;
  updateFlags(s);
  return { seconds: used, capped: seconds > cap, gained, eff, away: seconds };
}

/* ---------------- save ---------------- */
function serialize(s) { return JSON.stringify(s); }
function deserialize(txt) {
  const d = JSON.parse(txt);
  if (!d || typeof d !== "object" || d.v !== 1) throw new Error("Not a Coghollow save");
  const s = newState();
  for (const k of Object.keys(s)) if (d[k] !== undefined) s[k] = d[k];
  // repair arrays
  for (const key of ["stations", "bought"]) {
    if (!Array.isArray(s[key])) s[key] = STATIONS.map(() => 0);
    while (s[key].length < STATIONS.length) s[key].push(0);
    s[key] = s[key].map(n => (typeof n === "number" && isFinite(n) && n >= 0) ? Math.floor(n) : 0);
  }
  if (!Array.isArray(s.train)) s.train = [null, null, null, null, null, null];
  while (s.train.length < 6) s.train.push(null);
  s.train = s.train.map(g => (Number.isInteger(g) && g >= 0 && g < GEARS.length) ? g : null);
  if (!Array.isArray(s.autos)) s.autos = [];
  if (!Array.isArray(s.commissions)) s.commissions = [];
  for (const k of ["upgrades", "bpUp", "msUp", "projects", "ach", "stats", "flags", "settings", "cosmetics"]) if (!s[k] || typeof s[k] !== "object") s[k] = newState()[k];
  s.settings = Object.assign(newState().settings, s.settings);
  return s;
}
function exportSave(s) {
  const json = serialize(s);
  if (typeof btoa === "function") return "COG1." + btoa(unescape(encodeURIComponent(json)));
  return "COG1." + Buffer.from(json, "utf8").toString("base64");
}
function importSave(str) {
  str = String(str || "").trim();
  let json;
  if (str.startsWith("COG1.")) {
    const b = str.slice(5);
    json = typeof atob === "function" ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, "base64").toString("utf8");
  } else json = str;
  return deserialize(json);
}

/* ---------------- formatting ---------------- */
const SUFFIX = ["", "K", "M", "B", "T"];
function letterSuffix(tier) {
  // tier 5 -> aa, 6 -> ab ...
  let n = tier - 5;
  const a = String.fromCharCode(97 + Math.floor(n / 26) % 26);
  const b = String.fromCharCode(97 + (n % 26));
  return a + b;
}
function format(n, notation) {
  if (Number.isNaN(n)) return "0";
  if (!isFinite(n)) return "∞";
  if (n < 0) return "-" + format(-n, notation);
  if (n < 1000) return n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.floor(n).toString();
  const tier = Math.floor(Math.log10(n) / 3);
  if (notation === "scientific") return (n / Math.pow(10, tier * 3)).toFixed(2) + "e" + tier * 3;
  const mant = n / Math.pow(10, tier * 3);
  const suf = tier < SUFFIX.length ? SUFFIX[tier] : letterSuffix(tier);
  return mant.toFixed(mant < 10 ? 2 : mant < 100 ? 1 : 0) + suf;
}
function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return h + "h " + m + "m";
  if (m) return m + "m " + s + "s";
  return s + "s";
}

const api = {
  VERSION, SAVE_KEY, STATIONS, GEARS, JOBS, UPGRADES, BP_UPGRADES, MS_UPGRADES, PROJECTS, ACHIEVEMENTS, STRIKE_AT,
  newState, tensionCap, trainSlots, trainInfo, decayRate, winderRate, tensionFactor, globalMul, stationMul,
  production, baseProduction, stationMilestoneMul, nextMilestone, MILESTONES, tapValue, windAmount, stationCost, stationUnlocked, upgradeVisible, crewCap, autoCost, gearCost,
  wind, buyStation, buyUpgrade, makeGear, clearSlot, moveGear, hireAuto, assignAuto,
  bpGain, msGain, strikeHour, rebuildTower, buyBp, buyMs, buyProject,
  refreshCommissions, commissionProgress, claimCommission, rerollCommission, updateFlags, checkAchievements, tick,
  offlineCapHours, offlineEff, applyOffline, serialize, deserialize, exportSave, importSave, format, formatTime, has, isPro, countJob
};

if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.CogEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
