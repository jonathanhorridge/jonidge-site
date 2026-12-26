/* HexTactics — turn-based tactical roguelike on axial hex grids. Jonidge. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- rng ---------------- */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = Math.random;
const ri = (n) => Math.floor(rng() * n);
const pick = (arr) => arr[ri(arr.length)];

/* ---------------- storage ---------------- */
const KEY = "jonidge.hextactics.v1", RUN_KEY = "jonidge.hextactics.run", PRO_KEY = "jonidge.hextactics.proPreview";
const defaults = () => ({ shards: 0, meta: {}, squad: ["vanguard", "arcanist", "ranger"], best: 0, wins: 0, runs: 0, daily: {}, settings: { sound: true, danger: true, fast: false } });
let save = defaults();
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(defaults(), JSON.parse(raw)); } catch (e) {}
save.settings = Object.assign(defaults().settings, save.settings || {});
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

/* ---------------- audio ---------------- */
const Sound = (() => {
  let ctx = null, master = null;
  function init() { if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = save.settings.sound ? 0.35 : 0; master.connect(ctx.destination); } catch (e) {} }
  function setSound(on) { if (master) master.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.05); }
  function tone(f, d, type = "sine", v = 0.2, slide = 0, delay = 0) { if (!ctx) return; const t0 = ctx.currentTime + delay; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.02); }
  function noise(d, v, f, delay = 0) { if (!ctx) return; const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * d), ctx.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ctx.createBufferSource(); s.buffer = b; const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = f; const g = ctx.createGain(); g.gain.value = v; s.connect(fl); fl.connect(g); g.connect(master); s.start(ctx.currentTime + delay); }
  return { init, setSound,
    click: () => tone(700, 0.05, "square", 0.06), select: () => tone(520, 0.07, "triangle", 0.1),
    move: () => { tone(220, 0.06, "triangle", 0.08); tone(260, 0.06, "triangle", 0.07, 0, 0.06); },
    hit: () => { noise(0.12, 0.35, 1800); tone(160, 0.1, "square", 0.12, -80); },
    miss: () => tone(900, 0.12, "sine", 0.06, 400),
    magic: () => { tone(600, 0.25, "sine", 0.12, 600); tone(900, 0.2, "triangle", 0.08, -300, 0.05); },
    arrow: () => { noise(0.18, 0.15, 5000); tone(1400, 0.08, "triangle", 0.05, -900); },
    heal: () => { tone(520, 0.15, "sine", 0.12); tone(780, 0.2, "sine", 0.1, 0, 0.1); },
    push: () => noise(0.15, 0.25, 700),
    boom: () => { noise(0.5, 0.5, 400); tone(80, 0.4, "sine", 0.2, -40); },
    death: () => tone(300, 0.4, "sawtooth", 0.1, -220),
    turn: () => { tone(440, 0.1, "triangle", 0.1); tone(660, 0.15, "triangle", 0.1, 0, 0.1); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.18, 0, i * 0.13)),
    lose: () => [400, 350, 300, 220].forEach((f, i) => tone(f, 0.35, "sawtooth", 0.1, 0, i * 0.18)) };
})();

/* ---------------- monetization ---------------- */
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }
function setProPreview(on) {
  proPreview = !!on;
  try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview;
  $("#menuPro").textContent = proPreview ? "✦ Pro Active" : "✦ HexTactics Pro";
  $("#menuStatus").textContent = proPreview ? "✦ Pro" : "Free";
  if (!proPreview) { save.squad = save.squad.map(id => HEROES[id] && HEROES[id].pro ? "vanguard" : id); persist(); }
  renderHeroes(); resizeBattle(); drawMap();
}
let selPlan = "yearly";
const PLAN_LABEL = { monthly: "Continue with Monthly", yearly: "Continue with Yearly", lifetime: "Continue with Lifetime" };
function openPaywall(reason) { const r = $("#proReason"); if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true; $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; }); const d = $("#proDialog"); if (!d.open) d.showModal(); }
function closePaywall() { const d = $("#proDialog"); if (d.open) d.close(); }
function restore() { toast(proPreview ? "Pro preview is active in this web demo." : "No previous purchases found in this web demo."); }
window.JonidgeMonetization = {
  app: "hextactics", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); resizeBattle(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); resizeBattle(); }
};

/* ---------------- hex math (axial, pointy top) ---------------- */
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const key = (q, r) => q + "," + r;
const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
function neighbors(h) { return DIRS.map(d => ({ q: h.q + d[0], r: h.r + d[1] })); }
function dirIndex(from, to) { // direction from 'from' toward 'to' approximated by cube angle
  const dq = to.q - from.q, dr = to.r - from.r;
  let best = 0, bd = -Infinity;
  const len = Math.hypot(dq, dr) || 1;
  DIRS.forEach((d, i) => { const dl = Math.hypot(d[0], d[1]); const dot = (dq * d[0] + dr * d[1]) / (len * dl); if (dot > bd) { bd = dot; best = i; } });
  return best;
}
function hexLine(a, b) { // cube lerp
  const n = hexDist(a, b); const res = [];
  const ax = a.q, az = a.r, ay = -ax - az, bx = b.q, bz = b.r, by = -bx - bz;
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n;
    let x = ax + (bx - ax) * t + 1e-6, y = ay + (by - ay) * t + 1e-6, z = az + (bz - az) * t - 2e-6;
    let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
    const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    res.push({ q: rx, r: rz });
  }
  return res;
}

/* ---------------- definitions ---------------- */
const HEROES = {
  vanguard: { name: "Vanguard", icon: "🛡", color: "#5aa9ff", hp: 16, move: 3, desc: "Armoured front-liner who shoves foes into hazards and shields allies.", abilities: ["strike", "shieldbash", "bulwark"] },
  arcanist: { name: "Arcanist", icon: "🔮", color: "#c77dff", hp: 10, move: 3, desc: "Ranged spellcaster with area blasts and frost that slows.", abilities: ["arcbolt", "fireburst", "frostnova"] },
  ranger: { name: "Ranger", icon: "🏹", color: "#7bd88f", hp: 11, move: 4, desc: "Mobile archer with long range, piercing shots and traps.", abilities: ["shot", "piercing", "trap"] },
  chrono: { name: "Chrono-Mage", icon: "⏳", color: "#ffd166", hp: 11, move: 3, pro: true, desc: "Bends time: haste allies, rewind enemy turns and blink across the field.", abilities: ["timebolt", "haste", "blink"] },
  golem: { name: "Golem-Smith", icon: "🗿", color: "#d4a373", hp: 18, move: 2, pro: true, desc: "Heavy smith who raises stone walls and slams the ground.", abilities: ["hammer", "quake", "stonewall"] },
  shadow: { name: "Shadow-Blade", icon: "🗡", color: "#9b8cff", hp: 10, move: 4, pro: true, desc: "Assassin with backstab bonus, shadow step and smoke.", abilities: ["slash", "backstab", "shadowstep"] }
};
const ABIL = {
  strike: { name: "Strike", icon: "⚔", ap: 1, range: 1, kind: "attack", dmg: 4, desc: "Melee attack for 4 damage." },
  shieldbash: { name: "Shield Bash", icon: "🛡", ap: 1, range: 1, kind: "attack", dmg: 2, push: 2, desc: "Deal 2 damage and push the target 2 hexes." },
  bulwark: { name: "Bulwark", icon: "🏰", ap: 1, range: 0, kind: "self", desc: "Gain 4 shield and taunt: nearby enemies prefer you. Heals adjacent allies 1." },
  arcbolt: { name: "Arc Bolt", icon: "✨", ap: 1, range: 4, kind: "attack", dmg: 3, desc: "Magic bolt, range 4, ignores cover." },
  fireburst: { name: "Fireburst", icon: "🔥", ap: 2, range: 3, kind: "aoe", dmg: 3, radius: 1, desc: "Blast a target hex and its neighbours for 3. Ignites crates." },
  frostnova: { name: "Frost Nova", icon: "❄", ap: 1, range: 0, kind: "nova", dmg: 2, radius: 1, desc: "Freeze all adjacent enemies: 2 damage and slowed next turn." },
  shot: { name: "Shot", icon: "🏹", ap: 1, range: 5, kind: "attack", dmg: 3, desc: "Arrow, range 5. Needs line of sight." },
  piercing: { name: "Piercing Shot", icon: "🎯", ap: 2, range: 5, kind: "line", dmg: 3, desc: "Hits every enemy in a straight line." },
  trap: { name: "Snare Trap", icon: "🕸", ap: 1, range: 2, kind: "trap", desc: "Place a trap: enemies stepping on it take 3 damage and are slowed." },
  timebolt: { name: "Time Bolt", icon: "⏳", ap: 1, range: 4, kind: "attack", dmg: 3, slow: true, desc: "3 damage and slows the target." },
  haste: { name: "Haste", icon: "⏩", ap: 1, range: 3, kind: "ally", desc: "Give an ally +1 AP this turn and heal 2." },
  blink: { name: "Blink", icon: "🌀", ap: 1, range: 4, kind: "teleport", desc: "Teleport to any visible hex within 4." },
  hammer: { name: "Hammer", icon: "🔨", ap: 1, range: 1, kind: "attack", dmg: 5, desc: "Heavy melee hit for 5." },
  quake: { name: "Quake", icon: "💥", ap: 2, range: 0, kind: "nova", dmg: 2, radius: 2, push: 1, desc: "Damage and push away all enemies within 2." },
  stonewall: { name: "Stone Wall", icon: "🧱", ap: 1, range: 2, kind: "wall", desc: "Raise a stone wall on an empty hex." },
  slash: { name: "Slash", icon: "🗡", ap: 1, range: 1, kind: "attack", dmg: 3, desc: "Quick melee attack for 3." },
  backstab: { name: "Backstab", icon: "🥷", ap: 1, range: 1, kind: "attack", dmg: 3, backstab: 3, desc: "3 damage, +3 if attacking from the flank or behind." },
  shadowstep: { name: "Shadow Step", icon: "👤", ap: 1, range: 3, kind: "teleport", desc: "Teleport up to 3 hexes; next attack deals +2." }
};
const ENEMIES = {
  grunt: { name: "Grunt", icon: "👺", color: "#e76f51", hp: 7, move: 3, range: 1, dmg: 3, desc: "Basic melee fighter." },
  archer: { name: "Archer", icon: "🎯", color: "#f4a261", hp: 6, move: 3, range: 4, dmg: 3, desc: "Keeps distance and shoots." },
  brute: { name: "Brute", icon: "👹", color: "#c44536", hp: 14, move: 2, range: 1, dmg: 5, push: 1, desc: "Slow, hits hard and pushes." },
  shaman: { name: "Shaman", icon: "🧟", color: "#80b918", hp: 7, move: 3, range: 3, dmg: 2, heal: 3, desc: "Heals wounded allies, otherwise hexes heroes." },
  bomber: { name: "Bomber", icon: "💣", color: "#ff9f1c", hp: 5, move: 4, range: 1, dmg: 5, explode: true, desc: "Rushes in and explodes, hurting everyone nearby." },
  assassin: { name: "Assassin", icon: "🥷", color: "#6d6875", hp: 6, move: 5, range: 1, dmg: 4, flank: true, desc: "Fast; seeks flanks and wounded heroes." },
  sentinel: { name: "Sentinel", icon: "🛡", color: "#8d99ae", hp: 12, move: 2, range: 1, dmg: 3, armor: 1, desc: "Armoured guard, takes 1 less damage." },
  summoner: { name: "Summoner", icon: "🧙", color: "#b5179e", hp: 9, move: 2, range: 3, dmg: 2, summon: true, desc: "Summons wisps and blasts from afar." },
  wisp: { name: "Wisp", icon: "👻", color: "#c8b6ff", hp: 3, move: 4, range: 1, dmg: 2, desc: "Small summoned spirit." },
  boss: { name: "Obsidian Tyrant", icon: "🐲", color: "#ff4d6d", hp: 40, move: 3, range: 1, dmg: 6, boss: true, desc: "Boss: cleaves adjacent heroes and calls meteors." }
};
const RELICS = [
  { id: "blade", icon: "🗡", name: "Honed Blades", desc: "All heroes deal +1 damage." },
  { id: "boots", icon: "👢", name: "Swift Boots", desc: "All heroes +1 movement." },
  { id: "heart", icon: "❤", name: "Stout Heart", desc: "+3 max HP for all heroes." },
  { id: "scope", icon: "🔭", name: "Eagle Scope", desc: "+1 range for ranged abilities." },
  { id: "shield", icon: "🛡", name: "Warding Charm", desc: "Heroes start each battle with 2 shield." },
  { id: "coin", icon: "●", name: "Lucky Purse", desc: "+50% gold from battles." },
  { id: "ap", icon: "⚡", name: "Battle Rhythm", desc: "First turn of each battle: +1 AP for all heroes." },
  { id: "thorns", icon: "🌵", name: "Thorn Mail", desc: "Melee attackers take 1 damage." }
];
const META = [
  { id: "hp", name: "Hardy Recruits", desc: "+1 starting max HP per level", max: 4, cost: [20, 40, 70, 110] },
  { id: "gold", name: "War Chest", desc: "+10 starting gold per level", max: 3, cost: [15, 35, 60] },
  { id: "dmg", name: "Veteran Training", desc: "+1 damage for all heroes", max: 1, cost: [80] },
  { id: "revive", name: "Field Medic", desc: "Revive fallen heroes with 40% HP after each battle", max: 1, cost: [60] },
  { id: "undo", name: "Tactician's Notes", desc: "+2 undos per battle", max: 2, cost: [25, 50] }
];
const metaLvl = (id) => save.meta[id] || 0;
function hasRelicFx(fx) { if (!run) return false; return run.relics.some(id => { if (id === fx) return true; const r = RELICS.find(q => q.id === id); return !!(r && r.fx === fx); }); }

/* ---------------- run & map ---------------- */
let run = null;
const NODE_INFO = { battle: { icon: "⚔", name: "Battle" }, elite: { icon: "💀", name: "Elite" }, camp: { icon: "🔥", name: "Campfire" }, shop: { icon: "🛒", name: "Relic Shop" }, boss: { icon: "🐲", name: "Boss" }, start: { icon: "🚩", name: "Start" } };
function generateMap() {
  const rows = 9; const nodes = []; let id = 0;
  const start = { id: id++, row: 0, x: 0.5, type: "start", next: [] }; nodes.push(start);
  const rowNodes = [[start]];
  for (let r = 1; r < rows; r++) {
    const count = r === rows - 1 ? 1 : 2 + ri(3);
    const arr = [];
    for (let i = 0; i < count; i++) {
      let type = "battle";
      if (r === rows - 1) type = "boss";
      else if (r === rows - 2) type = rng() < 0.5 ? "camp" : "shop";
      else { const t = rng(); type = t < 0.5 ? "battle" : t < 0.66 ? "elite" : t < 0.82 ? "camp" : "shop"; if (r === 1) type = "battle"; }
      const n = { id: id++, row: r, x: (i + 1) / (count + 1), type, next: [] };
      nodes.push(n); arr.push(n);
    }
    rowNodes.push(arr);
  }
  for (let r = 0; r < rows - 1; r++) {
    const a = rowNodes[r], b = rowNodes[r + 1];
    a.forEach(n => { // connect to nearest 1-2
      const sorted = b.slice().sort((p, q) => Math.abs(p.x - n.x) - Math.abs(q.x - n.x));
      n.next.push(sorted[0].id); if (sorted[1] && rng() < 0.55) n.next.push(sorted[1].id);
    });
    b.forEach(m => { if (!a.some(n => n.next.includes(m.id))) { const nearest = a.slice().sort((p, q) => Math.abs(p.x - m.x) - Math.abs(q.x - m.x))[0]; nearest.next.push(m.id); } });
  }
  return { nodes, rows };
}
function newRun(daily) {
  const seedStr = window.__hxSeed ? String(window.__hxSeed) : daily ? "daily-" + todayStr() : "run-" + Date.now() + "-" + Math.floor(Math.random() * 1e9);
  window.__hxSeed = null;
  rng = mulberry(hashStr(seedStr));
  const squad = save.squad.filter(id => HEROES[id] && (!HEROES[id].pro || isPro()));
  while (squad.length < 3) squad.push(["vanguard", "arcanist", "ranger"].find(x => !squad.includes(x)) || "vanguard");
  const hpBonus = metaLvl("hp") + 0;
  run = {
    seed: seedStr, daily: !!daily, map: generateMap(), pos: 0, gold: 20 + metaLvl("gold") * 10, relics: [], depth: 0,
    heroes: squad.slice(0, 3).map((cls, i) => { const h = HEROES[cls]; return { cls, hp: h.hp + hpBonus, maxHp: h.hp + hpBonus, bonusDmg: 0 }; }),
    battlesWon: 0, hard: false, done: false
  };
  save.runs++; persist(); saveRun();
  showMap();
}
function saveRun() { try { if (run && !run.done) localStorage.setItem(RUN_KEY, JSON.stringify({ run, battle: B && B.active && !B.over ? serializeBattle() : null })); else localStorage.removeItem(RUN_KEY); } catch (e) {} }
function loadRun() { try { const raw = localStorage.getItem(RUN_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
function todayStr() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

/* ---------------- battlefield generation ---------------- */
const MW = 9, MH = 11; // offset grid
function makeBoard(seed, depth, kind) {
  rng = mulberry(seed);
  const tiles = {};
  for (let row = 0; row < MH; row++) for (let col = 0; col < MW; col++) {
    const q = col - ((row - (row & 1)) >> 1), r = row;
    tiles[key(q, r)] = { q, r, col, row, terrain: "plain", elev: 0, crate: false };
  }
  const all = Object.values(tiles);
  // elevation blobs
  const hills = 3 + ri(3);
  for (let i = 0; i < hills; i++) {
    const c = pick(all); const rad = 1 + ri(2);
    for (const t of all) { const d = hexDist(c, t); if (d <= rad) t.elev = Math.max(t.elev, d === 0 ? 2 : 1); }
  }
  // forests
  const forests = 3 + ri(3);
  for (let i = 0; i < forests; i++) { const c = pick(all); for (const t of all) if (hexDist(c, t) <= 1 && rng() < 0.75 && t.terrain === "plain") t.terrain = "forest"; }
  // water chasms
  const waters = 1 + ri(3);
  for (let i = 0; i < waters; i++) { let c = pick(all); const len = 3 + ri(3); for (let k = 0; k < len; k++) { if (c.row > 2 && c.row < MH - 3) { c.terrain = "water"; c.elev = 0; } const n = neighbors(c).map(h => tiles[key(h.q, h.r)]).filter(Boolean); c = pick(n) || c; } }
  // lava
  if (depth >= 2 || kind === "elite" || kind === "boss") { const lavas = 1 + ri(2); for (let i = 0; i < lavas; i++) { const c = pick(all); for (const t of all) if (hexDist(c, t) <= (rng() < 0.4 ? 1 : 0) && t.row > 2 && t.row < MH - 3 && t.terrain !== "water") { t.terrain = "lava"; t.elev = 0; } } }
  // crates
  const crates = 3 + ri(4);
  for (let i = 0; i < crates; i++) { const t = pick(all); if (t.terrain === "plain" && t.row > 2 && t.row < MH - 3) t.crate = true; }
  // keep spawn rows clear
  for (const t of all) if (t.row <= 1 || t.row >= MH - 2) { if (t.terrain === "water" || t.terrain === "lava") t.terrain = "plain"; t.crate = false; }
  return tiles;
}
const tileAt = (q, r) => B.tiles[key(q, r)];
const unitAt = (q, r) => B.units.find(u => u.hp > 0 && u.q === q && u.r === r);
const passable = (q, r, mover) => { const t = tileAt(q, r); if (!t) return false; if (t.terrain === "water" || t.crate || t.wall) return false; const u = unitAt(q, r); return !u || u === mover; };

function reachable(unit, steps) {
  const dist = { [key(unit.q, unit.r)]: 0 }; const prev = {}; const queue = [unit];
  while (queue.length) {
    const c = queue.shift(); const d = dist[key(c.q, c.r)];
    if (d >= steps) continue;
    for (const n of neighbors(c)) {
      const k = key(n.q, n.r); if (k in dist) continue;
      if (!passable(n.q, n.r, unit)) continue;
      const t = tileAt(n.q, n.r); const here = tileAt(c.q, c.r);
      if (t.elev - here.elev > 1) continue; // can't climb cliffs of 2
      dist[k] = d + 1; prev[k] = key(c.q, c.r); queue.push(n);
    }
  }
  delete dist[key(unit.q, unit.r)];
  return { dist, prev };
}
function pathTo(prev, from, to) { const path = []; let k = key(to.q, to.r); while (k && k !== key(from.q, from.r)) { path.unshift(k); k = prev[k]; } return path; }
function losClear(a, b) { const line = hexLine(a, b); for (let i = 1; i < line.length - 1; i++) { const t = tileAt(line[i].q, line[i].r); if (!t) return false; if (t.crate || t.wall) return false; if (t.elev >= 2 && t.elev > Math.max(tileAt(a.q, a.r).elev, tileAt(b.q, b.r).elev)) return false; } return true; }

/* ---------------- battle ---------------- */
let B = null;
let uid = 1;
function makeUnit(o) { return Object.assign({ id: uid++, q: 0, r: 0, hp: 1, maxHp: 1, shield: 0, ap: 0, team: "hero", slowed: 0, buff: 0, facing: 0, statuses: {} }, o); }
function heroStats(h) { const d = HEROES[h.cls]; return d; }

function startBattle(node) {
  const kind = node.type;
  const seed = hashStr(run.seed + "-node" + node.id);
  B = { active: true, over: false, node, kind, tiles: makeBoard(seed, run.depth, kind), units: [], turn: 1, phase: "player", sel: null, mode: "move", ability: null, reach: null, targets: [], undoStack: [], undosLeft: 3 + metaLvl("undo") * 2, traps: [], fx: [], log: [], animating: false, result: null };
  rng = mulberry(seed ^ 0x9e3779b9);
  // heroes
  const heroSpots = [];
  for (let col = 0; col < MW; col++) { const row = MH - 1; const q = col - ((row - (row & 1)) >> 1); heroSpots.push({ q, r: row }); }
  const picks = [2, 4, 6];
  run.heroes.forEach((h, i) => {
    const d = HEROES[h.cls];
    let spot = heroSpots[picks[i]];
    if (!passable(spot.q, spot.r)) spot = heroSpots.find(s => passable(s.q, s.r)) || spot;
    const u = makeUnit({ team: "hero", cls: h.cls, name: d.name, icon: d.icon, color: d.color, q: spot.q, r: spot.r, hp: h.hp, maxHp: h.maxHp, move: d.move + (hasRelicFx("boots") ? 1 : 0), heroIdx: i, facing: 2 });
    if (hasRelicFx("shield")) u.shield = 2;
    if (h.hp <= 0) { u.hp = 0; }
    B.units.push(u);
  });
  // enemies
  const pool = ["grunt", "grunt", "archer"];
  if (window.__hxPool) { try { window.__hxPool(pool, run, kind); } catch (e) { console.error(e); } }
  if (run.depth >= 1) pool.push("brute", "assassin");
  if (run.depth >= 2) pool.push("shaman", "bomber");
  if (run.depth >= 3) pool.push("sentinel", "summoner");
  if (run.depth >= 5) pool.push("brute", "assassin", "summoner");
  let count = 3 + Math.min(3, Math.floor(run.depth / 2));
  if (kind === "elite") count += 1;
  const list = [];
  if (kind === "boss") { list.push(window.__hxBoss ? window.__hxBoss(run) : "boss"); count = 3 + Math.min(2, Math.floor(run.depth / 3)); }
  if (kind === "elite") list.push(pick(["brute", "sentinel", "summoner"]));
  while (list.length < count) list.push(pick(pool));
  const spots = [];
  for (let row = 0; row <= 2; row++) for (let col = 0; col < MW; col++) { const q = col - ((row - (row & 1)) >> 1); if (passable(q, row)) spots.push({ q, r: row }); }
  for (let i = spots.length - 1; i > 0; i--) { const j = ri(i + 1); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  const scale = 1 + run.depth * 0.08 + (run.hard ? 0.25 : 0) + (run.asc || 0) * 0.12 + (run.mutScale || 0);
  list.forEach((type, i) => {
    const d = ENEMIES[type]; const s = spots[i]; if (!s) return;
    const hp = Math.round(d.hp * scale * (kind === "elite" && i === 0 ? 1.3 : 1));
    B.units.push(makeUnit({ team: "enemy", cls: type, name: d.name, icon: d.icon, color: d.color, q: s.q, r: s.r, hp, maxHp: hp, move: d.move, facing: 5, elite: kind === "elite" && i === 0 }));
  });
  B.units.filter(u => u.team === "hero" && u.hp > 0).forEach(u => { u.ap = 2 + (hasRelicFx("ap") ? 1 : 0); });
  const first = B.units.find(u => u.team === "hero" && u.hp > 0);
  B.sel = first ? first.id : null;
  showScreen("battle");
  $("#battleTitle").textContent = (kind === "boss" ? "Boss: " : kind === "elite" ? "Elite: " : "") + "Depth " + (run.depth + 1);
  resizeBattle(); refreshBattleUI(); banner(kind === "boss" ? "🐲 Boss Battle!" : "Your turn");
  Sound.turn();
  saveRun();
}
function serializeBattle() { return JSON.parse(JSON.stringify(B, (k, v) => k === "fx" ? [] : v)); }
function snapshotBattle() { return JSON.stringify({ units: B.units, tiles: B.tiles, traps: B.traps, sel: B.sel, undosLeft: B.undosLeft }); }
function pushUndo() { B.undoStack.push(snapshotBattle()); if (B.undoStack.length > 30) B.undoStack.shift(); }
function undo() {
  if (B.phase !== "player" || B.over) return;
  if (!B.undoStack.length) { toast("Nothing to undo"); return; }
  if (B.undosLeft <= 0) { toast("No undos left this battle"); return; }
  const s = JSON.parse(B.undoStack.pop());
  B.units = s.units; B.tiles = s.tiles; B.traps = s.traps; B.sel = s.sel; B.undosLeft = s.undosLeft - 1;
  B.mode = "move"; B.ability = null;
  Sound.click(); refreshBattleUI(); saveRun();
}

const selUnit = () => B.units.find(u => u.id === B.sel);
function heroes() { return B.units.filter(u => u.team === "hero" && u.hp > 0); }
function enemies() { return B.units.filter(u => u.team === "enemy" && u.hp > 0); }

function dmgBonus(u) { let b = 0; if (u.team === "hero") { b += metaLvl("dmg"); if (hasRelicFx("blade")) b += 1; b += run.heroes[u.heroIdx] ? run.heroes[u.heroIdx].bonusDmg : 0; } if (u.elite) b += 1; return b + (u.buff || 0); }
function isFlanking(att, def) { // attacker is on the side/back relative to defender facing
  const d = dirIndex(def, att); const diff = Math.abs(d - (def.facing || 0)); const m = Math.min(diff, 6 - diff);
  return m >= 2;
}
function hitChance(att, def, ranged) {
  let c = 0.9;
  const ta = tileAt(att.q, att.r), td = tileAt(def.q, def.r);
  if (ta && td) { if (ta.elev > td.elev) c += 0.15; if (ta.elev < td.elev && ranged) c -= 0.05; }
  if (td && td.terrain === "forest" && !isFlanking(att, def)) c -= 0.2;
  if (def.slowed) c += 0.05;
  return clamp(c, 0.35, 1);
}
function addFx(o) { o.t = 0; B.fx.push(o); }
function damage(target, amount, src, opts = {}) {
  if (target.hp <= 0) return 0;
  let dmg = amount;
  const armor = ENEMIES[target.cls] && ENEMIES[target.cls].armor || 0;
  dmg = Math.max(1, dmg - armor);
  if (target.shield > 0) { const s = Math.min(target.shield, dmg); target.shield -= s; dmg -= s; }
  target.hp -= dmg;
  addFx({ kind: "text", q: target.q, r: target.r, text: (opts.crit ? "✦" : "") + (dmg > 0 ? "-" + dmg : "shield"), color: opts.crit ? "#ffd166" : "#ff6b6b" });
  if (src) target.facing = dirIndex(target, src);
  if (target.hp <= 0) { target.hp = 0; Sound.death(); addFx({ kind: "poof", q: target.q, r: target.r }); if (ENEMIES[target.cls] && ENEMIES[target.cls].explode && !opts.noExplode) explodeAt(target, 3); }
  return dmg;
}
function explodeAt(u, dmg) {
  Sound.boom(); addFx({ kind: "boom", q: u.q, r: u.r });
  for (const o of B.units) { if (o === u || o.hp <= 0) continue; if (hexDist(o, u) <= 1) damage(o, dmg, null, { noExplode: true }); }
  for (const n of neighbors(u)) { const t = tileAt(n.q, n.r); if (t && t.crate) destroyCrate(t); }
}
function destroyCrate(t) { t.crate = false; addFx({ kind: "boom", q: t.q, r: t.r }); const roll = rng(); if (roll < 0.35) { run.gold += 8; addFx({ kind: "text", q: t.q, r: t.r, text: "+8 ●", color: "#ffd166" }); } else if (roll < 0.6) { const h = heroes().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (h) { h.hp = Math.min(h.maxHp, h.hp + 3); addFx({ kind: "text", q: t.q, r: t.r, text: "potion", color: "#7dffb0" }); } } }
function attack(att, def, base, opts = {}) {
  const ranged = opts.ranged;
  const chance = opts.sure ? 1 : hitChance(att, def, ranged);
  att.facing = dirIndex(att, def);
  if (rng() > chance) { Sound.miss(); addFx({ kind: "text", q: def.q, r: def.r, text: "miss", color: "#cfcfcf" }); return false; }
  let dmg = base + dmgBonus(att);
  const ta = tileAt(att.q, att.r), td = tileAt(def.q, def.r);
  let crit = false;
  if (ta && td && ta.elev > td.elev) dmg += 1;
  if (isFlanking(att, def) && !ranged) { dmg += 1; crit = true; }
  if (opts.backstab && isFlanking(att, def)) { dmg += opts.backstab; crit = true; }
  if (ranged) Sound.arrow(); else Sound.hit();
  addFx({ kind: ranged ? "shot" : "slash", from: { q: att.q, r: att.r }, q: def.q, r: def.r });
  damage(def, dmg, att, { crit });
  if (!ranged && def.hp > 0 && hasRelicFx("thorns") && def.team === "hero" && att.team === "enemy") damage(att, 1, def);
  if (opts.push && def.hp > 0) pushUnit(att, def, opts.push);
  if (opts.slow) def.slowed = 1;
  return true;
}
function pushUnit(from, u, n) {
  const dir = dirIndex(from, u); const d = DIRS[dir];
  Sound.push();
  for (let k = 0; k < n; k++) {
    const nq = u.q + d[0], nr = u.r + d[1]; const t = tileAt(nq, nr);
    if (!t || t.terrain === "water") { if (t && t.terrain === "water") { damage(u, 2, null); addFx({ kind: "text", q: u.q, r: u.r, text: "splash", color: "#7fd4ff" }); } else damage(u, 1, null); break; }
    if (t.crate || t.wall) { damage(u, 2, null); if (t.crate) destroyCrate(t); break; }
    const other = unitAt(nq, nr);
    if (other) { damage(u, 1, null); damage(other, 1, null); break; }
    u.q = nq; u.r = nr;
    if (t.terrain === "lava") { damage(u, 3, null); addFx({ kind: "text", q: u.q, r: u.r, text: "burn", color: "#ff9f1c" }); break; }
  }
}
function moveUnit(u, path) {
  for (const k of path) {
    const [q, r] = k.split(",").map(Number);
    const t = B.tiles[k];
    u.facing = dirIndex(u, { q, r });
    u.q = q; u.r = r;
    if (t.terrain === "lava") { damage(u, 2, null); addFx({ kind: "text", q, r, text: "burn", color: "#ff9f1c" }); }
    const trapIdx = B.traps.findIndex(tr => tr.q === q && tr.r === r);
    if (trapIdx >= 0 && u.team === "enemy") { const tr = B.traps[trapIdx]; B.traps.splice(trapIdx, 1); damage(u, 3, null); u.slowed = 1; addFx({ kind: "text", q, r, text: "trap!", color: "#ffd166" }); }
    if (u.hp <= 0) break;
  }
  Sound.move();
}

/* ability targeting */
function abilityTargets(u, ab) {
  const res = [];
  const range = ab.range + (hasRelicFx("scope") && ab.range >= 3 ? 1 : 0);
  const all = Object.values(B.tiles);
  if (ab.kind === "self" || ab.kind === "nova") { res.push({ q: u.q, r: u.r }); return res; }
  for (const t of all) {
    const d = hexDist(u, t);
    if (d > range || (d === 0 && ab.kind !== "ally")) continue;
    if (ab.kind === "attack" || ab.kind === "line") { const o = unitAt(t.q, t.r); if (!o || o.team === u.team) continue; if (ab.range > 1 && !losClear(u, t)) continue; res.push({ q: t.q, r: t.r }); }
    else if (ab.kind === "aoe") { if (ab.range > 1 && !losClear(u, t)) continue; res.push({ q: t.q, r: t.r }); }
    else if (ab.kind === "ally") { const o = unitAt(t.q, t.r); if (o && o.team === u.team) res.push({ q: t.q, r: t.r }); }
    else if (ab.kind === "teleport" || ab.kind === "trap" || ab.kind === "wall") { if (!unitAt(t.q, t.r) && t.terrain !== "water" && !t.crate && !t.wall && d > 0) res.push({ q: t.q, r: t.r }); }
  }
  return res;
}
function useAbility(u, ab, target) {
  u.ap -= ab.ap;
  switch (ab.kind) {
    case "attack": { const def = unitAt(target.q, target.r); if (def) attack(u, def, ab.dmg, { ranged: ab.range > 1, push: ab.push, slow: ab.slow, backstab: ab.backstab, sure: ab.range > 1 && (ab.name === "Arc Bolt" || ab.sure) }); break; }
    case "line": {
      Sound.arrow();
      const dir = dirIndex(u, target); const d = DIRS[dir]; let q = u.q, r = u.r;
      for (let k = 0; k < 6; k++) { q += d[0]; r += d[1]; const t = tileAt(q, r); if (!t || t.crate || t.wall) break; const o = unitAt(q, r); if (o && o.team !== u.team) damage(o, ab.dmg + dmgBonus(u), u); }
      addFx({ kind: "shot", from: { q: u.q, r: u.r }, q: target.q, r: target.r });
      break;
    }
    case "aoe": {
      Sound.boom(); addFx({ kind: "boom", q: target.q, r: target.r });
      for (const o of B.units) { if (o.hp <= 0 || o.team === u.team) continue; if (hexDist(o, target) <= ab.radius) damage(o, ab.dmg + dmgBonus(u), u); }
      const tt = tileAt(target.q, target.r); if (tt && tt.crate) destroyCrate(tt);
      for (const n of neighbors(target)) { const t = tileAt(n.q, n.r); if (t && t.crate) destroyCrate(t); }
      break;
    }
    case "nova": {
      Sound.magic(); addFx({ kind: "boom", q: u.q, r: u.r, color: ab.name === "Frost Nova" ? "#9fe3ff" : "#d4a373" });
      for (const o of B.units.slice()) {
        if (o.hp <= 0 || o.team === u.team) continue; const d = hexDist(o, u);
        if (d <= ab.radius) { damage(o, ab.dmg + dmgBonus(u), u); if (ab.name === "Frost Nova" || ab.slow) o.slowed = 1; if (ab.push && o.hp > 0) pushUnit(u, o, ab.push); }
      }
      break;
    }
    case "self": {
      Sound.heal(); u.shield += 4; u.taunt = 2;
      for (const n of neighbors(u)) { const o = unitAt(n.q, n.r); if (o && o.team === u.team) { o.hp = Math.min(o.maxHp, o.hp + 1); } }
      addFx({ kind: "text", q: u.q, r: u.r, text: "+4 shield", color: "#7fd4ff" });
      break;
    }
    case "ally": { const o = unitAt(target.q, target.r); if (o) { Sound.heal(); o.ap += 1; o.hp = Math.min(o.maxHp, o.hp + 2); addFx({ kind: "text", q: o.q, r: o.r, text: "+1 AP", color: "#ffd166" }); } break; }
    case "teleport": { Sound.magic(); addFx({ kind: "poof", q: u.q, r: u.r }); u.q = target.q; u.r = target.r; if (ab.name === "Shadow Step" || ab.stepBuff) u.buff = 2; const t = tileAt(u.q, u.r); if (t.terrain === "lava") damage(u, 2, null); break; }
    case "trap": { B.traps.push({ q: target.q, r: target.r }); Sound.click(); break; }
    case "wall": { const t = tileAt(target.q, target.r); t.wall = true; Sound.push(); break; }
  }
  if (u.buff && (ab.kind === "attack")) u.buff = 0;
}

/* ---------------- enemy AI: utility scoring with lookahead-lite ---------------- */
function threatAt(q, r, forTeam) {
  // how much damage enemies of forTeam could deal to a unit standing at q,r
  let threat = 0;
  for (const e of B.units) {
    if (e.hp <= 0 || e.team === forTeam) continue;
    const d = ENEMIES[e.cls] || {}; const range = d.range || 1;
    if (hexDist(e, { q, r }) <= range + e.move) threat += (d.dmg || 2);
  }
  return threat;
}
function aiMoveCandidates(e) {
  const steps = e.slowed ? Math.max(1, e.move - 2) : e.move;
  const { dist, prev } = reachable(e, steps);
  const list = [{ q: e.q, r: e.r, path: [], cost: 0 }];
  for (const k in dist) { const [q, r] = k.split(",").map(Number); list.push({ q, r, path: pathTo(prev, e, { q, r }), cost: dist[k] }); }
  return list;
}
function evaluatePosition(e, pos, d) {
  const t = tileAt(pos.q, pos.r);
  let s = 0;
  if (t.terrain === "lava") s -= 8;
  if (t.terrain === "forest") s += 1.5;
  s += t.elev * 1.2;
  // hazard avoidance: standing next to lava near brutes is ok, but avoid if heroes can push
  for (const n of neighbors(pos)) { const nt = tileAt(n.q, n.r); if (nt && nt.terrain === "lava") { const nearHero = heroes().some(h => hexDist(h, pos) <= 2); if (nearHero) s -= 1.5; } }
  if (!d.boss && d.range > 1) { s -= threatAt(pos.q, pos.r, "enemy") * 0.0; }
  return s;
}
function aiPlan(e) {
  const d = ENEMIES[e.cls];
  const hs = heroes(); if (!hs.length) return null;
  const cands = aiMoveCandidates(e);
  let best = null;
  for (const c of cands) {
    let score = evaluatePosition(e, c, d);
    // target evaluation
    let bestTarget = null, bestTScore = -Infinity;
    if (d.heal) {
      const wounded = enemies().filter(o => o !== e && o.hp < o.maxHp && hexDist(o, c) <= d.range);
      if (wounded.length) { const w = wounded.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; bestTarget = { type: "heal", u: w }; bestTScore = 6 + (1 - w.hp / w.maxHp) * 6; }
    }
    if (d.summon && enemies().length < 7 && rng() < 0.8) {
      const spots = neighbors(c).filter(n => passable(n.q, n.r));
      if (spots.length && (e.summonCd || 0) <= 0) { if (bestTScore < 7) { bestTarget = { type: "summon", at: pick(spots) }; bestTScore = 7; } }
    }
    for (const h of hs) {
      const dist = hexDist(c, h);
      if (dist <= d.range && (d.range === 1 || losClear(c, h))) {
        let ts = 5 + d.dmg;
        ts += (1 - h.hp / h.maxHp) * 6; // focus fire wounded
        if (h.hp <= d.dmg + 1) ts += 8; // kill
        if (h.taunt) ts += 3;
        const ht = tileAt(h.q, h.r), et = tileAt(c.q, c.r);
        if (et.elev > ht.elev) ts += 1.5;
        if (isFlanking({ q: c.q, r: c.r }, h)) ts += d.flank ? 3 : 1;
        // combo synergy: target already attacked this turn
        if (h.lastHitTurn === B.turn) ts += 1.5;
        if (ht.terrain === "forest") ts -= 1;
        if (ts > bestTScore) { bestTScore = ts; bestTarget = { type: "attack", u: h }; }
      }
    }
    if (bestTarget) score += bestTScore; else {
      // approach: prefer getting closer to best target, prefer ranged keeping distance
      let closest = Infinity, tgt = null;
      for (const h of hs) { const dd = hexDist(c, h) + (h.taunt ? -2 : 0); if (dd < closest) { closest = dd; tgt = h; } }
      score -= closest * 1.3;
      if (d.range > 1 && closest < d.range - 1) score -= 1; // ranged keep some distance
      if (d.explode && closest <= 1) score += 4;
      // flanking approach: aim for rear
      if (tgt && d.flank) { const nd = dirIndex(tgt, c); const diff = Math.abs(nd - (tgt.facing || 0)); if (Math.min(diff, 6 - diff) >= 2) score += 1.5; }
    }
    // avoid ending adjacent if ranged and no shot
    score += rng() * 0.3;
    if (!best || score > best.score) best = { score, c, target: bestTarget };
  }
  return best;
}
function aiAct(e) {
  const d = ENEMIES[e.cls];
  if (e.hp <= 0) return;
  if (e.summonCd > 0) e.summonCd--;
  const plan = aiPlan(e);
  if (!plan) return;
  if (plan.c.path.length) moveUnit(e, plan.c.path);
  if (e.hp <= 0) return;
  // re-evaluate target after moving
  const hs = heroes();
  if (d.boss) { bossAct(e); return; }
  let acted = false;
  if (d.heal) {
    const wounded = enemies().filter(o => o !== e && o.hp < o.maxHp && hexDist(o, e) <= d.range).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) { wounded.hp = Math.min(wounded.maxHp, wounded.hp + d.heal); Sound.heal(); addFx({ kind: "text", q: wounded.q, r: wounded.r, text: "+" + d.heal, color: "#7dffb0" }); acted = true; }
  }
  if (!acted && d.summon && (e.summonCd || 0) <= 0 && enemies().length < 7) {
    const spots = neighbors(e).filter(n => passable(n.q, n.r));
    if (spots.length) { const s = pick(spots); const w = ENEMIES.wisp; B.units.push(makeUnit({ team: "enemy", cls: "wisp", name: w.name, icon: w.icon, color: w.color, q: s.q, r: s.r, hp: w.hp, maxHp: w.hp, move: w.move })); e.summonCd = 2; Sound.magic(); addFx({ kind: "poof", q: s.q, r: s.r }); acted = true; }
  }
  if (!acted && d.explode) {
    if (hs.some(h => hexDist(h, e) <= 1) || (enemies().length === 1 && hs.some(h => hexDist(h, e) <= 2))) { explodeAt(e, d.dmg); e.hp = 0; acted = true; }
  }
  if (!acted) {
    let target = null, bs = -Infinity;
    for (const h of hs) { const dist = hexDist(e, h); if (dist <= d.range && (d.range === 1 || losClear(e, h))) { let s = (1 - h.hp / h.maxHp) * 5 + (h.taunt ? 3 : 0) + (isFlanking(e, h) ? 1 : 0); if (s > bs) { bs = s; target = h; } } }
    if (target) { attack(e, target, d.dmg, { ranged: d.range > 1, push: d.push }); target.lastHitTurn = B.turn; acted = true; if (d.boss) {} }
  }
}
function bossAct(e) {
  const d = ENEMIES[e.cls] || ENEMIES.boss; const hs = heroes();
  // cleave all adjacent heroes
  const adj = hs.filter(h => hexDist(h, e) <= 1);
  if (adj.length) { for (const h of adj) attack(e, h, d.dmg, { push: 1 }); }
  else {
    const t = hs.slice().sort((a, b) => hexDist(a, e) - hexDist(b, e))[0];
    if (t && hexDist(t, e) <= 4 && losClear(e, t)) { Sound.magic(); addFx({ kind: "shot", from: { q: e.q, r: e.r }, q: t.q, r: t.r }); damage(t, 3, e); }
  }
  // meteor every other turn on a hero position
  if (B.turn % 2 === 0 && hs.length) {
    const t = pick(hs); Sound.boom(); addFx({ kind: "boom", q: t.q, r: t.r });
    for (const h of heroes()) if (hexDist(h, t) <= 1) damage(h, 3, null);
    addFx({ kind: "text", q: t.q, r: t.r, text: "meteor", color: "#ff9f1c" });
  }
  if (B.turn % 3 === 0) { const spots = neighbors(e).filter(n => passable(n.q, n.r)); if (spots.length && enemies().length < 7) { const s = spots[0]; const g = ENEMIES.grunt; B.units.push(makeUnit({ team: "enemy", cls: "grunt", name: g.name, icon: g.icon, color: g.color, q: s.q, r: s.r, hp: g.hp, maxHp: g.hp, move: g.move })); } }
}

let enemyTimer = 0;
function endPlayerTurn() {
  if (!B || B.phase !== "player" || B.over) return;
  B.phase = "enemy"; B.undoStack = []; B.mode = "move"; B.ability = null;
  refreshBattleUI(); banner("Enemy turn");
  const queue = enemies().slice();
  const stepNext = () => {
    if (B.over) return;
    if (!heroes().length) { endBattle(false); return; }
    const e = queue.shift();
    if (!e) { startPlayerTurn(); return; }
    if (e.hp > 0) {
      if (e.slowed) { e.slowed = 0; }
      aiAct(e);
      refreshBattleUI();
    }
    enemyTimer = setTimeout(stepNext, save.settings.fast ? 160 : 420);
  };
  enemyTimer = setTimeout(stepNext, 500);
}
function startPlayerTurn() {
  if (!heroes().length) { endBattle(false); return; }
  if (!enemies().length) { endBattle(true); return; }
  B.turn++; B.phase = "player";
  for (const h of heroes()) { h.ap = 2; if (h.slowed) { h.ap = 1; h.slowed = 0; } if (h.taunt) h.taunt--; }
  const f = heroes()[0]; B.sel = f ? f.id : null; B.mode = "move";
  banner("Turn " + B.turn + " · Your turn"); Sound.turn();
  refreshBattleUI(); saveRun();
}
function checkBattleEnd() {
  if (B.over) return;
  if (!enemies().length) endBattle(true);
  else if (!heroes().length) endBattle(false);
}

/* ---------------- rendering battle ---------------- */
const bc = $("#battle"), bx = bc.getContext("2d");
let BW = 0, BH = 0, BDPR = 1, hexSize = 24, originX = 0, originY = 0;
function resizeBattle() {
  const r = bc.getBoundingClientRect(); BW = r.width; BH = r.height; BDPR = Math.min(2, window.devicePixelRatio || 1);
  if (!BW || !BH) return;
  bc.width = Math.round(BW * BDPR); bc.height = Math.round(BH * BDPR);
  hexSize = Math.min((BW - 12) / (Math.sqrt(3) * (MW + 0.5)), (BH - 20) / (1.5 * MH + 0.5));
  const boardW = Math.sqrt(3) * hexSize * (MW + 0.5), boardH = hexSize * (1.5 * MH + 0.5);
  originX = (BW - boardW) / 2 + Math.sqrt(3) * hexSize * 0.75;
  originY = (BH - boardH) / 2 + hexSize;
}
window.addEventListener("resize", () => { resizeBattle(); drawMap(); });
function hexToPx(q, r) { const col = q + ((r - (r & 1)) >> 1); return [originX + Math.sqrt(3) * hexSize * (col + 0.5 * (r & 1)), originY + 1.5 * hexSize * r]; }
function pxToHex(x, y) { let best = null, bd = Infinity; for (const t of Object.values(B.tiles)) { const [px, py] = hexToPx(t.q, t.r); const d = (px - x) ** 2 + (py - y - t.elev * hexSize * 0.18) ** 2; if (d < bd) { bd = d; best = t; } } return bd < (hexSize * 1.1) ** 2 ? best : null; }
function hexPath(cx, cy, s) { bx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); const x = cx + s * Math.cos(a), y = cy + s * Math.sin(a); if (i === 0) bx.moveTo(x, y); else bx.lineTo(x, y); } bx.closePath(); }
function drawBattle(now) {
  if (!B || $("#scrBattle").hidden) return;
  bx.setTransform(BDPR, 0, 0, BDPR, 0, 0);
  bx.fillStyle = "#0d0a1a"; bx.fillRect(0, 0, BW, BH);
  const tiles = Object.values(B.tiles).sort((a, b) => a.row - b.row);
  const sel = selUnit();
  let reach = null, targets = [];
  if (B.phase === "player" && sel && sel.hp > 0) {
    if (B.mode === "move" && sel.ap > 0) reach = reachable(sel, sel.ap * sel.move);
    if (B.mode === "ability" && B.ability) targets = abilityTargets(sel, B.ability);
  }
  const tset = new Set(targets.map(t => key(t.q, t.r)));
  for (const t of tiles) {
    const [cx, cy0] = hexToPx(t.q, t.r); const lift = t.elev * hexSize * 0.18; const cy = cy0 - lift;
    // side (elevation)
    if (t.elev > 0) { hexPath(cx, cy0 + hexSize * 0.12, hexSize * 0.96); bx.fillStyle = t.elev === 2 ? "#3b3458" : "#2e2947"; bx.fill(); }
    hexPath(cx, cy, hexSize * 0.96);
    let col = "#3a3457";
    if (t.terrain === "forest") col = "#2f5a3a";
    else if (t.terrain === "water") col = "#1f4f80";
    else if (t.terrain === "lava") col = ((now / 400 | 0) + t.q) % 2 ? "#c2410c" : "#ea580c";
    if (t.elev === 1 && t.terrain === "plain") col = "#4a4368";
    if (t.elev === 2 && t.terrain === "plain") col = "#5b537d";
    bx.fillStyle = col; bx.fill();
    bx.strokeStyle = "rgba(255,255,255,.08)"; bx.lineWidth = 1; bx.stroke();
    if (t.terrain === "forest") { bx.fillStyle = "#1f7a3a"; for (const [dx, dy] of [[-0.25, 0.1], [0.2, -0.05], [0, 0.3]]) { bx.beginPath(); bx.moveTo(cx + dx * hexSize, cy + (dy - 0.45) * hexSize); bx.lineTo(cx + (dx - 0.18) * hexSize, cy + (dy + 0.15) * hexSize); bx.lineTo(cx + (dx + 0.18) * hexSize, cy + (dy + 0.15) * hexSize); bx.fill(); } }
    if (t.terrain === "water") { bx.strokeStyle = "rgba(160,220,255,.35)"; bx.beginPath(); bx.moveTo(cx - hexSize * 0.4, cy); bx.quadraticCurveTo(cx, cy - 4, cx + hexSize * 0.4, cy); bx.stroke(); }
    if (t.crate) { const s = hexSize * 0.45; bx.fillStyle = "#a0714a"; bx.fillRect(cx - s, cy - s, s * 2, s * 2); bx.strokeStyle = "#5e3d22"; bx.lineWidth = 2; bx.strokeRect(cx - s, cy - s, s * 2, s * 2); bx.beginPath(); bx.moveTo(cx - s, cy - s); bx.lineTo(cx + s, cy + s); bx.moveTo(cx + s, cy - s); bx.lineTo(cx - s, cy + s); bx.stroke(); }
    if (t.wall) { const s = hexSize * 0.55; bx.fillStyle = "#8d8d99"; bx.fillRect(cx - s, cy - s * 0.7, s * 2, s * 1.4); bx.strokeStyle = "#555"; bx.strokeRect(cx - s, cy - s * 0.7, s * 2, s * 1.4); }
    if (t.elev > 0) { bx.fillStyle = "rgba(255,255,255,.55)"; bx.font = "bold " + Math.round(hexSize * 0.3) + "px system-ui"; bx.textAlign = "left"; bx.fillText(t.elev === 2 ? "▲▲" : "▲", cx - hexSize * 0.75, cy + hexSize * 0.55); }
    // highlights
    const k = key(t.q, t.r);
    if (reach && k in reach.dist) { hexPath(cx, cy, hexSize * 0.9); bx.fillStyle = "rgba(90,169,255,.32)"; bx.fill(); }
    if (tset.has(k)) { hexPath(cx, cy, hexSize * 0.9); bx.fillStyle = B.ability && (B.ability.kind === "teleport" || B.ability.kind === "ally" || B.ability.kind === "trap" || B.ability.kind === "wall") ? "rgba(125,255,176,.35)" : "rgba(255,80,80,.38)"; bx.fill(); }
  }
  for (const tr of B.traps) { const [cx, cy] = hexToPx(tr.q, tr.r); bx.font = Math.round(hexSize * 0.7) + "px system-ui"; bx.textAlign = "center"; bx.fillText("🕸", cx, cy + hexSize * 0.25); }
  // units
  const units = B.units.filter(u => u.hp > 0).sort((a, b) => a.r - b.r);
  for (const u of units) {
    const t = tileAt(u.q, u.r); const [cx, cy0] = hexToPx(u.q, u.r); const cy = cy0 - (t ? t.elev : 0) * hexSize * 0.18;
    const rad = hexSize * 0.62;
    bx.fillStyle = "rgba(0,0,0,.35)"; bx.beginPath(); bx.ellipse(cx, cy + rad * 0.7, rad * 0.9, rad * 0.35, 0, 0, Math.PI * 2); bx.fill();
    bx.beginPath(); bx.arc(cx, cy, rad, 0, Math.PI * 2); bx.fillStyle = u.color; bx.fill();
    bx.lineWidth = u.id === B.sel && B.phase === "player" ? 3.5 : 2.5; bx.strokeStyle = u.id === B.sel && B.phase === "player" ? "#ffe08a" : u.team === "hero" ? "#eaf4ff" : "#3a0d14"; bx.stroke();
    if (u.elite || (ENEMIES[u.cls] && ENEMIES[u.cls].boss)) { bx.lineWidth = 2; bx.strokeStyle = "#ffd166"; bx.beginPath(); bx.arc(cx, cy, rad + 3, 0, Math.PI * 2); bx.stroke(); }
    bx.font = Math.round(rad * 1.15) + "px system-ui"; bx.textAlign = "center"; bx.textBaseline = "middle"; bx.fillText(u.icon, cx, cy + 1); bx.textBaseline = "alphabetic";
    // hp bar
    const w = rad * 1.8, h = Math.max(4, hexSize * 0.14);
    bx.fillStyle = "rgba(0,0,0,.6)"; bx.fillRect(cx - w / 2, cy + rad + 2, w, h);
    bx.fillStyle = u.team === "hero" ? "#4ade80" : "#f87171"; bx.fillRect(cx - w / 2, cy + rad + 2, w * clamp(u.hp / u.maxHp, 0, 1), h);
    if (u.shield > 0) { bx.fillStyle = "#7fd4ff"; bx.fillRect(cx - w / 2, cy + rad + 2 + h, w * clamp(u.shield / 6, 0.1, 1), 2); }
    bx.fillStyle = "#fff"; bx.font = "bold " + Math.round(h * 1.6) + "px system-ui"; bx.fillText(String(u.hp), cx + w / 2 + 6, cy + rad + 4 + h);
    if (u.team === "hero") { for (let i = 0; i < u.ap; i++) { bx.fillStyle = "#ffd166"; bx.beginPath(); bx.arc(cx - rad * 0.6 + i * 6, cy - rad - 4, 2.5, 0, Math.PI * 2); bx.fill(); } }
    if (u.slowed) { bx.font = Math.round(hexSize * 0.35) + "px system-ui"; bx.fillText("❄", cx + rad * 0.8, cy - rad * 0.6); }
    if (u.taunt) { bx.font = Math.round(hexSize * 0.35) + "px system-ui"; bx.fillText("❗", cx - rad * 0.8, cy - rad * 0.6); }
  }
  // fx
  const dt = save.settings.fast ? 0.06 : 0.035;
  for (const f of B.fx) {
    f.t += dt;
    const [cx, cy] = hexToPx(f.q, f.r);
    if (f.kind === "text") { bx.globalAlpha = clamp(1 - f.t, 0, 1); bx.fillStyle = f.color; bx.font = "bold " + Math.round(hexSize * 0.5) + "px system-ui"; bx.textAlign = "center"; bx.fillText(f.text, cx, cy - hexSize * 0.6 - f.t * hexSize); bx.globalAlpha = 1; }
    else if (f.kind === "boom") { bx.globalAlpha = clamp(1 - f.t, 0, 1); bx.strokeStyle = f.color || "#ffb347"; bx.lineWidth = 3; bx.beginPath(); bx.arc(cx, cy, hexSize * (0.4 + f.t * 1.4), 0, Math.PI * 2); bx.stroke(); bx.globalAlpha = 1; }
    else if (f.kind === "poof") { bx.globalAlpha = clamp(1 - f.t, 0, 1); bx.fillStyle = "rgba(220,220,255,.6)"; bx.beginPath(); bx.arc(cx, cy, hexSize * (0.3 + f.t), 0, Math.PI * 2); bx.fill(); bx.globalAlpha = 1; }
    else if (f.kind === "shot" || f.kind === "slash") { const [fx, fy] = hexToPx(f.from.q, f.from.r); bx.globalAlpha = clamp(1 - f.t, 0, 1); bx.strokeStyle = f.kind === "shot" ? "#fff3b0" : "#ffffff"; bx.lineWidth = 3; bx.beginPath(); bx.moveTo(fx, fy); bx.lineTo(fx + (cx - fx) * Math.min(1, f.t * 2), fy + (cy - fy) * Math.min(1, f.t * 2)); bx.stroke(); bx.globalAlpha = 1; }
  }
  B.fx = B.fx.filter(f => f.t < 1);
}

/* ---------------- battle input ---------------- */
bc.addEventListener("pointerdown", (e) => {
  Sound.init();
  if (!B || B.over || B.phase !== "player") return;
  const r = bc.getBoundingClientRect();
  const t = pxToHex(e.clientX - r.left, e.clientY - r.top);
  if (!t) return;
  onHexTap(t);
});
function onHexTap(t) {
  const sel = selUnit();
  const u = unitAt(t.q, t.r);
  if (B.mode === "ability" && B.ability && sel) {
    const targets = abilityTargets(sel, B.ability);
    if (targets.some(x => x.q === t.q && x.r === t.r)) {
      if (sel.ap < B.ability.ap) { toast("Not enough AP"); return; }
      pushUndo();
      useAbility(sel, B.ability, t);
      B.mode = "move"; B.ability = null;
      checkBattleEnd(); refreshBattleUI(); saveRun();
      return;
    }
  }
  if (u && u.team === "hero") { B.sel = u.id; B.mode = "move"; B.ability = null; Sound.select(); refreshBattleUI(); return; }
  if (u && u.team === "enemy") { B.inspect = u.id; refreshBattleUI(u); return; }
  if (sel && sel.hp > 0 && sel.ap > 0) {
    const reach = reachable(sel, sel.ap * sel.move);
    const k = key(t.q, t.r);
    if (k in reach.dist) {
      pushUndo();
      const path = pathTo(reach.prev, sel, t);
      const steps = path.length; const cost = Math.ceil(steps / sel.move);
      moveUnit(sel, path);
      sel.ap = Math.max(0, sel.ap - cost);
      checkBattleEnd(); refreshBattleUI(); saveRun();
    }
  }
}

/* ---------------- battle UI ---------------- */
function banner(text) { const b = $("#banner"); b.textContent = text; b.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, 1400); }
function refreshBattleUI(inspect) {
  if (!B) return;
  $("#turnLabel").textContent = "Turn " + B.turn + " · " + (B.phase === "player" ? "Your turn" : "Enemy turn") + " · Enemies " + enemies().length;
  $("#undoBtn").disabled = B.phase !== "player" || !B.undoStack.length || B.undosLeft <= 0;
  $("#undoBtn").textContent = "↶ Undo (" + B.undosLeft + ")";
  $("#endTurnBtn").disabled = B.phase !== "player" || B.over;
  const card = $("#unitCard");
  const u = inspect || selUnit();
  if (u) {
    const t = tileAt(u.q, u.r);
    const d = u.team === "hero" ? HEROES[u.cls] : ENEMIES[u.cls];
    card.innerHTML = "<b>" + u.icon + " " + u.name + (u.elite ? " (Elite)" : "") + "</b><span>HP " + u.hp + "/" + u.maxHp + (u.shield ? " · Shield " + u.shield : "") + (u.team === "hero" ? " · AP " + u.ap + "/2 · Move " + u.move + "/AP" : " · Move " + u.move + " · Range " + (d.range || 1)) + "</span><span class=\"muted\">" + (t.elev ? "Elevation " + t.elev + " · " : "") + (t.terrain !== "plain" ? t.terrain + " · " : "") + (d.desc || "") + "</span>";
  } else card.innerHTML = "<span class=\"muted\">Tap a hero to select it.</span>";
  const bar = $("#actionBar"); bar.innerHTML = "";
  const sel = selUnit();
  if (!sel || sel.hp <= 0 || B.phase !== "player") { B.units.filter(x => x.team === "hero").forEach(h => { const b = document.createElement("button"); b.type = "button"; b.className = "act"; b.innerHTML = "<span class=\"ico\">" + h.icon + "</span>" + h.name + "<small>" + (h.hp > 0 ? h.hp + " HP" : "fallen") + "</small>"; b.addEventListener("click", () => { if (h.hp > 0) { B.sel = h.id; refreshBattleUI(); } }); bar.appendChild(b); }); return; }
  const mv = document.createElement("button"); mv.type = "button"; mv.className = "act" + (B.mode === "move" ? " sel" : ""); mv.innerHTML = "<span class=\"ico\">👣</span>Move<small>1 AP / " + sel.move + " hexes</small>";
  mv.addEventListener("click", () => { B.mode = "move"; B.ability = null; refreshBattleUI(); });
  bar.appendChild(mv);
  for (const aid of HEROES[sel.cls].abilities) {
    const ab = ABIL[aid];
    const b = document.createElement("button"); b.type = "button"; b.className = "act" + (B.mode === "ability" && B.ability === ab ? " sel" : "");
    b.disabled = sel.ap < ab.ap;
    b.innerHTML = "<span class=\"ico\">" + ab.icon + "</span>" + ab.name + "<small>" + ab.ap + " AP</small>";
    b.title = ab.desc;
    b.addEventListener("click", () => { if (B.mode === "ability" && B.ability === ab) { B.mode = "move"; B.ability = null; } else { B.mode = "ability"; B.ability = ab; toast(ab.desc); } Sound.click(); refreshBattleUI(); });
    bar.appendChild(b);
  }
  // hero switch buttons
  B.units.filter(x => x.team === "hero" && x.id !== sel.id).forEach(h => { const b = document.createElement("button"); b.type = "button"; b.className = "act"; b.innerHTML = "<span class=\"ico\">" + h.icon + "</span>" + h.name + "<small>" + (h.hp > 0 ? "AP " + h.ap : "fallen") + "</small>"; b.disabled = h.hp <= 0; b.addEventListener("click", () => { B.sel = h.id; B.mode = "move"; B.ability = null; refreshBattleUI(); }); bar.appendChild(b); });
}
$("#undoBtn").addEventListener("click", undo);
$("#endTurnBtn").addEventListener("click", () => { Sound.init(); endPlayerTurn(); });
$("#battleMenu").addEventListener("click", () => { saveRun(); showScreen("menu"); renderMenu(); });
window.addEventListener("keydown", (e) => {
  if (!B || $("#scrBattle").hidden) return;
  if (e.code === "KeyU") undo();
  if (e.code === "KeyE") endPlayerTurn();
  if (["Digit1", "Digit2", "Digit3"].includes(e.code)) { const hs = B.units.filter(u => u.team === "hero" && u.hp > 0); const h = hs[+e.code.slice(-1) - 1]; if (h) { B.sel = h.id; B.mode = "move"; refreshBattleUI(); } }
  if (e.code === "Escape") { saveRun(); showScreen("menu"); renderMenu(); }
});

/* ---------------- battle end & rewards ---------------- */
function syncHeroesFromBattle() {
  for (const u of B.units) if (u.team === "hero") { const h = run.heroes[u.heroIdx]; h.hp = u.hp; h.maxHp = u.maxHp; }
  if (metaLvl("revive")) run.heroes.forEach(h => { if (h.hp <= 0) h.hp = Math.max(1, Math.round(h.maxHp * 0.4)); });
}
function endBattle(won) {
  if (B.over) return;
  B.over = true; clearTimeout(enemyTimer);
  syncHeroesFromBattle();
  if (won) {
    Sound.win();
    let gold = 15 + run.depth * 3 + (B.kind === "elite" ? 15 : 0) + (B.kind === "boss" ? 50 : 0);
    if (hasRelicFx("coin")) gold = Math.round(gold * 1.5);
    run.gold += gold; run.battlesWon++;
    run.heroes.forEach(h => { if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + 2); });
    if (B.kind === "boss") { run.pos = B.node.id; saveRun(); setTimeout(() => victory(), 800); return; }
    run.pos = B.node.id; run.depth++;
    saveRun();
    setTimeout(() => rewardDialog(gold), 800);
  } else {
    Sound.lose();
    setTimeout(() => defeat(), 800);
  }
}
function openEvt(title, bodyHtml, actions) {
  $("#evtTitle").textContent = title; $("#evtBody").innerHTML = bodyHtml;
  const a = $("#evtActions"); a.innerHTML = "";
  actions.forEach(ac => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + (ac.primary ? "primary" : ""); b.innerHTML = ac.label; b.disabled = !!ac.disabled; b.addEventListener("click", ac.fn); a.appendChild(b); });
  const d = $("#evtDialog"); if (!d.open) d.showModal();
}
function closeEvt() { const d = $("#evtDialog"); if (d.open) d.close(); }
function rewardDialog(gold) {
  const offerRelic = B.kind === "elite" || rng() < 0.45;
  if (offerRelic) {
    const avail = RELICS.filter(r => !run.relics.includes(r.id));
    const n = isPro() ? 4 : 3;
    const choices = []; while (choices.length < Math.min(n, avail.length)) { const r = pick(avail); if (!choices.includes(r)) choices.push(r); }
    openEvt("Victory! +" + gold + " ●", "<p class=\"muted\">Choose a relic:</p><div class=\"choices\">" + choices.map((c, i) => "<button type=\"button\" class=\"choice\" data-relic=\"" + i + "\"><span class=\"ico\">" + c.icon + "</span><div><b>" + c.name + "</b><small>" + c.desc + "</small></div></button>").join("") + "</div>", [{ label: "Skip relic", fn: () => { closeEvt(); showMap(); } }]);
    $$("[data-relic]").forEach(b => b.addEventListener("click", () => { const c = choices[+b.dataset.relic]; run.relics.push(c.id); if (c.id === "heart") run.heroes.forEach(h => { h.maxHp += 3; if (h.hp > 0) h.hp += 3; }); Sound.heal(); closeEvt(); saveRun(); showMap(); }));
  } else {
    openEvt("Victory! +" + gold + " ●", "<p class=\"muted\">Your squad recovers 2 HP each.</p>", [{ label: "Continue", primary: true, fn: () => { closeEvt(); showMap(); } }]);
  }
}
function shardsFor(victory) { let s = run.battlesWon * 4 + run.depth * 2 + (victory ? 30 : 0); if (isPro()) s *= 2; return s; }
function victory() {
  run.done = true; const s = shardsFor(true); save.shards += s; save.wins++; save.best = Math.max(save.best, run.depth + 1);
  if (run.daily) save.daily[todayStr()] = "won";
  persist(); saveRun();
  openEvt("🏆 Campaign Complete!", "<p>The Obsidian Tyrant has fallen.</p><p>Battles won: " + run.battlesWon + "<br>Shards earned: <b>◆ " + s + "</b>" + (isPro() ? " (Pro ×2)" : "") + "</p>", [{ label: "Back to Menu", primary: true, fn: () => { closeEvt(); showScreen("menu"); renderMenu(); } }]);
}
function defeat() {
  run.done = true; const s = shardsFor(false); save.shards += s; save.best = Math.max(save.best, run.depth);
  if (run.daily && !save.daily[todayStr()]) save.daily[todayStr()] = "lost";
  persist(); saveRun();
  openEvt("💀 Squad Defeated", "<p>Your run ends at depth " + (run.depth + 1) + ".</p><p>Shards earned: <b>◆ " + s + "</b>" + (isPro() ? " (Pro ×2)" : "") + "</p><p class=\"muted small-txt\">Spend shards on permanent upgrades in Heroes &amp; Upgrades.</p>", [{ label: "Back to Menu", primary: true, fn: () => { closeEvt(); showScreen("menu"); renderMenu(); } }]);
}

/* ---------------- campaign map ---------------- */
const mc = $("#mapCanvas"), mx = mc.getContext("2d");
function showMap() { B && (B.active = false); showScreen("map"); renderMapSquad(); drawMap(); saveRun(); }
function renderMapSquad() {
  $("#mapGold").textContent = "● " + run.gold;
  $("#mapTitle").textContent = (run.daily ? "Daily · " : "Campaign · ") + "Depth " + run.depth;
  $("#mapSquad").innerHTML = run.heroes.map(h => { const d = HEROES[h.cls]; return "<div class=\"squad-chip\"><b>" + d.icon + " " + d.name + "</b>" + (h.hp > 0 ? h.hp + "/" + h.maxHp : "fallen") + "<div class=\"hpbar\"><i style=\"width:" + (100 * Math.max(0, h.hp) / h.maxHp) + "%\"></i></div></div>"; }).join("") + (run.relics.length ? "<div class=\"squad-chip\"><b>Relics</b>" + run.relics.map(id => RELICS.find(r => r.id === id).icon).join(" ") + "</div>" : "");
}
let mapHit = [];
function drawMap() {
  if (!run || $("#scrMap").hidden) return;
  const wrap = mc.parentElement.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = wrap.width, H = Math.max(300, wrap.height);
  mc.width = W * dpr; mc.height = H * dpr; mx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mx.clearRect(0, 0, W, H);
  const rows = run.map.rows; const top = 30, bottom = H - 30;
  const pos = (n) => [30 + n.x * (W - 60), bottom - (n.row / (rows - 1)) * (bottom - top)];
  const cur = run.map.nodes[run.pos];
  mx.lineWidth = 3;
  for (const n of run.map.nodes) for (const m of n.next) { const a = pos(n), b = pos(run.map.nodes[m]); mx.strokeStyle = n.id === cur.id ? "rgba(242,179,61,.8)" : "rgba(255,255,255,.15)"; mx.beginPath(); mx.moveTo(a[0], a[1]); mx.lineTo(b[0], b[1]); mx.stroke(); }
  mapHit = [];
  for (const n of run.map.nodes) {
    const [x, y] = pos(n); const avail = cur.next.includes(n.id);
    mx.beginPath(); mx.arc(x, y, 20, 0, Math.PI * 2);
    mx.fillStyle = n.id === cur.id ? "#f2b33d" : avail ? "#6d4aff" : n.row < cur.row || (n.row === cur.row && n.id !== cur.id) ? "#2a2448" : "#3b3266";
    mx.fill();
    if (avail) { mx.strokeStyle = "#ffe08a"; mx.lineWidth = 3; mx.stroke(); }
    mx.font = "20px system-ui"; mx.textAlign = "center"; mx.textBaseline = "middle"; mx.fillStyle = "#fff"; mx.fillText(NODE_INFO[n.type].icon, x, y + 1); mx.textBaseline = "alphabetic";
    if (avail) mapHit.push({ n, x, y });
  }
}
mc.addEventListener("pointerdown", (e) => {
  Sound.init();
  const r = mc.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
  const hit = mapHit.find(h => Math.hypot(h.x - x, h.y - y) < 26);
  if (hit) enterNode(hit.n);
});
function enterNode(n) {
  Sound.click();
  if (n.type === "battle" || n.type === "elite" || n.type === "boss") { startBattle(n); return; }
  run.pos = n.id; run.depth++;
  if (n.type === "camp") {
    openEvt("🔥 Campfire", "<p class=\"muted\">Rest and recover, or train to grow stronger.</p>", [
      { label: "Rest: heal 40% HP", primary: true, fn: () => { run.heroes.forEach(h => { if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + Math.ceil(h.maxHp * 0.4)); }); closeEvt(); saveRun(); showMap(); } },
      { label: "Train: +1 damage for a random hero", fn: () => { const alive = run.heroes.filter(h => h.hp > 0); if (alive.length) pick(alive).bonusDmg += 1; closeEvt(); saveRun(); showMap(); } },
      { label: "Revive a fallen hero (half HP)", disabled: !run.heroes.some(h => h.hp <= 0), fn: () => { const f = run.heroes.find(h => h.hp <= 0); if (f) f.hp = Math.ceil(f.maxHp / 2); closeEvt(); saveRun(); showMap(); } }
    ]);
  } else if (n.type === "shop") {
    const avail = RELICS.filter(r => !run.relics.includes(r.id));
    const offers = []; while (offers.length < Math.min(3, avail.length)) { const r = pick(avail); if (!offers.includes(r)) offers.push(r); }
    const price = (r) => 30 + RELICS.indexOf(r) * 3;
    openEvt("🛒 Relic Shop", "<p class=\"muted\">Gold: ● " + run.gold + "</p><div class=\"choices\">" + offers.map((c, i) => "<button type=\"button\" class=\"choice\" data-buy=\"" + i + "\"" + (run.gold < price(c) ? " disabled" : "") + "><span class=\"ico\">" + c.icon + "</span><div><b>" + c.name + " · ● " + price(c) + "</b><small>" + c.desc + "</small></div></button>").join("") + "<button type=\"button\" class=\"choice\" data-buy=\"heal\"" + (run.gold < 15 ? " disabled" : "") + "><span class=\"ico\">🧪</span><div><b>Healing Potion · ● 15</b><small>Heal all heroes by 5 HP.</small></div></button></div>", [{ label: "Leave", fn: () => { closeEvt(); showMap(); } }]);
    $$("[data-buy]").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.buy === "heal") { if (run.gold < 15) return; run.gold -= 15; run.heroes.forEach(h => { if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + 5); }); }
      else { const c = offers[+b.dataset.buy]; if (run.gold < price(c)) return; run.gold -= price(c); run.relics.push(c.id); if (c.id === "heart") run.heroes.forEach(h => { h.maxHp += 3; if (h.hp > 0) h.hp += 3; }); }
      Sound.heal(); closeEvt(); saveRun(); showMap();
    }));
  }
  saveRun();
}
$("#mapMenu").addEventListener("click", () => { saveRun(); showScreen("menu"); renderMenu(); });

/* ---------------- screens & menus ---------------- */
let screen = "menu";
function showScreen(name) {
  $$("#app > .screen").forEach(s => { s.hidden = true; });
  const el = $("#scr" + name[0].toUpperCase() + name.slice(1)); if (el) el.hidden = false;
  screen = name;
  if (name === "battle") resizeBattle();
  if (name === "map") drawMap();
}
function renderMenu() {
  $("#menuShards").textContent = "◆ " + save.shards;
  $("#menuBest").textContent = "Best: " + (save.best ? "depth " + save.best : "—") + " · Wins " + save.wins;
  const lr = loadRun();
  $("#btnContinue").hidden = !(lr && lr.run && !lr.run.done);
  const d = save.daily[todayStr()];
  $("#dailyLabel").textContent = todayStr() + (d ? " · " + d : "");
}
function renderHeroes() {
  $("#heroShards").textContent = "◆ " + save.shards;
  const g = $("#heroGrid"); g.innerHTML = "";
  for (const id in HEROES) {
    const h = HEROES[id]; const locked = h.pro && !isPro();
    const b = document.createElement("button"); b.type = "button"; b.className = "hero-card" + (save.squad.includes(id) ? " sel" : "") + (locked ? " locked" : "");
    b.innerHTML = "<b><span class=\"dot\" style=\"background:" + h.color + "\"></span>" + h.icon + " " + h.name + (locked ? " 🔒 Pro" : "") + (save.squad.includes(id) ? " ✓" : "") + "</b><small>" + h.desc + "</small><div class=\"stats\">HP " + h.hp + " · Move " + h.move + " · " + h.abilities.map(a => ABIL[a].name).join(", ") + "</div>";
    b.addEventListener("click", () => {
      if (locked) { openPaywall(h.name + " is a Pro hero class."); return; }
      if (save.squad.includes(id)) { if (save.squad.length > 1) save.squad = save.squad.filter(x => x !== id); }
      else { if (save.squad.length >= 3) save.squad.shift(); save.squad.push(id); }
      persist(); renderHeroes();
    });
    g.appendChild(b);
  }
  const m = $("#metaList"); m.innerHTML = "";
  for (const u of META) {
    const lvl = metaLvl(u.id); const cost = u.cost[lvl];
    const row = document.createElement("div"); row.className = "meta-row";
    row.innerHTML = "<div><b>" + u.name + "</b> <small>" + u.desc + " · Lv " + lvl + "/" + u.max + "</small></div>" + (lvl < u.max ? "<button type=\"button\" class=\"btn small\">◆ " + cost + "</button>" : "<span class=\"muted\">MAX</span>");
    const btn = row.querySelector("button");
    if (btn) btn.addEventListener("click", () => { if (save.shards < cost) { toast("Not enough shards"); return; } save.shards -= cost; save.meta[u.id] = lvl + 1; persist(); Sound.heal(); renderHeroes(); });
    m.appendChild(row);
  }
  const ab = $("#abilityBook"); ab.innerHTML = "";
  for (const id in HEROES) { const h = HEROES[id]; for (const a of h.abilities) { const A = ABIL[a]; const row = document.createElement("div"); row.className = "meta-row"; row.innerHTML = "<span style=\"font-size:1.3rem\">" + A.icon + "</span><div><b>" + A.name + "</b> <small>" + h.name + " · " + A.ap + " AP · " + A.desc + "</small></div>"; ab.appendChild(row); } }
}
$$("[data-go]").forEach(b => b.addEventListener("click", () => { Sound.init(); Sound.click(); showScreen(b.dataset.go); if (b.dataset.go === "heroes") renderHeroes(); }));
$("#btnNewRun").addEventListener("click", () => { Sound.init(); const lr = loadRun(); if (lr && lr.run && !lr.run.done && !confirm("Abandon your current run and start a new one?")) return; newRun(false); });
$("#btnDaily").addEventListener("click", () => { Sound.init(); const lr = loadRun(); if (lr && lr.run && !lr.run.done && !confirm("Abandon your current run and start the daily challenge?")) return; newRun(true); });
$("#btnContinue").addEventListener("click", () => {
  Sound.init(); const lr = loadRun(); if (!lr) return;
  run = lr.run; rng = mulberry(hashStr(run.seed));
  if (lr.battle) { B = lr.battle; B.fx = []; showScreen("battle"); $("#battleTitle").textContent = "Depth " + (run.depth + 1); resizeBattle(); refreshBattleUI(); if (B.phase === "enemy") { B.phase = "player"; startPlayerTurn(); } }
  else showMap();
});
$("#menuPro").addEventListener("click", () => openPaywall());
$("#adUpgrade").addEventListener("click", () => openPaywall("Remove ads with HexTactics Pro."));
$("#upgradeBtn").addEventListener("click", () => openPaywall());
$("#proClose").addEventListener("click", closePaywall);
$("#proDialog").addEventListener("click", (e) => { if (e.target === $("#proDialog")) closePaywall(); });
$$(".plan").forEach(p => p.addEventListener("click", () => { selPlan = p.dataset.plan; $$(".plan").forEach(q => q.setAttribute("aria-checked", q === p ? "true" : "false")); $("#planCta").textContent = PLAN_LABEL[selPlan]; }));
$("#planCta").addEventListener("click", () => { if (window.JonidgeMonetization.onPurchase) { window.JonidgeMonetization.onPurchase(selPlan); return; } toast("Purchases arrive with the store version. Use the Pro Preview switch below to try Pro."); });
[$("#restoreBtn"), $("#restoreBtn2")].forEach(b => b.addEventListener("click", restore));
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro preview ON" : "Pro preview OFF"); }));
[["#optSound", "sound"], ["#optDanger", "danger"], ["#optFast", "fast"]].forEach(([s, k]) => $(s).addEventListener("change", (e) => { save.settings[k] = e.target.checked; persist(); if (k === "sound") Sound.setSound(save.settings.sound); }));
function syncSettings() { $("#optSound").checked = save.settings.sound; $("#optDanger").checked = save.settings.danger; $("#optFast").checked = save.settings.fast; }
$("#resetBtn").addEventListener("click", () => { if (confirm("Reset all HexTactics progress, shards and upgrades?")) { save = defaults(); persist(); try { localStorage.removeItem(RUN_KEY); } catch (e) {} syncSettings(); renderMenu(); toast("Progress reset"); } });

/* ---------------- loop ---------------- */
function frame(now) { drawBattle(now); requestAnimationFrame(frame); }
syncSettings();
setProPreview(proPreview);
showScreen("menu");
renderMenu();
requestAnimationFrame(frame);

window.HexTactics = {
  newRun: (daily) => newRun(!!daily),
  state: () => ({ screen, run: run ? { depth: run.depth, gold: run.gold, pos: run.pos, heroes: run.heroes, relics: run.relics, nodes: run.map.nodes.length } : null, battle: B ? { phase: B.phase, turn: B.turn, over: B.over, kind: B.kind, units: B.units.map(u => ({ id: u.id, team: u.team, cls: u.cls, q: u.q, r: u.r, hp: u.hp, ap: u.ap })) } : null }),
  mapNext: () => run ? run.map.nodes[run.pos].next.map(i => run.map.nodes[i]) : [],
  enter: (id) => enterNode(run.map.nodes[id]),
  tapHex: (q, r) => onHexTap(tileAt(q, r)),
  select: (id) => { B.sel = id; B.mode = "move"; refreshBattleUI(); },
  ability: (aid) => { B.mode = "ability"; B.ability = ABIL[aid]; },
  reach: () => { const s = selUnit(); return s ? reachable(s, s.ap * s.move).dist : {}; },
  targets: (aid) => { const s = selUnit(); return s ? abilityTargets(s, ABIL[aid]) : []; },
  endTurn: () => endPlayerTurn(),
  undo: () => undo(),
  killAll: () => { enemies().forEach(e => e.hp = 0); checkBattleEnd(); },
  heroesAt: () => heroes()
};
window.__HTX = {
  HEROES, ABIL, ENEMIES, RELICS, META, get run() { return run; }, set run(v) { run = v; }, get B() { return B; },
  newRun, startBattle, saveRun, isPro, openPaywall, toast, $, $$, save: () => save, persist, showScreen, todayStr, hashStr, mulberry
};

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
})();
