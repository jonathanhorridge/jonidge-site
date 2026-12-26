/* HexTactics expansion — heroes, abilities, enemies, bosses, relics, ascensions, missions, skirmish, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const X = window.__HTX;
if (!X) return;
const { HEROES, ABIL, ENEMIES, RELICS } = X;
const $ = X.$, $$ = X.$$;
const slug = "hex-tactics";
const XK = "jonidge.hextactics.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- abilities: 18 -> 40 ---------- */
const NEW_ABIL = {
  lance: { name: "Lance Thrust", icon: "🔱", ap: 1, range: 1, kind: "attack", dmg: 4, push: 1, desc: "Deal 4 damage and push the target 1 hex." },
  bulwark2: { name: "Iron Stance", icon: "🛡", ap: 1, range: 0, kind: "self", desc: "Gain 4 shield and taunt nearby enemies." },
  spark: { name: "Spark Dart", icon: "⚡", ap: 1, range: 4, kind: "attack", dmg: 3, sure: true, desc: "Magic dart, range 4, always hits." },
  cinder: { name: "Cinder Burst", icon: "🌋", ap: 2, range: 3, kind: "aoe", dmg: 3, radius: 1, desc: "Blast a hex and its neighbours for 3." },
  chill: { name: "Chill Ring", icon: "🧊", ap: 1, range: 0, kind: "nova", dmg: 2, radius: 1, slow: true, desc: "Freeze adjacent enemies: 2 damage and slowed." },
  longshot: { name: "Longshot", icon: "🎯", ap: 1, range: 6, kind: "attack", dmg: 3, desc: "Arrow, range 6. Needs line of sight." },
  volley: { name: "Line Volley", icon: "➶", ap: 2, range: 5, kind: "line", dmg: 3, desc: "Hits every enemy in a straight line." },
  snare2: { name: "Briar Snare", icon: "🌿", ap: 1, range: 2, kind: "trap", desc: "Place a trap that hurts and slows enemies." },
  warp: { name: "Warp Step", icon: "🌀", ap: 1, range: 4, kind: "teleport", desc: "Teleport to a visible hex within 4." },
  rally: { name: "Rally Cry", icon: "📣", ap: 1, range: 3, kind: "ally", desc: "Give an ally +1 AP and heal 2." },
  maul: { name: "Maul", icon: "🪓", ap: 1, range: 1, kind: "attack", dmg: 5, desc: "Heavy melee hit for 5." },
  tremor: { name: "Tremor", icon: "〰", ap: 2, range: 0, kind: "nova", dmg: 2, radius: 2, push: 1, desc: "Damage and push enemies within 2." },
  rampart: { name: "Rampart", icon: "🧱", ap: 1, range: 2, kind: "wall", desc: "Raise a stone wall on an empty hex." },
  flurry: { name: "Blade Flurry", icon: "⚔", ap: 1, range: 1, kind: "attack", dmg: 3, desc: "Quick melee attack for 3." },
  ambush: { name: "Ambush", icon: "🥷", ap: 1, range: 1, kind: "attack", dmg: 3, backstab: 3, desc: "3 damage, +3 from the flank or behind." },
  fade: { name: "Fade Step", icon: "👤", ap: 1, range: 3, kind: "teleport", stepBuff: true, desc: "Teleport up to 3; next attack deals +2." },
  mend: { name: "Mending Light", icon: "💚", ap: 1, range: 3, kind: "ally", desc: "Heal an ally 2 and grant +1 AP." },
  hookshot: { name: "Hook Shot", icon: "🪝", ap: 1, range: 3, kind: "attack", dmg: 2, desc: "Ranged hit for 2." },
  gale: { name: "Gale Burst", icon: "🌬", ap: 2, range: 3, kind: "aoe", dmg: 2, radius: 1, desc: "Wind blast on a hex and neighbours for 2." },
  roar: { name: "War Roar", icon: "📯", ap: 1, range: 0, kind: "nova", dmg: 1, radius: 2, push: 1, desc: "Push enemies within 2 and deal 1." },
  bulwark3: { name: "Aegis", icon: "🔰", ap: 1, range: 0, kind: "self", desc: "Gain 4 shield and draw enemy attention." },
  phase: { name: "Phase Walk", icon: "✨", ap: 1, range: 3, kind: "teleport", desc: "Teleport up to 3 hexes." }
};
Object.assign(ABIL, NEW_ABIL);

/* ---------- heroes: 6 -> 12 ---------- */
const NEW_HEROES = {
  lancer: { name: "Lancer", icon: "🔱", color: "#f4a261", hp: 15, move: 3, pro: false, desc: "Reach fighter who thrusts and braces.", abilities: ["lance", "strike", "bulwark2"] },
  stormcaller: { name: "Stormcaller", icon: "⚡", color: "#48cae4", hp: 10, move: 3, pro: false, desc: "Caster of sparks, cinders and chilling rings.", abilities: ["spark", "cinder", "chill"] },
  warden: { name: "Grove Warden", icon: "🌿", color: "#90be6d", hp: 12, move: 4, pro: true, desc: "Ranger of snares and long shots.", abilities: ["longshot", "snare2", "volley"] },
  monk: { name: "Sun Monk", icon: "☀", color: "#ffd166", hp: 13, move: 3, pro: true, desc: "Support fighter who rallies and mends allies.", abilities: ["flurry", "rally", "mend"] },
  engineer: { name: "Rune Engineer", icon: "⚙", color: "#adb5bd", hp: 14, move: 2, pro: true, desc: "Builder of ramparts and tremors.", abilities: ["maul", "rampart", "tremor"] },
  duelist: { name: "Moon Duelist", icon: "🌙", color: "#b8c0ff", hp: 11, move: 4, pro: true, desc: "Mobile duelist with ambushes and fade steps.", abilities: ["ambush", "fade", "phase"] }
};
Object.assign(HEROES, NEW_HEROES);

/* ---------- enemies ---------- */
function E(name, icon, color, hp, move, range, dmg, extra) { return Object.assign({ name, icon, color, hp, move, range, dmg, desc: name }, extra || {}); }
const NEW_ENEMIES = {
  scout: E("Ridge Scout", "🏃", "#e9c46a", 5, 5, 1, 2),
  spearman: E("Spearman", "🔱", "#f4a261", 8, 3, 1, 3, { push: 1 }),
  slinger: E("Slinger", "🪨", "#d4a373", 6, 3, 3, 2),
  knight: E("Iron Knight", "🛡", "#8d99ae", 13, 2, 1, 4, { armor: 1 }),
  cultist: E("Hex Cultist", "🕯", "#9b5de5", 7, 3, 3, 2, { heal: 2 }),
  wolf: E("Dusk Wolf", "🐺", "#6c757d", 6, 5, 1, 3, { flank: true }),
  golemite: E("Clay Golem", "🗿", "#bc6c25", 16, 2, 1, 4, { armor: 1 }),
  sapper: E("Sapper", "🧨", "#ff9f1c", 5, 4, 1, 4, { explode: true }),
  witch: E("Bog Witch", "🧹", "#80b918", 8, 3, 3, 2, { summon: true }),
  raider: E("Dune Raider", "🏜", "#e76f51", 8, 4, 1, 3),
  lancer2: E("Pike Guard", "📍", "#adb5bd", 9, 3, 1, 3, { push: 1 }),
  frostling: E("Frostling", "❄", "#90e0ef", 7, 3, 2, 2),
  brute2: E("Hill Brute", "🐗", "#c44536", 15, 2, 1, 5, { push: 1 }),
  shade: E("Shade", "🌫", "#6d6875", 6, 5, 1, 4, { flank: true }),
  drummer: E("War Drummer", "🥁", "#f4a261", 8, 3, 2, 2, { heal: 3 }),
  boss2: E("Thorn Matriarch", "🌳", "#2d6a4f", 44, 2, 1, 6, { boss: true }),
  boss3: E("Storm Herald", "🌩", "#48cae4", 42, 3, 2, 5, { boss: true }),
  boss4: E("Iron Colossus", "🤖", "#8d99ae", 52, 2, 1, 7, { boss: true }),
  boss5: E("Void Cantor", "🕳", "#7b2cbf", 46, 3, 3, 5, { boss: true }),
  boss6: E("Ember Sovereign", "🔥", "#e85d04", 48, 3, 1, 6, { boss: true })
};
Object.assign(ENEMIES, NEW_ENEMIES);
const BOSSES = ["boss", "boss2", "boss3", "boss4", "boss5", "boss6"];
const EXTRA_POOL = ["scout", "spearman", "slinger", "knight", "cultist", "wolf", "golemite", "sapper", "witch", "raider", "lancer2", "frostling", "brute2", "shade", "drummer"];

/* ---------- relics 8 -> 30 ---------- */
const NEW_RELICS = [
  ["edge", "⚔", "Keen Edge", "blade", "All heroes deal +1 damage."],
  ["sandals", "👡", "Wind Sandals", "boots", "All heroes +1 movement."],
  ["charm", "🧿", "Guard Charm", "shield", "Heroes start each battle with 2 shield."],
  ["lens", "🔍", "Far Lens", "scope", "+1 range for ranged abilities."],
  ["purse", "💰", "Merchant Purse", "coin", "+50% gold from battles."],
  ["tempo", "🥁", "Opening Tempo", "ap", "First turn of each battle: +1 AP."],
  ["briar", "🌿", "Briar Vest", "thorns", "Melee attackers take 1 damage."],
  ["fang", "🦷", "Wolf Fang", "blade", "All heroes deal +1 damage."],
  ["banner", "🚩", "War Banner", "ap", "First turn of each battle: +1 AP."],
  ["cloak", "🧥", "Scout Cloak", "boots", "All heroes +1 movement."],
  ["amulet", "📿", "Stone Amulet", "shield", "Heroes start each battle with 2 shield."],
  ["spyglass", "🔭", "Brass Spyglass", "scope", "+1 range for ranged abilities."],
  ["ledger", "📒", "Gold Ledger", "coin", "+50% gold from battles."],
  ["mail", "🦺", "Spike Mail", "thorns", "Melee attackers take 1 damage."],
  ["saber", "🗡", "Moon Saber", "blade", "All heroes deal +1 damage."],
  ["greaves", "🥾", "Trail Greaves", "boots", "All heroes +1 movement."],
  ["ward", "🪬", "Sun Ward", "shield", "Heroes start each battle with 2 shield."],
  ["monocle", "🧐", "Tactician Monocle", "scope", "+1 range for ranged abilities."],
  ["chest", "🧰", "Supply Chest", "coin", "+50% gold from battles."],
  ["drum", "🪘", "Signal Drum", "ap", "First turn of each battle: +1 AP."],
  ["cactus", "🌵", "Cactus Buckler", "thorns", "Melee attackers take 1 damage."],
  ["quill", "🪶", "Storm Quill", "blade", "All heroes deal +1 damage."]
];
NEW_RELICS.forEach(([id, icon, name, fx, desc]) => RELICS.push({ id, icon, name, fx, desc }));

/* ---------- expansion save ---------- */
const xdef = () => ({ ach: {}, stats: {}, daily: {}, streak: { last: "", n: 0, best: 0 }, asc: 0, muts: [], mastery: {}, missions: {}, skirmishWins: 0, banner: 0, friendPlayed: false });
let xs = xdef();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(xdef(), JSON.parse(raw)); } catch (e) {}
let guest = null;
function xpersist() { if (guest) return; try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }

const ASC = [
  { name: "Standard", desc: "Normal enemy strength." },
  { name: "Ascension I", desc: "Enemies have more health." },
  { name: "Ascension II", desc: "Enemies are much tougher." }
];
const MUTS = [
  { id: "swarm", name: "Swarm", desc: "Extra enemies join battles." },
  { id: "frail", name: "Glass Squad", desc: "Enemies hit harder (more health pressure)." },
  { id: "elites", name: "Elite Hunt", desc: "More elite enemies appear." }
];

window.__hxPool = (pool, run, kind) => {
  const depth = run.depth || 0;
  EXTRA_POOL.forEach((id, i) => { if (depth >= Math.floor(i / 3) || kind === "skirmish" || run.mission) pool.push(id); });
  if ((xs.muts || []).includes("swarm") || (run.muts || []).includes("swarm")) pool.push("scout", "wolf");
  if ((xs.muts || []).includes("elites")) pool.push("knight", "golemite");
};
window.__hxBoss = (run) => {
  const i = Math.abs(X.hashStr(String(run.seed) + ":" + (run.depth || 0))) % BOSSES.length;
  return BOSSES[i];
};

/* apply ascension when a run starts */
const origNew = X.newRun;
function startRun(daily, seed) {
  if (seed) window.__hxSeed = seed;
  origNew(!!daily);
  if (X.run) {
    X.run.asc = xs.asc || 0;
    X.run.muts = (xs.muts || []).slice();
    if ((xs.muts || []).includes("frail")) X.run.mutScale = 0.15;
    X.saveRun();
  }
}

/* ---------- missions (24) & skirmish ---------- */
const MISSIONS = [];
const MNAMES = ["Border Watch", "Broken Bridge", "Lantern Pass", "Quiet Ford", "Ashen Field", "Old Watchtower", "River Camp", "Stone Circle", "Windy Ridge", "Moss Gate", "Copper Mine", "Fallen Banner", "Night Market", "Hollow Road", "Sunken Steps", "Thorn Path", "Echo Valley", "Iron Crossing", "Misty Orchard", "Cinder Hill", "Frost Meadow", "Beacon Hill", "Last Outpost", "Crown Approach"];
for (let i = 0; i < 24; i++) MISSIONS.push({ id: "m" + (i + 1), name: MNAMES[i], depth: Math.floor(i / 3), kind: i % 6 === 5 ? "elite" : i % 8 === 7 ? "boss" : "battle", pro: i >= 12 });

function beginMission(m, mode) {
  const seed = "mission-" + m.id + "-" + (mode || "mission");
  startRun(false, seed);
  if (!X.run) return;
  X.run.mission = m.id;
  X.run.depth = m.depth;
  X.run.skirmish = mode === "skirmish";
  const node = { id: 99, row: 1, x: 0.5, type: m.kind === "boss" ? "boss" : m.kind, next: [] };
  X.startBattle(node);
  closePanel();
}
function beginSkirmish(kind) {
  const m = { id: "sk" + Date.now().toString(36), name: "Skirmish", depth: kind === "boss" ? 4 : 2, kind: kind || "battle" };
  beginMission(m, "skirmish");
}

/* track wins */
let seenBattle = null;
setInterval(() => {
  const B = X.B;
  if (!B || !B.over || B === seenBattle) return;
  seenBattle = B;
  const won = B.result === "win" || (B.units && B.units.filter(u => u.team === "enemy" && u.hp > 0).length === 0 && B.units.some(u => u.team === "hero" && u.hp > 0));
  if (!won) return;
  if (guest) { restoreGuest(); return; }
  xs.stats.battles = (xs.stats.battles || 0) + 1;
  if (X.run && X.run.mission) {
    if (X.run.skirmish) xs.skirmishWins = (xs.skirmishWins || 0) + 1;
    else xs.missions[X.run.mission] = true;
  }
  if (X.run && X.run.daily) {
    const key = X.todayStr();
    xs.daily[key] = true; bumpStreak(key);
  }
  if (X.run) {
    (X.run.heroes || []).forEach(h => { xs.mastery[h.cls] = (xs.mastery[h.cls] || 0) + 1; });
  }
  if (B.kind === "boss") xs.stats.bosses = (xs.stats.bosses || 0) + 1;
  xpersist(); checkAch();
}, 400);

function bumpStreak(key) {
  const s = xs.streak; if (s.last === key) return;
  const d = new Date(key + "T12:00:00"), p = new Date(d.getTime() - 86400000);
  const pk = p.getFullYear() + "-" + String(p.getMonth() + 1).padStart(2, "0") + "-" + String(p.getDate()).padStart(2, "0");
  s.n = s.last === pk ? (s.n || 0) + 1 : 1; s.last = key; s.best = Math.max(s.best || 0, s.n);
}

/* ---------- achievements 50 ---------- */
const ACH = [];
function A(id, name, desc, fn) { ACH.push([id, name, desc, fn]); }
A("b1", "First Clash", "Win a battle.", () => (xs.stats.battles || 0) >= 1);
A("b5", "Squad Ready", "Win 5 battles.", () => (xs.stats.battles || 0) >= 5);
A("b15", "Veteran Squad", "Win 15 battles.", () => (xs.stats.battles || 0) >= 15);
A("b30", "Battle Hardened", "Win 30 battles.", () => (xs.stats.battles || 0) >= 30);
A("b60", "Hex Marshal", "Win 60 battles.", () => (xs.stats.battles || 0) >= 60);
A("boss1", "Boss Breaker", "Defeat a boss.", () => (xs.stats.bosses || 0) >= 1 || (X.save().wins || 0) >= 1);
A("boss3", "Boss Hunter", "Defeat 3 bosses.", () => (xs.stats.bosses || 0) >= 3);
A("win1", "Campaign Victor", "Complete a campaign.", () => (X.save().wins || 0) >= 1);
A("win3", "Campaign Regular", "Complete 3 campaigns.", () => (X.save().wins || 0) >= 3);
A("run1", "First March", "Start a run.", () => (X.save().runs || 0) >= 1);
A("run5", "Five Marches", "Start 5 runs.", () => (X.save().runs || 0) >= 5);
A("m1", "Mission Start", "Clear 1 mission.", () => Object.keys(xs.missions).length >= 1);
A("m6", "Mission Squad", "Clear 6 missions.", () => Object.keys(xs.missions).length >= 6);
A("m12", "Mission Captain", "Clear 12 missions.", () => Object.keys(xs.missions).length >= 12);
A("m24", "All Missions", "Clear all 24 missions.", () => Object.keys(xs.missions).length >= 24);
A("sk1", "Skirmisher", "Win a skirmish.", () => (xs.skirmishWins || 0) >= 1);
A("sk5", "Skirmish Ace", "Win 5 skirmishes.", () => (xs.skirmishWins || 0) >= 5);
A("d1", "Daily Tactician", "Finish a Daily Challenge.", () => Object.keys(xs.daily).length >= 1 || Object.keys(X.save().daily || {}).length >= 1);
A("d5", "Daily Regular", "Finish 5 Daily Challenges.", () => Object.keys(xs.daily).length >= 5);
A("st3", "Three-Day Plan", "Play Daily Challenges 3 days in a row.", () => (xs.streak.best || 0) >= 3);
A("st7", "Week of Tactics", "Play Daily Challenges 7 days in a row.", () => (xs.streak.best || 0) >= 7);
A("asc1", "Ascension I", "Win a battle on Ascension I or higher.", () => (xs.stats.ascWin || 0) >= 1 || (xs.asc || 0) >= 1 && (xs.stats.battles || 0) >= 1);
A("asc2", "Ascension II", "Play on Ascension II.", () => (xs.stats.asc2 || 0) >= 1);
A("mut1", "Mutator", "Win a battle with a mutator.", () => (xs.stats.mutWin || 0) >= 1);
A("heroes6", "Full Roster", "Have all 6 starting heroes available.", () => Object.keys(HEROES).length >= 6);
A("heroes12", "Twelve Banners", "Unlock the expanded hero roster.", () => Object.keys(HEROES).length >= 12);
A("mast1", "Hero Mastery", "Win 3 battles with one hero.", () => Object.values(xs.mastery).some(v => v >= 3));
A("mast2", "Hero Legend", "Win 10 battles with one hero.", () => Object.values(xs.mastery).some(v => v >= 10));
A("mast3", "Squad Mastery", "Earn mastery with 3 heroes.", () => Object.values(xs.mastery).filter(v => v >= 3).length >= 3);
A("mast4", "Roster Mastery", "Earn mastery with 6 heroes.", () => Object.values(xs.mastery).filter(v => v >= 3).length >= 6);
A("shards", "Shard Keeper", "Hold 100 shards.", () => (X.save().shards || 0) >= 100);
A("shards2", "Shard Vault", "Hold 300 shards.", () => (X.save().shards || 0) >= 300);
A("seed", "Seed Keeper", "Share or load a custom run seed.", () => !!xs.stats.seed);
A("friend", "Friendly Rival", "Play a friend's challenge.", () => !!xs.friendPlayed);
A("relics", "Relic Scholar", "See the expanded relic list.", () => RELICS.length >= 30);
A("abil", "Ability Scholar", "See the expanded ability list.", () => Object.keys(ABIL).length >= 40);
A("best", "Depth Five", "Reach depth 5.", () => (X.save().best || 0) >= 5);
A("best2", "Depth Eight", "Reach depth 8.", () => (X.save().best || 0) >= 8);
A("banner", "Banner Raised", "Equip a Friend Pack banner.", () => (xs.banner || 0) > 0);
A("dailyseed", "Seeded Day", "Start today's Daily Challenge.", () => !!xs.stats.dailyStart);
for (let i = 1; i <= 10; i++) A("hx" + i, "Tactics Note " + i, "Win " + (i * 2) + " battles.", () => (xs.stats.battles || 0) >= i * 2);
// trim to 50
while (ACH.length > 50) ACH.pop();

function checkAch() {
  if (guest) return;
  const fresh = [];
  for (const [id, name, , fn] of ACH) if (!xs.ach[id]) { let ok = false; try { ok = !!fn(); } catch (e) {} if (ok) { xs.ach[id] = Date.now(); fresh.push(name); } }
  xpersist();
  if (fresh.length) X.toast("🏅 " + (fresh.length === 1 ? "Achievement: " + fresh[0] : fresh.length + " achievements unlocked"));
}

/* ---------- UI ---------- */
let overlay, body, title, tabs;
function buildPanel() {
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true"><div class="jx-head"><h2 id="jxTitle">HexTactics Hub</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  body = $("#jxBody", overlay); title = $("#jxTitle", overlay); tabs = $("#jxTabs", overlay);
  $("#jxClose", overlay).addEventListener("click", closePanel);
  [["missions", "Missions"], ["skirmish", "Skirmish"], ["daily", "Daily"], ["seed", "Seeds"], ["rules", "Ascension"], ["roster", "Roster"], ["ach", "Awards"], ["share", "Challenge"]].forEach(([id, l]) => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.tab = id; b.textContent = l; b.addEventListener("click", () => renderTab(id)); tabs.appendChild(b);
  });
}
function openPanel(t) { if (!overlay) buildPanel(); overlay.hidden = false; renderTab(t || "missions"); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderTab(t) {
  $$("button", tabs).forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  ({ missions: tabMissions, skirmish: tabSkirmish, daily: tabDaily, seed: tabSeed, rules: tabRules, roster: tabRoster, ach: tabAch, share: tabShare }[t] || tabMissions)();
}
function tabMissions() {
  title.textContent = "Missions";
  body.innerHTML = '<p class="jx-muted">24 seeded missions. Later missions are Pro.</p><div class="jx-grid">' + MISSIONS.map((m, i) => {
    const locked = m.pro && !X.isPro();
    return '<button type="button" class="jx-card' + (locked ? " locked" : "") + '" data-m="' + i + '"><b>' + (i + 1) + ". " + esc(m.name) + '</b><small>' + (xs.missions[m.id] ? "✅ Cleared" : locked ? "🔒 Pro" : m.kind) + " · depth " + (m.depth + 1) + "</small></button>";
  }).join("") + "</div>";
  $$("[data-m]", body).forEach(b => b.addEventListener("click", () => { const m = MISSIONS[+b.dataset.m]; if (m.pro && !X.isPro()) { X.openPaywall(m.name + " is part of HexTactics Pro."); return; } beginMission(m); }));
}
function tabSkirmish() {
  title.textContent = "Skirmish";
  body.innerHTML = '<p>Fight a single seeded battle outside the campaign.</p><div class="jx-row"><button type="button" class="jx-btn primary" data-sk="battle">▶ Battle</button><button type="button" class="jx-btn" data-sk="elite">💀 Elite</button><button type="button" class="jx-btn" data-sk="boss">🐲 Boss</button></div><p>Skirmish wins: <b>' + (xs.skirmishWins || 0) + "</b></p>";
  $$("[data-sk]", body).forEach(b => b.addEventListener("click", () => beginSkirmish(b.dataset.sk)));
}
function todayKey() { return X.todayStr(); }
function tabDaily() {
  title.textContent = "Daily Challenge";
  const key = todayKey();
  body.innerHTML = "<p>📅 <b>" + key + "</b></p><p>A seeded run shared by everyone today.</p>" + (xs.daily[key] ? "<p>✅ Played today</p>" : "") + "<p>Streak: <b>" + (xs.streak.n || 0) + "</b> · Best <b>" + (xs.streak.best || 0) + "</b></p><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxDailyGo\">▶ Start Daily</button></div>";
  $("#jxDailyGo", body).addEventListener("click", () => { xs.stats.dailyStart = 1; startRun(true, "daily-" + key); closePanel(); });
}
function tabSeed() {
  title.textContent = "Custom run seeds";
  body.innerHTML = '<p class="jx-muted">Share a seed code so a friend plays the same run.</p><div class="jx-row"><input class="jx-input" id="jxSeedIn" maxlength="40" placeholder="Seed code"><button type="button" class="jx-btn primary" id="jxSeedGo">Start seed</button></div><p>Current seed: <b>' + esc(X.run ? X.run.seed : "—") + '</b></p><div class="jx-row"><button type="button" class="jx-btn" id="jxSeedCopy">Copy current seed</button></div>';
  $("#jxSeedGo", body).addEventListener("click", () => {
    const v = $("#jxSeedIn", body).value.trim();
    if (!/^[A-Za-z0-9 _-]{3,40}$/.test(v)) { X.toast("Use 3–40 letters, numbers or dashes."); return; }
    xs.stats.seed = 1; startRun(false, "seed-" + v); closePanel();
  });
  $("#jxSeedCopy", body).addEventListener("click", async () => { const s = X.run ? X.run.seed : ""; try { await navigator.clipboard.writeText(s); X.toast("Seed copied"); } catch (e) { X.toast(s || "No run yet"); } });
}
function tabRules() {
  title.textContent = "Ascension & mutators";
  body.innerHTML = '<div class="jx-grid">' + ASC.map((a, i) => '<button type="button" class="jx-card' + ((xs.asc || 0) === i ? " sel" : "") + (i > 0 && !X.isPro() ? " locked" : "") + '" data-asc="' + i + '"><b>' + a.name + "</b><small>" + a.desc + (i > 0 && !X.isPro() ? " · 🔒 Pro" : "") + "</small></button>").join("") + "</div><h3>Mutators</h3><div class=\"jx-row\">" + MUTS.map(m => '<label><input type="checkbox" data-mut="' + m.id + '"' + ((xs.muts || []).includes(m.id) ? " checked" : "") + "> " + m.name + "</label>").join("") + "</div><p class=\"jx-muted\">" + MUTS.map(m => m.name + ": " + m.desc).join(" · ") + "</p>";
  $$("[data-asc]", body).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.asc; if (i > 0 && !X.isPro()) { X.openPaywall("Ascensions are part of HexTactics Pro."); return; } xs.asc = i; if (i === 2) xs.stats.asc2 = 1; xpersist(); tabRules(); }));
  $$("[data-mut]", body).forEach(c => c.addEventListener("change", () => { xs.muts = $$("[data-mut]", body).filter(q => q.checked).map(q => q.dataset.mut); xpersist(); }));
}
function tabRoster() {
  title.textContent = "Roster & mastery";
  body.innerHTML = "<p>" + Object.keys(HEROES).length + " heroes · " + Object.keys(ABIL).length + " abilities · " + Object.keys(ENEMIES).length + " enemy types · " + BOSSES.length + " bosses · " + RELICS.length + " relics</p><ul class=\"jx-list\">" + Object.keys(HEROES).map(id => { const h = HEROES[id]; const m = xs.mastery[id] || 0; return "<li><span class=\"jx-ico\">" + h.icon + "</span><span><b>" + esc(h.name) + "</b><small>Mastery " + m + " wins · " + h.abilities.map(a => ABIL[a] ? ABIL[a].name : a).join(", ") + "</small></span></li>"; }).join("") + "</ul><h3>Friend Pack banners</h3><div class=\"jx-row\">" + ["Standard banner", "Friend Laurel", "Friend Comet", "Friend Shield"].map((n, i) => '<button type="button" class="jx-btn' + (xs.banner === i ? " primary" : "") + '" data-ban="' + i + '">' + n + (i > 0 && !friendPackOn() ? " 🔒" : "") + "</button>").join("") + "</div>";
  $$("[data-ban]", body).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.ban; if (i > 0 && !friendPackOn()) { X.toast("Friend Pack banners unlock when you share an invite or redeem a friend code."); return; } xs.banner = i; xpersist(); tabRoster(); }));
}
function friendPackOn() { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1"; } catch (e) { return false; } }
function tabAch() {
  title.textContent = "Achievements"; checkAch();
  const got = ACH.filter(a => xs.ach[a[0]]).length;
  body.innerHTML = "<p><b>" + got + " / " + ACH.length + "</b> unlocked</p><ul class=\"jx-list\">" + ACH.map(a => '<li class="' + (xs.ach[a[0]] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a[0]] ? "🏅" : "🔒") + "</span><span><b>" + esc(a[1]) + "</b><small>" + esc(a[2]) + "</small></span></li>").join("") + "</ul>";
}
function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(decodeURIComponent(escape(atob(b)))); }
function sharePayload() {
  const seed = X.run ? X.run.seed : "daily-" + todayKey();
  return { label: "HexTactics challenge · seed " + seed, data: { t: "seed", seed: String(seed).slice(0, 60) } };
}
function tabShare() {
  title.textContent = "Challenge a friend";
  const p = sharePayload();
  const url = "https://jonidge.com/play/" + slug + "/?challenge=" + b64u({ label: p.label, data: p.data });
  body.innerHTML = "<p>Send this challenge: <b>" + esc(p.label) + "</b></p><textarea class=\"jx-input\" readonly>" + esc(url) + "</textarea><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxCopy\">Copy link</button></div><p class=\"jx-muted\">Your friend plays the same seed. Their saved progress is not overwritten.</p>";
  $("#jxCopy", body).addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); X.toast("Link copied"); } catch (e) { X.toast("Copy the link manually"); } });
}
function snap() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.hextactics")) o[k] = localStorage.getItem(k); } } catch (e) {} return o; }
function restore(s) { try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.hextactics")) ks.push(k); } ks.forEach(k => { if (!(k in s)) localStorage.removeItem(k); }); for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {} }
function restoreGuest() { if (guest) { restore(guest.snap); } }
function applyChallenge(payload) {
  try {
    let p = payload;
    if (typeof p === "string") { if (p.length > 1500) return false; p = unb64u(p); }
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (d.t === "mission" && typeof d.id === "string") { const m = MISSIONS.find(q => q.id === d.id); if (!m) return false; if (!guest) guest = { snap: snap() }; beginMission(m); return true; }
    if (d.t !== "seed" && d.t !== "daily") return false;
    const seed = typeof d.seed === "string" ? d.seed.slice(0, 60) : typeof d.day === "string" ? "daily-" + d.day.slice(0, 10) : null;
    if (!seed || !/^[A-Za-z0-9 _.:-]+$/.test(seed)) return false;
    if (!guest) guest = { snap: snap() };
    xs.friendPlayed = true;
    startRun(false, seed); closePanel();
    return true;
  } catch (e) { return false; }
}
window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: ["Friend Laurel banner", "Friend Comet banner", "Friend Shield banner"],
  onFriendPackUnlocked: () => { xpersist(); X.toast("🎁 Friend Pack unlocked: 3 bonus banners"); }
};

function addMenu() {
  const col = $("#scrMenu .menu-col") || $(".menu-col");
  if (!col || $("#jxMenu")) return;
  const wrap = document.createElement("div"); wrap.className = "jx-menu"; wrap.id = "jxMenu";
  wrap.innerHTML = [["missions", "🗺 Missions"], ["skirmish", "⚔ Skirmish"], ["seed", "🎲 Seeds"], ["rules", "⬆ Ascension"], ["roster", "🛡 Roster"], ["ach", "🏅 Awards"], ["share", "👋 Challenge"]].map(([t, l]) => '<button type="button" class="btn" data-jx="' + t + '">' + l + "</button>").join("");
  col.appendChild(wrap);
  $$("[data-jx]", wrap).forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
}
addMenu();
checkAch();
setTimeout(() => { try { const c = new URLSearchParams(location.search).get("challenge"); if (c && !window.JonidgeInvite) applyChallenge(c); } catch (e) {} }, 60);

window.HexTacticsExpand = {
  counts: () => ({ heroes: Object.keys(HEROES).length, abilities: Object.keys(ABIL).length, enemies: Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss).length, bosses: Object.keys(ENEMIES).filter(k => ENEMIES[k].boss).length, relics: RELICS.length, missions: MISSIONS.length, achievements: ACH.length, ascensions: ASC.length, mutators: MUTS.length, friendPack: 3 }),
  missions: () => MISSIONS,
  startMission: (i) => beginMission(MISSIONS[i]),
  startSkirmish: (k) => beginSkirmish(k),
  validate: () => {
    const bad = [];
    for (const id in HEROES) for (const a of HEROES[id].abilities) if (!ABIL[a]) bad.push("hero " + id + " ability " + a);
    for (const id in ENEMIES) { const e = ENEMIES[id]; if (!(e.hp > 0) || !(e.dmg >= 0) || !e.name) bad.push("enemy " + id); }
    const ids = RELICS.map(r => r.id); if (new Set(ids).size !== ids.length) bad.push("duplicate relic");
    return bad;
  },
  battle: () => X.B && { kind: X.B.kind, units: X.B.units.map(u => ({ team: u.team, cls: u.cls, hp: u.hp, q: u.q, r: u.r })) }
};
})();
