/* BeatBlade expansion — daily song, practice loop, extra modifiers, chart editor with share codes, skins & trails, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const BB = window.BeatBlade;
if (!BB) return;
const { G, SONGS } = BB;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const XK = "beatblade.expand.v1";
let xs = { ach: {}, skin: "classic", trail: "classic", friend: false, mods: [], charts: [], stats: { plays: 0, clears: 0, fullCombo: 0, bestScore: 0, songs: {}, diffs: {}, daily: {}, dailyStreak: 0, dailyBestStreak: 0, practice: 0, editor: 0, modsUsed: {} } };
try { const raw = JSON.parse(localStorage.getItem(XK) || "null"); if (raw) xs = Object.assign(xs, raw, { stats: Object.assign(xs.stats, raw.stats || {}) }); } catch (e) {}
const xpersist = () => { try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} };
const toast = (m) => { const t = $("#toast"); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2800); };
const isPro = () => { try { return window.JonidgeMonetization.isPro(); } catch (e) { return false; } };

const SKINS = [
  { id: "classic", name: "Classic Notes", color: null },
  { id: "amber", name: "Amber Notes", color: "#ffbf69" },
  { id: "mint", name: "Mint Notes", color: "#8dffc8", need: () => xs.stats.clears >= 3, how: "Finish 3 songs" },
  { id: "rose", name: "Rose Notes", color: "#ff8fb3", need: () => xs.stats.fullCombo >= 1, how: "Get a full combo" },
  { id: "ice", name: "Ice Notes", color: "#b8f4ff", need: () => Object.keys(xs.stats.songs).length >= 6, how: "Play 6 songs" },
  { id: "lime", name: "Lime Notes", color: "#c6ff6b", need: () => xs.stats.bestScore >= 100000, how: "Score 100,000" },
  { id: "violet", name: "Violet Notes", color: "#c9a0ff", need: () => !!xs.stats.diffs.expert, how: "Finish an Expert chart" },
  { id: "sunset", name: "Sunset Notes", color: "#ff9a6b", need: () => Object.keys(xs.stats.daily).length >= 3, how: "Play 3 daily songs" },
  { id: "pearl", name: "Pearl Notes", color: "#fff4e0", need: () => xs.stats.clears >= 10, how: "Finish 10 songs" },
  { id: "fember", name: "Friend Ember Notes", color: "#ff8a3c", friend: true },
  { id: "fcrystal", name: "Friend Crystal Notes", color: "#b8f4ff", friend: true }
];
const TRAILS = [
  { id: "classic", name: "Classic Trail", color: null },
  { id: "gold", name: "Gold Trail", color: "#ffd24a" },
  { id: "cyan", name: "Cyan Trail", color: "#3df0ff", need: () => xs.stats.plays >= 5, how: "Play 5 songs" },
  { id: "pink", name: "Pink Trail", color: "#ff3fa4", need: () => !!xs.stats.diffs.hard, how: "Finish a Hard chart" },
  { id: "green", name: "Green Trail", color: "#7dff6b", need: () => xs.stats.practice >= 1, how: "Use practice mode" },
  { id: "white", name: "White Trail", color: "#ffffff", need: () => xs.stats.maxCombo >= 50, how: "Reach a 50 combo" },
  { id: "orange", name: "Orange Trail", color: "#ff7a3c", need: () => Object.keys(xs.stats.songs).length >= 12, how: "Play 12 songs" },
  { id: "blue", name: "Blue Trail", color: "#4d7cff", need: () => xs.stats.editor >= 1, how: "Save a chart in the editor" },
  { id: "fgold", name: "Friend Gold Trail", color: "#ffe58a", friend: true }
];
const okSkin = (s) => s.friend ? xs.friend : (!s.need || s.need());

const MODS = [
  { id: "mirror", name: "Mirror Lanes", desc: "Lanes are flipped left to right." },
  { id: "shuffle", name: "Shuffled Lanes", desc: "Each note moves to a seeded lane." },
  { id: "dense", name: "Extra Notes", desc: "Adds notes between existing ones." },
  { id: "sparse", name: "Fewer Notes", desc: "Removes every third note." },
  { id: "swap", name: "Outer Swap", desc: "Outer lanes swap with inner lanes." },
  { id: "holds", name: "All Holds", desc: "Tap notes become short holds." },
  { id: "slashy", name: "Slash Party", desc: "Some tap notes become slashes." },
  { id: "mirror2", name: "Lane Rotate", desc: "Every lane shifts one step right." }
];

const ACH = [];
const A = (id, name, desc, test) => ACH.push({ id, name, desc, test });
A("p1", "First Beat", "Play a song.", () => xs.stats.plays >= 1);
A("p10", "Rhythm Regular", "Play 10 songs.", () => xs.stats.plays >= 10);
A("p30", "Rhythm Veteran", "Play 30 songs.", () => xs.stats.plays >= 30);
A("c1", "Song Finished", "Finish a song.", () => xs.stats.clears >= 1);
A("c10", "Ten Finishes", "Finish 10 songs.", () => xs.stats.clears >= 10);
A("fc", "Full Combo", "Finish a song with no misses.", () => xs.stats.fullCombo >= 1);
A("fc5", "Combo Keeper", "Get 5 full combos.", () => xs.stats.fullCombo >= 5);
A("s50", "Score 50K", "Score 50,000.", () => xs.stats.bestScore >= 50000);
A("s100", "Score 100K", "Score 100,000.", () => xs.stats.bestScore >= 100000);
A("s200", "Score 200K", "Score 200,000.", () => xs.stats.bestScore >= 200000);
A("combo50", "Combo 50", "Reach a 50 combo.", () => (xs.stats.maxCombo || 0) >= 50);
A("combo100", "Combo 100", "Reach a 100 combo.", () => (xs.stats.maxCombo || 0) >= 100);
A("easy", "Easy Rider", "Finish an Easy chart.", () => !!xs.stats.diffs.easy);
A("normal", "Normal Clear", "Finish a Normal chart.", () => !!xs.stats.diffs.normal);
A("hard", "Hard Clear", "Finish a Hard chart.", () => !!xs.stats.diffs.hard);
A("expert", "Expert Clear", "Finish an Expert chart.", () => !!xs.stats.diffs.expert);
A("alldiff", "Four Difficulties", "Finish all four difficulties.", () => ["easy", "normal", "hard", "expert"].every(d => xs.stats.diffs[d]));
A("song6", "Six Songs", "Play 6 different songs.", () => Object.keys(xs.stats.songs).length >= 6);
A("song15", "Fifteen Songs", "Play 15 different songs.", () => Object.keys(xs.stats.songs).length >= 15);
A("song30", "All Thirty Songs", "Play all 30 songs.", () => Object.keys(xs.stats.songs).length >= 30);
A("d1", "Daily Blade", "Finish a daily song.", () => Object.keys(xs.stats.daily).length >= 1);
A("d3", "Three-Day Beat", "Reach a 3-day daily streak.", () => xs.stats.dailyBestStreak >= 3);
A("d7", "Week of Beats", "Reach a 7-day daily streak.", () => xs.stats.dailyBestStreak >= 7);
A("pr", "Practice Makes", "Use practice mode.", () => xs.stats.practice >= 1);
A("ed", "Chart Maker", "Save a chart in the editor.", () => xs.stats.editor >= 1);
A("edplay", "Custom Play", "Play a custom chart.", () => xs.stats.customPlays >= 1);
for (const m of MODS) A("mod_" + m.id, m.name, "Finish a song with " + m.name + ".", () => !!xs.stats.modsUsed[m.id]);
A("skin", "New Look", "Unlock a note skin.", () => SKINS.filter(s => !s.friend && okSkin(s)).length >= 3);
A("trail", "Trail Blazer", "Unlock a blade trail.", () => TRAILS.filter(s => !s.friend && okSkin(s)).length >= 3);
A("fp", "Friend Pack", "Unlock the Friend Pack.", () => xs.friend);
A("acc90", "Sharp Timing", "Finish with 90% accuracy.", () => xs.stats.bestAcc >= 0.9);
A("acc95", "Precise Blade", "Finish with 95% accuracy.", () => xs.stats.bestAcc >= 0.95);
while (ACH.length < 40) { const n = ACH.length; A("play" + n, "Play Milestone " + n, "Play " + (2 + n % 9) + " songs.", () => xs.stats.plays >= 2 + n % 9); }
function checkAch() {
  const fresh = ACH.filter(a => !xs.ach[a.id] && a.test());
  fresh.forEach(a => xs.ach[a.id] = Date.now());
  if (fresh.length) { xpersist(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : "")); }
}

const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailyInfo(day = today()) { const h = hashStr("beat-" + day); const diffs = ["easy", "normal", "hard", "expert"]; return { day, song: SONGS[h % SONGS.length], diff: diffs[(h >>> 8) % diffs.length] }; }

function applyMods(notes) {
  const mods = xs.mods;
  if (mods.includes("mirror")) notes.forEach(n => n.lane = 3 - n.lane);
  if (mods.includes("mirror2")) notes.forEach(n => n.lane = (n.lane + 1) % 4);
  if (mods.includes("swap")) notes.forEach(n => { n.lane = [1, 0, 3, 2][n.lane]; });
  if (mods.includes("shuffle")) { let seed = 12345; notes.forEach(n => { seed = (seed * 1664525 + 1013904223) >>> 0; n.lane = seed % 4; }); }
  if (mods.includes("sparse")) { for (let i = notes.length - 1; i >= 0; i--) if (i % 3 === 2) notes.splice(i, 1); }
  if (mods.includes("dense")) {
    const extra = [];
    for (let i = 0; i < notes.length - 1; i++) { const a = notes[i], b = notes[i + 1]; if (b.t - a.t > 0.28 && b.t - a.t < 1.2) extra.push(Object.assign({}, a, { t: (a.t + b.t) / 2, lane: (a.lane + 1) % 4, type: "tap", dur: 0, hit: false, missed: false, judged: null })); }
    notes.push(...extra);
  }
  if (mods.includes("holds")) notes.forEach(n => { if (n.type === "tap") { n.type = "hold"; n.dur = 0.4; } });
  if (mods.includes("slashy")) notes.forEach((n, i) => { if (n.type === "tap" && i % 4 === 0) { n.type = "slash"; n.dir = "any"; } });
  notes.sort((a, b) => a.t - b.t);
  return notes;
}
function applySkin() {
  const sk = SKINS.find(s => s.id === xs.skin);
  const tr = TRAILS.find(s => s.id === xs.trail);
  for (const s of SONGS) {
    if (!s._c0) s._c0 = s.colors.slice();
    s.colors = s._c0.slice();
    if (sk && okSkin(sk) && sk.color) s.colors[1] = sk.color;
    if (tr && okSkin(tr) && tr.color) s.colors[0] = tr.color;
  }
}

let run = null, guestSnap = null, practice = null, pendingChart = null;
function snapGuest() { guestSnap = { save: localStorage.getItem("beatblade.v1") }; }
function restoreGuest() { if (!guestSnap) return; try { if (guestSnap.save == null) localStorage.removeItem("beatblade.v1"); else localStorage.setItem("beatblade.v1", guestSnap.save); } catch (e) {} guestSnap = null; }

function playSong(song, diff, opts = {}) {
  if (song.pro && !isPro() && !opts.allowLocked) { window.JonidgeMonetization.showPaywall(song.name + " is part of BeatBlade Pro."); return false; }
  if (opts.guest) snapGuest(); else restoreGuest();
  BB.startSong(song, diff);
  if (G.state !== "play" || !G.data) return false;
  if (opts.chart) { G.data.notes = opts.chart.map(n => ({ t: n.t, lane: n.lane, type: n.type || "tap", dir: n.type === "slash" ? "any" : null, dur: n.type === "hold" ? 0.6 : 0, hit: false, missed: false, judged: null, holding: false, holdDone: false })); xs.stats.customPlays = (xs.stats.customPlays || 0) + 1; }
  applyMods(G.data.notes);
  applySkin();
  practice = opts.practice || null;
  run = { song, diff, mode: opts.mode || "normal", day: opts.day, guest: !!opts.guest, mods: xs.mods.slice(), ended: false };
  if (!opts.guest) { xs.stats.plays++; xs.stats.songs[song.id] = 1; if (practice) xs.stats.practice++; xpersist(); }
  return true;
}

let prevState = G.state;
function tick() {
  if (practice && G.state === "play" && G.data) {
    const t = BB.songTime();
    if (t > practice.end) {
      const delta = t - practice.start;
      G.startTime += delta;
      for (const n of G.data.notes) if (n.t >= practice.start && n.t <= practice.end + 0.2) { n.hit = false; n.missed = false; n.judged = null; n.holding = false; n.holdDone = false; }
      G.nextEvent = 0;
    }
  }
  if (G.state === "play" && !(run && run.guest)) xs.stats.maxCombo = Math.max(xs.stats.maxCombo || 0, G.maxCombo || 0);
  if (G.state === "result" && prevState !== "result") finishRun();
  prevState = G.state;
  requestAnimationFrame(tick);
}
function finishRun() {
  if (!run || run.ended) return;
  run.ended = true;
  if (run.guest) { restoreGuest(); return; }
  if (practice) { practice = null; xpersist(); checkAch(); return; }
  xs.stats.clears++;
  xs.stats.diffs[run.diff] = 1;
  xs.stats.bestScore = Math.max(xs.stats.bestScore, G.score || 0);
  const c = G.counts || { perfect: 0, great: 0, good: 0, miss: 0 };
  const total = c.perfect + c.great + c.good + c.miss;
  const acc = total ? (c.perfect + c.great * 0.7 + c.good * 0.4) / total : 0;
  xs.stats.bestAcc = Math.max(xs.stats.bestAcc || 0, acc);
  if (total && c.miss === 0) xs.stats.fullCombo++;
  for (const m of run.mods) xs.stats.modsUsed[m] = 1;
  if (!run.guest && run.mode === "daily") {
    const d = run.day, prev = xs.stats.daily[d];
    xs.stats.daily[d] = { score: Math.max(G.score, prev ? prev.score : 0) };
    if (!prev) {
      const y = new Date(d + "T12:00:00"); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      xs.stats.dailyStreak = xs.stats.daily[ys] ? xs.stats.dailyStreak + 1 : 1;
      xs.stats.dailyBestStreak = Math.max(xs.stats.dailyBestStreak, xs.stats.dailyStreak);
    }
  }
  if (run.guest) restoreGuest();
  xpersist(); checkAch();
}

/* chart codes */
function encodeChart(ch) { return "BBC1." + btoa(unescape(encodeURIComponent(JSON.stringify(ch)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function decodeChart(code) {
  try {
    const s = String(code || "").trim(); if (!s.startsWith("BBC1.")) return null;
    let b = s.slice(5).replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
    const ch = JSON.parse(decodeURIComponent(escape(atob(b))));
    if (!ch || !Array.isArray(ch.notes) || !SONGS.some(q => q.id === ch.song)) return null;
    ch.notes = ch.notes.filter(n => n && isFinite(n.t) && n.lane >= 0 && n.lane <= 3).map(n => ({ t: +n.t, lane: n.lane | 0, type: ["tap", "hold", "slash"].includes(n.type) ? n.type : "tap" }));
    return ch;
  } catch (e) { return null; }
}

let overlay, curTab = "songs", ed = { name: "My Chart", song: SONGS[0].id, notes: [] };
function ensureOverlay() {
  if (overlay) return;
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.id = "jxOverlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">BeatBlade Extras</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => { if (e.target === overlay || e.target.id === "jxClose") overlay.hidden = true; });
}
const TABS = [["songs", "Songs"], ["daily", "Daily"], ["practice", "Practice"], ["mods", "Modifiers"], ["editor", "Editor"], ["skins", "Skins"], ["ach", "Achievements"]];
function openPanel(tab) { ensureOverlay(); curTab = tab || curTab; overlay.hidden = false; renderPanel(); }
function songGrid(attr, diffPick) {
  return '<div class="jx-grid">' + SONGS.map(s => { const locked = s.pro && !isPro(); return '<button type="button" class="jx-card' + (locked ? " locked" : "") + '" data-' + attr + '="' + s.id + '"><b>' + (locked ? "🔒 " : "") + esc(s.name) + '</b><small>' + s.bpm + " BPM · Level " + s.level + "</small></button>"; }).join("") + "</div>";
}
function renderPanel() {
  const tabs = $("#jxTabs", overlay);
  tabs.innerHTML = TABS.map(([t, l]) => '<button type="button" data-t="' + t + '" class="' + (t === curTab ? "on" : "") + '">' + l + "</button>").join("");
  tabs.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { curTab = b.dataset.t; renderPanel(); }));
  const body = $("#jxBody", overlay);
  if (curTab === "songs") {
    body.innerHTML = '<p class="jx-muted">' + SONGS.length + ' songs · 4 difficulties. Uses the difficulty selected on the menu.</p>' + songGrid("song");
    body.querySelectorAll("[data-song]").forEach(b => b.addEventListener("click", () => { overlay.hidden = true; playSong(SONGS.find(s => s.id === b.dataset.song), G.diff || "easy"); }));
  } else if (curTab === "daily") {
    const d = dailyInfo(), rec = xs.stats.daily[d.day];
    body.innerHTML = '<p>Today: <b>' + esc(d.song.name) + '</b> · ' + d.diff + '</p><p>Streak: <b>' + xs.stats.dailyStreak + '</b> · Best streak: <b>' + xs.stats.dailyBestStreak + '</b>' + (rec ? " · Today: " + rec.score.toLocaleString() : "") + '</p><div class="jx-row"><button type="button" class="jx-btn primary" id="jxDailyGo">▶ Play daily song</button></div><p class="jx-muted">Everyone gets the same song and difficulty today.</p>';
    $("#jxDailyGo", body).addEventListener("click", () => { overlay.hidden = true; playSong(d.song, d.diff, { mode: "daily", day: d.day, allowLocked: true }); });
  } else if (curTab === "practice") {
    body.innerHTML = '<p class="jx-muted">Practice loops one section of the selected menu song. Pick a section.</p><div class="jx-row">' + [["Intro", 2, 12], ["Verse", 12, 30], ["Chorus", 30, 48], ["Break", 62, 72]].map(([n, a, b]) => '<button type="button" class="jx-btn" data-sec="' + a + ',' + b + '">' + n + "</button>").join("") + "</div>";
    body.querySelectorAll("[data-sec]").forEach(b => b.addEventListener("click", () => { const [a, e] = b.dataset.sec.split(",").map(Number); overlay.hidden = true; playSong(G.song, G.diff || "easy", { practice: { start: a, end: e } }); }));
  } else if (curTab === "mods") {
    body.innerHTML = '<p class="jx-muted">8 modifiers. They apply to songs started from these extras and from the menu.</p><div class="jx-grid">' + MODS.map(m => '<button type="button" class="jx-card' + (xs.mods.includes(m.id) ? " on" : "") + '" data-mod="' + m.id + '"><b>' + (xs.mods.includes(m.id) ? "✓ " : "") + esc(m.name) + '</b><small>' + esc(m.desc) + "</small></button>").join("") + "</div>";
    body.querySelectorAll("[data-mod]").forEach(b => b.addEventListener("click", () => { const id = b.dataset.mod; xs.mods = xs.mods.includes(id) ? xs.mods.filter(x => x !== id) : xs.mods.concat(id); xpersist(); renderPanel(); }));
  } else if (curTab === "editor") {
    renderEditor(body);
  } else if (curTab === "skins") {
    const card = (s, kind) => { const ok = okSkin(s); const sel = kind === "skin" ? xs.skin === s.id : xs.trail === s.id; return '<button type="button" class="jx-card' + (ok ? "" : " locked") + (sel ? " on" : "") + '" data-' + kind + '="' + s.id + '"><b>' + esc(s.name) + '</b><small>' + (ok ? (sel ? "Selected" : "Tap to use") : s.friend ? "Friend Pack" : esc(s.how)) + "</small></button>"; };
    body.innerHTML = '<h3>Note skins</h3><div class="jx-grid">' + SKINS.map(s => card(s, "skin")).join("") + '</div><h3>Blade trails</h3><div class="jx-grid">' + TRAILS.map(s => card(s, "trail")).join("") + "</div>";
    body.querySelectorAll("[data-skin]").forEach(b => b.addEventListener("click", () => { const s = SKINS.find(q => q.id === b.dataset.skin); if (!okSkin(s)) { toast(s.friend ? "Invite a friend to unlock the Friend Pack." : "Locked: " + s.how); return; } xs.skin = s.id; xpersist(); applySkin(); renderPanel(); }));
    body.querySelectorAll("[data-trail]").forEach(b => b.addEventListener("click", () => { const s = TRAILS.find(q => q.id === b.dataset.trail); if (!okSkin(s)) { toast(s.friend ? "Invite a friend to unlock the Friend Pack." : "Locked: " + s.how); return; } xs.trail = s.id; xpersist(); applySkin(); renderPanel(); }));
  } else {
    const got = ACH.filter(a => xs.ach[a.id]).length;
    body.innerHTML = '<p><b>' + got + '</b> / ' + ACH.length + ' achievements</p><ul class="jx-list">' + ACH.map(a => '<li class="' + (xs.ach[a.id] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a.id] ? "🏅" : "🔒") + '</span><span>' + esc(a.name) + '<small>' + esc(a.desc) + '</small></span></li>').join("") + "</ul>";
  }
}
function renderEditor(body) {
  let h = '<div class="jx-row"><input class="jx-input" id="jxEdName" maxlength="24" value="' + esc(ed.name) + '" aria-label="Chart name"><select class="jx-input" id="jxEdSong" aria-label="Song">' + SONGS.map(s => '<option value="' + s.id + '"' + (ed.song === s.id ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + "</select></div>";
  h += '<p class="jx-muted">Tap a lane button to add a note at the next beat. ' + ed.notes.length + " notes.</p><div class=\"jx-row\">" + [0, 1, 2, 3].map(l => '<button type="button" class="jx-btn" data-lane="' + l + '">Lane ' + (l + 1) + "</button>").join("") + '<button type="button" class="jx-btn" id="jxEdUndo">↶ Undo</button><button type="button" class="jx-btn" id="jxEdClear">✖ Clear</button></div>';
  h += '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxEdPlay">▶ Play chart</button><button type="button" class="jx-btn" id="jxEdSave">💾 Save</button><button type="button" class="jx-btn" id="jxEdExport">🔗 Copy share code</button></div>';
  h += '<div class="jx-row"><input class="jx-input" id="jxEdCode" placeholder="Paste a chart share code" aria-label="Chart share code" style="flex:1"><button type="button" class="jx-btn" id="jxEdImport">📥 Import</button></div><p class="jx-muted" id="jxEdMsg"></p>';
  if (xs.charts.length) h += "<h3>Saved charts</h3><ul class=\"jx-list\">" + xs.charts.map((c, i) => '<li><span>' + esc(c.name) + '<small>' + esc(c.song) + " · " + c.notes.length + ' notes</small></span><button type="button" class="jx-btn" data-load="' + i + '">Load</button></li>').join("") + "</ul>";
  body.innerHTML = h;
  $("#jxEdName", body).addEventListener("input", e => ed.name = e.target.value);
  $("#jxEdSong", body).addEventListener("change", e => ed.song = e.target.value);
  body.querySelectorAll("[data-lane]").forEach(b => b.addEventListener("click", () => { const song = SONGS.find(s => s.id === ed.song); const beat = 60 / song.bpm; const t = 2 + ed.notes.length * beat; ed.notes.push({ t, lane: +b.dataset.lane, type: "tap" }); renderPanel(); }));
  $("#jxEdUndo", body).addEventListener("click", () => { ed.notes.pop(); renderPanel(); });
  $("#jxEdClear", body).addEventListener("click", () => { ed.notes = []; renderPanel(); });
  $("#jxEdPlay", body).addEventListener("click", () => { if (!ed.notes.length) { toast("Add some notes first."); return; } overlay.hidden = true; playSong(SONGS.find(s => s.id === ed.song), "easy", { chart: ed.notes, allowLocked: true }); });
  $("#jxEdSave", body).addEventListener("click", () => { xs.charts.push({ name: ed.name || "My Chart", song: ed.song, notes: ed.notes.slice() }); xs.charts = xs.charts.slice(-12); xs.stats.editor++; xpersist(); checkAch(); renderPanel(); });
  $("#jxEdExport", body).addEventListener("click", async () => { const code = encodeChart({ name: ed.name, song: ed.song, notes: ed.notes }); try { await navigator.clipboard.writeText(code); $("#jxEdMsg", body).textContent = "Share code copied."; } catch (e) { $("#jxEdCode", body).value = code; $("#jxEdMsg", body).textContent = "Copy the code from the box."; } });
  $("#jxEdImport", body).addEventListener("click", () => { const ch = decodeChart($("#jxEdCode", body).value); if (!ch) { $("#jxEdMsg", body).textContent = "That code is not a valid chart."; return; } ed = { name: ch.name || "Imported", song: ch.song, notes: ch.notes }; renderPanel(); });
  body.querySelectorAll("[data-load]").forEach(b => b.addEventListener("click", () => { const c = xs.charts[+b.dataset.load]; ed = { name: c.name, song: c.song, notes: c.notes.slice() }; renderPanel(); }));
}

function rebuildSongs() {
  const box = $("#songList"); if (!box || box.children.length >= SONGS.length) return;
  // trigger original rebuild by toggling difficulty state through a click on current diff
  const cur = document.querySelector('#diffSel button[aria-pressed="true"]') || document.querySelector("#diffSel button");
  if (cur) cur.click();
}
function addMenuButton() {
  const anchor = $("#playBtn");
  if (!anchor || $("#jxExtrasBtn")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.id = "jxExtrasBtn"; b.textContent = "✨ Songs & Challenges";
  anchor.parentElement.appendChild(b);
  b.addEventListener("click", () => openPanel("songs"));
}
// menu play should also apply expansion modifiers
const playBtn = $("#playBtn");
if (playBtn) playBtn.addEventListener("click", () => setTimeout(() => { if (G.state === "play" && G.data && (!run || run.ended)) { applyMods(G.data.notes); applySkin(); run = { song: G.song, diff: G.diff, mode: "normal", mods: xs.mods.slice(), ended: false }; xs.stats.plays++; xs.stats.songs[G.song.id] = 1; xpersist(); } }, 0), true);

window.JonidgeAppShare = {
  getSharePayload: () => { /* jonidge-wrap-share */ const d = dailyInfo(); const rec = xs.stats.daily[d.day]; return { label: "Daily song · " + d.day, data: { v: 1, mode: "daily", day: d.day, song: d.song.id, diff: d.diff, score: rec ? rec.score : 0 } }; },
  applyChallenge: (p) => {
    if (!p || typeof p !== "object") return false;
    /* jonidge-unwrap-data */
    if (p.data && typeof p.data === "object") p = p.data;
    const s = SONGS.find(q => q.id === p.song) || dailyInfo().song;
    const diff = ["easy", "normal", "hard", "expert"].includes(p.diff) ? p.diff : "easy";
    playSong(s, diff, { mode: "daily", day: String(p.day || today()), guest: true, allowLocked: true });
    toast("Guest daily song: " + s.name + (p.score ? " · friend scored " + Number(p.score).toLocaleString() : ""));
    return true;
  },
  friendPackItems: ["Friend Ember Notes", "Friend Crystal Notes", "Friend Gold Trail"],
  onFriendPackUnlocked: () => { xs.friend = true; xpersist(); checkAch(); toast("🎁 Friend Pack unlocked: 3 bonus skins"); }
};
window.BeatBladeExpand = {
  counts: () => ({ songs: SONGS.length, difficulties: 4, modifiers: MODS.length, skins: SKINS.length + TRAILS.length, achievements: ACH.length, friendPack: 3 }),
  playSong, dailyInfo, encodeChart, decodeChart,
  chartCheck: () => SONGS.flatMap(s => ["easy", "normal", "hard", "expert"].map(d => { const data = BB.buildSong(s, d); const bad = data.notes.filter(n => !(n.lane >= 0 && n.lane <= 3) || !isFinite(n.t)).length; return { id: s.id, diff: d, notes: data.notes.length, bad, endT: Math.round(data.endT) }; }))
};
addMenuButton(); applySkin(); rebuildSongs(); checkAch();
requestAnimationFrame(tick);
})();
