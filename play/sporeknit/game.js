/* Sporeknit — UI and game loop */
(function () {
"use strict";
const E = window.Sporeknit;
const SAVE_KEY = "sporeknit.save.v1";
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

let S = load() || E.fresh();
let selected = -2; // palette selection: -2 none, -1 erase, >=0 gen
let buyMode = S.settings.buy || 1;
let lastFrame = performance.now();
let saveTimer = 0;
let uiTimer = 0;
let toastTimer = 0;
let audioCtx = null;

/* ---------- persistence ---------- */
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return E.sanitize(JSON.parse(raw));
  } catch (e) { return null; }
}
function save() {
  try { S.lastSeen = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
function encodeSave() { return "SPK1." + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function decodeSave(str) {
  str = String(str || "").trim();
  if (str.startsWith("SPK1.")) str = str.slice(5);
  const json = decodeURIComponent(escape(atob(str)));
  const obj = JSON.parse(json);
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.gens)) throw new Error("bad save");
  return E.sanitize(obj);
}

/* ---------- sound ---------- */
function beep(freq, dur, type, vol) {
  if (!S.settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.value = vol || 0.05;
    o.connect(g); g.connect(audioCtx.destination);
    const t = audioCtx.currentTime;
    g.gain.setValueAtTime(vol || 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur);
  } catch (e) {}
}

/* ---------- helpers ---------- */
const fmt = n => E.fmt(n, S.settings.notation);
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
function openDialog(id) { const d = document.getElementById(id); if (d && !d.open) d.showModal(); }
function closeDialog(id) { const d = document.getElementById(id); if (d && d.open) d.close(); }
$$("[data-close]").forEach(b => b.addEventListener("click", () => closeDialog(b.dataset.close)));

/* ---------- hollow art ---------- */
function drawHollow() {
  const season = S.ms.seasons ? E.seasonIndex(S) : 0;
  const caps = ["#e26a4a", "#d98b4a", "#e0a23c", "#7fb7d8"][season];
  const moss = ["#4f9a52", "#5aa34e", "#6a9a48", "#4d8a78"][season];
  const glow = S.ms.seasons && season === 3 ? "#bff7ff" : "#b7f3d8";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 120">' +
    '<ellipse cx="75" cy="100" rx="66" ry="16" fill="' + moss + '"/>' +
    '<ellipse cx="40" cy="98" rx="26" ry="9" fill="#3c7d45"/>' +
    '<ellipse cx="112" cy="100" rx="22" ry="8" fill="#3a7444"/>' +
    '<path d="M68 98 C66 76 64 62 70 50 L82 50 C88 64 86 78 84 98 Z" fill="#f3e6c8"/>' +
    '<path d="M30 54 C34 22 118 22 122 54 C104 68 48 68 30 54 Z" fill="' + caps + '"/>' +
    '<circle cx="56" cy="46" r="5" fill="#fff4dc"/><circle cx="90" cy="40" r="6" fill="#fff4dc"/><circle cx="74" cy="52" r="3.5" fill="#fff4dc"/>' +
    '<path d="M22 90 C40 80 52 96 70 88 C90 80 104 96 128 84" stroke="' + glow + '" stroke-width="2.5" fill="none"/>' +
    '<circle cx="20" cy="36" r="3" fill="' + glow + '"/><circle cx="130" cy="30" r="2.5" fill="#ffe6a0"/><circle cx="124" cy="70" r="2.5" fill="' + glow + '"/>' +
    '</svg>';
  $("#hollowArt").style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
}

/* ---------- tap ---------- */
const hollow = $("#hollow");
function doTap(ev) {
  const amt = E.tap(S);
  beep(420 + Math.random() * 80, 0.08, "triangle", 0.04);
  if (S.settings.motion) floatText(ev, "+" + fmt(amt));
  if (S.tutorial === 1) advanceTutorial();
  renderTop();
}
hollow.addEventListener("pointerdown", (ev) => { ev.preventDefault(); doTap(ev); });
function floatText(ev, txt) {
  const stage = $("#stage");
  const r = stage.getBoundingClientRect();
  const el = document.createElement("span");
  el.className = "float";
  el.textContent = txt;
  const x = (ev && ev.clientX ? ev.clientX - r.left : r.width / 2) + (Math.random() * 20 - 10);
  const y = (ev && ev.clientY ? ev.clientY - r.top : r.height / 2);
  el.style.left = Math.max(4, Math.min(r.width - 40, x)) + "px";
  el.style.top = Math.max(4, y - 10) + "px";
  stage.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

/* ---------- lists ---------- */
function buyCount(i) {
  if (buyMode === "max") return Math.max(1, E.genMax(S, i));
  return buyMode;
}
function renderGens() {
  const list = $("#genList");
  const r = E.rates(S);
  let html = "";
  for (let i = 0; i < E.NG; i++) {
    const g = E.GENS[i];
    if (!E.genUnlocked(S, i)) {
      if (i > 0 && !E.genUnlocked(S, i - 1)) break;
      html += '<div class="item locked"><span class="ico">❔</span><span><span class="nm">Something stirs…</span><span class="ds">Keep growing to discover the next colony.</span></span><span class="cost"></span></div>';
      break;
    }
    const n = buyCount(i);
    const cost = E.genCost(S, i, n);
    const afford = S.spores >= cost && (buyMode !== "max" || E.genMax(S, i) > 0);
    const label = buyMode === "max" ? "×" + E.genMax(S, i) : "×" + n;
    html += '<button type="button" class="item' + (afford ? "" : " cant") + '" data-gen="' + i + '">' +
      '<span class="ico">' + g.icon + '</span>' +
      '<span><span class="nm">' + g.name + ' <small class="muted">· ' + S.gens[i] + '</small></span><span class="ds">' + fmt(r.per[i]) + '/s · ' + g.desc + '</span></span>' +
      '<span class="cost">' + fmt(cost) + '<small>' + label + '</small></span></button>';
  }
  if (list.dataset.html !== html) { list.innerHTML = html; list.dataset.html = html; }
}
$("#genList").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-gen]"); if (!b) return;
  const i = +b.dataset.gen;
  const mode = buyMode;
  const got = E.buyGen(S, i, mode);
  if (got) { beep(560, 0.1, "sine", 0.05); toast(E.GENS[i].name + " +" + got); if (S.tutorial === 2) advanceTutorial(); }
  else toast("Not enough spores yet.");
  renderAll();
});

function renderUps() {
  const list = $("#upList");
  const items = E.UPGRADES.filter(u => !E.has(S, u.id) && E.upAvailable(S, u)).sort((a, b) => a.cost - b.cost);
  let html = "";
  if (!items.length) html = '<p class="muted">No upgrades available right now. Keep growing!</p>';
  for (const u of items.slice(0, 40)) {
    const afford = S.spores >= u.cost;
    html += '<button type="button" class="item up' + (afford ? "" : " cant") + '" data-up="' + u.id + '"><span><span class="nm">' + u.name + '</span><span class="ds">' + u.desc + '</span></span><span class="cost">' + fmt(u.cost) + '</span></button>';
  }
  const owned = E.UPGRADES.filter(u => E.has(S, u.id));
  if (owned.length) html += '<p class="muted small">Owned this run: ' + owned.length + ' · ' + owned.map(u => u.name).join(", ") + '</p>';
  if (list.dataset.html !== html) { list.innerHTML = html; list.dataset.html = html; }
}
$("#upList").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-up]"); if (!b) return;
  if (E.buyUp(S, b.dataset.up)) { beep(660, 0.12, "sine", 0.05); toast("Upgrade grown!"); }
  else toast("Not enough spores yet.");
  renderAll();
});

/* ---------- grove / prestige ---------- */
function renderGrove() {
  const fruitUnlocked = S.ms.fruit || S.fruitings > 0 || E.pendingRings(S) >= 1;
  $("#tabGroveBtn").hidden = !(fruitUnlocked || S.roots > 0);
  if (tab !== "grove") $("#grovePanel").hidden = true;
  if ($("#tabGroveBtn").hidden) return;
  const pr = E.pendingRings(S);
  const fc = $("#fruitCard");
  fc.innerHTML = '<div class="fruit"><h2>🍂 The Great Fruiting</h2>' +
    '<p>Let the grove fruit to start anew and gain <b>Amber Rings</b>. Each ring gives +10% spores, and rings buy lasting upgrades.</p>' +
    '<p>This run has earned <b>' + fmt(S.runSpores) + '</b> spores. Fruiting now gives <b>' + fmt(pr) + '</b> Amber Rings.</p>' +
    '<p class="muted small">You hold ' + fmt(S.rings) + ' Amber Rings · Fruitings: ' + S.fruitings + '. Colonies, spores, dew and spore upgrades reset. Milestones, achievements, rings and roots stay.</p>' +
    '<button type="button" class="btn primary" id="fruitBtn"' + (pr >= 1 ? "" : " disabled") + '>Fruit for ' + fmt(pr) + ' Amber Rings</button></div>';
  const rl = $("#ringList");
  const showRings = S.fruitings > 0 || S.rings > 0;
  $("#ringShopTitle").hidden = !showRings;
  rl.innerHTML = !showRings ? "" : E.RING_UPS.map(u => {
    const lv = S.ringLv[u.id] || 0, maxed = lv >= u.max, c = E.ringCost(S, u);
    return '<button type="button" class="item up' + (!maxed && S.rings >= c ? "" : " cant") + '" data-ring="' + u.id + '"' + (maxed ? " disabled" : "") + '><span><span class="nm">' + u.name + ' <small class="muted">Lv ' + lv + '/' + u.max + '</small></span><span class="ds">' + u.desc + '</span></span><span class="cost">' + (maxed ? "Max" : c + " ◯") + '</span></button>';
  }).join("");

  const rootsOpen = S.ms.roots || S.roots > 0;
  const rc = $("#rootCard");
  rc.hidden = !rootsOpen;
  if (rootsOpen) {
    const ph = E.pendingHearts(S);
    rc.innerHTML = '<div class="fruit"><h2>🌰 Deep Roots</h2>' +
      '<p>Sink your Amber Rings into the Deep Roots to gain <b>Heartseeds</b>, which buy permanent perks.</p>' +
      '<p>Rings gathered since the last Deep Roots: <b>' + fmt(S.ringBank || 0) + '</b>. Going deep now gives <b>' + fmt(ph) + '</b> Heartseeds.</p>' +
      '<p class="muted small">Heartseeds: ' + fmt(S.hearts) + ' · Deep Roots reached: ' + S.roots + '. Amber Rings, ring upgrades and the current run reset.</p>' +
      '<button type="button" class="btn primary" id="rootBtn"' + (ph >= 1 ? "" : " disabled") + '>Go deep for ' + fmt(ph) + ' Heartseeds</button></div>';
  }
  const showRoots = S.roots > 0 || S.hearts > 0;
  $("#rootShopTitle").hidden = !showRoots;
  $("#rootList").innerHTML = !showRoots ? "" : E.ROOT_PERKS.map(p => {
    const lv = S.rootLv[p.id] || 0, maxed = lv >= p.max, c = E.rootCost(S, p);
    return '<button type="button" class="item up' + (!maxed && S.hearts >= c ? "" : " cant") + '" data-root="' + p.id + '"' + (maxed ? " disabled" : "") + '><span><span class="nm">' + p.name + ' <small class="muted">Lv ' + lv + '/' + p.max + '</small></span><span class="ds">' + p.desc + '</span></span><span class="cost">' + (maxed ? "Max" : c + " ❤") + '</span></button>';
  }).join("");
}
$("#grovePanel").addEventListener("click", () => {});
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("button"); if (!t) return;
  if (t.id === "fruitBtn") {
    const pr = E.pendingRings(S);
    if (pr < 1) return;
    confirmBox("The Great Fruiting", "Fruit now for " + fmt(pr) + " Amber Rings? The current run resets, but milestones and achievements stay.", "Fruit", () => {
      const g = E.fruit(S); beep(300, 0.4, "sine", 0.06); toast("The grove fruits: +" + fmt(g) + " Amber Rings"); save(); renderAll();
      maybeInvite("Your grove just fruited");
    });
  } else if (t.id === "rootBtn") {
    const ph = E.pendingHearts(S);
    if (ph < 1) return;
    confirmBox("Deep Roots", "Go deep for " + fmt(ph) + " Heartseeds? Amber Rings and ring upgrades reset.", "Go deep", () => {
      const g = E.deepRoots(S); toast("Deep Roots: +" + fmt(g) + " Heartseeds"); save(); renderAll();
    });
  } else if (t.dataset.ring) {
    if (E.buyRing(S, t.dataset.ring)) beep(720, 0.1); else toast("Not enough Amber Rings.");
    renderAll();
  } else if (t.dataset.root) {
    if (E.buyRoot(S, t.dataset.root)) beep(760, 0.1); else toast("Not enough Heartseeds.");
    renderAll();
  }
});
function confirmBox(title, text, okLabel, fn) {
  $("#infoTitle").textContent = title;
  $("#infoBody").innerHTML = "<p>" + text + "</p>";
  $("#infoFoot").innerHTML = '<button type="button" class="btn ghost" data-close="infoDialog">Cancel</button><button type="button" class="btn primary" id="infoOk">' + okLabel + "</button>";
  $("#infoFoot").querySelector("[data-close]").onclick = () => closeDialog("infoDialog");
  $("#infoOk").onclick = () => { closeDialog("infoDialog"); fn(); };
  openDialog("infoDialog");
}

/* ---------- journal ---------- */
function renderJournal() {
  $("#milestoneCard").innerHTML = "<h2>Milestones</h2>" + E.MILESTONES.map(m => '<div class="ms ' + (S.ms[m.id] ? "done" : "todo") + '"><b>' + (S.ms[m.id] ? "✓ " : "○ ") + m.name + '</b><div class="muted">' + m.desc + "</div></div>").join("");
  $("#achCard").innerHTML = "<h2>Achievements · " + S.ach.length + "/" + E.ACH.length + '</h2><p class="muted small">Each achievement gives +1% spores.</p><div class="ach-grid">' +
    E.ACH.map(a => { const d = S.ach.indexOf(a.id) >= 0; return '<div class="ach' + (d ? " done" : "") + '"><span>' + (d ? "🏅" : "·") + '</span><span><b>' + a.name + '</b><div class="ds">' + a.desc + "</div></span></div>"; }).join("") + "</div>";
  const r = E.rates(S);
  $("#statsCard").innerHTML = "<h2>Grove notes</h2>" +
    '<p class="small">Time in the grove: ' + E.fmtTime(S.playTime) + "<br>Taps: " + fmt(S.taps) + "<br>Lifetime spores: " + fmt(S.lifeSpores) +
    "<br>Showers called: " + S.rains + "<br>Season changes: " + S.seasonChanges + "<br>Best spores/s: " + fmt(S.stats.bestSps || 0) +
    "<br>Offline cap: " + E.fmtTime(E.offlineCap(S)) + " at " + Math.round(E.offlineEff(S) * 100) + "% efficiency<br>Current output: " + fmt(r.sps) + "/s</p>";
}

/* ---------- network ---------- */
function renderNetwork() {
  const card = $("#networkCard");
  card.hidden = !S.ms.grid;
  if (card.hidden) return;
  const n = E.gridSize(S);
  $("#netSize").textContent = n + "×" + n;
  const pal = $("#palette");
  let ph = '<button type="button" class="pal erase' + (selected === -1 ? " sel" : "") + '" data-pal="-1" aria-label="Clear plot">✖</button>';
  for (let i = 0; i < E.NG; i++) if (S.gens[i] > 0) ph += '<button type="button" class="pal' + (selected === i ? " sel" : "") + '" data-pal="' + i + '" aria-label="' + E.GENS[i].name + '">' + E.GENS[i].icon + "</button>";
  if (pal.dataset.html !== ph) { pal.innerHTML = ph; pal.dataset.html = ph; }
  const grid = $("#grid");
  grid.style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
  let gh = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const idx = y * 5 + x, g = S.plots[idx];
    gh += '<button type="button" class="plot' + (g >= 0 ? " filled" : "") + '" data-plot="' + idx + '" aria-label="Plot ' + (y + 1) + "-" + (x + 1) + (g >= 0 ? ", " + E.GENS[g].name : ", empty") + '">' + (g >= 0 ? E.GENS[g].icon : "") + "</button>";
  }
  if (grid.dataset.html !== gh) { grid.innerHTML = gh; grid.dataset.html = gh; }
  const nb = E.networkBonus(S);
  const parts = [];
  for (let i = 0; i < E.NG; i++) if (nb.mult[i] > 1.001) parts.push(E.GENS[i].icon + " ×" + nb.mult[i].toFixed(2));
  $("#netBonus").textContent = parts.length ? "Network bonus: " + parts.join("  ") : "Place colonies to gain neighbour bonuses.";
}
$("#palette").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-pal]"); if (!b) return;
  selected = +b.dataset.pal; renderNetwork();
});
$("#grid").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-plot]"); if (!b) return;
  const idx = +b.dataset.plot;
  if (selected === -2) {
    // cycle: if empty, place first owned; if filled, clear
    if (S.plots[idx] >= 0) E.place(S, idx, -1);
    else { const first = S.gens.findIndex(n => n > 0); if (first >= 0) E.place(S, idx, first); }
  } else if (selected === -1) E.place(S, idx, -1);
  else E.place(S, idx, selected);
  beep(500, 0.06, "triangle", 0.03);
  renderNetwork(); renderTop();
});
$("#weaveBtn").addEventListener("click", () => { E.autoWeave(S); toast("The threads weave themselves."); renderAll(); });
$("#clearNetBtn").addEventListener("click", () => { S.plots = new Array(25).fill(-1); renderAll(); });

/* ---------- top ---------- */
function renderTop() {
  const r = E.rates(S);
  if (r.sps > (S.stats.bestSps || 0)) S.stats.bestSps = r.sps;
  $("#sporeCount").textContent = fmt(S.spores);
  $("#spsCount").textContent = fmt(r.sps) + "/s";
  const dew = $("#dewCount");
  dew.hidden = !S.ms.dew;
  if (S.ms.dew) dew.textContent = "💧 " + fmt(S.dew) + " dew";
  const rc = $("#ringCount");
  rc.hidden = !(S.fruitings > 0 || S.rings > 0);
  if (!rc.hidden) rc.textContent = "◯ " + fmt(S.rings) + " rings";
  const hc = $("#heartCount");
  hc.hidden = !(S.roots > 0 || S.hearts > 0);
  if (!hc.hidden) hc.textContent = "❤ " + fmt(S.hearts);
  $("#tapGain").textContent = "+" + fmt(r.tapValue);
  const sc = $("#seasonChip");
  sc.hidden = !S.ms.seasons;
  if (S.ms.seasons) {
    const si = E.seasonIndex(S), se = E.SEASONS[si];
    const left = E.SEASON_LEN * (1 - E.seasonProgress(S));
    sc.textContent = se.icon + " " + se.name + " · " + Math.ceil(left) + "s";
    sc.title = se.text;
  }
  const rb = $("#rainBtn");
  rb.hidden = !S.ms.rain;
  if (S.ms.rain) {
    if (S.shower > 0) { rb.innerHTML = "🌧 Shower · " + Math.ceil(S.shower) + "s"; rb.classList.remove("ready"); }
    else { rb.innerHTML = "☁ Clouds <span>" + Math.floor(S.cloud * 100) + "%</span>" + (S.cloud >= 1 ? " · Call rain" : ""); rb.classList.toggle("ready", S.cloud >= 1); }
  }
  const bc = $("#boostChip");
  bc.hidden = !(S.boost > 0);
  if (S.boost > 0) bc.textContent = "2× boost · " + E.fmtTime(S.boost);
}
$("#rainBtn").addEventListener("click", () => {
  if (E.callRain(S)) { beep(220, 0.5, "sine", 0.05); toast("Rain patters on the grove. Growth surges!"); }
  else if (S.shower > 0) toast("It is already raining.");
  else toast("Clouds are still gathering.");
  renderTop();
});

/* ---------- tabs ---------- */
let tab = "grow";
$("#tabs").addEventListener("click", (ev) => {
  const b = ev.target.closest(".tab"); if (!b) return;
  tab = b.dataset.tab;
  $$(".tab").forEach(x => x.classList.toggle("active", x === b));
  $("#tabGrow").hidden = tab !== "grow";
  $("#tabUpgrades").hidden = tab !== "upgrades";
  $("#grovePanel").hidden = tab !== "grove";
  $("#tabJournal").hidden = tab !== "journal";
  $("#buyRow").hidden = tab !== "grow";
  renderAll();
});
$("#buyRow").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-buy]"); if (!b) return;
  buyMode = b.dataset.buy === "max" ? "max" : +b.dataset.buy;
  S.settings.buy = buyMode;
  $$("#buyRow [data-buy]").forEach(x => x.classList.toggle("active", x === b));
  renderGens();
});

/* ---------- settings ---------- */
$("#settingsBtn").addEventListener("click", () => { syncSettings(); openDialog("settingsDialog"); });
function syncSettings() {
  $("#setSound").checked = !!S.settings.sound;
  $("#setMotion").checked = !!S.settings.motion;
  $("#setNotation").value = S.settings.notation;
  $("#autoBuyRow").hidden = !E.has(S, "a1");
  $("#autoRainRow").hidden = !E.has(S, "a2");
  $("#setAutoBuy").checked = !!S.settings.autoBuy;
  $("#setAutoRain").checked = !!S.settings.autoRain;
  document.body.classList.toggle("reduced", !S.settings.motion);
}
$("#setSound").addEventListener("change", e => { S.settings.sound = e.target.checked; save(); });
$("#setMotion").addEventListener("change", e => { S.settings.motion = e.target.checked; syncSettings(); save(); });
$("#setNotation").addEventListener("change", e => { S.settings.notation = e.target.value; renderAll(); save(); });
$("#setAutoBuy").addEventListener("change", e => { S.settings.autoBuy = e.target.checked; save(); });
$("#setAutoRain").addEventListener("change", e => { S.settings.autoRain = e.target.checked; save(); });
$("#exportBtn").addEventListener("click", () => {
  const box = $("#saveBox");
  box.hidden = false; box.value = encodeSave(); box.select();
  try { navigator.clipboard && navigator.clipboard.writeText(box.value); } catch (e) {}
  toast("Save string ready. Copy it somewhere safe.");
  maybeInvite("Keep your grove safe");
});
$("#importBtn").addEventListener("click", () => {
  const box = $("#saveBox");
  if (box.hidden || box.readOnly) { box.hidden = false; box.readOnly = false; box.value = ""; box.placeholder = "Paste a Sporeknit save string, then tap Import save again."; box.focus(); return; }
  try {
    S = decodeSave(box.value);
    box.readOnly = true; box.hidden = true;
    save(); applyTheme(); syncSettings(); renderAll(); toast("Save imported.");
  } catch (e) { toast("That save string could not be read."); }
});
$("#resetBtn").addEventListener("click", () => {
  confirmBox("Reset all progress", "This deletes your Sporeknit progress on this device. Export first if you want to keep it.", "Reset", () => {
    S = E.fresh(); save(); renderAll(); toast("Progress reset.");
  });
});
$("#tutorialBtn").addEventListener("click", () => { closeDialog("settingsDialog"); startTutorial(); });

/* ---------- pro & ads ---------- */
const THEMES = [["", "Forest"], ["theme-dawn", "Dawn"], ["theme-moon", "Moonlit"], ["theme-amber", "Amber"]];
function applyTheme() {
  document.body.classList.remove("theme-dawn", "theme-moon", "theme-amber");
  if (S.pro && S.theme) document.body.classList.add(S.theme);
  $("#adSlot").hidden = !!S.pro;
}
function renderPro() {
  $("#proPreview").checked = !!S.pro;
  const row = $("#themeRow");
  row.hidden = !S.pro;
  row.innerHTML = THEMES.map(([c, n]) => '<button type="button" data-theme="' + c + '">' + n + "</button>").join("");
  $("#proCta").textContent = S.pro ? "Pro preview is on" : "Unlock Pro (preview)";
}
$("#proBtn").addEventListener("click", () => { closeDialog("settingsDialog"); renderPro(); openDialog("proDialog"); });
$("#adUpgrade").addEventListener("click", () => { renderPro(); openDialog("proDialog"); });
$("#proClose").addEventListener("click", () => closeDialog("proDialog"));
$("#proPreview").addEventListener("change", e => { S.pro = e.target.checked; applyTheme(); renderPro(); save(); toast(S.pro ? "Pro preview on (simulated)." : "Pro preview off."); });
$("#proCta").addEventListener("click", () => { S.pro = true; applyTheme(); renderPro(); save(); toast("Simulated unlock: nothing was charged."); });
$("#themeRow").addEventListener("click", e => { const b = e.target.closest("[data-theme]"); if (!b) return; S.theme = b.dataset.theme; applyTheme(); save(); });

let adInt = 0;
$("#rewardBtn").addEventListener("click", () => {
  openDialog("adDialog");
  let left = 3;
  $("#adClaim").disabled = true;
  $("#adTimer").textContent = "Simulated ad ends in " + left + "s";
  clearInterval(adInt);
  adInt = setInterval(() => {
    left--;
    if (left <= 0) { clearInterval(adInt); $("#adTimer").textContent = "Thanks for watching the simulated ad."; $("#adClaim").disabled = false; }
    else $("#adTimer").textContent = "Simulated ad ends in " + left + "s";
  }, 1000);
});
$("#adClaim").addEventListener("click", () => { S.boost = Math.max(S.boost, 0) + 180; closeDialog("adDialog"); toast("2× spores for 3 minutes."); renderTop(); });

/* ---------- tutorial ---------- */
const TUT = [
  "Welcome to Sporeknit. Tap the mossy hollow to puff out spores.",
  "Nice! Keep tapping, then open Grow and buy your first Puffball Tuft. Colonies make spores on their own.",
  "Colonies keep growing while you watch. Upgrades make them stronger. New parts of the grove unlock as you go: dew, the mycelium network, seasons and rain.",
  "Have a cozy time. Your grove saves itself, even while you are away later on."
];
function startTutorial() { S.tutorial = 1; showTut(); }
function showTut() {
  const t = $("#tutorial");
  if (S.tutorial < 1 || S.tutorial > TUT.length) { t.hidden = true; return; }
  t.hidden = false;
  $("#tutText").textContent = TUT[S.tutorial - 1];
  $("#tutNext").textContent = S.tutorial === TUT.length ? "Start" : "Next";
}
function advanceTutorial() { S.tutorial++; if (S.tutorial > TUT.length) S.tutorial = 0; showTut(); save(); }
$("#tutNext").addEventListener("click", advanceTutorial);
$("#tutSkip").addEventListener("click", () => { S.tutorial = 0; showTut(); save(); });

/* ---------- invite ---------- */
function friendUnlocked() {
  try { return localStorage.getItem("jonidge.invite.friendPack.sporeknit") === "1" || (window.JonidgeInvite && JonidgeInvite.isFriendPackUnlocked("sporeknit")); } catch (e) { return false; }
}
function syncFriend() { if (friendUnlocked() && !S.friend) { S.friend = true; toast("Friend Pack: +5% spores and the Fern Friend look."); }  document.body.classList.toggle("friend-cosmetics", !!S.friend); }
let lastInvitePrompt = 0;
function maybeInvite(reason) {
  if (!window.JonidgeInvite || !JonidgeInvite.maybePrompt) return;
  if (Date.now() - lastInvitePrompt < 60000) return;
  lastInvitePrompt = Date.now();
  try { JonidgeInvite.maybePrompt(reason); } catch (e) {}
}
window.JonidgeAppShare = {
  friendPackItems: ["Fern Friend tint", "Dewdrop sparkle", "Acorn badge"],
  getSharePayload: () => ({ label: "Grove challenge · " + fmt(S.lifeSpores) + " lifetime spores · " + S.fruitings + " fruitings", data: { life: Math.floor(S.lifeSpores), fruitings: S.fruitings, ach: S.ach.length } }),
  applyChallenge: (p) => {
    const d = p && p.data ? p.data : p;
    if (!d || typeof d !== "object") return false;
    const life = Number(d.life);
    if (!isFinite(life) || life < 0) return false;
    $("#infoTitle").textContent = "Friend challenge";
    $("#infoBody").innerHTML = "<p>A friend grew <b>" + fmt(life) + "</b> lifetime spores and fruited <b>" + (Number(d.fruitings) || 0) + "</b> times.</p><p>Your grove: <b>" + fmt(S.lifeSpores) + "</b> lifetime spores. " + (S.lifeSpores >= life ? "You are ahead. Lovely!" : "Keep growing to catch up!") + "</p><p class='muted small'>Your own save is not changed.</p>";
    $("#infoFoot").innerHTML = '<button type="button" class="btn primary" data-close="infoDialog">Back to the grove</button>';
    $("#infoFoot").querySelector("button").onclick = () => closeDialog("infoDialog");
    openDialog("infoDialog");
    return true;
  },
  onFriendPackUnlocked: () => { syncFriend(); }
};

/* ---------- offline ---------- */
function checkOffline() {
  const last = S.lastSeen || Date.now();
  const away = (Date.now() - last) / 1000;
  if (away < 60) return;
  const res = E.applyOffline(S, away);
  S.lastSeen = Date.now();
  save();
  if (!res || (!(res.spores > 0) && !(res.dew > 0))) return;
  $("#offlineBody").innerHTML = "<p>You were away for <b>" + E.fmtTime(res.seconds) + "</b>.</p>" +
    "<p>The grove gathered <b>" + fmt(res.spores) + "</b> spores" + (res.dew > 0 ? " and <b>" + fmt(res.dew) + "</b> dew" : "") + ".</p>" +
    "<p class='muted small'>Counted " + E.fmtTime(res.used) + " at " + Math.round(res.eff * 100) + "% efficiency." + (res.capped ? " Offline time is capped at " + E.fmtTime(E.offlineCap(S)) + "." : "") + "</p>";
  openDialog("offlineDialog");
}

/* ---------- milestones / achievements notices ---------- */
let knownMs = {};
function notices() {
  const newly = E.checkMilestones(S);
  for (const m of newly) if (knownMs[m.id] !== true) toast("Unlocked: " + m.name);
  for (const m of E.MILESTONES) knownMs[m.id] = !!S.ms[m.id];
  const ach = E.checkAch(S);
  if (ach.length) { toast("🏅 " + ach[0].name + (ach.length > 1 ? " +" + (ach.length - 1) : "")); beep(880, 0.15, "sine", 0.04); }
}

/* ---------- automation ---------- */
function automation(dt) {
  if (S.settings.autoBuy && E.has(S, "a1")) {
    for (let i = 0; i < E.NG; i++) {
      if (E.genUnlocked(S, i) && S.spores >= E.genCost(S, i, 1) * 3) E.buyGen(S, i, 1);
    }
  }
  if (S.pro && S.ms.grid) {
    S.proWeave = (S.proWeave || 0) + dt;
    if (S.proWeave >= 60) { S.proWeave = 0; E.autoWeave(S); }
  }
}

/* ---------- loop ---------- */
function renderAll() {
  renderTop();
  if (tab === "grow") renderGens();
  if (tab === "upgrades") renderUps();
  renderGrove();
  if (tab === "grove") $("#grovePanel").hidden = false;
  if (tab !== "grove" && $("#grovePanel").hidden === false && !(S.ms.fruit || S.fruitings > 0 || E.pendingRings(S) >= 1 || S.roots > 0)) $("#grovePanel").hidden = true;
  if (tab === "journal") renderJournal();
  renderNetwork();
  drawHollowMaybe();
}
let lastSeasonDrawn = -1;
function drawHollowMaybe() {
  const si = S.ms.seasons ? E.seasonIndex(S) : 0;
  if (si !== lastSeasonDrawn) { lastSeasonDrawn = si; drawHollow(); }
}

function frame(now) {
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (dt > 5) dt = 5;
  if (dt > 0) { E.tick(S, dt); automation(dt); }
  uiTimer += dt; saveTimer += dt;
  if (uiTimer >= 0.2) { uiTimer = 0; syncFriend(); notices(); renderAll(); }
  if (saveTimer >= 10) { saveTimer = 0; save(); }
  requestAnimationFrame(frame);
}

/* ---------- boot ---------- */
$$("#buyRow [data-buy]").forEach(x => x.classList.toggle("active", (buyMode === "max" ? "max" : String(buyMode)) === x.dataset.buy));
applyTheme();
syncSettings();
syncFriend();
for (const m of E.MILESTONES) knownMs[m.id] = !!S.ms[m.id];
checkOffline();
if (!S.tutorial && S.taps === 0 && S.lifeSpores === 0) startTutorial(); else showTut();
renderAll();
requestAnimationFrame(frame);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  else { lastFrame = performance.now(); checkOffline(); }
});
window.addEventListener("pagehide", save);
window.addEventListener("beforeunload", save);

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}

window.SporeknitDebug = { get state() { return S; }, save, renderAll, give(n) { S.spores += n; S.runSpores += n; S.lifeSpores += n; renderAll(); } };
})();
