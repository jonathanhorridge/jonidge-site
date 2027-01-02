/* Cometkiln — UI, saving, offline, settings, Pro/ad placeholders, invite wiring. Jonidge. */
(function () {
  "use strict";
  var E = window.Cometkiln;
  var KEY = "cometkiln-save-v1";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var S = load();
  var tab = "build";
  var buyMode = 1;
  var orbitSel = -1;
  var fitPick = "kiln";
  var moveFrom = -1;
  var last = Date.now();
  var saveTimer = 0;
  var dirty = true;

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return E.sanitize(JSON.parse(raw)); } catch (e) {}
    var s = E.newState(); s.created = Date.now(); return s;
  }
  function save() {
    S.lastSave = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  function fmt(n) { return E.format(n, S.settings.notation === "sci" ? "sci" : "letters"); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- sound ---------- */
  var actx = null;
  function tone(freq, dur, type, vol, slide) {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, actx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, actx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + 0.02);
    } catch (e) {}
  }
  var sfx = {
    catch: function (golden) { tone(golden ? 880 : 620, 0.18, "triangle", 0.09, golden ? 1760 : 980); },
    buy: function () { tone(330, 0.1, "square", 0.04, 440); },
    up: function () { tone(520, 0.25, "sine", 0.07, 1040); },
    moon: function () { tone(220, 0.8, "sine", 0.1, 880); setTimeout(function () { tone(440, 0.6, "triangle", 0.06, 1320); }, 200); },
    flare: function () { tone(180, 0.6, "sawtooth", 0.05, 720); },
    ach: function () { tone(700, 0.12, "sine", 0.06); setTimeout(function () { tone(1050, 0.2, "sine", 0.06); }, 110); },
    err: function () { tone(160, 0.12, "square", 0.04); }
  };

  /* ---------- toast ---------- */
  var toastT = 0;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  var achQ = [], achBusy = false;
  function achPop(a) { achQ.push(a); if (!achBusy) nextAch(); }
  function nextAch() {
    var a = achQ.shift(); if (!a) { achBusy = false; return; }
    achBusy = true;
    var p = $("#achPop"); p.textContent = "🏅 Achievement: " + a.name + " (+1% production)"; p.hidden = false;
    sfx.ach();
    setTimeout(function () { p.hidden = true; setTimeout(nextAch, 250); }, 2400);
  }

  /* ---------- milestones ---------- */
  function checkMilestones() {
    E.MILESTONES.forEach(function (m) {
      if (S.flags[m.id] && !S.seen["ms_" + m.id]) {
        S.seen["ms_" + m.id] = 1;
        toast("✨ " + m.name + ": " + m.text);
      }
    });
  }

  /* ---------- resources header ---------- */
  function renderRes() {
    var bar = $("#resbar");
    var r = E.rates(S);
    var html = "";
    E.RES.forEach(function (k) {
      var unlocked = k === "ice" || S.flags[k === "dust" ? "dust" : k === "alloy" ? "alloy" : "gleam"] || S.stats[k + "All"] > 0;
      html += '<div class="res ' + k + (unlocked ? "" : " locked") + '"><span class="k">' + E.RES_ICON[k] + " " + E.RES_NAME[k] + '</span><span class="v">' + (unlocked ? fmt(S.res[k]) : "—") + '</span><span class="r">' + (unlocked ? fmt(r[k]) + "/s" : "") + "</span></div>";
    });
    bar.innerHTML = html;
    var bb = $("#boostBtn");
    bb.classList.toggle("active", S.boost > 0);
    $("#boostLbl").textContent = S.boost > 0 ? E.fmtTime(S.boost) : "2×";
  }

  function costHtml(cost) {
    var out = [];
    for (var k in cost) {
      var ok = S.res[k] >= cost[k];
      out.push('<span class="cost ' + (ok ? "ok" : "no") + '">' + E.RES_ICON[k] + " " + fmt(cost[k]) + "</span>");
    }
    return out.join("");
  }

  /* ---------- tabs ---------- */
  function setTab(t) {
    tab = t;
    document.body.dataset.tab = t;
    $$("#tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === t ? "true" : "false"); });
    $("#buybar").hidden = t !== "build";
    $("#tabbody").scrollTop = 0;
    renderTab();
  }
  $("#tabs").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tab]"); if (b) setTab(b.dataset.tab);
  });
  $("#buybar").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-buy]"); if (!b) return;
    buyMode = b.dataset.buy === "max" ? "max" : +b.dataset.buy;
    $$("#buybar button").forEach(function (x) { x.classList.toggle("sel", x === b); });
    renderTab();
  });

  function renderTab() {
    var body = $("#tabbody");
    var st = body.scrollTop;
    if (tab === "build") body.innerHTML = buildHtml();
    else if (tab === "upgrades") body.innerHTML = upsHtml();
    else if (tab === "orbit") body.innerHTML = orbitHtml();
    else if (tab === "moons") body.innerHTML = moonsHtml();
    else if (tab === "awards") body.innerHTML = awardsHtml();
    else body.innerHTML = settingsHtml();
    body.scrollTop = st;
    $("#tabOrbit").classList.toggle("locked", !S.flags.orbit);
    $("#tabMoons").classList.toggle("locked", !S.flags.moon);
    if (tab === "settings") bindSettings();
    mountInvite();
  }

  function genCountForMode(id) {
    if (buyMode === "max") return E.maxAffordable(S, id);
    return buyMode;
  }
  function buildHtml() {
    var h = '<p class="note">Build machines that mine caught comets for you. Each copy costs more than the last.</p>';
    var shown = 0;
    E.GENS.forEach(function (g) {
      if (!E.genVisible(S, g)) return;
      shown++;
      var n = genCountForMode(g.id);
      var want = buyMode === "max" ? Math.max(1, n) : n;
      var cost = E.genCost(S, g.id, want);
      var can = n > 0 && E.canAfford(S, cost);
      var prod = [];
      for (var k in g.prod) prod.push(fmt(g.prod[k]) + " " + E.RES_NAME[k].toLowerCase() + "/s");
      h += '<div class="card"><div class="ico">' + g.icon + '</div><div class="info"><div class="nm">' + esc(g.name) + ' <span class="cnt">×' + S.gens[g.id] + '</span></div><div class="ds">' + esc(g.desc) + " Each: " + prod.join(", ") + '.</div><div class="pr">' + costHtml(cost) + '</div></div><button type="button" class="buy" data-gen="' + g.id + '"' + (can ? "" : " disabled") + ">Buy " + (buyMode === "max" ? (n > 0 ? n : "") : "×" + want) + "</button></div>";
    });
    var locked = E.GENS.length - shown;
    if (locked > 0) h += '<p class="note">🔒 ' + locked + " more machine" + (locked > 1 ? "s" : "") + " will appear as the foundry grows.</p>";
    return h;
  }
  function upsHtml() {
    var avail = E.UPS.filter(function (u) { return !S.ups[u.id] && E.upVisible(S, u); });
    var owned = E.UPS.filter(function (u) { return S.ups[u.id]; });
    var h = '<p class="note">Upgrades last until you forge a moon. Bought: ' + owned.length + " / " + E.UPS.length + ".</p>";
    if (!avail.length) h += '<p class="note">No upgrades available right now. Keep growing to reveal more.</p>';
    avail.forEach(function (u) {
      var can = E.canAfford(S, u.cost);
      h += '<div class="card"><div class="ico">⬆</div><div class="info"><div class="nm">' + esc(u.name) + '</div><div class="ds">' + esc(u.desc) + '</div><div class="pr">' + costHtml(u.cost) + '</div></div><button type="button" class="buy" data-up="' + u.id + '"' + (can ? "" : " disabled") + ">Buy</button></div>";
    });
    if (owned.length) {
      h += '<div class="section-title">Owned</div>';
      owned.forEach(function (u) { h += '<div class="card owned"><div class="ico">✓</div><div class="info"><div class="nm">' + esc(u.name) + '</div><div class="ds">' + esc(u.desc) + "</div></div></div>"; });
    }
    return h;
  }

  /* orbit */
  function slotPos(i) {
    var ring = E.ringOf(i), k = i % 4;
    var radii = [24, 36, 47];
    var ang = (-90 + k * 90 + ring * 45) * Math.PI / 180;
    return { x: 50 + radii[ring] * Math.cos(ang), y: 50 + radii[ring] * Math.sin(ang) };
  }
  function orbitHtml() {
    if (!S.flags.orbit) return '<p class="note">🔒 Orbit slots unlock once the foundry has smelted 120 alloy.</p>';
    var n = E.openSlots(S);
    var h = '<div class="orbit-box"><p class="note">Pick a module, then tap an empty slot. Inner ring slots are 25% stronger, outer ring slots 15% stronger. Matching modules opposite each other align for +8% all production. Tap a filled slot to move or scrap it.</p>';
    h += '<div class="orbit-grid" id="orbitGrid">';
    for (var i = 0; i < 12; i++) {
      var p = slotPos(i), m = S.orbit[i], locked = i >= n;
      var icon = m ? E.FIT[m].icon : locked ? "🔒" : "";
      h += '<button type="button" class="slot' + (m ? " filled" : "") + (locked ? " lockedslot" : "") + (orbitSel === i || moveFrom === i ? " sel" : "") + '" style="--x:' + ((p.x - 3) / 94).toFixed(4) + ';--y:' + ((p.y - 3) / 94).toFixed(4) + ';--gx:' + ((i % 4) / 3).toFixed(4) + ';--gy:' + (Math.floor(i / 4) / 2).toFixed(4) + '" data-slot="' + i + '" aria-label="Orbit slot ' + (i + 1) + (m ? ", " + E.FIT[m].name : locked ? ", locked" : ", empty") + '">' + icon + "<small>" + ["in", "mid", "out"][E.ringOf(i)] + "</small></button>";
    }
    h += "</div>";
    var fc = E.fitCost(S);
    h += '<div class="note">Next module costs ' + costHtml(fc) + ". Modules placed: " + S.orbit.filter(Boolean).length + " / " + n + (n < 12 ? " (Outer Ring upgrade opens 4 more)" : "") + "</div>";
    if (moveFrom >= 0 && S.orbit[moveFrom]) {
      h += '<div class="row"><button type="button" class="btn" id="mvCancel">Cancel move</button><button type="button" class="btn" id="scrapBtn">Scrap ' + esc(E.FIT[S.orbit[moveFrom]].name) + "</button></div><p class=\"note\">Tap an empty slot to move it there for free.</p>";
    }
    h += '<div class="fit-pick">';
    E.FITS.forEach(function (f) {
      h += '<button type="button" data-fit="' + f.id + '" class="' + (fitPick === f.id ? "sel" : "") + '">' + f.icon + " <b>" + esc(f.name) + "</b><small>" + esc(f.desc) + "</small></button>";
    });
    h += "</div>";
    var ob = E.slotBonus(S);
    h += '<div class="section-title">Current orbit bonuses</div><div class="bonus-list"><div>All production +' + Math.round(ob.all * 100) + '%</div><div>Alloy +' + Math.round(ob.alloy * 100) + '%</div><div>Gleam +' + Math.round(ob.gleam * 100) + '%</div><div>Caught comets +' + Math.round(ob.tap * 100) + '%</div></div>';
    h += '<div class="note">Aligned pairs: ' + E.alignedPairs(S) + "</div></div>";
    return h;
  }

  function moonsHtml() {
    var h = "";
    var mg = E.moonGain(S);
    h += '<div class="prestige"><h3>🌙 Forge a moon</h3><p>Compress the alloy smelted in this forge into a new moon. Each forged moon boosts all production. Forging resets machines, upgrades, resources and orbit modules (unless you own the Extra Berth trait), but keeps moons, traits, achievements and star seals.</p>';
    h += '<div>Alloy this forge: <b>' + fmt(S.runAlloy) + "</b> / " + fmt(E.MOON_REQ) + " needed</div>";
    h += '<div class="big-num">+' + fmt(mg) + " moon" + (mg === 1 ? "" : "s") + "</div>";
    h += '<p>Forged moons: <b>' + fmt(S.forgedMoons) + "</b> · Moons to spend: <b>" + fmt(S.moons) + "</b> · Total forged: <b>" + fmt(S.moonsEver) + "</b></p>";
    h += '<button type="button" class="btn primary wide" id="forgeBtn"' + (mg >= 1 ? "" : " disabled") + ">Forge a moon</button></div>";

    if (S.stats.forges > 0 || S.moonsEver > 0) {
      h += '<div class="section-title">Moon traits</div>';
      E.TRAITS.forEach(function (t) {
        var lvl = S.traits[t.id] || 0, maxed = lvl >= t.max;
        var c = E.traitCost(t, lvl);
        h += '<div class="card"><div class="ico">🌙</div><div class="info"><div class="nm">' + esc(t.name) + ' <span class="cnt">' + lvl + "/" + t.max + '</span></div><div class="ds">' + esc(t.desc) + '</div><div class="pr">' + (maxed ? "Maxed" : '<span class="cost ' + (S.moons >= c ? "ok" : "no") + '">🌙 ' + fmt(c) + "</span>") + '</div></div><button type="button" class="buy" data-trait="' + t.id + '"' + (!maxed && S.moons >= c ? "" : " disabled") + ">Buy</button></div>";
      });
    }
    var sg = E.sealGain(S);
    var req = E.SYSTEM_REQ * (1 + S.stats.charts);
    if (S.flags.system || S.stats.charts > 0) {
      h += '<div class="prestige"><h3>✦ Chart a star system</h3><p>Arrange your forged moons into a star system. You gain star seals, a permanent bonus. Charting resets moons, forged-moon bonuses and moon traits (unless you own Lasting Traits), plus the current forge.</p>';
      h += "<div>Moons since last chart: <b>" + fmt(S.moonsSinceChart) + "</b> / " + fmt(req) + " needed</div>";
      h += '<div class="big-num">+' + fmt(sg) + " star seal" + (sg === 1 ? "" : "s") + "</div>";
      h += "<p>Star seals to spend: <b>" + fmt(S.seals) + "</b> · Total seals: <b>" + fmt(S.sealsEver) + "</b></p>";
      h += '<button type="button" class="btn primary wide" id="chartBtn"' + (sg >= 1 ? "" : " disabled") + ">Chart a system</button></div>";
      if (S.stats.charts > 0 || S.sealsEver > 0) {
        h += '<div class="section-title">Star chart</div>';
        E.STARS.forEach(function (t) {
          var lvl = S.stars[t.id] || 0, maxed = lvl >= t.max;
          var c = E.starCost(t, lvl);
          h += '<div class="card"><div class="ico">✦</div><div class="info"><div class="nm">' + esc(t.name) + ' <span class="cnt">' + lvl + "/" + t.max + '</span></div><div class="ds">' + esc(t.desc) + '</div><div class="pr">' + (maxed ? "Maxed" : '<span class="cost ' + (S.seals >= c ? "ok" : "no") + '">✦ ' + fmt(c) + "</span>") + '</div></div><button type="button" class="buy" data-star="' + t.id + '"' + (!maxed && S.seals >= c ? "" : " disabled") + ">Buy</button></div>";
        });
      }
    } else {
      h += '<p class="note">🔒 A second prestige, the Star Chart, appears after you have forged 5 moons in total.</p>';
    }
    return h;
  }

  function awardsHtml() {
    var got = Object.keys(S.ach).length;
    var h = '<p class="note">Achievements: ' + got + " / " + E.ACH.length + ". Each one adds +1% to all production.</p><div class=\"section-title\">Milestones</div>";
    E.MILESTONES.forEach(function (m) {
      var done = !!S.flags[m.id] || (m.id === "system" && S.stats.charts > 0);
      h += '<div class="ach' + (done ? " done" : "") + '"><div class="mark">' + (done ? "✨" : "🔒") + "</div><div><b>" + esc(m.name) + "</b><small>" + esc(m.text) + "</small></div></div>";
    });
    h += '<div class="section-title">Achievements</div><div class="ach-grid">';
    E.ACH.forEach(function (a) {
      var done = !!S.ach[a.id];
      h += '<div class="ach' + (done ? " done" : "") + '"><div class="mark">' + (done ? "🏅" : "·") + "</div><div><b>" + esc(a.name) + "</b><small>" + esc(a.desc) + "</small></div></div>";
    });
    h += "</div>";
    h += '<div class="section-title">Statistics</div><div class="bonus-list">';
    var st = S.stats;
    [["Comets caught", st.catches], ["Golden comets", st.golden], ["Best streak", st.bestStreak], ["Showers", st.showers], ["Sail flares", st.flares], ["Moons forged", st.forges], ["Systems charted", st.charts], ["Time played", null]].forEach(function (r) {
      h += "<div>" + r[0] + ": <b>" + (r[1] === null ? E.fmtTime(st.played) : fmt(r[1])) + "</b></div>";
    });
    h += "</div>";
    return h;
  }

  function friendUnlocked() {
    try { return localStorage.getItem("jonidge.invite.friendPack.cometkiln") === "1" || (window.JonidgeInvite && JonidgeInvite.isFriendPackUnlocked && JonidgeInvite.isFriendPackUnlocked("cometkiln")); } catch (e) { return false; }
  }
  function settingsHtml() {
    var st = S.settings;
    var h = '<div class="settings">';
    h += '<label class="toggle-row"><span>Sound effects</span><input type="checkbox" id="optSound"' + (st.sound ? " checked" : "") + "></label>";
    h += '<label class="toggle-row"><span>Reduced motion</span><input type="checkbox" id="optMotion"' + (st.motion === "reduced" ? " checked" : "") + "></label>";
    h += '<label class="toggle-row"><span>Number format</span><select id="optNotation"><option value="letters"' + (st.notation !== "sci" ? " selected" : "") + '>Short (K, M, B, T, aa…)</option><option value="sci"' + (st.notation === "sci" ? " selected" : "") + ">Scientific (1.23e6)</option></select></label>";
    h += '<div class="section-title">Sky theme</div><div class="theme-row" id="themeRow">';
    var themes = [["night", "Night"], ["aurora", "Aurora (Pro)"], ["ember", "Ember (Pro)"], ["friend", "Friend (Friend Pack)"]];
    themes.forEach(function (t) { h += '<button type="button" data-theme="' + t[0] + '" class="' + (st.theme === t[0] ? "sel" : "") + '">' + t[1] + "</button>"; });
    h += "</div>";
    h += '<div class="section-title">Cometkiln Pro</div><div class="row"><button type="button" class="btn" id="proOpen">✦ Cometkiln Pro</button><span class="muted">' + (S.pro ? "Pro preview on" : "Free") + "</span></div>";
    h += '<label class="toggle-row"><span><strong>Demo Mode on Web:</strong> Toggle Pro Preview</span><input type="checkbox" id="proPreviewToggle3"' + (S.pro ? " checked" : "") + "></label>";
    h += '<div class="section-title">Save</div><div class="row"><button type="button" class="btn" id="exportBtn">Export save</button><button type="button" class="btn" id="importBtn">Import save</button><button type="button" class="btn" id="resetBtn">Reset progress</button></div>';
    h += '<textarea id="saveBox" aria-label="Save string" placeholder="Your save string appears here. Paste a save string and press Import save."></textarea>';
    h += '<div class="section-title">Invite</div><div id="inviteHost"><button type="button" class="btn wide" id="inviteBtn">↗ Invite a Friend</button></div>';
    h += '<p class="muted" style="font-size:12px">Cometkiln by Jonidge · version 1.0.0. Progress is stored only on this device. Offline progress: up to ' + E.fmtTime(E.offlineCap(S)) + " at " + Math.round(E.offlineEff(S) * 100) + "% efficiency.</p>";
    h += '<div class="link-row"><a href="../../cometkiln/privacy/">Privacy Policy</a><a href="../../cometkiln/terms/">Terms</a><a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></div>';
    h += "</div>";
    return h;
  }
  function mountInvite() {
    var host = $("#inviteHost"); if (!host) return;
    var b = $("#inviteBtn");
    if (b) b.addEventListener("click", function () { if (window.JonidgeInvite) JonidgeInvite.openModal(); });
  }

  function applyTheme() {
    var t = S.settings.theme || "night";
    if ((t === "aurora" || t === "ember") && !S.pro) t = "night";
    if (t === "friend" && !friendUnlocked()) t = "night";
    document.body.classList.remove("theme-night", "theme-aurora", "theme-ember", "theme-friend");
    document.body.classList.add("theme-" + t);
    var red = S.settings.motion === "reduced" || (S.settings.motion === "auto" && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    document.body.classList.toggle("reduced", !!red);
    reduced = !!red;
  }
  var reduced = false;

  function setPro(on) {
    S.pro = !!on;
    $("#adSlot").hidden = S.pro;
    document.body.classList.toggle("has-ad", !S.pro);
    applyTheme(); save(); renderTab();
  }

  function bindSettings() {
    $("#optSound").onchange = function () { S.settings.sound = this.checked; save(); };
    $("#optMotion").onchange = function () { S.settings.motion = this.checked ? "reduced" : "full"; applyTheme(); save(); };
    $("#optNotation").onchange = function () { S.settings.notation = this.value; save(); renderRes(); renderTab(); };
    $("#proOpen").onclick = function () { $("#proDialog").showModal(); };
    $("#proPreviewToggle3").onchange = function () { setPro(this.checked); };
    $$("#themeRow button").forEach(function (b) {
      b.onclick = function () {
        var t = b.dataset.theme;
        if ((t === "aurora" || t === "ember") && !S.pro) { $("#proDialog").showModal(); return; }
        if (t === "friend" && !friendUnlocked()) { toast("Share an invite or redeem a friend code to unlock the Friend Pack sky."); return; }
        S.settings.theme = t; applyTheme(); save(); renderTab();
      };
    });
    $("#exportBtn").onclick = function () {
      save();
      var str = "CK1." + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      var box = $("#saveBox"); box.value = str; box.select();
      try { if (navigator.clipboard) navigator.clipboard.writeText(str); } catch (e) {}
      toast("Save string ready. Copy it somewhere safe.");
    };
    $("#importBtn").onclick = function () {
      var str = ($("#saveBox").value || "").trim();
      if (!str) { toast("Paste a save string into the box first."); return; }
      try {
        if (str.indexOf("CK1.") === 0) str = str.slice(4);
        var obj = JSON.parse(decodeURIComponent(escape(atob(str))));
        if (!obj || typeof obj !== "object" || !obj.res) throw new Error("bad");
        S = E.sanitize(obj); S.lastSave = Date.now();
        save(); applyTheme(); setPro(S.pro); renderRes(); renderTab();
        toast("Save imported.");
      } catch (e) { toast("That save string could not be read."); }
    };
    $("#resetBtn").onclick = function () {
      confirmBox("Reset progress?", "This deletes your foundry on this device. Export a save first if you want to keep it.", function () {
        var keepSettings = S.settings;
        S = E.newState(); S.settings = keepSettings; S.tutorial = 3; S.created = Date.now();
        save(); renderRes(); renderTab(); toast("Progress reset.");
      });
    };
  }

  var confirmCb = null;
  function confirmBox(title, text, cb) {
    $("#cfTitle").textContent = title; $("#cfText").textContent = text; confirmCb = cb;
    $("#confirmDialog").showModal();
  }
  $("#cfNo").onclick = function () { $("#confirmDialog").close(); confirmCb = null; };
  $("#cfYes").onclick = function () { $("#confirmDialog").close(); var cb = confirmCb; confirmCb = null; if (cb) cb(); };

  /* ---------- tab actions ---------- */
  $("#tabbody").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.gen) {
      var mode = buyMode === "max" ? "max" : buyMode;
      var n = E.buyGen(S, b.dataset.gen, mode);
      if (n) { sfx.buy(); dirty = true; } else sfx.err();
      renderTab(); renderRes(); return;
    }
    if (b.dataset.up) { if (E.buyUp(S, b.dataset.up)) { sfx.up(); dirty = true; } renderTab(); renderRes(); return; }
    if (b.dataset.fit) { fitPick = b.dataset.fit; renderTab(); return; }
    if (b.dataset.slot !== undefined) { onSlot(+b.dataset.slot); return; }
    if (b.id === "mvCancel") { moveFrom = -1; renderTab(); return; }
    if (b.id === "scrapBtn") { if (moveFrom >= 0) E.removeFit(S, moveFrom); moveFrom = -1; renderTab(); return; }
    if (b.dataset.trait) { if (E.buyTrait(S, b.dataset.trait)) { sfx.up(); } renderTab(); return; }
    if (b.dataset.star) { if (E.buyStar(S, b.dataset.star)) { sfx.up(); } renderTab(); return; }
    if (b.id === "forgeBtn") {
      var mg = E.moonGain(S); if (mg < 1) return;
      confirmBox("Forge a moon?", "You will gain " + fmt(mg) + " moon" + (mg === 1 ? "" : "s") + ". Machines, upgrades and resources of this forge reset.", function () {
        var g = E.forgeMoon(S); sfx.moon(); toast("🌙 A new moon joins your orbit: +" + fmt(g));
        if (window.JonidgeInvite && JonidgeInvite.maybePrompt && S.stats.forges >= 1) { try { JonidgeInvite.maybePrompt("Show a friend your moons"); } catch (e) {} }
        save(); renderTab(); renderRes();
      });
      return;
    }
    if (b.id === "chartBtn") {
      var sg = E.sealGain(S); if (sg < 1) return;
      confirmBox("Chart a star system?", "You will gain " + fmt(sg) + " star seal" + (sg === 1 ? "" : "s") + ". Moons and the current forge reset.", function () {
        var g = E.chartSystem(S); sfx.moon(); toast("✦ Star system charted: +" + fmt(g) + " seals");
        save(); renderTab(); renderRes();
      });
      return;
    }
  });
  function onSlot(i) {
    var n = E.openSlots(S);
    if (i >= n) { toast(i >= 8 ? "Unlock the Outer Ring upgrade to use these slots." : "Locked."); return; }
    if (moveFrom >= 0) {
      if (i === moveFrom) { moveFrom = -1; renderTab(); return; }
      if (!S.orbit[i]) { E.moveFit(S, moveFrom, i); moveFrom = -1; sfx.buy(); renderTab(); return; }
      moveFrom = i; renderTab(); return;
    }
    if (S.orbit[i]) { moveFrom = i; renderTab(); return; }
    var ok = E.placeFit(S, i, fitPick);
    if (ok) { sfx.buy(); orbitSel = i; } else { sfx.err(); toast("Not enough alloy for a module yet."); }
    renderTab(); renderRes();
  }

  /* ---------- catching ---------- */
  var fx = [];
  function doCatch() {
    var res = E.catchComet(S, Math.random);
    if (!res) { return; }
    sfx.catch(res.kind === "golden");
    var parts = [];
    E.RES.forEach(function (k) { if (res.got[k] > 0) parts.push("+" + fmt(res.got[k]) + " " + E.RES_ICON[k]); });
    fx.push({ text: (res.kind === "golden" ? "Golden! " : "") + parts.join(" "), t: 0, x: cometDraw.x, y: cometDraw.y });
    if (S.tutorial === 1) advanceTutorial();
    renderRes();
  }
  $("#catchBtn").addEventListener("click", doCatch);
  $("#flareBtn").addEventListener("click", function () { if (E.releaseFlare(S)) { sfx.flare(); toast("⛵ Sail flare! Production boosted for 20 seconds."); } });

  /* ---------- sky canvas ---------- */
  var canvas = $("#sky"), ctx = canvas.getContext("2d");
  var stars = [];
  for (var i = 0; i < 70; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, p: Math.random() * 6 });
  var cometDraw = { x: 0, y: 0, r: 0 };
  var W = 0, H = 0;
  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = rect.width; H = rect.height;
    canvas.width = Math.max(1, Math.floor(W * dpr)); canvas.height = Math.max(1, Math.floor(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);

  function draw(time) {
    if (!W) resize();
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H * 0.56;
    var base = Math.min(W, H);
    // stars
    ctx.fillStyle = "#ffffff";
    stars.forEach(function (s) {
      var a = reduced ? 0.7 : 0.45 + 0.4 * Math.sin(time / 900 + s.p);
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    // orbit rings
    var rings = S.flags.orbit ? (E.openSlots(S) > 8 ? 3 : 2) : 1;
    for (var r = 0; r < rings; r++) {
      ctx.strokeStyle = "rgba(140,180,255," + (0.35 - r * 0.07) + ")"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, base * (0.2 + r * 0.1), base * (0.09 + r * 0.045), 0, 0, 7); ctx.stroke();
    }
    // orbit modules on rings
    if (S.flags.orbit) {
      var n = E.openSlots(S);
      for (var i = 0; i < n; i++) {
        var m = S.orbit[i]; if (!m) continue;
        var ring = E.ringOf(i), k = i % 4;
        var spin = reduced ? 0 : time / (9000 + ring * 3000);
        var ang = k * Math.PI / 2 + ring * Math.PI / 4 + spin;
        var x = cx + Math.cos(ang) * base * (0.2 + ring * 0.1), y = cy + Math.sin(ang) * base * (0.09 + ring * 0.045);
        ctx.fillStyle = { sail: "#bfe9ff", kiln: "#ffb15c", magnet: "#ff8fd6", drill: "#c9b6ff", mirror: "#e8eeff" }[m];
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
      }
    }
    // moons
    var moons = Math.min(8, Math.floor(S.forgedMoons));
    for (var mi = 0; mi < moons; mi++) {
      var ma = (reduced ? 0 : time / 14000) + mi * (Math.PI * 2 / Math.max(1, moons));
      var mx = cx + Math.cos(ma) * base * 0.46, my = cy + Math.sin(ma) * base * 0.2;
      if (S.friend) {
        ctx.fillStyle = "rgba(201,166,255,.28)"; ctx.beginPath(); ctx.arc(mx, my, 12, 0, 7); ctx.fill();
      }
      ctx.fillStyle = S.friend ? "#f0e6ff" : "#cfd8f5"; ctx.beginPath(); ctx.arc(mx, my, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#9aa8d6"; ctx.beginPath(); ctx.arc(mx + 2, my - 1, 1.6, 0, 7); ctx.fill();
    }
    // foundry core
    var glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, base * 0.16);
    glow.addColorStop(0, S.flare > 0 ? "rgba(255,220,140,.95)" : "rgba(255,170,90,.9)");
    glow.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, base * 0.16, 0, 7); ctx.fill();
    ctx.fillStyle = "#2b3566"; ctx.beginPath(); ctx.arc(cx, cy, base * 0.07, 0, 7); ctx.fill();
    ctx.strokeStyle = "#8fb4ff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffb15c"; ctx.fillRect(cx - base * 0.025, cy - base * 0.02, base * 0.05, base * 0.04);
    // solar sails
    if (S.gens.sail > 0) {
      ctx.fillStyle = "rgba(190,230,255,.75)";
      ctx.beginPath(); ctx.moveTo(cx - base * 0.08, cy - base * 0.02); ctx.lineTo(cx - base * 0.2, cy - base * 0.1); ctx.lineTo(cx - base * 0.17, cy + base * 0.05); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + base * 0.08, cy - base * 0.02); ctx.lineTo(cx + base * 0.2, cy - base * 0.1); ctx.lineTo(cx + base * 0.17, cy + base * 0.05); ctx.closePath(); ctx.fill();
    }
    // drone + tether
    var da = reduced ? -0.6 : time / 2500;
    var dx = cx + Math.cos(da) * base * 0.13, dy = cy + Math.sin(da) * base * 0.06;
    ctx.strokeStyle = "rgba(200,220,255,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(dx, dy); ctx.stroke();
    ctx.fillStyle = "#dfe8ff"; ctx.fillRect(dx - 4, dy - 3, 8, 6);
    ctx.fillStyle = "#6fd3ff"; ctx.fillRect(dx - 9, dy - 1.5, 5, 3); ctx.fillRect(dx + 4, dy - 1.5, 5, 3);

    // comet
    if (S.cometLeft > 0) {
      var frac = 1 - S.cometLeft / (S.cometMax || 3);
      var x = -30 + frac * (W + 60);
      var y = H * 0.2 + Math.sin(frac * Math.PI) * -H * 0.06 + (S.cometKind === "dust" ? H * 0.06 : 0);
      var kind = S.cometKind;
      var col = kind === "golden" ? "#ffd36b" : kind === "dust" ? "#d9c7ff" : kind === "gleam" ? "#ff8fd6" : "#bff1ff";
      var tail = ctx.createLinearGradient(x - 70, y - 24, x, y);
      tail.addColorStop(0, "rgba(255,255,255,0)"); tail.addColorStop(1, S.friend ? "#d8a8ff" : col);
      ctx.strokeStyle = tail; ctx.lineWidth = kind === "golden" ? 7 : 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - 70, y - 26); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, kind === "golden" ? 13 : 10, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.5;
      if (!reduced) { ctx.beginPath(); ctx.arc(x, y, 17 + 2 * Math.sin(time / 150), 0, 7); ctx.stroke(); }
      cometDraw.x = x; cometDraw.y = y; cometDraw.r = 26;
    } else { cometDraw.r = 0; }
    // floating text
    ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
    fx.forEach(function (f) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(f.text, Math.max(60, Math.min(W - 60, f.x)), f.y - 18 - (reduced ? 0 : f.t * 26));
    });
    ctx.globalAlpha = 1;
  }
  canvas.addEventListener("pointerdown", function (e) {
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (S.cometLeft > 0) {
      var d = Math.hypot(x - cometDraw.x, y - cometDraw.y);
      if (d < 48 || true) doCatch(); // the whole sky is a catch area while a comet is in reach
    }
  });

  function renderSkyHud() {
    var cb = $("#catchBtn");
    var ready = S.cometLeft > 0;
    cb.classList.toggle("ready", ready);
    cb.textContent = ready ? (S.cometKind === "golden" ? "Catch golden comet!" : "Catch comet") : "Waiting for a comet…";
    var fb = $("#flareBtn");
    fb.hidden = !S.flags.sail;
    $("#chargeLbl").textContent = S.flare > 0 ? "flare " + Math.ceil(S.flare) + "s" : Math.floor(S.charge) + "%";
    fb.classList.toggle("ready", E.flareReady(S));
    var mc = $("#moonChip");
    mc.hidden = !(S.moonsEver > 0);
    mc.textContent = "🌙 " + fmt(S.forgedMoons) + " forged · ✦ " + fmt(S.sealsEver);
    var sc = $("#showerChip");
    if (S.flags.shower) {
      sc.hidden = false;
      sc.textContent = S.showerT > 0 ? "☄ Comet shower! " + Math.ceil(S.showerT) + "s · 3× production" : "Next shower in " + E.fmtTime(S.showerIn);
    } else sc.hidden = true;
    var r = E.rates(S);
    $("#rateLine").textContent = "Caught: " + fmt(S.stats.catches) + " · Ice " + fmt(r.ice) + "/s" + (S.boost > 0 ? " · 2× boost" : "");
  }

  /* ---------- offline ---------- */
  function checkOffline() {
    if (!S.lastSave) return;
    var sec = (Date.now() - S.lastSave) / 1000;
    var rep = E.offline(S, sec);
    if (!rep) return;
    $("#offText").textContent = "You were away for " + E.fmtTime(rep.seconds) + ". The foundry kept working for " + E.fmtTime(rep.used) + " at " + Math.round(rep.eff * 100) + "% efficiency" + (rep.capped ? " (offline cap reached)" : "") + ".";
    var ul = $("#offList"); ul.innerHTML = "";
    E.RES.forEach(function (k) { if (rep.got[k] > 0) { var li = document.createElement("li"); li.textContent = E.RES_ICON[k] + " +" + fmt(rep.got[k]) + " " + E.RES_NAME[k]; ul.appendChild(li); } });
    if (!ul.children.length) { var li = document.createElement("li"); li.textContent = "Nothing yet — build machines so the foundry works while you are away."; ul.appendChild(li); }
    $("#offlineDialog").showModal();
  }
  $("#offClose").onclick = function () { $("#offlineDialog").close(); save(); };

  /* ---------- tutorial ---------- */
  var TUT = [
    { t: "Welcome to Cometkiln", x: "Comets drift past your little foundry. Tap a comet in the sky, or press “Catch comet”, to collect its ice." },
    { t: "Build your first drone", x: "Open Build and buy a Tether Drone. Machines mine comets automatically, even while you are away." },
    { t: "Grow the forge", x: "New resources, orbit slots, comet showers and moon forging unlock as you grow. Check Upgrades often. Have fun!" }
  ];
  function showTutorial() {
    var i = Math.min(S.tutorial, 2);
    $("#tutStep").textContent = "Step " + (i + 1) + " of 3";
    $("#tutTitle").textContent = TUT[i].t;
    $("#tutText").textContent = TUT[i].x;
    $("#tutNext").textContent = i === 2 ? "Start" : "Next";
    if (!$("#tutDialog").open) $("#tutDialog").showModal();
  }
  function advanceTutorial() {
    S.tutorial++;
    if (S.tutorial >= 3) { if ($("#tutDialog").open) $("#tutDialog").close(); save(); return; }
    showTutorial();
  }
  $("#tutNext").onclick = function () { advanceTutorial(); };
  $("#tutSkip").onclick = function () { S.tutorial = 3; $("#tutDialog").close(); save(); };

  /* ---------- boost / ads / pro ---------- */
  var adTimer = null;
  $("#boostBtn").onclick = function () {
    $("#adCount").textContent = "3";
    $("#adWatch").hidden = false;
    $("#adDialog").showModal();
  };
  $("#adCancel").onclick = function () { clearInterval(adTimer); $("#adDialog").close(); };
  $("#adWatch").onclick = function () {
    var n = 3; $("#adWatch").hidden = true;
    $("#adCount").textContent = n;
    clearInterval(adTimer);
    adTimer = setInterval(function () {
      n--; $("#adCount").textContent = n;
      if (n <= 0) {
        clearInterval(adTimer);
        S.boost = Math.max(S.boost, 0) + 180; S.stats.boosts++;
        $("#adDialog").close(); toast("☀ Solar boost: 2× production for 3 minutes."); save();
      }
    }, 1000);
  };
  $("#adUpgrade").onclick = function () { $("#proDialog").showModal(); };
  $("#proClose").onclick = function () { $("#proDialog").close(); };
  $("#proPreviewToggle").onchange = function () { setPro(this.checked); $("#proPreviewToggle").checked = S.pro; };
  $("#proBuy").onclick = function () { setPro(true); $("#proPreviewToggle").checked = true; toast("Pro preview unlocked (simulated, nothing billed)."); };

  /* ---------- invite ---------- */
  window.JonidgeAppShare = {
    friendPackItems: ["Friend violet sky", "Friend comet trail tint", "Friend moon glow"],
    getSharePayload: function () {
      return { label: "Cometkiln · " + fmt(S.stats.catches) + " comets caught · " + fmt(S.moonsEver) + " moons forged", data: { catches: Math.floor(S.stats.catches), moons: Math.floor(S.moonsEver) } };
    },
    applyChallenge: function (p) {
      try {
        var d = p && p.data && typeof p.data === "object" ? p.data : p;
        var c = d && Number(d.catches), m = d && Number(d.moons);
        if (!isFinite(c) || c < 0) return false;
        toast("Friend challenge: " + fmt(c) + " comets caught" + (isFinite(m) ? ", " + fmt(m) + " moons" : "") + ". Can you beat it? Your own save is untouched.");
        return true;
      } catch (e) { return false; }
    },
    onFriendPackUnlocked: function () { S.friend = true; save(); toast("🎁 Friend Pack unlocked: Friend sky theme"); }
  };

  /* ---------- loop ---------- */
  var uiTimer = 0, pointerDown = false, tabSig = "";
  document.addEventListener("pointerdown", function () { pointerDown = true; }, true);
  document.addEventListener("pointerup", function () { setTimeout(function () { pointerDown = false; }, 60); }, true);
  document.addEventListener("pointercancel", function () { pointerDown = false; }, true);
  function frame(ts) {
    var now = Date.now();
    var dt = Math.min(2, (now - last) / 1000);
    last = now;
    if (dt > 0) E.tick(S, dt, Math.random);
    fx.forEach(function (f) { f.t += dt; });
    fx = fx.filter(function (f) { return f.t < 1.2; });
    draw(ts || 0);
    uiTimer += dt;
    if (uiTimer > 0.2) {
      uiTimer = 0;
      renderRes(); renderSkyHud();
      if (tab !== "settings" && !pointerDown) renderTab();
      var got = E.checkAch(S); got.forEach(achPop);
      checkMilestones();
      if (S.tutorial === 1 && S.stats.catches >= 1) advanceTutorial();
      if (S.tutorial === 2 && S.stats.gensBought >= 1) advanceTutorial();
    }
    saveTimer += dt;
    if (saveTimer > 10) { saveTimer = 0; save(); }
    requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) save();
    else { last = Date.now(); checkOffline(); }
  });
  window.addEventListener("pagehide", save);

  // boot
  if (friendUnlocked()) S.friend = true;
  applyTheme();
  var bootLast = S.lastSave;
  setPro(S.pro);
  S.lastSave = bootLast;
  $("#proPreviewToggle").checked = S.pro;
  resize();
  setTab("build");
  renderRes();
  checkOffline();
  if (S.tutorial < 3 && !$("#offlineDialog").open) showTutorial();
  last = Date.now();
  requestAnimationFrame(frame);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("./sw.js").catch(function () {}); });
  }
  window.CometkilnUI = { state: function () { return S; }, save: save, setTab: setTab };
})();
