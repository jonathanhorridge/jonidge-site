/* PinballForge expansion — 9 new tables, missions & wizard modes, daily challenge, time attack, cosmetics, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const PF = window.PinballForge;
if (!PF) return;
const { G, TABLES, newGame, launch, gameOver, buildTable } = PF;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const XK = "pinballforge.expand.v1";
let xs = { ach: {}, stats: { games: 0, multiballs: 0, missions: 0, wizards: 0, jackpots: 0, best: 0, tablesPlayed: {}, timeAttackBest: 0, daily: {}, dailyStreak: 0, dailyBestStreak: 0 }, ball: "classic", friend: false, seen: {} };
try { const raw = JSON.parse(localStorage.getItem(XK) || "null"); if (raw) xs = Object.assign(xs, raw, { stats: Object.assign(xs.stats, raw.stats || {}) }); } catch (e) {}
const xpersist = () => { try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} };
const toast = (m) => { const t = $("#toast"); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2800); };

/* ---------- tables: 3 -> 12 ---------- */
const C = (bg, floor, floor2, wall, accent, accent2, art, inlay) => ({ bg, floor, floor2, wall, accent, accent2, art, ball: "#f2f4ff", inlay });
const NEW_TABLES = [
  { id: "aurora", name: "Aurora Ridge", pro: false, layout: "classic", desc: "Northern lights over an icy ridge. Light the drop banks to start the aurora.",
    colors: C("#03121c", "#07263a", "#0b3a55", "#9ff3ff", "#7dffb0", "#e8fbff", "#5ad1ff", "#b8f0ff"), mission: { name: "AURORA RISE", need: 3, desc: "Complete the drop bank 3 times" }, bumperScore: 520, spinner: true,
    missions: ["Complete the drop bank 3 times", "Score 60,000 points", "Start 2 multiballs"], wizard: "POLAR WIZARD" },
  { id: "candy", name: "Candy Works", pro: true, layout: "cove", desc: "Sugar locks and a gumdrop cannon in a sweet factory.",
    colors: C("#1d0616", "#3a0d2c", "#541545", "#ffb3e0", "#ff6fb5", "#fff0a8", "#ff9ad1", "#ffd6ef"), mission: { name: "SUGAR RUSH", need: 3, desc: "Lock 3 balls in the candy jars" }, bumperScore: 560, spinner: false,
    missions: ["Lock 3 balls in the candy jars", "Score 70,000 points", "Start 2 multiballs"], wizard: "SUGAR WIZARD" },
  { id: "ember", name: "Ember Depths", pro: true, layout: "foundry", desc: "Glowing coals, ember gears and a furnace mission.",
    colors: C("#160503", "#2e0c07", "#45140a", "#ffb070", "#ff5a2c", "#ffd9a0", "#ff7a3c", "#ffc08a"), mission: { name: "FURNACE RUN", need: 8, desc: "Hit the ember gears 8 times" }, bumperScore: 580, spinner: true,
    missions: ["Hit the ember gears 8 times", "Score 70,000 points", "Start 2 multiballs"], wizard: "FURNACE WIZARD" },
  { id: "comet", name: "Comet Trail", pro: true, layout: "classic", desc: "Chase a comet through drop-target tails and a star spinner.",
    colors: C("#05061c", "#0d1040", "#171b5c", "#c8d4ff", "#8f7dff", "#ffe27a", "#6f8cff", "#aebcff"), mission: { name: "COMET TAIL", need: 4, desc: "Complete the drop bank 4 times" }, bumperScore: 540, spinner: true,
    missions: ["Complete the drop bank 4 times", "Score 80,000 points", "Start 2 multiballs"], wizard: "COMET WIZARD" },
  { id: "reef", name: "Coral Reef", pro: true, layout: "cove", desc: "Pearl locks, a shell cannon and tide-pool targets.",
    colors: C("#021a1f", "#06343b", "#0a4a52", "#7fffe0", "#ff8f6b", "#fff3b0", "#3fd0c0", "#b0fff0"), mission: { name: "PEARL DIVE", need: 3, desc: "Lock 3 balls in the pearl shells" }, bumperScore: 600, spinner: false,
    missions: ["Lock 3 balls in the pearl shells", "Score 75,000 points", "Start 2 multiballs"], wizard: "REEF WIZARD" },
  { id: "brass", name: "Brass Observatory", pro: true, layout: "foundry", desc: "Telescope gears and brass kickers under a domed sky.",
    colors: C("#0d0a14", "#221a2e", "#332744", "#e8c98a", "#c9a15a", "#fff0c8", "#a07840", "#e0c080"), mission: { name: "STAR CHART", need: 9, desc: "Hit the brass gears 9 times" }, bumperScore: 560, spinner: true,
    missions: ["Hit the brass gears 9 times", "Score 80,000 points", "Start 2 multiballs"], wizard: "STAR WIZARD" },
  { id: "jungle", name: "Jungle Temple", pro: true, layout: "classic", desc: "Vine-covered banks and a temple spinner.",
    colors: C("#06140a", "#0e2a14", "#16401e", "#b8ff8a", "#ffd24a", "#f4ffe0", "#4fbf5a", "#d0ffb0"), mission: { name: "TEMPLE IDOL", need: 4, desc: "Complete the drop bank 4 times" }, bumperScore: 530, spinner: true,
    missions: ["Complete the drop bank 4 times", "Score 85,000 points", "Start 2 multiballs"], wizard: "TEMPLE WIZARD" },
  { id: "storm", name: "Storm Harbor", pro: true, layout: "cove", desc: "Lantern locks and a storm cannon on a windswept pier.",
    colors: C("#060a14", "#101a2e", "#182644", "#a0c8ff", "#ffcc55", "#e8f0ff", "#5080c0", "#c0d8ff"), mission: { name: "LANTERN RUN", need: 4, desc: "Lock 4 balls in the harbor lanterns" }, bumperScore: 610, spinner: false,
    missions: ["Lock 4 balls in the harbor lanterns", "Score 85,000 points", "Start 2 multiballs"], wizard: "HARBOR WIZARD" },
  { id: "prism", name: "Prism Gallery", pro: true, layout: "foundry", desc: "Crystal gears split the light across a glass hall.",
    colors: C("#100818", "#241232", "#341a48", "#f0c8ff", "#ff7ad9", "#b8fff4", "#c070ff", "#e8d0ff"), mission: { name: "LIGHT SPLIT", need: 10, desc: "Hit the crystal gears 10 times" }, bumperScore: 570, spinner: true,
    missions: ["Hit the crystal gears 10 times", "Score 90,000 points", "Start 2 multiballs"], wizard: "PRISM WIZARD" }
];
const BASE_MISSIONS = {
  neon: { missions: ["Complete the drop bank 3 times", "Score 50,000 points", "Start 2 multiballs"], wizard: "NEON WIZARD" },
  pirate: { missions: ["Lock 3 balls in the treasure chest", "Score 60,000 points", "Start 2 multiballs"], wizard: "KRAKEN WIZARD" },
  clock: { missions: ["Hit the spinning gears 8 times", "Score 60,000 points", "Start 2 multiballs"], wizard: "CLOCKWORK WIZARD" }
};
for (const t of NEW_TABLES) if (!TABLES.some(q => q.id === t.id)) TABLES.push(t);
const missionsFor = (def) => def.missions ? { missions: def.missions, wizard: def.wizard } : (BASE_MISSIONS[def.id] || BASE_MISSIONS.neon);

/* ---------- cosmetics ---------- */
const BALLS = [
  { id: "classic", name: "Classic Steel", color: null },
  { id: "copper", name: "Copper Ball", color: "#e08a4a" },
  { id: "mint", name: "Mint Glass", color: "#9dffd0" },
  { id: "ruby", name: "Ruby Ball", color: "#ff5a6e", need: () => xs.stats.multiballs >= 3, how: "Start 3 multiballs" },
  { id: "gold", name: "Gold Ball", color: "#ffd24a", need: () => xs.stats.wizards >= 1, how: "Finish a wizard mode" },
  { id: "aurora", name: "Aurora Ball", color: "#8fffe0", need: () => Object.keys(xs.stats.daily).length >= 3, how: "Play 3 daily challenges" },
  { id: "fember", name: "Friend Ember Ball", color: "#ff8a3c", friend: true },
  { id: "fcrystal", name: "Friend Crystal Ball", color: "#b8f4ff", friend: true },
  { id: "fgold", name: "Friend Gold Ball", color: "#ffe58a", friend: true }
];
const ballUnlocked = (b) => b.friend ? xs.friend : (!b.need || b.need());
function applyBall() {
  const b = BALLS.find(q => q.id === xs.ball) || BALLS[0];
  if (!ballUnlocked(b)) { xs.ball = "classic"; return; }
  for (const t of TABLES) { if (t._ball0 === undefined) t._ball0 = t.colors.ball; t.colors.ball = b.color || t._ball0; }
}

/* ---------- achievements: 40 ---------- */
const ACH = [];
const A = (id, name, desc, test) => ACH.push({ id, name, desc, test });
A("first", "First Launch", "Finish a game.", () => xs.stats.games >= 1);
A("g10", "Regular Player", "Finish 10 games.", () => xs.stats.games >= 10);
A("g25", "Table Regular", "Finish 25 games.", () => xs.stats.games >= 25);
A("g50", "Pinball Devotee", "Finish 50 games.", () => xs.stats.games >= 50);
A("s25k", "Warm Up", "Score 25,000 in one game.", () => xs.stats.best >= 25000);
A("s50k", "On a Roll", "Score 50,000 in one game.", () => xs.stats.best >= 50000);
A("s100k", "Six Figures", "Score 100,000 in one game.", () => xs.stats.best >= 100000);
A("s250k", "High Roller", "Score 250,000 in one game.", () => xs.stats.best >= 250000);
A("s500k", "Score Wizard", "Score 500,000 in one game.", () => xs.stats.best >= 500000);
A("mb1", "Multiball!", "Start a multiball.", () => xs.stats.multiballs >= 1);
A("mb5", "Ball Crowd", "Start 5 multiballs.", () => xs.stats.multiballs >= 5);
A("mb15", "Multiball Master", "Start 15 multiballs.", () => xs.stats.multiballs >= 15);
A("m1", "Mission Start", "Complete a mission.", () => xs.stats.missions >= 1);
A("m10", "Mission Runner", "Complete 10 missions.", () => xs.stats.missions >= 10);
A("m30", "Mission Veteran", "Complete 30 missions.", () => xs.stats.missions >= 30);
A("w1", "Wizard Mode", "Finish a wizard mode.", () => xs.stats.wizards >= 1);
A("w5", "Wizard Circle", "Finish 5 wizard modes.", () => xs.stats.wizards >= 5);
A("j1", "Jackpot", "Score a multiball jackpot.", () => xs.stats.jackpots >= 1);
A("j10", "Jackpot Hunter", "Score 10 jackpots.", () => xs.stats.jackpots >= 10);
A("t3", "Table Tour", "Play 3 different tables.", () => Object.keys(xs.stats.tablesPlayed).length >= 3);
A("t6", "Table Hopper", "Play 6 different tables.", () => Object.keys(xs.stats.tablesPlayed).length >= 6);
A("t12", "All Twelve", "Play all 12 tables.", () => Object.keys(xs.stats.tablesPlayed).length >= 12);
A("ta1", "Beat the Clock", "Finish a Time Attack.", () => xs.stats.timeAttackBest > 0 || xs.stats.timeAttacks >= 1);
A("ta50", "Two-Minute Hero", "Score 50,000 in Time Attack.", () => xs.stats.timeAttackBest >= 50000);
A("ta150", "Clock Crusher", "Score 150,000 in Time Attack.", () => xs.stats.timeAttackBest >= 150000);
A("d1", "Daily Player", "Play a daily challenge.", () => Object.keys(xs.stats.daily).length >= 1);
A("d3", "Three-Day Streak", "Reach a 3-day daily streak.", () => xs.stats.dailyBestStreak >= 3);
A("d7", "Week Streak", "Reach a 7-day daily streak.", () => xs.stats.dailyBestStreak >= 7);
A("dt", "Daily Target", "Beat a daily score target.", () => Object.values(xs.stats.daily).some(d => d && d.hit));
A("dt5", "Target Keeper", "Beat 5 daily score targets.", () => Object.values(xs.stats.daily).filter(d => d && d.hit).length >= 5);
for (const t of TABLES) A("play_" + t.id, "Played " + t.name, "Finish a game on " + t.name + ".", () => !!xs.stats.tablesPlayed[t.id]);
A("cos1", "New Shine", "Unlock a ball cosmetic.", () => BALLS.filter(b => !b.friend && ballUnlocked(b)).length >= 3);
A("fp", "Friend Pack", "Unlock the Friend Pack.", () => xs.friend);
function checkAch() {
  let fresh = [];
  for (const a of ACH) if (!xs.ach[a.id] && a.test()) { xs.ach[a.id] = Date.now(); fresh.push(a); }
  if (fresh.length) { xpersist(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : "")); }
}

/* ---------- run tracking: missions, wizard, modes ---------- */
let run = null, mode = null, guest = false;
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailyInfo(day = today()) {
  const h = hashStr("pinball-" + day);
  const t = TABLES[h % TABLES.length];
  const target = 40000 + (h % 7) * 10000;
  return { day, table: t, target };
}
function beginRun() {
  const m = missionsFor(G.def);
  run = { def: G.def, level0: G.missionLevel, mb0: G.multiball, mbCount: 0, jack0: G.jackpot, done: [false, false, false], wizard: false, mode: mode, started: performance.now(), scoreGoal: [50000, 60000, 70000, 80000, 75000, 80000, 85000, 85000, 90000][Math.max(0, TABLES.indexOf(G.def)) % 9] };
  run.missions = m;
  if (!guest) { xs.stats.tablesPlayed[G.def.id] = (xs.stats.tablesPlayed[G.def.id] || 0) + 1; xpersist(); }
}
const origNewGame = newGame;
function startTable(def, m) {
  mode = m || null;
  guest = !!(m && m.guest);
  if (def.pro && !isProSafe() && !(mode && mode.allowLocked)) { return false; }
  origNewGame(def);
  if (mode && mode.kind === "time") { G.ballsPerGame = 99; G.timeLeft = 120; }
  beginRun();
  return true;
}
function isProSafe() { try { return !!(window.JonidgeMonetization && window.JonidgeMonetization.isPro()); } catch (e) { return false; } }

let prevState = G.state;
function tick() {
  if (G.state === "play" && prevState !== "play" && prevState !== "paused") { if (!run || run.def !== G.def || run.ended) beginRun(); }
  if (G.state === "play" && run && !run.ended) {
    if (G.multiball && !run.mb0) { run.mbCount++; if (!guest) xs.stats.multiballs++; }
    run.mb0 = G.multiball;
    if (G.jackpot > run.jack0 && !guest) xs.stats.jackpots += G.jackpot - run.jack0;
    run.jack0 = G.jackpot;
    const m1 = G.missionLevel > run.level0;
    if (m1 && !run.done[0]) { run.done[0] = true; if (!guest) xs.stats.missions++; }
    if (!run.done[1] && G.score >= run.scoreGoal) { run.done[1] = true; if (!guest) xs.stats.missions++; }
    if (!run.done[2] && run.mbCount >= 2) { run.done[2] = true; if (!guest) xs.stats.missions++; }
    if (!run.wizard && run.done.every(Boolean)) {
      run.wizard = true; if (!guest) xs.stats.wizards++;
      G.score += 50000; G.mult = Math.min(5, G.mult + 1);
      const msg = $("#msg"); if (msg) { msg.hidden = false; msg.innerHTML = esc(run.missions.wizard) + "<small>+50,000 · multiplier up</small>"; }
    }
    if (run.mode && run.mode.kind === "time") {
      const left = 120 - (performance.now() - run.started) / 1000;
      G.timeLeft = Math.max(0, left);
      if (left <= 0) { run.ended = true; finishRun(); gameOver(); }
    }
    paintMissionHud();
  }
  if (G.state === "over" && prevState !== "over" && run && !run.ended) { run.ended = true; finishRun(); }
  prevState = G.state;
  requestAnimationFrame(tick);
}
function finishRun() {
  if (guest) { guest = false; mode = null; return; }
  xs.stats.games++;
  xs.stats.best = Math.max(xs.stats.best, G.score);
  if (run.mode && run.mode.kind === "time") { xs.stats.timeAttacks = (xs.stats.timeAttacks || 0) + 1; xs.stats.timeAttackBest = Math.max(xs.stats.timeAttackBest, G.score); }
  if (run.mode && run.mode.kind === "daily" && !guest) {
    const d = run.mode.day, hit = G.score >= run.mode.target;
    const prev = xs.stats.daily[d];
    xs.stats.daily[d] = { score: Math.max(G.score, prev ? prev.score : 0), hit: hit || !!(prev && prev.hit), table: G.def.id };
    if (!prev) {
      const y = new Date(d + "T12:00:00"); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      xs.stats.dailyStreak = xs.stats.daily[ys] ? xs.stats.dailyStreak + 1 : 1;
      xs.stats.dailyBestStreak = Math.max(xs.stats.dailyBestStreak, xs.stats.dailyStreak);
    }
  }
  guest = false;
  xpersist(); applyBall(); checkAch();
  mode = null;
}
function paintMissionHud() {
  let el = $("#jxMission");
  if (!el) { el = document.createElement("div"); el.id = "jxMission"; el.className = "jx-mission"; document.body.appendChild(el); }
  const inGame = G.state === "play" || G.state === "paused";
  el.hidden = !inGame || !run;
  if (!run) return;
  const n = run.done.filter(Boolean).length;
  let txt = run.wizard ? "★ " + run.missions.wizard : "Missions " + n + "/3";
  if (run.mode && run.mode.kind === "time") txt += " · ⏱ " + Math.ceil(G.timeLeft || 0) + "s";
  if (run.mode && run.mode.kind === "daily") txt += " · Daily target " + run.mode.target.toLocaleString();
  el.textContent = txt;
}

/* ---------- UI ---------- */
let overlay;
function ensureOverlay() {
  if (overlay) return;
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.id = "jxOverlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">PinballForge Extras</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => { if (e.target === overlay || e.target.id === "jxClose") overlay.hidden = true; });
}
const TABS = [["tables", "Tables"], ["daily", "Daily"], ["time", "Time Attack"], ["balls", "Balls"], ["ach", "Achievements"]];
let curTab = "tables";
function openPanel(tab) { ensureOverlay(); curTab = tab || curTab; overlay.hidden = false; renderPanel(); }
function renderPanel() {
  const tabs = $("#jxTabs", overlay);
  tabs.innerHTML = TABS.map(([t, l]) => '<button type="button" data-t="' + t + '" class="' + (t === curTab ? "on" : "") + '">' + l + "</button>").join("");
  tabs.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { curTab = b.dataset.t; renderPanel(); }));
  const body = $("#jxBody", overlay);
  if (curTab === "tables") renderTables(body);
  else if (curTab === "daily") renderDaily(body);
  else if (curTab === "time") renderTime(body);
  else if (curTab === "balls") renderBalls(body);
  else renderAch(body);
}
function renderTables(body) {
  let h = '<p class="jx-muted">' + TABLES.length + ' tables. Each table has 3 missions; finish all three to start its wizard mode (+50,000 and a multiplier).</p><div class="jx-grid">';
  for (const t of TABLES) {
    const m = missionsFor(t);
    const locked = t.pro && !isProSafe();
    h += '<div class="jx-card' + (locked ? " locked" : "") + '"><b>' + (locked ? "🔒 " : "") + esc(t.name) + '</b><small>' + esc(t.desc) + '</small><small>1. ' + esc(m.missions[0]) + '<br>2. ' + esc(m.missions[1]) + '<br>3. ' + esc(m.missions[2]) + '<br>★ ' + esc(m.wizard) + '</small><button type="button" class="jx-btn" data-play="' + t.id + '">▶ Play</button></div>';
  }
  body.innerHTML = h + "</div>";
  body.querySelectorAll("[data-play]").forEach(b => b.addEventListener("click", () => {
    const t = TABLES.find(q => q.id === b.dataset.play);
    if (t.pro && !isProSafe()) { overlay.hidden = true; window.JonidgeMonetization.showPaywall(t.name + " is part of PinballForge Pro."); return; }
    overlay.hidden = true; startTable(t, null);
  }));
}
function renderDaily(body) {
  const d = dailyInfo();
  const rec = xs.stats.daily[d.day];
  body.innerHTML = '<p>Today\'s table: <b>' + esc(d.table.name) + '</b><br>Score target: <b>' + d.target.toLocaleString() + '</b></p>' +
    '<p>Streak: <b>' + xs.stats.dailyStreak + '</b> · Best streak: <b>' + xs.stats.dailyBestStreak + '</b>' + (rec ? ' · Today: ' + rec.score.toLocaleString() + (rec.hit ? ' ✓' : '') : '') + '</p>' +
    '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxDailyGo">▶ Play daily challenge</button></div>' +
    '<p class="jx-muted">Everyone gets the same table and target each day. Daily challenges can be played on any table, including Pro tables.</p>';
  $("#jxDailyGo", body).addEventListener("click", () => { overlay.hidden = true; guest = false; startTable(d.table, { kind: "daily", day: d.day, target: d.target, allowLocked: true }); });
}
function renderTime(body) {
  let h = '<p>Two minutes, as many balls as you need. Score as much as you can before the clock runs out.</p><p>Best Time Attack: <b>' + (xs.stats.timeAttackBest || 0).toLocaleString() + '</b></p><div class="jx-grid">';
  for (const t of TABLES) {
    const locked = t.pro && !isProSafe();
    h += '<button type="button" class="jx-card' + (locked ? " locked" : "") + '" data-ta="' + t.id + '"><b>' + (locked ? "🔒 " : "") + esc(t.name) + '</b><small>2-minute Time Attack</small></button>';
  }
  body.innerHTML = h + "</div>";
  body.querySelectorAll("[data-ta]").forEach(b => b.addEventListener("click", () => {
    const t = TABLES.find(q => q.id === b.dataset.ta);
    if (t.pro && !isProSafe()) { overlay.hidden = true; window.JonidgeMonetization.showPaywall(t.name + " is part of PinballForge Pro."); return; }
    overlay.hidden = true; startTable(t, { kind: "time" });
  }));
}
function renderBalls(body) {
  let h = '<p class="jx-muted">Ball looks are earned by playing. Friend Pack looks unlock when you invite a friend.</p><div class="jx-grid">';
  for (const b of BALLS) {
    const ok = ballUnlocked(b);
    h += '<button type="button" class="jx-card' + (ok ? "" : " locked") + (xs.ball === b.id ? " on" : "") + '" data-ball="' + b.id + '"><b><span class="jx-swatch" style="background:' + (b.color || "#e8ecff") + '"></span> ' + esc(b.name) + '</b><small>' + (ok ? (xs.ball === b.id ? "Selected" : "Tap to use") : b.friend ? "Friend Pack" : esc(b.how)) + '</small></button>';
  }
  body.innerHTML = h + "</div>";
  body.querySelectorAll("[data-ball]").forEach(btn => btn.addEventListener("click", () => {
    const b = BALLS.find(q => q.id === btn.dataset.ball);
    if (!ballUnlocked(b)) { toast(b.friend ? "Invite a friend to unlock the Friend Pack." : "Locked: " + b.how); return; }
    xs.ball = b.id; xpersist(); applyBall(); renderPanel();
  }));
}
function renderAch(body) {
  const got = ACH.filter(a => xs.ach[a.id]).length;
  body.innerHTML = '<p><b>' + got + '</b> / ' + ACH.length + ' achievements</p><ul class="jx-list">' + ACH.map(a => '<li class="' + (xs.ach[a.id] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a.id] ? "🏅" : "🔒") + '</span><span>' + esc(a.name) + '<small>' + esc(a.desc) + '</small></span></li>').join("") + "</ul>";
}

function addMenuButton() {
  const actions = document.querySelector(".menu-actions");
  if (!actions || $("#jxExtrasBtn")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.id = "jxExtrasBtn"; b.textContent = "✨ Tables & Challenges";
  actions.appendChild(b);
  b.addEventListener("click", () => openPanel("tables"));
  const tag = document.querySelector("#menuScreen .tagline");
  if (tag) tag.textContent = "Build your score on twelve handcrafted physics tables.";
}

/* ---------- share / invite ---------- */
function sharePayload() {
  const d = dailyInfo();
  const rec = xs.stats.daily[d.day];
  return { v: 1, mode: "daily", day: d.day, table: d.table.id, target: d.target, score: rec ? rec.score : xs.stats.best };
}
function applyChallenge(p) {
  if (!p || typeof p !== "object") return false;
  /* jonidge-unwrap-data */
  if (p.data && typeof p.data === "object") p = p.data;
  const t = TABLES.find(q => q.id === p.table) || dailyInfo().table;
  guest = true;
  startTable(t, { kind: "daily", day: String(p.day || today()), target: +p.target || dailyInfo().target, allowLocked: true, guest: true });
  toast("Guest challenge on " + t.name + (p.score ? " · friend scored " + Number(p.score).toLocaleString() : ""));
  return true;
}
window.JonidgeAppShare = {
  getSharePayload: () => { /* jonidge-wrap-share */ const d = sharePayload(); return { label: "Daily challenge · " + d.day, data: d }; },
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: ["Friend Ember Ball", "Friend Crystal Ball", "Friend Gold Ball"],
  onFriendPackUnlocked: () => { xs.friend = true; xpersist(); checkAch(); toast("🎁 Friend Pack unlocked: 3 bonus balls"); }
};

window.PinballForgeExpand = {
  counts: () => ({ tables: TABLES.length, achievements: ACH.length, balls: BALLS.length, friendPack: BALLS.filter(b => b.friend).length }),
  tables: () => TABLES.map(t => ({ id: t.id, name: t.name, layout: t.layout, missions: missionsFor(t) })),
  startTable, dailyInfo,
  buildCheck: () => TABLES.map(t => { const T = buildTable(t); return { id: t.id, bumpers: T.bumpers.length, walls: T.walls.length, flippers: T.flippers.length }; })
};

applyBall();
addMenuButton();
function rebuildTableList() {
  const box = $("#tableList"); if (!box) return;
  box.innerHTML = "";
  for (const t of TABLES) {
    const b = document.createElement("button"); b.type = "button"; b.className = "table-card"; b.dataset.id = t.id;
    b.setAttribute("aria-pressed", String(G.def.id === t.id));
    const locked = t.pro && !isProSafe();
    b.innerHTML = '<span class="sw" style="background:linear-gradient(135deg,' + t.colors.floor2 + ',' + t.colors.accent + ')"></span><span><span class="tc-name">' + esc(t.name) + '</span><br><span class="tc-desc">' + esc(t.desc) + '</span></span>' + (locked ? '<span class="lock">PRO</span>' : t.pro ? '<span class="lock">PRO OK</span>' : "");
    b.addEventListener("click", () => {
      if (locked) { window.JonidgeMonetization.showPaywall(t.name + " is part of PinballForge Pro."); return; }
      G.def = t; try { const sv = JSON.parse(localStorage.getItem("pinballforge.v1") || "{}"); sv.table = t.id; localStorage.setItem("pinballforge.v1", JSON.stringify(sv)); } catch (e) {}
      rebuildTableList();
    });
    box.appendChild(b);
  }
}
rebuildTableList();
["#quitBtn", "#overMenuBtn"].forEach(sel => { const el = $(sel); if (el) el.addEventListener("click", () => setTimeout(rebuildTableList, 0)); });
const pp = $("#proPreviewToggle"); if (pp) pp.addEventListener("change", () => setTimeout(rebuildTableList, 0));

// refresh table list so new tables appear
try { const list = $("#tableList"); if (list && list.children.length < TABLES.length) { $("#settingsBack") && 0; } } catch (e) {}
const rebuild = () => { const ev = new Event("jx"); };
requestAnimationFrame(tick);
checkAch();
})();
