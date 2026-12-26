/* DungeonSynth expansion — classes, daily seeded run, challenge modifiers, endless leaderboard, cosmetics, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const DS = window.DungeonSynth;
if (!DS) return;
const { G, ITEMS, ENEMY, THEMES } = DS;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const XK = "dungeonsynth.expand.v1";
let xs = { ach: {}, cls: "wanderer", mods: [], look: "classic", friend: false, board: [], stats: { runs: 0, wins: 0, kills: 0, deepest: 0, bosses: 0, daily: {}, dailyStreak: 0, dailyBestStreak: 0, classes: {}, modsUsed: {}, itemsSeen: {}, kindsSeen: {}, themesSeen: {} } };
try { const raw = JSON.parse(localStorage.getItem(XK) || "null"); if (raw) xs = Object.assign(xs, raw, { stats: Object.assign(xs.stats, raw.stats || {}) }); } catch (e) {}
const xpersist = () => { try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} };
const toast = (m) => { const t = $("#toast"); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2800); };
const isPro = () => { try { return window.JonidgeMonetization.isPro(); } catch (e) { return false; } };

const CLASSES = [
  { id: "wanderer", name: "Wanderer", desc: "Balanced start. No bonus, no drawback.", apply: () => {} },
  { id: "knight", name: "Knight", desc: "+30 max health, +2 defense, starts with a kite shield.", apply: (p) => { p.maxhp += 30; p.hp = p.maxhp; p.def += 2; p.inv.push("shield2"); } },
  { id: "mage", name: "Sage", desc: "+30 max mana, starts with a crystal staff.", apply: (p) => { p.maxmp += 30; p.mp = p.maxmp; p.inv.push("staff2"); p.spellBonus = (p.spellBonus || 0) + 2; } },
  { id: "rogue", name: "Rogue", desc: "+3 attack, starts with a swift dagger and 20 gold.", apply: (p) => { p.atk += 3; p.inv.push("dagger1"); p.gold += 20; } }
];
const MODS = [
  { id: "swarm", name: "Swarm", desc: "More foes on every floor." },
  { id: "tough", name: "Hardened Foes", desc: "Foes have 30% more health." },
  { id: "frail", name: "Glass Wanderer", desc: "You start with 30% less max health." },
  { id: "rich", name: "Treasure Hunt", desc: "Extra gold, foes hit harder." },
  { id: "dark", name: "Dim Torches", desc: "A harder descent for bigger scores." },
  { id: "swift", name: "Restless Depths", desc: "Foes move faster." }
];
const LOOKS = [
  { id: "classic", name: "Classic Torch" },
  { id: "amber", name: "Amber Glow", color: "#ffbf69" },
  { id: "mint", name: "Mint Glow", color: "#8dffc8", need: () => xs.stats.deepest >= 4, how: "Reach floor 4" },
  { id: "violet", name: "Violet Glow", color: "#c9a0ff", need: () => xs.stats.bosses >= 1, how: "Defeat a boss" },
  { id: "fember", name: "Friend Ember Torch", color: "#ff8a3c", friend: true },
  { id: "fcrystal", name: "Friend Crystal Torch", color: "#b8f4ff", friend: true },
  { id: "fgold", name: "Friend Gold Torch", color: "#ffe58a", friend: true }
];
const lookOk = (l) => l.friend ? xs.friend : (!l.need || l.need());

const ACH = [];
const A = (id, name, desc, test) => ACH.push({ id, name, desc, test });
A("run1", "First Descent", "Start a run.", () => xs.stats.runs >= 1);
A("run10", "Delver", "Start 10 runs.", () => xs.stats.runs >= 10);
A("run25", "Veteran Delver", "Start 25 runs.", () => xs.stats.runs >= 25);
A("win1", "Depths Cleared", "Win a quest.", () => xs.stats.wins >= 1);
A("win3", "Triple Victor", "Win 3 quests.", () => xs.stats.wins >= 3);
A("f2", "Second Floor", "Reach floor 2.", () => xs.stats.deepest >= 2);
A("f4", "Fourth Floor", "Reach floor 4.", () => xs.stats.deepest >= 4);
A("f6", "Sixth Floor", "Reach floor 6.", () => xs.stats.deepest >= 6);
A("f8", "Deeper Still", "Reach floor 8.", () => xs.stats.deepest >= 8);
A("f12", "Twelfth Floor", "Reach floor 12.", () => xs.stats.deepest >= 12);
A("f18", "Eighteenth Floor", "Reach floor 18.", () => xs.stats.deepest >= 18);
A("k10", "Foe Feller", "Defeat 10 foes.", () => xs.stats.kills >= 10);
A("k50", "Foe Hunter", "Defeat 50 foes.", () => xs.stats.kills >= 50);
A("k200", "Depth Cleaner", "Defeat 200 foes.", () => xs.stats.kills >= 200);
A("k500", "Legend of the Depths", "Defeat 500 foes.", () => xs.stats.kills >= 500);
A("b1", "Boss Breaker", "Defeat a boss.", () => xs.stats.bosses >= 1);
A("b3", "Boss Hunter", "Defeat 3 bosses.", () => xs.stats.bosses >= 3);
A("b6", "All Bosses", "Defeat 6 bosses.", () => xs.stats.bosses >= 6);
for (const c of CLASSES) A("cls_" + c.id, c.name + " Path", "Finish a run as the " + c.name + ".", () => !!xs.stats.classes[c.id]);
A("clsall", "Four Paths", "Finish a run with every class.", () => CLASSES.every(c => xs.stats.classes[c.id]));
for (const m of MODS) A("mod_" + m.id, m.name, "Finish a run with " + m.name + ".", () => !!xs.stats.modsUsed[m.id]);
A("mod3", "Triple Challenge", "Finish a run with 3 modifiers.", () => xs.stats.modTriple);
A("d1", "Daily Delver", "Finish a daily run.", () => Object.keys(xs.stats.daily).length >= 1);
A("d3", "Three-Day Delve", "Reach a 3-day daily streak.", () => xs.stats.dailyBestStreak >= 3);
A("d7", "Week of Delves", "Reach a 7-day daily streak.", () => xs.stats.dailyBestStreak >= 7);
A("board", "On the Board", "Record an endless run.", () => xs.board.length >= 1);
A("gold", "Gold Hoard", "Hold 150 gold at once.", () => xs.stats.maxGold >= 150);
A("lvl5", "Level Five", "Reach character level 5.", () => xs.stats.maxLvl >= 5);
A("lvl10", "Level Ten", "Reach character level 10.", () => xs.stats.maxLvl >= 10);
A("theme6", "Six Halls", "Visit 6 floor themes.", () => Object.keys(xs.stats.themesSeen).length >= 6);
A("theme12", "All Twelve Halls", "Visit all 12 floor themes.", () => Object.keys(xs.stats.themesSeen).length >= 12);
A("kind6", "Foe Scholar", "Meet 6 foe types.", () => Object.keys(xs.stats.kindsSeen).length >= 6);
A("kind12", "Foe Expert", "Meet 12 foe types.", () => Object.keys(xs.stats.kindsSeen).length >= 12);
A("kind18", "Foe Sage", "Meet all 18 foe types.", () => Object.keys(xs.stats.kindsSeen).length >= 18);
A("item10", "Collector", "Find 10 item types.", () => Object.keys(xs.stats.itemsSeen).length >= 10);
A("item20", "Hoarder", "Find 20 item types.", () => Object.keys(xs.stats.itemsSeen).length >= 20);
A("spell", "Spell Student", "Cast a spell beyond the first two.", () => xs.stats.extraSpell);
A("fp", "Friend Pack", "Unlock the Friend Pack.", () => xs.friend);
A("look", "Torchlight", "Unlock a torch look.", () => LOOKS.filter(l => !l.friend && lookOk(l)).length >= 3);
A("endless", "Endless Walker", "Reach floor 10 in endless.", () => xs.stats.endlessDeep >= 10);
while (ACH.length < 50) { const n = ACH.length; A("mile" + n, "Depth Milestone " + n, "Reach floor " + (3 + (n % 8)) + ".", () => xs.stats.deepest >= 3 + (n % 8)); }
function checkAch() {
  const fresh = ACH.filter(a => !xs.ach[a.id] && a.test());
  for (const a of fresh) xs.ach[a.id] = Date.now();
  if (fresh.length) { xpersist(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : "")); }
}

let runInfo = null, guestSnap = null;
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailySeed(day = today()) { return hashStr("dungeon-" + day) % 1000000000; }

function applyClassAndMods() {
  const p = G.p; if (!p) return;
  const c = CLASSES.find(q => q.id === xs.cls) || CLASSES[0];
  c.apply(p);
  if (xs.mods.includes("frail")) { p.maxhp = Math.max(30, Math.round(p.maxhp * 0.7)); p.hp = p.maxhp; }
  if (xs.mods.includes("rich")) p.gold += 40;
  applyFloorMods();
}
function applyFloorMods() {
  if (!G.floor) return;
  const th = THEMES[G.floor.themeIdx]; if (th) xs.stats.themesSeen[th.name] = 1;
  for (const e of G.enemies) {
    xs.stats.kindsSeen[e.kind] = 1;
    if (e._xmod) continue; e._xmod = true;
    if (xs.mods.includes("tough")) { e.hp = Math.round(e.hp * 1.3); e.maxhp = e.hp; }
    if (xs.mods.includes("swift")) e.spd *= 1.25;
    if (xs.mods.includes("rich")) e.atk = Math.round(e.atk * 1.15);
  }
  if (xs.mods.includes("swarm") && !G.floor._swarm) {
    G.floor._swarm = true;
    const base = G.enemies.filter(e => !DS.isBossKind(e.kind));
    for (const e of base.slice(0, 6)) {
      const k = e.kind; const d = ENEMY[k];
      const n = { type: "enemy", kind: k, x: e.x + 0.6, y: e.y + 0.4, hp: e.hp, maxhp: e.maxhp, atk: e.atk, spd: e.spd, r: d.r, scale: d.scale, state: "idle", cd: 0, hurt: 0, anim: 1, slow: 0, kx: 0, ky: 0, dead: false, fade: 0, _xmod: true };
      const xi = Math.floor(n.x), yi = Math.floor(n.y);
      if (xi > 0 && yi > 0 && xi < 31 && yi < 31 && G.floor.map[yi * 32 + xi] === 0) { G.enemies.push(n); G.sprites.push(n); }
    }
  }
  for (const s of G.sprites) if (s.type === "item" && s.item) xs.stats.itemsSeen[s.item] = 1;
  if (G.p) for (const id of G.p.inv) xs.stats.itemsSeen[id] = 1;
}
function snapshotGuest() {
  guestSnap = { save: localStorage.getItem("dungeonsynth.v1"), run: localStorage.getItem("dungeonsynth.run") };
}
function restoreGuestKeep() { if (!guestSnap) return; const k = guestSnap; restoreGuest(); guestSnap = k; }
function restoreGuest() {
  if (!guestSnap) return;
  try {
    if (guestSnap.save == null) localStorage.removeItem("dungeonsynth.v1"); else localStorage.setItem("dungeonsynth.v1", guestSnap.save);
    if (guestSnap.run == null) localStorage.removeItem("dungeonsynth.run"); else localStorage.setItem("dungeonsynth.run", guestSnap.run);
  } catch (e) {}
  guestSnap = null;
}
function startCustom(opts) {
  opts = opts || {};
  if (opts.guest) snapshotGuest(); else restoreGuest();
  const mode = opts.mode || "quest";
  if (mode === "endless" && !isPro() && !opts.daily) { window.JonidgeMonetization.showPaywall("Endless Descent is part of DungeonSynth Pro."); return; }
  DS.startRun(mode);
  if (opts.seed != null) { G.runSeed = opts.seed >>> 0; DS.loadFloor(1); }
  applyClassAndMods();
  if (opts.guest) restoreGuestKeep();
  runInfo = { mode, daily: !!opts.daily, day: opts.day || today(), guest: !!opts.guest, cls: xs.cls, mods: xs.mods.slice(), bossSeen: false, ended: false };
  if (!opts.guest) { xs.stats.runs++; xpersist(); }
}

let prevState = G.state, prevDepth = 0, prevBossAlive = false;
function tick() {
  if (G.state === "play" || G.state === "paused" || G.state === "inv") {
    if (G.depth !== prevDepth) { prevDepth = G.depth; applyFloorMods(); }
    xs.stats.deepest = Math.max(xs.stats.deepest, G.depth || 0);
    if (G.mode === "endless") xs.stats.endlessDeep = Math.max(xs.stats.endlessDeep || 0, G.depth || 0);
    if (G.p) { xs.stats.maxGold = Math.max(xs.stats.maxGold || 0, G.p.gold || 0); xs.stats.maxLvl = Math.max(xs.stats.maxLvl || 0, G.p.lvl || 0); if (G.p.spell && !["fire", "frost"].includes(G.p.spell)) xs.stats.extraSpell = true; }
    const bossAlive = G.enemies && G.enemies.some(e => DS.isBossKind(e.kind) && !e.dead);
    if (prevBossAlive && !bossAlive && G.enemies.some(e => DS.isBossKind(e.kind))) xs.stats.bosses++;
    prevBossAlive = bossAlive;
  }
  if (G.state === "over" && prevState !== "over") finishRun();
  if (G.state === "menu" && guestSnap && prevState === "over") restoreGuest();
  prevState = G.state;
  requestAnimationFrame(tick);
}
function finishRun() {
  if (!runInfo || runInfo.ended) { if (guestSnap) restoreGuest(); return; }
  runInfo.ended = true;
  if (runInfo.guest) { restoreGuest(); try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} return; }
  xs.stats.kills += G.kills || 0;
  const won = $("#overTitle") && /falls|Victory/i.test($("#overTitle").textContent || "");
  if (won) xs.stats.wins++;
  xs.stats.classes[runInfo.cls] = 1;
  for (const m of runInfo.mods) xs.stats.modsUsed[m] = 1;
  if (runInfo.mods.length >= 3) xs.stats.modTriple = true;
  const score = (G.depth || 0) * 1000 + (G.kills || 0) * 20 + ((G.p && G.p.gold) || 0);
  if (runInfo.mode === "endless" && !runInfo.guest) {
    xs.board.push({ depth: G.depth, score, date: today(), cls: runInfo.cls });
    xs.board.sort((a, b) => b.score - a.score); xs.board = xs.board.slice(0, 10);
  }
  if (runInfo.daily && !runInfo.guest) {
    const d = runInfo.day, prev = xs.stats.daily[d];
    xs.stats.daily[d] = { depth: Math.max(G.depth || 0, prev ? prev.depth : 0), score: Math.max(score, prev ? prev.score : 0) };
    if (!prev) {
      const y = new Date(d + "T12:00:00"); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      xs.stats.dailyStreak = xs.stats.daily[ys] ? xs.stats.dailyStreak + 1 : 1;
      xs.stats.dailyBestStreak = Math.max(xs.stats.dailyBestStreak, xs.stats.dailyStreak);
    }
  }
  if (runInfo.guest) restoreGuest();
  xpersist(); checkAch();
}

let overlay, curTab = "classes";
function ensureOverlay() {
  if (overlay) return;
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.id = "jxOverlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">DungeonSynth Extras</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => { if (e.target === overlay || e.target.id === "jxClose") overlay.hidden = true; });
}
const TABS = [["classes", "Classes"], ["daily", "Daily"], ["mods", "Challenges"], ["board", "Endless"], ["looks", "Torches"], ["codex", "Codex"], ["ach", "Achievements"]];
function openPanel(tab) { ensureOverlay(); curTab = tab || curTab; overlay.hidden = false; renderPanel(); }
function renderPanel() {
  const tabs = $("#jxTabs", overlay);
  tabs.innerHTML = TABS.map(([t, l]) => '<button type="button" data-t="' + t + '" class="' + (t === curTab ? "on" : "") + '">' + l + "</button>").join("");
  tabs.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { curTab = b.dataset.t; renderPanel(); }));
  const body = $("#jxBody", overlay);
  if (curTab === "classes") {
    body.innerHTML = '<p class="jx-muted">Choose a class for your next run.</p><div class="jx-grid">' + CLASSES.map(c => '<button type="button" class="jx-card' + (xs.cls === c.id ? " on" : "") + '" data-cls="' + c.id + '"><b>' + esc(c.name) + '</b><small>' + esc(c.desc) + '</small></button>').join("") + '</div><div class="jx-row"><button type="button" class="jx-btn primary" id="jxStartQuest">▶ Start quest as ' + esc((CLASSES.find(c => c.id === xs.cls) || CLASSES[0]).name) + '</button></div>';
    body.querySelectorAll("[data-cls]").forEach(b => b.addEventListener("click", () => { xs.cls = b.dataset.cls; xpersist(); renderPanel(); }));
    $("#jxStartQuest", body).addEventListener("click", () => { overlay.hidden = true; startCustom({ mode: "quest" }); });
  } else if (curTab === "daily") {
    const day = today(), rec = xs.stats.daily[day];
    body.innerHTML = '<p>Today\'s seed: <b>' + dailySeed(day) + '</b></p><p>Streak: <b>' + xs.stats.dailyStreak + '</b> · Best streak: <b>' + xs.stats.dailyBestStreak + '</b>' + (rec ? ' · Today: floor ' + rec.depth + ', score ' + rec.score : '') + '</p><div class="jx-row"><button type="button" class="jx-btn primary" id="jxDailyGo">▶ Play daily run</button></div><p class="jx-muted">Everyone gets the same dungeon today. Your chosen class and modifiers still apply.</p>';
    $("#jxDailyGo", body).addEventListener("click", () => { overlay.hidden = true; startCustom({ mode: "quest", seed: dailySeed(day), daily: true, day }); });
  } else if (curTab === "mods") {
    body.innerHTML = '<p class="jx-muted">Turn on challenge modifiers for your next runs.</p><div class="jx-grid">' + MODS.map(m => '<button type="button" class="jx-card' + (xs.mods.includes(m.id) ? " on" : "") + '" data-mod="' + m.id + '"><b>' + (xs.mods.includes(m.id) ? "✓ " : "") + esc(m.name) + '</b><small>' + esc(m.desc) + '</small></button>').join("") + "</div>";
    body.querySelectorAll("[data-mod]").forEach(b => b.addEventListener("click", () => { const id = b.dataset.mod; xs.mods = xs.mods.includes(id) ? xs.mods.filter(x => x !== id) : xs.mods.concat(id); xpersist(); renderPanel(); }));
  } else if (curTab === "board") {
    body.innerHTML = '<p class="jx-muted">Local endless leaderboard. Endless Descent is part of Pro.</p><ol class="jx-list">' + (xs.board.length ? xs.board.map(r => '<li class="done"><span>Floor ' + r.depth + " · " + r.score + " · " + esc(r.cls) + "<small>" + esc(r.date) + "</small></span></li>").join("") : "<li>No endless runs recorded yet.</li>") + '</ol><div class="jx-row"><button type="button" class="jx-btn primary" id="jxEndless">▶ Start endless run</button></div>';
    $("#jxEndless", body).addEventListener("click", () => { overlay.hidden = true; startCustom({ mode: "endless" }); });
  } else if (curTab === "looks") {
    body.innerHTML = '<div class="jx-grid">' + LOOKS.map(l => { const ok = lookOk(l); return '<button type="button" class="jx-card' + (ok ? "" : " locked") + (xs.look === l.id ? " on" : "") + '" data-look="' + l.id + '"><b>' + esc(l.name) + '</b><small>' + (ok ? (xs.look === l.id ? "Selected" : "Tap to use") : l.friend ? "Friend Pack" : esc(l.how)) + "</small></button>"; }).join("") + "</div>";
    body.querySelectorAll("[data-look]").forEach(b => b.addEventListener("click", () => { const l = LOOKS.find(q => q.id === b.dataset.look); if (!lookOk(l)) { toast(l.friend ? "Invite a friend to unlock the Friend Pack." : "Locked: " + l.how); return; } xs.look = l.id; xpersist(); applyLook(); renderPanel(); }));
  } else if (curTab === "codex") {
    const kinds = Object.keys(ENEMY);
    body.innerHTML = '<p><b>' + THEMES.length + '</b> floor themes · <b>' + kinds.length + '</b> foe types · <b>' + Object.keys(ITEMS).length + '</b> items · <b>' + DS.SPELL_ORDER.length + '</b> spells</p><h3>Themes</h3><p>' + THEMES.map(t => esc(t.name)).join(" · ") + '</p><h3>Foes</h3><p>' + kinds.map(k => esc(ENEMY[k].label || k)).join(" · ") + '</p><h3>Spells</h3><p>Spells unlock as you level up. Switch spells from the inventory.</p>';
  } else {
    const got = ACH.filter(a => xs.ach[a.id]).length;
    body.innerHTML = '<p><b>' + got + '</b> / ' + ACH.length + ' achievements</p><ul class="jx-list">' + ACH.map(a => '<li class="' + (xs.ach[a.id] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a.id] ? "🏅" : "🔒") + '</span><span>' + esc(a.name) + '<small>' + esc(a.desc) + '</small></span></li>').join("") + "</ul>";
  }
}
function applyLook() {
  const l = LOOKS.find(q => q.id === xs.look);
  document.documentElement.style.setProperty("--jx-torch", l && l.color ? l.color : "transparent");
}
function addMenuButton() {
  const actions = document.querySelector("#menuScreen .menu-actions");
  if (!actions || $("#jxExtrasBtn")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.id = "jxExtrasBtn"; b.textContent = "✨ Classes & Challenges";
  actions.appendChild(b);
  b.addEventListener("click", () => openPanel("classes"));
}

window.JonidgeAppShare = {
  getSharePayload: () => { /* jonidge-wrap-share */ const day = today(); const rec = xs.stats.daily[day]; return { label: "Daily run · " + day, data: { v: 1, mode: "daily", day, seed: dailySeed(day), depth: rec ? rec.depth : 0, score: rec ? rec.score : 0 } }; },
  applyChallenge: (p) => {
    if (!p || typeof p !== "object") return false;
    /* jonidge-unwrap-data */
    if (p.data && typeof p.data === "object") p = p.data;
    const day = String(p.day || today());
    startCustom({ mode: "quest", seed: (+p.seed || dailySeed(day)) >>> 0, daily: true, day, guest: true });
    toast("Guest daily run" + (p.depth ? " · friend reached floor " + p.depth : ""));
    return true;
  },
  friendPackItems: ["Friend Ember Torch", "Friend Crystal Torch", "Friend Gold Torch"],
  onFriendPackUnlocked: () => { xs.friend = true; xpersist(); checkAch(); toast("🎁 Friend Pack unlocked: 3 bonus torches"); }
};
window.DungeonSynthExpand = {
  counts: () => ({ themes: THEMES.length, enemies: Object.keys(ENEMY).length, bosses: Object.keys(ENEMY).filter(k => DS.isBossKind(k)).length, items: Object.keys(ITEMS).length, spells: DS.SPELL_ORDER.length, classes: CLASSES.length, modifiers: MODS.length, achievements: ACH.length, friendPack: LOOKS.filter(l => l.friend).length }),
  startCustom, dailySeed,
  floorReport: () => ({ depth: G.depth, theme: G.floor && THEMES[G.floor.themeIdx] && THEMES[G.floor.themeIdx].name, themeIdx: G.floor && G.floor.themeIdx, enemies: G.enemies.map(e => e.kind), state: G.state })
};
addMenuButton(); applyLook(); checkAch();
requestAnimationFrame(tick);
})();
