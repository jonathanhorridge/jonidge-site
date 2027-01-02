/* Tidepolyp — UI, rendering, saving. Economy lives in engine.js (window.TP). */
(function () {
  "use strict";
  const TP = window.TP;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const SAVE_KEY = "tidepolyp.save.v1";
  const PRO_KEY = "tidepolyp.proPreview";

  // ------------------------------------------------------------- strings (i18n-ready)
  const STR = {
    title: "Tidepolyp",
    plankton: "plankton",
    locked: "Locked",
    saved: "Saved",
    exported: "Save copied",
    imported: "Save imported",
    importBad: "That doesn't look like a Tidepolyp save.",
    friendPack: "🎁 Friend Pack unlocked: 3 reef themes",
    boostDone: "Reef Boost active: 2× plankton for 4 minutes!",
    challengeIntro: "A friend shared their reef with you."
  };

  // ------------------------------------------------------------- state
  let S = null;
  let buyMode = 1;
  let activeTab = "colonies";
  let journalTab = "milestones";
  let proPreview = false;
  let friendPack = false;
  let lastFrame = performance.now();
  let saveTimer = 0;
  let uiTimer = 0;
  const isPro = () => proPreview || !!(S && S.pro);

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return TP.decode(raw);
    } catch (e) { console.warn("load failed", e); }
    return null;
  }
  function save() {
    if (!S) return;
    S.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, TP.encode(S)); } catch (e) { /* storage full or blocked */ }
  }

  // ------------------------------------------------------------- sound
  let actx = null;
  function tone(freq, dur, type, vol, slide) {
    if (!S || !S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, actx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, actx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.05, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  const sfx = {
    tap: () => tone(520 + Math.random() * 120, 0.08, "sine", 0.04, 760),
    buy: () => tone(380, 0.12, "triangle", 0.06, 620),
    up: () => { tone(600, 0.1, "triangle", 0.05, 900); setTimeout(() => tone(900, 0.14, "triangle", 0.05, 1200), 80); },
    surge: () => tone(220, 0.5, "sawtooth", 0.04, 660),
    ach: () => { tone(700, 0.1, "sine", 0.05); setTimeout(() => tone(1050, 0.18, "sine", 0.05), 100); },
    prestige: () => { tone(300, 0.6, "sine", 0.06, 900); setTimeout(() => tone(450, 0.6, "sine", 0.05, 1200), 200); }
  };

  // ------------------------------------------------------------- helpers
  const fmt = n => TP.fmt(n, S.settings.notation);
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  let toastT = 0;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2400);
  }
  const achQueue = [];
  let achShowing = false;
  function achPop(a) { toast("🏅 Achievement: " + a.name + " (+1% production)"); sfx.ach(); }
  function nextAch() {
    const a = achQueue.shift();
    if (!a) { achShowing = false; return; }
    achShowing = true;
    const el = $("#achPop"); el.innerHTML = "🏅 <b>Achievement:</b> " + esc(a.name); el.hidden = false;
    sfx.ach();
    setTimeout(() => { el.hidden = true; setTimeout(nextAch, 250); }, 2600);
  }
  function reduced() {
    if (!S) return false;
    if (S.settings.motion === "reduced") return true;
    if (S.settings.motion === "full") return false;
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function confirmBox(title, text, yesLabel) {
    return new Promise(resolve => {
      const d = $("#confirmDialog");
      $("#confirmTitle").textContent = title; $("#confirmText").textContent = text; $("#confirmYes").textContent = yesLabel || "Confirm";
      const done = v => { $("#confirmYes").onclick = null; $("#confirmNo").onclick = null; d.close(); resolve(v); };
      $("#confirmYes").onclick = () => done(true);
      $("#confirmNo").onclick = () => done(false);
      d.showModal();
    });
  }

  // ------------------------------------------------------------- icons (original inline SVG)
  const PAL = {
    polyp: ["#ffb36b", "#ff8a5c"], branch: ["#ff8fb1", "#e0608a"], boulder: ["#c9a36b", "#8f7040"], table: ["#f2c14e", "#c08f2a"],
    fan: ["#ff6f61", "#c9453c"], anemone: ["#c79bff", "#8a5fd1"], shrimp: ["#ff5e7e", "#d13b5c"], fish: ["#5fc9ff", "#2b8fd1"],
    sponge: ["#f4a259", "#c9772f"], urchin: ["#8d7bb5", "#5b4b80"], gorgon: ["#ff9ecb", "#d4659a"], clam: ["#7ad7c4", "#3fa38f"],
    glow: ["#6fffe9", "#2fc4b0"], lantern: ["#8fd3ff", "#4f9fd6"], jelly: ["#d7a8ff", "#9a6fe0"], vent: ["#ff9b54", "#b85a22"],
    tube: ["#ff7f7f", "#c94c4c"], bloom: ["#9dfff0", "#5fd1ff"]
  };
  function iconSVG(kind) {
    const [a, b] = PAL[kind] || PAL.polyp;
    let body = "";
    switch (kind) {
      case "polyp": body = '<ellipse cx="22" cy="32" rx="9" ry="8"/><path d="M15 28 Q10 16 14 12 M19 26 Q18 12 22 9 M25 26 Q27 12 31 10 M29 28 Q35 18 33 13" stroke="' + a + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>'; break;
      case "branch": body = '<path d="M22 40 V24 M22 30 L14 20 M22 26 L30 16 M14 20 L11 12 M14 20 L18 13 M30 16 L27 9 M30 16 L35 11" stroke="' + a + '" stroke-width="4" fill="none" stroke-linecap="round"/>'; break;
      case "boulder": body = '<path d="M8 36 Q8 16 22 15 Q36 16 36 36 Z"/><path d="M13 30 Q17 26 21 30 Q25 34 29 30 M15 23 Q19 20 23 23 Q27 26 31 23" stroke="' + b + '" stroke-width="1.6" fill="none"/>'; break;
      case "table": body = '<rect x="19" y="28" width="6" height="12" rx="2"/><ellipse cx="22" cy="26" rx="16" ry="6"/><ellipse cx="22" cy="24" rx="16" ry="5" fill="' + a + '"/>'; break;
      case "fan": body = '<path d="M22 40 L22 32"/><path d="M22 33 Q6 28 8 12 Q15 18 22 10 Q29 18 36 12 Q38 28 22 33Z"/><path d="M22 32 L12 15 M22 32 L22 12 M22 32 L32 15" stroke="' + b + '" stroke-width="1.2"/>'; break;
      case "anemone": body = '<ellipse cx="22" cy="35" rx="10" ry="5"/><path d="M14 33 Q8 22 12 14 M18 32 Q16 18 19 10 M22 32 Q23 16 26 9 M26 32 Q30 20 33 13 M29 33 Q36 25 35 18" stroke="' + a + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'; break;
      case "shrimp": body = '<path d="M10 26 Q18 14 30 20 Q36 24 32 30 Q24 34 16 30Z"/><path d="M30 20 L38 12 M31 22 L40 18" stroke="' + a + '" stroke-width="1.5"/><circle cx="28" cy="22" r="1.5" fill="#06263a"/>'; break;
      case "fish": body = '<ellipse cx="18" cy="20" rx="9" ry="5"/><path d="M26 20 L33 14 L33 26Z"/><ellipse cx="27" cy="31" rx="7" ry="4"/><path d="M33 31 L39 27 L39 35Z"/><circle cx="14" cy="19" r="1.3" fill="#06263a"/>'; break;
      case "sponge": body = '<path d="M12 40 L13 16 Q22 10 31 16 L32 40Z"/><ellipse cx="22" cy="16" rx="9" ry="4" fill="' + b + '"/><ellipse cx="22" cy="16" rx="5" ry="2" fill="#06263a"/>'; break;
      case "urchin": body = '<circle cx="22" cy="26" r="8"/><path d="M22 18 V6 M22 34 V42 M14 26 H4 M30 26 H40 M16 20 L8 12 M28 20 L36 12 M16 32 L8 40 M28 32 L36 40" stroke="' + a + '" stroke-width="2" stroke-linecap="round"/>'; break;
      case "gorgon": body = '<path d="M22 41 V30 M22 30 Q12 26 10 14 M22 30 Q32 26 34 14 M22 30 V12 M16 24 Q12 20 14 16 M28 24 Q32 20 30 16" stroke="' + a + '" stroke-width="3" fill="none" stroke-linecap="round"/>'; break;
      case "clam": body = '<path d="M6 32 Q22 8 38 32 Z"/><path d="M6 32 Q22 40 38 32Z" fill="' + b + '"/><path d="M12 30 L18 18 M22 30 V14 M32 30 L26 18" stroke="' + b + '" stroke-width="1.4"/>'; break;
      case "glow": body = '<circle cx="22" cy="24" r="14" fill="' + a + '" opacity=".25"/><circle cx="16" cy="28" r="5"/><circle cx="26" cy="22" r="6"/><circle cx="30" cy="32" r="4"/>'; break;
      case "lantern": body = '<ellipse cx="21" cy="24" rx="12" ry="6"/><path d="M32 24 L40 18 L40 30Z"/><circle cx="15" cy="26" r="1.8" fill="#eaffff"/><circle cx="21" cy="27" r="1.8" fill="#eaffff"/><circle cx="27" cy="26" r="1.8" fill="#eaffff"/>'; break;
      case "jelly": body = '<path d="M9 24 Q9 10 22 10 Q35 10 35 24 Z"/><path d="M13 25 Q12 33 15 39 M19 25 Q20 34 18 40 M25 25 Q24 34 27 40 M31 25 Q32 33 29 39" stroke="' + a + '" stroke-width="2" fill="none" stroke-linecap="round"/>'; break;
      case "vent": body = '<path d="M12 40 L16 20 H28 L32 40Z"/><path d="M18 18 Q14 12 19 8 Q16 4 21 2 M26 18 Q30 12 25 7" stroke="#cfeaf5" stroke-width="2" fill="none" opacity=".7"/>'; break;
      case "tube": body = '<rect x="12" y="22" width="5" height="18" rx="2"/><rect x="20" y="16" width="5" height="24" rx="2"/><rect x="28" y="24" width="5" height="16" rx="2"/><path d="M14 22 Q8 14 14 12 M22 16 Q28 8 22 6 M30 24 Q36 16 30 14" stroke="' + a + '" stroke-width="2.5" fill="none"/>'; break;
      case "bloom": body = '<circle cx="22" cy="24" r="16" fill="' + b + '" opacity=".25"/><path d="M22 8 L26 20 L38 24 L26 28 L22 40 L18 28 L6 24 L18 20Z"/>'; break;
      default: body = '<circle cx="22" cy="24" r="10"/>';
    }
    return '<svg viewBox="0 0 44 44" aria-hidden="true"><g fill="' + a + '">' + body + '</g></svg>';
  }
  const UP_ICON = id => id.startsWith("tap") ? "👆" : id.startsWith("p_") || id.startsWith("q_") ? "🪸" : id.startsWith("g") ? "🌊" : id.startsWith("syn") ? "🔗" : id.startsWith("t") && !id.startsWith("tap") ? "🌗" : id.startsWith("surge") ? "⚡" : id.startsWith("sy") ? "🤝" : id.startsWith("z") ? "🗺" : id.startsWith("b") ? "✨" : id.startsWith("o") ? "🌙" : id.startsWith("a") ? "⚙" : "✦";

  // ------------------------------------------------------------- rendering lists
  const genEls = {};
  function buildGenList() {
    const list = $("#genList"); list.innerHTML = "";
    let zone = -1;
    TP.GENS.forEach((g, i) => {
      if (g.zone !== zone) { zone = g.zone; const h = document.createElement("div"); h.className = "zone-head"; h.dataset.zone = zone; h.textContent = TP.ZONES[zone].name; list.appendChild(h); }
      const b = document.createElement("button");
      b.type = "button"; b.className = "item gen"; b.dataset.i = i;
      b.innerHTML = '<span class="ico">' + iconSVG(g.icon) + '</span><span class="body"><span class="name">' + esc(g.name) + ' <span class="cnt"></span></span><span class="desc">' + esc(g.desc) + '</span> <span class="meta"></span></span><span class="cost"><span class="c"></span><small class="n"></small></span>';
      b.addEventListener("click", () => {
        const n = TP.buyGen(S, i, buyMode === "max" ? "max" : buyMode);
        if (n > 0) { sfx.buy(); refreshAll(); tutorialEvent("buy"); } else toast(TP.zoneUnlocked(S, g.zone) ? "Not enough plankton yet." : "This depth is still locked.");
      });
      list.appendChild(b);
      genEls[i] = b;
    });
  }
  function buyCount(i) {
    if (buyMode === "max") return Math.max(1, TP.maxAffordable(S, i));
    return buyMode;
  }
  function updateGenList() {
    const pps = TP.production(S);
    let zone = -1;
    $$("#genList .zone-head").forEach(h => { const z = +h.dataset.zone; h.hidden = !(TP.zoneUnlocked(S, z) || z === nextLockedZone()); });
    TP.GENS.forEach((g, i) => {
      const el = genEls[i];
      const unlocked = TP.zoneUnlocked(S, g.zone);
      const prevOwned = i === 0 || S.gens[i - 1] > 0 || S.gens[i] > 0 || S.stats.drifts > 0;
      const show = unlocked && prevOwned || S.gens[i] > 0;
      el.hidden = !show;
      if (!show) return;
      const n = buyCount(i);
      const cost = TP.genCost(S, i, n);
      const afford = S.plankton >= cost && (buyMode !== "max" || TP.maxAffordable(S, i) > 0);
      el.classList.toggle("can", afford); el.classList.toggle("cant", !afford);
      $(".cnt", el).textContent = S.gens[i] ? "×" + S.gens[i] : "";
      const rate = S.gens[i] ? TP.genRate(S, i) : g.prod * TP.globalMult(S);
      $(".meta", el).textContent = (S.gens[i] ? "Produces " + fmt(rate) + "/s" + (pps > 0 && rate / pps >= 0.01 ? " (" + Math.round(rate / pps * 100) + "%)" : "") : "Each produces " + fmt(rate) + "/s") + (S.gens[i] >= 25 ? " · growth bonus ×" + (1 + 0.02 * Math.floor(S.gens[i] / 25)).toFixed(2) : "");
      $(".c", el).textContent = fmt(cost);
      $(".n", el).textContent = buyMode === "max" ? "max ×" + TP.maxAffordable(S, i) : "×" + n;
      $(".cost", el).classList.toggle("ok", afford);
    });
  }
  function nextLockedZone() { for (let z = 1; z < TP.ZONES.length; z++) if (!TP.zoneUnlocked(S, z)) return z; return -1; }

  function updateUpList() {
    const list = $("#upList");
    const vis = TP.U.filter(u => !S.up[u.id] && TP.upgradeVisible(S, u)).sort((a, b) => a.cost - b.cost);
    const key = vis.map(u => u.id).join(",");
    if (list.dataset.key !== key) {
      list.dataset.key = key;
      list.innerHTML = vis.length ? "" : '<p class="muted">No upgrades available right now. Grow more colonies to discover new ones.</p>';
      vis.forEach(u => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "item up"; b.dataset.id = u.id;
        const ic = (u.id.startsWith("p_") || u.id.startsWith("q_")) ? iconSVG(TP.GENS[TP.GI[u.eff.gen]].icon) : '<span>' + UP_ICON(u.id) + '</span>';
        b.innerHTML = '<span class="ico">' + ic + '</span><span class="body"><span class="name">' + esc(u.name) + '</span><span class="desc">' + esc(u.desc) + '</span></span><span class="cost"><span class="c">' + fmt(u.cost) + '</span><small>plankton</small></span>';
        b.addEventListener("click", () => { if (TP.buyUp(S, u.id)) { sfx.up(); refreshAll(); } else toast("Not enough plankton yet."); });
        list.appendChild(b);
      });
    }
    let affordCount = 0;
    $$(".up", list).forEach(b => {
      const u = TP.UP[b.dataset.id];
      const ok = S.plankton >= u.cost;
      if (ok) affordCount++;
      b.classList.toggle("can", ok); b.classList.toggle("cant", !ok);
      $(".cost", b).classList.toggle("ok", ok);
    });
    $("#upCount").textContent = Object.keys(S.up).length + " / " + TP.U.length + " bought";
    const badge = $("#upBadge"); badge.hidden = affordCount === 0; badge.textContent = affordCount;
    const autoOk = !!S.up.auto2;
    $("#autoUpLbl").hidden = !autoOk;
    $("#autoGenLbl").hidden = !S.up.auto1;
  }

  // ------------------------------------------------------------- bonds
  function buildBonds() {
    const body = $("#bondsBody");
    if (!TP.symOn(S)) {
      body.innerHTML = '<div class="card"><h3>🤝 Symbiosis</h3><p>Reef life helps its neighbours. When your reef has gathered <b>' + fmt(TP.SYMBIOSIS_UNLOCK) + '</b> plankton in total, you can pair colonies that support each other for lasting bonuses.</p><p class="muted">Progress: ' + fmt(S.stats.lifePlankton) + ' / ' + fmt(TP.SYMBIOSIS_UNLOCK) + '</p></div>';
      body.dataset.sig = "locked";
      return;
    }
    const slots = TP.slotCount(S, isPro());
    const sig = "open" + slots + "|" + TP.GENS.map((g, i) => S.gens[i] > 0 ? 1 : 0).join("") + "|" + JSON.stringify(S.slots);
    if (body.dataset.sig === sig) { updateBondStatus(); return; }
    body.dataset.sig = sig;
    const owned = TP.GENS.filter(g => S.gens[g.idx] > 0 || S.stats.drifts > 0);
    let html = '<div class="card"><h3>🤝 Symbiosis</h3><p>Pair two kinds of colony that help each other. Each active bond boosts all production. Bonds are strongest during <b>High Slack</b> tide.</p><p class="muted" id="bondTotal"></p></div>';
    for (let i = 0; i < 6; i++) {
      if (i >= slots) {
        let why = "";
        if (i === 3) why = S.up.sy3 ? "" : 'Unlock with the upgrade "Fourth Bond".';
        else if (i === 4) why = 'Unlock with the Spawn Pearl upgrade "Fifth Bond".';
        else if (i === 5) why = "Extra slot from Tidepolyp Pro.";
        if (why) html += '<div class="slot"><span class="st">🔒 Slot ' + (i + 1) + ': ' + why + '</span></div>';
        continue;
      }
      const sl = S.slots[i] || ["", ""];
      const opts = sel => '<option value="">— choose —</option>' + owned.map(g => '<option value="' + g.id + '"' + (g.id === sel ? " selected" : "") + '>' + esc(g.name) + '</option>').join("");
      html += '<div class="slot" data-slot="' + i + '"><b>' + (i + 1) + '</b><select aria-label="Slot ' + (i + 1) + ' first partner" data-k="0">' + opts(sl[0]) + '</select><span class="plus">+</span><select aria-label="Slot ' + (i + 1) + ' second partner" data-k="1">' + opts(sl[1]) + '</select><span class="st"></span></div>';
    }
    html += '<div class="card"><h3>Known bonds</h3>' + TP.PAIRS.map(p => {
      const seen = S.stats.pairsSeen[p.a + "|" + p.b];
      return '<p>' + (seen ? "✓ " : "• ") + '<b>' + esc(p.name) + '</b>: ' + esc(TP.GENS[TP.GI[p.a]].name) + ' + ' + esc(TP.GENS[TP.GI[p.b]].name) + ' <span class="muted">(+' + Math.round(p.bonus * 100) + '%)</span></p>';
    }).join("") + '</div>';
    body.innerHTML = html;
    $$(".slot select", body).forEach(sel => sel.addEventListener("change", () => {
      const row = sel.closest(".slot"); const i = +row.dataset.slot;
      const a = $('select[data-k="0"]', row).value, b = $('select[data-k="1"]', row).value;
      if (!a || !b) {
        // keep the partial choice visible until the second partner is picked
        if (S.slots[i]) { S.slots[i] = null; refreshAll(); }
        const sa = $('select[data-k="0"]', row), sb2 = $('select[data-k="1"]', row);
        if (sa) sa.value = a; if (sb2) sb2.value = b;
        const st = $(".st", row); if (st) st.textContent = (a || b) ? "Pick the second partner" : "Empty slot";
        return;
      }
      if (!TP.pairFor(a, b)) { toast("These two don't form a known bond. Check the list below."); body.dataset.sig = ""; buildBonds(); return; }
      if (!TP.setSlot(S, i, [a, b])) { toast("That bond is already active in another slot."); body.dataset.sig = ""; buildBonds(); return; }
      sfx.up(); body.dataset.sig = ""; refreshAll();
    }));
    updateBondStatus();
  }
  function updateBondStatus() {
    const tot = $("#bondTotal");
    if (tot) tot.textContent = "Current symbiosis bonus: ×" + TP.symBonus(S).toFixed(2);
    $$("#bondsBody .slot[data-slot]").forEach(row => {
      const i = +row.dataset.slot; const sl = S.slots[i]; const st = $(".st", row);
      if (!sl) { st.textContent = "Empty slot"; st.classList.remove("on"); return; }
      const p = TP.pairFor(sl[0], sl[1]);
      const active = S.gens[TP.GI[sl[0]]] > 0 && S.gens[TP.GI[sl[1]]] > 0;
      st.textContent = p ? (p.name + (active ? " — active" : " — needs both colonies in this drift")) : "";
      st.classList.toggle("on", !!active);
    });
  }

  // ------------------------------------------------------------- legacy
  function buildLegacy() {
    const body = $("#legacyBody");
    const lg = TP.larvaeGain(S), pg = TP.pearlsGain(S);
    const driftOpen = S.stats.lifePlankton >= TP.DRIFT_REQ || S.stats.drifts > 0;
    let html = "";
    if (!driftOpen) {
      html += '<div class="card"><h3>◌ Larval Drift</h3><p>Once your reef has gathered <b>' + fmt(TP.DRIFT_REQ) + '</b> plankton in total, it can release larvae. A Larval Drift starts the reef anew, and every Larva ever released makes the reef stronger.</p><p class="muted">Progress: ' + fmt(S.stats.lifePlankton) + ' / ' + fmt(TP.DRIFT_REQ) + '</p></div>';
    } else {
      html += '<div class="card"><h3>◌ Larval Drift</h3><p>Release larvae to restart this reef. Colonies, plankton and plankton upgrades reset; Larvae, bonds discovered, zones, achievements and Spawn Pearls stay.</p>' +
        '<p>Larvae ready: <span class="legacy-gain">' + fmt(lg) + '</span></p>' +
        '<p class="muted">Larvae in reserve: ' + fmt(S.larvae) + ' · Larvae ever released: ' + fmt(S.stats.larvaeEver) + ' · bonus ×' + TP.larvaMult(S).toFixed(2) + '</p>' +
        '<p class="muted small-txt">Larvae are based on all plankton your reef has ever gathered, so waiting longer yields more. Needs ' + fmt(TP.DRIFT_REQ) + ' plankton gathered in this drift.</p>' +
        '<button type="button" class="btn primary big" id="driftBtn"' + (lg > 0 ? "" : " disabled") + '>Release ' + fmt(lg) + ' Larvae</button></div>';
      html += '<div class="card"><h3>Larvae upgrades</h3>' + TP.LU.map(u => {
        const o = S.lup[u.id] || 0; const c = TP.lCost(u, o); const maxed = o >= u.max;
        return '<div class="lup"><div class="body"><div class="name">' + esc(u.name) + ' <span class="cnt">' + o + '/' + u.max + '</span></div><div class="desc">' + esc(u.desc) + '</div></div><button type="button" class="btn small' + (!maxed && S.larvae >= c ? " primary" : "") + '" data-lup="' + u.id + '"' + (maxed || S.larvae < c ? " disabled" : "") + '>' + (maxed ? "Max" : fmt(c) + " ◌") + '</button></div>';
      }).join("") + '</div>';
    }
    const spawnOpen = S.stats.larvaeEver >= TP.SPAWN_REQ || S.stats.spawns > 0;
    if (driftOpen) {
      if (!spawnOpen) {
        html += '<div class="card"><h3>✺ Great Spawn</h3><p>A second legacy awaits. After <b>' + fmt(TP.SPAWN_REQ) + '</b> Larvae have been released in total, the reef can hold a Great Spawn and release Spawn Pearls.</p><p class="muted">Progress: ' + fmt(S.stats.larvaeEver) + ' / ' + fmt(TP.SPAWN_REQ) + '</p></div>';
      } else {
        html += '<div class="card"><h3>✺ Great Spawn</h3><p>A Great Spawn resets this drift and your Larvae (unless you own Lasting Larvae), and releases Spawn Pearls that strengthen every future reef.</p>' +
          '<p>Spawn Pearls ready: <span class="legacy-gain">' + fmt(pg) + '</span></p>' +
          '<p class="muted">Pearls in reserve: ' + fmt(S.pearls) + ' · Pearls ever released: ' + fmt(S.stats.pearlsEver) + ' · bonus ×' + TP.pearlMult(S).toFixed(2) + '</p>' +
          '<p class="muted small-txt">Needs ' + fmt(TP.SPAWN_REQ) + ' Larvae held or spent in this cycle.</p>' +
          '<button type="button" class="btn primary big" id="spawnBtn"' + (pg > 0 ? "" : " disabled") + '>Release ' + fmt(pg) + ' Spawn Pearls</button></div>';
        html += '<div class="card"><h3>Spawn Pearl upgrades</h3>' + TP.SU.map(u => {
          const o = S.sup[u.id] || 0; const c = TP.sCost(u, o); const maxed = o >= u.max;
          return '<div class="lup"><div class="body"><div class="name">' + esc(u.name) + ' <span class="cnt">' + o + '/' + u.max + '</span></div><div class="desc">' + esc(u.desc) + '</div></div><button type="button" class="btn small' + (!maxed && S.pearls >= c ? " primary" : "") + '" data-sup="' + u.id + '"' + (maxed || S.pearls < c ? " disabled" : "") + '>' + (maxed ? "Max" : fmt(c) + " ✺") + '</button></div>';
        }).join("") + '</div>';
      }
    }
    const sig = html;
    if (body.dataset.sig === sig) return;
    body.dataset.sig = sig;
    body.innerHTML = html;
    const db = $("#driftBtn");
    if (db) db.addEventListener("click", async () => {
      const n = TP.larvaeGain(S); if (n <= 0) return;
      if (await confirmBox("Larval Drift", "Release " + fmt(n) + " Larvae? This drift's colonies, plankton and plankton upgrades will reset.", "Release")) {
        const got = TP.larvalDrift(S); sfx.prestige(); toast("◌ " + fmt(got) + " Larvae released!"); refreshAll(); save();
        if (window.JonidgeInvite && S.stats.drifts === 1) try { window.JonidgeInvite.maybePrompt("Show a friend your reef"); } catch (e) {}
      }
    });
    const sb = $("#spawnBtn");
    if (sb) sb.addEventListener("click", async () => {
      const n = TP.pearlsGain(S); if (n <= 0) return;
      if (await confirmBox("Great Spawn", "Release " + fmt(n) + " Spawn Pearls? Your reef and Larvae will reset.", "Release")) {
        const got = TP.greatSpawn(S); sfx.prestige(); toast("✺ " + fmt(got) + " Spawn Pearls released!"); refreshAll(); save();
      }
    });
    $$("[data-lup]", body).forEach(b => b.addEventListener("click", () => { if (TP.buyLup(S, b.dataset.lup)) { sfx.up(); body.dataset.sig = ""; refreshAll(); } }));
    $$("[data-sup]", body).forEach(b => b.addEventListener("click", () => { if (TP.buySup(S, b.dataset.sup)) { sfx.up(); body.dataset.sig = ""; refreshAll(); } }));
  }
  function updateLegacyBadge() {
    const n = (TP.larvaeGain(S) > 0 ? 1 : 0) + (TP.pearlsGain(S) > 0 ? 1 : 0);
    const b = $("#legBadge"); b.hidden = n === 0; b.textContent = n;
  }

  // ------------------------------------------------------------- journal
  function buildJournal() {
    const body = $("#journalBody");
    let html = "";
    if (journalTab === "milestones") {
      html = TP.MILESTONES.map(m => '<div class="mile' + (S.milestones[m.id] ? " done" : "") + '"><span class="m-ico">' + (S.milestones[m.id] ? "✅" : "🔒") + '</span><div><b>' + esc(m.name) + '</b><div class="muted small-txt">' + esc(m.desc) + '</div></div></div>').join("");
      html += '<div class="zone-head">Depth zones</div>' + TP.ZONES.map(z => '<div class="mile' + (TP.zoneUnlocked(S, z.id) ? " done" : "") + '"><span class="m-ico">' + (TP.zoneUnlocked(S, z.id) ? "🌊" : "🔒") + '</span><div><b>' + esc(z.name) + '</b><div class="muted small-txt">' + esc(z.desc) + (TP.zoneUnlocked(S, z.id) ? "" : " Unlocks at " + fmt(z.unlock) + " total plankton.") + '</div></div></div>').join("");
    } else if (journalTab === "ach") {
      const got = Object.keys(S.ach).length;
      html = '<p class="muted small-txt">' + got + ' / ' + TP.ACH.length + ' achievements · each one gives +1% production.</p><div class="ach-grid">' + TP.ACH.map(a => '<div class="ach' + (S.ach[a.id] ? " got" : "") + '"><b>' + (S.ach[a.id] ? "🏅 " : "▫ ") + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div>').join("") + '</div>';
    } else {
      const rows = [
        ["Plankton", fmt(S.plankton)], ["Plankton per second", fmt(TP.production(S))], ["Tap value", fmt(TP.tapValue(S))],
        ["Total plankton gathered", fmt(S.stats.lifePlankton)], ["This drift", fmt(S.runPlankton)],
        ["Colonies", TP.colonies(S)], ["Most colonies at once", S.stats.maxColonies], ["Taps", fmt(S.stats.taps)],
        ["Larval Drifts", S.stats.drifts], ["Larvae ever released", fmt(S.stats.larvaeEver)], ["Great Spawns", S.stats.spawns], ["Spawn Pearls ever", fmt(S.stats.pearlsEver)],
        ["Tide surges ridden", S.stats.surges], ["Symbiosis bonus", "×" + TP.symBonus(S).toFixed(2)], ["Bioluminescence bonus", "×" + TP.bioBonus(S).toFixed(2)],
        ["Offline efficiency", Math.round(TP.offlineEff(S) * 100) + "%"], ["Offline cap", TP.fmtTime(TP.offlineCap(S))],
        ["Time played", TP.fmtTime(S.stats.playTime)], ["Global multiplier", "×" + fmt(TP.globalMult(S))]
      ];
      html = '<table class="stats-table">' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join("") + '</table>';
    }
    if (body.dataset.sig !== html) { body.dataset.sig = html; body.innerHTML = html; }
  }

  // ------------------------------------------------------------- top / tide
  function updateTop() {
    $("#plankton").textContent = fmt(S.plankton);
    $("#pps").textContent = fmt(TP.production(S));
    $("#tapv").textContent = fmt(TP.tapValue(S));
    const tb = $("#tideBox");
    if (TP.tidesOn(S)) {
      tb.hidden = false;
      const t = TP.TIDES[S.tideIdx];
      $("#tideIcon").textContent = t.icon; $("#tideName").textContent = t.name;
      $("#tideTime").textContent = Math.ceil(TP.TIDE_LEN - S.tideT) + "s";
      $("#tideFill").style.width = (S.tideT / TP.TIDE_LEN * 100) + "%";
      $("#tideDesc").textContent = t.desc;
    } else tb.hidden = true;
    $("#surgeBtn").hidden = !(TP.tidesOn(S) && S.surgeOpen > 0);
    let z = 0; for (let i = 0; i < TP.ZONES.length; i++) if (TP.zoneUnlocked(S, i)) z = i;
    $("#zoneChip").textContent = TP.ZONES[z].short;
    const bc = $("#boostChip");
    if (S.boostLeft > 0) { bc.hidden = false; bc.textContent = "2× " + TP.fmtTime(S.boostLeft); } else bc.hidden = true;
    $("#btnBoost").classList.toggle("boost-on", S.boostLeft > 0);
  }

  function refreshAll() {
    updateTop();
    updateGenList();
    updateUpList();
    if (activeTab === "bonds") buildBonds();
    if (activeTab === "legacy") buildLegacy();
    if (activeTab === "journal") buildJournal();
    updateLegacyBadge();
    checkProgress();
  }

  // ------------------------------------------------------------- milestones / achievements
  const mileQueue = [];
  function checkProgress() {
    const ms = TP.checkMilestones(S);
    ms.forEach(m => { if (m.id !== "surge") mileQueue.push(m); });
    TP.checkAch(S).forEach(achPop);
    if (mileQueue.length && !$("#mileDialog").open && !$("#offlineDialog").open) showMile();
  }
  const MILE_ICO = { tides: "🌗", zone1: "🐠", sym: "🤝", drift: "◌", zone2: "🌀", zone3: "✨", spawn: "✺", zone4: "🌋" };
  function showMile() {
    const m = mileQueue.shift(); if (!m) return;
    $("#mileIco").textContent = MILE_ICO[m.id] || "🌊";
    $("#mileTitle").textContent = m.name;
    $("#mileText").textContent = m.desc;
    $("#mileDialog").showModal();
    sfx.ach();
  }

  // ------------------------------------------------------------- tap
  function doTap(ev) {
    const v = TP.tap(S);
    sfx.tap();
    floatText("+" + fmt(v), ev);
    pulse = 1;
    tutorialEvent("tap");
    updateTop();
  }
  function floatText(txt, ev) {
    if (reduced()) return;
    const f = document.createElement("span");
    f.className = "float"; f.textContent = txt;
    const rect = $("#reefPane").getBoundingClientRect();
    let x = rect.width / 2, y = rect.height * 0.55;
    if (ev && ev.clientX) { x = ev.clientX - rect.left; y = ev.clientY - rect.top; }
    f.style.left = (x + (Math.random() * 30 - 15)) + "px"; f.style.top = (y - 20) + "px";
    $("#floats").appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }

  // ------------------------------------------------------------- canvas reef
  const canvas = $("#reef");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, pulse = 0;
  const bubbles = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3, s: 0.02 + Math.random() * 0.05 }));
  const fishes = Array.from({ length: 9 }, (_, i) => ({ x: Math.random(), y: 0.15 + Math.random() * 0.5, s: 0.03 + Math.random() * 0.05, d: i % 2 ? 1 : -1, c: ["#ffd166", "#5fc9ff", "#ff8fb1", "#9ff3e4"][i % 4], z: 0.6 + Math.random() * 0.6 }));
  function resize() {
    const r = $("#reefPane").getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // place tap button over the central polyp
    const pb = $("#polypBtn");
    const size = Math.max(64, Math.min(110, H * 0.42));
    pb.style.width = pb.style.height = size + "px";
    pb.style.marginLeft = pb.style.marginTop = (-size / 2) + "px";
    pb.style.top = (H * 0.66) + "px";
  }
  function themeColors() {
    const th = document.body.dataset.theme || "lagoon";
    if (th === "sunset") return ["#ff9f7a", "#7a3b6e", "#2a1a3a"];
    if (th === "moon") return ["#1b2a6b", "#0d1640", "#05081c"];
    if (th === "friend") return ["#3fc7b0", "#0d6b6a", "#042a2a"];
    if (th === "friend-anemone") return ["#e58bb8", "#813b78", "#2b1035"];
    if (th === "friend-lantern") return ["#75b8ed", "#315e9e", "#101d45"];
    return ["#2aa7c9", "#0b5d86", "#04263a"];
  }
  let lastDraw = 0;
  function draw(now) {
    const dt = Math.min(0.1, (now - lastDraw) / 1000 || 0); lastDraw = now;
    const red = reduced();
    let z = 0; for (let i = 0; i < TP.ZONES.length; i++) if (TP.zoneUnlocked(S, i)) z = i;
    const [c1, c2, c3] = themeColors();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const dark = Math.min(0.75, z * 0.18 + (TP.tidesOn(S) && S.tideIdx === 3 ? 0.15 : 0));
    g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (dark > 0) { ctx.fillStyle = "rgba(2,6,24," + dark + ")"; ctx.fillRect(0, 0, W, H); }
    // light rays
    if (!red && z < 3) {
      ctx.save(); ctx.globalAlpha = 0.08 * (1 - dark);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) { const x = (i * 0.27 + (now / 60000) % 1) % 1 * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x - 40, H); ctx.lineTo(x - 90, H); ctx.fill(); }
      ctx.restore();
    }
    // seabed
    ctx.fillStyle = z >= 3 ? "#1a1f3a" : "#c9b27c";
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.84);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.84 + Math.sin(x / 40) * 4);
    ctx.lineTo(W, H); ctx.fill();
    // rocks
    ctx.fillStyle = z >= 3 ? "#252b4d" : "#8d7a55";
    ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.86, Math.min(W * 0.42, 260), H * 0.08, 0, 0, Math.PI * 2); ctx.fill();

    // colonies: spread across the seabed, count shown by size/number of shapes
    const slots = [];
    TP.GENS.forEach((gen, i) => { if (S.gens[i] > 0) slots.push(i); });
    const n = slots.length;
    slots.forEach((gi, k) => {
      const gen = TP.GENS[gi];
      const count = S.gens[gi];
      const side = k % 2 === 0 ? -1 : 1;
      const idx = Math.floor(k / 2);
      const x = W * 0.5 + side * (W * 0.13 + idx * Math.min(W * 0.085, 70));
      if (x < -20 || x > W + 20) return;
      const y = H * 0.86;
      const scale = Math.min(1.6, 0.7 + Math.log10(count + 1) * 0.35) * Math.min(1, H / 260 + 0.3);
      drawColony(gen, x, y, scale, now, red, count);
    });
    // central polyp / reef heart
    drawHeart(W * 0.5, H * 0.66 + H * 0.1, now, red);

    // fish
    const fishN = Math.min(fishes.length, 2 + Math.floor(TP.colonies(S) / 15));
    for (let i = 0; i < fishN; i++) {
      const f = fishes[i];
      if (!red) f.x += f.d * f.s * dt;
      if (f.x > 1.1) f.x = -0.1; if (f.x < -0.1) f.x = 1.1;
      const x = f.x * W, y = f.y * H + (red ? 0 : Math.sin(now / 700 + i) * 4);
      ctx.save(); ctx.translate(x, y); ctx.scale(f.d * f.z, f.z);
      ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-15, -5); ctx.lineTo(-15, 5); ctx.fill();
      ctx.fillStyle = "#04263a"; ctx.beginPath(); ctx.arc(5, -1, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // bubbles
    ctx.fillStyle = "rgba(255,255,255,.35)";
    bubbles.forEach(b => {
      if (!red) { b.y -= b.s * dt; if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); } }
      ctx.beginPath(); ctx.arc(b.x * W, b.y * H, b.r, 0, Math.PI * 2); ctx.fill();
    });
    // bioluminescence specks in deep zones
    if (z >= 3) {
      ctx.fillStyle = "rgba(127,255,233,.8)";
      for (let i = 0; i < 18; i++) {
        const x = ((i * 97) % 100) / 100 * W, y = ((i * 53) % 100) / 100 * H * 0.8;
        const a = red ? 0.6 : 0.3 + 0.5 * Math.abs(Math.sin(now / 900 + i));
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  function drawHeart(x, y, now, red) {
    const s = Math.min(1.3, Math.max(0.7, H / 300));
    const p = red ? 0 : pulse;
    ctx.save(); ctx.translate(x, H * 0.84); ctx.scale(s * (1 + p * 0.08), s * (1 - p * 0.05));
    // base rock
    ctx.fillStyle = "#6f5d40"; ctx.beginPath(); ctx.ellipse(0, 0, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffb36b";
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-14, -30, 0, -32); ctx.quadraticCurveTo(14, -30, 12, 0); ctx.fill();
    ctx.fillStyle = "#ffd9b0"; ctx.beginPath(); ctx.ellipse(0, -31, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    const sway = red ? 0 : Math.sin(now / 500) * 3;
    ctx.strokeStyle = "#ff9a6b"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 3, -31); ctx.quadraticCurveTo(i * 5 + sway, -44, i * 7 + sway * 1.5, -52 + Math.abs(i) * 2); ctx.stroke();
    }
    ctx.restore();
    if (pulse > 0) pulse = Math.max(0, pulse - 0.08);
  }
  function drawColony(gen, x, y, sc, now, red, count) {
    const [a, b] = PAL[gen.icon] || PAL.polyp;
    const sway = red ? 0 : Math.sin(now / 800 + x) * 2;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.lineCap = "round";
    const glow = gen.kind === "glow";
    if (glow) { ctx.shadowColor = a; ctx.shadowBlur = 14; }
    ctx.fillStyle = a; ctx.strokeStyle = a;
    switch (gen.icon) {
      case "polyp":
        for (let k = 0; k < Math.min(4, 1 + Math.floor(count / 8)); k++) { ctx.beginPath(); ctx.ellipse((k - 1.5) * 9, -6, 5, 7, 0, 0, Math.PI * 2); ctx.fill(); }
        break;
      case "branch":
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway, -34); ctx.moveTo(sway * 0.5, -16); ctx.lineTo(-14 + sway, -30); ctx.moveTo(sway * 0.6, -20); ctx.lineTo(14 + sway, -34); ctx.stroke(); break;
      case "boulder":
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-18, -26, 0, -27); ctx.quadraticCurveTo(18, -26, 20, 0); ctx.fill();
        ctx.strokeStyle = b; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.quadraticCurveTo(-4, -15, 4, -10); ctx.quadraticCurveTo(10, -6, 14, -10); ctx.stroke(); break;
      case "table":
        ctx.fillStyle = b; ctx.fillRect(-4, -18, 8, 18); ctx.fillStyle = a; ctx.beginPath(); ctx.ellipse(0, -20, 26, 6, 0, 0, Math.PI * 2); ctx.fill(); break;
      case "fan":
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(-26, -18, -20 + sway, -44); ctx.quadraticCurveTo(0, -34, 20 + sway, -44); ctx.quadraticCurveTo(26, -18, 0, -8); ctx.fill(); ctx.globalAlpha = 1; break;
      case "anemone":
        ctx.beginPath(); ctx.ellipse(0, -4, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 3, -6); ctx.quadraticCurveTo(k * 5 + sway, -20, k * 7 + sway * 2, -30 + Math.abs(k)); ctx.stroke(); } break;
      case "shrimp":
        ctx.beginPath(); ctx.ellipse(0, -6, 12, 6, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(10, -9); ctx.lineTo(22, -18); ctx.stroke(); break;
      case "fish":
        for (let k = 0; k < 3; k++) { const fx = (k - 1) * 14 + sway, fy = -26 - (k % 2) * 8; ctx.beginPath(); ctx.ellipse(fx, fy, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.lineTo(fx - 12, fy - 4); ctx.lineTo(fx - 12, fy + 4); ctx.fill(); }
        break;
      case "sponge":
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-9, -30); ctx.quadraticCurveTo(0, -36, 9, -30); ctx.lineTo(10, 0); ctx.fill(); ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(0, -30, 8, 3, 0, 0, Math.PI * 2); ctx.fill(); break;
      case "urchin":
        ctx.lineWidth = 2; for (let k = 0; k < 12; k++) { const an = Math.PI + (k / 11) * Math.PI; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(Math.cos(an) * 20, -8 + Math.sin(an) * 20); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(0, -8, 8, 0, Math.PI * 2); ctx.fill(); break;
      case "gorgon":
        ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway, -46); ctx.moveTo(0, -20); ctx.quadraticCurveTo(-14, -28, -16 + sway, -44); ctx.moveTo(0, -24); ctx.quadraticCurveTo(14, -30, 16 + sway, -46); ctx.moveTo(0, -34); ctx.lineTo(-8 + sway, -50); ctx.stroke(); break;
      case "clam":
        ctx.beginPath(); ctx.moveTo(-18, -2); ctx.quadraticCurveTo(0, -30, 18, -2); ctx.fill(); ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(0, -3, 18, 4, 0, 0, Math.PI * 2); ctx.fill(); break;
      case "glow":
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc((k - 2) * 8, -6 - (k % 2) * 6, 5, 0, Math.PI * 2); ctx.fill(); } break;
      case "lantern":
        for (let k = 0; k < 3; k++) { const fx = (k - 1) * 15 - sway, fy = -30 - (k % 2) * 10; ctx.beginPath(); ctx.ellipse(fx, fy, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#eaffff"; for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(fx - 4 + q * 4, fy + 1, 1, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = a; }
        break;
      case "jelly":
        ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(sway, -34, 13, Math.PI, 0); ctx.fill(); ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 5 + sway, -34); ctx.quadraticCurveTo(k * 5 - sway, -22, k * 5 + sway, -12); ctx.stroke(); } ctx.globalAlpha = 1; break;
      case "vent":
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-7, -26); ctx.lineTo(7, -26); ctx.lineTo(12, 0); ctx.fill();
        ctx.fillStyle = "rgba(220,240,255,.35)"; ctx.beginPath(); ctx.arc(sway, -36, 6, 0, Math.PI * 2); ctx.arc(-sway, -48, 8, 0, Math.PI * 2); ctx.fill(); break;
      case "tube":
        for (let k = -1; k <= 1; k++) { ctx.fillStyle = "#e8e0d0"; ctx.fillRect(k * 9 - 3, -22 - (k === 0 ? 8 : 0), 6, 22 + (k === 0 ? 8 : 0)); ctx.fillStyle = a; ctx.beginPath(); ctx.arc(k * 9 + sway, -24 - (k === 0 ? 8 : 0), 6, Math.PI, 0); ctx.fill(); } break;
      case "bloom":
        ctx.beginPath(); for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2 + sway / 10; ctx.lineTo(Math.cos(an) * 20, -22 + Math.sin(an) * 20); ctx.lineTo(Math.cos(an + 0.39) * 9, -22 + Math.sin(an + 0.39) * 9); } ctx.fill(); break;
      default: ctx.beginPath(); ctx.arc(0, -10, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------- automation
  function runAuto() {
    if (S.auto.gens && S.up.auto1) {
      for (let k = 0; k < 5; k++) {
        let best = -1, bs = Infinity;
        for (let i = 0; i < TP.GENS.length; i++) {
          if (!TP.zoneUnlocked(S, TP.GENS[i].zone)) continue;
          const c = TP.genCost(S, i, 1); if (c > S.plankton * 0.5) continue;
          const bf = TP.genRate(S, i); S.gens[i]++; const af = TP.genRate(S, i); S.gens[i]--;
          const gp = af - bf; const sc = gp > 0 ? c / gp : Infinity;
          if (sc < bs) { bs = sc; best = i; }
        }
        if (best < 0) break;
        TP.buyGen(S, best, 1);
      }
    }
    if (S.auto.ups && S.up.auto2) {
      const vis = TP.U.filter(u => !S.up[u.id] && TP.upgradeVisible(S, u) && u.cost <= S.plankton * 0.25 && !u.eff.auto).sort((a, b) => a.cost - b.cost);
      if (vis.length) TP.buyUp(S, vis[0].id);
    }
  }

  // ------------------------------------------------------------- loop
  let autoTimer = 0;
  function loop(now) {
    let dt = (now - lastFrame) / 1000; lastFrame = now;
    if (dt > 5) dt = 5;
    if (S) {
      TP.tick(S, dt);
      autoTimer += dt;
      if (autoTimer >= 1) { autoTimer = 0; runAuto(); }
      uiTimer += dt;
      if (uiTimer >= 0.2) { uiTimer = 0; refreshAll(); }
      saveTimer += dt;
      if (saveTimer >= 10) { saveTimer = 0; save(); }
      draw(now);
    }
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------- offline
  function handleOffline() {
    const away = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    const r = TP.applyOffline(S, away);
    if (r && r.amount > 0) {
      $("#offText").innerHTML = "You were away for <b>" + TP.fmtTime(r.away) + "</b>.<br>Your reef gathered <b>" + fmt(r.amount) + "</b> plankton.";
      $("#offNote").textContent = "Offline progress runs at " + Math.round(r.eff * 100) + "% efficiency for up to " + TP.fmtTime(r.cap) + "." + (r.capped ? " Time beyond the cap was not counted." : "");
      $("#offlineDialog").showModal();
    }
    S.lastSeen = Date.now();
  }

  // ------------------------------------------------------------- tutorial
  const TUTOR = [
    { title: "Welcome to Tidepolyp", text: "A single polyp has settled on a bare rock. Tap the polyp in the middle of the reef to gather plankton.", ev: null },
    { title: "Gather plankton", text: "Tap the polyp a few times. Plankton is the food your reef grows from.", ev: "tap", need: 10 },
    { title: "Grow colonies", text: "Open Colonies and buy a Pioneer Polyp. Colonies gather plankton on their own, even while you are away.", ev: "buy" },
    { title: "Watch the tides", text: "As your reef grows, new mechanics unlock: tides, tide surges, symbiosis, deeper zones and Larval Drifts. Check the Journal for milestones. Have fun growing!", ev: null }
  ];
  let tutorCount = 0;
  function showTutor() {
    const i = S.tutorial;
    if (i >= TUTOR.length) { $("#tutor").hidden = true; return; }
    const t = TUTOR[i];
    $("#tutor").hidden = false;
    $("#tutorStep").textContent = "STEP " + (i + 1) + " / " + TUTOR.length;
    $("#tutorTitle").textContent = t.title;
    $("#tutorText").textContent = t.text;
    $("#tutorNext").textContent = i === TUTOR.length - 1 ? "Start growing" : "Next";
    $$(".tutor-target").forEach(e => e.classList.remove("tutor-target"));
    if (t.ev === "tap") $("#polypBtn").classList.add("tutor-target");
    if (t.ev === "buy") { setTab("colonies"); if (genEls[0]) genEls[0].classList.add("tutor-target"); }
  }
  function tutorNext() {
    S.tutorial++;
    tutorCount = 0;
    showTutor(); save();
  }
  function tutorialEvent(ev) {
    const t = TUTOR[S.tutorial];
    if (!t || t.ev !== ev) return;
    tutorCount++;
    if (tutorCount >= (t.need || 1)) tutorNext();
  }

  // ------------------------------------------------------------- tabs
  function setTab(name) {
    activeTab = name;
    $$(".tab").forEach(b => { const on = b.dataset.tab === name; b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    $$(".tabpane").forEach(p => { p.hidden = p.id !== "pane-" + name; });
    $("#panel").scrollTop = 0;
    if (name === "bonds") { $("#bondsBody").dataset.sig = ""; buildBonds(); }
    if (name === "legacy") { $("#legacyBody").dataset.sig = ""; buildLegacy(); }
    if (name === "journal") { $("#journalBody").dataset.sig = ""; buildJournal(); }
  }

  // ------------------------------------------------------------- themes
  const THEMES = [
    { id: "lagoon", name: "Lagoon", pro: false },
    { id: "sunset", name: "Sunset Lagoon (Pro)", pro: true },
    { id: "moon", name: "Moonlit Abyss (Pro)", pro: true },
    { id: "friend", name: "Kelp Garden (Friend Pack)", friend: true },
    { id: "friend-anemone", name: "Anemone Bloom (Friend Pack)", friend: true },
    { id: "friend-lantern", name: "Lantern Current (Friend Pack)", friend: true }
  ];
  function applyTheme() {
    let th = S.settings.theme || "lagoon";
    const t = THEMES.find(x => x.id === th) || THEMES[0];
    if ((t.pro && !isPro()) || (t.friend && !friendPack)) th = "lagoon";
    document.body.dataset.theme = th;
    THEMES.forEach(x => document.body.classList.toggle("theme-" + x.id, x.id === th && th !== "lagoon"));
    document.body.classList.toggle("reduced", reduced());
    const sel = $("#optTheme");
    sel.innerHTML = THEMES.map(x => '<option value="' + x.id + '"' + ((x.pro && !isPro()) || (x.friend && !friendPack) ? " disabled" : "") + '>' + x.name + ((x.pro && !isPro()) || (x.friend && !friendPack) ? " 🔒" : "") + '</option>').join("");
    sel.value = th;
  }
  function applyPro() {
    const pro = isPro();
    $("#adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    $("#proPreviewToggle").checked = proPreview;
    applyTheme();
    $("#bondsBody").dataset.sig = "";
    setTimeout(resize, 0);
  }

  // ------------------------------------------------------------- rewarded ad placeholder
  let adTimer = 0;
  function openAd() {
    $("#simCount").textContent = "5";
    $("#adWatch").disabled = false; $("#adWatch").textContent = "▶ Watch";
    $("#adDialog").showModal();
  }
  function watchAd() {
    let n = 5;
    $("#adWatch").disabled = true;
    $("#simCount").textContent = n;
    clearInterval(adTimer);
    adTimer = setInterval(() => {
      n--;
      $("#simCount").textContent = n;
      if (n <= 0) {
        clearInterval(adTimer);
        S.boostLeft = Math.max(S.boostLeft, 0) + 240;
        $("#adDialog").close();
        toast(STR.boostDone);
        refreshAll();
      }
    }, 1000);
  }

  // ------------------------------------------------------------- settings / save UI
  function openMenu() {
    $("#optSound").checked = !!S.settings.sound;
    $("#optMotion").checked = S.settings.motion === "reduced";
    $("#optNotation").value = S.settings.notation;
    applyTheme();
    $("#exportBox").hidden = true; $("#importBox").hidden = true;
    $("#menuDialog").showModal();
  }

  // ------------------------------------------------------------- invite integration
  window.JonidgeAppShare = {
    friendPackItems: ["Kelp Garden theme", "Anemone Bloom theme", "Lantern Current theme"],
    getSharePayload: () => ({ label: "Reef challenge · " + fmt(S.stats.lifePlankton) + " plankton · " + S.stats.drifts + " drifts", data: { life: Math.round(S.stats.lifePlankton), drifts: S.stats.drifts, pearls: Math.round(S.stats.pearlsEver) } }),
    applyChallenge: (p) => {
      try {
        const d = p && p.data && typeof p.data === "object" ? p.data : p;
        if (!d || typeof d !== "object") return false;
        const life = typeof d.life === "number" && isFinite(d.life) ? d.life : 0;
        const drifts = typeof d.drifts === "number" ? d.drifts : 0;
        const mine = S.stats.lifePlankton;
        $("#chalText").innerHTML = STR.challengeIntro + "<br><br>Friend's reef: <b>" + fmt(life) + "</b> plankton, " + drifts + " Larval Drifts.<br>Your reef: <b>" + fmt(mine) + "</b> plankton.<br><br>" + (mine >= life ? "You are ahead — keep growing!" : "Can you grow past your friend's reef?") + '<br><span class="muted small-txt">Your own save is never changed by a challenge.</span>';
        $("#chalDialog").showModal();
        return true;
      } catch (e) { return false; }
    },
    onFriendPackUnlocked: () => { friendPack = true; applyTheme(); toast(STR.friendPack); }
  };

  // ------------------------------------------------------------- events
  function bind() {
    $("#polypBtn").addEventListener("pointerdown", e => { e.preventDefault(); doTap(e); });
    $("#polypBtn").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); doTap(null); } });
    $$(".tab").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
    $$("[data-buy]").forEach(b => b.addEventListener("click", () => { buyMode = b.dataset.buy === "max" ? "max" : +b.dataset.buy; $$("[data-buy]").forEach(x => x.classList.toggle("active", x === b)); updateGenList(); }));
    $$("[data-buy]")[0].classList.add("active");
    $$("[data-j]").forEach(b => b.addEventListener("click", () => { journalTab = b.dataset.j; $$("[data-j]").forEach(x => x.classList.toggle("active", x === b)); $("#journalBody").dataset.sig = ""; buildJournal(); }));
    $("#surgeBtn").addEventListener("click", () => { const a = TP.rideSurge(S); if (a > 0) { sfx.surge(); floatText("+" + fmt(a) + " surge"); refreshAll(); } });
    $("#btnMenu").addEventListener("click", openMenu);
    $("#menuClose").addEventListener("click", () => $("#menuDialog").close());
    $("#btnBoost").addEventListener("click", openAd);
    $("#btnBoostMenu").addEventListener("click", () => { $("#menuDialog").close(); openAd(); });
    $("#adCancel").addEventListener("click", () => { clearInterval(adTimer); $("#adDialog").close(); });
    $("#adWatch").addEventListener("click", watchAd);
    $("#adDialog").addEventListener("close", () => clearInterval(adTimer));
    $("#btnPro").addEventListener("click", () => { $("#menuDialog").close(); $("#proDialog").showModal(); });
    $("#adUpgrade").addEventListener("click", () => $("#proDialog").showModal());
    $("#proClose").addEventListener("click", () => $("#proDialog").close());
    $("#proBuy").addEventListener("click", () => { toast("Preview only: purchases are simulated and nothing is charged. Use the Pro Preview toggle to try Pro."); });
    $("#proPreviewToggle").addEventListener("change", e => { proPreview = e.target.checked; try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (x) {} applyPro(); refreshAll(); });
    $("#btnInvite").addEventListener("click", () => { $("#menuDialog").close(); if (window.JonidgeInvite) window.JonidgeInvite.openModal(); });
    $("#optSound").addEventListener("change", e => { S.settings.sound = e.target.checked; if (S.settings.sound) tone(600, 0.1); save(); });
    $("#optMotion").addEventListener("change", e => { S.settings.motion = e.target.checked ? "reduced" : "full"; applyTheme(); save(); });
    $("#optNotation").addEventListener("change", e => { S.settings.notation = e.target.value; refreshAll(); save(); });
    $("#optTheme").addEventListener("change", e => { S.settings.theme = e.target.value; applyTheme(); save(); });
    $("#btnSave").addEventListener("click", () => { save(); toast(STR.saved); });
    $("#btnExport").addEventListener("click", () => { save(); $("#exportBox").hidden = false; $("#importBox").hidden = true; $("#exportText").value = TP.encode(S); });
    $("#copyExport").addEventListener("click", async () => { const t = $("#exportText"); t.select(); try { await navigator.clipboard.writeText(t.value); toast(STR.exported); } catch (e) { try { document.execCommand("copy"); toast(STR.exported); } catch (x) { toast("Select the text and copy it."); } } });
    $("#btnImport").addEventListener("click", () => { $("#importBox").hidden = false; $("#exportBox").hidden = true; });
    $("#doImport").addEventListener("click", async () => {
      try {
        const ns = TP.decode($("#importText").value);
        if (await confirmBox("Import save", "Replace your current reef with the imported save?", "Import")) {
          S = ns; S.lastSeen = Date.now(); save(); $("#menuDialog").close(); applyTheme(); rebuildAll(); toast(STR.imported);
        }
      } catch (e) { toast(STR.importBad); }
    });
    $("#btnReset").addEventListener("click", async () => {
      if (await confirmBox("Reset progress", "Delete all Tidepolyp progress on this device? This cannot be undone.", "Reset")) {
        const settings = S.settings; S = TP.newState(Date.now()); S.settings = settings; save(); $("#menuDialog").close(); rebuildAll(); showTutor();
      }
    });
    $("#btnHelp").addEventListener("click", () => { $("#menuDialog").close(); S.tutorial = 0; showTutor(); });
    $("#tutorNext").addEventListener("click", tutorNext);
    $("#tutorSkip").addEventListener("click", () => { S.tutorial = TUTOR.length; showTutor(); save(); });
    $("#offClose").addEventListener("click", () => { $("#offlineDialog").close(); if (mileQueue.length) showMile(); });
    $("#offlineDialog").addEventListener("close", () => { if (mileQueue.length) showMile(); });
    $("#mileClose").addEventListener("click", () => { $("#mileDialog").close(); });
    $("#mileDialog").addEventListener("close", () => { if (mileQueue.length) setTimeout(showMile, 200); });
    $("#chalClose").addEventListener("click", () => $("#chalDialog").close());
    $("#autoGen").addEventListener("change", e => { S.auto.gens = e.target.checked; });
    $("#autoUp").addEventListener("change", e => { S.auto.ups = e.target.checked; });
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 100));
    document.addEventListener("visibilitychange", () => { if (document.hidden) save(); else { lastFrame = performance.now(); handleOffline(); } });
    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", save);
  }
  function rebuildAll() {
    $("#upList").dataset.key = ""; $("#legacyBody").dataset.sig = ""; $("#bondsBody").dataset.sig = ""; $("#journalBody").dataset.sig = "";
    $("#autoGen").checked = !!S.auto.gens; $("#autoUp").checked = !!S.auto.ups;
    refreshAll();
  }

  // ------------------------------------------------------------- boot
  function boot() {
    try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
    try { friendPack = localStorage.getItem("jonidge.invite.friendPack.tidepolyp") === "1" || !!(window.JonidgeInvite && window.JonidgeInvite.isFriendPackUnlocked && window.JonidgeInvite.isFriendPackUnlocked("tidepolyp")); } catch (e) {}
    const loaded = load();
    S = loaded || TP.newState(Date.now());
    bind();
    buildGenList();
    applyPro();
    resize();
    rebuildAll();
    if (loaded) handleOffline();
    if (S.tutorial < TUTOR.length) showTutor();
    lastFrame = performance.now();
    requestAnimationFrame(loop);
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
    }
    window.TidepolypDebug = { get state() { return S; }, TP, save, refreshAll, setTab };
  }
  boot();
})();
