/* VoxelDrift expansion — cups, career, modes, editor, achievements, cosmetics, friend challenges. Jonidge. */
(() => {
"use strict";
const X = window.__VDX;
if (!X) return;
const { TRACKS, CARS, G, buildTrack, mulberry, fmtTime } = X;
const $ = X.$, $$ = X.$$;
const TAU = Math.PI * 2;
const slug = "voxel-drift";
const XK = "jonidge.voxeldrift.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------------- expansion save ---------------- */
const xdef = () => ({ ach: {}, stats: {}, career: { cup: 0, race: 0, pts: [], results: [], done: [] }, daily: {}, streak: { last: "", n: 0, best: 0 },
  lb: {}, custom: [], livery: 0, liveriesOwned: [0], diff: 1, muts: [], weather: "auto", cupsWon: 0, driftBest: {}, elimWins: 0, editorSaved: 0, friend: false });
let xs = xdef();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(xdef(), JSON.parse(raw)); } catch (e) {}
function xpersist() { if (guest) return; try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }
let guest = null; // { snapshot } during a friend challenge
const stat = (k, v, mode) => { if (guest) return; if (mode === "max") xs.stats[k] = Math.max(xs.stats[k] || 0, v); else xs.stats[k] = (xs.stats[k] || 0) + (v == null ? 1 : v); };

/* ---------------- cups & generated tracks ---------------- */
const CUPS = [
  { name: "Sunset Cup", icon: "🌅" }, { name: "Highland Cup", icon: "🏔" }, { name: "Neon Cup", icon: "🌃" },
  { name: "Canyon Cup", icon: "🏜" }, { name: "Frost Cup", icon: "❄" }, { name: "Cosmic Cup", icon: "🌌" }
];
const THEMES = [
  { sky: ["#ff9a5a", "#ffd6a5"], ground: "#c98a5b", road: "#4a4458", curb: "#ff5f5f", line: "#ffe8c8", deco: "cactus", decoCol: "#3f7d4a" },
  { sky: ["#8ecae6", "#e0fbfc"], ground: "#6f9a5d", road: "#454552", curb: "#ffffff", line: "#ffffff", deco: "pine", decoCol: "#1f5a34" },
  { sky: ["#120a2e", "#2b1b5a"], ground: "#1a1640", road: "#2a2550", curb: "#ff3fd1", line: "#3ff0ff", deco: "crate", decoCol: "#ff3fd1" },
  { sky: ["#ffb36b", "#ffe0b2"], ground: "#b5623a", road: "#5a4640", curb: "#ffd166", line: "#fff3d6", deco: "rock", decoCol: "#8a4327" },
  { sky: ["#bde0fe", "#f1fafe"], ground: "#dbeeff", road: "#6b7f99", curb: "#4cc9f0", line: "#ffffff", deco: "ice", decoCol: "#9fd3f0" },
  { sky: ["#05030f", "#16103a"], ground: "#0b0820", road: "#1c1838", curb: "#00f5d4", line: "#f72585", deco: "tower", decoCol: "#00f5d4" }
];
const GEN_NAMES = [
  ["Dune Loop", "Palm Speedway", "Mesa Circuit", "Oasis Bend"],
  ["Pine Valley", "Summit Pass", "Lakeside Bend", "Frost Ridge Road"],
  ["Harbour Loop", "Laser Lane", "Midnight Viaduct", "Pulse Circuit"],
  ["Redstone Rally", "Dust Devil Dash", "Scorpion Sweep", "Badlands Bowl"],
  ["Snowfall Sprint", "Iceberg Oval", "Polar Pass", "Crystal Caverns"],
  ["Orbit Oval", "Starlight Spiral", "Comet Circuit", "Nebula Narrows"]
];
const ORIG_CUPS = { sunset: 0, alpine: 1, docks: 2, canyon: 3, glacier: 4, cyber: 5 };
function genPts(seed, cup) {
  const rnd = mulberry(seed);
  const n = 18 + Math.floor(rnd() * 6);
  const R = 820 + rnd() * 220;
  const a1 = 0.04 + rnd() * 0.07, k1 = 2 + Math.floor(rnd() * 2);
  const a2 = 0.02 + rnd() * (0.03 + cup * 0.008), k2 = 3 + Math.floor(rnd() * 2);
  const p1 = rnd() * TAU, p2 = rnd() * TAU;
  const sx = 0.9 + rnd() * 0.3;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const th = i / n * TAU;
    const r = R * (1 + a1 * Math.sin(k1 * th + p1) + a2 * Math.sin(k2 * th + p2));
    pts.push([Math.round(Math.cos(th) * r * sx), Math.round(Math.sin(th) * r)]);
  }
  return pts;
}
function segInt(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
function ptSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}
// returns { ok, reason, track }
function validateTrack(def) {
  if (!def || !Array.isArray(def.pts) || def.pts.length < 6 || def.pts.length > 40) return { ok: false, reason: "A track needs 6 to 40 control points." };
  for (const p of def.pts) if (!Array.isArray(p) || !isFinite(p[0]) || !isFinite(p[1]) || Math.abs(p[0]) > 6000 || Math.abs(p[1]) > 6000) return { ok: false, reason: "Invalid control point." };
  let t;
  try { t = buildTrack(def); } catch (e) { return { ok: false, reason: "Could not build track." }; }
  const P = t.pts, N = t.N;
  if (N < 60) return { ok: false, reason: "Track is too short." };
  const S = P.map(p => [p.x, p.y]);
  let minClear = Infinity;
  const arcNeed = def.width * 3 + 200;
  for (let i = 0; i < N; i++) {
    const a = S[i], b = S[(i + 1) % N];
    for (let j = i + 1; j < N; j++) {
      const fwd = P[(i + 1) % N].s - P[i].s;
      const si = P[i].s, sj = P[j].s;
      const along = Math.min(Math.abs(sj - si), t.len - Math.abs(sj - si));
      if (along < arcNeed) continue;
      const c = S[j], d = S[(j + 1) % N];
      if (segInt(a, b, c, d)) return { ok: false, reason: "Track crosses itself." };
      const dist = Math.min(ptSeg(a, c, d), ptSeg(b, c, d), ptSeg(c, a, b), ptSeg(d, a, b));
      if (dist < minClear) minClear = dist;
    }
  }
  const need = def.width + 90;
  if (minClear < need) return { ok: false, reason: "Two parts of the track are too close (" + Math.round(minClear) + " < " + need + ")." };
  let maxCurv = 0; for (const p of P) maxCurv = Math.max(maxCurv, p.curv);
  if (maxCurv > 1.6) return { ok: false, reason: "A corner is too sharp." };
  if (t.len < 1800) return { ok: false, reason: "Track is too short." };
  return { ok: true, track: t, minClear, maxCurv, len: t.len };
}
const trackInfo = {};
function addGenerated() {
  for (let cup = 0; cup < 6; cup++) {
    const names = GEN_NAMES[cup];
    for (let k = 0; k < 4; k++) {
      let chosen = null;
      for (let attempt = 0; attempt < 120 && !chosen; attempt++) {
        const seed = 1000 + cup * 100 + k * 7 + attempt * 131;
        const width = 150 - cup * 5 - (k % 2) * 4;
        const def = Object.assign({ id: "gx" + cup + "_" + k, name: names[k], pro: cup >= 2, seed, pts: genPts(seed, cup), width, laps: 3, cup }, THEMES[cup]);
        const v = validateTrack(def);
        if (v.ok) { chosen = def; trackInfo[def.id] = { minClear: Math.round(v.minClear), maxCurv: +v.maxCurv.toFixed(3), len: Math.round(v.len) }; }
      }
      if (!chosen) {
        const pts = []; for (let i = 0; i < 16; i++) { const th = i / 16 * TAU; pts.push([Math.round(Math.cos(th) * (900 + cup * 30 + k * 20)), Math.round(Math.sin(th) * (720 + k * 25))]); }
        chosen = Object.assign({ id: "gx" + cup + "_" + k, name: names[k], pro: cup >= 2, seed: 500 + cup * 10 + k, pts, width: 140, laps: 3, cup }, THEMES[cup]);
      }
      TRACKS.push(chosen);
    }
  }
  // assign cups to original tracks
  TRACKS.forEach((t, i) => { if (t.cup == null) t.cup = ORIG_CUPS[t.id] != null ? ORIG_CUPS[t.id] : 0; });
  // order: by cup, originals first
  TRACKS.sort((a, b) => a.cup - b.cup || (a.id.startsWith("gx") ? 1 : 0) - (b.id.startsWith("gx") ? 1 : 0));
  // free tier: cups 0 and 1 (10 tracks)
  TRACKS.forEach(t => { t.pro = t.cup >= 2; });
}
addGenerated();
// custom tracks
function loadCustom() {
  for (const c of xs.custom || []) {
    if (!c || !c.id || TRACKS.some(t => t.id === c.id)) continue;
    const def = Object.assign({}, THEMES[(c.theme || 0) % 6], c, { custom: true, pro: false, laps: 3 });
    if (validateTrack(def).ok) TRACKS.push(def);
  }
}
loadCustom();

/* ---------------- cars & liveries ---------------- */
const NEW_CARS = [
  ["Dune Buggy", "Light buggy that hops over rough kerbs.", 800, false, 6, 6, 5, 5, ["#e9c46a", "#f4a261", "#264653"]],
  ["Rally Pup", "Grippy rally car for tight hairpins.", 1000, false, 6, 6, 7, 5, ["#2a9d8f", "#e76f51", "#f1faee"]],
  ["Metro Mite", "Tiny city car, easy to place on the racing line.", 1400, false, 5, 7, 7, 4, ["#ffafcc", "#bde0fe", "#cdb4db"]],
  ["Harbor Hauler", "Heavy and planted, shrugs off bumps.", 1800, false, 7, 5, 8, 5, ["#457b9d", "#f1faee", "#e63946"]],
  ["Solar Dart", "Slim dart with a bright solar boost.", 2200, false, 8, 6, 6, 7, ["#ffd60a", "#ff6b35", "#ffffff"]],
  ["Nightshade", "Stealthy coupe tuned for night races.", 0, true, 8, 7, 6, 7, ["#3a0ca3", "#7209b7", "#4cc9f0"]],
  ["Thunder Bug", "Crackling acceleration out of slow corners.", 0, true, 7, 9, 6, 7, ["#f9c74f", "#577590", "#f94144"]],
  ["Tundra Wolf", "Snow-bred chassis with calm, stable slides.", 0, true, 8, 6, 8, 6, ["#caf0f8", "#03045e", "#90e0ef"]],
  ["Ember RX", "Hot-headed sprinter with a long boost.", 0, true, 9, 7, 5, 8, ["#d00000", "#ffba08", "#370617"]],
  ["Quartz GT", "Crystal-smooth handling at high speed.", 0, true, 9, 7, 7, 7, ["#c77dff", "#e0aaff", "#240046"]],
  ["Zephyr S", "Featherweight that rotates on a coin.", 0, true, 8, 8, 5, 8, ["#80ffdb", "#5390d9", "#ffffff"]],
  ["Aurora V", "Flagship tourer balancing every stat.", 0, true, 9, 8, 8, 9, ["#72efdd", "#f72585", "#4cc9f0"]]
];
NEW_CARS.forEach((c, i) => CARS.push({ id: 6 + i, name: c[0], desc: c[1], price: c[2], pro: c[3], speed: c[4], accel: c[5], grip: c[6], boost: c[7], paints: c[8] }));

const LIVERIES = [
  { name: "Classic", pattern: "none", unlock: null },
  { name: "Twin Stripe", pattern: "twin", unlock: "races3" },
  { name: "Rally Band", pattern: "band", unlock: "win1" },
  { name: "Checker Tail", pattern: "checker", unlock: "drift5k" },
  { name: "Sunset Fade", pattern: "fade", color: "#ff7b54", unlock: "cup1" },
  { name: "Highland Plaid", pattern: "plaid", color: "#2d6a4f", unlock: "tracks5" },
  { name: "Neon Pulse", pattern: "neon", color: "#ff3fd1", unlock: "tt5" },
  { name: "Canyon Dust", pattern: "dust", color: "#e9c46a", unlock: "elim1" },
  { name: "Frost Line", pattern: "frost", color: "#caf0f8", unlock: "night1" },
  { name: "Cosmic Dots", pattern: "dots", color: "#b388ff", unlock: "career" },
  { name: "Gold Leaf", pattern: "gold", color: "#ffd700", unlock: "ach20" },
  { name: "Champion Laurel", pattern: "laurel", color: "#f4f1de", unlock: "cups3" },
  { name: "Friend Flame", pattern: "flame", color: "#ff6b35", friend: true },
  { name: "Friend Wave", pattern: "wave", color: "#3ff0ff", friend: true },
  { name: "Friend Star", pattern: "star", color: "#ffe45c", friend: true }
];
function refreshFriendStatus() {
  const p = $("#jxFriendStatus");
  if (p) p.textContent = friendPackOn() ? "🎁 Friend Pack unlocked: 3 bonus liveries." : "🎁 Friend Pack: share an invite or redeem a friend code to unlock 3 bonus liveries.";
}
window.addEventListener("jonidge:friendpack", () => refreshFriendStatus());
function friendPackOn() { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1"; } catch (e) { return false; } }
function liveryUnlocked(i) {
  const L = LIVERIES[i]; if (!L) return false;
  if (L.friend) return friendPackOn();
  if (!L.unlock) return true;
  if (xs.liveriesOwned.includes(i)) return true;
  return false;
}
function refreshLiveryUnlocks() {
  const s = xs.stats, sv = X.save;
  const wins = s.wins || 0;
  const rules = {
    races3: (sv.races || 0) >= 3, win1: wins >= 1, drift5k: (s.driftTotal || 0) >= 5000, cup1: (xs.cupsWon || 0) >= 1,
    tracks5: Object.keys(sv.best || {}).length >= 5, tt5: (s.tt || 0) >= 5, elim1: (xs.elimWins || 0) >= 1, night1: (s.night || 0) >= 1,
    career: (xs.cupsWon || 0) >= 2, ach20: Object.keys(xs.ach).length >= 20, cups3: (xs.cupsWon || 0) >= 3
  };
  LIVERIES.forEach((L, i) => { if (L.unlock && rules[L.unlock] && !xs.liveriesOwned.includes(i)) xs.liveriesOwned.push(i); });
}

/* ---------------- difficulty, mutators, weather ---------------- */
const DIFFS = [{ name: "Rookie", ai: 0.9 }, { name: "Racer", ai: 1.0 }, { name: "Ace", ai: 1.1 }];
const MUTS = [
  { id: "mirror", name: "Mirror steering", desc: "Left and right are swapped." },
  { id: "noboost", name: "No boost", desc: "Boost is disabled." },
  { id: "slippery", name: "Slippery road", desc: "Less grip everywhere." },
  { id: "heavy", name: "Heavy rivals", desc: "Rivals drive faster." }
];
const WEATHERS = ["auto", "clear", "rain", "night", "dusk", "snow"];
let raceCfg = { mode: "race", weather: "clear", muts: [], diff: 1, daily: null, career: null, target: null, challenge: null };

function autoWeather(trackId, salt) {
  const t = TRACKS.find(x => x.id === trackId) || TRACKS[0];
  const h = Math.floor(mulberry((t.seed || 1) * 31 + (salt || 0))() * 100);
  if (t.cup === 4) return h < 50 ? "snow" : h < 75 ? "night" : "clear";
  if (h < 45) return "clear"; if (h < 62) return "dusk"; if (h < 80) return "rain"; if (h < 92) return "night"; return "snow";
}

/* ---------------- achievements (40) ---------------- */
const ACH = [
  ["first", "First Laps", "Finish your first race.", () => (X.save.races || 0) >= 1],
  ["races5", "Regular Driver", "Finish 5 races.", () => (X.save.races || 0) >= 5],
  ["races15", "Track Regular", "Finish 15 races.", () => (X.save.races || 0) >= 15],
  ["races30", "Endurance Driver", "Finish 30 races.", () => (X.save.races || 0) >= 30],
  ["races60", "Road Veteran", "Finish 60 races.", () => (X.save.races || 0) >= 60],
  ["win1", "First Win", "Win a race.", () => (xs.stats.wins || 0) >= 1],
  ["win5", "Podium Hunter", "Win 5 races.", () => (xs.stats.wins || 0) >= 5],
  ["win15", "Champion Material", "Win 15 races.", () => (xs.stats.wins || 0) >= 15],
  ["win30", "Racing Legend", "Win 30 races.", () => (xs.stats.wins || 0) >= 30],
  ["podium10", "Podium Regular", "Finish top 3 in 10 races.", () => (xs.stats.podiums || 0) >= 10],
  ["drift1k", "Sideways", "Score 1,000 drift points in one race.", () => (xs.stats.bestDrift || 0) >= 1000],
  ["drift3k", "Smoke Show", "Score 3,000 drift points in one race.", () => (xs.stats.bestDrift || 0) >= 3000],
  ["drift6k", "Drift Master", "Score 6,000 drift points in one race.", () => (xs.stats.bestDrift || 0) >= 6000],
  ["driftTotal", "Total Slide", "Score 25,000 drift points in total.", () => (xs.stats.driftTotal || 0) >= 25000],
  ["tt1", "Against Yourself", "Finish a Time Trial.", () => (xs.stats.tt || 0) >= 1],
  ["tt10", "Ghost Chaser", "Finish 10 Time Trials.", () => (xs.stats.tt || 0) >= 10],
  ["tracks3", "Explorer", "Set a lap time on 3 tracks.", () => Object.keys(X.save.best || {}).length >= 3],
  ["tracks10", "Globetrotter", "Set a lap time on 10 tracks.", () => Object.keys(X.save.best || {}).length >= 10],
  ["tracks20", "Circuit Collector", "Set a lap time on 20 tracks.", () => Object.keys(X.save.best || {}).length >= 20],
  ["tracks30", "Every Circuit", "Set a lap time on all 30 tracks.", () => TRACKS.filter(t => !t.custom && X.save.best[t.id]).length >= 30],
  ["cup1", "Cup Winner", "Win a career cup.", () => (xs.cupsWon || 0) >= 1],
  ["cup3", "Cup Collector", "Win 3 career cups.", () => (xs.cupsWon || 0) >= 3],
  ["cup6", "Grand Champion", "Win all 6 career cups.", () => (xs.cupsWon || 0) >= 6],
  ["careerRace", "Career Start", "Finish a career race.", () => (xs.stats.careerRaces || 0) >= 1],
  ["driftmode", "Drift Challenge", "Reach a drift challenge target.", () => (xs.stats.driftWins || 0) >= 1],
  ["driftmode5", "Drift Specialist", "Win 5 drift challenges.", () => (xs.stats.driftWins || 0) >= 5],
  ["elim1", "Last One Standing", "Win an elimination race.", () => (xs.elimWins || 0) >= 1],
  ["elim3", "Elimination Ace", "Win 3 elimination races.", () => (xs.elimWins || 0) >= 3],
  ["daily1", "Daily Driver", "Finish a Daily Challenge.", () => Object.keys(xs.daily).length >= 1],
  ["daily5", "Daily Devotee", "Finish 5 Daily Challenges.", () => Object.keys(xs.daily).length >= 5],
  ["streak3", "Three-Day Streak", "Play the Daily Challenge 3 days in a row.", () => (xs.streak.best || 0) >= 3],
  ["streak7", "Week of Drift", "Play the Daily Challenge 7 days in a row.", () => (xs.streak.best || 0) >= 7],
  ["night1", "Night Owl", "Finish a night race.", () => (xs.stats.night || 0) >= 1],
  ["rain1", "Rain Dancer", "Finish a race in the rain.", () => (xs.stats.rain || 0) >= 1],
  ["snow1", "Snow Slider", "Finish a race in the snow.", () => (xs.stats.snow || 0) >= 1],
  ["ace", "Ace Difficulty", "Win a race on Ace difficulty.", () => (xs.stats.aceWins || 0) >= 1],
  ["mut1", "Mutator", "Finish a race with a mutator.", () => (xs.stats.mutRaces || 0) >= 1],
  ["editor1", "Track Builder", "Save a track in the Track Editor.", () => (xs.editorSaved || 0) >= 1],
  ["editorRace", "Home Circuit", "Race on your own custom track.", () => (xs.stats.customRaces || 0) >= 1],
  ["friend", "Friendly Rival", "Play a friend's challenge.", () => !!xs.stats.friendPlayed]
];
function ownedCarCount() { const sv = X.save; return CARS.filter(c => c.pro ? X.isPro() : sv.owned.includes(c.id)).length; }
function checkAch() {
  if (guest) return;
  refreshLiveryUnlocks();
  const fresh = [];
  for (const [id, name, , fn] of ACH) { if (!xs.ach[id]) { let ok = false; try { ok = !!fn(); } catch (e) {} if (ok) { xs.ach[id] = Date.now(); fresh.push(name); } } }
  xpersist();
  if (fresh.length) X.toast("🏅 " + (fresh.length === 1 ? "Achievement: " + fresh[0] : fresh.length + " achievements unlocked"));
}

/* ---------------- race setup ---------------- */
function applyRaceConfig() {
  const w = raceCfg.weather;
  G.weather = w;
  G.gripMul = (w === "rain" ? 0.82 : w === "snow" ? 0.72 : 1) * (raceCfg.muts.includes("slippery") ? 0.8 : 1);
  G.mirror = raceCfg.muts.includes("mirror");
  G.noBoost = raceCfg.muts.includes("noboost");
  const dm = DIFFS[raceCfg.diff] ? DIFFS[raceCfg.diff].ai : 1;
  const heavy = raceCfg.muts.includes("heavy") ? 1.08 : 1;
  for (const c of G.cars) if (c.ai) c.skill = (c.skill || 1) * dm * heavy;
  // livery on player
  if (G.player) G.player.livery = xs.livery || 0;
  elim = raceCfg.mode === "elim" ? { out: [], lastLap: 0 } : null;
  driftTarget = raceCfg.mode === "drift" ? driftTargetFor(G.trackId) : 0;
  showBanner();
}
function driftTargetFor(id) { const t = TRACKS.find(x => x.id === id) || TRACKS[0]; return 1400 + t.cup * 350; }
let elim = null, driftTarget = 0;

const origStart = X.startRace;
function startMode(trackId, mode, opts = {}) {
  raceCfg = Object.assign({ mode: mode || "race", weather: "clear", muts: (xs.muts || []).slice(), diff: xs.diff || 0, daily: null, career: null, target: null, challenge: null }, opts);
  if (!opts.weather) {
    raceCfg.weather = xs.weather && xs.weather !== "auto" ? xs.weather : autoWeather(trackId, mode === "daily" ? 7 : 0);
  }
  if (opts.weather) raceCfg.weather = opts.weather;
  const tt = mode === "tt" || mode === "daily" || mode === "drift";
  origStart(trackId, tt);
  if (mode === "elim") {
    // add a 4th rival for elimination drama if fewer
  }
  applyRaceConfig();
  closePanel();
}
X.startRace = function (trackId, tt) { startMode(trackId, tt ? "tt" : "race"); };

/* mirror steering & no boost: wrap controls via key state — handled in lap hook? Need per-frame.
   We patch input by intercepting keyboard/touch through G flags inside update? Not exposed.
   Instead flip the steer buttons' meaning by swapping listeners is hard. Use CSS? No.
   Approach: override key state each frame by hooking draw? update not hooked.
   We'll install capture listeners that swap. */
function installMutatorInput() {
  const swapKey = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft", KeyA: "KeyD", KeyD: "KeyA" };
  window.addEventListener("keydown", (e) => {
    if (!G.mirror || !swapKey[e.code]) return;
    // base handler already ran? capture phase runs first
  }, true);
}
// Simpler: in capture phase, rewrite code is impossible (read-only). So swap by dispatching.
// We'll instead mirror by swapping touch button ids' handlers: on pointerdown of left, trigger right.
function mirrorTouch() {
  const L = $("#btnLeft"), R = $("#btnRight");
  if (!L || !R) return;
  const redirect = (from, to) => {
    from.addEventListener("pointerdown", (e) => { if (G.mirror) { e.stopImmediatePropagation(); to.dispatchEvent(new PointerEvent("pointerdown", { pointerId: e.pointerId, bubbles: false })); } }, true);
    from.addEventListener("pointerup", (e) => { if (G.mirror) { e.stopImmediatePropagation(); to.dispatchEvent(new PointerEvent("pointerup", { pointerId: e.pointerId })); } }, true);
    from.addEventListener("pointercancel", (e) => { if (G.mirror) { to.dispatchEvent(new PointerEvent("pointercancel", { pointerId: e.pointerId })); } }, true);
  };
  redirect(L, R); redirect(R, L);
  window.addEventListener("keydown", (e) => {
    if (!G.mirror) return;
    const map = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft", KeyA: "KeyD", KeyD: "KeyA" };
    if (!map[e.code] || e.__jx) return;
    e.stopImmediatePropagation();
    const n = new KeyboardEvent("keydown", { code: map[e.code], key: e.key, bubbles: true });
    n.__jx = true; window.dispatchEvent(n);
  }, true);
  window.addEventListener("keyup", (e) => {
    if (!G.mirror) return;
    const map = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft", KeyA: "KeyD", KeyD: "KeyA" };
    if (!map[e.code] || e.__jx) return;
    e.stopImmediatePropagation();
    const n = new KeyboardEvent("keyup", { code: map[e.code], key: e.key, bubbles: true });
    n.__jx = true; window.dispatchEvent(n);
  }, true);
}
mirrorTouch();

/* boost mutator: drain boost continuously */
setInterval(() => { if (G.noBoost && G.player && G.mode === "race") { G.player.boost = 0; G.player.boostOn = false; } }, 60);

/* ---------------- elimination ---------------- */
window.__vdLap = (car) => {
  if (!elim || G.mode !== "race" || !car.isPlayer) return;
  if (car.lap >= G.laps) return;
  const alive = G.cars.filter(c => !c.eliminated);
  if (alive.length <= 2) return;
  const order = alive.slice().sort((a, b) => b.prog - a.prog);
  const last = order[order.length - 1];
  if (last.isPlayer) { elim.playerOut = true; raceEndEarly("Eliminated on lap " + car.lap); return; }
  last.eliminated = true; last.finished = true; last.finishTime = 1e9; elim.out.push(last.name);
  G.msg = last.name + " eliminated!"; G.msgT = 2;
};
function raceEndEarly(reason) {
  if (G.raceOver) return;
  G.player.finishTime = G.time; G.player.finished = true;
  G.earlyReason = reason;
  X.finishRace();
}

/* ---------------- results hook ---------------- */
window.__vdFinish = (info) => {
  const pl = G.player; if (!pl) return;
  const mode = raceCfg.mode;
  const drift = Math.floor(pl.driftScore || 0);
  const tdef = TRACKS.find(t => t.id === G.trackId) || G.track.def;
  let note = "";
  if (guest) {
    const target = guest.target;
    const mine = mode === "drift" ? drift : pl.finishTime;
    const beaten = target == null ? null : (mode === "drift" ? drift >= target : pl.finishTime <= target);
    note = target == null ? "Friend challenge complete." : (beaten ? "✅ You beat your friend's target!" : "Friend's target still stands — try again!");
    xs.stats.friendPlayed = 1;
    endGuestSoon();
  } else {
    stat("driftTotal", drift); stat("bestDrift", drift, "max");
    if (info.timeTrial) stat("tt", 1);
    if (!info.timeTrial && info.pos === 1 && !G.earlyReason) stat("wins", 1);
    if (!info.timeTrial && info.pos <= 3 && !G.earlyReason) stat("podiums", 1);
    if (G.weather === "night") stat("night", 1);
    if (G.weather === "rain") stat("rain", 1);
    if (G.weather === "snow") stat("snow", 1);
    if (raceCfg.muts.length) stat("mutRaces", 1);
    if (tdef.custom) stat("customRaces", 1);
    if (raceCfg.diff === 2 && info.pos === 1 && !info.timeTrial && !G.earlyReason) stat("aceWins", 1);
    if (mode === "drift") {
      const won = drift >= driftTarget;
      if (won) stat("driftWins", 1);
      xs.driftBest[G.trackId] = Math.max(xs.driftBest[G.trackId] || 0, drift);
      note = (won ? "🌀 Drift target reached! " : "Drift target missed. ") + "Score " + drift + " / " + driftTarget;
    } else if (mode === "elim") {
      const won = !G.earlyReason;
      if (won) xs.elimWins = (xs.elimWins || 0) + 1;
      note = won ? "🏁 You survived the elimination!" : "💥 " + G.earlyReason;
      G.earlyReason = null;
    } else if (mode === "daily") {
      const key = raceCfg.daily;
      const score = Math.round(pl.finishTime * 100) / 100;
      const prev = xs.daily[key];
      if (!prev || score < prev.time) xs.daily[key] = { time: score, drift };
      const target = raceCfg.target;
      note = "📅 Daily Challenge · " + fmtTime(score) + (target ? " · target " + fmtTime(target) : "") + (target && score <= target ? " · ✅ target beaten" : "");
      bumpStreak(key);
    } else if (mode === "tt") {
      const lb = xs.lb[G.trackId] = xs.lb[G.trackId] || [];
      lb.push({ t: Math.round(Math.min(...pl.lapTimes) * 100) / 100, d: new Date().toISOString().slice(0, 10), car: CARS[X.save.car].name });
      lb.sort((a, b) => a.t - b.t); lb.length = Math.min(lb.length, 10);
    } else if (mode === "career" && raceCfg.career) {
      careerResult(info.pos);
    }
    xpersist(); checkAch();
  }
  const body = $("#resBody");
  if (body) {
    const div = document.createElement("div"); div.className = "jx-res";
    const modeName = { race: "Quick Race", tt: "Time Trial", drift: "Drift Challenge", elim: "Elimination", daily: "Daily Challenge", career: "Career" }[mode] || mode;
    div.innerHTML = '<p class="jx-muted">' + esc(modeName) + " · " + esc(DIFFS[raceCfg.diff].name) + " · " + esc(weatherName(G.weather)) + (raceCfg.muts.length ? " · " + raceCfg.muts.length + " mutator(s)" : "") + "</p>" + (note ? "<p><b>" + esc(note) + "</b></p>" : "") +
      '<div class="jx-row" style="justify-content:center"><button type="button" class="jx-btn" id="jxChallenge">🏁 Challenge a friend</button>' + (mode === "career" ? '<button type="button" class="jx-btn primary" id="jxCareerNext">Career ▶</button>' : "") + "</div>";
    body.appendChild(div);
    $("#jxChallenge").addEventListener("click", () => openShare(true));
    const cn = $("#jxCareerNext"); if (cn) cn.addEventListener("click", () => openPanel("career"));
  }
  lastResult = { track: G.trackId, mode, time: Math.round(pl.finishTime * 100) / 100, drift, pos: info.pos };
};
let lastResult = null;
function weatherName(w) { return { clear: "☀ Clear", rain: "🌧 Rain", night: "🌙 Night", dusk: "🌇 Dusk", snow: "❄ Snow" }[w] || "Clear"; }
function bumpStreak(key) {
  const s = xs.streak;
  if (s.last === key) return;
  const d = new Date(key + "T12:00:00"), p = new Date(d.getTime() - 86400000);
  const pk = p.getFullYear() + "-" + String(p.getMonth() + 1).padStart(2, "0") + "-" + String(p.getDate()).padStart(2, "0");
  s.n = s.last === pk ? (s.n || 0) + 1 : 1;
  s.last = key; s.best = Math.max(s.best || 0, s.n);
}

/* ---------------- career ---------------- */
const POINTS = [10, 7, 5, 3];
function cupTracks(cup) { return TRACKS.filter(t => !t.custom && t.cup === cup); }
function cupLocked(cup) { return cup >= 2 && !X.isPro(); }
function careerResult(pos) {
  const c = raceCfg.career; if (!c) return;
  stat("careerRaces", 1);
  const cs = xs.career;
  if (cs.cup !== c.cup) return;
  cs.results[c.race] = pos;
  cs.pts[c.race] = POINTS[pos - 1] || 1;
  if (c.race >= cs.race) cs.race = c.race + 1;
  if (cs.race >= 5) {
    const total = cs.pts.reduce((a, b) => a + (b || 0), 0);
    // rivals score simulated from player's results: consistent field
    const rival = [26, 22, 18];
    const won = total >= rival[Math.min(2, raceCfg.diff)] ;
    cs.lastCup = { cup: c.cup, total, won };
    if (won && !cs.done.includes(c.cup)) { cs.done.push(c.cup); xs.cupsWon = cs.done.length; X.save.coins += 500; X.persist(); }
  }
}
function careerNext() {
  const cs = xs.career;
  if (cs.race >= 5) return null;
  const tracks = cupTracks(cs.cup);
  return tracks[cs.race % tracks.length];
}

/* ---------------- drawing weather & livery ---------------- */
window.__vdDraw = (ctx, W, H) => {
  if (G.mode !== "race") return;
  const w = G.weather;
  if (w === "night") { ctx.fillStyle = "rgba(4,6,30,.42)"; ctx.fillRect(0, 0, W, H); }
  else if (w === "dusk") { ctx.fillStyle = "rgba(255,110,60,.14)"; ctx.fillRect(0, 0, W, H); }
  else if (w === "rain") {
    ctx.fillStyle = "rgba(40,60,90,.18)"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(200,220,255,.45)"; ctx.lineWidth = 1;
    const t = performance.now() / 1000;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) { const x = ((i * 97.3 + t * 220) % (W + 40)) - 20, y = ((i * 53.7 + t * 900) % (H + 40)) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
    ctx.stroke();
  } else if (w === "snow") {
    ctx.fillStyle = "rgba(220,235,255,.12)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.8)";
    const t = performance.now() / 1000;
    for (let i = 0; i < 60; i++) { const x = ((i * 71.3 + Math.sin(t + i) * 20 + t * 30) % (W + 20)) - 10, y = ((i * 43.1 + t * 70) % (H + 20)) - 10; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill(); }
  }
  if (elim && elim.out.length) {
    ctx.font = "bold 13px system-ui"; ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    ctx.fillText("Eliminated: " + elim.out.length, 12, H * 0.24);
  }
  if (driftTarget) {
    ctx.font = "bold 14px system-ui"; ctx.fillStyle = "#ffe45c"; ctx.textAlign = "center";
    ctx.fillText("Drift " + Math.floor(G.player.driftScore) + " / " + driftTarget, W / 2, 92);
  }
  if (raceCfg.mode === "daily" && raceCfg.target) {
    ctx.font = "bold 13px system-ui"; ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText("Target " + fmtTime(raceCfg.target), W / 2, 92);
  }
};

/* ---------------- banner ---------------- */
let bannerEl;
function showBanner() {
  if (!bannerEl) { bannerEl = document.createElement("div"); bannerEl.className = "jx-banner"; bannerEl.hidden = true; document.body.appendChild(bannerEl); }
  const bits = [];
  if (guest) bits.push("🏁 Friend challenge" + (guest.target != null ? " · beat " + (raceCfg.mode === "drift" ? guest.target + " drift" : fmtTime(guest.target)) : ""));
  if (raceCfg.mode !== "race") bits.push({ tt: "Time Trial", drift: "Drift Challenge", elim: "Elimination", daily: "Daily Challenge", career: "Career" }[raceCfg.mode]);
  bits.push(weatherName(G.weather));
  if (G.mirror) bits.push("Mirror steering");
  bannerEl.textContent = bits.join(" · ");
  bannerEl.hidden = false;
  clearTimeout(showBanner.t); showBanner.t = setTimeout(() => { bannerEl.hidden = true; }, 3200);
}

/* ---------------- panel UI ---------------- */
let overlay, panelBody, panelTitle, tabsEl, curTab = "modes";
function buildPanel() {
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">VoxelDrift Hub</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  panelBody = $("#jxBody", overlay); panelTitle = $("#jxTitle", overlay); tabsEl = $("#jxTabs", overlay);
  $("#jxClose", overlay).addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  const tabs = [["modes", "Modes"], ["career", "Career"], ["daily", "Daily"], ["editor", "Editor"], ["garage", "Liveries"], ["ach", "Awards"], ["rules", "Rules"]];
  tabs.forEach(([id, label]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.tab = id; b.textContent = label; b.addEventListener("click", () => renderTab(id)); tabsEl.appendChild(b); });
}
function openPanel(tab) { if (!overlay) buildPanel(); overlay.hidden = false; renderTab(tab || "modes"); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderTab(tab) {
  curTab = tab;
  $$("button", tabsEl).forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  panelBody.scrollTop = 0;
  ({ modes: tabModes, career: tabCareer, daily: tabDaily, editor: tabEditor, garage: tabLiveries, ach: tabAch, rules: tabRules, lb: tabLB, share: tabShare }[tab] || tabModes)();
}
const trackLocked = (t) => t.pro && !X.isPro();
function trackOptions(sel) {
  return TRACKS.map(t => '<option value="' + esc(t.id) + '"' + (t.id === sel ? " selected" : "") + (trackLocked(t) ? " disabled" : "") + ">" + esc(t.name) + (t.custom ? " (custom)" : "") + (trackLocked(t) ? " 🔒 Pro" : "") + "</option>").join("");
}
function tabModes() {
  panelTitle.textContent = "Modes";
  const freeTracks = TRACKS.filter(t => !trackLocked(t));
  panelBody.innerHTML = '<p class="jx-muted">' + TRACKS.filter(t => !t.custom).length + " tracks in 6 cups · " + CARS.length + " cars. Pick a track, then a mode.</p>" +
    '<div class="jx-row"><label>Track <select class="jx-input" id="jxTrack">' + trackOptions(G.trackId) + '</select></label></div>' +
    '<div class="jx-grid">' +
    modeCard("race", "🏁", "Quick Race", "Race 3 rivals") +
    modeCard("tt", "👻", "Time Attack", "Beat your ghost · local leaderboard") +
    modeCard("drift", "🌀", "Drift Challenge", "Hit the drift score target") +
    modeCard("elim", "💥", "Elimination", "Last place is out each lap") +
    modeCard("lb", "🏆", "Leaderboards", "Your best Time Attack laps") +
    modeCard("daily", "📅", "Daily Challenge", "Seeded track and target") +
    "</div><h3>Weather & difficulty</h3>" + rulesHtml();
  $$("[data-mode]", panelBody).forEach(b => b.addEventListener("click", () => {
    const m = b.dataset.mode;
    if (m === "lb") { renderTab("lb"); return; }
    if (m === "daily") { renderTab("daily"); return; }
    const id = $("#jxTrack", panelBody).value;
    startMode(id, m);
  }));
  bindRules();
  void freeTracks;
}
function modeCard(id, ico, name, desc) { return '<button type="button" class="jx-card" data-mode="' + id + '"><b>' + ico + " " + name + "</b><small>" + desc + "</small></button>"; }
function rulesHtml() {
  return '<div class="jx-row"><label>Difficulty <select class="jx-input" id="jxDiff">' + DIFFS.map((d, i) => '<option value="' + i + '"' + (i === (xs.diff || 0) ? " selected" : "") + ">" + d.name + "</option>").join("") + "</select></label>" +
    '<label>Weather <select class="jx-input" id="jxWeather">' + WEATHERS.map(w => '<option value="' + w + '"' + (w === (xs.weather || "auto") ? " selected" : "") + ">" + (w === "auto" ? "Auto (varies by track)" : weatherName(w)) + "</option>").join("") + "</select></label></div>" +
    '<div class="jx-row">' + MUTS.map(m => '<label><input type="checkbox" data-mut="' + m.id + '"' + ((xs.muts || []).includes(m.id) ? " checked" : "") + "> " + m.name + "</label>").join("") + "</div>" +
    '<p class="jx-muted">' + MUTS.map(m => m.name + ": " + m.desc).join(" · ") + "</p>";
}
function bindRules() {
  const d = $("#jxDiff", panelBody); if (d) d.addEventListener("change", () => { xs.diff = +d.value; xpersist(); });
  const w = $("#jxWeather", panelBody); if (w) w.addEventListener("change", () => { xs.weather = w.value; xpersist(); });
  $$("[data-mut]", panelBody).forEach(c => c.addEventListener("change", () => { xs.muts = $$("[data-mut]", panelBody).filter(q => q.checked).map(q => q.dataset.mut); xpersist(); }));
}
function tabRules() { panelTitle.textContent = "Difficulty & mutators"; panelBody.innerHTML = rulesHtml(); bindRules(); }
function tabLB() {
  panelTitle.textContent = "Time Attack leaderboards";
  let html = '<p class="jx-muted">Local best laps per track (top 10).</p>';
  for (const t of TRACKS) {
    const lb = xs.lb[t.id] || [];
    const best = X.save.best[t.id];
    if (!lb.length && !best) continue;
    html += "<h3>" + esc(t.name) + "</h3><ol class=\"jx-list\">" + (lb.length ? lb.map(e => "<li><span>" + fmtTime(e.t) + "</span><small>" + esc(e.car) + " · " + esc(e.d) + "</small></li>").join("") : "<li>Best lap " + fmtTime(best) + "</li>") + "</ol>";
  }
  if (!html.includes("<h3>")) html += '<p>No laps recorded yet. Run a Time Attack!</p>';
  panelBody.innerHTML = html;
}
function tabCareer() {
  panelTitle.textContent = "Career · Championships";
  const cs = xs.career;
  let html = '<p class="jx-muted">Six cups of five races. Points: 10 / 7 / 5 / 3. Win the cup by finishing ahead of the rival teams.</p><div class="jx-grid">';
  CUPS.forEach((c, i) => {
    const locked = cupLocked(i);
    const prevDone = i === 0 || cs.done.includes(i - 1) || cs.cup === i;
    html += '<button type="button" class="jx-card' + (cs.cup === i ? " sel" : "") + (locked || !prevDone ? " locked" : "") + '" data-cup="' + i + '"><b>' + c.icon + " " + c.name + "</b><small>" + (cs.done.includes(i) ? "🏆 Won" : locked ? "🔒 Pro" : !prevDone ? "🔒 Win previous cup" : "5 races") + "</small></button>";
  });
  html += "</div>";
  const tracks = cupTracks(cs.cup);
  html += "<h3>" + CUPS[cs.cup].name + " · race " + Math.min(5, cs.race + 1) + " of 5</h3><ol class=\"jx-list\">";
  tracks.forEach((t, i) => { const r = cs.results[i]; html += "<li" + (r ? ' class="done"' : "") + "><span>" + (i + 1) + ".</span><span>" + esc(t.name) + "</span><small>" + (r ? "P" + r + " · " + (cs.pts[i] || 0) + " pts" : "") + "</small></li>"; });
  html += "</ol><p>Points: <b>" + cs.pts.reduce((a, b) => a + (b || 0), 0) + "</b></p>";
  if (cs.race >= 5) {
    const lc = cs.lastCup || {};
    html += "<p><b>" + (lc.won ? "🏆 Cup won!" : "Cup finished — try again to win it.") + "</b> Total " + (lc.total || 0) + " pts.</p><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn\" id=\"jxRetryCup\">Retry cup</button>" + (lc.won && cs.cup < 5 ? '<button type="button" class="jx-btn primary" id="jxNextCup">Next cup ▶</button>' : "") + "</div>";
  } else {
    const nx = careerNext();
    html += '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxCareerGo">▶ Race ' + esc(nx ? nx.name : "") + "</button></div>";
  }
  panelBody.innerHTML = html;
  $$("[data-cup]", panelBody).forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.cup;
    if (cupLocked(i)) { X.openPaywall(CUPS[i].name + " is part of VoxelDrift Pro."); return; }
    if (!(i === 0 || xs.career.done.includes(i - 1) || xs.career.cup === i)) { X.toast("Win the previous cup first."); return; }
    if (xs.career.cup !== i) xs.career = { cup: i, race: 0, pts: [], results: [], done: xs.career.done };
    xpersist(); tabCareer();
  }));
  const go = $("#jxCareerGo", panelBody);
  if (go) go.addEventListener("click", () => { const nx = careerNext(); if (!nx) return; if (trackLocked(nx)) { X.openPaywall("This cup is part of VoxelDrift Pro."); return; } startMode(nx.id, "career", { career: { cup: xs.career.cup, race: xs.career.race } }); });
  const rt = $("#jxRetryCup", panelBody); if (rt) rt.addEventListener("click", () => { xs.career.race = 0; xs.career.pts = []; xs.career.results = []; xpersist(); tabCareer(); });
  const nc = $("#jxNextCup", panelBody); if (nc) nc.addEventListener("click", () => { const i = xs.career.cup + 1; if (cupLocked(i)) { X.openPaywall(CUPS[i].name + " is part of VoxelDrift Pro."); return; } xs.career = { cup: i, race: 0, pts: [], results: [], done: xs.career.done }; xpersist(); tabCareer(); });
}
function todayKey() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function dailySpec(key) {
  const rnd = mulberry(hashStr("vd-daily-" + key));
  const pool = TRACKS.filter(t => !t.custom && (!t.pro || X.isPro()));
  const t = pool[Math.floor(rnd() * pool.length)];
  const w = ["clear", "dusk", "rain", "night", "snow"][Math.floor(rnd() * 5)];
  const base = 62 + t.cup * 3;
  return { track: t.id, weather: w, target: Math.round(base * 10) / 10, name: t.name };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function tabDaily() {
  panelTitle.textContent = "Daily Challenge";
  const key = todayKey(), d = dailySpec(key), rec = xs.daily[key];
  panelBody.innerHTML = "<p>📅 <b>" + key + "</b></p><p>Track: <b>" + esc(d.name) + "</b> · " + weatherName(d.weather) + "</p><p>Target time: <b>" + fmtTime(d.target) + "</b> (3 laps, time trial)</p>" +
    (rec ? "<p>Your best today: <b>" + fmtTime(rec.time) + "</b>" + (rec.time <= d.target ? " ✅" : "") + "</p>" : "") +
    "<p>Streak: <b>" + (xs.streak.n || 0) + "</b> · Best streak: <b>" + (xs.streak.best || 0) + "</b></p>" +
    '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxDailyGo">▶ Start Daily Challenge</button><button type="button" class="jx-btn" id="jxDailyShare">🏁 Challenge a friend</button></div>';
  $("#jxDailyGo", panelBody).addEventListener("click", () => startMode(d.track, "daily", { weather: d.weather, daily: key, target: d.target }));
  $("#jxDailyShare", panelBody).addEventListener("click", () => openShare(false));
}

/* ---------------- editor ---------------- */
let ed = null;
function tabEditor() {
  panelTitle.textContent = "Track Editor";
  if (!ed) ed = { pts: defaultEditorPts(), theme: 0, width: 140, name: "My Circuit", sel: -1 };
  panelBody.innerHTML = '<p class="jx-muted">Tap to add a point, drag points to shape the loop. Tracks must not cross or pinch.</p>' +
    '<canvas class="jx-canvas" id="jxEdCv" width="520" height="520" aria-label="Track editor canvas"></canvas>' +
    '<div class="jx-row"><label>Name <input class="jx-input" id="jxEdName" maxlength="24" value="' + esc(ed.name) + '"></label>' +
    '<label>Theme <select class="jx-input" id="jxEdTheme">' + CUPS.map((c, i) => '<option value="' + i + '"' + (i === ed.theme ? " selected" : "") + ">" + c.name.replace(" Cup", "") + "</option>").join("") + "</select></label>" +
    '<label>Width <input type="range" id="jxEdWidth" min="110" max="170" step="5" value="' + ed.width + '"></label></div>' +
    '<div class="jx-row"><button type="button" class="jx-btn" id="jxEdDel">Delete point</button><button type="button" class="jx-btn" id="jxEdClear">Reset</button><button type="button" class="jx-btn primary" id="jxEdTest">▶ Test drive</button><button type="button" class="jx-btn" id="jxEdSave">💾 Save</button></div>' +
    '<p id="jxEdStatus" class="jx-muted"></p>' +
    '<div class="jx-row"><button type="button" class="jx-btn" id="jxEdExport">Share code</button><button type="button" class="jx-btn" id="jxEdImport">Load code</button></div><textarea class="jx-input" id="jxEdCode" placeholder="VD1. share code"></textarea>' +
    "<h3>My tracks (" + (xs.custom || []).length + ")</h3><div class=\"jx-grid\" id=\"jxEdList\"></div>";
  const list = $("#jxEdList", panelBody);
  (xs.custom || []).forEach(c => {
    const b = document.createElement("button"); b.type = "button"; b.className = "jx-card";
    b.innerHTML = "<b>" + esc(c.name) + "</b><small>" + c.pts.length + " points · tap to race</small>";
    b.addEventListener("click", () => startMode(c.id, "race"));
    const del = document.createElement("button"); del.type = "button"; del.className = "jx-btn"; del.textContent = "Delete " + c.name;
    del.addEventListener("click", () => { xs.custom = xs.custom.filter(q => q.id !== c.id); const ix = TRACKS.findIndex(t => t.id === c.id); if (ix >= 0) TRACKS.splice(ix, 1); xpersist(); tabEditor(); });
    list.appendChild(b); list.appendChild(del);
  });
  const cv = $("#jxEdCv", panelBody);
  drawEditor(cv);
  bindEditor(cv);
  $("#jxEdName", panelBody).addEventListener("input", (e) => { ed.name = e.target.value.slice(0, 24) || "My Circuit"; });
  $("#jxEdTheme", panelBody).addEventListener("change", (e) => { ed.theme = +e.target.value; drawEditor(cv); });
  $("#jxEdWidth", panelBody).addEventListener("input", (e) => { ed.width = +e.target.value; drawEditor(cv); });
  $("#jxEdDel", panelBody).addEventListener("click", () => { if (ed.sel >= 0 && ed.pts.length > 6) { ed.pts.splice(ed.sel, 1); ed.sel = -1; } else if (ed.pts.length > 6) ed.pts.pop(); drawEditor(cv); });
  $("#jxEdClear", panelBody).addEventListener("click", () => { ed.pts = defaultEditorPts(); ed.sel = -1; drawEditor(cv); });
  $("#jxEdTest", panelBody).addEventListener("click", () => { const def = editorDef("custom_test"); const v = validateTrack(def); if (!v.ok) { setEdStatus("⚠ " + v.reason); return; } registerCustom(def); startMode(def.id, "tt"); });
  $("#jxEdSave", panelBody).addEventListener("click", () => {
    const def = editorDef("custom_" + Date.now().toString(36));
    const v = validateTrack(def); if (!v.ok) { setEdStatus("⚠ " + v.reason); return; }
    if ((xs.custom || []).length >= 12) { setEdStatus("You can save up to 12 tracks."); return; }
    xs.custom.push({ id: def.id, name: def.name, pts: def.pts, theme: def.theme, width: def.width, seed: def.seed });
    registerCustom(def); xs.editorSaved = (xs.editorSaved || 0) + 1; xpersist(); checkAch(); tabEditor(); X.toast("Track saved");
  });
  $("#jxEdExport", panelBody).addEventListener("click", () => { $("#jxEdCode", panelBody).value = encodeTrack(editorDef("x")); });
  $("#jxEdImport", panelBody).addEventListener("click", () => {
    const d = decodeTrack($("#jxEdCode", panelBody).value.trim());
    if (!d) { setEdStatus("That code isn't valid."); return; }
    ed.pts = d.pts; ed.width = d.width; ed.theme = d.theme; ed.name = d.name; tabEditor(); setEdStatus("Code loaded.");
  });
  editorStatus();
}
function setEdStatus(s) { const el = $("#jxEdStatus"); if (el) el.textContent = s; }
function defaultEditorPts() { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push([Math.round(Math.cos(a) * 900), Math.round(Math.sin(a) * 700)]); } return pts; }
function editorDef(id) { return Object.assign({}, THEMES[ed.theme % 6], { id, name: ed.name, pts: ed.pts.map(p => [Math.round(p[0]), Math.round(p[1])]), width: ed.width, seed: 77, theme: ed.theme, custom: true, pro: false, laps: 3 }); }
function registerCustom(def) { const ix = TRACKS.findIndex(t => t.id === def.id); if (ix >= 0) TRACKS.splice(ix, 1); TRACKS.push(def); }
function editorBounds() { return 1800; }
function edToCanvas(p, cv) { const B = editorBounds(); return [(p[0] / B + 1) / 2 * cv.width, (p[1] / B + 1) / 2 * cv.height]; }
function edFromCanvas(x, y, cv) { const B = editorBounds(); return [Math.round((x / cv.width * 2 - 1) * B), Math.round((y / cv.height * 2 - 1) * B)]; }
function drawEditor(cv) {
  const c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height);
  const def = editorDef("preview");
  const v = validateTrack(def);
  if (v.ok || def.pts.length >= 6) {
    try {
      const t = buildTrack(def);
      c.strokeStyle = v.ok ? THEMES[ed.theme].curb : "#ff5f5f"; c.lineWidth = Math.max(4, def.width / 3600 * cv.width); c.lineJoin = "round";
      c.beginPath(); t.pts.forEach((p, i) => { const [x, y] = edToCanvas([p.x, p.y], cv); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.closePath(); c.stroke();
    } catch (e) {}
  }
  ed.pts.forEach((p, i) => { const [x, y] = edToCanvas(p, cv); c.fillStyle = i === ed.sel ? "#ffd166" : "#ffffff"; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.fillStyle = "#111"; c.font = "bold 10px system-ui"; c.textAlign = "center"; c.fillText(String(i + 1), x, y + 3); });
  editorStatus(v);
}
function editorStatus(v) { v = v || validateTrack(editorDef("preview")); setEdStatus(v.ok ? "✅ Track is valid · length " + Math.round(v.len) : "⚠ " + v.reason); }
function bindEditor(cv) {
  let drag = -1;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  cv.addEventListener("pointerdown", (e) => {
    const [x, y] = pos(e);
    let best = -1, bd = 22;
    ed.pts.forEach((p, i) => { const [px, py] = edToCanvas(p, cv); const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { drag = best; ed.sel = best; }
    else if (ed.pts.length < 32) {
      // insert after nearest segment
      const wp = edFromCanvas(x, y, cv);
      let bi = 0, bdd = Infinity;
      for (let i = 0; i < ed.pts.length; i++) { const d = ptSeg(wp, ed.pts[i], ed.pts[(i + 1) % ed.pts.length]); if (d < bdd) { bdd = d; bi = i; } }
      ed.pts.splice(bi + 1, 0, wp); drag = bi + 1; ed.sel = drag;
    }
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    drawEditor(cv);
  });
  cv.addEventListener("pointermove", (e) => { if (drag < 0) return; const [x, y] = pos(e); ed.pts[drag] = edFromCanvas(x, y, cv); drawEditor(cv); });
  const up = () => { drag = -1; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
}
function encodeTrack(def) { return "VD1." + btoa(unescape(encodeURIComponent(JSON.stringify({ n: def.name, p: def.pts, w: def.width, t: def.theme || 0 })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function decodeTrack(code) {
  try {
    if (typeof code !== "string" || !code.startsWith("VD1.") || code.length > 3000) return null;
    let b = code.slice(4).replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
    const o = JSON.parse(decodeURIComponent(escape(atob(b))));
    if (!o || !Array.isArray(o.p) || o.p.length < 6 || o.p.length > 32) return null;
    const pts = o.p.map(p => [Math.round(+p[0]), Math.round(+p[1])]);
    const width = Math.max(110, Math.min(170, +o.w || 140));
    const def = { pts, width, name: String(o.n || "Shared track").slice(0, 24), theme: Math.max(0, Math.min(5, +o.t || 0)) };
    if (!validateTrack(Object.assign({ seed: 1 }, def)).ok) return null;
    return def;
  } catch (e) { return null; }
}

/* ---------------- liveries ---------------- */
function tabLiveries() {
  panelTitle.textContent = "Paint liveries";
  refreshLiveryUnlocks();
  let html = '<p class="jx-muted">12 liveries earned by play, plus 3 Friend Pack liveries.</p><div class="jx-grid">';
  LIVERIES.forEach((L, i) => {
    const un = liveryUnlocked(i);
    html += '<button type="button" class="jx-card' + (xs.livery === i ? " sel" : "") + (un ? "" : " locked") + '" data-liv="' + i + '"><span class="jx-swatch" style="background:' + liveryCss(L) + '"></span><b>' + esc(L.name) + "</b><small>" + (un ? (xs.livery === i ? "Equipped" : "Tap to equip") : L.friend ? "🎁 Friend Pack" : "🔒 " + unlockText(L.unlock)) + "</small></button>";
  });
  html += "</div>";
  panelBody.innerHTML = html;
  $$("[data-liv]", panelBody).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.liv; if (!liveryUnlocked(i)) { X.toast("Keep racing to unlock this livery."); return; } xs.livery = i; xpersist(); tabLiveries(); }));
}
function liveryCss(L) { const c = L.color || "#f2c14e"; return "linear-gradient(135deg," + c + ",#ffffff55)"; }
function unlockText(u) { return { races3: "Finish 3 races", win1: "Win a race", drift5k: "5,000 total drift", cup1: "Win a cup", tracks5: "Lap 5 tracks", tt5: "5 time trials", elim1: "Win elimination", night1: "Finish a night race", career: "Win 2 cups", ach20: "20 achievements", cups3: "Win 3 cups" }[u] || "Locked"; }

/* livery drawing on cars: overlay after frame by wrapping draw? We draw on garage preview only plus a stripe via player color mix.
   Draw livery pattern in garage preview by hooking drawGaragePreview? Not exposed. Use canvas overlay on preview after animation frames. */
function paintGarageLivery() {
  const cv = $("#garagePreview"); if (!cv || G.screen !== "garage") return;
  const L = LIVERIES[xs.livery || 0]; if (!L || L.pattern === "none") return;
  const c = cv.getContext("2d");
  c.save(); c.globalAlpha = 0.85; c.fillStyle = L.color || "#fff";
  const w = cv.width, h = cv.height;
  if (L.pattern === "twin" || L.pattern === "neon") { c.fillRect(w / 2 - 16, h / 2 - 50, 6, 100); c.fillRect(w / 2 + 10, h / 2 - 50, 6, 100); }
  else if (L.pattern === "band" || L.pattern === "gold") { c.fillRect(w / 2 - 60, h / 2 - 8, 120, 16); }
  else if (L.pattern === "checker") { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#111" : "#fff"; c.fillRect(w / 2 - 36 + i * 12, h / 2 + 30 + j * 12, 12, 12); } }
  else if (L.pattern === "dots" || L.pattern === "star") { for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w / 2 - 40 + (i % 4) * 26, h / 2 - 20 + Math.floor(i / 4) * 30, 5, 0, TAU); c.fill(); } }
  else { c.fillRect(w / 2 - 4, h / 2 - 55, 8, 110); }
  c.restore();
}
setInterval(paintGarageLivery, 120);

/* ---------------- achievements tab ---------------- */
function tabAch() {
  panelTitle.textContent = "Achievements";
  checkAch();
  const got = ACH.filter(a => xs.ach[a[0]]).length;
  panelBody.innerHTML = "<p><b>" + got + " / " + ACH.length + "</b> unlocked</p><ul class=\"jx-list\">" + ACH.map(a => '<li class="' + (xs.ach[a[0]] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a[0]] ? "🏅" : "🔒") + "</span><span><b>" + esc(a[1]) + "</b><small>" + esc(a[2]) + "</small></span></li>").join("") + "</ul>";
}

/* ---------------- share / friend challenge ---------------- */
function b64u(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(decodeURIComponent(escape(atob(b)))); }
function sharePayload() {
  if (lastResult) {
    const t = TRACKS.find(x => x.id === lastResult.track);
    const drift = lastResult.mode === "drift";
    return { label: (t ? t.name : "Track") + " · beat " + (drift ? lastResult.drift + " drift" : fmtTime(lastResult.time)), data: { t: "race", track: lastResult.track, mode: drift ? "drift" : "tt", target: drift ? lastResult.drift : lastResult.time } };
  }
  const key = todayKey(), d = dailySpec(key);
  return { label: "Daily Challenge " + key + " · " + d.name, data: { t: "daily", day: key, track: d.track, weather: d.weather, target: d.target } };
}
function openShare(fromResults) {
  panelTitle.textContent = "Challenge a friend";
  if (overlay.hidden) openPanel("share");
  const p = sharePayload();
  const url = "https://jonidge.com/play/" + slug + "/?challenge=" + b64u({ label: p.label, data: p.data });
  panelBody.innerHTML = "<p>Send this challenge: <b>" + esc(p.label) + "</b></p><textarea class=\"jx-input\" id=\"jxShareUrl\" readonly>" + esc(url) + "</textarea>" +
    '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxShareCopy">Copy link</button>' + (navigator.share ? '<button type="button" class="jx-btn" id="jxShareNative">Share…</button>' : "") + "</div>" +
    '<p class="jx-muted">Your friend opens the same track and tries to beat your ' + (p.data.mode === "drift" ? "drift score" : "time") + ". Their saves are not changed.</p>";
  $("#jxShareCopy", panelBody).addEventListener("click", async () => { const ta = $("#jxShareUrl", panelBody); try { await navigator.clipboard.writeText(url); X.toast("Link copied"); } catch (e) { ta.select(); X.toast("Copy the link manually"); } });
  const ns = $("#jxShareNative", panelBody); if (ns) ns.addEventListener("click", () => { navigator.share({ title: "VoxelDrift challenge", text: p.label, url }).catch(() => {}); });
  void fromResults;
}
function tabShare() { openShare(false); }

function snapshotStorage() {
  const out = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.voxeldrift")) out[k] = localStorage.getItem(k); } } catch (e) {}
  return out;
}
function restoreStorage(snap) {
  try {
    const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.voxeldrift")) keys.push(k); }
    keys.forEach(k => { if (!(k in snap)) localStorage.removeItem(k); });
    for (const k in snap) localStorage.setItem(k, snap[k]);
  } catch (e) {}
}
function endGuestSoon() { /* keep snapshot until leaving results; restore storage now so nothing persisted */ if (guest) restoreStorage(guest.snap); }
function applyChallenge(payload) {
  try {
    let p = payload;
    if (typeof p === "string") { if (p.length > 1500) return false; p = unb64u(p); }
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (d.t === "track" && typeof d.code === "string") {
      const tr = decodeTrack(d.code); if (!tr) return false;
      ed = { pts: tr.pts, theme: tr.theme, width: tr.width, name: tr.name, sel: -1 };
      openPanel("editor"); return true;
    }
    if (d.t !== "race" && d.t !== "daily") return false;
    if (typeof d.track !== "string" || !TRACKS.some(t => t.id === d.track)) return false;
    const t = TRACKS.find(x => x.id === d.track);
    const target = typeof d.target === "number" && isFinite(d.target) && d.target > 0 && d.target < 1e6 ? d.target : null;
    const mode = d.mode === "drift" ? "drift" : d.t === "daily" ? "daily" : "tt";
    if (!guest) guest = { snap: snapshotStorage(), target };
    guest.target = target;
    const weather = WEATHERS.includes(d.weather) && d.weather !== "auto" ? d.weather : undefined;
    startMode(t.id, mode, { weather, target, daily: typeof d.day === "string" ? d.day.slice(0, 10) : null, muts: [] });
    return true;
  } catch (e) { return false; }
}
function leaveGuest() {
  if (!guest) return;
  restoreStorage(guest.snap);
  guest = null;
}
["#quitBtn", "#resTracks", "#resAgain"].forEach(sel => { const el = $(sel); if (el) el.addEventListener("click", () => { if (guest && sel !== "#resAgain") leaveGuest(); }); });
$$("[data-go=menu]").forEach(el => el.addEventListener("click", () => leaveGuest()));

window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (payload) => applyChallenge(payload),
  friendPackItems: ["Friend Flame livery", "Friend Wave livery", "Friend Star livery"],
  onFriendPackUnlocked: () => { xs.friend = true; xpersist(); refreshFriendStatus(); X.toast("🎁 Friend Pack unlocked: 3 bonus liveries"); }
};
function readIncoming() {
  try {
    const q = new URLSearchParams(location.search);
    const c = q.get("challenge");
    if (c && !window.JonidgeInvite) applyChallenge(c);
  } catch (e) {}
}

/* ---------------- menu buttons ---------------- */
function addMenu() {
  const col = $(".menu-col"); if (!col || $("#jxMenu")) return;
  const wrap = document.createElement("div"); wrap.className = "jx-menu"; wrap.id = "jxMenu";
  const items = [["career", "🏆 Career"], ["modes", "🎮 Modes"], ["daily", "📅 Daily"], ["editor", "🛠 Track Editor"], ["ach", "🏅 Awards"], ["share", "👋 Invite / Challenge"]];
  wrap.innerHTML = items.map(([t, l]) => '<button type="button" class="btn" data-jx="' + t + '">' + l + "</button>").join("");
  col.appendChild(wrap);
  $$("[data-jx]", wrap).forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
  const st = $("#scrSettings .panel");
  if (st && !$("#jxFriendStatus")) { const p = document.createElement("p"); p.id = "jxFriendStatus"; p.className = "muted small-txt"; p.textContent = friendPackOn() ? "🎁 Friend Pack unlocked: 3 bonus liveries." : "🎁 Friend Pack: share an invite or redeem a friend code to unlock 3 bonus liveries."; st.appendChild(p); }
}
addMenu();
checkAch();
setTimeout(readIncoming, 50);

window.VoxelDriftExpand = {
  counts: () => ({ tracks: TRACKS.filter(t => !t.custom).length, cups: CUPS.length, cars: CARS.length, liveries: LIVERIES.filter(l => !l.friend).length, friendPack: LIVERIES.filter(l => l.friend).length, achievements: ACH.length, mutators: MUTS.length, difficulties: DIFFS.length, modes: ["race", "tt", "drift", "elim", "daily", "career"], custom: (xs.custom || []).length }),
  validateAll: () => TRACKS.filter(t => !t.custom).map(t => { const v = validateTrack(t); return { id: t.id, name: t.name, cup: t.cup, pro: t.pro, ok: v.ok, reason: v.reason || null, len: Math.round(v.len || 0), minClear: v.minClear ? Math.round(v.minClear) : null }; }),
  tracks: () => TRACKS.map(t => ({ id: t.id, name: t.name, cup: t.cup, pro: t.pro, custom: !!t.custom })),
  startMode, dailySpec, encodeTrack, decodeTrack, validateTrack, ed: () => ed,
  xs: () => xs, cups: () => CUPS.map(c => c.name), liveries: () => LIVERIES.map(l => l.name)
};
})();
