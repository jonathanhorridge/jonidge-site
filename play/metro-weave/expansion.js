/* MetroWeave expansion — 20 maps, daily & weekly seeded challenges, sandbox, mutators, line colour themes, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const MWX = window.MetroWeave;
if (!MWX) return;
const { G, MAPS, LINE_COLORS } = MWX;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const XK = "metroweave.expand.v1";
let xs = { ach: {}, theme: "classic", friend: false, muts: [], stats: { cities: 0, delivered: 0, bestDelivered: 0, bestWeek: 0, maps: {}, daily: {}, dailyStreak: 0, dailyBestStreak: 0, weekly: {}, sandbox: 0, mutsUsed: {} } };
try { const raw = JSON.parse(localStorage.getItem(XK) || "null"); if (raw) xs = Object.assign(xs, raw, { stats: Object.assign(xs.stats, raw.stats || {}) }); } catch (e) {}
const xpersist = () => { try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} };
const toast = (m) => { const t = $("#toast"); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2800); };
const isPro = () => { try { return window.JonidgeMonetization.isPro(); } catch (e) { return false; } };

const THEMES = [
  { id: "classic", name: "Classic Lines", colors: null },
  { id: "pastel", name: "Pastel Lines", colors: ["#f28b82", "#8ab4f8", "#81c995", "#fdd663", "#c58af9", "#78d9ec", "#ffb3c7"] },
  { id: "dusk", name: "Dusk Lines", colors: ["#b23a48", "#3d5a80", "#2a9d8f", "#e9c46a", "#6d597a", "#457b9d", "#e76f51"], need: () => xs.stats.bestWeek >= 4, how: "Survive 4 weeks" },
  { id: "contrast", name: "Bold Lines", colors: ["#d00000", "#003049", "#2b9348", "#ffb703", "#7209b7", "#0077b6", "#fb5607"], need: () => Object.keys(xs.stats.maps).length >= 5, how: "Play 5 different maps" },
  { id: "fember", name: "Friend Ember Lines", colors: ["#ff8a3c", "#ffb067", "#e36414", "#ffd6a5", "#c7511f", "#ff9f68", "#a8431a"], friend: true },
  { id: "fcrystal", name: "Friend Crystal Lines", colors: ["#48cae4", "#90e0ef", "#00b4d8", "#caf0f8", "#0096c7", "#ade8f4", "#0077b6"], friend: true },
  { id: "fgold", name: "Friend Gold Lines", colors: ["#e0b000", "#f2cc4d", "#c99700", "#ffe58a", "#a67c00", "#f6d365", "#8a6500"], friend: true }
];
const themeOk = (t) => t.friend ? xs.friend : (!t.need || t.need());
const BASE_COLORS = LINE_COLORS.slice();
function applyTheme() {
  const t = THEMES.find(q => q.id === xs.theme) || THEMES[0];
  const cols = themeOk(t) && t.colors ? t.colors : BASE_COLORS;
  cols.forEach((c, i) => { LINE_COLORS[i] = c; });
  if (G.lines) G.lines.forEach((ln, i) => { ln.color = LINE_COLORS[i % LINE_COLORS.length]; });
}

const MUTS = [
  { id: "flood", name: "High Water", desc: "Start with one fewer crossing." },
  { id: "rush", name: "Rush Hour", desc: "Commuters arrive faster." },
  { id: "few", name: "Short Supply", desc: "Start with one fewer bridge kit and smaller trains." },
  { id: "boom", name: "Building Boom", desc: "Stations appear sooner." },
  { id: "calm", name: "Quiet Week", desc: "A gentler start with one extra crossing." }
];

const ACH = [];
const A = (id, name, desc, test) => ACH.push({ id, name, desc, test });
A("c1", "First City", "Start a city.", () => xs.stats.cities >= 1);
A("c10", "City Planner", "Start 10 cities.", () => xs.stats.cities >= 10);
A("c25", "Master Planner", "Start 25 cities.", () => xs.stats.cities >= 25);
A("d50", "Fifty Riders", "Deliver 50 commuters in one city.", () => xs.stats.bestDelivered >= 50);
A("d150", "Busy Network", "Deliver 150 commuters in one city.", () => xs.stats.bestDelivered >= 150);
A("d400", "Grand Network", "Deliver 400 commuters in one city.", () => xs.stats.bestDelivered >= 400);
A("d1000", "Thousand Rides", "Deliver 1,000 commuters in total.", () => xs.stats.delivered >= 1000);
A("w3", "Three Weeks", "Survive 3 weeks.", () => xs.stats.bestWeek >= 3);
A("w6", "Six Weeks", "Survive 6 weeks.", () => xs.stats.bestWeek >= 6);
A("w10", "Ten Weeks", "Survive 10 weeks.", () => xs.stats.bestWeek >= 10);
A("w15", "Fifteen Weeks", "Survive 15 weeks.", () => xs.stats.bestWeek >= 15);
A("m3", "Map Tour", "Play 3 maps.", () => Object.keys(xs.stats.maps).length >= 3);
A("m8", "Map Explorer", "Play 8 maps.", () => Object.keys(xs.stats.maps).length >= 8);
A("m14", "Map Collector", "Play 14 maps.", () => Object.keys(xs.stats.maps).length >= 14);
A("m20", "All Twenty Maps", "Play all 20 maps.", () => Object.keys(xs.stats.maps).length >= 20);
A("day1", "Daily Rider", "Finish a daily map.", () => Object.keys(xs.stats.daily).length >= 1);
A("day3", "Three-Day Commute", "Reach a 3-day daily streak.", () => xs.stats.dailyBestStreak >= 3);
A("day7", "Week of Commutes", "Reach a 7-day daily streak.", () => xs.stats.dailyBestStreak >= 7);
A("wk1", "Weekly Challenge", "Finish a weekly challenge.", () => Object.keys(xs.stats.weekly).length >= 1);
A("wk4", "Monthly Regular", "Finish 4 weekly challenges.", () => Object.keys(xs.stats.weekly).length >= 4);
A("sb", "Sandbox Builder", "Play sandbox mode.", () => xs.stats.sandbox >= 1);
for (const m of MUTS) A("mut_" + m.id, m.name, "Finish a city with " + m.name + ".", () => !!xs.stats.mutsUsed[m.id]);
A("theme", "New Colours", "Unlock a line colour theme.", () => THEMES.filter(t => !t.friend && themeOk(t)).length >= 3);
A("fp", "Friend Pack", "Unlock the Friend Pack.", () => xs.friend);
for (const m of MAPS) A("map_" + m.id, m.name, "Play " + m.name + ".", () => !!xs.stats.maps[m.id]);
while (ACH.length < 40) { const n = ACH.length; A("wk" + n, "Week Goal " + n, "Survive " + (2 + n % 6) + " weeks.", () => xs.stats.bestWeek >= 2 + n % 6); }
function checkAch() {
  const fresh = ACH.filter(a => !xs.ach[a.id] && a.test());
  fresh.forEach(a => xs.ach[a.id] = Date.now());
  if (fresh.length) { xpersist(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : "")); }
}

const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function weekKey(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); const wk = Math.ceil((((t - y0) / 86400000) + 1) / 7); return t.getUTCFullYear() + "-W" + String(wk).padStart(2, "0"); }
function dailyInfo(day = today()) { const h = hashStr("metro-day-" + day); return { day, map: MAPS[h % MAPS.length], seed: h % 1000000000 }; }
function weeklyInfo(wk = weekKey()) { const h = hashStr("metro-week-" + wk); return { wk, map: MAPS[h % MAPS.length], seed: h % 1000000000 }; }

let run = null, guestSnap = null;
function snapGuest() { guestSnap = { save: localStorage.getItem("metroweave.v1"), run: localStorage.getItem("metroweave.run") }; }
function restoreGuest() {
  if (!guestSnap) return;
  try {
    if (guestSnap.save == null) localStorage.removeItem("metroweave.v1"); else localStorage.setItem("metroweave.v1", guestSnap.save);
    if (guestSnap.run == null) localStorage.removeItem("metroweave.run"); else localStorage.setItem("metroweave.run", guestSnap.run);
  } catch (e) {}
  guestSnap = null;
}
function startCity(map, opts = {}) {
  if (map.pro && !isPro() && !opts.allowLocked) { window.JonidgeMonetization.showPaywall(map.name + " is part of MetroWeave Pro."); return false; }
  if (opts.guest) snapGuest(); else restoreGuest();
  if (opts.seed != null) window.__mwSeed = opts.seed >>> 0;
  MWX.newCity(map);
  const muts = opts.sandbox ? [] : xs.muts.slice();
  if (muts.includes("flood") || muts.includes("few")) G.bridges = Math.max(1, G.bridges - 1);
  if (muts.includes("few")) G.capacity = Math.max(3, G.capacity - 2);
  if (muts.includes("calm")) G.bridges++;
  if (opts.sandbox) { G.bridges += 6; G.capacity += 6; G.hubBonus += 6; xs.stats.sandbox++; }
  applyTheme();
  run = { map, mode: opts.mode || "normal", key: opts.key, guest: !!opts.guest, sandbox: !!opts.sandbox, muts, ended: false, rush: muts.includes("rush"), boom: muts.includes("boom") };
  if (!opts.guest) { xs.stats.cities++; xs.stats.maps[map.id] = 1; xpersist(); }
  return true;
}

let prevState = G.state;
function tick() {
  if (run && !run.ended && (G.state === "play" || G.state === "upgrade" || G.state === "paused")) {
    if (run.rush && G.spawnT > 0.2) G.spawnT *= 0.985;
    if (run.boom && G.stationT > 3) G.stationT = Math.min(G.stationT, 6);
    if (!run.guest) { xs.stats.bestWeek = Math.max(xs.stats.bestWeek, G.week || 0); xs.stats.bestDelivered = Math.max(xs.stats.bestDelivered, G.delivered || 0); }
  }
  if (G.state === "over" && prevState !== "over") finish();
  if (G.state === "menu" && guestSnap && prevState !== "menu" && prevState !== "play") restoreGuest();
  prevState = G.state;
  requestAnimationFrame(tick);
}
function finish() {
  if (!run || run.ended) return;
  run.ended = true;
  if (run.guest) { restoreGuest(); return; }
  xs.stats.delivered += G.delivered || 0;
  xs.stats.bestDelivered = Math.max(xs.stats.bestDelivered, G.delivered || 0);
  xs.stats.bestWeek = Math.max(xs.stats.bestWeek, G.week || 0);
  for (const m of run.muts) xs.stats.mutsUsed[m] = 1;
  if (!run.guest && run.mode === "daily") {
    const d = run.key, prev = xs.stats.daily[d];
    xs.stats.daily[d] = { delivered: Math.max(G.delivered, prev ? prev.delivered : 0) };
    if (!prev) {
      const y = new Date(d + "T12:00:00"); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      xs.stats.dailyStreak = xs.stats.daily[ys] ? xs.stats.dailyStreak + 1 : 1;
      xs.stats.dailyBestStreak = Math.max(xs.stats.dailyBestStreak, xs.stats.dailyStreak);
    }
  }
  if (!run.guest && run.mode === "weekly") { const prev = xs.stats.weekly[run.key] || 0; xs.stats.weekly[run.key] = Math.max(prev, G.delivered); }
  if (run.guest) restoreGuest();
  xpersist(); checkAch();
}

function rebuildMapList() {
  const box = $("#mapList"); if (!box) return;
  if (box.children.length >= MAPS.length && box.dataset.jx === "1") return;
  MWX.buildMapList();
  box.dataset.jx = "1";
}
// original list is built before this script and on menu refresh; rebuild when menu shows
const menuObs = new MutationObserver(() => { const box = $("#mapList"); if (box && box.children.length < MAPS.length) { box.dataset.jx = "0"; rebuildMapList(); } });
if ($("#mapList")) menuObs.observe($("#mapList"), { childList: true });
if ($("#menuScreen")) menuObs.observe($("#menuScreen"), { attributes: true, attributeFilter: ["hidden"] });

let overlay, curTab = "maps";
function ensureOverlay() {
  if (overlay) return;
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.id = "jxOverlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">MetroWeave Extras</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => { if (e.target === overlay || e.target.id === "jxClose") overlay.hidden = true; });
}
const TABS = [["maps", "Maps"], ["daily", "Daily"], ["weekly", "Weekly"], ["sandbox", "Sandbox"], ["muts", "Events"], ["themes", "Colours"], ["ach", "Achievements"]];
function openPanel(tab) { ensureOverlay(); curTab = tab || curTab; overlay.hidden = false; renderPanel(); }
function mapButtons(attr) {
  return '<div class="jx-grid">' + MAPS.map(m => { const locked = m.pro && !isPro(); return '<button type="button" class="jx-card' + (locked ? " locked" : "") + '" data-' + attr + '="' + m.id + '"><b>' + (locked ? "🔒 " : "") + esc(m.name) + '</b><small>' + esc(m.desc) + "</small></button>"; }).join("") + "</div>";
}
function renderPanel() {
  const tabs = $("#jxTabs", overlay);
  tabs.innerHTML = TABS.map(([t, l]) => '<button type="button" data-t="' + t + '" class="' + (t === curTab ? "on" : "") + '">' + l + "</button>").join("");
  tabs.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { curTab = b.dataset.t; renderPanel(); }));
  const body = $("#jxBody", overlay);
  if (curTab === "maps") {
    body.innerHTML = '<p class="jx-muted">' + MAPS.length + ' maps · ' + MWX.UPGRADES.length + ' upgrades.</p>' + mapButtons("map");
    body.querySelectorAll("[data-map]").forEach(b => b.addEventListener("click", () => { const m = MAPS.find(q => q.id === b.dataset.map); overlay.hidden = true; startCity(m); }));
  } else if (curTab === "daily") {
    const d = dailyInfo(), rec = xs.stats.daily[d.day];
    body.innerHTML = '<p>Today\'s map: <b>' + esc(d.map.name) + '</b></p><p>Streak: <b>' + xs.stats.dailyStreak + '</b> · Best streak: <b>' + xs.stats.dailyBestStreak + '</b>' + (rec ? " · Today: " + rec.delivered + " delivered" : "") + '</p><div class="jx-row"><button class="jx-btn primary" type="button" id="jxDailyGo">▶ Play daily map</button></div><p class="jx-muted">Everyone gets the same map and station layout today.</p>';
    $("#jxDailyGo", body).addEventListener("click", () => { overlay.hidden = true; startCity(d.map, { seed: d.seed, mode: "daily", key: d.day, allowLocked: true }); });
  } else if (curTab === "weekly") {
    const w = weeklyInfo(), rec = xs.stats.weekly[w.wk];
    body.innerHTML = '<p>This week (' + esc(w.wk) + '): <b>' + esc(w.map.name) + '</b></p><p>Best this week: <b>' + (rec || 0) + '</b> delivered</p><div class="jx-row"><button class="jx-btn primary" type="button" id="jxWeekGo">▶ Play weekly challenge</button></div><p class="jx-muted">A new seeded map every week, the same for everyone.</p>';
    $("#jxWeekGo", body).addEventListener("click", () => { overlay.hidden = true; startCity(w.map, { seed: w.seed, mode: "weekly", key: w.wk, allowLocked: true }); });
  } else if (curTab === "sandbox") {
    body.innerHTML = '<p class="jx-muted">Sandbox gives extra crossings, bigger trains and roomier stations. Pick a map.</p>' + mapButtons("sb");
    body.querySelectorAll("[data-sb]").forEach(b => b.addEventListener("click", () => { const m = MAPS.find(q => q.id === b.dataset.sb); overlay.hidden = true; startCity(m, { sandbox: true }); }));
  } else if (curTab === "muts") {
    body.innerHTML = '<p class="jx-muted">Events change the rules of your next cities.</p><div class="jx-grid">' + MUTS.map(m => '<button type="button" class="jx-card' + (xs.muts.includes(m.id) ? " on" : "") + '" data-mut="' + m.id + '"><b>' + (xs.muts.includes(m.id) ? "✓ " : "") + esc(m.name) + '</b><small>' + esc(m.desc) + "</small></button>").join("") + "</div>";
    body.querySelectorAll("[data-mut]").forEach(b => b.addEventListener("click", () => { const id = b.dataset.mut; xs.muts = xs.muts.includes(id) ? xs.muts.filter(x => x !== id) : xs.muts.concat(id); xpersist(); renderPanel(); }));
  } else if (curTab === "themes") {
    body.innerHTML = '<div class="jx-grid">' + THEMES.map(t => { const ok = themeOk(t); return '<button type="button" class="jx-card' + (ok ? "" : " locked") + (xs.theme === t.id ? " on" : "") + '" data-th="' + t.id + '"><b>' + esc(t.name) + '</b><small>' + (ok ? (xs.theme === t.id ? "Selected" : "Tap to use") : t.friend ? "Friend Pack" : esc(t.how)) + "</small></button>"; }).join("") + "</div>";
    body.querySelectorAll("[data-th]").forEach(b => b.addEventListener("click", () => { const t = THEMES.find(q => q.id === b.dataset.th); if (!themeOk(t)) { toast(t.friend ? "Invite a friend to unlock the Friend Pack." : "Locked: " + t.how); return; } xs.theme = t.id; xpersist(); applyTheme(); renderPanel(); }));
  } else {
    const got = ACH.filter(a => xs.ach[a.id]).length;
    body.innerHTML = '<p><b>' + got + '</b> / ' + ACH.length + ' achievements</p><ul class="jx-list">' + ACH.map(a => '<li class="' + (xs.ach[a.id] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a.id] ? "🏅" : "🔒") + '</span><span>' + esc(a.name) + '<small>' + esc(a.desc) + '</small></span></li>').join("") + "</ul>";
  }
}
function addMenuButton() {
  const actions = document.querySelector("#menuScreen .menu-actions");
  if (!actions || $("#jxExtrasBtn")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.id = "jxExtrasBtn"; b.textContent = "✨ Maps & Challenges";
  actions.appendChild(b); b.addEventListener("click", () => openPanel("maps"));
}
window.JonidgeAppShare = {
  getSharePayload: () => { /* jonidge-wrap-share */ const d = dailyInfo(); const rec = xs.stats.daily[d.day]; return { label: "Daily challenge · " + d.day, data: { v: 1, mode: "daily", day: d.day, map: d.map.id, seed: d.seed, delivered: rec ? rec.delivered : 0 } }; },
  applyChallenge: (p) => {
    if (!p || typeof p !== "object") return false;
    /* jonidge-unwrap-data */
    if (p.data && typeof p.data === "object") p = p.data;
    const m = MAPS.find(q => q.id === p.map) || dailyInfo().map;
    startCity(m, { seed: +p.seed || dailyInfo().seed, mode: "daily", key: String(p.day || today()), guest: true, allowLocked: true });
    toast("Guest challenge on " + m.name + (p.delivered ? " · friend delivered " + p.delivered : ""));
    return true;
  },
  friendPackItems: ["Friend Ember Lines", "Friend Crystal Lines", "Friend Gold Lines"],
  onFriendPackUnlocked: () => { xs.friend = true; xpersist(); checkAch(); toast("🎁 Friend Pack unlocked: 3 bonus line themes"); }
};
window.MetroWeaveExpand = {
  counts: () => ({ maps: MAPS.length, upgrades: MWX.UPGRADES.length, themes: THEMES.length, mutators: MUTS.length, achievements: ACH.length, friendPack: THEMES.filter(t => t.friend).length }),
  startCity, dailyInfo, weeklyInfo,
  mapReport: () => MAPS.map(m => { MWX.newCity(m); return { id: m.id, stations: G.stations.length, water: !!m.islands || m.rivers.length + m.lakes.length > 0, seed: G.seed }; })
};
addMenuButton(); applyTheme(); rebuildMapList(); checkAch();
requestAnimationFrame(tick);
/* jonidge-menu-mutators: cities started from the base menu/restart/again buttons also get the active event mutators */
function applyMenuStartMutators() {
  if (G.state !== "play") return; // base handler bailed out (e.g. Pro paywall)
  restoreGuest();
  const muts = xs.muts.slice();
  if (muts.includes("flood") || muts.includes("few")) G.bridges = Math.max(1, G.bridges - 1);
  if (muts.includes("few")) G.capacity = Math.max(3, G.capacity - 2);
  if (muts.includes("calm")) G.bridges++;
  applyTheme();
  run = { map: G.map, mode: "normal", key: undefined, guest: false, sandbox: false, muts, ended: false, rush: muts.includes("rush"), boom: muts.includes("boom") };
  xs.stats.cities++; xs.stats.maps[G.map.id] = 1; xpersist();
  if (typeof updateHud === "function") updateHud();
}
for (const id of ["#playBtn", "#restartBtn", "#againBtn"]) {
  const b = $(id);
  if (b) b.addEventListener("click", applyMenuStartMutators);
}
})();
