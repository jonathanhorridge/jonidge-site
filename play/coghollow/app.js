/* Coghollow UI and game loop */
(function () {
"use strict";
const E = window.CogEngine;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

let S = E.newState();
let tab = "stations";
let selectedSlot = 0;
let gearPick = 1; // buy mode not used for gears
let challenge = null; // { label, target }

/* ---------- persistence ---------- */
function load() {
  try {
    const raw = localStorage.getItem(E.SAVE_KEY);
    if (raw) S = E.deserialize(raw);
  } catch (e) { console.warn("load failed", e); }
}
function save() {
  try { S.lastSeen = Date.now(); localStorage.setItem(E.SAVE_KEY, E.serialize(S)); } catch (e) {}
}

/* ---------- sound ---------- */
let actx = null;
function audio() {
  if (!S.settings.sound) return null;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    return actx;
  } catch (e) { return null; }
}
function tone(freq, dur, type, gain, slide) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || "triangle";
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.06, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + dur + 0.02);
}
const Sfx = {
  wind() { tone(520 + Math.random() * 60, 0.07, "square", 0.025, 760); },
  buy() { tone(330, 0.09, "triangle", 0.06, 520); setTimeout(() => tone(660, 0.08, "triangle", 0.04), 60); },
  tick() { tone(1200, 0.03, "square", 0.015); },
  award() { tone(784, 0.12, "sine", 0.06); setTimeout(() => tone(1175, 0.18, "sine", 0.05), 110); },
  prestige() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35, "sine", 0.06), i * 160)); },
  nope() { tone(160, 0.1, "sawtooth", 0.03); }
};

/* ---------- helpers ---------- */
const fmt = (n) => E.format(n, S.settings.notation);
let toastTimer = null;
const awardQueue = [];
let awardShowing = false;
function queueAwards(list) { awardQueue.push(...list); if (!awardShowing) nextAward(); }
function nextAward() {
  const a = awardQueue.shift();
  if (!a) { awardShowing = false; return; }
  awardShowing = true;
  const extra = awardQueue.length;
  toast("🏅 " + a.name + (extra ? " (+" + extra + " more)" : ""), 1800);
  setTimeout(nextAward, 1900);
}
function toast(msg, ms) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2600);
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* ---------- scene ---------- */
function gearPath(teeth, rOuter, rInner) {
  let d = "";
  const steps = teeth * 2;
  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2, a1 = ((i + 0.5) / steps) * Math.PI * 2, a2 = ((i + 1) / steps) * Math.PI * 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const p = (a, rr) => (Math.cos(a) * rr).toFixed(2) + "," + (Math.sin(a) * rr).toFixed(2);
    d += (i === 0 ? "M" : "L") + p(a0, r) + "L" + p(a1, r);
  }
  return d + "Z";
}
function buildScene() {
  const mk = (sel, teeth, ro, ri, fill) => {
    const g = $(sel);
    g.innerHTML = '<g class="spin' + (sel === "#gearB" ? "-rev" : "") + '"><path d="' + gearPath(teeth, ro, ri) + '" fill="' + fill + '" stroke="#5a3d12" stroke-width="1.5"/><circle r="' + (ri * 0.45) + '" fill="#2c1e14"/><circle r="' + (ri * 0.18) + '" fill="#d9a441"/></g>';
  };
  mk("#gearA", 12, 34, 27, "url(#brass)");
  mk("#gearB", 9, 25, 19, "url(#copper)");
  // helper automaton
  $("#helper").innerHTML = '<rect x="-9" y="-6" width="18" height="20" rx="4" fill="#c8743c" stroke="#5a3d12"/><rect x="-7" y="-20" width="14" height="13" rx="3" fill="#e0b04e" stroke="#5a3d12"/><circle cx="-3" cy="-14" r="1.6" fill="#2c1e14"/><circle cx="3" cy="-14" r="1.6" fill="#2c1e14"/><line x1="0" y1="-20" x2="0" y2="-26" stroke="#d9a441" stroke-width="2"/><circle cx="0" cy="-28" r="2.5" fill="#d9a441"/><rect x="-14" y="-4" width="5" height="12" rx="2" fill="#e0b04e"/><rect x="9" y="-4" width="5" height="12" rx="2" fill="#e0b04e"/>';
  // town houses
  let t = "";
  const xs = [242, 318, 250, 326];
  xs.forEach((x, i) => { const y = 84 + (i % 2) * 14; t += '<rect x="' + x + '" y="' + y + '" width="14" height="14" fill="#7a5636"/><polygon points="' + (x - 2) + ',' + y + ' ' + (x + 16) + ',' + y + ' ' + (x + 7) + ',' + (y - 8) + '" fill="#8a3b2a"/><rect x="' + (x + 5) + '" y="' + (y + 6) + '" width="4" height="4" fill="#f6d98a"/>'; });
  $("#town").innerHTML = t;
}
function drawSpring() {
  const cap = E.tensionCap(S);
  const f = Math.max(0, Math.min(1, S.tension / cap));
  // spiral tighter when wound
  const turns = 3.2 + f * 2.6;
  const rMax = 42 - f * 8;
  let d = "";
  const N = 140;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = t * turns * Math.PI * 2;
    const r = 5 + (rMax - 5) * t;
    d += (i === 0 ? "M" : "L") + (Math.cos(a) * r).toFixed(1) + "," + (Math.sin(a) * r).toFixed(1);
  }
  $("#springPath").setAttribute("d", d);
  const speed = 2 + 10 * E.tensionFactor(S) * Math.min(2, E.trainInfo(S).output);
  $$(".spin, .spin-rev").forEach(g => { g.style.animationDuration = (60 / speed).toFixed(2) + "s"; });
  $("#helper").setAttribute("opacity", S.autos.length ? "1" : "0");
  $("#town").setAttribute("opacity", S.chimesTotal > 0 || S.flags.comm ? "1" : "0");
}

/* ---------- header ---------- */
function renderHeader() {
  $("#cogsVal").textContent = fmt(S.cogs);
  $("#rateVal").textContent = fmt(E.production(S)) + "/s";
  const cap = E.tensionCap(S);
  const pct = Math.round(100 * S.tension / cap);
  $("#tensionVal").textContent = pct + "%";
  $("#tensionFill").style.width = pct + "%";
  $("#tensionMeter").setAttribute("aria-valuenow", pct);
  $("#tensionEff").textContent = Math.round(100 * E.tensionFactor(S)) + "%";
  const net = E.winderRate(S) - E.decayRate(S);
  $("#decayVal").textContent = (net >= 0 ? "+" : "") + net.toFixed(2);
  $("#windGain").textContent = "+" + fmt(E.tapValue(S));
  const left = S.boostUntil - Date.now();
  const bp = $("#boostPill");
  if (left > 0) { bp.hidden = false; bp.textContent = "2× " + E.formatTime(left / 1000); } else bp.hidden = true;
  // tabs visibility
  $("#tabTrain").hidden = !S.flags.train;
  $("#tabHelpers").hidden = !S.flags.autos;
  $("#tabTown").hidden = !S.flags.comm;
  $("#tabPrestige").hidden = !S.flags.strike;
  if ($('.tab[data-tab="' + tab + '"]').hidden) { tab = "stations"; }
  $$(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  // badges
  const affordUp = E.UPGRADES.filter(u => E.upgradeVisible(S, u) && S.cogs >= u.cost).length;
  const bu = $("#badgeUp"); bu.hidden = !affordUp; bu.textContent = affordUp;
  let townReady = 0;
  if (S.flags.comm) { E.refreshCommissions(S); townReady = S.commissions.filter(c => E.commissionProgress(S, c) >= c.goal).length; }
  const bt = $("#badgeTown"); bt.hidden = !townReady; bt.textContent = townReady;
  const bpr = $("#badgePrestige"); const pg = E.bpGain(S) + E.msGain(S); bpr.hidden = !(E.bpGain(S) >= 1 || E.msGain(S) >= 1); bpr.textContent = "!";
  renderGoal();
  $("#adSlot").hidden = E.isPro(S);
}

function nextGoal() {
  const goals = [];
  if (!S.flags.train) goals.push({ t: "Earn 15K cogs this run to unlock the Gear Train", p: S.runCogs / 1.5e4 });
  else if (!S.flags.autos) goals.push({ t: "Earn 120K cogs this run to unlock Automatons", p: S.runCogs / 1.2e5 });
  if (E.bpGain(S) < 1 && S.flags.strike !== false) goals.push({ t: "Earn 25M cogs this run to Strike the Hour (prestige)", p: S.runCogs / E.STRIKE_AT });
  if (!S.flags.comm) goals.push({ t: "Strike the Hour once to open Clock Tower commissions", p: 0 });
  if (S.flags.rebuild && E.msGain(S) < 1) goals.push({ t: "Earn 150 Blueprints in total to Rebuild the Tower", p: S.bpTotal / 150 });
  return goals[0] || null;
}
function renderGoal() {
  const g = nextGoal();
  const el = $("#goalBar");
  if (!g) { el.hidden = true; return; }
  el.hidden = false;
  const pct = Math.max(0, Math.min(100, Math.floor(g.p * 100)));
  el.innerHTML = "<b>Next:</b> " + esc(g.t) + (g.p > 0 ? " · " + pct + "%" : "");
}

/* ---------- panels ---------- */
function buyBar() {
  const modes = [1, 10, 100, "max"];
  return '<div class="buybar"><span class="lbl">Buy</span>' + modes.map(m => '<button type="button" class="seg' + (String(S.settings.buy) === String(m) ? " active" : "") + '" data-buy="' + m + '">' + (m === "max" ? "Max" : "×" + m) + "</button>").join("") + "</div>";
}

function renderStations() {
  let h = buyBar();
  let shown = 0;
  for (let i = 0; i < E.STATIONS.length; i++) {
    const st = E.STATIONS[i];
    const unlocked = E.stationUnlocked(S, i);
    if (!unlocked) {
      if (shown++ > 0) break;
      h += '<div class="item locked"><div class="ico">🔒</div><div class="info"><div class="name">???</div><div class="desc">Build the previous station or earn ' + fmt(st.base) + ' cogs this run.</div></div></div>';
      continue;
    }
    const mode = S.settings.buy;
    const q = E.stationCost(S, i, mode === "max" ? "max" : mode);
    const one = E.stationCost(S, i, 1);
    const afford = q.count > 0 && q.cost <= S.cogs;
    const each = st.prod * E.stationMul(S, i);
    const nm = E.nextMilestone(S.stations[i]);
    h += '<div class="item"><div class="ico">' + st.icon + '</div><div class="info"><div class="name">' + esc(st.name) + ' <span class="cnt">×' + S.stations[i] + '</span></div>' +
      '<div class="desc">' + esc(st.desc) + '</div>' +
      '<div class="meta">' + fmt(each) + '/s each · ×' + fmt(E.stationMilestoneMul(S.stations[i])) + ' milestones · next at ' + nm + '</div></div>' +
      '<button type="button" class="buy" data-station="' + i + '"' + (afford ? "" : " disabled") + '>' + (mode === "max" ? "Max " + q.count : "×" + mode) + '<small>' + fmt(q.count > 0 ? q.cost : one.cost) + '</small></button></div>';
  }
  return h;
}

function renderUpgrades() {
  const list = E.UPGRADES.filter(u => E.upgradeVisible(S, u)).sort((a, b) => a.cost - b.cost);
  const owned = Object.keys(S.upgrades).length;
  let h = '<div class="card"><h3>Upgrades</h3><p>' + owned + ' bought this run · ' + E.UPGRADES.length + ' available across the game. Upgrades reset when you Strike the Hour, except Blueprint, Master and Town bonuses.</p></div>';
  if (!list.length) h += '<p class="muted">No upgrades available right now. Keep building stations to reveal more.</p>';
  for (const u of list) {
    h += '<div class="item"><div class="ico">🔧</div><div class="info"><div class="name">' + esc(u.name) + '</div><div class="desc">' + esc(u.desc) + '</div></div>' +
      '<button type="button" class="buy" data-upgrade="' + u.id + '"' + (S.cogs >= u.cost ? "" : " disabled") + '>Buy<small>' + fmt(u.cost) + '</small></button></div>';
  }
  return h;
}

function renderTrain() {
  const info = E.trainInfo(S);
  const n = info.slots;
  if (selectedSlot >= n) selectedSlot = 0;
  let h = '<div class="card"><h3>Gear Train</h3><p>Gears mesh in a row. A <b>bigger gear driving a smaller one</b> speeds the train up and raises output. A <b>smaller gear driving a bigger one</b> steps down: a little less output, but the mainspring unwinds more slowly. Equal gears tick evenly (+5%).</p>' +
    '<p>Train output <b>×' + info.output.toFixed(2) + '</b> · unwinding <b>×' + info.decay.toFixed(2) + '</b></p></div>';
  h += '<div class="train">';
  for (let i = 0; i < n; i++) {
    const g = S.train[i];
    h += '<button type="button" class="slot' + (g != null ? " filled" : "") + (selectedSlot === i ? " sel" : "") + '" data-slot="' + i + '" aria-label="Gear slot ' + (i + 1) + '">' +
      (g != null ? '<span class="g-ico">⚙️</span><span class="g-name">' + E.GEARS[g].name + '</span><span class="g-teeth">' + E.GEARS[g].teeth + ' teeth</span>' : '<span class="g-ico">＋</span><span class="g-name">Slot ' + (i + 1) + '</span>') + '</button>';
  }
  h += '</div><div class="links">';
  info.links.forEach((l, i) => {
    if (!l) h += '<span class="link">link ' + (i + 1) + ': —</span>';
    else if (l.kind === "speed") h += '<span class="link speed">link ' + (i + 1) + ': speed up +' + Math.round(l.bonus * 100) + '%</span>';
    else if (l.kind === "brake") h += '<span class="link brake">link ' + (i + 1) + ': step down</span>';
    else h += '<span class="link">link ' + (i + 1) + ': even +5%</span>';
  });
  h += '</div><div class="card"><p>Selected slot: <b>' + (selectedSlot + 1) + '</b>. Fit a gear below, or move the selected gear.</p><div class="row wrap">' +
    '<button type="button" class="btn small" data-move="-1"' + (selectedSlot === 0 ? " disabled" : "") + '>◀ Move left</button>' +
    '<button type="button" class="btn small" data-move="1"' + (selectedSlot >= n - 1 ? " disabled" : "") + '>Move right ▶</button>' +
    '<button type="button" class="btn small" data-clearslot="1"' + (S.train[selectedSlot] == null ? " disabled" : "") + '>Remove gear</button></div></div>';
  h += '<div class="gearpick">';
  E.GEARS.forEach((g, gi) => {
    const c = E.gearCost(S, gi);
    h += '<button type="button" class="buy" data-gear="' + gi + '"' + (S.cogs >= c ? "" : " disabled") + '>' + g.name + ' · ' + g.teeth + ' teeth<small>' + fmt(c) + ' cogs</small></button>';
  });
  h += '</div><p class="muted small-txt">Fitting a gear replaces whatever is in the selected slot. Gear prices rise slowly with each gear you fit.</p>';
  return h;
}

function renderHelpers() {
  const cap = E.crewCap(S);
  const cost = E.autoCost(S);
  let h = '<div class="card"><h3>Automatons</h3><p>Wind-up helpers. Give each one a job. Crew ' + S.autos.length + '/' + cap + (E.isPro(S) ? " (includes 2 Pro slots)" : "") + '.</p>' +
    '<div class="row wrap"><button type="button" class="btn primary" id="hireBtn"' + (S.autos.length >= cap || S.cogs < cost ? " disabled" : "") + '>Hire helper · ' + fmt(cost) + '</button></div>' +
    '<ul class="small-txt muted">' + E.JOBS.map(j => '<li><b>' + j.name + ':</b> ' + j.desc + '</li>').join("") + '</ul></div>';
  S.autos.forEach((a, idx) => {
    h += '<div class="auto"><span class="who">🤖 Helper ' + (idx + 1) + '</span><select data-job="' + idx + '" aria-label="Job for helper ' + (idx + 1) + '">' +
      E.JOBS.map(j => '<option value="' + j.id + '"' + (a.job === j.id ? " selected" : "") + '>' + j.name + '</option>').join("") + '</select>';
    if (a.job === "station") {
      h += '<select data-station-for="' + idx + '" aria-label="Station for helper ' + (idx + 1) + '">' + E.STATIONS.map((st, i) => '<option value="' + i + '"' + (a.station === i ? " selected" : "") + '>' + esc(st.name) + ' (' + S.stations[i] + ')</option>').join("") + '</select>';
    }
    h += '</div>';
  });
  if (!S.autos.length) h += '<p class="muted">No helpers yet. Hire one when you can afford it.</p>';
  return h;
}

function renderTown() {
  E.refreshCommissions(S);
  let h = '<div class="card"><h3>Clock Tower Commissions</h3><p>Townsfolk order work from your workshop. Finish a commission to earn <b>Chimes</b>, then spend Chimes on town projects that last through every prestige. Chimes: <b>' + fmt(S.chimes) + '</b> · completed: ' + S.commDone + '</p></div>';
  S.commissions.forEach((c, i) => {
    const p = Math.max(0, E.commissionProgress(S, c));
    const pct = Math.min(100, Math.floor(100 * p / c.goal));
    const done = p >= c.goal;
      h += '<div class="card"><div class="row"><b>' + esc(c.name) + '</b></div>' +
      '<p>' + esc(c.text) + ': ' + fmt(Math.min(p, c.goal)) + ' / ' + fmt(c.goal) + '</p><div class="progress"><div style="width:' + pct + '%"></div></div>' +
      '<div class="row wrap"><button type="button" class="btn small primary" data-claim="' + i + '"' + (done ? "" : " disabled") + '>Claim</button><button type="button" class="btn small" data-reroll="' + i + '">Swap order</button></div></div>';
  });
  h += '<div class="card"><h3>Town Projects</h3></div>';
  for (const p of E.PROJECTS) {
    const l = S.projects[p.id] || 0;
    const c = Math.ceil(p.cost * Math.pow(p.growth || 1, l));
    h += '<div class="item"><div class="ico">🏘️</div><div class="info"><div class="name">' + esc(p.name) + ' <span class="cnt">' + l + '/' + p.max + '</span></div><div class="desc">' + esc(p.desc) + '</div></div>' +
      '<button type="button" class="buy" data-project="' + p.id + '"' + (l >= p.max || S.chimes < c ? " disabled" : "") + '>' + (l >= p.max ? "Built" : "Build") + '<small>' + (l >= p.max ? "" : fmt(c) + " chimes") + '</small></button></div>';
  }
  return h;
}

function shopList(defs, levels, currency, attr, curName) {
  let h = "";
  for (const d of defs) {
    const l = levels[d.id] || 0;
    const c = Math.ceil(d.cost * Math.pow(d.growth || 1, l));
    const maxed = l >= d.max;
    const maxLabel = d.max >= 1e6 ? "" : "/" + d.max;
    h += '<div class="item"><div class="ico">📜</div><div class="info"><div class="name">' + esc(d.name) + ' <span class="cnt">' + l + maxLabel + '</span></div><div class="desc">' + esc(d.desc) + '</div></div>' +
      '<button type="button" class="buy" ' + attr + '="' + d.id + '"' + (maxed || currency < c ? " disabled" : "") + '>' + (maxed ? "Maxed" : "Buy") + '<small>' + (maxed ? "" : fmt(c) + " " + curName) + '</small></button></div>';
  }
  return h;
}

function renderPrestige() {
  const bg = E.bpGain(S);
  const mg = E.msGain(S);
  let h = '<div class="card"><h3>Strike the Hour</h3><p>Let the clock strike and start the workshop again. You earn <b>Blueprints</b> from the cogs earned this run, and Blueprints give a permanent bonus (+6% × √total) and buy lasting plans.</p>' +
    '<p>This run: ' + fmt(S.runCogs) + ' cogs · Blueprints on strike: <b>' + fmt(bg) + '</b> · Blueprints: <b>' + fmt(S.bp) + '</b> (total ' + fmt(S.bpTotal) + ') · strikes: ' + S.strikes + '</p>' +
    (bg < 1 ? '<p>Needs ' + fmt(E.STRIKE_AT) + ' cogs earned this run.</p>' : "") +
    '<button type="button" class="btn primary" id="strikeBtn"' + (bg >= 1 ? "" : " disabled") + '>Strike the Hour (+' + fmt(bg) + ')</button></div>';
  h += '<div class="card"><h3>Blueprint Plans</h3></div>' + shopList(E.BP_UPGRADES, S.bpUp, S.bp, "data-bp", "BP");
  if (S.flags.rebuild) {
    h += '<div class="card"><h3>Rebuild the Tower</h3><p>A deeper reset: Blueprints and Blueprint plans are cleared too (unless you own Foundation Stone). You earn <b>Master Springs</b>, which give a permanent bonus and buy master upgrades.</p>' +
      '<p>Master Springs on rebuild: <b>' + fmt(mg) + '</b> · Master Springs: <b>' + fmt(S.ms) + '</b> · rebuilds: ' + S.rebuilds + '</p>' +
      (mg < 1 ? '<p>Needs 150 Blueprints earned in total.</p>' : "") +
      '<button type="button" class="btn primary" id="rebuildBtn"' + (mg >= 1 ? "" : " disabled") + '>Rebuild the Tower (+' + fmt(mg) + ')</button></div>';
    h += '<div class="card"><h3>Master Workshop</h3></div>' + shopList(E.MS_UPGRADES, S.msUp, S.ms, "data-ms", "MS");
  }
  return h;
}

function renderAwards() {
  const got = Object.keys(S.ach).length;
  let h = '<div class="card"><h3>Achievements</h3><p>' + got + ' / ' + E.ACHIEVEMENTS.length + ' · each achievement gives +1% to all stations.</p>' +
    '<p class="small-txt">Lifetime cogs: ' + fmt(S.lifeCogs) + ' · winds: ' + fmt(S.stats.winds) + ' · time in workshop: ' + E.formatTime(S.stats.playTime) + '</p></div><div class="awards">';
  for (const a of E.ACHIEVEMENTS) {
    const g = !!S.ach[a.id];
    h += '<div class="award ' + (g ? "got" : "locked") + '"><b>' + (g ? "🏅 " : "🔒 ") + esc(a.name) + '</b>' + esc(a.desc) + '</div>';
  }
  return h + "</div>";
}

let panelDirty = true;
function renderPanel(force) {
  const p = $("#panel");
  // Don't rebuild while a select is open/focused
  if (!force && document.activeElement && p.contains(document.activeElement) && document.activeElement.tagName === "SELECT") return;
  const scrollKeep = null;
  let h = "";
  if (tab === "stations") h = renderStations();
  else if (tab === "upgrades") h = renderUpgrades();
  else if (tab === "train") h = renderTrain();
  else if (tab === "helpers") h = renderHelpers();
  else if (tab === "town") h = renderTown();
  else if (tab === "prestige") h = renderPrestige();
  else if (tab === "awards") h = renderAwards();
  p.innerHTML = h;
  panelDirty = false;
}

/* ---------- actions ---------- */
function floatText(txt, x, y) {
  if (S.settings.reducedMotion) return;
  const layer = $("#floatLayer");
  const el = document.createElement("span");
  el.className = "float";
  el.textContent = txt;
  el.style.left = x + "px"; el.style.top = y + "px";
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
function doWind(ev) {
  const v = E.wind(S);
  Sfx.wind();
  const btn = $("#windBtn");
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 90);
  const stage = $("#stage").getBoundingClientRect();
  const x = ev && ev.clientX ? ev.clientX - stage.left : 40;
  const y = ev && ev.clientY ? ev.clientY - stage.top - 10 : stage.height - 60;
  floatText("+" + fmt(v), Math.min(x, stage.width - 60), Math.max(10, y));
  afterAction();
}
function afterAction() {
  E.updateFlags(S);
  const fresh = E.checkAchievements(S);
  if (fresh.length) { Sfx.award(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : ""), 2200); }
  renderHeader();
  renderPanel(true);
}

function confirmBox(title, text, onYes) {
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = text;
  const d = $("#confirmDialog");
  const yes = $("#confirmYes"), no = $("#confirmNo");
  const close = () => { d.close(); yes.onclick = null; no.onclick = null; };
  yes.onclick = () => { close(); onYes(); };
  no.onclick = close;
  d.showModal();
}

/* ---------- events ---------- */
function bind() {
  const windBtn = $("#windBtn");
  windBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); doWind(e); });
  windBtn.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); doWind(null); } });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "w" || e.key === "W") && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.querySelector("dialog[open]")) doWind(null);
  });

  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest(".tab"); if (!b) return;
    tab = b.dataset.tab; renderHeader(); renderPanel(true);
  });

  $("#panel").addEventListener("click", (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.buy) { S.settings.buy = t.dataset.buy === "max" ? "max" : +t.dataset.buy; renderPanel(true); return; }
    if (t.dataset.station != null) { const n = E.buyStation(S, +t.dataset.station, S.settings.buy); if (n) Sfx.buy(); else Sfx.nope(); afterAction(); return; }
    if (t.dataset.upgrade) { if (E.buyUpgrade(S, t.dataset.upgrade)) Sfx.buy(); afterAction(); return; }
    if (t.dataset.slot != null) { selectedSlot = +t.dataset.slot; renderPanel(true); return; }
    if (t.dataset.gear != null) { if (E.makeGear(S, +t.dataset.gear, selectedSlot)) { Sfx.buy(); } afterAction(); return; }
    if (t.dataset.move) { const to = selectedSlot + (+t.dataset.move); E.moveGear(S, selectedSlot, to); selectedSlot = to; Sfx.tick(); afterAction(); return; }
    if (t.dataset.clearslot) { E.clearSlot(S, selectedSlot); afterAction(); return; }
    if (t.id === "hireBtn") { if (E.hireAuto(S)) Sfx.buy(); afterAction(); return; }
    if (t.dataset.claim != null) { const r = E.claimCommission(S, +t.dataset.claim); if (r) { Sfx.award(); toast("🔔 Commission complete: +" + r + " chimes"); maybeInvite("A commission is done"); } afterAction(); return; }
    if (t.dataset.reroll != null) { E.rerollCommission(S, +t.dataset.reroll); afterAction(); return; }
    if (t.dataset.project) { if (E.buyProject(S, t.dataset.project)) Sfx.buy(); afterAction(); return; }
    if (t.dataset.bp) { if (E.buyBp(S, t.dataset.bp)) Sfx.buy(); afterAction(); return; }
    if (t.dataset.ms) { if (E.buyMs(S, t.dataset.ms)) Sfx.buy(); afterAction(); return; }
    if (t.id === "strikeBtn") {
      const g = E.bpGain(S);
      confirmBox("Strike the Hour?", "Your cogs, stations, run upgrades, helpers and gear train (unless Locked Cabinet) reset. You gain " + fmt(g) + " Blueprints.", () => {
        const got = E.strikeHour(S); Sfx.prestige(); toast("🕛 The hour strikes: +" + fmt(got) + " Blueprints"); save(); maybeInvite("You struck the hour"); afterAction();
      });
      return;
    }
    if (t.id === "rebuildBtn") {
      const g = E.msGain(S);
      confirmBox("Rebuild the Tower?", "The workshop and your Blueprints reset. You gain " + fmt(g) + " Master Springs. Chimes and town projects stay.", () => {
        const got = E.rebuildTower(S); Sfx.prestige(); toast("🏗️ Tower rebuilt: +" + fmt(got) + " Master Springs"); save(); afterAction();
      });
      return;
    }
  });
  $("#panel").addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.job != null) { E.assignAuto(S, +t.dataset.job, t.value); t.blur(); afterAction(); }
    if (t.dataset.stationFor != null) { E.assignAuto(S, +t.dataset.stationFor, "station", +t.value); t.blur(); afterAction(); }
  });

  $$("[data-close]").forEach(b => b.addEventListener("click", () => $("#" + b.dataset.close).close()));
  $$("dialog").forEach(d => d.addEventListener("click", (e) => { if (e.target === d && d.id !== "offlineDialog") d.close(); }));

  // settings
  $("#btnSettings").addEventListener("click", () => { syncSettings(); $("#settingsDialog").showModal(); });
  $("#setSound").addEventListener("change", (e) => { S.settings.sound = e.target.checked; if (S.settings.sound) Sfx.tick(); save(); });
  $("#setMotion").addEventListener("change", (e) => { S.settings.reducedMotion = e.target.checked; applySettings(); save(); });
  $("#setNotation").addEventListener("change", (e) => { S.settings.notation = e.target.value; renderHeader(); renderPanel(true); save(); });
  $("#btnExport").addEventListener("click", () => { save(); $("#saveText").value = E.exportSave(S); $("#saveText").select(); toast("Save exported"); });
  $("#btnCopySave").addEventListener("click", async () => {
    const ta = $("#saveText"); if (!ta.value) ta.value = E.exportSave(S);
    try { await navigator.clipboard.writeText(ta.value); toast("Copied"); } catch (e) { ta.select(); try { document.execCommand("copy"); toast("Copied"); } catch (e2) { toast("Select the text and copy it"); } }
  });
  $("#btnImport").addEventListener("click", () => {
    const txt = $("#saveText").value.trim();
    if (!txt) { toast("Paste a save string into the box first"); return; }
    try {
      const n = E.importSave(txt);
      confirmBox("Import save?", "This replaces your current progress on this device.", () => { S = n; applySettings(); save(); afterAction(); toast("Save imported"); });
    } catch (e) { toast("That is not a valid Coghollow save"); }
  });
  $("#btnSaveNow").addEventListener("click", () => { save(); toast("Saved"); });
  $("#btnReset").addEventListener("click", () => {
    confirmBox("Reset all progress?", "Everything is erased, including Blueprints, Master Springs and Chimes. Export your save first if you want to keep it.", () => {
      S = E.newState(); S.tutorial = 0; applySettings(); save(); afterAction(); startTutorial();
    });
  });
  $("#btnPro").addEventListener("click", () => openPro());
  $("#adUpgrade").addEventListener("click", () => openPro("Remove the ad slot with Coghollow Pro."));
  $("#proClose").addEventListener("click", () => $("#proDialog").close());
  $("#planCta").addEventListener("click", () => { $("#proPreviewToggle").checked = true; setPro(true); });
  $("#proPreviewToggle").addEventListener("change", (e) => setPro(e.target.checked));
  {
    const native = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform()) || !!window.cordova;
    $("#restoreBtn").hidden = !native;
  }
  $("#restoreBtn").addEventListener("click", () => toast(E.isPro(S) ? "Pro preview is active in this web demo." : "No previous purchases found in this web demo."));
  $("#btnInvite").addEventListener("click", () => { $("#settingsDialog").close(); if (window.JonidgeInvite) window.JonidgeInvite.openModal(); });

  // boost
  $("#btnBoost").addEventListener("click", () => { updateBoostDialog(); $("#boostDialog").showModal(); });
  $("#btnWatchAd").addEventListener("click", startSimAd);
}

function openPro(reason) {
  const r = $("#proReason");
  if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true;
  $("#proPreviewToggle").checked = E.isPro(S);
  $("#proDialog").showModal();
}
function setPro(on) {
  S.proPreview = !!on;
  $("#proPreviewToggle").checked = !!on;
  renderThemes();
  applySettings();
  save(); afterAction();
  toast(on ? "Pro preview on (web demo, nothing billed)" : "Pro preview off");
}

let adTimer = null;
function updateBoostDialog() {
  const left = S.boostUntil - Date.now();
  $("#boostStatus").textContent = left > 0 ? "Boost active: " + E.formatTime(left / 1000) + " left. Watching again adds 4 more minutes." : "";
  $("#simAdScreen").textContent = "No real ad is loaded in this web preview.";
  $("#btnWatchAd").disabled = false;
}
function startSimAd() {
  const btn = $("#btnWatchAd");
  btn.disabled = true;
  let n = 5;
  $("#simAdScreen").textContent = "Simulated ad playing… " + n;
  clearInterval(adTimer);
  adTimer = setInterval(() => {
    n--;
    if (n > 0) { $("#simAdScreen").textContent = "Simulated ad playing… " + n; return; }
    clearInterval(adTimer);
    S.boostUntil = Math.max(Date.now(), S.boostUntil) + 4 * 60 * 1000;
    S.stats.boosts++;
    $("#simAdScreen").textContent = "Thanks! 2× boost active for 4 minutes.";
    btn.disabled = false;
    Sfx.award();
    afterAction();
    updateBoostDialog();
    save();
  }, 1000);
}

/* ---------- themes ---------- */
const THEMES = [
  { id: "walnut", name: "Walnut & Brass" },
  { id: "verdigris", name: "Friend's Verdigris", friend: true },
  { id: "indigo", name: "Indigo Clockhouse", friend: true },
  { id: "amber", name: "Honey Amber Workshop", friend: true },
  { id: "midnight", name: "Midnight Enamel", pro: true },
  { id: "rosecopper", name: "Rose Copper", pro: true }
];
function friendUnlocked() {
  try { return !!(window.JonidgeInvite && window.JonidgeInvite.isFriendPackUnlocked && window.JonidgeInvite.isFriendPackUnlocked("coghollow")); } catch (e) { return false; }
}
function renderThemes() {
  const row = $("#themeRow");
  row.innerHTML = THEMES.map(t => {
    const locked = (t.pro && !E.isPro(S)) || (t.friend && !friendUnlocked() && !S.cosmetics.friend);
    return '<button type="button" class="theme-btn' + (S.cosmetics.theme === t.id ? " active" : "") + '" data-theme="' + t.id + '">' + (locked ? "🔒 " : "") + t.name + (t.pro ? " · Pro" : t.friend ? " · Friend Pack" : "") + "</button>";
  }).join("");
  $$(".theme-btn", row).forEach(b => b.addEventListener("click", () => {
    const t = THEMES.find(x => x.id === b.dataset.theme);
    if (t.pro && !E.isPro(S)) { $("#settingsDialog").close(); openPro(t.name + " is a Pro look."); return; }
    if (t.friend && !friendUnlocked() && !S.cosmetics.friend) { toast("Unlock the Friend Pack by inviting a friend"); return; }
    S.cosmetics.theme = t.id; applySettings(); renderThemes(); save();
  }));
}
function applySettings() {
  document.body.classList.toggle("reduced", !!S.settings.reducedMotion || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches && !S._motionChosen));
  if (S.settings.reducedMotion) document.body.classList.add("reduced");
  document.body.classList.remove("theme-verdigris", "theme-indigo", "theme-amber", "theme-midnight", "theme-rosecopper");
  let th = S.cosmetics.theme;
  if ((th === "verdigris" || th === "indigo" || th === "amber") && !friendUnlocked() && !S.cosmetics.friend) th = "walnut";
  if ((th === "midnight" || th === "rosecopper") && !E.isPro(S)) th = "walnut";
  if (th && th !== "walnut") document.body.classList.add("theme-" + th);
}
function syncSettings() {
  $("#setSound").checked = !!S.settings.sound;
  $("#setMotion").checked = !!S.settings.reducedMotion;
  $("#setNotation").value = S.settings.notation;
  renderThemes();
}

/* ---------- tutorial ---------- */
const TUT = [
  { title: "Welcome to Coghollow", text: "You are a tinkerer with one mainspring. Tap Wind to wind the spring and make cogs." },
  { title: "Tension matters", text: "The spring slowly unwinds. When tension is high, your stations work faster. Keep winding, or later hire Winders to do it for you." },
  { title: "Build stations", text: "Spend cogs on Stations. Use ×1, ×10, ×100 or Max to buy several at once. Upgrades appear as you grow." },
  { title: "New ideas ahead", text: "Later you will unlock a Gear Train, wind-up Automatons, Clock Tower commissions and two prestige resets. Watch the Next bar for what comes next." }
];
let tutStep = 0;
function startTutorial() {
  if (S.tutorial >= TUT.length) return;
  tutStep = S.tutorial || 0;
  showTut();
}
function showTut() {
  const t = TUT[tutStep];
  $("#tutTitle").textContent = t.title;
  $("#tutText").textContent = t.text;
  $("#tutDots").innerHTML = TUT.map((_, i) => '<i class="' + (i === tutStep ? "on" : "") + '"></i>').join("");
  $("#tutNext").textContent = tutStep === TUT.length - 1 ? "Start tinkering" : "Next";
  $("#tutorial").hidden = false;
}
function bindTutorial() {
  $("#tutNext").addEventListener("click", () => {
    tutStep++;
    if (tutStep >= TUT.length) { $("#tutorial").hidden = true; S.tutorial = TUT.length; save(); }
    else { S.tutorial = tutStep; showTut(); }
  });
  $("#tutSkip").addEventListener("click", () => { $("#tutorial").hidden = true; S.tutorial = TUT.length; save(); });
}

/* ---------- invite / challenge ---------- */
function maybeInvite(reason) {
  try { if (window.JonidgeInvite && window.JonidgeInvite.maybePrompt) window.JonidgeInvite.maybePrompt(reason); } catch (e) {}
}
window.JonidgeAppShare = {
  friendPackItems: ["Friend's Verdigris look", "Indigo Clockhouse look", "Honey Amber Workshop look"],
  getSharePayload() {
    return { label: "Lifetime cogs: " + fmt(S.lifeCogs), data: { t: "cogs", v: Math.floor(S.lifeCogs) } };
  },
  applyChallenge(p) {
    if (!p || !p.data || p.data.t !== "cogs" || typeof p.data.v !== "number") return false;
    challenge = { target: p.data.v };
    const b = $("#challengeBanner");
    b.hidden = false;
    updateChallenge();
    return true;
  },
  onFriendPackUnlocked() { S.cosmetics.friend = true; renderThemes(); toast("Friend Pack unlocked: 3 clockwork workshop looks"); }
};
function updateChallenge() {
  if (!challenge) return;
  const b = $("#challengeBanner");
  const done = S.lifeCogs >= challenge.target;
  b.innerHTML = (done ? "✅ Challenge beaten! " : "🎯 Friend challenge: ") + "earn " + fmt(challenge.target) + " lifetime cogs · you: " + fmt(S.lifeCogs) + ' <button type="button" class="btn small" id="chalClose">✕</button>';
  $("#chalClose").onclick = () => { challenge = null; b.hidden = true; };
}

/* ---------- offline ---------- */
function handleOffline() {
  const now = Date.now();
  const away = (now - (S.lastSeen || now)) / 1000;
  if (away < 60) return;
  const r = E.applyOffline(S, away);
  if (!r) return;
  $("#offlineBody").innerHTML = "<p>You were away for <b>" + E.formatTime(r.away) + "</b>.</p>" +
    "<p>The workshop kept working for <b>" + E.formatTime(r.seconds) + "</b>" + (r.capped ? " (offline cap: " + E.offlineCapHours(S) + " h)" : "") + " at <b>" + Math.round(r.eff * 100) + "%</b> efficiency.</p>" +
    "<p>Cogs earned: <b>" + fmt(r.gained) + "</b></p>" +
    (r.capped && !E.isPro(S) ? '<p class="small-txt muted">Pro preview raises the offline cap to 12 hours.</p>' : "");
  $("#offlineDialog").showModal();
}

/* ---------- loop ---------- */
let last = performance.now();
let acc = 0, uiAcc = 0, saveAcc = 0, springAcc = 0;
function loop(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 5) dt = 5;
  if (dt > 0) E.tick(S, dt);
  uiAcc += dt; saveAcc += dt; springAcc += dt;
  if (uiAcc >= 0.2) {
    uiAcc = 0;
    E.updateFlags(S);
    const fresh = E.checkAchievements(S);
    if (fresh.length) { Sfx.award(); toast("🏅 " + fresh[0].name + (fresh.length > 1 ? " +" + (fresh.length - 1) + " more" : ""), 2200); panelDirty = true; }
    renderHeader();
    renderPanel(false);
    if (challenge) updateChallenge();
  }
  if (springAcc >= 0.25) { springAcc = 0; drawSpring(); }
  if (saveAcc >= 10) { saveAcc = 0; save(); }
  requestAnimationFrame(loop);
}

/* ---------- boot ---------- */
function boot() {
  load();
  buildScene();
  bind();
  bindTutorial();
  applySettings();
  $("#verLabel").textContent = E.VERSION;
  handleOffline();
  E.updateFlags(S);
  E.checkAchievements(S);
  renderHeader();
  renderPanel(true);
  drawSpring();
  startTutorial();
  if (friendUnlocked()) S.cosmetics.friend = true;
  last = performance.now();
  requestAnimationFrame(loop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    else { last = performance.now(); handleOffline(); }
  });
  window.addEventListener("pagehide", save);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  window.CoghollowDebug = { get state() { return S; }, E, save, setTab(t) { tab = t; renderHeader(); renderPanel(true); } };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
})();
